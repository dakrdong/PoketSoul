// GLB has large interleaved streams of IEEE floats. Group equal byte
// positions before gzip so exponents and high mantissa bytes share runs.
// Reversible for every byte, including skin weights and animation curves.
import {gzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {bytes} from '../src/asset.js';

export async function packModel(path){
  const glb=await readFile(path);
  if(glb.toString('ascii',0,4)!=='glTF'||glb.length!==glb.readUInt32LE(8))throw Error(path);
  const meta=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  const start=28+glb.readUInt32LE(12);
  const spans=meta.bufferViews.filter(v=>v.byteLength>=128&&!meta.images?.some(i=>meta.bufferViews[i.bufferView]===v))
    .map(v=>[start+(v.byteOffset??0),v.byteLength,v.byteStride||4]).filter(([,n,s])=>n%s===0);
  const header=Buffer.from(JSON.stringify(spans));
  const data=Buffer.alloc(4+header.length+glb.length);
  data.writeUInt32LE(header.length);
  header.copy(data,4);
  const payload=data.subarray(4+header.length);
  glb.copy(payload);
  for(const [offset,length,stride] of spans){
    let k=offset;
    for(let i=0;i<stride;i++)for(let j=i;j<length;j+=stride)payload[k++]=glb[offset+j];
  }
  const compressed=gzipSync(data,{level:9});
  const unpacked=await bytes(new Uint8Array(compressed));
  if(!glb.equals(Buffer.from(unpacked)))throw Error('GLB 원본 대조 실패 '+path);
  return compressed;
}
