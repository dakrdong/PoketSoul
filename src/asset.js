// Embedded Uint8Array offline, hashed files on the public site.
export async function bytes(asset){
  let raw;
  if(typeof asset==='string'){
    const reply=await fetch(asset);
    if(!reply.ok)throw new Error(reply.status+' '+asset);
    raw=new Uint8Array(await reply.arrayBuffer());
  }else raw=asset;
  if(raw[0]!==31||raw[1]!==139)return typeof asset==='string'?raw.buffer:raw.slice().buffer;
  const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
  const packed=await new Response(stream).arrayBuffer();
  const n=new DataView(packed).getUint32(0,true);
  const spans=JSON.parse(new TextDecoder().decode(new Uint8Array(packed,4,n)));
  const data=new Uint8Array(packed,4+n),out=data.slice();
  for(const [offset,length,stride] of spans){
    let k=offset;
    for(let i=0;i<stride;i++)for(let j=i;j<length;j+=stride)out[offset+j]=data[k++];
  }
  return out.buffer;
}
