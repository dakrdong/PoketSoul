import * as T from 'three';
import {strikeAt,dropAt,skipAt} from './pump-motion.js';
import {cutSeconds,pushSeconds,lossSeconds} from './beam-clash.js';

const {sin,cos,PI,max}=Math;
const {smoothstep}=T.MathUtils;
const up=new T.Vector3(0,1,0),tau=2*PI;
const sun=0xffc227,ice=0x55daff,white=0xfffee0;
const frac=x=>x-Math.floor(x);

// All the geometry is in metres. Depth test against actors, raised tiles
// and cover, then run through the same pixel grid as the rest of the court.
function stream(hot){
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},warm:{value:hot}},
    vertexShader:`varying vec3 normalV,eye;
      varying vec2 st;
      uniform float clock;
      void main(){
        st=uv;
        vec3 p=position;
        float t=uv.y*27.-clock*24.;
        p.xz*=.84+.13*sin(t)+.042*cos(t*2.+uv.x*18.85)+.39*pow(uv.y,4.);
        p.xz*=.46+.54*smoothstep(0.,.16,uv.y);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        normalV=normalMatrix*normal;
        eye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`varying vec3 normalV,eye;
      varying vec2 st;
      uniform float clock;
      uniform bool warm;
      void main(){
        float k=abs(dot(normalize(normalV),normalize(eye)));
        float ribbon=fract(4.*st.x+st.y*1.5-clock*2.6+.07*sin(st.y*18.+clock));
        float g=k+.12*step(.8,ribbon)+.03*st.y;
        g*=.94;
        vec3 rim=warm?vec3(1.,.27,.025):vec3(.04,.29,.9);
        vec3 mid=warm?vec3(1.,.84,.11):vec3(.13,.85,1.);
        vec3 lit=warm?vec3(1.,1.,.76):vec3(.87,1.,1.);
        gl_FragColor=vec4(mix(mix(rim,mid,smoothstep(.27,.38,g)),lit,smoothstep(.89,.94,g)),.5);
      }`
  });
  const m=new T.Mesh(new T.CylinderGeometry(1,1,1,20,36,true),mat);
  m.frustumCulled=false;
  return m;
}

// A depth-tested, pixel-sampled corona. Its centre stays on the physical
// meeting point of both streams even when the camera goes behind a shell.
function corona(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    uniforms:{t:{value:0},tint:{value:new T.Color()},intensity:{value:0}},
    vertexShader:`varying vec2 st;
      void main(){
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);
        mv.xy+=position.xy*length(modelMatrix[0].xyz);
        mv.z+=.014;
        st=uv*2.-1.;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`varying vec2 st;
      uniform float t,intensity;
      uniform vec3 tint;
      void main(){
        float r=length(st);
        if(r>1.)discard;
        float a=atan(st.y,st.x);
        float rays=pow(abs(cos(3.*a+t)),28.);
        float star=1.-smoothstep(.08,.26+.41*rays,r);
        float mist=(1.-smoothstep(0.,1.,r));
        vec3 light=tint*(.73*mist*mist+.22*star)+vec3(.97,.94,.82)*star;
        gl_FragColor=vec4(light*intensity,0.);
      }`
  });
  const node=new T.Mesh(new T.PlaneGeometry(),material);
  node.frustumCulled=false;
  return node;
}

