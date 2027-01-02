import {fortressMoves,echoes,openFortress,fortLead,fortEvent,moveFortress} from './fortress.js';
import {markStrike} from './boss-contact.js';
import {prepareParry} from './parry-feedback.js';
import {surfacePoint} from './contact.js';
import {arsenal,fireEvent,fireAdvance,fireLead,counterFire} from './gmax-fire.js';
import {growth,stampede,giantThreshold,startGrowth,giantEvent,advanceGiant,rushArrival} from './gmax.js';
import {MathUtils,Vector3} from 'three';
import {blastoiseScore,compileScore,marchAt,PatternClock} from './boss-patterns.js';
import {beatSeconds} from './boss-rhythm.js';
import {parryWindow} from './practice-orbs.js';
import {landingStance} from './shell-motion.js';
import {hydroRange,pressure,curtainContact} from './hydro.js';
import {clearCircle} from './beam-clash.js';
import {SealField,Deluge,delugeHit} from './deluge.js';
import {ironRange,ironHit,moveIron,startCounter} from './iron.js';
import {surfHit,surfThreat,deflectSurf,waveArrival,tideTiming} from './surf.js';
import {BossMind,bearing,duelHealth} from './boss-mind.js';
import {boxingHit,boxingRange,moveBoxing,pivotBoxing,lowArrival,lowThreat} from './boxing.js';

const score=compileScore(blastoiseScore);
export const rushRadius=1.15,splashRadius=.94,returnTime=.42,returnDamage=32;
export const rainRadius=1.3,slamRadius=1.45;
export const shellRadii=[3.2,3.45,3.45,3.65];
// What each contact costs the hero, out of 100.
const harm={shell:[20,16,16,36],water:20,rush:24,rain:10,slam:28};
export const slideLength=1.28,shellPeak=4.2;
const facing=(from,to)=>Math.atan2(to.x-from.x,to.z-from.z);

