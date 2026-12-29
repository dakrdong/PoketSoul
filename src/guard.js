import {parryRecovery,missPoseTime} from './movement.js';
import {parryRearm} from './boss-rhythm.js';
import {pixelTexture,ice,gold,star,tau} from './pixel-stage.js';
import {painterFor,clearFrame,composite} from '../vendor/pixelfx/src/core/index.js';
import * as T from 'three';

// Match the field camera to each rig's orthographic render scale.
const fieldPixels=180/(2*6.32*Math.tan(35*Math.PI/360));
export function guardPose(scene){
  const tri=!!scene.getObjectByName('PawHL');
  const scale=fieldPixels/(tri?.316*143:56);
  const joints=[];
  function joint(name,weight){
    const bone=scene.getObjectByName(name);
    const j={bone,weight,pos:new T.Vector3(),rot:new T.Quaternion()};
    joints.push(j);
    return j;
  }
  const root=joint('Root',1);
  const legs=[1,-1].map(sign=>{
    const id=sign>0?'L':'R';
    // Each child inherits displacement from its parent. Keep the hip
    // attached while flexing the knee and keeping the sole level.
    const links=tri?
      [['Thigh',.15],['ThighBend',.27],['Shin',.45],['Hock',.34],['PawH',.06]]:
      [['Leg',.25],['Foot',.75]];
    return {sign,arm:joint('Arm'+id,1),chain:links.map(([n,w])=>joint(n+id,w))};
  });
  const axis=new T.Vector3(),delta=new T.Vector3(),basis=new T.Matrix4(),rotation=new T.Matrix4();
  const q=new T.Quaternion(),inv=new T.Matrix4(),point=new T.Vector3();
  let active=false;
  function move({bone,weight},x,y,z,pitch=0){
    basis.multiplyMatrices(inv,bone.parent.matrixWorld);
    if(pitch){
      rotation.extractRotation(basis).transpose();
      axis.set(1,0,0).transformDirection(rotation);
      bone.quaternion.premultiply(q.setFromAxisAngle(axis,pitch));
    }
    basis.invert();
    delta.set(x,y,z).applyMatrix4(basis).sub(axis.setFromMatrixPosition(basis));
    bone.position.addScaledVector(delta,weight);
  }
  function apply(p){
    const weight=p.guardWeight;
    if(!weight)return;
    active=true;
    for(const {bone,pos,rot} of joints){
      pos.copy(bone.position);rot.copy(bone.quaternion);
    }
    scene.updateMatrixWorld(true);
    inv.copy(scene.matrixWorld).invert();
    // Transfer weight to the hind paws before reaching forward. When
    // lowering, retract the arms first so the forepaws can catch the step.
    const k=T.MathUtils.smoothstep(p.guardReach,0,1)*T.MathUtils.smoothstep(p.guardBlend,.14,.86);
    const feet=p.guardSteps.feet;
    const sway=.026*(feet[1].lift-feet[0].lift)*weight;
    const rise=.023*(feet[0].lift+feet[1].lift)*weight-.006*k;
    move(root,sway,rise,0);
    root.bone.updateMatrixWorld(true);
    for(const [i,{arm,chain,sign}] of legs.entries()){
      move(arm,sign*.018*k-sway*.65,.018*k-rise*.55,.045*k,-1.24*k);
      const f=feet[i];
      point.setFromMatrixPosition(chain.at(-1).bone.matrixWorld).applyMatrix4(inv);
      const x=sign*(tri?26/143:.13)+scale*f.x-point.x;
      const y=(tri?4/143:.0435)+.064*f.lift-point.y;
      const z=(tri?1/143:.004)+scale*f.z-point.z;
      // Bend the knee on pickup and level the toes before contact.
      // The last link cancels the knee offset at the sole.
      const knee=.032*f.lift*weight;
      const toe=.22*weight*f.lift*Math.cos(Math.PI*p.guardSteps.phase)*p.gaitForward;
      for(const j of chain){
        const flex=j===chain.at(-1)?-knee:j===chain[0]?knee:0;
        move(j,x*weight,y*weight,z*weight+flex/j.weight,j===chain.at(-1)?toe:0);
      }
    }
  }
  function restore(){
    if(!active)return;
    for(const {bone,pos,rot} of joints){bone.position.copy(pos);bone.quaternion.copy(rot);}
    active=false;
  }
  return {apply,restore};
}

