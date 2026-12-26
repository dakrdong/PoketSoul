import shellArt from '../sprites/companion/tripo/shell.json' with {type:'json'};
import {sheetTime} from './boss-patterns.js';
export {shellArt};

const spinPose=shellArt.at.indexOf(2000);
const planted=shellArt.tips[shellArt.at.indexOf(5970)][4];
export const fistHold=.62;
// The feet finish behind the impact mark by the reach of the braced pose.
// Use the field's 45 sprite dots per metre, independent of the camera.
export function landingStance(out,mark,yaw){
  const [x,,z]=planted,c=Math.cos(yaw),s=Math.sin(yaw);
  out.copy(mark);
  out.x-=(x*c+z*s)/45;
  out.z-=(z*c-x*s)/45;
}

// Draw about the fist through compression and recoil. Only blend back to
// the standing pivot after the hand has actually lifted off the ground.
function plantWeight(w){
  const {lock,crash}=w.shell,t=w.clock.time;
  if(t<=lock||t>=crash+.9)return 0;
  const u=Math.max(0,(t-crash-fistHold)/(.9-fistHold));
  return w.diveProgress*(1-u*u*(3-2*u));
}
export function shellAnchor(out,w){
  const weight=plantWeight(w);
  if(weight===1)return out.copy(w.aim);
  return out.copy(w.boss.position).addScaledVector(w.aim,weight).addScaledVector(w.end,-weight);
}
export function punchOffset(w,pose,pitch){
  const weight=plantWeight(w);
  if(!weight)return {x:0,y:0};
  const [x,,z]=w.clock.time>=w.shell.crash+fistHold?planted:shellArt.tips[pose.index][4];
  const a=pose.dir*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
  const tilt=Math.max(0,shellArt.angles[pitch])*Math.PI/180;
  return {x:-(x*c+z*s)*weight,y:-(z*c-x*s)*Math.sin(tilt)*weight};
}
// One turn has three sub-angles per octant. Both emitters and the body use
// the same snapped orientation even when the player orbits during the spin.
export function shellFrame(w,dir){
  const {spin,turn,kick}=w.shell,t=sheetTime(w.clock.move,w.clock.time);
  let index=shellArt.at.findLastIndex(at=>at<=t*1000+1e-6);
  if(t>=spin&&t<shellArt.at[spinPose+3]/1000){
    const step=Math.floor((Math.min(t,kick)-spin)*24/turn+1e-8);
    index=spinPose+step%3;
    dir=(dir+Math.floor(step/3))%8;
  }
  const cell=index*8+dir,capacity=shellArt.rows*shellArt.cols;
  return {index,dir,page:Math.floor(cell/capacity),cell:cell%capacity};
}
