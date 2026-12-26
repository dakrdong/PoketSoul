import power3v3 from '../sprites/autosprite/power/power3_60.png';
import power3v2 from '../sprites/autosprite/power/power3_30.png';
import power3v1 from '../sprites/autosprite/power/power3_0.png';
import power3v0 from '../sprites/autosprite/power/power3_-30.png';
import power2v3 from '../sprites/autosprite/power/power2_60.png';
import power2v2 from '../sprites/autosprite/power/power2_30.png';
import power2v1 from '../sprites/autosprite/power/power2_0.png';
import power2v0 from '../sprites/autosprite/power/power2_-30.png';
import power1v3 from '../sprites/autosprite/power/power1_60.png';
import power1v2 from '../sprites/autosprite/power/power1_30.png';
import power1v1 from '../sprites/autosprite/power/power1_0.png';
import power1v0 from '../sprites/autosprite/power/power1_-30.png';
import {powers,powerFrame,landingAge} from './power.js';
import {vitalMotion} from './vitals.js';
import hop_p60 from '../sprites/autosprite/classic/hop_p60.png';
import hop_p30 from '../sprites/autosprite/classic/hop_p30.png';
import hop_00 from '../sprites/autosprite/classic/hop_00.png';
import hop_m30 from '../sprites/autosprite/classic/hop_m30.png';
import {classicRows} from './classic-motion.js';
import poses_m30 from '../sprites/autosprite/classic/poses_m30.png';
import poses_00 from '../sprites/autosprite/classic/poses_00.png';
import poses_p30 from '../sprites/autosprite/classic/poses_p30.png';
import poses_p60 from '../sprites/autosprite/classic/poses_p60.png';
import screw from '../sprites/autosprite/classic/screw.png';
import idle from '../sprites/autosprite/idle.png';
import directLow from '../sprites/autosprite/direct/idle_m30.png';
import directMid from '../sprites/autosprite/direct/idle_p30.png';
import directHigh from '../sprites/autosprite/direct/idle_p60.png';
import run from '../sprites/autosprite/direct/run_00.png';
import roll from '../sprites/autosprite/direct/roll_00.png';
import clips from '../sprites/autosprite/clips.json';
import strikes from '../sprites/autosprite/combat/clips.json';
import {strikeSheets} from './strike-sheets.js';
import {fourthLanding} from './animation.js';

import walk from '../sprites/companion/tripo/atlas.json';
import run_m30 from '../sprites/autosprite/direct/run_m30.png';
import roll_m30 from '../sprites/autosprite/direct/roll_m30.png';
import run_p30 from '../sprites/autosprite/direct/run_p30.png';
import roll_p30 from '../sprites/autosprite/direct/roll_p30.png';
import run_p60 from '../sprites/autosprite/direct/run_p60.png';
import roll_p60 from '../sprites/autosprite/direct/roll_p60.png';
import walk_m30 from '../sprites/companion/tripo/atlas.png?view=0';
import walk_00 from '../sprites/companion/tripo/atlas.png?view=1';
import walk_p30 from '../sprites/companion/tripo/atlas.png?view=2';
import walk_p60 from '../sprites/companion/tripo/atlas.png?view=3';
export const query=new URLSearchParams(location.search);
export const turtle=query.get('hero')==='blastoise';
export const tripo=!turtle&&!query.has('review')&&query.get('tripo')==='1';
export const legacyModel=!turtle&&!query.has('review')&&!tripo&&query.get('model')==='legacy';
export const actionmesh=!turtle&&!query.has('review')&&!tripo&&!legacyModel&&query.get('sprite')!=='1';
export const bossActionmesh=!query.has('review')&&!tripo&&query.get('sprite')!=='1'&&query.get('bossSprite')!=='1';
export const heroName=turtle?'거북왕':'피카츄';
export const idleTakes=[directLow,idle,directMid,directHigh];
const classicViews=[poses_m30,poses_00,poses_p30,poses_p60];
const powerSheets={power1:[power1v0,power1v1,power1v2,power1v3],
  power2:[power2v0,power2v1,power2v2,power2v3],
  power3:[power3v0,power3v1,power3v2,power3v3]};
