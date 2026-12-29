import {phaseHealth} from './fortress.js';
import {markStrike} from './boss-contact.js';
import {beatSeconds,beatPath,travelAt,arrivalAt,checkCadence} from './boss-rhythm.js';
import {runway,between} from './giant-arena.js';
// Final form uses the normal encounter clock. No projectile state is carried
// across the shell change. Every lane is committed before the first footfall.
import {MathUtils,Vector3} from 'three';

export const giantThreshold=.2;
const smooth=MathUtils.smoothstep;
export const rushHalfWidth=2.02,rushContact=2.54;
export const growth={
  id:'growth',effect:'growth',poses:[[0,1]],release:2.7,impact:3.14,recover:5.22,next:5.22,
  markers:[{at:.09,event:'shove'},{at:2.7,event:'steam'},{at:3.14,event:'roar'}]
};
const beat=5*beatSeconds,lock=2*beatSeconds,go=2.5*beatSeconds,brake=4.5*beatSeconds;
export const rushes=Array.from({length:3},(_,i)=>({
  i,start:i*beat,lock:i*beat+lock,go:i*beat+go,end:i*beat+brake
}));
const kneel=3*beat;
for(const r of rushes.slice(1))checkCadence('stampede',[rushes[r.i-1].end,r.go]);
export const stampede={
  id:'stampede',effect:'stampede',poses:[[0,1]],release:go,impact:go,recover:kneel+3,next:kneel+3,kneel,
  markers:rushes.flatMap(r=>[{at:r.lock,event:'lane',i:r.i},{at:r.go,event:'dash',i:r.i},{at:r.end,event:'stop',i:r.i}])
    .concat({at:kneel,event:'knee'})
};
export function rushAt(t){return rushes[Math.min(2,Math.max(0,Math.floor(t/beat)))];}
export function giantPhase(m,t){
  if(m===growth)return t<.52?'scatter':t<2.7?'capsule':t<3.14?'steam':'roar';
  if(t>=kneel)return 'kneel';
  const r=rushAt(t);
  return t<r.start+.43?'align':t<r.go?'scrape':t<r.end?'chargeRun':'brake';
}

export function startGrowth(w,player){
  const {mind,boss,clock}=w;
  mind.giant=true;
  mind.enraged=true;
  mind.pendingFlood=false;
  mind.recent.length=0;
  mind.plan=null;
  mind.speed=0;
  mind.pivoting=false;
  boss.stun=boss.shock=0;
  w.clearVolley();
  w.field.seals.length=0;
  w.field.charging=null;
  clock.selected=growth;
  clock.time=clock.cursor=0;
  w.origin.copy(boss.position);
  boss.yaw=Math.atan2(player.position.x-boss.position.x,player.position.z-boss.position.z);
}
export function giantEvent(w,player,event,i,damage){
  const {boss,clock}=w;
  if(event==='roar')boss.hp=boss.maxHp=phaseHealth;
  if(event==='shove'){
    player.yaw=boss.yaw+Math.PI;
    player.startHit(false,0,true);
  }
  if(event==='lane'){
    const n=new Vector3(Math.sin(boss.yaw),0,Math.cos(boss.yaw));
    const p=boss.position;
    const length=runway(p,n);
    const along=(player.position.x-p.x)*n.x+(player.position.z-p.z)*n.z;
    // The shoulder reaches the locked target on beat 3½. Once the lane
    // is committed, moving the hero cannot steer or accelerate the boss.
    const path=beatPath((along-rushContact)/length);
    w.lane={...rushes[i],n,origin:p.clone(),length,path,hit:false,parried:false};
  }
  if(event==='stop'){
    advanceGiant(w,player,damage);
    w.contacts[i]??='miss';
    w.lane=null;
  }
}
export function rushArrival(w,p){
  const r=w.lane;
  if(!r||r.hit||r.parried||w.clock.time>r.end)return Infinity;
  const dx=p.position.x-r.origin.x,dz=p.position.z-r.origin.z;
  const lateral=dx*r.n.z-dz*r.n.x;
  const along=dx*r.n.x+dz*r.n.z;
  if(Math.abs(lateral)>rushHalfWidth||along<0||between(r.origin,p.position))return Infinity;
  const dist=Math.max(0,along-Math.sqrt(rushContact**2-lateral**2));
  return dist<=r.length?r.go+(r.end-r.go)*arrivalAt(r.path,dist/Math.max(.001,r.length)):Infinity;
}
export function advanceGiant(w,player,damage){
  const {boss,clock:{time:t,move}}=w;
  if(move===growth){
    // Give the emerging shell room even when the previous attack ended on the rim.
    const radius=w.origin.length();
    boss.position.copy(w.origin).multiplyScalar(1-smooth(t,.18,2.55)*Math.max(0,1-5.3/Math.max(radius,.001)));
    return;
  }
  if(move!==stampede||t>=kneel)return;
  const r=rushAt(t),p=boss.position;
  if(t<r.lock){
    if(w.turnIndex!==r.i){
      w.turnIndex=r.i;
      w.turnStart=boss.yaw;
      // If the previous charge pinned the target at the edge, step back
      // into the court while turning so the next pass has a real runway.
      w.turnOrigin=p.clone();
      const n=player.position.clone().sub(p).normalize();
      const back=Math.max(0,5.6-runway(p,n));
      n.negate();
      w.turnBack=p.clone().addScaledVector(n,Math.min(back,runway(p,n)));
    }
    p.lerpVectors(w.turnOrigin,w.turnBack,smooth(t-r.start,0,.66));
    const delta=Math.atan2(player.position.x-p.x,player.position.z-p.z)-w.turnStart;
    const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
    if(t-r.start<.05)w.turnArc=arc;
    const continuous=arc+2*Math.PI*Math.round(((w.turnArc??arc)-arc)/(2*Math.PI));
    w.turnArc=continuous;
    boss.yaw=w.turnStart+continuous*smooth(t-r.start,0,.58);
  }
  const lane=w.lane;
  if(!lane||t<lane.go)return;
  const before=p.dot(lane.n);
  p.copy(lane.origin).addScaledVector(lane.n,lane.length*travelAt(lane.path,Math.min(1,(t-lane.go)/(lane.end-lane.go))));
  if(lane.hit)return;
  const dx=player.position.x-p.x,dz=player.position.z-p.z;
  const side=dx*lane.n.z-dz*lane.n.x,z=dx*lane.n.x+dz*lane.n.z;
  const struck=Math.abs(side)<=rushHalfWidth&&!between(p,player.position)&&Math.hypot(side,Math.max(0,z))<=rushContact&&z>=before-p.dot(lane.n)-.01;
  if(lane.parried&&t>=lane.at-1e-8){
    w.outcome='parry';
    boss.receive(damage,0,boss.yaw+Math.PI);
  }else if(!struck||lane.parried)return;
  else if(player.roll&&player.roll<.8)w.outcome='evade';
  else{
    player.yaw=boss.yaw+Math.PI;
    player.startHit(false,21,true);
    w.outcome='hit';
  }
  markStrike(w,player,w.outcome,.71);
  lane.hit=true;
  w.contacts[lane.i]=w.outcome;
}

export function giantPose(w){
  const t=w.clock.time;
  if(w.growing){
    return {clip:'idle',u:(t*.72)%1,group:'emerge',blend:.19,rest:smooth(t,.26,1.34)};
  }
  if(t>=kneel)return {clip:'stun',u:.32+.35*(.5-.5*Math.cos((t-kneel)*4.2)),blend:.24};
  return {clip:'walk',u:((t-rushAt(t).start)*1.16)%1,group:'stampede',blend:.14};
}
