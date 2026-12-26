import {BufferAttribute,Vector3} from 'three';

// At full retraction all patches have the same rotation. Express the surface
// once in shell space, independent of spin angle, world pitch or camera yaw.
// Its radial correction is therefore also a bind-space morph delta.
export function prepareSockets(mesh){
  const g=mesh.geometry,base=g.attributes.position;
  const center=new Vector3(0,.495,-.049);
  const anchor=mesh.skeleton.bones.find(b=>b.name==='j41');
  const inverse=anchor.quaternion.clone().invert();
  const rest=mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(anchor)].clone().invert();
  const offset=new Vector3().setFromMatrixPosition(rest).sub(center);
  const local=new Vector3(),bind=new Vector3(),delta=new Vector3();
  const coords=new BufferAttribute(new Float32Array(base.count*3),3);
  const morph=new BufferAttribute(new Float32Array(base.count*3),3);
  for(let i=0;i<base.count;i++){
    bind.fromBufferAttribute(base,i);
    mesh.applyBoneTransform(i,local.copy(bind)).sub(anchor.position).applyQuaternion(inverse).add(offset);
    const radius=local.length();
    local.normalize();
    const x=Math.abs(local.x),y=local.y,z=local.z;
    const cannon=Math.abs(bind.x)>.26&&bind.y>.70&&bind.z<.18;
    const hole=Math.max(.82*y+.57*z-.895,.83*x+.55*z-.934,
      .62*x-.75*y+.22*z-.924,-.85*y-.52*z-.956);
    const depth=Math.min(1,Math.max(0,(hole+.075)/.085));
    // Round the tips of folded toes inwards. Leave the two cannon bores intact.
    const target=.338-.036*depth;
    delta.copy(local).multiplyScalar(cannon?0:depth*(target-radius));
    morph.setXYZ(i,delta.x,delta.y,delta.z);
    if(!cannon)coords.setXYZ(i,local.x,local.y,local.z);
  }
  g.setAttribute('shellDirection',coords);
  g.morphAttributes.position=[morph];
  g.morphTargetsRelative=true;
  mesh.updateMorphTargets();
}

// Shade the inside of each opening in shell coordinates. Texture-based
// thresholding leaves teeth around the white claws and a visible face.
export const shellShader=`
  varying vec3 vShellDirection;
  uniform float uRetract;
  vec3 shadeSockets(vec3 col,bool dots){
    if(uRetract<=0. || dot(vShellDirection,vShellDirection)<.5)return col;
    vec3 p=normalize(vShellDirection);
    p.x=abs(p.x);
    float gap=max(max(dot(p,vec3(0.,.82,.57))-.895,dot(p,vec3(.83,0.,.55))-.934),
                  max(dot(p,vec3(.62,-.75,.22))-.924,dot(p,vec3(0.,-.85,-.52))-.956));
    if(dots){
      // Open in shell space so the rim and the shadow turn with each
      // socket. Keep even the in-between poses on the original ramps.
      float edgeGap=gap-.16*(1.-uRetract);
      if(edgeGap<-.052)return col;
      if(edgeGap<-.012)return p.z>.43?bt_tan:bt_rim;
      if(edgeGap<0.)return p.z>.43?bt_sand:bt_pewter;
      return edgeGap<.015?bt_seam:bt_ink;
    }
    vec3 edge=p.z>.43?vec3(.82,.72,.53):vec3(.77,.80,.79);
    vec3 inner=mix(vec3(.085,.094,.118),vec3(.23,.195,.16),.68*smoothstep(.0,.065,gap));
    vec3 socket=mix(edge,inner,smoothstep(-.006,.003,gap));
    return mix(col,socket,uRetract*smoothstep(-.084,-.035,gap));
  }`;
