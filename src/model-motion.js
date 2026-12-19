import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu.glb';
import {frameSize,motionCell} from './auto-motion.js';

// Match the original 45 px crown. Reserve extra space under the feet for the tail in high views.
const [width,height,sheetGround]=frameSize, ground=70, scale=53;
// The ink pass adds one opaque pixel below the mesh. Put its bottom edge on the field.
const contactRow=ground+1;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};

// Use bind-space masks so markings follow the rig even when upside down.
function surface(mesh){
  const {skinIndex,skinWeight,position}=mesh.geometry.attributes;
  const parts=mesh.skeleton.bones.map(({name})=>
    /^(Arm|Paw)/.test(name)?0:/^Foot/.test(name)?1:/^Tail/.test(name)?2:-1);
  const weights=new Float32Array(position.count*3);
  for(let i=0;i<position.count;i++){
    for(let j=0;j<4;j++){
      const part=parts[skinIndex.getComponent(i,j)];
      if(part>=0)weights[i*3+part]+=skinWeight.getComponent(i,j);
    }
  }
  mesh.geometry.setAttribute('regions',new T.BufferAttribute(weights,3));
  return new T.ShaderMaterial({
    uniforms:{base:{value:mesh.material.map},blink:{value:false},decal:{value:false}},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      varying vec2 tex;
      varying vec3 n;
      varying float depth;
      attribute vec3 regions;
      varying vec3 part,rest;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        tex=uv;
        part=regions;
        rest=position;
        n=normalMatrix*objectNormal;
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        depth=(p.z+5.)*.4;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying vec3 n;
      varying float depth;
      varying vec3 part,rest;
      uniform sampler2D base;
      uniform bool blink,decal;
      // Fit the original 45-dot face to the curved muzzle. The eyes use a
      // tangent axis so the far one foreshortens naturally in profile.
      float face(vec3 p){
        p.x=abs(p.x);
        vec3 v=p-vec3(.128,.643,.222);
        vec2 eye=vec2(dot(v,vec3(.80,0.,-.60)),v.y);
        if(blink && abs(eye.x)<.041 && abs(eye.y+.005)<.005)return 3.;
        if(!blink && length(eye*vec2(.86,1.))<.042)return 4.;
        if(distance(p,vec3(.191,.549,.154))<.057)return 1.;
        if(p.x<.011 && abs(p.y-.596)<.005)return 3.;
        if(p.x<.054 && abs(p.y-.546)<.0049)return 3.;
        return 0.;
      }
      void main(){
        vec3 c=texture2D(base,tex).rgb;
        float type=(c.r<.115||rest.y>.924)?3.:c.r<.46?2.:0.;
        if(rest.z>.06 && rest.y>.46 && rest.y<.747)
          type=decal ? 5. : face(rest);
        vec3 normal=normalize(n);
        float light=dot(normal,normalize(vec3(-.39,.63,.81)))*.41+.54;
        // Warm cel edges and a small reflected band on the belly. Shadows
        // on the ground belong to the meadow, never to the soles.
        light=min(light,.34+.68*max(0.,normal.z)+.23*max(0.,normal.y));
        if(part.z<.1 && part.x<.1 && rest.y<.245){
          float arch=rest.y+.018*smoothstep(.09,.185,abs(rest.x));
          light=min(light,.29+.42*smoothstep(.066,.165,arch));
        }
        if(part.x>.4 && normal.y<-.2)light=min(light,.48);
        if(part.x>.25 && part.x<.72)light=min(light,.41);
        if(part.y>.48 || (rest.y<.058 && part.z<.1)){
          type=0.;
          light=rest.y<.012?.49:.68;
        }
        if(part.z>.52 && rest.y<.225)type=2.;
        if(part.z>.6 && normal.y<-.13)light=min(light,.46);
        // Alpha encodes background, body and forelegs separately.
        gl_FragColor=vec4(type*.2,light,depth,.5+.5*part.x);
      }`
  });
}

// Resolve 2×2 samples to one opaque colour. Keep isolated eye glints and thin mouth strokes.
function inkPass(texture){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{
      image:{value:texture},glints:{value:new T.Vector4()},
      art:{value:null},cell:{value:new T.Vector4()},
      faceOffset:{value:new T.Vector2()},decal:{value:false}
    },
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=vec2(uv.x,1.-uv.y);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D image;
      uniform sampler2D art;
      uniform vec4 cell;
      uniform bool decal;
      uniform vec2 faceOffset;
      uniform vec4 glints;
      const vec3 ink=vec3(26.,17.,15.);
      vec4 drawing(vec2 shift){
        vec2 local=gl_FragCoord.xy+shift;
        vec2 size=vec2(textureSize(art,0))/cell.zw;
        if(any(lessThan(local,vec2(0.))) || any(greaterThanEqual(local,size)))return vec4(0.);
        return texture2D(art,(cell.xy+local/size)/cell.zw);
      }
      vec3 colour(float kind,float l){
        if(kind>.5)return ink;
        if(kind>.3)return l>.73?vec3(138.,74.,28.):l>.43?vec3(106.,50.,18.):vec3(74.,33.,14.);
        if(kind>.1)return l>.86?vec3(250.,96.,72.):l>.48?vec3(224.,46.,32.):vec3(166.,26.,22.);
        return l>.946?vec3(255.,245.,162.):l>.92?vec3(255.,232.,92.):
          l>.55?vec3(255.,211.,44.):l>.42?vec3(246.,180.,32.):
          l>.29?vec3(228.,138.,24.):vec3(186.,94.,20.);
      }
      vec4 sampleCell(vec2 q,vec2 d){
        vec4 a=texture2D(image,q-d),b=texture2D(image,q+d);
        vec4 c=texture2D(image,q+vec2(d.x,-d.y)),e=texture2D(image,q+vec2(-d.x,d.y));
        vec4 sum=a+b+c+e;
        float coverage=dot(step(vec4(.25),vec4(a.a,b.a,c.a,e.a)),vec4(1.));
        float kind=max(max(a.r,b.r),max(c.r,e.r));
        if(kind>.7 && kind<.9 && sum.r<1.55)kind=0.;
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
          vec2 dotPos=floor(gl_FragCoord.xy);
          if(p.r>.7 && (dotPos==glints.xy || dotPos==glints.zw))rgb=vec3(255.,253.,242.);
          float rise=max(max(l.b,r.b),max(t.b,b.b))-p.b;
          if(rise>.031 && p.r<.5)rgb=rise>.071?ink:vec3(106.,50.,18.);
          if(p.a<1.5 && b.a<1.5 && max(max(l.a,r.a),t.a)>1.5 && p.r<.1)
            rgb=t.a>1.5?vec3(74.,33.,14.):vec3(138.,74.,28.);
          // Anchor the drawn facial features to the animated head. The
          // skinned surface controls visibility, the outline and occlusion.
          if(decal && p.r>.9){
            vec4 texel=drawing(faceOffset);
            rgb=texel.a>.5 ? texel.rgb*255. : colour(0.,p.g);
          }
        }
        gl_FragColor=vec4(rgb/255.,1.);
      }`
  }));
}

