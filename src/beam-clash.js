import {bossLimit,normalBossLimit,blockRay,coverStones,shellPadding} from './giant-arena.js';
import {toss,strikeAt} from './pump-motion.js';
import {chargeSeconds} from './deluge.js';

export const circleRadius=1.32, cutSeconds=1.52, pushSeconds=5, burstSeconds=1.62, lossSeconds=.82;
export const sealCost=giant=>chargeSeconds*(giant?.75:.5);
export const liveSeal=(s,giant)=>!!s.wall||s.charge+1e-9>=sealCost(giant);
export const linked=(field,giant)=>field.seals.length===3&&field.seals.every(s=>liveSeal(s,giant));
export function calling(w){
  if(!w?.active||w.clock.time<0||w.clock.time>=w.clock.move.impact)return false;
  // Only mouth jets. The two side curtains and the dorsal laser never qualify.
  return (!!w.flood||!!w.hydro&&w.clock.time>=w.hydro.close)&&linked(w.field,w.giant);
}
export function insideCircle(player){
  const {x,z}=player.position;
  return x*x+z*z<=circleRadius**2;
}
export function canChannel(w,p){
  return calling(w)&&insideCircle(p)&&!p.busy()&&!p.jump&&!p.height&&!p.exhausted&&!p.blockDelay;
}

// A large shell can otherwise sit on top of the entire interaction disc.
// Drift backwards into the wind-up, retaining the original aim of the fixed jet.
export function clearCircle(w,dt){
  if(!calling(w))return;
  const {position:p,clearance,yaw}=w.boss;
  const r=Math.hypot(p.x,p.z),step=Math.min(dt*4.8,clearance+circleRadius+.85-r);
  if(step<=0)return;
  p.x+=step*(r>.05?p.x/r:-Math.sin(yaw));
  p.z+=step*(r>.05?p.z/r:-Math.cos(yaw));
  if(w.hydro)w.origin.copy(p);
}

// Continue the existing line of attack to the back edge of the arena.
// In phase two, favour the closest open lane with space to land the shell.
export function farMark(hero,boss,giant){
  const r=giant?bossLimit:normalBossLimit;
  const yaw=Math.atan2(boss.x-hero.x,boss.z-hero.z);
  const p=boss.clone();
  for(let i=0;i<=360;i++){
    const a=yaw+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/180;
    const x=Math.sin(a),z=Math.cos(a),dot=hero.x*x+hero.z*z;
    const len=Math.sqrt(r*r-hero.x*hero.x-hero.z*hero.z+dot*dot)-dot;
    p.set(hero.x+x*len,0,hero.z+z*len);
    if(!giant)return p;
    if(blockRay(hero.x,hero.z,p.x-hero.x,p.z-hero.z,.85))continue;
    // Reserve the final three metres for the shell's forward brace.
    if(blockRay(p.x,p.z,-3*x,-3*z,shellPadding))continue;
    if(coverStones.every(w=>{
      const dx=p.x-w.x,dz=p.z-w.z;
      return Math.abs(dx*w.c-dz*w.s)>w.half+shellPadding||
        Math.abs(dx*w.s+dz*w.c)>w.depth+shellPadding;
    }))return p;
  }
  return boss.clone();
}

export class BeamClash{
  constructor(){this.reset();}
  reset(){
    this.active=false;
    this.age=this.taps=0;
    this.lastTap=-10;
    this.giant=false;
    this.retreat=this.mark=this.downed=null;
  }
  begin(w,player){
    if(this.active||!canChannel(w,player))return false;
    this.reset();
    this.giant=w.giant;
    this.active=true;
    w.field.charging=null;
    for(const s of w.field.seals){
      s.charge=Math.max(0,(s.wall?chargeSeconds:s.charge)-sealCost(w.giant));
      s.wall=null;
    }
    const from=w.boss.position.clone();
    const to=farMark(player.position,from,w.giant);
    const wall=w.giant&&blockRay(from.x,from.z,to.x-from.x,to.z-from.z,shellPadding);
    this.mark=to;
    this.retreat={from,to,lift:wall?4.2:Math.min(1.32,from.distanceTo(to)*.13)};
    player.yaw=Math.atan2(to.x-player.position.x,to.z-player.position.z);
    w.boss.yaw=player.yaw+Math.PI;
    player.combat.endCharge();
    player.speed=player.stance=0;
    return true;
  }
  get release(){return this.age-cutSeconds;}
  get finish(){return this.release-pushSeconds;}
  get time(){return Math.max(0,Math.min(pushSeconds,this.age-cutSeconds));}
  get phase(){
    if(!this.active)return 'idle';
    return this.age<cutSeconds?'cut':this.age<cutSeconds+pushSeconds?'push':'burst';
  }
  get target(){return this.giant?30:20;}
  // The midpoint goes to the player. Use exact tap counts at the buzzer,
  // with a continuous opposing force between taps (no frame-rate multiplier).
  get won(){return this.share>=.5;}
  get share(){return Math.min(1,.5+.41*(this.taps/this.target-this.time/pushSeconds));}
  tap(sinceFrame=0){
    if(this.phase!=='push'||this.age+sinceFrame>=cutSeconds+pushSeconds)return false;
    this.taps++;
    this.lastTap=this.age;
    return true;
  }
  advance(dt,w,player){
    if(!this.active)return;
    this.age+=dt;
    if(this.retreat){
      const {from,to,lift}=this.retreat;
      const u=Math.min(1,this.age/.88);
      // Lift clear of the outer cover before moving horizontally.
      const f=Math.min(1,Math.max(0,(u-.18)/.64));
      const p=w.boss.position.lerpVectors(from,to,f*f*(3-2*f));
      p.y=lift*Math.sin(Math.PI*Math.min(1,u/.36,(1-u)/.36)*.5);
      if(w.hydro)w.origin.copy(p);
      if(u===1)this.retreat=null;
    }
    if(!this.retreat&&this.mark&&this.finish>-.58){
      toss(w.boss,this.mark,player,this.giant,this.finish,this.won);
      if(w.hydro)w.origin.copy(w.boss.position);
    }
    if(this.finish+1e-9<(this.won?burstSeconds:lossSeconds))return;
    this.active=false;
    w.reset();
    if(this.won){
      w.boss.receive(80,0,player.yaw);
      w.boss.stun=5;
      w.boss.hitAge=this.finish-strikeAt;
      this.downed=w.boss;
    }else{
      player.hurt(35);
      player.startKnockdown();
    }
  }
}
