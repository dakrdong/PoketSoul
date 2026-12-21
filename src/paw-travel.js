import {Matrix4,Vector3,MathUtils,Quaternion} from 'three';
import {support} from './tripo-gait.js';

// Convert the field's projected travel to each offscreen camera's model units.
const fieldPixels=180/(2*6.32*Math.tan(35*Math.PI/360));
const wrap=x=>x-Math.floor(x);
function track(phase,start,duty){
  const f=wrap(phase-start);
  // Constant ground speed on support. Match that velocity at lift and landing.
  const t=MathUtils.clamp((f-duty)/(1-duty),0,1);
  if(f<=duty)return duty*.5-f;
  // Ease the toe off quickly so the swinging foot stays on its own side.
  return duty*(t*t*(3-2*t)-.5)-(1-duty)*t*(1-t)*(1-2*t)**7;
}

// Work in the spine frame. Transport the authored elbow pole to the
// requested direction, keeping both link lengths and the pad's attitude.
function reachPad(chain,move){
  const a=chain[0].bone,b=chain[2].bone,c=chain[5].bone;
  const fore=a.quaternion.clone().multiply(b.quaternion);
  const wrist=fore.clone().multiply(c.quaternion);
  const upper=b.position.clone().applyQuaternion(a.quaternion);
  const lower=c.position.clone().applyQuaternion(fore);
  const ray=upper.clone().add(lower);
  const end=a.position.clone().add(ray).add(move);
  const axis=ray.clone().addScaledVector(move,.88);
  const u=upper.length(),l=lower.length();
  const length=MathUtils.clamp(axis.length(),.70*(u+l),.986*(u+l));
  axis.normalize();ray.normalize();
  const pole=upper.clone().addScaledVector(ray,-upper.dot(ray)).normalize()
    .applyQuaternion(new Quaternion().setFromUnitVectors(ray,axis));
  const x=(u*u-l*l+length*length)/(2*length);
  const first=axis.clone().multiplyScalar(x).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-x*x)));
  const second=axis.clone().multiplyScalar(length).sub(first);
  a.position.copy(end).addScaledVector(axis,-length);
  a.quaternion.premultiply(new Quaternion().setFromUnitVectors(upper.normalize(),first.normalize()));
  fore.premultiply(new Quaternion().setFromUnitVectors(lower.normalize(),second.normalize()));
  b.quaternion.copy(a.quaternion).invert().multiply(fore);
  c.quaternion.copy(fore).invert().multiply(wrist);
}

export function pawTravel(scene,tripo){
  const scale=fieldPixels/(tripo?.316*143:56);
  const inverse=new Matrix4(),transform=new Matrix4(),point=new Vector3(),delta=new Vector3();
  const legs=[];
  for(const left of [true,false])for(const front of [true,false]){
    const side=left?'L':'R',sign=left?1:-1;
    const pad=tripo?(front?'PawF':'PawH'):(front?'Paw':'Foot');
    // Fractions of the paw displacement inherited at each branch of the skin.
    const parts=tripo?front?
      [['Arm',.12],['ArmBend',.16],['Fore',.37],['ForeArc',.08],['ForeBend',.25],[pad,.51]]:
      [['Thigh',.10],['ThighBend',.18],['Shin',.35],['Hock',.46],[pad,.09]]:
      [[front?'Arm':'Leg',front?.36:.18],[pad,front?.64:.82]];
    const chain=parts.map(([id,w])=>({bone:scene.getObjectByName(id+side),w,base:new Vector3(),rotation:new Quaternion()}));
    const walk=tripo?[(front?.205:0)+(left?0:.5),front?.585:.6]:[front?(left?0:.5):(left?.54:.04),.3];
    const run=tripo?[(front?.706:.023)+(left?0:.033),front?.224:.21]:[front?(left?.46:.53):(left?0:.05),.2];
    const z=tripo?[front?19.8/143:-31/143,front?24.8/143:-35/143]:[front?.12:-.154,front?.13:-.08];
    legs.push({chain,walk,run,z,sign,front,left});
  }
  let active=false;
  function restore(){
    if(!active)return;
    for(const {chain} of legs)for(const {bone,base,rotation} of chain){
      bone.position.copy(base);bone.quaternion.copy(rotation);
    }
    active=false;
  }
  function apply(player,layers){
    restore();
    if(!player?.strafe||!player.gaitStride||player.roll)return;
    let weight=0,fast=0;
    for(const [name,,w] of layers){
      if(name==='Walk'||name==='Run')weight+=w;
      if(name==='Run')fast=w;
    }
    if(!weight)return;
    const sheet=tripo&&player.strides?.sheetClock;
    const run=fast/weight,phase=sheet?
      layers.find(([k])=>k==='Run'||k==='Walk')[1]:player.step/(2*Math.PI);
    const side=player.gaitSide,forward=player.gaitForward;
    if(!sheet&&!side&&forward>0)return;
    scene.updateMatrixWorld(true);
    inverse.copy(scene.matrixWorld).invert();
    active=true;
    for(const {chain,walk,run:sprint,z,sign,front,left} of legs){
      const paw=chain.at(-1).bone;
      point.setFromMatrixPosition(paw.matrixWorld).applyMatrix4(inverse);
      const slow=sheet?support(false,front,left):walk;
      const travel=scale*player.gaitStride*MathUtils.lerp(track(phase,...slow),track(phase,...sprint),run);
      const width=tripo?(front?.087:.083):(front?.107:.09);
      const x=sign*(width+.031*Math.abs(side))+side*travel;
      // A model unit projects to a slightly different distance than a
      // meadow unit. Preserve the free swing on straight strides.
      if(sheet&&!side)delta.set(0,0,weight*travel*(1-1/scale));
      else delta.set(x-point.x,0,MathUtils.lerp(...z,run)+Math.abs(forward)*travel-point.z).multiplyScalar(weight);
      for(const {bone,base,rotation} of chain){
        base.copy(bone.position);rotation.copy(bone.quaternion);
      }
      if(sheet&&front){
        transform.copy(chain[0].bone.parent.matrixWorld).invert().multiply(scene.matrixWorld);
        const e=transform.elements;
        reachPad(chain,new Vector3(e[0],e[1],e[2]).multiplyScalar(delta.x)
          .addScaledVector(point.set(e[8],e[9],e[10]),delta.z));
        continue;
      }
      for(const {bone,w} of chain){
        transform.copy(bone.parent.matrixWorld).invert().multiply(scene.matrixWorld);
        const e=transform.elements;
        bone.position.x+=w*(e[0]*delta.x+e[8]*delta.z);
        bone.position.y+=w*(e[1]*delta.x+e[9]*delta.z);
        bone.position.z+=w*(e[2]*delta.x+e[10]*delta.z);
      }
    }
  }
  return {apply,restore};
}
