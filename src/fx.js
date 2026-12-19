import * as T from 'three';
import {seedRandom} from './meadow.js';
import {pilot} from './attacks.js';
import {tint,moon} from './hero-theme.js';

export function particles(scene,plants=[]) {
  const rand=seedRandom(741),box=new T.BoxGeometry(1,1,1);
  // 맵 전체의 꽃가루, 발먼지, 전기 불꽃을 인스턴스 한 묶음으로 그린다.
  const mat=new T.ShaderMaterial({
    vertexShader:`varying vec3 c;
      void main(){
        c=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 c; void main(){gl_FragColor=vec4(c,1.);}`
  });
  const cubes=new T.InstancedMesh(box,mat,256);
  cubes.frustumCulled=false;
  const dummy=new T.Object3D(), col=new T.Color(),up=new T.Vector3(0,1,0);
  const yellow=col.setHex(tint(0xffd21d,0xb99dff)).convertLinearToSRGB().clone(), white=new T.Color(1,1,.88);
  const dust=new T.Color(.97,.884,.552);
  const motes=Array.from({length:86},()=>({x:rand()*27-13.5,y:rand()*2.2,z:rand()*27-13.5,phase:rand()*6.28}));
  const puffs=[];
  let lastStep=-1,discharged=false,lastStrike=null;
  function speck(p,r,color,end=null) {
    const i=cubes.count++;
    if(end) {
      const diff=end.clone().sub(p);
      dummy.scale.set(r,diff.length()+r*.6,r);
      dummy.position.copy(p).lerp(end,.5);
      dummy.quaternion.setFromUnitVectors(up,diff.normalize());
    } else {
      dummy.rotation.set(.1,.3,r*19);
      dummy.scale.setScalar(r);
      dummy.position.copy(p);
    }
    dummy.updateMatrix();
    cubes.setMatrixAt(i,dummy.matrix);
    cubes.setColorAt(i,color);
  }
  scene.add(cubes);
  const v=new T.Vector3(),projected=new T.Vector3();
  return function(t,dt,player,camera){
    cubes.count=0;
    for(const m of motes){
      const r=.019*Math.max(0,Math.sin(m.phase+t*1.4));
      if(r<=.007) continue;
      v.set(m.x+.44*Math.sin(.55*t+m.phase),m.y+.17*Math.sin(t+m.phase),m.z);
      projected.copy(v).project(camera);
      if(Math.abs(projected.x)>.53/camera.aspect && projected.z<1) speck(v,r,white);
    }
    const dashing=player.dashFwd||player.dashSide;
    const atkFx=player.atk==='atk5' && player.atkT<.55 ? player.atkT
      : player.atk==='atk_heavy' && player.atkT>.32 && player.atkT<.68 ? player.atkT
      : (player.atk==='atk3'||player.atk==='atk4') && player.atkT>.25 && player.atkT<.70 ? player.atkT : 0;
    const cur=player.roll?Math.floor(10*player.roll)+500:dashing?Math.floor(14*dashing)+900:atkFx?Math.floor(16*atkFx)+1500:player.knockdown&&player.knockdown>.52&&player.knockdown<.75?Math.floor(14*player.knockdown)+1200:Math.floor(player.step/Math.PI);
    if(((player.speed>.45 && !player.jump)||player.roll||dashing||atkFx||(player.knockdown>.52&&player.knockdown<.75)) && cur!==lastStep){
      const slam=(player.atk==='atk5'&&player.atkT>=.34)||(player.atk==='atk_heavy'&&player.atkT>=.42);
      const n=slam?7:3;
      for(let j=0;j<n;j++){
        const spread=slam?.85:.46;
        puffs.push({p:player.position.clone().add(v.set(rand()*spread-spread/2,.076+(atkFx&&!slam?player.height*.6:0),rand()*spread-spread/2)),vy:.34+rand()*(slam?.95:.52),r:.052+(slam?.08:.053)*rand(),age:0,bolt:!!(dashing||atkFx)&&j%2===0});
      }
      lastStep=cur;
    }
    // Ballistic dirt clods and sparks originate at the actual contact
    // point and keep their world position when the camera or player moves.
    const strike=player.combat?.strike;
    if(strike&&strike!==lastStrike){
      lastStrike=strike;
      if(player.atk&&player.impactAge<.14){
        const slam=player.atk==='atk5'||(player.atk==='atk_heavy'&&player._atkChainFrom===4);
        const n=slam?29:player.atk==='atk3'?12:7;
        const origin=player.position.clone();
        if(!slam){
          origin.x+=.85*Math.sin(player.yaw);
          origin.z+=.85*Math.cos(player.yaw);
          origin.y=player.height+.53;
        }else origin.y=.08;
        for(let j=0;j<n&&puffs.length<145;j++){
          const a=(j+rand()*.6)*Math.PI*2/n;
          const speed=(slam?2.9:1.4)*(.5+.85*rand());
          const velocity=new T.Vector3(Math.sin(a)*speed,(slam?2.35:1.05)+rand()*1.8,Math.cos(a)*speed);
          puffs.push({p:origin.clone(),velocity,age:0,r:(slam?.068:.04)+rand()*.043,
            life:slam?.44:.19,bolt:j%3!==1,ice:strike.boost});
        }
      }
    }
    // Ground contacts spark once per discharge, including during hitstop.
    if(player.atk!=='atk_heavy'||!Number.isFinite(player.impactAge))discharged=false;
    else if(!discharged){
      discharged=true;
      for(const point of plants){
        if(puffs.length>=120)break;
        if(player.electricHits(point)){
          puffs.push({p:point.clone(),vy:.7+rand()*1.15,r:.042+rand()*.04,age:0,bolt:true});
        }
      }
    }
    for(let i=puffs.length-1;i>=0;i--){
      const f=puffs[i];
      f.age+=dt;
      const life=f.life||.34;
      if(f.age>life||f.p.y<0){puffs.splice(i,1);continue;}
      if(f.velocity){
        f.p.addScaledVector(f.velocity,dt);
        f.p.y-=9*dt*dt;
        f.velocity.y-=18*dt;
      }else f.p.y+=(f.vy-f.age*1.7)*dt;
      const tail=f.velocity&&f.bolt?v.copy(f.p).addScaledVector(f.velocity,-.034):null;
      speck(f.p,f.r*(1-f.age/life),f.bolt?(f.ice?white:yellow):dust,tail);
    }
    const s=player.spark;
    cubes.instanceMatrix.needsUpdate=true;
    cubes.instanceColor.needsUpdate=true;
    if(!s) return;
    const power=Math.sin(Math.PI*s);
    const noise=seedRandom(Math.floor(s*17)*109);
    // 번개는 얼굴 바깥쪽에서 갈라져 시점이 달라져도 눈을 가리지 않는다.
    const at=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(camera.quaternion)
      .add(player.position).add(new T.Vector3(0,1.085,0));
    for(let j=0;j<7;j++){
      const angle=j*2*Math.PI/7+.16+.25*s+.22*noise();
      const x=Math.cos(angle),y=Math.sin(angle);
      const spread=(.76+.62*noise())*power;
      const distance=.50+.27*Math.abs(y);
      let start=at(x*distance,y*distance,-.31);
      for(let k=1;k<=6;k++){
        const r=distance+spread*k/6;
        const side=(k%2?1:-1)*(.027+noise()*.125);
        const end=at(x*r-y*side,y*r+x*side,-.27+.33*noise());
        speck(start,(.071-k*.008)*power,yellow,end);
        const a=start.clone().addScaledVector(camera.getWorldDirection(v),-.035);
        const b=end.clone().addScaledVector(v,-.035);
        speck(a,(.035-k*.004)*power,white,b);
        if(k===3 || k===4) {
          const branch=at(x*(r+.12)-y*side*3,y*(r+.12)+x*side*3,-.2);
          speck(end,.019*power,white,branch);
        }
        start=end;
      }
      for(let k=0;k<3;k++){
        const p=at(x*(distance+spread+.36*noise()),y*(distance+spread+.36*noise()),-.2);
        speck(p,.043*power,white);
      }
    }
  };
}

