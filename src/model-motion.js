import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu.glb';
import {density} from './model-views.js';
import {fieldMaterial,inkPass} from './model-material.js';
import {fieldPose} from './model-pose.js';
import {frameSize} from './auto-motion.js';

// Match the original 45 px crown. Reserve extra space under the feet for the tail in high views.
const [width,height]=frameSize, ground=70, scale=density;
// The ink pass adds one opaque pixel below the mesh. Put its bottom edge on the field.
const contactRow=ground+1;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};

export async function modelMotion(renderer,sheets){
  const {scene,animations}=await new GLTFLoader().parseAsync(model.buffer,'');
  const mesh=scene.getObjectByName('Pikachu');
  const paint=fieldMaterial(scene,animations,sheets);
  mesh.frustumCulled=false;
  const {position,skinIndex}=mesh.geometry.attributes;
  const contacts=[],point=new T.Vector3();
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<.08 || /^Paw/.test(mesh.skeleton.bones[skinIndex.getX(i)].name))contacts.push(i);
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
  const pose=fieldPose(scene);
  const frames=[];
  const clear=new T.Color();
  function draw(slot,dir,pitch,amount,blink){
    paint(dir,pitch,amount,blink);
    ink.material.uniforms.moving.value=amount<.65;
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=dir*Math.PI/4;
    renderer.setRenderTarget(samples);
    pose(dir,pitch,amount,()=>renderer.render(scene,camera));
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
    const blink=breath%4.6>4.45;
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
    const tucked=rolling?T.MathUtils.smoothstep(Math.min(player.roll,1-player.roll),0,.22):0;
    const standing=(1-stride)*(1-tucked);
    try{
      draw(0,dir,pitchDegrees,standing,blink);
      if(compare)draw(1,0,pitchDegrees,standing,blink);
      if(compare)draw(2,4,pitchDegrees,standing,blink);
      present(show,compare);
      lastFrame=key;
    }finally{
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  };
}
