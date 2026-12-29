import {MathUtils} from 'three';
import {localOffset,worldPoint,inSector} from './contact.js';

// Measured from the game skin at extension, including the victim's radius.
// X is signed. A straight never reaches the opposite shoulder or behind the fist.
export const lanes={
  jab:[.29,2.52,.56,1.10],
  cross:[-.32,2.70,.40,1.13],
  shoulder:[-.23,1.92,.56,1.12],
  tumble:[0,1.35,.85,1.03],
  bash:[0,1.40,1.02,1.1]
};
export const lowReach=2.85;
export const sweeps={
  low:[lowReach,Math.PI,.57],hook:[2.83,1.03,1.07],
  tail:[2.82,1.18,1.02],slap:[2.68,1.04,1.02]
};
export function boxingContains(event,x,z,base=0,back=0){
  const lane=lanes[event];
  if(lane){
    const [side,front,r,y]=lane;
    if(z<back||base>y+.16)return false;
    return Math.hypot(x-side,Math.max(0,z-front))<=r+1e-9;
  }
  const [reach,half,y]=sweeps[event];
  return base<=y+.19&&inSector(Math.abs(Math.atan2(x,z)),Math.hypot(x,z),half,reach,0);
}

// Tail angles sampled on the low sweep at 5% clip intervals. Warp the
// animation to the angular clock used by both lowArrival and the hero.
const lowKeys=[[0,.235],[.065,.30],[.13,.35],[.203,.40],[.333,.45],[.5,.50],
  [.63,.55],[.765,.60],[.875,.65],[.933,.70],[1,.764]];
export function lowPhase(f){
  for(let i=1;i<lowKeys.length;i++){
    const [b,y]=lowKeys[i],[a,x]=lowKeys[i-1];
    if(f<=b)return MathUtils.lerp(x,y,(f-a)/(b-a));
  }
  return .764;
}
export function heroLowPhase(u){
  if(u<.24)return .235*u/.24;
  if(u>.72)return .764+.236*(u-.72)/.28;
  return lowPhase((u-.24)/.48);
}

export const flight=.27;
const crest=.59;
export function surfRadius(spec,u){
  const [a,,b]=spec.hits;
  return a.reach*MathUtils.clamp(u<crest?(u-a.at)/(crest-a.at):(b.at-u)/(b.at-crest),0,1);
}
export function jetPoint(shot,side,progress){
  // The streams converge at shoulder height before entering the damage lane.
  const f=MathUtils.clamp(progress,0,1);
  const to=worldPoint(shot,.24*side,.91-.37*f,1.55+(shot.reach-1.55)*f);
  if(progress>=0)return to;
  const port=shot.ports?.[side<0?0:1]??worldPoint(shot,1.65*side,3.4,.4);
  const s=Math.min(1,-progress/jetLead);
  to.lerp(port,s);
  to.y-=.38*Math.sin(s*Math.PI);
  return to;
}
export const jetLead=.22;
export function jetProgress(age){return age/flight*(1+jetLead)-jetLead;}

export function footprint(p,move,h){
  if(move==='hammer')return {position:worldPoint(p,-.92,0,1.72),radius:1.45};
  if(h.fx==='meteor')return {position:worldPoint(p,-.80,0,1.29),radius:h.reach};
  return {position:p.position.clone(),radius:h.reach};
}

const events={jab:['jab'],cross:['cross'],lowTail:['low'],spinCombo:['shoulder','hook','tail'],
  ironCounter:['bash','slap'],roll:['tumble'],shoulder:['shoulder']};
export function jetContact(shot,target,previous,age){
  const {x,z}=localOffset(shot,target.position);
  const f=(z-1.55)/(shot.reach-1.55);
  return (target.water?.height??0)<=1.2&&f>=0&&f<=1&&
    f>=jetProgress(previous)-1e-8&&f<=jetProgress(age)+1e-8&&
    Math.abs(Math.abs(x)-.24)<=shot.width+.24;
}

export function heroContact(move,spec,i,area,target,prev,u){
  const h=spec.hits[i],base=target.water?.height??0;
  const {x,z}=localOffset(area,target.position),gap=Math.hypot(x,z);
  const event=events[move]?.[i];
  if(event){
    if(event==='low'){
      const phase=.48+.24*Math.atan2(x,z)/Math.PI;
      if(phase<prev-1e-8||phase>u+1e-8)return false;
    }
    return boxingContains(event,x,z,base);
  }
  if(h.fx==='hydro')return z>=1.45&&z<=h.reach&&Math.abs(x)<=h.width+.24&&base<=1.6;
  if(base>.72)return false;
  if(h.fx==='surfOut'||h.fx==='surfIn'){
    if(i===0&&prev>crest||i===1&&u<crest)return false;
    const a=surfRadius(spec,i?Math.max(prev,crest):Math.min(prev,crest));
    const b=surfRadius(spec,i?Math.max(u,crest):Math.min(u,crest));
    return gap>=Math.min(a,b)-1e-8&&gap<=Math.max(a,b)+1e-8;
  }
  return gap<=area.radius+1e-8&&(move==='hammer'||h.arc>=179||Math.abs(Math.atan2(x,z))<=h.arc*Math.PI/180);
}
