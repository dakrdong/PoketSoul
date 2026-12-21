import {MathUtils,Matrix4,Quaternion,Vector3} from 'three';

const smooth=MathUtils.smoothstep;
const forward=new Vector3(0,0,1);
// Bias the forward tumble across the right shoulder toward the left hip.
const shoulderAxis=new Vector3(.8,0,.6);

// Move from the current gait into a low stance, then catch the landing
// before returning to standing or continuing the held movement.
export function evasionCrouch(player,continuing){
  const u=player.roll;
  const start=player.rollStartSpeed*(1-smooth(u,0,.22));
  const end=continuing?smooth(u,.72,1):0;
  const crouch=player.backstep?
    .51*smooth(u,0,.18)-.25*smooth(u,.18,.56)+.32*smooth(u,.56,.83)-.58*smooth(u,.83,1):
    smooth(u,0,.215)*(1-smooth(u,.76,1));
  return Math.max(start,crouch,end);
}

// Fit the loaded surface after posing so shoulder width sets the centre height.
export function groundRoll(scene){
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  const root=scene.getObjectByName('Root');
  const tripo=!!scene.getObjectByName('Ribcage');
  const samples=[],bones=new Map();
  if(mesh){
    const {skinIndex}=mesh.geometry.attributes;
    const load=mesh.skeleton.bones.map(b=>!/^(Ear|Tail|Head)/.test(b.name));
    // The dense skin has many adjacent vertices on the same pad.
    for(let i=0;i<skinIndex.count;i+=tripo?18:4){
      if(load[skinIndex.getX(i)])samples.push(i);
    }
  }
  const inverse=new Matrix4(),basis=new Matrix4(),rotation=new Matrix4(),point=new Vector3();
  const turn=new Quaternion(),parent=new Quaternion(),axis=new Vector3();
  let active=false;
  function save(bone){
    if(!bones.has(bone))bones.set(bone,{p:new Vector3(),q:new Quaternion(),s:new Vector3()});
    const {p,q,s}=bones.get(bone);
    p.copy(bone.position);q.copy(bone.quaternion);s.copy(bone.scale);
  }
  function bend(name,x,y,z,pitch,bank,scale,yaw=0){
    const bone=scene.getObjectByName(name);
    if(!bone)return;
    save(bone);
    // Offsets are in actor space, independent of the camera and the
    // different bind axes of the two rigs.
    basis.multiplyMatrices(inverse,bone.parent.matrixWorld);
    parent.setFromRotationMatrix(rotation.extractRotation(basis)).invert();
    basis.invert();
    point.set(x,y,z).applyMatrix4(basis);
    bone.position.add(point.sub(axis.setFromMatrixPosition(basis)));
    bone.quaternion.premultiply(turn.setFromAxisAngle(axis.set(1,0,0).applyQuaternion(parent),pitch));
    bone.quaternion.premultiply(turn.setFromAxisAngle(axis.set(0,0,1).applyQuaternion(parent),bank));
    if(yaw)bone.quaternion.premultiply(turn.setFromAxisAngle(axis.set(0,1,0).applyQuaternion(parent),yaw));
    bone.scale.multiplyScalar(scale);
    bone.updateMatrixWorld(true);
  }
  function apply(player){
    if(!player.roll||player.backstep||(!player.rollSide&&!player.strafe))return;
    active=true;
    save(root);
    const u=player.roll,side=player.rollSide;
    const curl=smooth(u,.04,.24)*(1-smooth(u,.74,.96));
    const phase=.5-.5*Math.cos(Math.PI*u);
    const angle=(side||1)*phase*2*Math.PI;
    const load=Math.sin(angle);
    scene.updateMatrixWorld(true);
    inverse.copy(scene.matrixWorld).invert();
    // Tuck the chin away from the loaded shoulder. Fold the ears and
    // tail along the spine so neither acts as a rigid support.
    if(side){
      bend('Head',.128*load*curl,(tripo?-.119:-.087)*curl,-.045*curl,.54*curl,0,1-.105*curl);
      bend('Tail',tripo?0:.084*curl,-.046*curl,.02*curl,(tripo?-.57:-1.29)*curl,0,1-.21*curl);
      for(const sign of [-1,1]){
        const id=sign>0?'L':'R';
        const reach=Math.max(0,-sign*load)*curl;
        const fold=curl*(1-.62*smooth(sign*load,.18,.96));
        bend('Ear'+id,-sign*.056*fold,-.065*fold,0,-1.90*fold,.65*sign*fold,1-.24*fold);
        bend('Arm'+id,sign*(.032*curl+.055*reach),.065*curl,-.025*curl,.47*curl,-sign*.31*curl,1);
        bend((tripo?'Thigh':'Leg')+id,-sign*.02*curl,.046*curl,.04*curl,-.46*curl,0,1);
      }
    }else{
      const enter=smooth(u,.05,.25)*(1-smooth(u,.44,.64));
      const land=smooth(u,.49,.68)*(1-smooth(u,.76,.96));
      bend('Head',.14*enter,-.121*curl,-.19*enter-.046*enter*(1-smooth(u,.21,.33)),.85*curl,-.32*enter,1-.09*curl);
      bend('Tail',.05*curl+.059*enter,-.063*curl,.08*curl-.067*enter,(tripo?-.67:-1.15)*curl,0,1-.23*curl,1.95*curl);
      for(const sign of [-1,1]){
        const id=sign>0?'L':'R';
        const lead=sign<0?enter:0;
        bend('Ear'+id,-sign*.048*curl,-.065*curl,0,-2.1*curl,.68*sign*curl,1-.25*curl);
        bend('Arm'+id,sign*(.03*curl+.04*lead),.045*curl,(tripo?.065:.033)*lead,.35*curl,-sign*.25*curl,1);
        bend((tripo?'Thigh':'Leg')+id,.04*land,.05*curl,.055*curl,-.56*curl,0,1);
      }
    }
    turn.setFromAxisAngle(side?forward:shoulderAxis,angle);
    root.position.y-=tripo?.33:.26;
    root.position.applyQuaternion(turn);
    root.quaternion.premultiply(turn);
    if(!mesh){root.position.y+=tripo?.33:.26;return;}
    scene.updateMatrixWorld(true);
    let floor=Infinity;
    for(const i of samples)floor=Math.min(floor,mesh.getVertexPosition(i,point).y);
    root.position.y-=floor+.006*curl;
  }
  function restore(){
    if(!active)return;
    for(const [bone,{p,q,s}] of bones){
      bone.position.copy(p);bone.quaternion.copy(q);bone.scale.copy(s);
    }
    active=false;
  }
  return {apply,restore};
}
