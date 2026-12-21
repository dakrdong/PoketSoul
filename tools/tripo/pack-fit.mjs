// Store the rig corrections beside the animation tracks. Ordinary glTF
// viewers ignore this optional data and play the same skeletal animation.
import {readFileSync,writeFileSync} from 'node:fs';
import {steady} from './continuity.mjs';
const dir=process.argv[2],file=process.argv[3]??'models/pikachu-tripo-v2-motion.glb';
const bytes=readFileSync(file),header=bytes.readUInt32LE(12);
const doc=JSON.parse(bytes.subarray(20,20+header));
const {count,clips,scale}=JSON.parse(readFileSync(dir+'/phases.json'));
// Only the long descending strokes need double the normal tail range.
clips.atk5.bladeRange=clips.heavy4.bladeRange=2;
const vertices=doc.accessors[doc.meshes[0].primitives[0].attributes.POSITION].count;
const pieces=[bytes.subarray(28+header)];
if(doc.extras.fit){
  const start=doc.extras.fit.cage;
  pieces[0]=pieces[0].subarray(0,doc.bufferViews[start].byteOffset);
  doc.bufferViews.length=start;
}
let offset=pieces[0].length;
function add(name,size){
  const b=readFileSync(dir+'/'+name+'.bin');
  if(b.length!==size||size%4)throw Error('Unexpected '+name+' length');
  if(name==='controls')steady(b,{count,clips,scale},frames);
  pieces.push(b);
  const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:size})-1;
  offset+=size;
  return index;
}
const frames=Object.values(clips).reduce((n,c)=>n+c.count,0);
doc.extras.fit={count,frames,clips,scale,cage:add('cage',vertices*8),controls:add('controls',frames*8*4*count*3)};
doc.extras.fit.heading=add('heading',frames*8*4*16);
doc.buffers[0].byteLength=offset;
const json=Buffer.from(JSON.stringify(doc)),length=(json.length+3)&~3;
const start=Buffer.alloc(length+28,32);
[0x46546c67,2,start.length+offset,length,0x4e4f534a].forEach((v,i)=>start.writeUInt32LE(v,4*i));
json.copy(start,20);
start.writeUInt32LE(offset,20+length);
start.writeUInt32LE(0x004e4942,24+length);
writeFileSync(file,Buffer.concat([start,...pieces]));
