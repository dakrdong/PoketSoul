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
import {dalsom} from './hero-theme.js';

import walk from '../sprites/companion/walk.json';
import run_m30 from '../sprites/autosprite/direct/run_m30.png';
import roll_m30 from '../sprites/autosprite/direct/roll_m30.png';
import run_p30 from '../sprites/autosprite/direct/run_p30.png';
import roll_p30 from '../sprites/autosprite/direct/roll_p30.png';
import run_p60 from '../sprites/autosprite/direct/run_p60.png';
import roll_p60 from '../sprites/autosprite/direct/roll_p60.png';
import walk_m30 from '../sprites/companion/walk_m30.png';
import walk_00 from '../sprites/companion/walk_00.png';
import walk_p30 from '../sprites/companion/walk_p30.png';
import walk_p60 from '../sprites/companion/walk_p60.png';
export const query=new URLSearchParams(location.search);
export const turtle=query.get('hero')==='blastoise';
export {dalsom};
export const heroName=turtle?'거북왕':dalsom?'달솜':'피카츄';
export const idleTakes=[directLow,idle,directMid,directHigh];
// 달솜 is always drawn live from its model and has no sheets.
export const motionSheets=turtle?{walk:[walk_m30,walk_00,walk_p30,walk_p60]}:dalsom?{}:{
  idle:idleTakes,
  run:[run_m30,run,run_p30,run_p60],
  roll:[roll_m30,roll,roll_p30,roll_p60],
  ...strikeSheets
};
export const frameSize=turtle?[walk.w,walk.h,walk.ground]:[144,104,81];
export const viewHeights=[-30,0,30,60];
// From above, the paws and muzzle can extend past the footprint centre.
// Share the same pivot between the atlas, the shadow and the camera.
export const contactInset=turtle?[0,0,12,48]:[0,0,0,0];
export const initialPitch=viewHeights.includes(Number(query.get('pitch')))?viewHeights.indexOf(Number(query.get('pitch'))):1;
export const walkFrames=walk.count;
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
    prev=u;
    if(turtle){
      const moving=player.velocity.lengthSq()>.001;
      return {clip:'walk',index:moving?1+Math.floor((cycle%2+u)*walk.count/2):0};
    }
    if(!player.stance)wasMoving=false;
    if(player.atk){
      const clip=player.atk==='atk_heavy'?'heavy'+pose.branch:player.atk;
      // Keep the launch pose until a follow-up or an actual drop. Playing
      // the landing here would rewind to the airborne cel on release.
      return {clip,index:clip==='atk4'?Math.min(22,pose.frame):pose.frame};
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
        return {clip:'run',index:clips.run.count-1-Math.round((gait.entry-1)*player.stance)};
      }
      if(!wasMoving||player.stance<1)start=distance;
      wasMoving=true;
      if(player.stance<1)return {clip:'run',index:Math.floor(player.stance*gait.entry)};
      return {clip:'run',index:runIndex((distance-start+gait.strides)%gait.strides)};
    }
    // The last landing cel is idle 0. Resume from there even if the
    // global clock happens to be mid-blink or halfway through a breath.
    const idleTime=player.afterFifth??t;
    return {clip:'idle',index:Math.floor(idleTime*clips.idle.fps)%clips.idle.count};
  };
}
export function motionCell({clip,index},dir){
  if(clip==='walk')return [dir,index,walk.cols,walk.rows];
  const {count,cols,rows}=clips[clip]||strikes[clip],slot=dir*count+index;
  return [slot%cols,Math.floor(slot/cols),cols,rows];
}
