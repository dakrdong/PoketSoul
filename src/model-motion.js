import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu-soft-tail.glb';
import {fieldMaterial,inkPass} from './model-material.js';
import {frameSize} from './auto-motion.js';
import {gaitHeadYaw} from './animation.js';

// Match the original 45 px crown. Reserve extra space under the feet for the tail in high views.
const [width,height]=frameSize, ground=70, scale=56;
// The ink pass adds one opaque pixel below the mesh. Put its bottom edge on the field.
const contactRow=ground+1;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
const fullTurn=gaitHeadYaw(6,0,1);

export async function modelMotion(renderer){
  const {scene,animations}=await new GLTFLoader().parseAsync(model.buffer,'');
  const mesh=scene.getObjectByName('Pikachu');
  const head=scene.getObjectByName('Head'),forward=new T.Quaternion();
  const {morphTargetDictionary:shapes,morphTargetInfluences:weights}=mesh;
  mesh.material=fieldMaterial();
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
  const idle=track('Idle'),walk=track('Walk'),run=track('Run'),roll=track('Roll_InPlace');
  const idleDuration=T.AnimationClip.findByName(animations,'Idle').duration;
  const camera=new T.OrthographicCamera(-width/2/scale,width/2/scale,ground/scale,(ground-height)/scale,.1,9);
  const samples=new T.WebGLRenderTarget(width*4,height*4,nearest);
  const ink=inkPass(samples.texture);
  ink.frustumCulled=false;
  const frames=[];
  const clear=new T.Color();
  function draw(slot,dir,look=0){
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=dir*Math.PI/4;
    renderer.setRenderTarget(samples);
    // Only the side view turns the head. Keep its collar adjustment local
    // to this draw, as the comparison views share the same mixer.
    const collar=look<0?shapes.CollarRight:shapes.CollarLeft;
    if(look){
      forward.copy(head.quaternion);
      head.rotateY(look);
      weights[collar]=Math.abs(look)/fullTurn;
    }
    try{renderer.render(scene,camera);}
    finally{
      if(look){
        head.quaternion.copy(forward);
        weights[collar]=0;
      }
    }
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
    const sprint=T.MathUtils.smoothstep(player.runBlend,0,1);
    const dir=compare?2:direction;
    const breath=rolling||stride===1?0:Math.floor((player.afterFifth??time)*24)/24;
    const blink=breath%4.6>4.45;
    const key=[breath,stride,sprint,player.step,player.roll,dir,pitchDegrees,compare];
    if(lastFrame&&key.every((v,i)=>v===lastFrame[i])){
      present(show,compare);
      return;
    }
    idle((breath%idleDuration)/idleDuration,rolling?0:1-stride);
    const phase=player.step/(2*Math.PI);
    walk(phase,stride*(1-sprint));
    run(phase,stride*sprint);
    roll(player.roll,rolling?1-stride:0);
    mixer.update(0);
    // Gameplay already supplies the world-space arc and forward travel.
    scene.position.y=rolling?-player.height:0;
    // Interpolating between standing and running rotates the feet through an arc.
    // Correct only the transition, preserving the authored airborne frames.
    if(stride>0 && (stride<1 || (sprint>0 && sprint<1))){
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
    mesh.material.uniforms.blink.value=blink;
    mesh.material.uniforms.moving.value=stride;
    try{
      draw(0,dir,gaitHeadYaw(dir,pitchDegrees,stride));
      if(compare)draw(1,0);
      if(compare)draw(2,4);
      present(show,compare);
      lastFrame=key;
    }finally{
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  };
}
