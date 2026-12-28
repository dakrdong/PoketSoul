import {Vector3,Quaternion,MathUtils} from 'three';
import {localOffset} from './contact.js';
import {curtainX,jetEnd} from './hydro.js';
import {piecewise} from './actionmesh-timing.js';

const {smoothstep:smooth}=MathUtils;
export const bossScale=3.986;

// The original take has its right hand near the apex from 25% to 46%.
// Spend that time loading the shoulder. Save the descent for the last beat.
export function hammerPhase(seconds,meta){
  return piecewise(seconds,[[-1.65,0],[-.83,.245],[-.52,meta.raise],
    [-.275,.445],[-.16,.517],[-.072,.565],[0,meta.slam],[.12,.676],[.34,.739],[1.05,1]]);
}
const yawAxis=new Vector3(0,1,0),pitchAxis=new Vector3(1,0,0),rollAxis=new Vector3(0,0,1);
const waist=new Vector3(0,.33,-.025),twist=new Quaternion(),lift=new Quaternion();
// Twist around the pelvis. Relax the hips before the chest, and the wrist
// last. The authored contact patch takes over unchanged at the ground.
export function windHammer(bones,bind,u){
  if(u<=0||u>=.642)return;
  for(let i=1;i<bones.length;i++){
    const {x,y,z}=bind[i],bone=bones[i];
    const arm=smooth(-x,.185,.34)*smooth(z,.03,.26)*smooth(y,.27,.42);
    const chest=Math.max(smooth(y,.19,.59),arm);
    if(!chest)continue;
    const delay=.061*chest+.039*arm;
    const coil=smooth(u,.015+delay,.352+delay)*(1-smooth(u,.368+delay,.542+delay));
    const k=coil*chest;
    if(!k)continue;
    // Character right is -X. Open the chest, pull that shoulder back and up.
    twist.setFromAxisAngle(yawAxis,-.515*k)
      .multiply(lift.setFromAxisAngle(pitchAxis,-.326*k))
      .multiply(lift.setFromAxisAngle(rollAxis,-.095*k));
    bone.position.sub(waist).applyQuaternion(twist).add(waist);
    bone.quaternion.premultiply(twist);
  }
}

// World targets in the shell's local frame, in metres. The visual rig never
// writes to aim, to a projectile or to the registered hit clock.
export function cannonAim(w,player){
  const {time:t,move:m}=w.clock;
  if(w.giant||!w.active||t<0||!player)return null;
  const envelope=(start,on,off,end)=>smooth(t,start,on)*(1-smooth(t,off,end));
  if(w.far){
    const lob=m.markers.filter(k=>k.event==='lob');
    return {kind:'lob',weight:envelope(0,lob[0].at-.12,lob.at(-1).at+.11,m.release),
      target:localOffset(w.boss,player.position)};
  }
  if(w.hydro){
    const {open,close,stop}=w.hydro;
    // Fold both cannons into the committed middle lane as the curtain closes.
    return {kind:'curtain',weight:envelope(0,open-.1,stop,stop+.52),
      x:curtainX(w,jetEnd),focus:smooth(t,close,close+.65)};
  }
  if(w.surf)return {kind:'surf',weight:envelope(.05,m.signal,m.release,m.release+.53)};
  if(w.shell){
    const {spin,kick,launch,apex}=w.shell;
    if(t<kick+.32)return {kind:'spin',weight:envelope(spin-.32,spin-.14,kick+.15,kick+.32)};
    return {kind:'lift',weight:envelope(launch-.41,launch-.04,launch+.56*(apex-launch),apex)};
  }
  if(w.flood||m.effect==='water'){
    const fixed=!w.flood&&t>=m.release;
    const target=localOffset(w.boss,fixed?w.aim:player.position);
    return {kind:'direct',target,weight:envelope(.03,m.release*.68,m.deluge?.stop??m.impact+.15,
      m.deluge?m.deluge.stop+.48:m.recover)};
  }
  return null;
}
export function heroCannons({clip,u}){
  if(clip==='hydro_pump')return {kind:'curtain',weight:smooth(u,0,.2)*(1-smooth(u,.65,.9)),x:0,focus:1};
  if(clip!=='water_twin'&&clip!=='water_drawback')return null;
  return {kind:'lane',weight:smooth(u,0,.18)*(1-smooth(u,.64,.94))};
}

