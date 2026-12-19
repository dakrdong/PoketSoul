// Draw 달솜 as live field dots: skinned model → 4× samples → dots → inked frame.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import model from '../../models/dalsom.glb';
import {frame} from './rig.js';
import {surfaceMaterial,resolvePass,inkPass} from './material.js';

const {width,height,ground,scale}=frame;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
// The outline adds one dot under the paws. Its lower edge rests on the field.
export const contactRow=ground+1;

export async function createActor(renderer,data=model){
  const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const mesh=scene.getObjectByName('Dalsom');
  mesh.material=surfaceMaterial();
  mesh.frustumCulled=false;
  const mixer=new T.AnimationMixer(scene);
  const tracks=new Map();
  function add(clip){
    const previous=tracks.get(clip.name);
    if(previous){
      previous.action.stop();
      mixer.uncacheClip(previous.clip);
    }
    const action=mixer.clipAction(clip).setEffectiveWeight(0).play();
    action.paused=true;
    tracks.set(clip.name,{clip,action});
  }
  animations.forEach(add);
  const camera=new T.OrthographicCamera(-width/2/scale,width/2/scale,ground/scale,(ground-height)/scale,.1,9);
  const samples=new T.WebGLRenderTarget(width*4,height*4,nearest);
  const cells=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
  const resolve=resolvePass(samples.texture),ink=inkPass(cells.texture,height);
  const frames=[],clear=new T.Color();

  // layers: [clip name, progress 0..1, weight]. Weights should total one.
  function pose(layers){
    for(const {action} of tracks.values())action.setEffectiveWeight(0);
    for(const [name,progress,weight] of layers){
      const track=tracks.get(name);
      if(!track||weight<=0)continue;
      track.action.time=Math.min(1,Math.max(0,progress))*track.clip.duration;
      track.action.setEffectiveWeight(weight);
    }
    mixer.update(0);
  }
  // dir 0 faces the camera and turns clockwise seen from above. pitch in degrees.
  function draw(slot,dir,pitch,turn=0){
    const target=frames[slot]??=new T.WebGLRenderTarget(width,height,{...nearest,depthBuffer:false});
    scene.rotation.y=dir*Math.PI/4+turn;
    camera.rotation.x=-T.MathUtils.degToRad(pitch);
    camera.position.set(0,0,4).applyQuaternion(camera.quaternion);
    const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setClearColor(0,0);
    try{
      renderer.setRenderTarget(samples);
      renderer.render(scene,camera);
      renderer.setRenderTarget(cells);
      renderer.render(resolve,camera);
      renderer.setRenderTarget(target);
      renderer.render(ink,camera);
    }finally{
      renderer.setRenderTarget(previous);
      renderer.setClearColor(clear,alpha);
    }
    return target;
  }
  return {scene,mesh,camera,frames,pose,draw,add,
    clips:()=>[...tracks.values()].map(t=>t.clip),
    duration:name=>tracks.get(name)?.clip.duration??0,
    blink(closed){mesh.material.uniforms.blink.value=closed;}};
}
