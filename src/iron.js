import {markStrike} from './boss-contact.js';
import {bossTravel} from './giant-arena.js';
import {boxingContains} from './turtle-contact.js';
import {sheetTime} from './boss-patterns.js';
import {MathUtils} from 'three';
import ironArt from '../sprites/companion/tripo/iron.json' with {type:'json'};
export {ironArt};
const smooth=MathUtils.smoothstep;

// Read the stance at contact time. Player integration ends at that contact
// before WaterCannon advances its clock for the same slice of simulation.
// The paired cannon bases turn rigidly with the shell. Their perpendicular
// points out of the exposed belly, including the small offset of each cel.
export function bellyYaw(w,t=w.clock.time){
  const [,,left,right]=ironArt.tips[ironFrame(w,t)];
  return w.boss.yaw+Math.atan2(left[2]-right[2],right[0]-left[0]);
}
export function catchesIron(w,step,source){
  if(!w?.iron||!w.active)return false;
  const {time,move}=w.clock,t=time+step;
  if(t<move.iron.open-1e-9||t>=(move.counter?move.signal:move.impact)-1e-9)return false;
  const dx=source.x-w.boss.position.x,dz=source.z-w.boss.position.z;
  const yaw=bellyYaw(w,t);
  if(dx*Math.sin(yaw)+dz*Math.cos(yaw)>=Math.hypot(dx,dz)*Math.cos(70*Math.PI/180))return false;
  if(move.counter)w.ironCaught=true;
  return true;
}

export function ironFrame(w,t=w.clock.time){
  const m=w.clock.move;
  if(t<0||t>=m.recover)return -1;
  let ms=sheetTime(m,t)*1000;
  if(m.counter){
    if(t>=m.iron.settle)ms=500*Math.max(0,1-(t-m.iron.settle)/m.iron.unwind);
    else if(t>=m.signal)ms=740;
    else if(t>=m.iron.open)ms=Math.floor((t-m.iron.open)/.25)%2?740:500;
  }
  return ironArt.at.findLastIndex(at=>at<=ms+1e-6);
}

// Freeze the aim and the stopping point together. A side roll after the
// warning must never drag the shell around the corner.
export function startCounter(w,player){
  const {clock,boss}=w;
  clock.selected=clock.move.counter;
  clock.time=clock.move.signal;
  clock.cursor=0;
  w.ironCaught=false;
  const dx=player.position.x-boss.position.x,dz=player.position.z-boss.position.z;
  boss.yaw=Math.atan2(dx,dz);
  w.origin.copy(boss.position);
  w.aim.copy(player.position);
  const travel=bossTravel(w,MathUtils.clamp(Math.hypot(dx,dz)-boss.clearance,0,1.85));
  w.end.copy(boss.position);
  w.end.x+=travel*Math.sin(boss.yaw);
  w.end.z+=travel*Math.cos(boss.yaw);
}

export function moveIron(w){
  const {clock,boss,origin,end}=w,{move:m,time:t}=clock;
  if(m.counter)return;
  const push=smooth(t,m.release,m.impact);
  const coil=.95*smooth(t,m.signal,m.release)*(1-push);
  const bounce=(w.contacts[0]==='parry'?.64:.19)*smooth(t,m.impact,m.impact+.29);
  const shift=bossTravel(w,origin.distanceTo(end)*push-coil-bounce);
  boss.position.copy(origin);
  boss.position.x+=Math.sin(boss.yaw)*shift;
  boss.position.z+=Math.cos(boss.yaw)*shift;
}

export function ironRange(w,player,i){
  if(w.clock.move.counter)return player.position.distanceToSquared(w.boss.position)<=(w.iron.radius*w.scale)**2;
  const center=i?w.boss.position:w.end;
  const dx=player.position.x-center.x,dz=player.position.z-center.z;
  const s=Math.sin(w.boss.yaw),c=Math.cos(w.boss.yaw);
  const z=(dx*s+dz*c)/w.scale,x=(dx*c-dz*s)/w.scale;
  return boxingContains(i?'slap':'bash',x,z,player.height,i?0:-.1);
}

export function ironHit(w,player,i,damage){
  moveIron(w);
  if(!i)w.aim.copy(player.position);
  if(w.counter===i){
    w.outcome='parry';
    w.boss.receive(damage,0,w.boss.yaw+Math.PI);
  }else if(!ironRange(w,player,i))w.outcome='miss';
  else if(w.dodgedBreaker||player.roll&&player.roll<.8)w.outcome='evade';
  else if(i===1&&w.frontal(player)&&player.blockImpact(.32,20))w.outcome='block';
  else{
    w.outcome='hit';
    if(!i&&player.guarding)w.ironShield={position:player.position.clone(),yaw:player.yaw};
    player.yaw=Math.atan2(w.boss.position.x-player.position.x,w.boss.position.z-player.position.z);
    if(w.clock.move.counter)player.startHit(false,25,true);
    else player.startHit(false,i?20:32);
  }
  markStrike(w,player,w.outcome,i?.73:.54);
  w.contacts.push(w.outcome);
}

// The stance already faces away. Wind back slightly, then make two turns.
export function cycloneYaw(clock){
  const {time:t,move:m}=clock;
  if(!m.counter||t<m.signal)return 0;
  const {cyclone,settle}=m.iron;
  const spin=smooth(t,cyclone-.14,settle);
  return -.48*smooth(t,m.signal,cyclone)*(1-spin)+4*Math.PI*spin;
}
