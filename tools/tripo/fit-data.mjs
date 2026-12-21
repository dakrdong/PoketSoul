// Capture the articulated surface once per source exposure. Vertices and
// control weights are in object space. The reference PNGs never ship in the rig.
import {openSync,writeSync,closeSync,readFileSync,writeFileSync} from 'node:fs';
import {AnimationMixer,LoopOnce,DataTexture,Vector3,MathUtils} from 'three';
import {viewPose} from '../../src/tripo-view.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PNG} from 'pngjs';
import {references,ground,sheet,W,H} from './reference.mjs';
import {takes} from './strike.mjs';
// The solver's flight and rotation windows use this binary order.
const order=['idle','run','roll','atk1','atk2','atk3','atk4','atk5','heavy1','heavy2','heavy3','heavy4','charge'];
if(Object.keys(references).length!==order.length||order.some(name=>!Object.hasOwn(references,name))){
  throw Error('Update source exposure order in registration before packing new clips');
}
const file=readFileSync(process.argv[3]??'models/pikachu-tripo-v2-motion.glb');
const loader=new GLTFLoader().register(()=>({name:'geometry',loadTexture:async()=>new DataTexture()}));
const {scene,animations,parser}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
const {position,skinIndex}=mesh.geometry.attributes,units=parser.json.extras.units;
const out=process.argv[2];
if(!out)throw Error('Missing fitting workspace');
let dump=openSync(out+'/points.bin','w');
const put=a=>writeSync(dump,new Uint8Array(a.buffer,a.byteOffset,a.byteLength));
const int=(...a)=>put(new Int32Array(a));
const point=new Vector3(),names=mesh.skeleton.bones.map(b=>b.name);
const group=names.map(n=>{
  if(/^(Head|Ear|Neck)/.test(n))return 1;
  if(/^Tail/.test(n))return 2;
  if(/^(Arm|Fore|PawF)/.test(n))return n.endsWith('L')?3:4;
  if(/^(Thigh|Shin|PawH|Hock)/.test(n))return n.endsWith('L')?5:6;
  return 0;
});
const labels=Array.from({length:position.count},(_,i)=>group[skinIndex.getX(i)]);
const rest=labels.map((_,i)=>new Vector3().fromBufferAttribute(position,i).multiplyScalar(units));
const nodes=[],selected=[],seen=new Set();
for(const [i,p] of rest.entries()){
  const tag=labels[i]+':'+[p.x,p.y,p.z].map(a=>Math.round(a/3.9)).join('/');
  if(!seen.has(tag)){selected.push(i);seen.add(tag)}
}
// Farthest point sampling per anatomical component keeps the tail or the
// folds of a paw from influencing the face, even during an inversion.
const sizes=[36,68,26,10,10,13,13];
for(const [part,size] of sizes.entries()){
  const surface=selected.filter(i=>labels[i]===part);
  const distances=new Float32Array(position.count).fill(Infinity);
  let pick=surface[0];
  for(let j=0;j<size;j++){
    nodes.push(pick);
    const centre=rest[pick];
    let best=-1;
    for(const i of surface){
      const d=distances[i]=Math.min(distances[i],rest[i].distanceToSquared(centre));
      if(d>best){best=d;pick=i}
    }
  }
}
const count=nodes.length;
const cage=new Uint8Array(position.count*8);
const groups=sizes.map((_,g)=>nodes.flatMap((i,k)=>labels[i]===g?[k]:[]));
const distances=new Float32Array(count);
for(const [i,p] of rest.entries()){
  const g=labels[i],indices=groups[g];
  for(const j of indices)distances[j]=rest[nodes[j]].distanceToSquared(p);
  indices.sort((a,b)=>distances[a]-distances[b]||a-b);
  const w=indices.slice(0,4).map(j=>1/(distances[j]+56)**1.6);
  const total=w.reduce((a,b)=>a+b);
  let sum=0;
  for(let j=0;j<4;j++){
    cage[8*i+j]=indices[j];
    const k=j===3?255-sum:Math.round(255*w[j]/total);
    sum+=k;cage[8*i+4+j]=k;
  }
}
writeFileSync(out+'/cage.bin',cage);
const clips={},mixer=new AnimationMixer(scene);
const head=scene.getObjectByName('Head'),earL=scene.getObjectByName('EarL'),earR=scene.getObjectByName('EarR');
const face=[head,earL,earR];
const tail=scene.getObjectByName('Tail');
const index=[...new Set([...nodes,...selected])];
int(count,index.length);
put(Uint8Array.from(nodes,i=>labels[i]));
// Preserve the skull and both ear axes. A control near an ear socket
// follows the skull until the shaft clears the head.
put(Uint8Array.from(nodes,i=>{
  const p=rest[i],g=labels[i];
  return g===1&&p.y+.32*Math.abs(p.x)>148?(p.x>0?7:8):g;
}));
for(const i of index)put(cage.subarray(8*i,8*i+8));
// Distinguish cheek patches and ear caps on the actual textured surface.
// Keep left and right separate, including when one hides the other.
const atlas=PNG.sync.read(Buffer.from(await parser.getDependency('bufferView',parser.json.images[0].bufferView)));
const uv=mesh.geometry.attributes.uv;
const texel=(a,size)=>Math.min(size-1,Math.max(0,Math.floor(a*size)));
put(Uint8Array.from(index,i=>{
  const x=texel(uv.getX(i),atlas.width),y=texel(uv.getY(i),atlas.height);
  const j=4*(y*atlas.width+x),r=atlas.data[j],g=atlas.data[j+1],b=atlas.data[j+2];
  const p=rest[i],side=p.x>0?1:2;
  if(p.y>145&&r<72&&g<52)return 2+side;
  if(p.y>75&&p.y<118&&p.z>0&&r>185&&r>1.85*g&&g<115&&b<110)return side;
  return 0;
}));
const coords=new Float32Array(index.length*3);
const frames=[];
// Slow travel uses the same 26 drawings. Fit them to its own grounded
// four-beat skeleton, so a gallop correction cannot fold a planted wrist.
for(const name of [...order,'walk']){
  const walking=name==='walk';
  const n=walking?references.run.count-12:references[name].count;
  const take=takes.get(name);
  const phase=[];
  for(let j=0;j<n;j++){
    // The sheet shows three strides. Its middle section is phase locked
    // to travel, independently of the start/stop crouch.
    let clip=name,u;
    if(walking){clip='Walk';u=(j*3/n+.11)%1}
    else if(name==='idle'){clip='Idle';u=j/n}
    else if(name==='roll'){clip='Roll';u=j/(n-1)}
    else if(name==='run'){
      if(j<6||j>=n-6){clip='Down';u=Math.min(j,n-1-j)/5}
      else{clip='Run';u=(((j-6)*3/(n-12))+.11)%1}
    }else u=take.frames[j][0];
    phase.push([clip,u]);
    frames.push({name,j,clip,u});
    const anim=animations.find(a=>a.name===clip);
    const action=mixer.clipAction(anim).setLoop(LoopOnce,1).play();
    action.paused=action.clampWhenFinished=true;
    action.time=u*anim.duration;mixer.update(0);scene.updateMatrixWorld(true);
    // Match the underlying body. Keep flexion additive to the view fit.
    mesh.morphTargetInfluences?.fill(0);
    for(const [k,i] of index.entries())mesh.getVertexPosition(i,point).applyMatrix4(mesh.matrixWorld).multiplyScalar(units*.316).toArray(coords,3*k);
    put(coords);
    put(Float32Array.from(tail.getWorldPosition(point).multiplyScalar(units*.316).toArray()));
    const inverse=face.map(b=>b.matrixWorld.clone().invert());
    const rest=face.map(b=>b.quaternion.clone()),p=head.position.clone();
    const down=clip==='Down',roll=clip==='Roll',run=Number(clip==='Run');
    const gaze=take?0:roll?1-MathUtils.smoothstep(Math.min(u,1-u),0,.17):1;
    const upright=down?1-MathUtils.smoothstep(u,0,.55):clip==='Idle'?1:roll?gaze:0;
    for(const pitch of [0,30,60])for(let d=0;d<8;d++){
      viewPose(head,earL,earR,units,d,pitch,down?MathUtils.smoothstep(u,0,1):+walking,run,down?u:run+walking,upright,gaze);
      scene.updateMatrixWorld(true);
      for(const [a,b] of face.entries()){
        const matrix=b.matrixWorld.clone().multiply(inverse[a]);
        const v=matrix.elements;
        put(new Float32Array([0,1,2].flatMap(k=>[v[k],v[k+4],v[k+8],v[k+12]*units*.316])));
        b.quaternion.copy(rest[a]);
      }
      head.position.copy(p);
    }
    mixer.stopAllAction();
  }
  clips[name]={offset:frames.length-n,count:n,phase};
}
closeSync(dump);
dump=openSync(out+'/reference.bin','w');
int(frames.length,Object.keys(clips).length);
for(const {count} of Object.values(clips))int(count);
for(const tier of [1,2,3,0])for(const [name,{count}] of Object.entries(clips)){
  const cell=sheet(name==='walk'?'run':name,tier);
  for(let d=0;d<8;d++)for(let j=0;j<count;j++){
    const data=cell(d,name==='walk'?j+6:j),coords=[];
    for(let i=0;i<W*H;i++)if(data[4*i+3]){
      const red=data[4*i]>150&&data[4*i+1]<100&&data[4*i+2]>20;
      // Reject single-pixel outlines before matching the black ear caps.
      const ink=k=>data[k*4+3]&&data[k*4]<43&&data[k*4+1]<37;
      let adjacent=0;
      if(ink(i))for(const a of [-W,0,W])for(const b of [-1,0,1])if(ink(i+a+b))adjacent++;
      coords.push((i%W-W/2+64)|((ground-1-Math.floor(i/W)+32)<<7)|(red?16384:adjacent>=6?32768:0));
    }
    int(coords.length);put(new Uint16Array(coords));
  }
}
closeSync(dump);
console.log({count,samples:index.length,frames:frames.length});
writeFileSync(out+'/phases.json',JSON.stringify({count,clips,scale:nodes.map(i=>labels[i]===2?3:8)}));
