import {Vector3} from 'three';
import {gold,clamp} from './pixel-stage.js';
import {punchOffset,shellAnchor,shellFrame} from './shell-motion.js';

const at=new Vector3();
// Height of the chest above the feet, in dots of the 180-dot sprite, for the
// moments that bend or tuck the body away from its standing pose.
const standing=90;
const chest={
  shell:{sweep:80,tuck:70,spin:64,kick:64,rise:84,apex:70,dive:76,recover:72},
  boxing:{gloves:68,jab:68,windup:76,cross:70,tumble:56,rise:60,low:60,shoulder:74,hook:78,kneel:60,recover:68},
  hydro:{curtain:62,charge:62,signal:62,pump:62,recover:62},
  surf:{raise:66,outward:54,crest:58,return:54,vortex:54,blast:62,recover:58},
  far:{rush:80,recover:74}
};
function chestOf(target){
  const w=target.water;
  if(target.stun)return 56;
  if(w.giant)return w.clock.phase==='kneel'?58:78;
  const kind=Object.keys(chest).find(k=>w[k]);
  return chest[kind]?.[w.clock.phase]??standing;
}

// Which body the camera is locked on to. Four brackets close on the chest
// when the lock takes hold, then stay there around a white dot. Brackets keep
// the mark apart from the rings and stars that call for a parry.
export function lockMark(stage,calm=false){
  let held=null,age=0,height=0;
  return (dt,target,dir,pitch)=>{
    if(!target){held=null;return;}
    const goal=target.isBoss?chestOf(target)*(target.water?.scale??1):24;
    if(held!==target){held=target;age=calm?1:0;height=goal;}
    else{age+=dt;height+=(goal-height)*(1-Math.exp(-dt*10));}
    const w=target.water,shell=w?.shell&&w.clock.time<w.clock.move.recover;
    if(shell)shellAnchor(at,w);else at.copy(target.position);
    const lift=shell?w.height:0,foot=stage.project(at,lift);
    const depth=stage.project(at,lift+.97).depth;
    if(foot.depth<.5)return;
    const dot=stage.unit*6.32/Math.max(2,depth);
    const shift=shell?punchOffset(w,shellFrame(w,dir),pitch):{x:0,y:0};
    const size=stage.height>=210?2:1,p=stage.hud??stage.stream;
    const x=Math.round(foot.x+shift.x*dot);
    const y=Math.round(Math.max(12*size,foot.y+(shift.y-height)*dot));
    const r=Math.round(5+15*(1-clamp(age/.2))**2)*size;
    const box=(i,j,a,b,c)=>p.rect(x+i,y+j,a,b,c);
    for(const [grow,c] of [[size,gold[0]],[0,gold[6]]]){
      for(const s of [-1,1])for(const q of [-1,1]){
        const long=3*size,i=s<0?-r:r+size-long,j=q<0?-r:r+size-long;
        box(i-grow,q*r-grow,long+2*grow,size+2*grow,c);
        box(s*r-grow,j-grow,size+2*grow,long+2*grow,c);
      }
    }
    box(-2*size,-size,5*size,3*size,gold[0]);
    box(-size,-2*size,3*size,5*size,gold[0]);
    box(-size,-size,3*size,3*size,gold[7]);
  };
}
