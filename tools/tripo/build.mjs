// Build a standalone standard glTF skin. Only the offline source needs Meshopt.
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {Vector3,Quaternion,Matrix4} from 'three';
import {skin} from './skin.mjs';
import {jointFolds,poseFlex} from './flex.mjs';
import {units} from './motion.mjs';
import {rollHeight} from '../../src/movement.js';

const revised=process.argv.includes('--v2');
const {pose,clips,strides,joints}=await import(revised?'./locomotion.mjs':'./motion.mjs');
const source=revised?'models/pikachu-tripo-v2.glb':'models/pikachu-tripo-smooth.glb';
const original=await readFile(source);
const jsonSize=original.readUInt32LE(12),json=JSON.parse(original.subarray(20,20+jsonSize));
const image=json.images[0],jpeg=json.bufferViews[image.bufferView];
const jpgStart=28+jsonSize+(jpeg.byteOffset||0);
const jpg=original.subarray(jpgStart,jpgStart+jpeg.byteLength);
const variant=revised?await import('./fitted-skin.mjs'):null;
const geo=await skin(source,variant?.readRest(original,json,28+jsonSize),joints);
const {pos,normal,uv,weights,ids,faces}=geo;
const doc={
  asset:{version:'2.0',generator:'PoketSoul / Tripo field rig'},scene:0,scenes:[{nodes:[0,joints.length]}],
  nodes:[],skins:[],meshes:[],materials:json.materials,textures:json.textures,samplers:json.samplers,
  bufferViews:[],accessors:[],animations:[],extras:{units,strides}
};
const blocks=[];
let length=0;
function view(a){
  const data=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  const index=doc.bufferViews.push({buffer:0,byteOffset:length,byteLength:data.length})-1;
  blocks.push(data);
  const pad=(4-data.length%4)%4;
  if(pad)blocks.push(Buffer.alloc(pad));
  length+=data.length+pad;
  return index;
}
function acc(data,type,range=false,normalized=false){
  const componentType=data instanceof Float32Array?5126:data instanceof Uint32Array?5125:5121;
  const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type];
  if(!data.every(Number.isFinite)||data.length%n)throw Error('Malformed skin or pose');
  const field={bufferView:view(data),type,componentType,count:data.length/n};
  if(normalized)field.normalized=true;
  if(range){
    field.min=Array(n).fill(Infinity);
    field.max=Array(n).fill(-Infinity);
    for(let i=0;i<data.length;i++){
      field.min[i%n]=Math.min(field.min[i%n],data[i]);
      field.max[i%n]=Math.max(field.max[i%n],data[i]);
    }
  }
  return doc.accessors.push(field)-1;
}
if(revised){
  doc.extras={...json.extras,units,strides};
  doc.images=[{mimeType:'image/png',bufferView:view(variant.lightYellow(jpg))}];
}else doc.images=[{mimeType:image.mimeType,bufferView:view(jpg)}];
const attributes={POSITION:acc(pos,'VEC3',true),NORMAL:acc(normal,'VEC3'),TEXCOORD_0:acc(uv,'VEC2'),
  JOINTS_0:acc(ids,'VEC4'),WEIGHTS_0:acc(weights,'VEC4',false,true)};
doc.meshes=[{name:'TripoPikachu',primitives:[{attributes,indices:acc(faces,'SCALAR'),material:0}]}];
const names=joints.map(j=>j[0]),parents=joints.map(j=>names.indexOf(j[1]));
// Only the affected rings need records. All other vertices have zero delta.
const folds=revised?jointFolds(geo,names,units):[];
if(folds.length){
  const mesh=doc.meshes[0];
  mesh.weights=folds.map(()=>0);
  mesh.extras={targetNames:folds.map(f=>f.name)};
  mesh.primitives[0].targets=folds.map(({indices,delta,normals})=>{
    const ids={bufferView:view(indices),componentType:5125};
    function sparse(values){
      if(!indices.length||values.length!==indices.length*3||!values.every(Number.isFinite))
        throw Error('Invalid joint correction');
      const min=[0,0,0],max=[0,0,0];
      values.forEach((v,i)=>{min[i%3]=Math.min(min[i%3],v);max[i%3]=Math.max(max[i%3],v)});
      return doc.accessors.push({type:'VEC3',componentType:5126,count:pos.length/3,min,max,
        sparse:{count:indices.length,indices:ids,values:{bufferView:view(values)}}})-1;
    }
    return {POSITION:sparse(delta),NORMAL:sparse(normals)};
  });
}
if(parents.some((p,i)=>i>0&&(p<0||p>=i)))throw Error('Disconnected joint');
const inv=joints.map(([, ,p])=>new Matrix4().makeTranslation(...p.map(x=>-x/units)));
const matrices=joints.map(()=>new Matrix4()),palette=inv.map(()=>new Matrix4());
const point=new Vector3(),rotation=new Quaternion(),scale=new Vector3();
function matricesAt(frame){
  for(const [i,key] of names.entries()){
    const {t,r,s}=frame.get(key);
    matrices[i].compose(point.fromArray(t),rotation.fromArray(r),scale.fromArray(s));
    if(parents[i]>=0)matrices[i].premultiply(matrices[parents[i]]);
    palette[i].multiplyMatrices(matrices[i],inv[i]);
  }
}
// Measure the real skinned surface including the ear and tail extremities.
// Work in metres to match the controller and the exported file.
function floor(frame){
  matricesAt(frame);
  let min=Infinity;
  for(let i=0,j=0;i<pos.length;i+=3,j+=4){
    const a=palette[ids[j]].elements,b=palette[ids[j+1]].elements;
    const x=pos[i],y=pos[i+1],z=pos[i+2];
    const p=a[1]*x+a[5]*y+a[9]*z+a[13],q=b[1]*x+b[5]*y+b[9]*z+b[13];
    min=Math.min(min,p+(q-p)*weights[j+1]/255);
  }
  return min;
}
function sample(name,u){
  const frame=pose(name,u);
  const bottom=floor(frame);
  if(revised){
    frame.get('Root').t[1]+=(name==='Run'?Math.max(0,-bottom):-bottom);
    if(name.startsWith('Roll')&&u>.155&&u<.335){
      // A short push off the hind toes keeps the nose clear until the
      // rounded crown takes the load, before the back rolls across the floor.
      frame.get('Root').t[1]+=7/units*Math.sin(Math.PI*(u-.155)/.18)**2;
    }
  }else if(name.startsWith('Roll')){
    // Bake a complete airborne turn for independent playback in a GLB viewer.
    // In the field the player supplies this same arc on its world transform.
    const arc=rollHeight(u);
    frame.get('Root').t[1]=Math.max(arc,-bottom+arc*.28);
  }else if(name==='Walk'||name==='Run'){
    // Retain the aerial part of the gallop.
    frame.get('Root').t[1]=Math.max(-bottom,0);
  }else frame.get('Root').t[1]=-bottom;
  return frame;
}
const rest=sample('Idle',0);
for(const [i,name] of names.entries()){
  const {t,r,s}=rest.get(name);
  const children=parents.flatMap((p,j)=>p===i?[j]:[]);
  doc.nodes.push({name,translation:t,rotation:r,scale:s,...(children.length?{children}:{})});
}
doc.nodes.push({name:'TripoPikachu',mesh:0,skin:0});
doc.skins.push({name:'FieldRig',skeleton:0,joints:names.map((_,i)=>i),
  inverseBindMatrices:acc(Float32Array.from(inv.flatMap(m=>m.toArray())),'MAT4')});
