import {markStrike} from './boss-contact.js';
import {checkCadence,beatSeconds} from './boss-rhythm.js';
import {outerRadius,between} from './giant-arena.js';
// The tracer cadence is cosmetic. These three contact markers, not the
// number of ports or rendered rounds, own all the damage from a burst.
import {MathUtils,Vector3} from 'three';

export const sweepStart=2.48,sweepSeconds=1.15,beamRadius=.93,salvoWidth=1.05;
export const focus=.32;
// Shared firing sector measured from the centre of the seated shell. Each
// muzzle still converges on its own line to the point inside this sector.
export const salvoLimit=MathUtils.degToRad(35),salvoReady=1.75;
const slew=MathUtils.degToRad(200);
const wrap=angle=>Math.atan2(Math.sin(angle),Math.cos(angle));
function burst(id,release,harm){
  const stop=release+3,recover=stop+1.16;
  const markers=[];
  for(let i=0;i<3;i++){
    const at=release+beatSeconds*(1+2*i);
    if(id==='salvo')markers.push({at:at-focus,event:'sight',i});
    markers.push({at,event:'burst',i});
  }
  checkCadence(id,markers.filter(m=>m.event==='burst').map(m=>m.at));
  return {id,effect:id,artillery:true,harm,release,impact:release+beatSeconds,stop,recover,next:recover,
    poses:[[0,1]],markers};
}
const laserTime=3,stop=laserTime+sweepSeconds;
export const arsenal={
  salvo:burst('salvo',3,12),
  radial:burst('radial',3,7),
  laser:{id:'laser',effect:'laser',artillery:true,harm:32,release:laserTime,impact:laserTime,stop,
    recover:stop+1.47,next:stop+1.47,poses:[[0,1]],
    breaker:{start:0,release:laserTime,hit:laserTime},markers:[{at:laserTime,event:'ignite'},{at:stop,event:'extinguish'}]}
};
export function firePhase(m,t){
  if(t<m.release)return m===arsenal.salvo?'sit':m===arsenal.radial?'retract':'zero';
  return t<m.stop?m.id:'recover';
}

// Finish a committed pair even while the firing solution is locked. Never
// start another pair from player movement during the dodge window.
function plantSalvo({boss,fire,clock:{time:t}}){
  const step=fire.step;
  if(!step)return;
  step.u=MathUtils.clamp((t-step.start)/step.duration,0,1);
  step.weight=MathUtils.smoothstep(step.u,.055,.945);
  boss.yaw=step.from+step.arc*step.weight;
  if(step.u===1)fire.step=null;
}

function aimSalvo({boss,fire,clock:{time:t,move:m}},dt){
  const dx=fire.target.x-boss.position.x,dz=fire.target.z-boss.position.z;
  const range=Math.hypot(dx,dz);
  if(range<.001)return;
  const wanted=wrap(Math.atan2(dx,dz)-boss.yaw);
  const goal=MathUtils.clamp(wanted,-salvoLimit,salvoLimit);
  // Traverse relative to the moving rack. The exact same reachable point
  // drives all 16 bones, tracers, cover and damage, including on a fast dash.
  const prev=fire.traverse??0;
  const angle=fire.traverse=MathUtils.clamp(goal,prev-slew*dt,prev+slew*dt);
  const bearing=boss.yaw+angle;
  fire.target.x=boss.position.x+range*Math.sin(bearing);
  fire.target.z=boss.position.z+range*Math.cos(bearing);

  if(t<salvoReady||t>=m.stop||fire.step||Math.abs(angle)<salvoLimit)return;
  const excess=Math.abs(wanted)-salvoLimit;
  const duration=.35-.11*MathUtils.smoothstep(excess,0,.45);
  if(t+duration>m.stop+.13)return;
  // Reopen some traverse so a target at the stop won't cause tiny shuffles.
  const arc=Math.sign(angle)*Math.min(.335,.23+excess);
  fire.step={from:boss.yaw,arc,start:t,duration,u:0,weight:0};
}