const base=new Vector3(),socket=new Vector3(),axis=new Vector3(),rotationTarget=new Vector3(),slide=new Vector3();
const swivel=new Quaternion(),rotation=new Quaternion();
export function nozzleDirection(aim,side,base,out){
  switch(aim.kind){
    case 'spin':return out.set(base.x,0,base.z).normalize();
    case 'lift':return out.set(0,-1,0);
    case 'surf':return out.set(side*1.98,.08,1.22).sub(base).normalize();
    case 'lane':return out.set(side*.24,.91,1.55).sub(base).normalize();
    case 'curtain':{
      const k=aim.focus??0;
      return out.set(side*aim.x*(1-k)-base.x,-(7-6*k)*(base.y-.54),jetEnd-6*k-base.z).normalize();
    }
    case 'lob':return out.set(aim.target.x-base.x,4.4/.16,aim.target.z-base.z).normalize();
    default:return out.set(aim.target.x,.56,aim.target.z).sub(base).normalize();
  }
}

// In this GLB the shaft and its rim were skinned to different patches. A
// joint confined entirely to each bore now carries the whole rigid barrel.
// Blend only inside the socket, keeping all vertex positions and UVs.
const fitted=new WeakSet();
function fitSleeves(geometry,mounts){
  if(fitted.has(geometry))return;
  const {position,skinIndex,skinWeight}=geometry.attributes;
  const rel=new Vector3();
  for(const {anchor,sleeve,bore} of mounts){
    for(let i=0;i<position.count;i++){
      rel.fromBufferAttribute(position,i).sub(sleeve);
      const along=rel.dot(bore);
      if(along<-.049||along>.235)continue;
      const radial=rel.addScaledVector(bore,-along).length();
      const k=smooth(along,-.049,.026)*(1-smooth(radial,.052,.094)*(1-smooth(along,.012,.04)));
      if(!k||radial>.097)continue;
      if(k>=1){
        skinIndex.setXYZW(i,anchor,0,0,0);
        skinWeight.setXYZW(i,1,0,0,0);
      }else{
        const last=skinWeight.getW(i);
        if(last>=1)continue;
        const rest=(1-k)/(1-last);
        skinIndex.setW(i,anchor);
        skinWeight.setXYZW(i,rest*skinWeight.getX(i),rest*skinWeight.getY(i),rest*skinWeight.getZ(i),k);
      }
    }
  }
  skinIndex.needsUpdate=skinWeight.needsUpdate=true;
  fitted.add(geometry);
}
export function cannonRig(mesh,bind){
  const {bones}=mesh.skeleton;
  const mounts=[-1,1].map(side=>{
    const bore=new Vector3(side*.63,.46,.62).normalize();
    const sleeve=new Vector3(.293*side,.759,-.054).addScaledVector(bore,.077);
    const ids=bind.flatMap((v,i)=>v.x*side>.32&&v.y>.758&&v.z>.002?[i]:[]);
    const anchor=ids.reduce((i,j)=>bind[i].y>bind[j].y?i:j);
    return {side,sleeve,bore,anchor};
  });
  fitSleeves(mesh.geometry,mounts);
  return aim=>{
    if(!aim?.weight)return;
    for(const {side,sleeve,bore,anchor} of mounts){
      const pivot=bones[anchor];
      socket.copy(sleeve).sub(bind[anchor]).applyQuaternion(pivot.quaternion).add(pivot.position);
      axis.copy(bore).applyQuaternion(pivot.quaternion);
      // The hub moves out of its recess before tilting down past the shoulder.
      if(aim.kind==='spin'||aim.kind==='lift')slide.setScalar(0);
      else if(aim.kind==='lob')slide.set(.006*side,.009,.005);
      else slide.set(.022*side,.028,.043);
      base.copy(socket).add(slide).multiplyScalar(bossScale);
      slide.multiplyScalar(aim.weight);
      nozzleDirection(aim,side,base,rotationTarget);
      swivel.setFromUnitVectors(axis,rotationTarget);
      rotation.identity().slerp(swivel,aim.weight);
      pivot.position.sub(socket).applyQuaternion(rotation).add(socket).add(slide);
      pivot.quaternion.premultiply(rotation);
    }
  };
}
