// Offline only. Work in the same foot-relative coordinates as the field.
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {overheadPixels} from '../../src/overhead.js';
import {attackPixels} from '../../src/attack-fit.js';

const read=path=>readFileSync(new URL('../../sprites/autosprite/'+path,import.meta.url));
const field=JSON.parse(read('clips.json'));
export const references={...field,...JSON.parse(read('combat/clips.json'))};
export const heights=['m30','00','p30','p60'];
export const W=144,H=104,ground=81;

export function sheet(name,tier){
  const {count,cols}=references[name];
  const view=heights[tier];
  const path=name==='idle'&&tier===1?'idle':field[name]?'direct/'+name+'_'+view:'combat/'+view+'/'+name;
  const {data,width}=PNG.sync.read(read(path+'.png'));
  return (dir,frame)=>{
    const i=dir*count+frame,offset=(i%cols*W+Math.floor(i/cols)*H*width)*4;
    const rgba=new Uint8Array(W*H*4);
    for(let j=0;j<H;j++){
      const p=offset+4*j*width;
      rgba.set(data.subarray(p,p+4*W),4*j*W);
    }
    let px=tier===3?overheadPixels(rgba,W,H,ground):new Uint32Array(rgba.buffer);
    if(/^(atk|heavy)/.test(name))px=attackPixels(px,W,H,tier,dir);
    return new Uint8Array(px.buffer);
  };
}
