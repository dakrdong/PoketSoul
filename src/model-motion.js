import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu.glb';
import {frameSize} from './auto-motion.js';

// Match the original 45 px crown. Reserve extra space under the feet for the tail in high views.
const [width,height]=frameSize, ground=70, scale=53;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};

// Use the rig to keep the paws readable against the yellow belly even when their depths coincide.
function surface(mesh){
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
  const front=mesh.skeleton.bones.map(bone=>/^(Arm|Paw)/.test(bone.name));
  const weights=new Float32Array(position.count);
  for(let i=0;i<weights.length;i++){
    for(let j=0;j<4;j++){
      if(front[skinIndex.getComponent(i,j)])weights[i]+=skinWeight.getComponent(i,j);
    }
  }
  mesh.geometry.setAttribute('foreleg',new T.BufferAttribute(weights,1));
  return new T.ShaderMaterial({
    uniforms:{base:{value:mesh.material.map}},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      varying vec2 tex;
      varying vec3 n;
      varying float depth;
      attribute float foreleg;
      varying vec2 part;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        tex=uv;
        part=vec2(foreleg,position.y);
        n=normalMatrix*objectNormal;
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        depth=(p.z+5.)*.4;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying vec3 n;
      varying float depth;
      varying vec2 part;
      uniform sampler2D base;
      void main(){
        vec3 c=texture2D(base,tex).rgb;
        float type=c.b>.58?4.:(c.r<.115||part.y>.924)?3.:c.r<.46?2.:c.g<.18?1.:0.;
        float light=dot(normalize(n),normalize(vec3(-.39,.63,.81)))*.41+.54;
        light-=.34*(1.-smoothstep(.085,.19,part.y));
        // Alpha encodes background, body and forelegs separately.
        gl_FragColor=vec4(type*.2,light,depth,.5+.5*part.x);
      }`
  });
}

// Resolve 2×2 samples to one opaque colour. Keep isolated eye glints and thin mouth strokes.
function inkPass(texture){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{image:{value:texture}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=vec2(uv.x,1.-uv.y);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D image;
      const vec3 ink=vec3(26.,17.,15.);
      vec3 colour(float kind,float l){
        if(kind>.7)return vec3(255.,253.,242.);
        if(kind>.5)return l>.84?vec3(56.,30.,20.):ink;
        if(kind>.3)return l>.73?vec3(138.,74.,28.):l>.43?vec3(106.,50.,18.):vec3(74.,33.,14.);
        if(kind>.1)return l>.86?vec3(250.,96.,72.):l>.48?vec3(224.,46.,32.):vec3(166.,26.,22.);
        return l>.948?vec3(255.,245.,162.):l>.927?vec3(255.,232.,92.):
          l>.51?vec3(255.,211.,44.):l>.42?vec3(246.,180.,32.):
          l>.34?vec3(228.,138.,24.):vec3(186.,94.,20.);
      }
      vec4 sampleCell(vec2 q,vec2 d){
        vec4 a=texture2D(image,q-d),b=texture2D(image,q+d);
        vec4 c=texture2D(image,q+vec2(d.x,-d.y)),e=texture2D(image,q+vec2(-d.x,d.y));
        vec4 sum=a+b+c+e;
        float coverage=dot(step(vec4(.25),vec4(a.a,b.a,c.a,e.a)),vec4(1.));
        float kind=max(max(a.r,b.r),max(c.r,e.r));
        if(kind>.7 && sum.r<2.55)kind=.6;
        float arm=step(.76,sum.a/max(1.,coverage));
        return vec4(kind,sum.g/max(1.,coverage),max(max(a.b,b.b),max(c.b,e.b)),step(2.,coverage)*(1.+arm));
      }
      void main(){
        vec2 px=2./vec2(textureSize(image,0));
        vec2 d=.25*px;
        vec4 p=sampleCell(coord,d);
        vec4 r=sampleCell(coord+vec2(px.x,0.),d),l=sampleCell(coord-vec2(px.x,0.),d);
        vec4 t=sampleCell(coord+vec2(0.,px.y),d),b=sampleCell(coord-vec2(0.,px.y),d);
        vec3 rgb=ink;
        if(p.a<.5){
          if(l.a+r.a+t.a+b.a<.5)discard;
        }else{
          rgb=colour(p.r,p.g);
          float rise=max(max(l.b,r.b),max(t.b,b.b))-p.b;
          if(rise>.031 && p.r<.5)rgb=rise>.071?ink:vec3(106.,50.,18.);
          if(p.a<1.5 && b.a<1.5 && max(max(l.a,r.a),t.a)>1.5 && p.r<.1)
            rgb=t.a>1.5?vec3(74.,33.,14.):vec3(138.,74.,28.);
        }
        gl_FragColor=vec4(rgb/255.,1.);
      }`
  }));
}

