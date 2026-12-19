import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu.glb';
import {frameSize} from './auto-motion.js';

// Match the original 45 px crown. Reserve extra space under the feet for the tail in high views.
const [width,height]=frameSize, ground=70, scale=53;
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
    vertexColors:true,
    uniforms:{blink:{value:false}},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 regions;
      varying vec3 part,rest,n;
      varying float depth,kind;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        // Linear vertex colours on the GLB. Each triangle has one material
        // colour, including the edges of the eye and its small white glint.
        kind=color.b>.8?5.:color.r>.95?0.:color.r>.6?1.:
          color.r>.09?2.:color.r>.017?4.:3.;
        if(kind==3. && position.y<.57)kind=2.5;
        part=regions;
        rest=position;
        n=normalMatrix*objectNormal;
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        depth=(p.z+5.)*.4;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 part,rest,n;
      varying float depth,kind;
      uniform bool blink;
      void main(){
        vec3 normal=normalize(n);
        float type=kind;
        if(blink && kind>3.5)type=abs(rest.y-.638)<.009?3.:0.;
        float light=.51+.46*dot(normal,normalize(vec3(-.38,.72,.78)));
        light=min(light,.31+.72*max(0.,normal.z)+.26*max(0.,normal.y));
        // Narrow shadows under the chin, arms and belly. Ground contact
        // has a separate shadow and never changes the colour of a foot.
        if(part.z<.1 && part.x<.1){
          float arch=rest.y+.018*smoothstep(.09,.185,abs(rest.x));
          light=min(light,.26+.45*smoothstep(.066,.165,arch));
          if(rest.z>.10 && rest.y>.396 && rest.y<.46)
            light=min(light,.45+4.*abs(rest.y-.422));
        }
        if(part.x>.4 && normal.y<-.15)light=min(light,.46);
        if(part.x>.25 && part.x<.72)light=min(light,.41);
        if(part.y>.48 || rest.y<.058)light=rest.y<.014?.49:.68;
        if(part.z>.6 && normal.y<-.13)light=min(light,.40);
        // Broad cel highlight on the crown, and bounced light on the ears.
        if(rest.y>.67 && part.z<.2 && normal.y>.2)
          light=max(light,.733+.235*dot(normal,normalize(vec3(-.48,.62,.72))));
        // Alpha distinguishes the background, body and forelegs.
        gl_FragColor=vec4(type*.2,light,depth,.5+.5*part.x);
      }`
  });
}

// Resolve the 4×4 surface samples before outlining. Keep thin contours
// with partial coverage instead of making them a full pixel thicker.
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
        if(kind>.79)return ink;
        if(kind>.69)return vec3(138.,74.,28.);
        if(kind>.5)return ink;
        if(kind>.3)return l>.71?vec3(138.,74.,28.):l>.43?vec3(106.,50.,18.):vec3(74.,33.,14.);
        if(kind>.1)return l>.83?vec3(250.,96.,72.):l>.46?vec3(224.,46.,32.):vec3(166.,26.,22.);
        return l>.957?vec3(255.,245.,162.):l>.924?vec3(255.,232.,92.):
          l>.58?vec3(255.,211.,44.):l>.45?vec3(246.,180.,32.):
          l>.31?vec3(228.,138.,24.):vec3(186.,94.,20.);
      }
      vec4 sampleCell(ivec2 origin){
        if(any(lessThan(origin,ivec2(0))) || any(greaterThanEqual(origin,textureSize(image,0))))return vec4(0.);
        float count=0.,light=0.,arm=0.,z=0.,red=0.,brown=0.,dark=0.,eye=0.,white=0.,lip=0.;
        for(int j=0;j<4;j++)for(int i=0;i<4;i++){
          vec4 v=texelFetch(image,origin+ivec2(i,j),0);
          count+=step(.25,v.a);
          light+=v.g;
          z=max(z,v.b);
          arm+=step(.76,v.a);
          if(v.r>.7){ eye+=1.;white+=step(.9,v.r); }
          else if(v.r>.55)dark+=1.;
          else if(v.r>.45)lip+=1.;
          else if(v.r>.3)brown+=1.;
          else if(v.r>.1)red+=1.;
        }
        if(count<7.)return vec4(0.);
        float kind=eye>=8. ? .8+white*.01 : eye>=4. ? .7 : dark>=6. ? .6 : dark>=4. ? .7 :
          lip>=2. ? .5+lip*.005 : brown>=6. ? .4 : red>=6. ? .2 : 0.;
        return vec4(kind,light/count,z,1.+step(count*.5,arm));
      }
      float stroke(vec4 p){return p.r>.5 && p.r<.59 ? p.r : 0.;}
      void main(){
        ivec2 q=ivec2(floor(coord*vec2(textureSize(image,0))*.25))*4;
        ivec2 dx=ivec2(4,0),dy=ivec2(0,4);
        vec4 p=sampleCell(q);
        vec4 r=sampleCell(q+dx),l=sampleCell(q-dx),t=sampleCell(q+dy),b=sampleCell(q-dy);
        vec3 rgb=ink;
        if(p.a<.5){
          if(l.a+r.a+t.a+b.a<.5)discard;
        }else{
          rgb=colour(p.r,p.g);
          // Pick the densest part of each physical highlight so its edges
          // never expand into a square of four white pixels.
          if(p.r>.81 && p.r>max(l.r,t.r) && p.r>=max(r.r,b.r))rgb=vec3(255.,253.,242.);
          // Keep the stronger row when the narrow mouth straddles two rows.
          if(stroke(p)>0.){
            if(stroke(t)>=p.r || stroke(b)>p.r)rgb=colour(0.,p.g);
            else if(p.r<.525)rgb=vec3(106.,50.,18.);
          }
          float rise=max(max(l.b,r.b),max(t.b,b.b))-p.b;
          if(rise>.033 && p.r<.5)rgb=rise>.071?ink:vec3(106.,50.,18.);
          if(p.a<1.5 && p.r<.1){
            if(t.a>1.5)rgb=vec3(74.,33.,14.);
            else if(max(l.a,r.a)>1.5 && b.a<1.5)
              rgb=p.g>.68?vec3(228.,138.,24.):vec3(138.,74.,28.);
          }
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
  const samples=new T.WebGLRenderTarget(width*4,height*4,nearest);
  const ink=inkPass(samples.texture);
  ink.frustumCulled=false;
  const blade=scene.getObjectByName('TailTip'),bladePose=new T.Quaternion();
  const frames=[];
  const clear=new T.Color();
  function draw(slot,dir){
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=dir*Math.PI/4;
    renderer.setRenderTarget(samples);
    renderer.render(scene,camera);
    renderer.setRenderTarget(target);
    renderer.render(ink,camera);
  }
  function present(show,compare){
    show(frames[0],contactRow,compare?frames[1]:null,compare?frames[2]:null);
  }
  let lastFrame;
  return (player,time,direction,pitchDegrees,compare,show)=>{
    const rolling=player.roll>0;
    const stride=rolling?(player.rollStartSpeed??0)*(1-T.MathUtils.smoothstep(player.roll,0,.19)):player.speed;
    const dir=compare?2:direction;
    const breath=rolling||stride===1?0:Math.floor((player.afterFifth??time)*24)/24;
    mesh.material.uniforms.blink.value=breath%4.6>4.45;
    const key=[breath,stride,player.step,player.roll,dir,pitchDegrees,compare];
    if(lastFrame&&key.every((v,i)=>v===lastFrame[i])){
      present(show,compare);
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
      draw(0,dir);
      if(compare)draw(1,0);
      if(compare)draw(2,4);
      present(show,compare);
      lastFrame=key;
    }finally{
      blade.quaternion.copy(bladePose);
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  };
}
