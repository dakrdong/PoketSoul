import {Vector3,MathUtils} from 'three';
import {facing,elevationTier} from './animation.js';
import {cutSeconds,pushSeconds,lossSeconds} from './beam-clash.js';
import {contestKey,strikeAt,dropAt} from './pump-motion.js';
import {pumpRig} from './pump-rig.js';

const {cos,sin,max,abs,tan,PI}=Math;
const {clamp,lerp,smoothstep}=MathUtils;
const rad=d=>d*PI/180;
const v=new Vector3();
const peelAt=cutSeconds-.40;
const fan=[0,.34,.44,.34,0,-.34,-.44,-.34];
// Measured centre of the open jaw relative to each atlas ground line.
const jaw=[0,.54,1.29,1.13,0,-1.13,-1.29,-.54];
const crown=[0,1.54,3.02,2.42,0,-2.42,-3.02,-1.54];
const jetHeight=[[2.89,2.98,3.07],[2.71,2.72,3.06],[2.40,2.46,2.45]];
const roarHeight=[[5.35,5.71,6.52],[4.82,5.29,6.31],[4.23,4.62,5.73]];

// Mouth / paws on the live billboard. Screen-right is the same basis used
// by the panel vertex program. Never offset the simulation or its hitboxes.
export function socket(out,pos,enemy,giant,az,pitch,tier,dir=facing(pos.yaw,az)){
  const side=enemy?(giant?crown:jaw)[dir]:fan[dir];
  const octant=Math.min(dir,8-dir);
  const height=enemy?(giant?roarHeight:jetHeight)[tier-1][Math.min(octant,2)]:.55;
  const toward=enemy?(octant>2?-.46:.12):cos(pos.yaw-az)*.08;
  return out.copy(pos.position).add(v.set(cos(az)*side+sin(az)*toward,
    height/cos(pitch),-sin(az)*side+cos(az)*toward));
}

