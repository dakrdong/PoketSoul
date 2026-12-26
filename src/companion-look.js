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

// A stationary boss turns the neck in world space. Ease back to neutral
// directly behind the shell rather than flipping sides at the angle seam.
export const headSteps=6,headDegrees=9;
export function bossGaze(){
  let angle,level,step=0;
  return (boss,player,dt,az=0,dir=0)=>{
    const dx=player.position.x-boss.position.x,dz=player.position.z-boss.position.z;
    const a=Math.atan2(dx,dz)-boss.yaw;
    const yaw=Math.atan2(Math.sin(a),Math.cos(a))*180/Math.PI;
    const limit=headSteps*headDegrees;
    const rear=Math.max(0,Math.min(1,(180-Math.abs(yaw))/35));
    const goal=dx*dx+dz*dz<.01?0:Math.max(-limit,Math.min(limit,yaw))*rear;
    angle??=goal;
    const delta=goal-angle;
    angle+=Math.sign(delta)*Math.min(dt*200,Math.abs(delta)*(1-Math.exp(-14*dt)));
    // Quantize only once, after compensating for the snapped body view.
    // Rounding both angles separately flickers while the camera orbits.
    const error=boss.yaw-az-dir*Math.PI/4;
    const view=angle+Math.atan2(Math.sin(error),Math.cos(error))*180/Math.PI;
    if(Math.abs(view-step*headDegrees)>headDegrees*.60){
      step=Math.max(-headSteps,Math.min(headSteps,Math.round(view/headDegrees)));
    }
    const height=(player.height??0)+(player.roll?.37:.69)-(boss.water?.height??0);
    level??=height;
    level+=(height-level)*(1-Math.exp(-19*dt));
    return {degrees:angle,step,level};
  };
}
