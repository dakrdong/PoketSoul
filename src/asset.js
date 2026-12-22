// The single HTML embeds these files. The web build leaves a URL instead.
export async function bytes(asset){
  if(typeof asset!=='string')return asset.slice().buffer;
  const reply=await fetch(asset);
  if(!reply.ok)throw new Error(reply.status+' '+asset);
  return reply.arrayBuffer();
}
