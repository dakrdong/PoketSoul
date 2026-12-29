import {outerRadius,between,blockRay} from './giant-arena.js';
import * as T from 'three';
import {arsenal,beamRadius,sweepReach,sweepStart} from './gmax-fire.js';
import {guardBreak} from './guard-break.js';

const V=T.Vector3,up=new V(0,1,0),smooth=T.MathUtils.smoothstep;
// One batch for the hot cores, one for their haze. Positions of rounds are
// integrated from their launch pose, not re-aimed as the shell turns.
export function fireEffects(scene,calm,protectHero){
  const root=new T.Group();
  scene.add(root);
  const tmp=new T.Object3D(),tone=new T.Color(),d=new V(),p=new V(),end=new V();
  const geometry=new T.OctahedronGeometry(1);
  function layer(soft){
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,
      blending:soft?T.AdditiveBlending:T.NormalBlending,opacity:soft?(calm?.12:.26):1});
    const mesh=new T.InstancedMesh(geometry,mat,400);
    mesh.frustumCulled=false;
    mesh.renderOrder=soft?7:6;
    root.add(mesh);
    return mesh;
  }
  const core=layer(false),halo=layer(true);
  // Sealed collars cover the cut at each rotating barrel. They sit inside
  // the sprite outline, share scene depth, and need only two draw calls.
  function steel(geo,color){
    const mat=new T.MeshLambertMaterial({color,emissive:color,emissiveIntensity:.78,flatShading:true});
    protectHero(mat);
    const batch=new T.InstancedMesh(geo,mat,16);
    batch.frustumCulled=false;
    root.add(batch);
    return batch;
  }
  const sleeve=steel(new T.CylinderGeometry(.88,1,1,12),0x8d80a4);
  const hub=steel(new T.SphereGeometry(1,12,8),0x826e92);
  function mounts(ports){
    hub.count=sleeve.count=0;
    for(const {socket,joint,r} of ports){
      const length=d.subVectors(joint,socket).length();
      if(length<.01)continue;
      const radius=Math.min(r*10.9,length*2);
      tmp.position.lerpVectors(socket,joint,.5);
      tmp.scale.set(radius,length+.06,radius);
      tmp.quaternion.setFromUnitVectors(up,d.normalize());
      tmp.updateMatrix();
      sleeve.setMatrixAt(sleeve.count++,tmp.matrix);
      tmp.position.copy(joint);
      tmp.scale.setScalar(radius*1.08);
      tmp.updateMatrix();
      hub.setMatrixAt(hub.count++,tmp.matrix);
    }
    sleeve.instanceMatrix.needsUpdate=hub.instanceMatrix.needsUpdate=true;
  }
  function spark(batch,at,dir,r,len,color){
    if(r<.002||batch.count>=batch.instanceMatrix.count)return;
    tmp.position.copy(at);
    tmp.quaternion.setFromUnitVectors(up,dir);
    tmp.scale.set(r,len,r);
    tmp.updateMatrix();
    batch.setMatrixAt(batch.count,tmp.matrix);
    batch.setColorAt(batch.count++,tone.setHex(color));
  }
  const wave=new T.RingGeometry(.978,1,256);
  const vertices=wave.attributes.position;
  const range=new T.BufferAttribute(new Float32Array(vertices.count),1);
  wave.setAttribute('range',range);
  // The rotating shell stays planted. Sample its screen of cover once
  // per attack so the three rings do not run through a protected lane.
  function cutWave(origin){
    const reach=outerRadius*2;
    for(let i=0;i<vertices.count;i++){
      const x=vertices.getX(i),z=-vertices.getY(i),k=reach/Math.hypot(x,z);
      range.setX(i,reach*(blockRay(origin.x,origin.z,x*k,z*k)?.t??1));
    }
    range.needsUpdate=true;
  }
  const pulseRing=new T.Mesh(wave,
    new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{opacity:{value:0}},
      vertexShader:`attribute float range; varying vec2 floorPos;varying float beyond;
        void main(){
          vec4 at=modelMatrix*vec4(position,1.);
          floorPos=at.xz;
          beyond=length(at.xz-modelMatrix[3].xz)-range;
          gl_Position=projectionMatrix*viewMatrix*at;
        }`,
      fragmentShader:`uniform float opacity;varying vec2 floorPos;varying float beyond;
        void main(){
          if(length(floorPos)>${outerRadius+.4}||beyond>0.)discard;
          gl_FragColor=vec4(.91,.45,1.,opacity);
        }`
    }));
  pulseRing.rotation.x=-Math.PI/2;
  pulseRing.renderOrder=3;
  root.add(pulseRing);
  const heat=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{amp:{value:0},time:{value:0}},
    vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st; uniform float amp,time;
      void main(){
        float x=abs(st.x*2.-1.),y=st.y;
        float side=smoothstep(.89,.98,x);
        float arrows=step(.92,fract(y*8.-time*1.4-x*.26));
        float line=1.-smoothstep(.0,.07,x);
        vec3 c=mix(vec3(.96,.045,.13),vec3(1.,.65,.34),line);
        gl_FragColor=vec4(c,amp*(.15+.65*side+.29*arrows+.76*line));
      }`
  }));
  heat.renderOrder=3;
  root.add(heat);
  const beam=new T.Mesh(new T.CylinderGeometry(.8,1,1,20),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`varying vec3 n,v;varying vec2 st;
      void main(){
        n=normalize(normalMatrix*normal);st=uv;
        vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`varying vec3 n,v;varying vec2 st;uniform float time;
      void main(){
        float a=abs(dot(normalize(n),normalize(v)));
        float curl=fract(st.y*4.+st.x*2.-time*5.);
        vec3 c=mix(vec3(.95,.02,.22),vec3(1.,.46,.235),step(.47,a));
        c=mix(c,vec3(1.,1.,.84),step(.86,a+.07*step(.87,curl)));
        gl_FragColor=vec4(c,.88+.12*a);
      }`
  }));
  beam.renderOrder=5;root.add(beam);
  const pool=Array.from({length:96},()=>({at:-1,origin:new V(),dir:new V()}));
  let cursor=0,last=null;
  const ticks=new Int16Array(16);
  function spray(w,stage,t,m){
    const radial=m===arsenal.radial;
    const hot=radial?0xf6dbff:0xfff193,edge=radial?0xb568ff:0xff5820;
    const sec=t-m.release;
    // An outward compression wave singles out each of the three harmful
    // volleys from the continuous counter-rotating stream of rounds.
    const front=(sec-.31)%1;
    if(radial&&sec>=.31&&sec<3&&front<.57){
      pulseRing.visible=true;
      pulseRing.position.copy(w.boss.position).y=.073;
      pulseRing.scale.setScalar(2.3+front*67);
      pulseRing.material.uniforms.opacity.value=(calm?.39:.8)*(1-front/.57);
    }
    const block=radial?null:between(w.boss.position,w.fire.target);
    const pulse=Math.exp(-(((sec%1-.5)*9)**2));
    for(const [i,{tip,direction}] of w.ports.entries()){
      const size=i===0?.27:.13;
      if(sec<0){
        const a=.48*smooth(t,0,.48)+.52*smooth(sec,-1,0);
        if(i<2)stage.emit(tip,radial?'giant':'fever',a*1.36,2.48);
        spark(core,tip,direction,size*a,size*a,hot);
        spark(halo,tip,direction,2*size*a,2.5*size*a,edge);
        continue;
      }
      if(t>=m.stop)continue;
      const period=calm?.26:.156;
      const age=sec-(i%5)*.012,step=Math.floor(age/period);
      if(step>=0&&step!==ticks[i]){
        ticks[i]=step;
        const q=pool[cursor++%pool.length];
        q.at=t;q.origin.copy(tip);q.dir.copy(direction);q.big=i===0;
        q.speed=radial?67:Math.max(12,q.origin.distanceTo(w.fire.target)/.245);
        q.life=radial?.57:Math.min(.48,(tip.y-.035)/Math.max(.02,-q.dir.y*q.speed));
        const travel=q.life*q.speed;
        const over=between(w.boss.position,tip);
        const hit=blockRay(tip.x,tip.z,travel*q.dir.x,travel*q.dir.z);
        q.impact=over||hit||block;
        if(q.impact){
          // A wide battery can overhang a nearby obstacle. Even those
          // rounds must end on the incoming side of the parapet.
          if(over)end.lerpVectors(w.boss.position,tip,over.t).setY(tip.y);
          else if(hit)end.copy(tip).addScaledVector(q.dir,travel*hit.t);
          else end.lerpVectors(w.boss.position,w.fire.target,block.t).setY(1.48);
          end.y=Math.min(q.impact.wall.height-.12,Math.max(.14,end.y));
          if(over)q.origin.copy(end);
          q.life=q.dir.subVectors(end,q.origin).length()/q.speed;
          q.dir.normalize();
        }
      }
      const a=1-smooth(age%period,0,.075);
      p.copy(tip).addScaledVector(direction,.19*a);
      spark(core,p,direction,size*a,size*2.2*a,hot);
      spark(halo,p,direction,size*2.3*a,size*3.1*a,edge);
      if(i<3)stage.emit(tip,radial?'giant':'fever',.46+1.8*a,2.8);
    }
    for(const q of pool){
      const dt=t-q.at;
      if(q.at<0||dt<0||dt>q.life+.14)continue;
      const r=(q.big?.108:.065)*(1+.36*pulse);
      p.copy(q.origin).addScaledVector(q.dir,Math.min(dt,q.life)*q.speed);
      if(p.x*p.x+p.z*p.z>(outerRadius+.5)**2)continue;
      if(dt<q.life){
        const remaining=(q.life-dt)*q.speed;
        spark(core,p,q.dir,r,Math.min(remaining,.5+3*r),hot);
        spark(halo,p,q.dir,2.5*r,Math.min(remaining,.8+3*r),edge);
      }else if(q.impact||p.y<.18){
        const k=(dt-q.life)/.14;
        if(q.impact){
          p.x+=q.impact.nx*(.04+.24*k);
          p.z+=q.impact.nz*(.04+.24*k);
          if(k<.25)stage.emit(p,radial?'giant':'fever',1.8,2.6);
        }
        p.y+=k*.34;
        spark(core,p,up,r*(1-k),.36*(1-k),hot);
        spark(halo,p,up,.29*(1-k),.42*(1-k),edge);
      }
    }
    if(!radial&&sec>0&&t<m.stop){
      if(block)end.lerpVectors(w.boss.position,w.fire.target,block.t).setY(1.48);
      stage.emit(block?end:w.fire.target,'fever',.53+2*pulse,2.22);
    }
  }
  function laser(w,stage,t,m){
    const {n,length}=w.fire,tip=w.ports[0].tip;
    const u=Math.min(1,t/m.release),reach=sweepReach(w);
    const at=w.boss.position,a=t-m.release;
    end.copy(at).addScaledVector(n,reach).setY(.055);
    if(t<m.stop){
      const start=t<m.release?sweepStart:reach,span=Math.max(.001,length-start);
      heat.visible=true;
      heat.position.copy(at).addScaledVector(n,start+span*.5).setY(.051);
      heat.rotation.set(-Math.PI/2,Math.atan2(n.x,n.z)+Math.PI,0,'YXZ');
      heat.scale.set(beamRadius*2,span,1);
      heat.material.uniforms.amp.value=t<m.release?.43+.57*u:.64;
      heat.material.uniforms.time.value=calm?0:t;
      const power=.18+.54*u*u;
      spark(core,tip,up,power,power,0xffefbb);
      spark(halo,tip,up,power*2,power*2,0xff152c);
      stage.emit(tip,'wound',.94+2*u,5.6);
    }
    if(a<0){
      const foot=stage.project(at,0),dot=stage.unit*6.32*w.scale/Math.max(2,foot.depth);
      guardBreak(stage,foot,dot,stage.project(tip),w,null);
      for(let j=0;j<(calm?12:30);j++){
        const k=(j*.618+t*.97)%1,h=j*2.4+k*2,rad=(1-k)*2.14;
        d.set(Math.sin(h),Math.sin(j*8.7),Math.cos(h)).normalize();
        p.copy(tip).addScaledVector(d,rad+.12);
        spark(core,p,d,.063*k,.23*k,j%4===1?0xffdf9c:0xff5861);
      }
    }else if(t<m.stop+.32){
      if(t<m.stop){
        beam.visible=true;
        const len=d.subVectors(end,tip).length();d.normalize();
        beam.position.lerpVectors(end,tip,.5);
        beam.quaternion.setFromUnitVectors(up,d);
        beam.scale.set(.405,len,.405);
        beam.material.uniforms.time.value=t;
        spark(halo,beam.position,d,.98,len*.76,0xff112c);
        spark(halo,end,up,1.65,1.07,0xff4823);
        spark(core,end,up,.83,.7,0xfff4c0);
        stage.emit(end,'wound',4.3,5.3);
      }
      for(let j=0;j<(calm?18:52);j++){
        const age=(a+.33*j*.618)% .33;
        if(age>a||age<t-m.stop)continue;
        const h=j*2.4,k=age/.33;
        const z=T.MathUtils.lerp(sweepStart,length,(a-age)/(m.stop-m.release));
        p.copy(at).addScaledVector(n,z);
        d.set(Math.sin(h),.46+.2*(j%5),Math.cos(h)).normalize();
        p.addScaledVector(d,k*(1+j%4*.6));
        p.y+=.1+.45*Math.sin(Math.PI*k);
        spark(core,p,d,.105*(1-k),.39*(1-k),j%3?0xff8941:0xfff2bb);
      }
    }
  }
  return (w,stage)=>{
    root.visible=!!(w?.artillery&&w.active&&w.ports&&w.fire&&w.clock.time>=0);
    if(!root.visible){last=null;return;}
    const {move:m,time:t}=w.clock;
    if(last!==w.fire){
      last=w.fire;
      if(m===arsenal.radial)cutWave(w.boss.position);
      ticks.fill(-1);
      for(const q of pool)q.at=-1;
    }
    mounts(w.ports);
    pulseRing.visible=heat.visible=beam.visible=false;
    core.count=halo.count=0;
    if(m===arsenal.laser)laser(w,stage,t,m);
    else spray(w,stage,t,m);
    for(const batch of [core,halo])if(batch.count){
      batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true;
    }
  };
}
