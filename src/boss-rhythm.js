// Contacts use quarter-beat subdivisions of the 120 BPM combat score.
// The recovery starts at the incoming beat, not at the leading edge of F.
import {parryWindow} from './practice-orbs.js';
export const bossBpm=120,beatSeconds=60/bossBpm;
export const parryRearm=.06,parrySpin=.30,minSpacing=.375;
export function checkCadence(id,times){
  for(let j=1;j<times.length;j++){
    const gap=times[j]-times[j-1];
    if(!Number.isFinite(gap)||gap+1e-8<Math.max(minSpacing,parryWindow+parryRearm,parrySpin))
      throw Error(id+'의 연속 패링 간격이 너무 짧습니다.');
  }
}
export function onBeat(move){
  return !!(move.fortress||move.boxing||move.shell||move.surf||move.march||move.hydro||
    (move.iron&&!move.counter)||move.id==='stampede'||move.id==='salvo'||move.id==='radial');
}

// A monotone change of speed through one fixed waypoint. The tangents
// match on both sides. A dodge never moves the waypoint after commitment.
export function beatPath(fraction,at=.5){
  if(!(fraction>1e-6&&fraction<1-1e-6&&at>0&&at<1))return null;
  const slope=Math.min(fraction/at,(1-fraction)/(1-at));
  return {fraction,at,slope};
}
export function travelAt(path,u){
  if(!path||u<=0||u>=1)return u;
  const {fraction:f,at:a,slope:k}=path;
  const d=u-a;
  return f+k*d+d*d*(d<0?(k*a-f)/(a*a):(1-f-k*(1-a))/((1-a)*(1-a)));
}
// Invert the same curve for the gold cue, including targets moving along it.
export function arrivalAt(path,x){
  if(!path||x<=0||x>=1)return x;
  const {fraction:f,at:a,slope:k}=path;
  const d=x-f;
  if(Math.abs(d)<1e-9)return a;
  const b=d<0?(k*a-f)/(a*a):(1-f-k*(1-a))/((1-a)*(1-a));
  return a+2*d/(k+Math.sqrt(Math.max(0,k*k+4*b*d)));
}
