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

export function barrierEffect(scene,sprite=false){
  const material=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,
    uniforms:{time:{value:0},pulse:{value:0}},
    vertexShader:`varying vec2 xy;
      void main(){
        xy=position.xy;
        vec3 p=position;
        p.z=.18*(1.-dot(xy,xy));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`varying vec2 xy;
      uniform float time,pulse;
      float zig(float a){return abs(fract(a)*2.-1.);}
      void main(){
        float r=length(xy),a=atan(xy.y,xy.x)/6.2831853+.5;
        float arc=.82+.095*zig(a*13.+time*1.4)+.05*zig(a*29.-time*2.);
        float bolt=1.-smoothstep(.004,.027,abs(r-arc));
        float edge=smoothstep(.935,.985,r);
        float sparks=pow(zig(a*6.+time*.65),8.)*smoothstep(.6,.96,r);
        float light=max(edge,bolt)+sparks;
        vec3 color=mix(vec3(.03,.52,1.),vec3(.68,1.,1.),light);
        color=mix(color,vec3(1.,.94,.34),pulse*.72);
        gl_FragColor=vec4(color,clamp(.12+.21*r*r+light*.78+pulse*.25,0.,1.));
      }`
  });
  const shield=new T.Mesh(new T.CircleGeometry(1,64),material);
  shield.visible=false;
  scene.add(shield);
  return (player,t)=>{
    shield.visible=player.guarding;
    if(!shield.visible)return;
    shield.rotation.y=player.yaw;
    shield.position.copy(player.position);
    shield.translateZ(.48);
    shield.position.y=sprite?.56:.62;
    shield.scale.setScalar(.71*(.72+.28*T.MathUtils.smoothstep(player.guardAge,0,.09)));
    material.uniforms.time.value=t;
    material.uniforms.pulse.value=player.orbs.burst/.34;
  };
}
