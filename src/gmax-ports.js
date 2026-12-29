import {between} from './giant-arena.js';
import * as T from 'three';
import {arsenal,sweepReach,sweepStart} from './gmax-fire.js';

const smooth=T.MathUtils.smoothstep;
const v=(...a)=>new T.Vector3(...a),tmp=v(),dir=v(),pivot=v();
const spokes=[0,8,-3,3,-4,4,-7,7,-1,1,-2,2,-5,5,-6,6];
const up=v(0,1,0),rot=new T.Quaternion(),inv=new T.Matrix4();
// Fixed rail in carapace coordinates, at the seated shell's resting pitch.
const rail=v(0,Math.sin(.675+.077),-Math.cos(.675+.077));
// Muzzle centres and rings at the shell sockets in the shipped GLB's bind
// coordinates. Both flanks share a layout. Port zero is the main bore.
function sockets(){
  const list=[];
  function port(x,y,z,u,h,d,r){
    for(const s of x?[-1,1]:[1]){
      const base=v(s*x,y,z),axis=v(s*u,h,d).sub(base);
      list.push({base,reach:axis.length(),axis:axis.normalize(),r,tip:v(),direction:v(),socket:v(),joint:v()});
    }
  }
  port(0,.828,.025,0,.957,.148,.066);
  port(0,.706,-.276,0,.762,-.329,.036);
  port(.241,.677,.034,.305,.741,.059,.038);
  port(.278,.625,-.049,.35,.669,-.054,.036);
  port(.239,.563,-.236,.29,.596,-.29,.038);
  port(.132,.793,-.009,.154,.865,-.001,.021);
  port(.103,.805,-.061,.114,.878,-.085,.021);
  port(.124,.772,-.121,.145,.843,-.149,.021);
  port(.108,.729,-.209,.129,.793,-.251,.021);
  return list;
}
// Split only a shared ring at each hinge. Mixed weights on a steel shaft
// would otherwise pull the neighbouring shell triangles along for the ride.
export function cutPorts(geo){
  const ports=sockets(),pos=geo.attributes.position,ix=geo.index.array;
  const end=pos.count,owner=new Int8Array(end).fill(-1),copies=[],extra=new Map();
  const centroid=v();
  for(let i=0;i<ix.length;i+=3){
    centroid.set(0,0,0);
    for(let k=0;k<3;k++)centroid.add(tmp.fromBufferAttribute(pos,ix[i+k]));
    centroid.multiplyScalar(1/3);
    let part=0,best=1.12;
    if(centroid.y>.5)for(let j=0;j<ports.length;j++){
      const {axis,base,r,reach}=ports[j];
      const h=tmp.subVectors(centroid,base).dot(axis);
      if(h<-.002||h>reach+.021)continue;
      const score=tmp.addScaledVector(axis,-h).length()/r;
      if(score<best){best=score;part=j+1;}
    }
    for(let k=0;k<3;k++){
      const a=ix[i+k];
      if(owner[a]<0)owner[a]=part;
      if(owner[a]===part)continue;
      const key=part*end+a;
      if(!extra.has(key)){
        extra.set(key,end+copies.length);
        copies.push({a,part});
      }
      ix[i+k]=extra.get(key);
    }
  }
  for(const [name,attr] of Object.entries(geo.attributes)){
    const n=attr.itemSize,data=new attr.array.constructor((end+copies.length)*n);
    data.set(attr.array);
    copies.forEach(({a},i)=>data.set(data.subarray(a*n,a*n+n),(end+i)*n));
    geo.setAttribute(name,new T.BufferAttribute(data,n,attr.normalized));
  }
  const groups=new Int8Array(end+copies.length);
  groups.set(owner);
  copies.forEach(({part},i)=>groups[end+i]=part);
  return {ports,groups};
}

