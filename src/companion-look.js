// One octant of neck travel either way, with a dead band at the boundary.
// Both headings are measured in the field, independently of camera orbit.
export function lookStep(player,target,previous=0){
  if(!target||target.hp<=0||player.jump||player.velocity.lengthSq()>.001||player.busy())return 0;
  const dx=target.position.x-player.position.x,dz=target.position.z-player.position.z;
  if(dx*dx+dz*dz<.01)return 0;
  const relative=Math.atan2(dx,dz)-player.yaw;
  const angle=Math.atan2(Math.sin(relative),Math.cos(relative))*180/Math.PI;
  const side=Math.sign(angle),same=previous===side;
  if(Math.abs(angle)<(same?17:26)||Math.abs(angle)>(same?116:108))return 0;
  return side;
}
