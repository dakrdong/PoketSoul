import {powers,powerFrame} from './power.js';
import {pilot,attackFrame} from './attacks.js';
export const rows=8,columns={
  idle:10,run:15,cheer:12,charge:18,
  hit:12,knockdown:18,dash_fwd:12,dash_side:14,roll:27,jump:21,
  atk1:pilot.atk1.ms.length,atk2:pilot.atk2.ms.length,atk3:pilot.atk3.ms.length,atk4:pilot.atk4.ms.length,atk5:pilot.atk5.ms.length,atk_heavy:pilot.atk_heavy.ms.length
};
export const elevations=[-30,0,30,60];
// The lowest control is a ground-level camera preset. No view looks through the floor.
export const groundView=-15;
export const modelElevations=[0,15,30,45,60];
export const cameraFloor=.24;

// The side cels show the near eye and cheek together. Turn just the head
// toward the viewer, easing back to the travel direction as the camera rises.
export function gaitHeadYaw(dir,pitchDegrees,stride){
  const side=dir===2?-1:dir===6?1:0;
  return side*stride*(32*Math.PI/180)*Math.cos(pitchDegrees*Math.PI/180);
}

// Map the last drag interval onto the available clearance, even after zooming.
export function orbitPitch(requested,eyeY,distance){
  if(requested>=0)return requested;
  const travel=Math.min(1,requested/(groundView*Math.PI/180));
  return travel*Math.asin((cameraFloor-eyeY)/distance);
}
// A post-strike stance for the upper two views. Frames 0–2 use the existing
// 50 ms at the end of the attack. Everything after that is interruptible.
const breath=[5,6,7,8,9,10];
export const fifthReturn={
  start:32,ms:[17,17,16,48,68,190,130,100,200,120,140,38,55],
  cycle:[...breath,11,12,11,...breath,...breath]
};
const stancePeriod=fifthReturn.cycle.reduce((n,i)=>n+fifthReturn.ms[i],0);
function stanceFrame(age){
  let ms=age*1000;
  for(const i of [3,4]){
    if(ms<fifthReturn.ms[i])return i;
    ms-=fifthReturn.ms[i];
  }
  ms%=stancePeriod;
  for(const i of fifthReturn.cycle){
    if(ms<fifthReturn.ms[i])return i;
    ms-=fifthReturn.ms[i];
  }
  return breath[0];
}
const pitchBounds=[-15,15,45];
const pitchHysteresis=2.5;

// Hold the previous view for one extra degree at a boundary, including the 7 ↔ 0 seam.
const viewMargin=1;
export function facing(yaw,azimuth,previous){
  const octants=(yaw-azimuth)*4/Math.PI;
  if(previous!=null){
    const delta=octants-previous;
    if(Math.abs(delta-8*Math.round(delta/8))<=.5+viewMargin/45)return previous;
  }
  return (Math.round(octants)%8+8)%8;
}

export function modelPitchDegrees(elevationRad,previous){
  const degrees=Math.max(0,elevationRad)*180/Math.PI;
  if(modelElevations.includes(previous) && Math.abs(degrees-previous)<=7.5+viewMargin)return previous;
  const step=Math.round(degrees/15);
  return modelElevations[Math.min(modelElevations.length-1,step)];
}

// 4단계 고도(-30°, 0°, +30°, +60°)를 ±2.5° 히스테리시스로 선택해 경계 깜빡임을 막는다.
export function elevationTier(elevationRad,prev=1){
  const deg=elevationRad*180/Math.PI;
  let tier=Math.max(0,Math.min(elevations.length-1,prev));
  while(tier<pitchBounds.length && deg>pitchBounds[tier]+pitchHysteresis) tier++;
  while(tier>0 && deg<pitchBounds[tier-1]-pitchHysteresis) tier--;
  return tier;
}

// Nonuniform exposures: contact frames are brief, weight shifts get time to read.
const timing={
  hit:[4,5,5,6,8,10,8,6,6,6,7,8],
  knockdown:[4,4,3,3,3,4,5,6,7,5,5,6,9,10,8,6,6,6],
  dash_fwd:[8,7,6,5,5,4,5,6,7,8,9,10],
  dash_side:[9,7,6,5,4,4,4,4,5,5,6,7,9,11],
  jump:[4,4,4,4,4,5,6,6,7,7,6,6,5,6,6,6,3,3,3,3,2],
  roll:[7,6,5,5,4,4,4,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,4,5,6,6,7]
};
for(const [key,weights] of Object.entries(timing)){
  let t=0;
  const sum=weights.reduce((a,b)=>a+b);
  timing[key]=weights.map(w=>(t+=w)/sum);
}
function timed(name,u){
  const f=timing[name].findIndex(v=>u<v);
  return f<0?columns[name]-1:f;
}
// Use the very same contact boundaries in physics and in the cel selector.
export const airWindows={
  jump:[timing.jump[2],timing.jump[15]],
  roll:[timing.roll[3],timing.roll[21]]
};
export const fourthLanding={fallStart:.22,contact:.09};

