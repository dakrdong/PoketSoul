import {PNG} from 'pngjs';
import {readFileSync} from 'node:fs';

export function bounds(image,x0,y0,w,h){
  let l=w,t=h,r=-1,b=-1,n=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(image.data[4*((y0+y)*image.width+x0+x)+3]<116)continue;
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);n++;
  }
  return {w:r-l+1,h:b-t+1,b,n};
}
for(const name of process.argv.slice(2)){
  const image=PNG.sync.read(readFileSync('raw/pikachu/agy-frames/'+name+'.png'));
  for(let y=0;y<image.height;y+=256){
    let frames=[];
    for(let x=0;x<image.width;x+=256){
      const {w,h,b,n}=bounds(image,x,y,256,256);
      frames.push([w,h,b,Math.round(Math.sqrt(n))].join('/'));
    }
    console.log(name,y/256,frames.join(' '));
  }
}
if(!process.argv[2]){
  const root='sprites/autosprite/';
  const read=path=>JSON.parse(readFileSync(root+path));
  const clips={...read('combat/clips.json'),roll:read('clips.json').roll};
  for(const [key,{count,cols}] of Object.entries(clips)){
    const image=PNG.sync.read(readFileSync(root+(key==='roll'?'direct/roll_00':'combat/00/'+key)+'.png'));
    const frames=[];
    for(let i=4*count;i<5*count;i++){
      const {w,h,b,n}=bounds(image,i%cols*144,Math.floor(i/cols)*104,144,104);
      frames.push([w,h,b,Math.round(Math.sqrt(n))]);
    }
    console.log(key,frames[0],frames.at(-1),frames.map(f=>f[3]).join(','));
  }
}
