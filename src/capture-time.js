// One clock for the painted cels and their one-shot cues, independent of FPS.
export const fps=24,landing=2.68;
const bounce=.196;
// Keep the rock itself quick. Add three frames of stillness on each hold.
export const rockFrames=10;
const first=84,second=first+rockFrames+16,third=second+rockFrames+19;
const shakeFrames=[first,second,third];
export const shakes=shakeFrames.map(f=>f/fps);
const lockFrame=third+rockFrames+22;
export const snap=lockFrame/fps,success=(lockFrame+9)/fps,rematch=success+8/fps;
export const cues=[
  [.82,'ballIn',.32,1],
  [2.09,'ballDrop',.21,1.55],
  [landing,'ballDrop',.51,.88],
  [landing+bounce,'ballDrop',.19,1.28],
  ...shakes.map((t,i)=>[t+1/fps,'ballShake',.31,1.05-.07*i]),
  [snap,'ballLock',.67,1]
];
export function wobble(t){
  for(let i=0;i<shakes.length;i++){
    const u=(t*fps-shakeFrames[i])/rockFrames;
    if(u>0&&u<1)return (i===1?-1:1)*Math.sin(u*Math.PI*2)*(1-u)*1.23;
  }
  return 0;
}
export function catchHeight(t){
  if(t<=2.22)return 1;
  if(t<landing)return 1-((t-2.22)/(landing-2.22))**2;
  const u=(t-landing)/bounce;
  return u<1?.12*4*u*(1-u):0;
}