export const motionSheets=turtle?{walk:[walk_m30,walk_00,walk_p30,walk_p60]}:tripo?powerSheets:{
  ...powerSheets,
  ...Object.fromEntries(Object.keys(classicRows).map(k=>[k,classicViews])),
  sidestep:[hop_m30,hop_00,hop_p30,hop_p60],
  sideRoll:Array(4).fill(screw),
  idle:idleTakes,
  run:[run_m30,run,run_p30,run_p60],
  roll:[roll_m30,roll,roll_p30,roll_p60],
  ...strikeSheets
};
export const frameSize=turtle?[walk.w,walk.h,walk.ground]:[144,104,81];
export const viewHeights=[-30,0,30,60];
// From above, the paws and muzzle can extend past the footprint centre.
// Share the same pivot between the atlas, the shadow and the camera.
export const contactInset=turtle?walk.contactInset:[0,0,0,0];
export const initialPitch=viewHeights.includes(Number(query.get('pitch')))?viewHeights.indexOf(Number(query.get('pitch'))):1;
export const walkFrames=walk.walkCount;
const tau=Math.PI*2;
export function rollIndex(progress){
  return Math.min(clips.roll.count-1,Math.floor(progress*clips.roll.count));
}

// Six takeoff cels, three continuous strides, six slowing to rest.
// The middle section alone repeats and stays locked to ground distance.
export const gait={entry:6,count:clips.run.count-12,strides:3};
export function runIndex(distance){
  return gait.entry+Math.floor(distance/gait.strides*gait.count)%gait.count;
}
export function motionClock(){
  let cycle=0,prev=0,start=0,wasMoving=false;
  return (player,t,pose)=>{
    const u=player.step/tau;
    if(u<prev-.5)cycle=(cycle+1)%(turtle?2:3);
    else if(tripo&&u>prev+.5)cycle=(cycle+2)%3;
    prev=u;
    if(turtle){
      const moving=player.velocity.lengthSq()>.001;
      return {clip:'walk',index:moving?1+Math.floor((cycle%2+u)*walk.walkCount/2):0};
    }
    if(!player.stance)wasMoving=false;
    const vital=!tripo&&vitalMotion(player);
    if(vital)return vital;
    if(player.atk){
      const clip=player.atk==='atk_heavy'?'heavy'+pose.branch:player.atk;
      // Keep the launch pose until a follow-up or an actual drop. Playing
      // the landing here would rewind to the airborne cel on release.
      return {clip,index:clip==='atk4'?Math.min(22,pose.frame):pose.frame};
    }
    if(player.landing?.pose&&pose.action==='idle'){
      const dash=powers.power3;
      return {clip:'power3',index:powerFrame(dash,1+landingAge(player)/dash.dur)};
    }
    if(player.comboStep===4&&player.comboWindow>0){
      // The last tucked pose stays airborne until the next input or drop.
      const {fallStart,contact}=fourthLanding;
      const left=player.comboWindow;
      const index=left>contact?22+Math.max(0,Math.floor(3*(fallStart-left)/(fallStart-contact)))
        :25+Math.floor(3*(1-left/contact));
      return {clip:'atk4',index:Math.min(27,index)};
    }
    if(pose.action==='charge')return {clip:'charge',index:pose.frame};
    if(player.roll>0){
      return {clip:'roll',index:rollIndex(player.roll)};
    }
    if(player.stance>0){
      const distance=cycle+u;
      if(player.velocity.lengthSq()<=.0001){
        wasMoving=false;
        return {clip:'run',index:clips.run.count-1-Math.round((gait.entry-1)*player.stance),
          travel:(distance-start+gait.strides)%gait.strides};
      }
      if(!wasMoving||player.stance<1)start=distance;
      wasMoving=true;
      if(player.stance<1)return {clip:'run',index:Math.floor(player.stance*gait.entry),travel:0};
      const travel=(distance-start+gait.strides)%gait.strides;
      return {clip:'run',index:runIndex(travel),travel};
    }
    // The last landing cel is idle 0. Resume from there even if the
    // global clock happens to be mid-blink or halfway through a breath.
    const idleTime=player.afterFifth??t;
    return {clip:'idle',index:Math.floor(idleTime*clips.idle.fps)%clips.idle.count};
  };
}
export function motionCell({clip,index},dir){
  if(powers[clip])return [dir,index,8,powers[clip].frames];
  if(clip==='sidestep')return [index,0,8,1];
  if(Object.hasOwn(classicRows,clip))return [index,classicRows[clip],8,4];
  if(clip==='sideRoll')return [index%6,Math.floor(index/6),6,4];
  if(clip==='walk')return [dir,index,walk.directionsPerPitch,walk.walkCount+3];
  const {count,cols,rows}=clips[clip]||strikes[clip],slot=dir*count+index;
  return [slot%cols,Math.floor(slot/cols),cols,rows];
}
