// Each column is one drawn pose. Keep the base artwork on the original grid.
export const classicRows={backstep:1,barrier:2,guardwalk:3};
const tumble=[0,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,23,24,25];
export function classicMotion(p,base,pitch,dir){
  if(p.backstep)return {clip:'backstep',index:Math.min(7,Math.floor(p.roll*8))};
  if(p.roll){
    if(p.rollSide)return {clip:'sideRoll',index:Math.min(11,Math.floor(p.roll*12))+(p.rollSide<0?12:0)};
    return {clip:'roll',index:tumble[Math.min(tumble.length-1,Math.floor(p.roll*tumble.length))]};
  }
  const moving=p.velocity.lengthSq()>0;
  const phase=p.gaitSide>0?-p.step:p.step;
  const step=Math.floor((phase/(2*Math.PI)+1)%1*8);
  if(p.blockDelay>0&&!p.atk){
    const u=Math.max(0,Math.min(1,1-p.blockDelay/.28));
    return {clip:'reflect',index:Math.min(13,Math.floor(u*14))};
  }
  if(p.guarding){
    if(p.guardAge<.2)return {clip:'barrier',index:Math.floor(p.guardAge*20)};
    if(moving)return {clip:'guardwalk',index:step};
    return {clip:'barrier',index:4+Math.floor((p.guardAge-.2)*5)%4};
  }
  if(p.guardBlend>0&&!p.busy())return {clip:'barrier',index:Math.min(4,Math.floor(5*p.guardBlend),Math.floor(p.guardAge*20))};
  if(moving&&!p.jump&&p.gaitSide&&base.clip==='run')return {clip:'sidestep',index:step};
  if(pitch===2&&dir===4&&base.clip==='run'&&moving&&!p.runningForward&&!p.jump){
    // Use the same distance origin as the other angles after takeoff.
    if(base.index<6)return base;
    const rearFrame=base.travel==null?step:Math.floor((base.travel%1)*8);
    return {...base,rearFrame};
  }
  return base;
}

// Keep dodge distance and hit windows independent of the drawn arc.
export function screwLift(progress){
  const u=Math.min(1,Math.max(0,(progress*24-2)/19));
  return 4*.34*u*(1-u);
}

// The sprite bottom alternates between paws, ears and tail. In flight the
// spine, not that changing extremity, follows the ballistic trajectory.
export function screwOffset(axis,index){
  const f=index%12,start=index-f;
  const weight=Math.min(1,f/2,(11-f)/2);
  const rest=axis[start]+(axis[start+11]-axis[start])*f/11;
  return Math.round((axis[index]-rest)*weight);
}

// A short bound with a pause on both feet. Keep the spring visual so it cannot
// change collision, dodge timing or the camera's ground target.
export function sideHopClock(){
  let phase=0,side=null,x=0,z=0;
  return (p,motion,dt)=>{
    const moving=motion.clip==='sidestep'&&!p.jump;
    const landing=side!==null&&!p.velocity.lengthSq()&&p.stance>0&&motion.clip==='run'&&!p.jump;
    if(!moving&&!landing){
      phase=x=z=0;side=null;
      return motion;
    }
    if(moving){
      const next=p.gaitSide*(p.gaitForward<0?-1:1)>0?4:0;
      if(side!==null&&next!==side)phase=1-phase;
      side=next;
      const speed=p.velocity.length();
      phase=(phase+dt*speed/.86)%1;
      // Cancel most ground travel during contact, catching up in midair.
      const shift=-.135*Math.sin(phase*2*Math.PI)/speed;
      x=p.velocity.x*shift;
      z=p.velocity.z*shift;
    }else{
      phase=Math.min(1,Math.max(1-phase,phase)+dt/.24);
      const settle=Math.max(0,1-dt/.045);
      x*=settle;
      z*=settle;
    }
    const u=Math.max(0,Math.min(1,(phase-.18)/.64));
    const lift=.115*4*u*(1-u);
    const pose=phase<.18?0:phase<.39?1:phase<.66?2:3;
    return {clip:'sidestep',index:side+pose,lift,x,z};
  };
}
