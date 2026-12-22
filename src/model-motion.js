import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../models/pikachu-field.glb';
import {bytes} from './asset.js';
import {fieldMaterial,inkPass} from './model-material.js';
import {pawTravel} from './paw-travel.js';
import {fieldMotion} from './field-motion.js';
import {frameSize} from './auto-motion.js';
import {gaitHeadYaw} from './animation.js';

// Match the original 45 px crown. Reserve extra space under the feet for the tail in high views.
const [width,height]=frameSize, ground=70, scale=56;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
const fullTurn=gaitHeadYaw(6,0,1);

export async function modelMotion(renderer){
  const {scene,animations}=await new GLTFLoader().parseAsync(await bytes(model),'');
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
  const tracks=new Map(animations.map(clip=>{
    const action=mixer.clipAction(clip).setEffectiveWeight(0).play();
    action.paused=true;
    return [clip.name,action];
  }));
  let moving=0,rolling=false;
  function pose(layers){
    moving=0;
    rolling=false;
    for(const action of tracks.values())action.setEffectiveWeight(0);
    for(const [name,progress,weight] of layers){
      if(!weight)continue;
      const action=tracks.get(name);
      action.time=progress*action.getClip().duration;
      action.setEffectiveWeight(weight);
      if(name==='Run'||name==='Walk')moving+=weight;
      if(name==='Roll')rolling=true;
    }
    mesh.material.uniforms.moving.value=moving;
    mixer.update(0);
  }
  const camera=new T.OrthographicCamera(-width/2/scale,width/2/scale,ground/scale,(ground-height)/scale,.1,9);
  const samples=new T.WebGLRenderTarget(width*4,height*4,nearest);
  const ink=inkPass(samples.texture);
  ink.frustumCulled=false;
  const frames=[];
  const clear=new T.Color();
  const facing=new T.Vector3();
  function draw(slot,dir,pitchDegrees){
    const look=gaitHeadYaw(dir,pitchDegrees,moving);
    const profile=rolling?0:Math.abs(gaitHeadYaw(dir,pitchDegrees,(1-moving)*.49));
    camera.rotation.x=-T.MathUtils.degToRad(pitchDegrees);
    camera.position.set(0,0,4).applyQuaternion(camera.quaternion);
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setClearColor(0,0);
    try{render(slot,dir,look,profile);}
    finally{
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
  }
  function render(slot,dir,look,profile){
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
  function alignFeet(){
    scene.updateMatrixWorld(true);
    let floor=Infinity;
    for(const i of contacts)floor=Math.min(floor,mesh.getVertexPosition(i,point).y);
    scene.position.y=-floor;
  }
  function blink(closed){mesh.material.uniforms.blink.value=closed;}
  return fieldMotion({scene,frames,pose,draw,blink,paws:pawTravel(scene,false)},alignFeet);
}
