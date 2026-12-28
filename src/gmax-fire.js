// The tracer cadence is cosmetic. These three contact markers, not the
// number of ports or rendered rounds, own all the damage from a burst.
import {MathUtils,Vector3} from 'three';

export const sweepStart=2.48,sweepSeconds=1.15,beamRadius=.93,salvoWidth=1.05;
const focus=.32;
function burst(id,release,harm){
  const stop=release+3,recover=stop+1.16;
  const markers=[];
  for(let i=0;i<3;i++){
    const at=release+.5+i;
    if(id==='salvo')markers.push({at:at-focus,event:'sight',i});
    markers.push({at,event:'burst',i});
  }
  return {id,effect:id,artillery:true,harm,release,impact:release+.5,stop,recover,next:recover,
    poses:[[0,1]],markers};
}
const laserTime=3,stop=laserTime+sweepSeconds;
export const arsenal={
  salvo:burst('salvo',1.48,12),
  radial:burst('radial',1.6,7),
  laser:{id:'laser',effect:'laser',artillery:true,harm:32,release:laserTime,impact:laserTime,stop,
    recover:stop+1.47,next:stop+1.47,poses:[[0,1]],
    breaker:{start:0,release:laserTime,hit:laserTime},markers:[{at:laserTime,event:'ignite'},{at:stop,event:'extinguish'}]}
};
export function firePhase(m,t){
  if(t<m.release)return m===arsenal.salvo?'sit':m===arsenal.radial?'retract':'zero';
  return t<m.stop?m.id:'recover';
}

export function sightLine(w,player){
  const {boss,clock}=w,m=clock.move;
  const fire=w.fire??={n:new Vector3(),target:new Vector3(),last:sweepStart,locked:false};
  if(m===arsenal.radial||clock.time>m.stop)return;
  if(fire.locked){fire.turnTime=clock.time;return;}
  fire.target.copy(player.position).setY(0);
  fire.n.subVectors(fire.target,boss.position).setY(0).normalize();
  if(!fire.n.lengthSq())fire.n.set(Math.sin(boss.yaw),0,Math.cos(boss.yaw));
  if(m===arsenal.salvo){
    const turn=Math.atan2(fire.n.x,fire.n.z)-boss.yaw;
    const step=Math.max(0,clock.time-(fire.turnTime??0))*3.25;
    boss.yaw+=MathUtils.clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-step,step);
    fire.turnTime=clock.time;
  }else boss.yaw=Math.atan2(fire.n.x,fire.n.z);
  if(m===arsenal.laser){
    const d=boss.position.dot(fire.n);
    fire.length=Math.max(sweepStart+.15,-d+Math.sqrt(Math.max(0,d*d+10.6**2-boss.position.lengthSq())));
  }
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
    if(k?.event!=='burst'||w.counter===k.i||!inSpray(w,player))return Infinity;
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
  else if(player.roll&&player.roll<.8)w.outcome='evade';
  else if(!m.breaker&&w.frontal(player)&&player.blockImpact(.24))w.outcome='block';
  else{
    w.outcome='hit';
    player.yaw=Math.atan2(boss.position.x-player.position.x,boss.position.z-player.position.z);
    player.startHit(false,m.harm);
  }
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
    record(w,player,i,inSpray(w,player),damage);
    w.fire.locked=false;
  }else if(event==='extinguish'){
    fireAdvance(w,player,damage);
    if(!w.contacts.length)record(w,player,0,false,damage);
  }
}