export const shieldReach=.48,shieldHeight=.56;
// An F press never starts a sustained guard. Follow the raised arms on
// a miss and the counter on a hit, including the practice clip viewer.
export function shieldPose(p,pose){
  if(p.dead||p.knockdown||p.hit||p.roll||p.drink)return null;
  if(p.guarding)return {u:Math.min(1,p.guardAge/.09),hold:true,flash:!!(p.blockDelay||p.orbs?.burst)};
  if(p.parrying||pose?.clip==='parry'){
    const u=p.parrying?p.atkT:pose.u;
    if(u>=1)return null;
    const flash=p.parrying&&(!p.water||p.parryLatch<=parryRearm+1e-6);
    return {u,flash};
  }
  if(p.parryMiss>0){
    const u=(parryRecovery-p.parryMiss)/missPoseTime;
    if(u>=1||p.jump||p.atk||p.dashFwd||p.dashSide||p.spark)return null;
    return {u,flash:false};
  }
  if(pose&&(pose.clip==='guard'||pose.clip==='guardLoop'||pose.clip==='guardwalk'))
    return {u:pose.clip==='guard'?Math.min(1,pose.u*2):1,hold:true,flash:false};
  return null;
}
export function barrierEffect(scene,sprite=false){
  const {frame,map,rgba}=pixelTexture(64,64);
  const shape=new T.PlaneGeometry(2,2,sprite?1:20,sprite?1:20);
  if(!sprite){
    // Keep the centre at shieldReach. The rim curves back towards the wrists.
    const v=shape.attributes.position;
    for(let i=0;i<v.count;i++)v.setZ(i,-.24*(v.getX(i)**2+v.getY(i)**2));
  }
  const shield=new T.Mesh(shape,new T.MeshBasicMaterial({
    map,side:T.DoubleSide,transparent:sprite,alphaTest:sprite?0:.48,depthWrite:!sprite
  }));
  if(!sprite)shield.material.onBeforeCompile=shader=>{
    // Use the same emissive tag as the other depth-tested PixelFX surfaces.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'gl_FragColor=vec4(outgoingLight,.5);');
  };
  shield.visible=false;
  scene.add(shield);
  shield.name='Parry shield';
  let last=-1,lastColor;
  return (player,t,pose,hidden=false,stage)=>{
    const state=hidden?null:shieldPose(player,pose);
    shield.visible=!!state;
    if(!shield.visible){last=-1;return;}
    shield.rotation.y=player.yaw;
    shield.position.copy(player.position);
    shield.translateZ(shieldReach);
    const {u,hold,flash}=state;
    const rise=T.MathUtils.smoothstep(u,0,hold?1:.22);
    const fade=hold?0:T.MathUtils.smoothstep(u,.75,1);
    shield.position.y=(player.height||0)+(sprite?shieldHeight:.65);
    shield.scale.setScalar((.65+.24*rise)*(1-.48*fade));
    if(!sprite)shield.scale.y*=.79;
    const c=flash?gold:ice;
    stage?.emit?.(shield.position,flash?'parry':'lightning',(.31+.38*rise)*(1-fade),1.43);
    const tick=Math.floor(t*22);
    if(tick===last&&c===lastColor)return;
    last=tick;lastColor=c;
    const p=painterFor(clearFrame(frame));
    p.disc(32,32,27,c[3],r=>r>.89?.38:r>.7?.19:.08);
    p.ring(32,32,28,2,c[4]);
    if(!sprite){
      for(let i=0;i<12;i++){
        const a=i*tau/12-tick*.014,x=Math.cos(a),y=Math.sin(a);
        p.arc(32,32,22,1,a+.055,a+.39,c[4]);
        const length=i%3?2:5;
        p.line(32+(22-length)*x,32+(22-length)*y,32+24*x,32+24*y,c[6]);
      }
    }
    for(let i=0;i<6;i++){
      const a=i*tau/6+tick*.04;
      p.arc(32,32,28,u=>1+u*2,a,a+.75,c[6]);
      let x=32+Math.cos(a)*26,y=32+Math.sin(a)*26;
      for(let j=1;j<=5;j++){
        const r=25+3*Math.sin(j*11+i*7+tick*3);
        const dx=32+Math.cos(a+j*.21)*r,dy=32+Math.sin(a+j*.21)*r;
        p.line(x,y,dx,dy,c[7]);
        x=dx;y=dy;
      }
      if(!(i%2))star(p,x,y,3,c[7]);
    }
    composite(frame,rgba);
    map.needsUpdate=true;
  };
}
