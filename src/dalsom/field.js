// 달솜 on the field: picks the drawing for the player's state and hands the
// inked frame to the sprite layer. Same call shape as model-motion.js.
import * as T from 'three';
import {createActor,contactRow} from './render.js';
import {clips,strides} from './clips.js';
import {celIndex,celStart} from './pose.js';
import {legs} from './rig.js';
import {ATK_SPEC} from '../movement.js';
import {pilot} from '../attacks.js';
import {fourthLanding} from '../animation.js';

export {strides};
const byName=new Map(clips.map(c=>[c.name,c]));
const wrap=v=>v-Math.floor(v);
// Progress snapped back to the start of the drawing that covers it.
function held(name,progress){
  const clip=byName.get(name);
  return celStart(clip,celIndex(clip,Math.max(0,Math.min(.999999,progress))));
}

export async function dalsomMotion(renderer){
  const actor=await createActor(renderer);
  const paws=Object.values(legs).map(leg=>[actor.scene.getObjectByName(leg.paw),leg.ankle[1]]);
  const point=new T.Vector3();
  const apex=ATK_SPEC.atk4.cancelAt;

  // Keep three earlier frames for the dive. Never overwrite a texture an echo still shows.
  const trail=[],pool=[];
  let previousDive;
  function prepareDive(player,active){
    const ms=player.atkT*pilot.atk5.duration;
    if(!active||ms<previousDive?.ms){
      while(trail.length)pool.push(trail.pop().frame);
      previousDive=null;
      if(!active)return;
    }
    if(previousDive&&ms-previousDive.ms>=23){
      if(trail.length===3)pool.push(trail.pop().frame);
      trail.unshift({...previousDive,frame:actor.frames[0]});
      actor.frames[0]=pool.pop();
      previousDive=null;
    }
    previousDive??={ms,pos:new T.Vector3()};
    previousDive.pos.copy(player.position).setY(player.height);
  }
  function present(show,compare){
    show(actor.frames[0],contactRow,compare?actor.frames[1]:null,compare?actor.frames[2]:null,trail);
  }
  let last;
  return (player,time,direction,pitchDegrees,compare,show,action,state)=>{
    let layers,blink=false,blended=false;
    if(/^(atk|heavy)\d$/.test(action)){
      let progress=player.atkT;
      if(action==='atk4'){
        // Stay at the top through the input window. Land only when no follow-up comes.
        progress=player.atk?Math.min(progress,apex)
          :apex+(1-apex)*(1-Math.min(1,player.comboWindow/fourthLanding.fallStart));
      }
      layers=action==='atk4'&&progress===apex
        ? [['Hover',held('Hover',wrap(time/byName.get('Hover').duration)),1]]
        : [[action,held(action,progress),1]];
    }else if(player.roll>0)layers=[['Roll',held('Roll',player.roll),1]];
    else if(action==='charge')layers=[['Charge',celStart(byName.get('Charge'),state?.frame??0),1]];
    else{
      const clock=player.afterFifth??time,gait=player.runBlend<.5?'Walk':'Run';
      // One in-between drawing joins standing and the gait. No sliding cross-fade.
      const moving=player.speed<.2?0:player.speed<.6?.5:1;
      blended=moving===.5;
      blink=clock%4.6>4.45;
      layers=[['Idle',held('Idle',wrap(clock/byName.get('Idle').duration)),1-moving],
        [gait,held(gait,wrap(player.step/(2*Math.PI))),moving]];
    }
    const dir=compare?2:direction;
    const diving=!compare&&action==='atk5'&&player.atkT>=pilot.atk5.push[0]&&player.atkT<pilot.atk5.impact;
    const key=JSON.stringify([layers,dir,pitchDegrees,compare,blink,diving&&player.atkT]);
    if(key===last){
      present(show,compare);
      return;
    }
    actor.pose(layers);
    actor.blink(blink);
    actor.scene.position.y=0;
    if(blended){
      // Mixing a stance with a step can push a paw through the field.
      actor.scene.updateMatrixWorld(true);
      let floor=0;
      for(const [paw,rest] of paws)floor=Math.min(floor,paw.getWorldPosition(point).y-rest);
      actor.scene.position.y=-floor;
    }
    prepareDive(player,diving);
    actor.draw(0,dir,pitchDegrees);
    if(compare){
      actor.draw(1,0,pitchDegrees);
      actor.draw(2,4,pitchDegrees);
    }
    present(show,compare);
    last=key;
  };
}