// Ground contact expands in the XZ plane from a fixed point of impact.
function groundWave(scene){
  const wave=new T.Mesh(new T.PlaneGeometry(5,5),new T.ShaderMaterial({
    uniforms:{age:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`varying vec2 uv0;
      void main(){
        uv0=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 uv0;
      uniform float age;
      void main(){
        float a=atan(uv0.y,uv0.x);
        float r=length(uv0);
        float front=.11+.8*age*(2.-age);
        float width=.046*(1.-age)+.009;
        float edge=abs(r-front);
        float inner=abs(r-front*.72);
        float arcs=sin(8.*a+3.*age)+.45*sin(17.*a);
        if(edge<width && arcs>age*1.8-1.2){
          gl_FragColor=vec4(edge<width*.50?${tint('vec3(1.,1.,.83)',moon.core)}:${tint('vec3(1.,.69,.04)',moon.edge)},1.-age*age);
        }else if(inner<width*.63 && arcs<.64-age){
          gl_FragColor=vec4(${tint('vec3(1.,.87,.24)',moon.body)},1.-age);
        }else discard;
      }`
  }));
  wave.rotation.x=-Math.PI/2;
  wave.renderOrder=2;
  wave.visible=false;
  scene.add(wave);
  return (player,enabled)=>{
    wave.visible=enabled && player.atk==='atk5' && player.impactAge<.30;
    if(!wave.visible)return;
    wave.position.copy(player.position);
    wave.position.y=.065;
    wave.material.uniforms.age.value=player.impactAge/.30;
  };
}

// Local axes are right, up and forward. Only the view/projection matrix
// decides which part of a stroke passes behind a sprite or terrain.
export function strokePoint(action,u,out){
  const a=(u-.5)*Math.PI*2
  switch(action){
    case 'atk1':
      return out.set(-1.10*Math.sin(a*.55),.49+.11*Math.cos(a*.5),.13+1.09*Math.cos(a*.55))
    case 'atk2':
      return out.set(1.14*Math.sin(a*.52),1.23-1.10*u,.14+1.14*Math.cos(a*.52))
    case 'atk3':
      return out.set(1.56*Math.sin(a),.46+.15*Math.sin(a+.3),1.56*Math.cos(a))
    case 'atk4':{
      const angle=(u-.55)*Math.PI*1.15
      return out.set(.18*Math.sin(angle),.4+1.05*Math.sin(angle),1.09*Math.cos(angle))
    }
    default:
      return out.set(.12*(1-u),.11+1.42*(1-u*u),.28-1.26*(1-u))
  }
}

export function attackTrails(scene){
  const wave=groundWave(scene)
  const geometry=new T.BufferGeometry()
  const steps=44
  const xyz=new T.BufferAttribute(new Float32Array((steps+1)*4*3),3).setUsage(T.DynamicDrawUsage)
  const st=new T.BufferAttribute(new Float32Array((steps+1)*4*2),2)
  const indices=[]
  for(let row=0;row<2;row++)for(let i=0;i<=steps;i++){
    const k=(row*(steps+1)+i)*2
    st.setXY(k,i/steps,-1);st.setXY(k+1,i/steps,1)
    if(i<steps)indices.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  geometry.setAttribute('position',xyz)
  geometry.setAttribute('uv',st)
  geometry.setIndex(indices)
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{boost:{value:0},fade:{value:0}},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`varying vec2 s;
      void main(){
        s=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 s;
      uniform float boost,fade;
      void main(){
        float v=abs(s.y);
        float dots=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*3.,4.);
        if(dots+.3>min(1.,(1.-fade)*2.5)*min(1.,s.x*5.)*4.)discard;
        vec3 gold=v<.35?${tint('vec3(1.,1.,.86)',moon.core)}:v<.74?${tint('vec3(1.,.81,.08)',moon.body)}:${tint('vec3(1.,.42,.015)',moon.edge)};
        vec3 blue=v<.38?vec3(1.):v<.79?vec3(.41,1.,1.):vec3(.03,.52,1.);
        gl_FragColor=vec4(mix(gold,blue,boost),1.);
      }`
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=6
  scene.add(mesh)
  const point=new T.Vector3(),normal=new T.Vector3()
  const tip=new T.Vector3()
  return (state,player,enabled)=>{
    wave(player,enabled)
    mesh.visible=false
    const track=pilot[state.action]
    if(!enabled||!track?.stroke)return null
    const [first,last]=track.stroke,ms=player.atkT*track.duration
    const start=track.ends[first-1],finish=track.ends[last-1]
    if(ms<start||ms>=finish+92)return null
    const i=state.frame
    const head=Math.min(1,(i-first+(ms-track.ends[i-1])/track.ms[i])/(last-first))
    const fade=T.MathUtils.clamp((ms-finish)/92,0,1)
    const spin=state.action==='atk3',upper=state.action==='atk4',dive=state.action==='atk5'
    const span=(spin?.58:upper?.68:.86)*(1-fade)
    mesh.position.copy(player.position)
    mesh.position.y=player.height
    mesh.rotation.y=player.yaw
    const boosted=player.combat.powered||player.combat.strike?.boost&&Number.isFinite(player.impactAge)
    mesh.material.uniforms.boost.value=Number(!!boosted)
    mesh.material.uniforms.fade.value=fade
    for(let j=0;j<=steps;j++){
      const f=j/steps,u=head-Math.min(head,span)*(1-f)
      strokePoint(state.action,u,point)
      if(dive)point.y-=1.42*(1-head*head)
      if(upper)normal.set(.38,point.y-.4,point.z)
      else if(dive)normal.set(1,.1,-.15)
      else normal.set(point.x,spin?.57:.77,point.z)
      normal.normalize()
      const width=(spin||upper?.105:.075)*Math.sqrt(f)*(1-.65*fade)*(1-.56*f**14)
      for(let row=0;row<2;row++){
        const k=(row*(steps+1)+j)*2
        for(let side=0;side<2;side++){
          const v=width*((side*2-1)*(row?.23:1)-(row?1.68:0))
          xyz.setXYZ(k+side,point.x+v*normal.x,point.y+v*normal.y,point.z+v*normal.z)
        }
      }
    }
    geometry.setDrawRange(0,indices.length)
    xyz.needsUpdate=true
    mesh.visible=true
    return tip.copy(point)
  }
}
