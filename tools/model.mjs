import {writeFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {pikachu,pose} from '../src/pikachu.js';

// GLTFExporter의 바이너리 경로에 필요한 브라우저 API만 연결한다.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result=await blob.arrayBuffer();
    this.onloadend();
  }
};

const {root,joints}=pikachu();
root.traverse(node=>{
  if (!node.isMesh) return;
  node.geometry.deleteAttribute('part');
  node.geometry=mergeVertices(node.geometry,.00001);
  node.material.name='Pikachu';
});
const switchable=[joints.Blink,joints.Eyes,joints.Smirk,joints.Laugh];
function clip(label,seconds,motion){
  const n=Math.round(30*seconds);
  const times=Array.from({length:n+1},(_,i)=>i*seconds/n);
  const frames=times.map((_,i)=>{
    const p=i/n;
    motion(p);
    const frame={};
    for(const joint of Object.values(joints)){
      if(joint===root) continue;
      for(const prop of ['position','quaternion','scale']){
        const values=joint[prop].toArray();
        if(switchable.includes(joint) && prop==='scale' && !joint.visible) values.fill(.00001);
        frame[joint.name+'.'+prop]=values;
      }
    }
    return frame;
  });
  const tracks=[];
  for(const name of Object.keys(frames[0])){
    const q=name.endsWith('.quaternion');
    const Track=q?T.QuaternionKeyframeTrack:T.VectorKeyframeTrack;
    const step=switchable.some(o=>name===o.name+'.scale')?T.InterpolateDiscrete:T.InterpolateLinear;
    const values=frames.flatMap(f=>f[name]);
    tracks.push(new Track(name,times,values,step).optimize());
  }
  return new T.AnimationClip(label,seconds,tracks);
}
const animations=[
  clip('Idle',5,p=>pose(joints,p*5)),
  clip('Cheer',2,p=>pose(joints,2*p,0,0,0,0,Math.sin(Math.PI*p)**.66)),
  clip('Run',.44,p=>pose(joints,0,1,p*2*Math.PI)),
  clip('Dodge',.465,p=>pose(joints,0,0,0,p)),
  clip('Spark',.78,p=>pose(joints,0,0,0,0,p))
];
pose(joints,0);
for(const joint of switchable) {
  if(!joint.visible)joint.scale.setScalar(.00001);
  joint.visible=true;
}
const bin=await new GLTFExporter().parseAsync(root,{binary:true,animations});
await writeFile('Pikachu.glb',Buffer.from(bin));
console.log('GLB',bin.byteLength,'바이트');