for(const [name,duration,steps] of clips){
  const loop=['Idle','Walk','Run'].includes(name);
  const animation={name,channels:[],samplers:[],extras:{loop}};
  const time=Array.from({length:steps+1},(_,i)=>i/steps);
  const input=acc(Float32Array.from(time,u=>u*duration),'SCALAR',true);
  const frames=time.map(u=>sample(name,u));
  for(const [node,joint] of names.entries()){
    for(const [key,path] of [['t','translation'],['r','rotation'],['s','scale']]){
      const data=frames.map(f=>f.get(joint)[key]);
      if(key==='r')for(let j=1;j<data.length;j++){
        // Keep consecutive quaternion signs in the same hemisphere.
        if(data[j].reduce((d,x,k)=>d+x*data[j-1][k],0)<0)data[j]=data[j].map(x=>-x);
      }
      const output=acc(Float32Array.from(data.flat()),key==='r'?'VEC4':'VEC3');
      animation.channels.push({sampler:animation.samplers.length,target:{node,path}});
      animation.samplers.push({input,output,interpolation:'LINEAR'});
    }
  }
  if(folds.length){
    const values=frames.map(f=>{
      const weights=poseFlex(f,units);
      return folds.map(shape=>weights[shape.name]);
    });
    // A very short femur can change direction rapidly at full tuck. Ease
    // pressure over neighbouring samples, wrapping at the gait seam.
    const weights=values.flatMap((row,i)=>{
      if(!loop&&(i===0||i===steps))return row;
      const prev=values[i===0?steps-1:i-1],next=values[i===steps?1:i+1];
      return row.map((v,j)=>(prev[j]+2*v+next[j])*.25);
    });
    const output=acc(Float32Array.from(weights),'SCALAR');
    animation.channels.push({sampler:animation.samplers.length,target:{node:joints.length,path:'weights'}});
    animation.samplers.push({input,output,interpolation:'LINEAR'});
  }
  doc.animations.push(animation);
}
doc.buffers=[{byteLength:length}];
const text=Buffer.from(JSON.stringify(doc)),size=(text.length+3)&~3;
const header=Buffer.alloc(28+size,32);
[0x46546c67,2,header.length+length,size,0x4e4f534a].forEach((value,i)=>header.writeUInt32LE(value,i*4));
text.copy(header,20);
header.writeUInt32LE(length,20+size);
header.writeUInt32LE(0x004e4942,24+size);
const bin=Buffer.concat([header,...blocks]);
if(revised){
  // Publish only after all animation, surface and registration data is valid.
  // A failed solve must leave the current in-game model untouched.
  const dir='artifacts/pikachu-smooth/motion-match/fit';
  const output=dir+'/fitted.glb',solver=dir+'/register';
  await mkdir(dir,{recursive:true});
  await writeFile(output,bin);
  const run=(command,...args)=>execFileSync(command,args,{stdio:'inherit'});
  run(process.env.CXX||'c++','-O3','-std=c++17','tools/tripo/register.cpp','-o',solver);
  run(process.execPath,'tools/tripo/fit-data.mjs',dir,output);
  run(solver,dir,'26','4');
  run(process.execPath,'tools/tripo/pack-fit.mjs',dir,output);
  await rename(output,'models/pikachu-tripo-v2-motion.glb');
}else await writeFile('models/pikachu-tripo-rigged.glb',bin);
console.log('Tripo',bin.length,'bytes',joints.length,'joints',faces.length/3,'triangles',clips.map(c=>c[0]));