export async function modelMotion(renderer){
  const {scene,animations}=await new GLTFLoader().parseAsync(model.buffer,'');
  const mesh=scene.getObjectByName('Pikachu');
  mesh.material=surface(mesh);
  mesh.frustumCulled=false;
  const {position,foreleg}=mesh.geometry.attributes;
  const contacts=[],point=new T.Vector3();
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<.08 || foreleg.getX(i)>.9)contacts.push(i);
  }
  const mixer=new T.AnimationMixer(scene);
  function track(name){
    const clip=T.AnimationClip.findByName(animations,name);
    const action=mixer.clipAction(clip).play();
    action.paused=true;
    return (progress,weight)=>{
      action.time=progress*clip.duration;
      action.setEffectiveWeight(weight);
    };
  }
  const idle=track('Idle'),run=track('Run'),roll=track('Roll_InPlace');
  const idleDuration=T.AnimationClip.findByName(animations,'Idle').duration;
  const camera=new T.OrthographicCamera(-width/2/scale,width/2/scale,ground/scale,(ground-height)/scale,.1,9);
  const samples=new T.WebGLRenderTarget(width*2,height*2,nearest);
  const ink=inkPass(samples.texture);
  ink.frustumCulled=false;
  const frames=[];
  const clear=new T.Color();
  function draw(slot,yaw){
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=yaw;
    renderer.setRenderTarget(samples);
    renderer.render(scene,camera);
    renderer.setRenderTarget(target);
    renderer.render(ink,camera);
    return target;
  }
  let lastFrame;
  return (player,time,az,elevation,compare,show)=>{
    const rolling=player.roll>0;
    const stride=rolling?(player.rollStartSpeed??0)*(1-T.MathUtils.smoothstep(player.roll,0,.19)):player.speed;
    const yaw=compare?Math.PI/2:player.yaw-az;
    const breath=rolling||stride===1?0:Math.floor((player.afterFifth??time)*24)/24;
    const key=[breath,stride,player.step,player.roll,yaw,elevation,compare];
    if(lastFrame&&key.every((v,i)=>v===lastFrame[i])){
      show(frames[0],ground,compare&&frames[1],compare&&frames[2]);
      return;
    }
    idle((breath%idleDuration)/idleDuration,rolling?0:1-stride);
    run(player.step/(2*Math.PI),stride);
    roll(player.roll,rolling?1-stride:0);
    mixer.update(0);
    // Gameplay already supplies the world-space arc and forward travel.
    scene.position.y=rolling?-player.height:0;
    // Interpolating between standing and running rotates the feet through an arc.
    // Correct only the transition, preserving the authored airborne frames.
    if(stride>0&&stride<1){
      scene.updateMatrixWorld(true);
      let floor=0;
      for(const i of contacts)floor=Math.min(floor,mesh.getVertexPosition(i,point).y);
      scene.position.y-=floor;
    }
    camera.rotation.x=-elevation;
    camera.position.set(0,0,4).applyQuaternion(camera.quaternion);
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setClearColor(0,0);
    try{
      const center=draw(0,yaw);
      show(center,ground,compare?draw(1,0):null,compare?draw(2,Math.PI):null);
      lastFrame=key;
    }finally{
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  };
}
