export const rows=8,columns={idle:4,run:8,cheer:4};
export const facing=(yaw,azimuth)=>(Math.round((yaw-azimuth)*4/Math.PI)%8+8)%8;

export function animation(player,t,azimuth,cheer){
  const dir=facing(player.yaw,azimuth);
  const roll=player.roll;
  if(roll>0||player.velocity.lengthSq()>0){
    const phase=roll?roll:player.step/(Math.PI*2);
    return {action:'run',dir,frame:Math.floor(phase*8)%8,angle:roll?Math.PI*2*roll*(dir>4?1:-1):0};
  }
  const cycle=t%4.6;
  const blink=(cycle>3.9 && cycle<4.018)||(cycle>4.14&&cycle<4.22);
  const frame=blink?3:[0,1,0,2][Math.floor(t*2.9)%4];
  return {action:cheer||player.spark?'cheer':'idle',dir,frame,angle:0};
}
