// The fitted GLB already uses the field coordinate system. Read its bind
// surface without applying the old rig or changing its camera alignment.
import {execFileSync} from 'node:child_process';
import {PNG} from 'pngjs';
import {MathUtils} from 'three';

export function readRest(bytes,doc,base){
  const prim=doc.meshes[0].primitives[0];
  function array(index,n){
    const acc=doc.accessors[index],view=doc.bufferViews[acc.bufferView];
    const Type={5126:Float32Array,5125:Uint32Array,5123:Uint16Array}[acc.componentType];
    if(!Type||view.byteStride)throw Error('Unexpected fitted mesh layout');
    return new Type(bytes.buffer,bytes.byteOffset+base+(view.byteOffset||0)+(acc.byteOffset||0),acc.count*n);
  }
  const a=prim.attributes;
  return {xyz:array(a.POSITION,3),n:array(a.NORMAL,3),st:array(a.TEXCOORD_0,2),indices:array(prim.indices,1)};
}

// Bake the fur pigment into the PBR base colour slot. Keep the original
// map in the source GLB, including its catchlights, cheeks and markings.
export function lightYellow(jpg){
  const map=PNG.sync.read(execFileSync('ffmpeg',['-v','error','-i','pipe:0','-frames:v','1',
    '-c:v','png','-f','image2pipe','pipe:1'],{input:jpg,maxBuffer:32e6}));
  const d=map.data;
  for(let i=0;i<d.length;i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];
    const fur=MathUtils.smoothstep(g,95,170)*MathUtils.smoothstep(g-b,45,135)*
      (1-MathUtils.smoothstep(r-g,80,145));
    d[i]=Math.round(r*(1-.025*fur));
    d[i+1]=Math.min(255,Math.round(g+(228-205)*fur));
    d[i+2]=Math.round(b+(92-b*.5)*fur);
  }
  return PNG.sync.write(map,{colorType:2,deflateLevel:5});
}