export function animation(player,t,azimuth,cheer,elevation=0,prevPitch=1,prevDir){
  const dir=facing(player.yaw,azimuth,prevDir);
  const pitch=elevationTier(elevation,prevPitch);
  if(player.knockdown>0){
    const frame=timed('knockdown',player.knockdown);
    return {action:'knockdown',dir,pitch,frame,angle:0,flipX:0};
  }
  if(player.hit>0){
    const frame=timed('hit',player.hit);
    return {action:'hit',dir,pitch,frame,angle:0,flipX:0};
  }
  if(player.dashFwd>0){
    const frame=timed('dash_fwd',player.dashFwd);
    return {action:'dash_fwd',dir,pitch,frame,angle:0,flipX:0};
  }
  if(player.dashSide>0){
    const frame=timed('dash_side',player.dashSide);
    // 기본 dash_side 시트는 좌측(+X) 스텝 기준. 우측(-X) 스텝 시 대칭 행 + 수평 반전으로 정면 방향을 유지한다.
    const flipX=player.sideDir<0?1:0;
    const rowDir=flipX?(8-dir)%8:dir;
    return {action:'dash_side',dir:rowDir,pitch,frame,angle:0,flipX};
  }
  if(player.atk){
    const cols=columns[player.atk];
    const track=pilot[player.atk];
    const frame=powers[player.atk]?powerFrame(powers[player.atk],player.atkT):track?attackFrame(track,player.atkT):Math.min(cols-1,Math.floor(player.atkT*cols));
    const pose={action:player.atk,dir,pitch,frame,angle:0,flipX:0,branch:player._atkChainFrom||1};
    if(player.atk==='atk1'||player.atk==='atk2'||player.atk==='atk4'){
      const elapsed=player.atkT*track.duration-(track.ends[frame-1]??0);
      pose.fraction=Math.max(0,Math.min(.999999,elapsed/track.ms[frame]));
    }
    if(pitch>=2&&player.atk==='atk5'&&frame>=fifthReturn.start)pose.returnFrame=frame-fifthReturn.start;
    return pose;
  }
  if(player.comboStep===4 && player.comboWindow>0){
    if(player.comboWindow<=fourthLanding.contact){
      const u=1-player.comboWindow/fourthLanding.contact;
      const frame=timed('jump',airWindows.jump[1]+u*(1-airWindows.jump[1]));
      return {action:'jump',dir,pitch,frame,angle:0,flipX:0};
    }
    if(player.height<.32)return {action:'jump',dir,pitch,frame:15,angle:0,flipX:0};
    return {action:'atk4',dir,pitch,frame:columns.atk4-1,angle:0,flipX:0};
  }
  if(player.roll>0){
    const frame=timed('roll',player.roll);
    return {action:'roll',dir,pitch,frame,angle:0,flipX:0};
  }
  if(player.jump>0){
    const frame=timed('jump',player.jump);
    return {action:'jump',dir,pitch,frame,angle:0,flipX:0};
  }
  if(player.velocity.lengthSq()>0){
    const phase=player.step/(Math.PI*2);
    // 출발과 정지 사이에 12칸 보행 주기를 반복한다.
    const runFrame=player.stance<.72?0:1+Math.floor(phase*12)%12;
    return {action:'run',dir,pitch,frame:runFrame,angle:0,flipX:0};
  }
  if(!player.spark && player.stance>.25){
    return {action:'run',dir,pitch,frame:player.stance>.65?13:14,angle:0,flipX:0};
  }
  const combat=player.combat;
  if(combat?.charging||combat?.release>0){
    const u=combat.chargeTime;
    const frame=!combat.charging?Math.min(17,14+Math.floor((.18-combat.release)/.045))
      :u<.2?Math.floor(u/.05):4+Math.floor((u-.2)*15+(u-.2)**2*.58)%10;
    return {action:'charge',dir,pitch,frame,angle:0,flipX:0};
  }
  if(!cheer&&!player.spark&&player.afterFifth!=null){
    if(pitch>=2)return {action:'idle',dir,pitch,frame:0,returnFrame:stanceFrame(player.afterFifth),angle:0,flipX:0};
    t=Math.max(0,player.afterFifth-.17);
  }
  const cycle=t%4.6;
  const blink=(cycle>3.9 && cycle<4.018)||(cycle>4.14&&cycle<4.22);
  const frame=cheer||player.spark ? Math.floor((player.spark||((t*1.35)%1))*columns.cheer)
    : blink?8+Math.floor(t*25)%2:Math.floor(t*5.8)%8;
  return {action:cheer||player.spark?'cheer':'idle',dir,pitch,frame,angle:0,flipX:0};
}
