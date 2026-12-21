import {facing} from './animation.js';

// Leave motion, collision and attack yaw alone. When retreating, present
// the reverse stride so that the neck never has to twist past a profile.
export function spriteLook(){
  let target=null,previous,retreat=false;
  function clear(){target=null;previous=undefined;retreat=false;}
  function toggle(subject){
    if(target||!subject?.hp)clear();
    else target=subject;
    return !!target;
  }
  function sample(player,subject,az,body){
    if(!target||target!==subject||target.hp<=0){
      clear();
      return null;
    }
    const x=target.position.x-player.position.x,z=target.position.z-player.position.z;
    if(x*x+z*z>.001)previous=facing(Math.atan2(x,z),az,previous);
    const head=previous??body;
    const diff=Math.abs(((head-body+12)%8)-4);
    if(diff!==2)retreat=diff>2;
    return {head,body:(body+(retreat?4:0))%8,retreat};
  }
  return {clear,toggle,sample};
}