export async function modelMotion(renderer,idleSheets){
  const {scene,animations}=await new GLTFLoader().parseAsync(model.buffer,'');
  const mesh=scene.getObjectByName('Pikachu');
  mesh.material=surface(mesh);
  mesh.frustumCulled=false;
  const {position,regions}=mesh.geometry.attributes;
  const contacts=[],point=new T.Vector3();
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<.08 || regions.getX(i)>.9)contacts.push(i);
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
  const head=mesh.skeleton.bones.findIndex(b=>b.name==='Head');
  const blade=scene.getObjectByName('TailTip'),bladePose=new T.Quaternion();
  const glints=ink.material.uniforms.glints.value;
  function placeGlints(){
    glints.setScalar(-1);
    if(mesh.material.uniforms.blink.value)return;
    // One white pixel per visible eye. Resolve after skinning, before the
    // ink pass, to avoid subpixel glints disappearing as the head moves.
    for(let i=0;i<2;i++){
      point.set(i ? .128 : -.128,.643,.222)
        .applyMatrix4(mesh.skeleton.boneInverses[head])
        .applyMatrix4(mesh.skeleton.bones[head].matrixWorld)
        .project(camera);
      glints.setComponent(i*2,Math.floor((1+point.x)*width/2-.24));
      glints.setComponent(i*2+1,Math.floor((1-point.y)*height/2-.56));
    }
  }
  const frames=[];
  const clear=new T.Color();
  const paint=ink.material.uniforms;
  // Coordinates of the nearer eye in the approved idle cels. Units are
  // original pixels relative to the horizontal centre and ground line.
  const landmarks=[
    [[0,34],[5,32],[8,34],null,null,null,[-8,34],[-5,32]],
    [[1,24],[4,28],[11,25],null,null,null,[-11,25],[-4,28]]
  ];
  function anchorFace(dir,[x,y]){
    // The near eye lies on the opposite side of the local X axis after yaw.
    point.set(dir===0 ? 0 : -Math.sign(x)*.128,.643,.222)
      .applyMatrix4(mesh.skeleton.boneInverses[head])
      .applyMatrix4(mesh.skeleton.bones[head].matrixWorld)
      .project(camera);
    paint.faceOffset.value.set(
      x-Math.round(point.x*width/2),
      sheetGround-y-Math.round((1-point.y)*height/2)
    );
  }
  function draw(slot,dir,pitch,rolling){
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=dir*Math.PI/4;
    const tier=1+Math.floor(pitch/30);
    paint.art.value=idleSheets[tier];
    const mark=landmarks[tier-1]?.[dir];
    paint.decal.value=mesh.material.uniforms.decal.value=!!mark && !rolling && !!paint.art.value.image;
    renderer.setRenderTarget(samples);
    renderer.render(scene,camera);
    if(paint.decal.value){
      paint.cell.value.set(...motionCell({clip:'idle',index:0},dir));
      anchorFace(dir,mark);
    }else placeGlints();
    renderer.setRenderTarget(target);
    renderer.render(ink,camera);
  }
  // In the three-view comparison the front and side may already be
  // supplied by the native sprite pass. Only replace the requested views.
  function present(show,compare,backOnly){
    show(backOnly?null:frames[0],contactRow,compare&&!backOnly?frames[1]:null,compare?frames[2]:null);
  }
  let lastFrame;
  return (player,time,direction,pitchDegrees,compare,show,backOnly)=>{
    const rolling=player.roll>0;
    const stride=rolling?(player.rollStartSpeed??0)*(1-T.MathUtils.smoothstep(player.roll,0,.19)):player.speed;
    const dir=compare?2:direction;
    const breath=rolling||stride===1?0:Math.floor((player.afterFifth??time)*24)/24;
    mesh.material.uniforms.blink.value=breath%4.6>4.45;
    const key=[breath,stride,player.step,player.roll,dir,pitchDegrees,compare,backOnly];
    if(lastFrame&&key.every((v,i)=>v===lastFrame[i])){
      present(show,compare,backOnly);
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
    camera.rotation.x=-T.MathUtils.degToRad(pitchDegrees);
    camera.position.set(0,0,4).applyQuaternion(camera.quaternion);
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setClearColor(0,0);
    // Two diagonals would show the blade edge-on. Open only the outer
    // joint while standing, leaving the hip attachment and stride intact.
    bladePose.copy(blade.quaternion);
    if(!compare && (direction===3 || direction===7)){
      const tucked=rolling?T.MathUtils.smoothstep(Math.min(player.roll,1-player.roll),0,.22):0;
      blade.rotateY(-1.12*(1-stride)*(1-tucked));
    }
    try{
      if(!backOnly)draw(0,dir,pitchDegrees,rolling);
      if(compare&&!backOnly)draw(1,0,pitchDegrees,rolling);
      if(compare)draw(2,4,pitchDegrees,rolling);
      present(show,compare,backOnly);
      lastFrame=key;
    }finally{
      blade.quaternion.copy(bladePose);
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  };
}
