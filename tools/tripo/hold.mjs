// Show existing rig poses as drawings: each one is held, nothing is
// interpolated between two of them, and the contact keeps its game time.
import {pilot} from '../../src/attacks.js';

// [first drawing on screen, drawing whose pose it shows]
export const keys={
  atk1:[[0,2],[3,4],[6,6],[8,9],[12,13],[16,17]],
  atk2:[[0,2],[3,4],[6,6],[8,9],[12,13],[16,17]],
  atk3:[[0,1],[2,5],[8,10],[13,16],[20,20],[24,25],[29,30],[32,33]],
  atk4:[[0,1],[3,5],[7,9],[12,12],[15,15],[18,19],[22,22],[24,25],[26,27]],
  atk5:[[0,2],[4,6],[8,9],[12,12],[15,16],[18,18],[20,22],[25,27],[30,31],[33,34]],
  heavy:[[0,2],[4,7],[9,10],[12,12],[14,14],[17,18],[20,21],[22,23]]
};
const track=name=>pilot[name]??pilot.atk_heavy;
const phaseOf=(t,i)=>i?t.ends[i-1]/t.duration:0;
const ramp=x=>Math.max(0,Math.min(1,x));
const steps=(u,n,at=.5)=>(Math.min(n-1,Math.floor(ramp(u)*n))+at)/n;

export function drawing(name,index){
  const list=keys[name]??keys.heavy;
  return list.findLast(([from])=>index>=from)[1];
}
// One layer only. A mix of two clips is an in-between as well.
export function holdPose(layers,{clip,index}){
  if(/^(atk|heavy)/.test(clip)){
    const pose=drawing(clip,index);
    return [[clip,phaseOf(track(clip),pose),1]];
  }
  const [name,u,,cel]=layers.reduce((a,b)=>b[2]>a[2]?b:a);
  if(name==='Walk'||name==='Run'){
    // Three strides share the sheet; keep the stride and round within it.
    const n=name==='Run'?4:6,phase=cel==null?u-.11+(u<.11):(cel-6)*3/26;
    const q=(Math.floor(phase*n)+.5)/n;
    return [[name,(q+.11)%1,1,6+q%3*26/3]];
  }
  if(name==='Idle')return [[name,steps(u,14),1]];
  if(name==='Down')return [[name,steps(u,3,1),1,cel==null?undefined:5*steps(u,3,1)]];
  if(name==='charge')return [[name,Math.floor(u*9)/9,1]];
  return [[name,steps(u,8),1]];
}
