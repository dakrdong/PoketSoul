import {markStrike} from './boss-contact.js';
import {bossTravel} from './giant-arena.js';
import {boxingContains} from './turtle-contact.js';
import {MathUtils} from 'three';
import boxingArt from '../sprites/companion/tripo/boxing.json' with {type:'json'};
export {boxingArt};

// Match the projection used by the sprite rig. Read the actual knuckle
// centre on the contact cel for both the vertical test and the spark.
const fieldPixels=180/(2*6.32*Math.tan(35*Math.PI/360));
export function jabHeight(beat){
  const cell=boxingArt.at.indexOf(Math.round(beat*1000));
  return boxingArt.tips[cell][5][1]/fieldPixels;
}

// The two strips share the opening, including the recoil of the second jab.
export function boxingFrame(w){
  const {time,move}=w.clock;
  if(time<0||time>=move.recover)return -1;
  const {at,split,shoulderStart}=boxingArt;
  const spin=move.boxing.kind==='spin';
  const ms=time*1000+1e-6;
  const first=ms<at[split]?0:spin?shoulderStart:split;
  const last=first===0?split:spin?at.length:shoulderStart;
  let i=first;
  while(i+1<last&&at[i+1]<=ms)i++;
  return i;
}

// Only the high guard can reset its footing. Sample the target once during
// the pause, never the dodge button. Finish turning before the parry cue.
export function pivotBoxing(w,player){
  const dx=player.position.x-w.origin.x,dz=player.position.z-w.origin.z;
  const yaw=w.boss.yaw,delta=Math.atan2(dx,dz)-yaw;
  const limit=Math.PI/3;
  w.boxTurn={yaw,turn:MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-limit,limit)};
}

// The shoulder takes half a step and the roll carries the shell forward.
function travel(w,t){
  const ease=(a,b)=>MathUtils.smoothstep(t,a,b);
  // Both feet stay planted until the shoulder step or the cross.
  if(w.boxing.kind==='spin')return .62*ease(1.47,1.75)+.16*ease(2.1,2.3)+.14*ease(2.31,2.98);
  return .45*ease(2.31,2.54)+2.22*ease(2.65,3.44);
}
export function moveBoxing(w){
  if(w.boxTurn){
    const {yaw,turn}=w.boxTurn;
    w.boss.yaw=yaw+turn*MathUtils.smoothstep(w.clock.time-w.boxing.pivot,0,.21);
  }
  const d=bossTravel(w,travel(w,w.clock.time)*w.scale);
  w.boss.position.copy(w.origin);
  w.boss.position.x+=d*Math.sin(w.boss.yaw);
  w.boss.position.z+=d*Math.cos(w.boss.yaw);
}

// Physical reach is shared with the playable moves in turtle-contact.js.
// harm is taken from the hero's 100 health when the hit lands.
// The hook and the tail sweep a sector. Straight hits have a narrow lane.
const blows={
  jab:     {harm:8,cost:10,delay:.14,light:true,socket:5},
  cross:   {harm:18,cost:20,delay:.24,socket:4},
  tumble:  {harm:22,cost:24,delay:.30,socket:8},
  low:     {harm:18,cost:24,delay:.27,socket:7},
  shoulder:{harm:18,cost:18,delay:.21,socket:6},
  hook:    {harm:12,cost:16,delay:.17,light:true,socket:5},
  tail:    {harm:20,cost:24,delay:.27,socket:7}
};
export function boxingSocket(event){return blows[event].socket;}
// Turn once about the planted boss, starting at its back. Keep the seam
// on the rear ray, so the front, flanks and rear get distinct contact times.
export function lowAngle({start,end},time){
  return 2*Math.PI*((time-start)/(end-start)-.5);
}
export function lowArrival(w,player){
  const {start,end}=w.boxing.low;
  const delta=Math.atan2(player.position.x-w.boss.position.x,player.position.z-w.boss.position.z)-w.boss.yaw;
  const u=(delta/(2*Math.PI)+.5+1e-10);
  return start+(end-start)*(u-Math.floor(u));
}
export function lowThreat(w,player,i,window){
  if(w.contacts[i]||w.counter===i||!boxingRange(w,player,i))return false;
  const left=lowArrival(w,player)-w.clock.time;
  return left>=-1e-9&&left<=window+1e-9;
}
export function boxingRange(w,player,i){
  const {event,at}=w.boxing.strikes[i];
  // The lowered boss glove is centred at .81–.84, plus its lower rim.
  if((event==='jab'||event==='cross')&&player.height>1)return false;
  if(event==='low')return boxingContains(event,0,w.boss.position.distanceTo(player.position)/w.scale,player.height);
  const s=Math.sin(w.boss.yaw),c=Math.cos(w.boss.yaw);
  const d=bossTravel(w,travel(w,at)*w.scale);
  const dx=player.position.x-w.origin.x-d*s,dz=player.position.z-w.origin.z-d*c;
  const x=(dx*c-dz*s)/w.scale,z=(dx*s+dz*c)/w.scale;
  // Include the portion swept by the rolling shell, but never the rear.
  const back=event==='tumble'?travel(w,2.65)-travel(w,at):0;
  return boxingContains(event,x,z,player.height,back);
}
export function boxingHit(w,player,i,damage){
  moveBoxing(w);
  const {event}=w.boxing.strikes[i],b=blows[event];
  if(event==='low'){
    if(w.contacts[i])return;
    const remaining=(w.lowParryAt??lowArrival(w,player))-w.clock.time;
    const crossed=remaining<=1e-9&&w.lowLead>0&&w.lowLead-remaining<.25;
    w.lowLead=remaining;
    if((!crossed&&Math.abs(remaining)>1e-9)||w.counter!==i&&!boxingRange(w,player,i)){
      if(w.clock.time>=w.boxing.low.end-1e-9)w.contacts[i]='miss';
      return;
    }
    w.lowHitAt=w.clock.time;
  }
  if(w.counter===i){
    w.outcome='parry';
    w.boss.receive(damage,0,w.boss.yaw+Math.PI);
  }else if(!boxingRange(w,player,i))w.outcome='miss';
  else if(player.roll&&player.roll<.8)w.outcome='evade';
  else if(w.frontal(player)&&player.blockImpact(b.delay,b.cost))w.outcome='block';
  else{
    w.outcome='hit';
    player.yaw=event==='low'?Math.atan2(w.boss.position.x-player.position.x,w.boss.position.z-player.position.z):
      w.boss.yaw+Math.PI;
    player.startHit(!!b.light,b.harm);
  }
  if(event!=='jab'&&event!=='low'||w.outcome==='parry'&&w.answer)
    markStrike(w,player,w.outcome,event==='low'?.27:event==='tail'?.48:event==='jab'?.8:.75);
  w.contacts.push(w.outcome);
  w.aim.copy(player.position);
}
