// One step clock for both strips. Travel is measured after arena clipping.
// Changing the speed changes the distance per cycle, not the planted phase.
// Distance between successive drawings, in side-view sprite pixels.
// Shorten the landing exposure as the leading paw settles.
const travel={walk:[6.5,7,4.4,5,4,4,5.8,5],run:[6.5,7,7,6,7,7,7,4.5]};
const cycleLength={},ends={};
for(const [clip,steps] of Object.entries(travel)){
  const sum=steps.reduce((a,b)=>a+b);
  cycleLength[clip]=sum/45.16;
  let x=0;
  ends[clip]=steps.map(step=>(x+=step)/sum);
}
export {cycleLength};
export function spriteClock(){
  let phase=0,previous=null,lowering=false;
  return (player,motion,time)=>{
    const moving=player.velocity.lengthSq()>0;
    const backwards=player.gaitForward<0;
    const step=Math.floor(player.step*8/(2*Math.PI))%8;
    if(player.backstep){
      previous=null;
      return {clip:'backstep',index:Math.min(7,Math.floor(player.roll*8))};
    }
    if(player.guarding||player.guardBlend>0){
      previous=null;
      if(player.guarding)lowering=true;
      if(!player.guarding&&lowering){
        return {clip:'barrier',index:Math.min(4,Math.floor(player.guardBlend*5))};
      }
      if(player.guardAge<.2)return {clip:'barrier',index:Math.floor(player.guardAge*20)};
      if(moving)return {clip:'guardwalk',index:step};
      return {clip:'barrier',index:4+Math.floor((player.guardAge-.2)*5)%4};
    }
    lowering=false;
    if(motion.clip==='run'&&moving&&player.strafe&&player.gaitSide){
      previous=null;
      // Reverse the foot sequence for left travel, keeping the tail on the same side.
      const left=player.gaitSide*(backwards?-1:1)>0;
      return {clip:'sidestep',index:left!==backwards?(8-step)%8:step};
    }
    if(motion.clip!=='run'||!player.velocity.lengthSq()){
      previous=null;
      phase=0;
      return motion.clip==='run'||motion.clip==='idle'?{clip:'idle',index:Math.floor(time*4)%8}:motion;
    }
    const clip=player.runBlend>=.5?'run':'walk';
    if(previous)phase=(phase+player.position.distanceTo(previous)/cycleLength[clip])%1;
    previous=player.position.clone();
    const index=ends[clip].findIndex(end=>phase<end);
    return {clip,index:backwards?(8-index)%8:index,phase};
  };
}