export function clashCamera(camera,calm=false){
  const left=camera.clone(),right=camera.clone();
  const split={left,right,axis:new Vector3(.33,1,1),peel:0};
  const shot={az:0,pitch:0,focus:new Vector3(),a:new Vector3(),b:new Vector3(),
    distance:0,close:false,split:null};
  let yaw=0,tilt=0,share=.5,manual=false;
  function reset(){yaw=tilt=shot.distance=0;shot.heroDir=shot.bossDir=undefined;share=.5;manual=false;}
  function turn(dx,dy){
    if(!shot.distance||!Number.isFinite(dx+dy)||(!dx&&!dy))return;
    if(!manual){tilt=shot.pitch;yaw=shot.az-shot.base;manual=true;}
    yaw-=dx*.004;
    tilt=clamp(tilt+dy*.0035,-.17,rad(55));
  }
  function aim(cam,center,az,pitch,distance){
    cam.clearViewOffset();
    cam.position.set(sin(az)*cos(pitch),sin(pitch),cos(az)*cos(pitch))
      .multiplyScalar(distance).add(center);
    cam.lookAt(center);
    cam.updateMatrixWorld();
  }
  function closeUp(cam,actor,enemy,big,t){
    const lead=enemy?.43:0;
    const hit=calm?0:smoothstep(t,lead,lead+.19);
    const approach=calm?0:smoothstep(t,lead,1.2);
    const crop=max(1,(enemy?.68:.79)/camera.aspect);
    const size=(enemy?(big?11.8:5.39):1.42)*(1.05-.19*hit-.08*approach)*crop;
    const az=actor.yaw+(enemy?1:-1)*(.84-.18*approach);
    const lift=enemy?(big?6.44:3.45):(.59+.054*(1-smoothstep(t,.34,.65)));
    const recoil=calm?0:.018*Math.exp(-Math.abs(t-lead-.18)*13);
    v.copy(actor.position);v.y+=lift;
    cam.fov=camera.fov;cam.aspect=camera.aspect;
    aim(cam,v,az,.07,size*.5/tan(rad(cam.fov/2)));
    cam.rotateZ((enemy?1:-1)*(recoil+.023*approach));
    cam.updateMatrixWorld();
    const width=camera.aspect*1000,sign=enemy?-1:1;
    cam.setViewOffset(width,1000,sign*width*(camera.aspect<1?.168:.222),
      sign*(-202-29*(1-hit)),width,1000);
  }
  function sample(c,hero,boss,dt,dual=true,prevPitch=1){
    const t=c.age,u=c.time/pushSeconds,burst=clamp(c.finish/lossSeconds,0,1);
    const action=c.won?smoothstep(c.finish,.13,.55):0;
    const follow=action*(1-smoothstep(c.finish,1.38,1.62));
    const opening=smoothstep(t,peelAt,cutSeconds+.18);
    const drive=calm?0:1;
    const pulse=drive*(Math.exp(-max(0,t-cutSeconds-.14)*18)*(t>=cutSeconds+.14?1:0)
      +1.4*Math.exp(-max(0,burst-.34)*11)*(burst>=.34?1:0));
    const wide=smoothstep(camera.aspect,.56,1.68);
    const heroAngle=lerp(.14,c.giant?.50:.56,wide);
    shot.base=hero.yaw-PI+heroAngle;
    shot.close=dual&&t<peelAt;
    shot.split=dual&&t<cutSeconds?split:null;
    if(shot.split){
      split.axis.x=.33*clamp(camera.aspect,.55,1);
      split.peel=smoothstep(t,peelAt,cutSeconds);
      if(shot.close){
        closeUp(left,hero,false,false,t);
        closeUp(right,boss,true,c.giant,t);
      }
    }
    const az=shot.az=shot.base+(manual?yaw:drive*(.12*(1-opening)+.044*sin(u*PI)
      +action*.88));
    const view=az-hero.yaw+PI;
    const edge=smoothstep(cos(view),.35,.77);
    const framingPitch=manual?tilt:lerp(lerp(.018,-.15,wide)+drive*(.066*(1-opening)+.021*sin(u*PI)),.13,action);
    const portrait=edge*(1-smoothstep(framingPitch,-.052,.26));
    const pitch=shot.pitch=lerp(max(framingPitch,.18+.52*smoothstep(-cos(view),.58,1)),framingPitch,edge);
    const separation=hero.position.distanceTo(boss.position);
    const f0=.5/tan(rad(camera.fov/2));
    const closeF=clamp(separation/(c.giant?15.45:6.65),.87,1.65);
    const focal=lerp(f0,closeF*lerp(.45,1,wide),portrait);
    shot.zoom=focal/f0;
    share=lerp(share,c.share,1-Math.exp(-max(0,dt)*15));
    // Match screen pressure, not equal world lengths. The player's beam is
    // foreshortened much less than the far stream in this low rear view.
    const ratio=lerp(1,(c.giant?.21:.39)*lerp(.67,1,wide),portrait);
    const balance=.5+.44*(share-.5);
    const q=lerp(balance*ratio/(1-balance+balance*ratio),c.won?1:0,smoothstep(burst,0,.35));
    const tier=shot.close?1:elevationTier(pitch,prevPitch);
    shot.heroDir=shot.close?1:facing(hero.yaw,az,shot.heroDir);
    shot.bossDir=shot.close?7:facing(boss.yaw,az,shot.bossDir);
    socket(shot.a,hero,false,false,shot.close?hero.yaw-.76:az,shot.close?.07:pitch,tier,shot.heroDir);
    if(shot.close){
      shot.a.x+=.108*cos(hero.yaw-.76);
      shot.a.z-=.108*sin(hero.yaw-.76);
      shot.a.y+=.048*(1-smoothstep(t,.34,.65));
    }
    const rig=pumpRig(contestKey(c),c.giant,tier,shot.bossDir);
    const turn=shot.close?boss.yaw+.76:az,unit=.022141*(c.giant?1.84:1);
    const side=rig.mouthX*unit,depth=rig.behind?-.46:.12;
    shot.b.copy(boss.position).add(v.set(cos(turn)*side+sin(turn)*depth,
      rig.mouthHeight*unit/cos(shot.close?.07:pitch),-sin(turn)*side+cos(turn)*depth));
    // The beam contacts the jaw. Follow the chest, then the shell, as the
    // attacker leaves its feet. The camera is still orbitable on the way down.
    if(c.won&&c.finish>=strikeAt){
      v.copy(boss.position);
      v.y+=lerp(c.giant?3.92:2.04,c.giant?3.03:1.6,smoothstep(c.finish,.48,.92));
      shot.b.lerp(v,smoothstep(c.finish,strikeAt,.43));
    }
    // Keep camera pivot continuous while individual octants swap their artwork.
    if(shot.close||shot.distance===0||burst>0)shot.focus.lerpVectors(shot.a,shot.b,q);
    else shot.focus.lerp(v.lerpVectors(shot.a,shot.b,q),1-Math.exp(-max(0,dt)*26));
    // Fit both silhouettes including the HUD clearance, even at grazing
    // angles and on portrait phones. Keep the optical axis on the knot.
    const cp=cos(pitch),sp=sin(pitch),sa=sin(az),ca=cos(az),f=.5/focal;
    function fit(pos,width,height){
      const dx=pos.x-shot.focus.x,dz=pos.z-shot.focus.z;
      const along=dx*sa+dz*ca,x=abs(dx*ca-dz*sa)+width;
      function limit(y){
        const dy=y-shot.focus.y,h=dy*cp-along*sp,z=along*cp+dy*sp;
        return z+max(x/(camera.aspect*.91),abs(h)/(h>0?.70:.73))/f;
      }
      return max(limit(pos.y),limit(pos.y+height/cp));
    }
    const total=max(3.1,fit(hero.position,.79,1.18),fit(boss.position,c.giant?4.25:2.1,c.giant?8.87:4.32));
    const dash=.032*(1-opening)+.012*smoothstep(u,.62,1);
    shot.distance=total*(1-drive*(dash+.41*smoothstep(burst,0,.46)));
    const closeFit=(c.giant?13.7:7.3)*focal*max(1,.99/camera.aspect);
    shot.distance=lerp(shot.distance,closeFit,follow);
    const impact=c.won&&c.finish>=dropAt?drive*Math.exp(-(c.finish-dropAt)*15):0;
    shot.kick=pulse*.012*sin(t*111)+impact*.019*cos((c.finish-dropAt)*72);
    // A width-limited lens can back up through the floor on a narrow phone.
    const floor=Math.asin(clamp((.24-shot.focus.y)/shot.distance,-1,1));
    shot.pitch=max(pitch,floor-shot.kick);
    return shot;
  }
  function place(cam){
    aim(cam,shot.focus,shot.az,shot.pitch+shot.kick,shot.distance);
    // Crop only this view. The gameplay lens and split cameras keep their FOV.
    if(shot.zoom!==1){
      const z=shot.zoom,w=cam.aspect;
      cam.setViewOffset(w*z,z,w*(z-1)*.5,(z-1)*.5,w,1);
    }
    cam.rotateZ(shot.kick);
    cam.updateMatrixWorld();
  }
  return {reset,turn,sample,place};
}