// Retract into the opening in shell coordinates, continuously across UV
// seams. Compress only on the belly side of the cream rim. A discontinuous
// per-limb mask leaves thin spikes on the back and at the tail socket.
export function retractTarget(pos,groups){
  const data=pos.array.slice();
  const c=Math.cos(.966),s=Math.sin(.966);
  for(let i=0;i<pos.count;i++){
    if(groups[i]>0)continue;
    const x=pos.getX(i),y=pos.getY(i)-.44,z=pos.getZ(i)+.057;
    const h=c*y-s*z,t=s*y+c*z;
    const r=Math.hypot(x,t*.90);
    const k=Math.max(smooth(-h+.23*r,-.037,.19),smooth(-t,.216,.456));
    if(!k)continue;
    const scale=1-k*(1-Math.min(.77,.219/Math.max(.001,r)));
    const cap=Math.max(-.089,h);
    const b=.93*cap+.07*h;
    data[3*i]=x*scale;
    data[3*i+1]=.44+c*b+s*t*scale;
    data[3*i+2]=-.057-s*b+c*t*scale;
  }
  return new T.BufferAttribute(data,3);
}

export function alignPorts(mesh,w,blend){
  const {ports,joints:{trunk}}=mesh.userData;
  const {move:m,time:t}=w.clock;
  const active=blend>0&&w.fire;
  const vertical=m.id==='fault'||m.id==='gauntlet'&&w.fort;
  const block=active&&m===arsenal.salvo?between(w.boss.position,w.fire.target):null;
  if(active||vertical)inv.copy(trunk.matrixWorld).invert();
  for(let i=0;i<ports.length;i++){
    const {bone,axis,reach,tip,direction,socket,joint}=ports[i];
    if(m===arsenal.salvo){
      bone.position.copy(bone.userData.rest);
      bone.quaternion.identity();
    }
    socket.copy(bone.position).applyMatrix4(trunk.matrixWorld);
    if(vertical){
      const lift=smooth(t,0,.74)*(1-smooth(t,m.recover-.63,m.recover));
      dir.set(0,1,0);
      if(m.id==='gauntlet')dir.set(-w.fort.n.x,.76,-w.fort.n.z).normalize();
      dir.transformDirection(inv);
      bone.quaternion.slerp(rot.setFromUnitVectors(axis,dir),lift);
    }else if(active&&(m!==arsenal.laser||!i)&&(m.id!=='rally'||!i)){
      if(m===arsenal.radial){
        // Fan out in the flattened, rotating shell's own equatorial plane.
        const angle=spokes[i]*Math.PI/8;
        dir.set(Math.sin(angle),-.045,Math.cos(angle));
        dir.applyQuaternion(trunk.parent.parent.getWorldQuaternion(rot));
        dir.applyAxisAngle(up,trunk.parent.rotation.y);
        dir.transformDirection(inv);
        bone.position.addScaledVector(dir,.046*blend);
      }else{
        // The hinges ride out of their armoured wells before dipping.
        // A short telescoping sleeve clears the crown and the shell lip.
        const extension=m.fortress?(!i?.18:.114):m===arsenal.laser?.284:(i===0?.228:i===1?.074:i<8?.152:.13);
        // Keep the deployed bearings fixed to the rack. Only the individual
        // barrel rotates, with its own elevation and parallax to the target.
        const guide=m.fortress?axis:m===arsenal.salvo?rail:tmp.copy(w.fire.n).transformDirection(inv);
        bone.position.addScaledVector(guide,extension*blend);
        if(m===arsenal.laser){
          const d=t<m.release?T.MathUtils.lerp(Math.max(sweepStart,w.boss.position.distanceTo(w.fire.target)),sweepStart,smooth(t,2.51,3)):sweepReach(w);
          pivot.copy(w.boss.position).addScaledVector(w.fire.n,d).setY(.06);
        }else if(block){
          pivot.lerpVectors(w.boss.position,w.fire.target,block.t).setY(1.48);
        }else pivot.copy(w.fire.target);
        dir.copy(pivot).applyMatrix4(inv).sub(bone.position).normalize();
      }
      rot.setFromUnitVectors(axis,dir);
      bone.quaternion.slerp(rot,blend);
    }
    bone.updateMatrixWorld(true);
    joint.setFromMatrixPosition(bone.matrixWorld);
    direction.copy(axis).transformDirection(bone.matrixWorld);
    tip.copy(axis).multiplyScalar(reach).applyMatrix4(bone.matrixWorld);
  }
}