export function sightLine(w,player){
  const {boss,clock}=w,m=clock.move;
  const fire=w.fire??={n:new Vector3(),target:new Vector3(),last:sweepStart,locked:false};
  if(m===arsenal.salvo)plantSalvo(w);
  if(clock.time>m.stop)return;
  if(m===arsenal.radial){
    fire.target.copy(player.position).setY(0);
    return;
  }
  const dt=Math.max(0,clock.time-(fire.aimTime??0));
  fire.aimTime=clock.time;
  if(fire.locked){
    if(m===arsenal.salvo)fire.traverse=wrap(Math.atan2(fire.n.x,fire.n.z)-boss.yaw);
    return;
  }
  fire.target.copy(player.position).setY(m===arsenal.salvo?.62+(player.height??0):0);
  if(fire.resume){
    const u=MathUtils.smoothstep(clock.time-fire.resumeAt,0,.14);
    fire.target.lerp(fire.resume,1-u);
    if(u===1)fire.resume=null;
  }
  if(m===arsenal.salvo)aimSalvo(w,dt);
  fire.n.subVectors(fire.target,boss.position).setY(0).normalize();
  if(!fire.n.lengthSq())fire.n.set(Math.sin(boss.yaw),0,Math.cos(boss.yaw));
  if(m===arsenal.laser){
    boss.yaw=Math.atan2(fire.n.x,fire.n.z);
    const d=boss.position.dot(fire.n);
    fire.length=Math.max(sweepStart+.15,-d+Math.sqrt(Math.max(0,d*d+(outerRadius+.6)**2-boss.position.lengthSq())));
  }
}
// One local player, three fixed contact times. Match the crest to the
// moving target up to contact, then let it run on without chasing recoil.
export function radialFront({clock:{time:t,move:m},fire,boss}){
  if(m!==arsenal.radial||t<m.release||t>=m.stop||!fire)return null;
  const beat=m.markers.find(k=>k.at>=t-.32);
  if(!beat)return null;
  const dt=t-beat.at;
  const target=fire.impact?.i===beat.i?fire.impact.position:fire.target;
  const dx=target.x-boss.position.x,dz=target.z-boss.position.z;
  const gap=Math.hypot(dx,dz),speed=Math.max(14,gap/.36);
  const radius=gap+speed*dt;
  if(radius<=0)return null;
  return {radius,dt,i:beat.i};
}
function offset(w,player){
  const {n}=w.fire;
  const x=player.position.x-w.boss.position.x,z=player.position.z-w.boss.position.z;
  return {along:x*n.x+z*n.z,side:Math.abs(x*n.z-z*n.x)};
}
function inSpray(w,player){
  if(w.clock.move===arsenal.radial)return true;
  const {along,side}=offset(w,player);
  return along>0&&side<=salvoWidth;
}
export function sweepReach(w){
  const {move,time}=w.clock;
  return MathUtils.lerp(sweepStart,w.fire.length,MathUtils.clamp((time-move.release)/sweepSeconds,0,1));
}
export function fireLead(w,player){
  const {clock:{move:m,time:t,cursor},fire:f}=w;
  if(!f||t<0||t>m.stop)return Infinity;
  if(m!==arsenal.laser){
    const k=m.markers[cursor];
    if(k?.event!=='burst'||w.counter===k.i||!inSpray(w,player)||between(w.boss.position,player.position))return Infinity;
    return Math.max(0,k.at-t);
  }
  if(w.contacts.length||w.counter===0)return Infinity;
  const {along,side}=offset(w,player);
  if(side>beamRadius||along<f.last-beamRadius||along>f.length+beamRadius)return Infinity;
  const front=along-Math.sqrt(beamRadius**2-side**2);
  return Math.max(0,m.release+sweepSeconds*MathUtils.clamp((front-sweepStart)/(f.length-sweepStart),0,1)-t);
}
export function counterFire(w,player){
  const {clock:{move:m,time:t,cursor}}=w;
  if(m===arsenal.laser){
    w.fire.counterAt=t+fireLead(w,player);
    w.counter=0;
  }else w.counter=m.markers[cursor].i;
}
function record(w,player,i,inside,damage){
  const {boss,clock:{move:m}}=w;
  if(w.counter===i){
    w.outcome='parry';
    boss.receive(m===arsenal.laser?damage:damage/4,0,boss.yaw+Math.PI);
  }else if(!inside)w.outcome='miss';
  else if(w.dodgedBreaker||player.roll&&player.roll<.8)w.outcome='evade';
  else if(!m.breaker&&w.frontal(player)&&player.blockImpact(.24))w.outcome='block';
  else{
    w.outcome='hit';
    player.yaw=Math.atan2(boss.position.x-player.position.x,boss.position.z-player.position.z);
    player.startHit(false,m.harm);
  }
  if(m!==arsenal.radial||w.outcome==='parry'&&w.answer)
    markStrike(w,player,w.outcome,m===arsenal.laser?.34:m===arsenal.radial?.23:.67);
  w.contacts[i]=w.outcome;
}
// Fixed-axis sweep. Check the whole segment traversed during the step so
// missing a rendered frame cannot skip the hero or apply a second hit.
export function fireAdvance(w,player,damage){
  const {clock:{time:t,move:m}}=w;
  sightLine(w,player);
  if(m!==arsenal.laser||t<m.release||t>m.stop||w.contacts.length)return;
  const f=w.fire,reach=sweepReach(w),{along,side}=offset(w,player);
  if(w.counter===0){
    if(t+1e-9>=f.counterAt)record(w,player,0,true,damage);
  }else if(Math.hypot(side,along-MathUtils.clamp(along,f.last,reach))<=beamRadius)
    record(w,player,0,true,damage);
  f.last=reach;
}
export function fireEvent(w,player,event,i,damage){
  if(event==='sight'||event==='ignite'){
    sightLine(w,player);
    w.fire.locked=true;
  }else if(event==='burst'){
    if(w.clock.move===arsenal.radial)w.fire.impact={i,position:player.position.clone()};
    // Recheck at contact, even after the aim locked. Coming out of cover
    // between volleys must expose the player to the next one.
    if(between(w.boss.position,player.position))w.contacts[i]=w.outcome='cover';
    else record(w,player,i,inSpray(w,player),damage);
    if(w.fire.locked){
      w.fire.resume=w.fire.target.clone();
      w.fire.resumeAt=w.clock.time;
    }
    w.fire.locked=false;
  }else if(event==='extinguish'){
    fireAdvance(w,player,damage);
    if(!w.contacts.length)record(w,player,0,false,damage);
  }
}
