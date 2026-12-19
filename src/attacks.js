// All timings are in game milliseconds. Duration includes recovery, excludes hitstop.
export const pilot={
  // Exposures 0–12 play in a buffered chain. The rest recover to idle.
  atk1:{ms:[26,23,23,17,12,9,33,12,11,12,13,14,16,19,20,22,26,32],
    hit:6,stroke:[3,9],stop:0,contactStop:24,push:[.20,.49]},
  atk2:{ms:[27,25,24,18,14,10,36,13,11,12,13,14,17,19,21,23,27,36],
    hit:6,stroke:[3,9],stop:0,contactStop:32,push:[.21,.50]},
  atk3:{ms:[22,25,15,14,14,14,13,13,9,8,9,8,9,8,9,8,14,9,9,8,9,8,9,8,
            10,11,11,12,13,17,22,23,36,53],
    hit:16,stroke:[8,24],stop:46,push:[.21,.64]},
  // Preserve the 199 ms tail contact and 416 ms cancel point. At 60 Hz
  // the inverted drawings each get a display interval even at full speed.
  atk4:{ms:[17,17,16,17,16,17,16,17,16,17,16,17,18,17,17,17,17,17,18,19,21,23,33,
            18,19,20,22,25],
    hit:12,stroke:[6,16],stop:42,push:[.12,.54]},
  // The landing's first 78 ms include the 58 ms stop applied by Player.
  atk5:{ms:[26,24,22,20,20,19,18,18,17,16,15,13,
            20,17,17,17,17,19,28,23,18,17,17,17,17,17,17,17,17,17,20,23,
            17,17,16], // settle into the existing idle atlas
    hit:12,stroke:[4,12],stop:58,push:[84/650,228/650]},
  atk_heavy:{ms:[22,22,23,24,26,28,30,33,33,26,18,15,27,23,20,20,23,25,29,32,33,33,28,27],
    hit:12,stop:50,push:[.30,.48]}
};
for(const track of Object.values(pilot)){
  let t=0;
  track.ends=track.ms.map(ms=>t+=ms);
  track.duration=t;
  track.impact=track.ends[track.hit-1]/t;
}

export function attackFrame(track,progress){
  const ms=progress*track.duration;
  const frame=track.ends.findIndex(end=>ms+1e-7<end);
  return frame<0?track.ends.length-1:frame;
}
export function attackTravel(track,progress){
  const [a,b]=track.push;
  const t=Math.max(0,Math.min(1,(progress-a)/(b-a)));
  return t*t*(3-2*t);
}

// Reach is measured on the ground from the point of discharge, in world units.
export const electric=[
  null,
  {name:'전격 찌르기',reach:1.80,halfWidth:.32,lunge:.64},
  {name:'부채꼴 방전',reach:2.25,halfAngle:Math.PI*.32,lunge:.40},
  {name:'회전 전격',reach:2.65,halfAngle:Math.PI,lunge:.20},
  {name:'낙뢰 강하',reach:3.20,halfAngle:Math.PI,lunge:1.15},
  {name:'대지 방전',reach:3.50,halfAngle:Math.PI,lunge:0}
];

export function inElectricRange(level,origin,yaw,target){
  const s=electric[level];
  if(!s)return false;
  const x=target.x-origin.x,z=target.z-origin.z;
  const across=x*Math.cos(yaw)-z*Math.sin(yaw);
  const forward=x*Math.sin(yaw)+z*Math.cos(yaw);
  if(s.halfWidth)return forward>=0&&forward<=s.reach&&Math.abs(across)<=s.halfWidth;
  return Math.hypot(x,z)<=s.reach&&Math.abs(Math.atan2(across,forward))<=s.halfAngle;
}
