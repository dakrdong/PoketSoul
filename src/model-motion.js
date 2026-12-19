import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu-soft-tail.glb';
import {fieldMaterial,inkPass} from './model-material.js';
import {ATK_SPEC} from './movement.js';
import {pilot} from './attacks.js';
import {frameSize} from './auto-motion.js';
import {gaitHeadYaw,fourthLanding} from './animation.js';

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
    const action=mixer.clipAction(clip).setEffectiveWeight(0).play();
    action.paused=true;
    return (progress,weight)=>{
      action.time=progress*clip.duration;
      action.setEffectiveWeight(weight);
    };
  }
  const idle=track('Idle'),walk=track('Walk'),run=track('Run'),roll=track('Roll_InPlace');
  const strikes=new Map(animations.filter(c=>/^(atk|heavy)\d$/.test(c.name)).map(c=>[c.name,track(c.name)]));
  let lastStrike;
  const idleDuration=T.AnimationClip.findByName(animations,'Idle').duration;
  const camera=new T.OrthographicCamera(-width/2/scale,width/2/scale,ground/scale,(ground-height)/scale,.1,9);
  const samples=new T.WebGLRenderTarget(width*4,height*4,nearest);
  const ink=inkPass(samples.texture);
  ink.frustumCulled=false;
  const frames=[];
  const clear=new T.Color();
  const facing=new T.Vector3();
  function draw(slot,dir,look=0,profile=0){
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=dir*Math.PI/4;
    renderer.setRenderTarget(samples);
    const collarWeight=Math.abs(look)/fullTurn;
    // Keep the near eye visible in profile. Follow the actual turn, so
    // the face turns away with the body during a spin or somersault.
    if(profile){
      head.getWorldDirection(facing);
      const edge=1-T.MathUtils.smoothstep(Math.abs(facing.z),.04,.62);
      look+=profile*edge*Math.sign(head.matrixWorld.elements[2]);
    }
    const collar=look<0?shapes.CollarRight:shapes.CollarLeft;
    if(look){
      forward.copy(head.quaternion);
      head.rotateY(look);
      weights[collar]=collarWeight;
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
  // Keep three earlier ink-pass textures for the dive. Never sample a
  // sprite sheet or overwrite a texture still used by a visible echo.
  const trail=[],pool=[];
  let previousDive;
  function prepareDive(player,active){
    const ms=player.atkT*pilot.atk5.duration;
    if(!active || ms<previousDive?.ms){
      while(trail.length)pool.push(trail.pop().frame);
      previousDive=null;
      if(!active)return;
    }
    if(previousDive && ms-previousDive.ms>=23){
      if(trail.length===3)pool.push(trail.pop().frame);
      trail.unshift({...previousDive,frame:frames[0]});
      frames[0]=pool.pop();
      previousDive=null;
    }
    previousDive??={ms,pos:new T.Vector3()};
    previousDive.pos.copy(player.position).setY(player.height);
  }
  function present(show,compare){
    show(frames[0],contactRow,compare?frames[1]:null,compare?frames[2]:null,trail);
  }
  let lastFrame;
  return (player,time,direction,pitchDegrees,compare,show,action)=>{
    const strike=strikes.get(action);
    let progress=strike?player.atkT:0;
    if(action==='atk4'){
      // Hold the last airborne pose through the input window. Only finish
      // the landing when the player actually drops without a follow-up.
      const apex=ATK_SPEC.atk4.cancelAt;
      progress=player.atk?Math.min(progress,apex)
        :apex+(1-apex)*(1-Math.min(1,player.comboWindow/fourthLanding.fallStart));
    }
    const rolling=player.roll>0;
    const stride=strike?0:rolling?(player.rollStartSpeed??0)*(1-T.MathUtils.smoothstep(player.roll,0,.19)):player.speed;
    const sprint=T.MathUtils.smoothstep(player.runBlend,0,1);
    const dir=compare?2:direction;
    const breath=strike||rolling||stride===1?0:Math.floor((player.afterFifth??time)*24)/24;
    const blink=breath%4.6>4.45;
    const key=[strike,progress,breath,stride,sprint,player.step,player.roll,dir,pitchDegrees,compare];
    if(lastFrame&&key.every((v,i)=>v===lastFrame[i])){
      present(show,compare);
      return;
    }
    idle((breath%idleDuration)/idleDuration,rolling||strike?0:1-stride);
    const phase=player.step/(2*Math.PI);
    walk(phase,stride*(1-sprint));
    run(phase,stride*sprint);
    roll(player.roll,rolling?1-stride:0);
    if(lastStrike && strike!==lastStrike)lastStrike(0,0);
    if(strike)strike(progress,1);
    lastStrike=strike;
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
      prepareDive(player,!compare && action==='atk5' && progress>=pilot.atk5.push[0] && progress<pilot.atk5.impact);
      const profile=rolling?0:Math.abs(gaitHeadYaw(dir,pitchDegrees,(1-stride)*.49));
      draw(0,dir,gaitHeadYaw(dir,pitchDegrees,stride),profile);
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