// One counter per primary hit. Each airborne round has its own landing
// position and result, independent of how the shoulder was answered.
export class WaterCannon{
  constructor(boss){
    this.boss=boss;
    this.clock=new PatternClock(score);
    this.aim=new Vector3();
    this.origin=new Vector3();
    this.end=new Vector3();
    this.slamAim=new Vector3();
    this.shells=[];
    this.contacts=[];
    this.field=new SealField();
    this.reset();
  }
  reset(){
    this.clock.reset();
    this.clearVolley();
  }
  // Hand the choice of attack to the mind. Drills keep the written order.
  think(random=Math.random,allowGiant=true){
    this.allowGiant=allowGiant;
    this.field=new SealField();
    const {catalog}=score,moves=Object.fromEntries(catalog);
    const box=moves.boxing;
    // The branch is still fixed before the first frame of the shared tell.
    Object.defineProperty(moves,'boxing',{enumerable:true,get:()=>random()<.5?box.roll:box.spin});
    Object.assign(moves,arsenal,fortressMoves,{stampede});
    Object.defineProperty(moves,'echo',{enumerable:true,get:()=>echoes[this.mind.echoVariant??Math.min(2,Math.floor(random()*3))]});
    this.mind=this.clock.mind=new BossMind(moves,random);
    this.boss.hp=this.boss.maxHp=duelHealth;
    this.reset();
  }
  get roaming(){return !!this.mind&&this.clock.time<0;}
  clearVolley(){
    this.outcome=this.parry=this.slamResult=this.slamParry='';
    this.strike=null;
    this.answer=null;
    this.returnPoint=null;
    this.curtainResult='';
    this.cutStreams=new Set();
    this.flood=null;
    this.pumpHit=null;
    this.boxTurn=null;
    this.lowLead=this.lowHitAt=this.lowParryAt=null;
    this.ironCaught=false;
    this.fort=this.fire=this.ports=null;
    this.lane=this.turnIndex=this.turnArc=null;
    this.ironShield=null;
    this.waveGap=[0,0];
    this.tides=null;
    this.surfContact=this.surfShield=null;
    this.surfParryAt=Infinity;
    this.nextBlock=0;
    this.reflected=false;
    this.walked=0;
    this.slide=0;
    this.stopped=false;
    this.breakerDodgeAt=-Infinity;
    this.counter=-1;
    this.contacts.length=0;
    this.shells.length=0;
  }
  get active(){return !this.disabled&&this.boss.hp>0&&!this.boss.stun;}
  get giant(){return !!this.mind?.giant;}
  get zoom(){return this.growing?MathUtils.smoothstep(this.clock.time,0,2.38):Number(this.giant);}
  get growing(){return this.clock.move===growth;}
  get artillery(){return !!this.clock.move.artillery;}
  get rushing(){return this.clock.move===stampede;}
  get scale(){return this.growing?1+MathUtils.smoothstep(this.clock.time,.84,2.62):this.giant?2:1;}
  get far(){return this.clock.move.effect==='barrage';}
  get shell(){return this.clock.move.shell;}
  get hydro(){return this.clock.move.hydro;}
  get iron(){return this.clock.move.iron;}
  get surf(){return this.clock.move.surf;}
  get boxing(){return this.clock.move.boxing;}
  get airborne(){
    const s=this.shell,t=this.clock.time;
    return !!s&&t>=s.launch&&t<s.crash;
  }
  // Use the same accelerating fraction on all three axes so the descent
  // follows a straight line from the apex to the committed ground point.
  get diveProgress(){
    const {lock,crash}=this.shell;
    const u=MathUtils.clamp((this.clock.time-lock)/(crash-lock),0,1);
    return u*u;
  }
  get height(){
    const s=this.shell,t=this.clock.time;
    if(!s||t<=s.launch||t>=s.crash)return 0;
    const u=(t-s.launch)/(s.apex-s.launch);
    return shellPeak*(t<s.apex?u*(1+u-u*u):1-this.diveProgress);
  }
  get marching(){return this.far&&!this.stopped&&this.clock.pose===2;}
  get remaining(){return this.clock.move.impact-this.clock.time;}
  get slamTime(){return this.clock.time-(this.clock.move.slam??Infinity);}
  get canRollOut(){return this.active&&this.far&&!!this.parry&&!this.shells[0]?.result;}
  get pose(){
    if(this.giant||this.shell||this.hydro||this.iron||this.surf||this.boxing)return 0;
    const t=this.clock.time-this.clock.move.release;
    if(this.far){
      const last=this.shells.at(-1);
      if(last&&this.clock.time-last.launch<this.clock.move.march.recoil)return 3+last.side;
      if(t<0)return this.clock.pose;
      if(this.remaining>0)return 8;
      // The remaining shoulder frames use the source clip's contact clock.
      return 10;
    }
    if(t<0)return this.clock.pose;
    return t<.075?5:t<.16?6:t<.36?4:t<.57?3:t<.70?2:t<.82?1:0;
  }
  inRange(player){return this.aim.distanceToSquared(player.position)<=(this.far?rushRadius:splashRadius)**2;}
  frontal(player){
    // Guard the incoming dive, independent of where the rear knee settles.
    const source=this.shell&&this.clock.time>=this.shell.lock?this.origin:this.boss.position;
    const x=source.x-player.position.x,z=source.z-player.position.z;
    return x*Math.sin(player.yaw)+z*Math.cos(player.yaw)>=.5*Math.hypot(x,z);
  }
  incoming(player){
    if(this.growing||this.flood)return false;
    if(this.clock.move.fortress)return this.active&&fortLead(this,player)<=parryWindow+1e-9;
    if(this.artillery)return this.active&&fireLead(this,player)<=parryWindow+1e-9;
    if(this.rushing)return this.active&&rushArrival(this,player)-this.clock.time<=parryWindow;
    const phase=this.clock.phase;
    if(this.surf)return this.active&&surfThreat(this,player)>=0;
    if(this.hydro)return this.active&&(phase==='signal'?!this.parry&&hydroRange(this,player):
      !!curtainContact(this,player,parryWindow));
    if(phase==='rain'){
      const mark=this.clock.move.markers[this.clock.cursor],shot=this.shells[mark.i];
      return this.active&&!shot.countered&&mark.at-this.clock.time<=parryWindow+1e-9&&
        shot.aim.distanceToSquared(player.position)<=rainRadius**2;
    }
    if(this.shell||this.iron||this.boxing){
      const mark=this.clock.move.markers[this.clock.cursor];
      if(mark?.event==='low')return this.active&&lowThreat(this,player,mark.i,parryWindow);
      return this.active&&mark?.i!=null&&this.counter!==mark.i&&
        mark.at-this.clock.time<=parryWindow+1e-9&&
        (this.boxing?boxingRange(this,player,mark.i):this.iron?ironRange(this,player,mark.i):this.shellRange(player,mark.i));
    }
    if(phase==='slam')return this.active&&!this.slamParry&&this.slamTime>=-parryWindow-1e-9&&
      this.slamAim.distanceToSquared(player.position)<=slamRadius**2;
    return this.active&&(phase==='flight'||phase==='rush')&&!this.parry&&
      this.remaining<=parryWindow+1e-9&&this.inRange(player);
  }
  // Called only when the player actually starts a roll or backstep. Keep
  // the last beat of a red hit forgiving without extending ordinary i-frames.
  onDodge(){
    const {time,move}=this.clock;
    if(!this.active||!move.breaker||move.hydro||time<move.breaker.hit-beatSeconds-1e-9)return;
    this.breakerDodgeAt=time;
    // A lateral roll must be able to leave the laser's painted lane.
    // Without a dodge the cannon still tracks right up to ignition.
    if(move===arsenal.laser&&this.fire)this.fire.locked=true;
  }
  get dodgedBreaker(){
    const {time,move}=this.clock;
    // The laser can arrive much later at range. Count from the actual
    // crossing, not ignition. Other attacks resolve on one fixed beat.
    return time-this.breakerDodgeAt<=beatSeconds+1e-9&&
      (move===arsenal.laser||time===move.breaker?.hit);
  }
  // incoming() also drives evasion checks. Filter only the actual red
  // contact here, so earlier and later hits of the same combo still work.
  get cannotParry(){
    const {move,time,cursor}=this.clock,b=move.breaker;
    if(!b)return false;
    // A sweeping laser may reach the player long after its ignition.
    if(this.artillery)return true;
    // The side streams and both moving waves finish before the red windup.
    if(this.hydro||this.surf)return time>=b.start;
    const next=move.markers[cursor];
    return !!next&&Math.abs(next.at-b.hit)<1e-6;
  }
  // Presentation only. A moving wave or low tail has many collision samples
  // but just one arrival at this player. Never count down to the next sample.
  parryLead(player){
    if(!player.parryReady||this.cannotParry||!this.incoming(player))return null;
    const {move,time,cursor,phase}=this.clock;
    if(move.fortress)return fortLead(this,player);
    if(this.artillery)return fireLead(this,player);
    if(this.rushing)return Math.max(0,rushArrival(this,player)-time);
    let at=move.impact;
    if(this.surf){
      const pass=surfThreat(this,player);
      if(pass<2)at=waveArrival(this,pass,this.origin.distanceTo(player.position));
    }else if(this.shell||this.iron||this.boxing){
      const mark=move.markers[cursor];
      at=mark.event==='low'?lowArrival(this,player):mark.at;
    }else if(phase==='rain')at=move.markers[cursor].at;
    else if(this.hydro&&phase!=='signal')at=curtainContact(this,player,parryWindow).at;
    else if(phase==='slam')at=move.slam;
    return Math.max(0,at-time);
  }
  deflect(player,barrier=false,lead){
    if(this.cannotParry||!this.incoming(player)||(barrier&&!this.frontal(player)))return false;
    const type=barrier?'guard':'tail';
    this.answer=barrier||this.clock.move.effect==='water'?null:
      prepareParry(this,lead??this.parryLead(player)??0);
    if(this.clock.move.fortress){
      this.counter=this.clock.move.markers[this.clock.cursor].i;
    }else if(this.artillery){
      counterFire(this,player);
    }else if(this.rushing){
      this.lane.at=rushArrival(this,player);
      this.lane.parried=true;
    }else if(this.surf){
      deflectSurf(this,player);
      this.parry=type;
    }else if(this.shell||this.iron||this.boxing){
      const mark=this.clock.move.markers[this.clock.cursor];
      this.counter=mark.i;
      if(mark.event==='low')this.lowParryAt=lowArrival(this,player);
      this.parry=type;
    }else if(this.hydro&&this.clock.time<this.hydro.close){
      const {side}=curtainContact(this,player,parryWindow);
      if(this.answer)this.answer.side=side;
      this.cutStreams.add(side);
      this.curtainResult='parry';
      markStrike(this,player,'parry');
      this.boss.receive(returnDamage/4,0,this.boss.yaw+Math.PI);
    }else if(this.clock.phase==='rain'){
      this.shells[this.clock.move.markers[this.clock.cursor].i].countered=true;
    }else if(this.hydro){
      this.parry=type;
      this.aim.copy(player.position);
    }else if(this.clock.phase==='slam')this.slamParry=type;
    else this.parry=type;
    player.atkEvent='패링';
    return true;
  }
  shellRange(player,i){
    const {position,yaw}=this.boss;
    // The parry window tests the marked ground, not the approaching shadow.
    const center=i===3?this.aim:position;
    const dx=player.position.x-center.x,dz=player.position.z-center.z;
    const gap=Math.hypot(dx,dz);
    // Only the sweeping arm has a blind spot behind the shell.
    return gap<=shellRadii[i]&&(i!==0||dx*Math.sin(yaw)+dz*Math.cos(yaw)>=gap*Math.cos(75*Math.PI/180));
  }
  // Carry the committed sweep along local +X. Friction bleeds off the
  // impulse before the spin. Stop at the hero instead of pushing through.
  slideAfterSweep(player){
    const {boss,clock}=this;
    const {impact,shell}=clock.move;
    if(clock.time<=impact||this.stopped||this.slide>=slideLength)return;
    const u=Math.min(1,(clock.time-impact)/(shell.settle-impact));
    const step=slideLength*u*(2-u)-this.slide;
    const c=Math.cos(boss.yaw),s=Math.sin(boss.yaw);
    const dx=player.position.x-boss.position.x,dz=player.position.z-boss.position.z;
    const along=dx*c-dz*s,across=dx*s+dz*c;
    let distance=step;
    if(along>0&&Math.abs(across)<boss.clearance){
      const room=along-Math.sqrt(boss.clearance**2-across**2);
      distance=Math.max(0,Math.min(step,room));
      if(distance<step)this.stopped=true;
    }
    boss.position.x+=distance*c;
    boss.position.z-=distance*s;
    this.slide+=distance;
  }
  aimDive(player){
    const {launch,lock}=this.shell;
    this.aim.copy(player.position);
    if(this.clock.time<=launch)return;
    const yaw=this.origin.distanceToSquared(this.aim)<1e-8?this.launchYaw:facing(this.origin,this.aim);
    const arc=yaw-this.launchYaw;
    this.boss.yaw=this.launchYaw+Math.atan2(Math.sin(arc),Math.cos(arc))*
      MathUtils.smoothstep(this.clock.time,launch,lock);
  }
  shellHit(player,i){
    if(this.counter===i){
      this.outcome='parry';
      this.boss.receive(returnDamage,0,this.boss.yaw+Math.PI);
    }else if(!this.shellRange(player,i))this.outcome='miss';
    else if(this.dodgedBreaker||player.roll&&player.roll<.8)this.outcome='evade';
    else if(i!==3&&this.frontal(player)&&player.blockImpact(.25))this.outcome='block';
    else{
      this.outcome='hit';
      // A direct landing has no horizontal direction. Keep the hero's facing.
      if(player.position.distanceToSquared(this.boss.position)>1e-8)
        player.yaw=facing(player.position,this.boss.position);
      player.startHit(i===3,harm.shell[i]);
    }
    this.contacts.push(this.outcome);
    markStrike(this,player,this.outcome,i===3?.32:.62,i===3?this.aim:this.boss.position);
  }
  resolve(player){
    if(this.parry)this.outcome='parry';
    else if(!this.inRange(player))this.outcome='miss';
    else if(player.roll&&player.roll<.8)this.outcome='evade';
    else if(this.frontal(player)&&player.blockImpact(this.far?.62:.25))this.outcome='block';
    else{
      this.outcome='hit';
      player.yaw=facing(player.position,this.boss.position);
      player.startHit(false,this.far?harm.rush:harm.water);
    }
    markStrike(this,player,this.outcome,this.far?.76:.56);
  }
  land(player,shell){
    if(shell.countered){
      shell.result='parry';
      this.boss.receive(returnDamage/4,0,this.boss.yaw+Math.PI);
    }else if(shell.aim.distanceToSquared(player.position)>rainRadius**2)shell.result='miss';
    else if(player.roll&&player.roll<.8)shell.result='evade';
    else if(player.blockImpact(.40,15))shell.result='block';
    else{
      shell.result='hit';
      player.startHit(true,harm.rain);
    }
    markStrike(this,player,shell.result,.38,shell.aim);
  }
  slam(player){
    if(this.slamParry){
      this.slamResult='parry';
      this.boss.receive(returnDamage,0,this.boss.yaw+Math.PI);
    }else if(this.slamAim.distanceToSquared(player.position)>slamRadius**2)this.slamResult='miss';
    else if(player.roll&&player.roll<.8)this.slamResult='evade';
    else if(this.frontal(player)&&player.blockImpact(.46))this.slamResult='block';
    else{
      this.slamResult='hit';
      player.yaw=facing(player.position,this.boss.position);
      player.startHit(false,harm.slam);
    }
    markStrike(this,player,this.slamResult,.32,this.slamAim);
  }
  approach(player){
    if(this.stopped)return;
    const {boss,clock}=this;
    const {distance}=marchAt(clock.move.march,clock.time);
    const step=distance-this.walked;
    if(step<=0)return;
    const gap=boss.position.distanceTo(player.position);
    const advance=Math.min(step,Math.max(0,gap-boss.clearance));
    if(advance<step)this.stopped=true;
    if(advance>0){
      boss.yaw=facing(boss.position,player.position);
      boss.position.lerp(player.position,advance/gap);
      this.walked+=advance;
    }
  }
  aimRush(){
    const boss=this.boss;
    this.origin.copy(boss.position);
    boss.yaw=facing(this.origin,this.aim);
    const gap=this.origin.distanceTo(this.aim);
    // Measure clearance from the target to avoid losing it to cancellation
    // when the rush starts far away and would otherwise nudge a guarding hero.
    this.end.lerpVectors(this.aim,this.origin,boss.clearance/Math.max(gap,boss.clearance));
    // Ground below the committed right fist, in the sprite's 45 dots per metre.
    const c=Math.cos(boss.yaw),s=Math.sin(boss.yaw);
    this.slamAim.copy(this.end);
    this.slamAim.x+=1.72*s-.92*c;
    this.slamAim.z+=1.72*c+.92*s;
  }
  advance(player,dt,charging=false){
    const {boss,clock,mind}=this;
    if(!this.disabled&&boss.hp>0)this.field.advance(dt,player,boss,charging);
    mind?.watch(boss,player,dt);
    if(mind&&this.allowGiant&&!mind.giant&&!this.disabled&&!boss.stun&&boss.hp>0&&boss.hp<=boss.maxHp*giantThreshold)
      startGrowth(this,player);
    if(!this.active){this.reset();return;}
    if(mind&&player.dead&&clock.time<0){mind.speed=0;return;}
    clock.advance(dt,(event,move,i)=>{
      if(event==='tell'){
        this.clearVolley();
        if(mind||move.deluge||this.far||this.shell||this.hydro||this.iron||this.surf||this.boxing)boss.yaw=facing(boss.position,player.position);
        if(move.fortress)openFortress(this,player);
        if(move.deluge){
          this.flood=new Deluge(this.field,player.position,move);
          if(mind)mind.deluges++;
        }
        if(this.hydro||this.surf||this.boxing)this.origin.copy(boss.position);
        if(this.surf)this.tides=tideTiming(this,player);
      }else if(move.fortress){
        fortEvent(this,player,event,i,returnDamage);
      }else if(move.artillery){
        fireEvent(this,player,event,i,returnDamage);
      }else if(move===growth||move===stampede){
        giantEvent(this,player,event,i,returnDamage);
      }else if(move.deluge){
        // The jet samples the live cover after movement on every simulation step.
      }else if(move.boxing){
        if(event==='pivot')pivotBoxing(this,player);
        else if(i!=null)boxingHit(this,player,i,returnDamage);
      }else if(move.surf){
        if(i!=null)surfHit(this,player,i,returnDamage);
      }else if(move.iron){
        if(i!=null)ironHit(this,player,i,returnDamage);
      }else if(move.hydro){
        if(event==='curtain'||event==='impact'||event==='pump')pressure(this,player,event,returnDamage);
      }else if(move.shell){
        if(clock.time<=move.shell.launch)this.slideAfterSweep(player);
        if(event==='launch'){
          this.origin.copy(boss.position);
          this.launchYaw=boss.yaw;
        }
        if(event==='lock'){
          this.aimDive(player);
          landingStance(this.end,this.aim,boss.yaw);
        }
        if(event==='crash')boss.position.copy(this.end);
        if(i!=null)this.shellHit(player,i);
      }else if(event==='lob'){
        this.approach(player);
        boss.yaw=facing(boss.position,player.position);
        const landing=move.markers.find(m=>m.event==='fall'&&m.i===i).at;
        this.shells.push({side:i%2,aim:player.position.clone(),launch:clock.time,landing,result:'',
          origin:boss.position.clone(),yaw:boss.yaw,marching:this.marching});
      }else if(event==='release'){
        this.aim.copy(player.position);
        if(this.far){
          this.approach(player);
          this.aimRush();
        }
      }else if(event==='impact'){
        if(this.far)boss.position.copy(this.end);
        this.resolve(player);
      }else if(event==='fall')this.land(player,this.shells[i]);
      else if(event==='slam')this.slam(player);
    },boss.position.distanceTo(player.position),mind?bearing(boss,player):0);
    if(!clock.move.deluge)this.flood=null;
    clearCircle(this,dt);
    if(this.roaming)mind.roam(boss,player,clock,dt);
    else if(clock.move.fortress)moveFortress(this,player);
    else if(this.artillery)fireAdvance(this,player,returnDamage);
    else if(this.growing||this.rushing)advanceGiant(this,player,returnDamage);
    else if(this.flood){
      this.flood.trace(player.position,clock.time);
      if(clock.time<this.flood.stop)boss.yaw=facing(boss.position,player.position);
      delugeHit(this,player);
    }
    else if(this.boxing)moveBoxing(this);
    else if(this.iron){
      if(this.ironCaught&&clock.move.counter)startCounter(this,player);
      moveIron(this);
    }else if(this.hydro){
      const elapsed=clock.time-clock.move.impact;
      if(elapsed>=0){
        const bounce=this.outcome==='parry';
        const u=Math.min(1,elapsed/(bounce?.38:.8));
        const recoil=(bounce?1.14:.72)*u*(2-u);
        boss.position.copy(this.origin);
        boss.position.x-=Math.sin(boss.yaw)*recoil;
        boss.position.z-=Math.cos(boss.yaw)*recoil;
      }
    }else if(this.airborne){
      if(clock.time<this.shell.lock)this.aimDive(player);
      else boss.position.lerpVectors(this.origin,this.end,this.diveProgress);
    }
    else if(this.shell&&clock.time<this.shell.launch)this.slideAfterSweep(player);
    if(this.far&&clock.time<clock.move.release)this.approach(player);
    if(clock.phase==='rush'){
      const u=1-this.remaining/(clock.move.impact-clock.move.release);
      boss.position.lerpVectors(this.origin,this.end,u*(.35+.65*u));
    }
    if((this.far||clock.move.effect==='water')&&this.outcome==='parry'&&!this.reflected&&this.remaining<=(this.far?0:-returnTime)+1e-9){
      if(!this.far&&this.parry==='tail')this.returnPoint=surfacePoint(this.aim,boss,1.96);
      boss.receive(returnDamage,0,facing(this.aim,boss.position),this.returnPoint);
      this.reflected=true;
    }
  }
}