export function clashField(scene,calm){
  const group=new T.Group(),bar=new T.Object3D(),col=new T.Color(),dir=new T.Vector3();
  const ribbons=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({fog:false,opacity:.5}),420);
  ribbons.frustumCulled=false;
  ribbons.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const beams=[stream(true),stream(false)];
  group.add(ribbons,...beams);
  group.visible=false;
  scene.add(group);
  const orb=new T.Mesh(new T.IcosahedronGeometry(1,2),new T.MeshBasicMaterial({color:0xffffec,fog:false,opacity:.5}));
  const flares=[corona(),corona(),corona()];
  group.add(orb,...flares);
  function shine(i,position,radius,color,intensity,t){
    const node=flares[i],u=node.material.uniforms;
    node.visible=intensity>.005;
    node.position.copy(position);node.scale.setScalar(radius*2);
    u.tint.value.setHex(color);u.intensity.value=intensity;u.t.value=t;
  }
  const p=new T.Vector3(),q=new T.Vector3(),side=new T.Vector3(),axis=new T.Vector3();
  const end=new T.Vector3(),center=new T.Vector3(),light=new T.Vector3();
  function stroke(a,b,width,color){
    dir.subVectors(b,a);
    const len=dir.length();
    if(width<.002||len<.001)return;
    bar.position.lerpVectors(a,b,.5);
    bar.scale.set(width,len+width*.32,width);
    bar.quaternion.setFromUnitVectors(up,dir.divideScalar(len));
    bar.updateMatrix();
    ribbons.setMatrixAt(ribbons.count,bar.matrix);
    ribbons.setColorAt(ribbons.count++,col.setHex(color));
  }
  function ring(at,x,y,r,w,t,color,count=18,span=tau){
    for(let j=0;j<=count;j++){
      const a=t+j/count*span;
      q.copy(at).addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a));
      if(j)stroke(p,q,w,color);
      p.copy(q);
    }
  }
  const east=new T.Vector3(1,0,0),north=new T.Vector3(0,0,1);
  function wave(pos,t,r,color){
    if(t<=0||t>=1)return;
    center.set(pos.x,.07,pos.z);
    ring(center,east,north,r*(1-(1-t)**2),.059*(1-t),t,color,28);
  }
  function jet(i,start,to,t,r,advance){
    const beam=beams[i];
    end.lerpVectors(start,to,advance);
    const len=dir.subVectors(end,start).length();
    beam.visible=len>.01&&r>.01;
    if(!beam.visible)return;
    dir.divideScalar(len);
    beam.material.uniforms.clock.value=t;
    beam.position.lerpVectors(start,end,.5);
    beam.scale.set(r,len,r);
    beam.quaternion.setFromUnitVectors(up,dir);
    side.crossVectors(dir,up).normalize();axis.crossVectors(side,dir);
    const n=i?22:13;
    for(let j=0;j<3;j++){
      for(let k=0;k<=n;k++){
        const f=k/n,a=j*tau/3+f*6-t*11;
        const noise=i?0:sin(k*47+j*9+Math.floor(t*16)*2);
        const reach=r*(1.18+.75*noise+.29*sin(f*17-t*23))*(.5+.78*sin(f*PI));
        q.lerpVectors(start,end,f).addScaledVector(axis,cos(a)*reach).addScaledVector(side,sin(a+noise)*reach);
        if(k)stroke(p,q,r*(i?.093:.13),j===1?white:i?ice:sun);
        p.copy(q);
      }
    }
    if(i){
      for(let j=0;j<3;j++){
        const f=frac(t*1.75+j/3);
        center.lerpVectors(start,end,f);
        ring(center,side,axis,r*(1.35+.29*sin(f*PI)),r*.115,t*7+j*2.5,ice,13,4.52);
      }
    }
  }
  function spray(at,t,r,n,color,rate){
    for(let i=0;i<n;i++){
      const f=frac(t*rate+i*.3877),a=i*2.399+t*.61;
      const y=sin(i*4.41),width=Math.sqrt(1-y*y);
      const s=r*(.4+.6*frac(i*.91));
      p.set(width*cos(a),y,width*sin(a));
      q.copy(at).addScaledVector(p,s*(.3+f));
      p.multiplyScalar(s*(.17+f)).add(at);
      q.y-=f*f*r*.24;p.y-=f*f*r*.24;
      stroke(p,q,s*.048*(1-f*f),i%3?color:white);
    }
  }
  // Reuse the beam mesh pool for the hot outline, the breaking sheet of
  // water and the two ground impacts. No per-fragment draw calls.
  function discharge(shot,stage,finish,big){
    const age=finish-strikeAt,hit=finish-dropAt;
    const center=shot.b,az=shot.az;
    side.set(cos(az),0,-sin(az));
    axis.set(sin(az),0,cos(az));
    light.copy(center).addScaledVector(axis,.23);
    orb.visible=beams[0].visible=beams[1].visible=false;
    flares[0].visible=flares[1].visible=false;
    const peak=1-smoothstep(age,.09,.39);
    shine(2,light,big*(1.75+peak),sun,(calm?.48:1)*peak,age*15);
    const live=1-smoothstep(age,.38,1.02);
    if(live>0){
      stage.emit?.(light,'lightning',live*1.7,4*big);
      const frame=Math.floor(24*age);
      for(let j=0;j<7;j++){
        const a=j*tau/7+age*3.05;
        for(let i=0;i<7;i++){
          const noise=sin(frame*7+i*17+j*11);
          const r=big*(.56+.181*i+.18*noise+peak*.78);
          const v=a+.17*noise;
          q.copy(light).addScaledVector(side,r*cos(v)).addScaledVector(up,r*sin(v));
          if(i)stroke(p,q,live*big*(.034+.012*peak),i%2?sun:white);
          p.copy(q);
        }
      }
      spray(light,age,live*3.1*big,38,ice,1.61);
    }
    if(hit>0){
      const k=hit/.58;
      light.y=.11;
      stage.emit?.(light,'parry',1.62*(1-smoothstep(hit,0,.34)),4.3*big);
      wave(center,k,3.66*big,0xffca72);
      wave(center,(finish-skipAt)/.31,2.3*big,0xffefca);
      if(k<1)for(let j=0;j<40;j++){
        const a=j*2.4,r=big*(.61+(.84+2.61*frac(j*.617))*k);
        p.set(center.x+r*cos(a),.10+big*k*(1-k)*(1.1+3*frac(j*.811)),center.z+r*sin(a));
        q.copy(p);q.y+=.12*big*(1-k);q.x+=.26*cos(a)*big;q.z+=.26*sin(a)*big;
        stroke(p,q,big*(1-k)*.13,j%3?0xb89677:white);
      }
    }
  }
  function update(c,shot,stage){
    group.visible=!!shot;
    if(!shot)return;
    const {a,b,focus}=shot;
    const t=c.age,clock=t*(calm?.52:1);
    const dt=t-cutSeconds,finish=dt-pushSeconds,burst=smoothstep(finish,0,.31);
    const rise=smoothstep(t,0,cutSeconds),on=smoothstep(t,cutSeconds,cutSeconds+.15);
    const fade=1-smoothstep(finish,c.won?.29:.4,c.won?.42:lossSeconds);
    const tap=calm?0:max(0,1-(t-c.lastTap)*6);
    const big=c.giant?1.65:1;
    const size=(.147+.059*on+.044*tap+.042*c.time/pushSeconds)*(c.giant?1.22:1)*fade;
    const impact=calm?0:max(0,1-Math.abs(dt-.16)*8)+max(0,1-Math.abs(finish-.29)*5);
    ribbons.count=0;
    if(c.won&&finish>=strikeAt+.065){
      discharge(shot,stage,finish,big);
      ribbons.instanceMatrix.needsUpdate=true;
      if(ribbons.instanceColor)ribbons.instanceColor.needsUpdate=true;
      return;
    }
    const spark=.17+.77*rise+.14*sin(clock*16);
    stage.emit?.(a,'lightning',.28+spark*.29+.19*tap,1.67);
    stage.emit?.(b,'water',.7+spark*.41,4.35*big);
    const charge=(1-smoothstep(dt,-.05,.17))*smoothstep(t,.06,1.07);
    shine(0,a,.33*charge,sun,charge,clock*6);
    shine(1,b,.68*big*charge,ice,.81*charge,clock*4);
    shine(2,focus,size*(5.6+impact*1.75),c.won?sun:ice,on*fade*(.81+impact*.35),clock*4);
    if(dt<0){
      // Counter-rotating arcs draw in from the cheeks and the open jaw.
      for(let j=0;j<2;j++){
        const at=j?b:a,base=j?(c.giant?.92:.47):.11;
        const pulse=smoothstep(t,j?.43:.03,j?.69:.25);
        const r=base*(.44+.26*sin(clock*17)+.3*rise)*pulse;
        const view=shot.close?(j?shot.split.right:shot.split.left):null;
        if(view)side.setFromMatrixColumn(view.matrixWorld,0);
        else side.set(cos(shot.az),0,-sin(shot.az));
        if(j){
          ring(at,side,up,r,base*.115,clock*9,ice,19,5.6);
          ring(at,side,up,r*1.45,base*.068,-clock*13,white,12,3.73);
        }else{
          // Crawl across the lit cheek, then release out toward the target.
          for(let strand=0;strand<2;strand++){
            p.copy(at);
            for(let k=1;k<=8;k++){
              const phase=Math.floor(clock*15)*13.63+strand*19+k*3.7;
              q.copy(at).addScaledVector(side,-k*.059+.019*cos(phase))
                .addScaledVector(up,.026*sin(phase)+(strand-1)*k*.007-.018*k);
              stroke(p,q,base*(strand===1?.084:.057)*pulse,strand===1?white:sun);
              p.copy(q);
            }
          }
        }
        for(let i=0;i<5;i++){
          const a=i*tau/5+clock*3.1,d=frac(clock*2.8+i*.41);
          const reach=base*(.57+d*1.41)*pulse;
          q.copy(at).addScaledVector(side,cos(a)*reach).addScaledVector(up,sin(a)*reach);
          p.lerpVectors(at,q,.59);
          stroke(p,q,base*.11,j?ice:sun);
        }
      }
    }
    spray(a,clock,.51*spark,15,sun,2.1);
    spray(b,clock,1.4*spark*big,21,ice,1.9);
    jet(0,a,focus,clock,size*(.49+.43*c.share)*(c.won?1:1-burst),on);
    jet(1,b,focus,clock,size*(1.16-.4*c.share)*(c.won?1-burst:1),on);
    orb.visible=on>.99;
    if(orb.visible){
      orb.position.copy(focus);
      orb.scale.setScalar(size*(1.12+.11*sin(clock*32)+1.15*impact));
      dir.subVectors(b,a).normalize();
      side.crossVectors(dir,up).normalize();
      axis.crossVectors(side,dir);
      for(let j=0;j<2;j++){
        const x=frac(clock*2.65+j*.5);
        const r=size*(1.35+3.08*x+impact);
        ring(focus,side,axis,r,size*.21*(1-x),x+j*PI,j?ice:sun,20,4.7);
      }
      spray(focus,clock,size*(5.6+3*impact),40,sun,1.96);
      spray(focus,clock+.75,size*(5.6+3*impact),31,ice,2.16);
      stage.emit?.(focus,'parry',1.17+impact*2.75,3.5*big);
      for(let i=0;i<2;i++){
        light.lerpVectors(focus,i?b:a,.55);
        light.y*=.42;
        stage.emit?.(light,i?'water':'lightning',.46+impact*.59,2.38*big);
      }
    }
    wave(a,dt/.53,1.52,sun);
    wave(b,dt/.62,3.22*big,ice);
    wave(focus,(finish-.27)/.55,3.5*big,c.won?sun:ice);
    ribbons.instanceMatrix.needsUpdate=true;
    if(ribbons.instanceColor)ribbons.instanceColor.needsUpdate=true;
  }
  return {update};
}
