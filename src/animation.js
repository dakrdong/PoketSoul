export const rows=8,columns={idle:4,run:8,cheer:4};
export const elevations=[-30,0,30,60];
const pitchBounds=[-15,15,45];
const pitchHysteresis=2.5;

export const facing=(yaw,azimuth)=>(Math.round((yaw-azimuth)*4/Math.PI)%8+8)%8;

// 4단계 고도(-30°, 0°, +30°, +60°)를 ±2.5° 히스테리시스로 선택해 경계 깜빡임을 막는다.
export function elevationTier(elevationRad,prev=1){
  const deg=elevationRad*180/Math.PI;
  let tier=Math.max(0,Math.min(elevations.length-1,prev));
  while(tier<pitchBounds.length && deg>pitchBounds[tier]+pitchHysteresis) tier++;
  while(tier>0 && deg<pitchBounds[tier-1]-pitchHysteresis) tier--;
  return tier;
}

export function animation(player,t,azimuth,cheer,elevation=0,prevPitch=1){
  const dir=facing(player.yaw,azimuth);
  const pitch=elevationTier(elevation,prevPitch);
  const roll=player.roll;
  if(roll>0||player.velocity.lengthSq()>0){
    const phase=roll?roll:player.step/(Math.PI*2);
    return {action:'run',dir,pitch,frame:Math.floor(phase*8)%8,angle:roll?Math.PI*2*roll*(dir>4?1:-1):0};
  }
  const cycle=t%4.6;
  const blink=(cycle>3.9 && cycle<4.018)||(cycle>4.14&&cycle<4.22);
  const frame=blink?3:[0,1,0,2][Math.floor(t*2.9)%4];
  return {action:cheer||player.spark?'cheer':'idle',dir,pitch,frame,angle:0};
}
