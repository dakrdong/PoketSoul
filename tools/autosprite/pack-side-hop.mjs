// Convert approved AGY artwork to the classic pixel grid. No pose synthesis.
import {PNG} from 'pngjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const read=path=>PNG.sync.read(readFileSync(path));
const strip=read('raw/pikachu/side-hop/bound.png');
assert.equal(strip.width,1024);
assert.equal(strip.height,1024);
const source=read('sprites/autosprite/idle.png');
const colors=new Set();
for(let i=0;i<source.data.length;i+=4)if(source.data[i+3])colors.add(source.data.readUInt32BE(i));
const palette=[...colors].map(n=>[n>>>24,n>>>16&255,n>>>8&255]);
function nearest(r,g,b){
  let min=Infinity,result;
  for(const rgb of palette){
    const e=3*(r-rgb[0])**2+4*(g-rgb[1])**2+2*(b-rgb[2])**2;
    if(e<min){min=e;result=rgb}
  }
  return result;
}
// Register each row by the centre of the stance, independent of the tail.
for(const [row,pitch] of ['m30','00','p30','p60'].entries()){
 const atlas=new PNG({width:144*8,height:104});
 for(let i=0;i<4;i++){
  const offset=(x,y)=>4*((256*row+y)*strip.width+256*i+x);
  const cx=128,cy=128,scale=row===3?3.8:3.72;
  const pixels=[];
  let bottom=-Infinity;
  for(let y=-48;y<48;y++)for(let x=-58;x<58;x++){
    let r=0,g=0,b=0,a=0;
    for(let v=0;v<5;v++)for(let u=0;u<5;u++){
      const sx=Math.floor(cx+(x+(u+.5)/5)*scale),sy=Math.floor(cy+(y+(v+.5)/5)*scale);
      if(sx<0||sx>=256||sy<0||sy>=256)continue;
      const o=offset(sx,sy),alpha=strip.data[o+3];
      a+=alpha;r+=strip.data[o]*alpha;g+=strip.data[o+1]*alpha;b+=strip.data[o+2]*alpha;
    }
    if(a<255*12)continue;
    pixels.push([x,y,...nearest(r/a,g/a,b/a)]);
    bottom=Math.max(y,bottom);
  }
  const center=80-bottom;
  assert.ok(pixels.length>950&&pixels.length<1450);
  for(const [x,y,r,g,b] of pixels){
    assert.ok(center+y>0);
    for(const left of [0,1]){
      const px=(i+4*left)*144+(left?71-x:72+x);
      const py=center+y;
      atlas.data.set([r,g,b,255],4*(py*atlas.width+px));
    }
  }
 }
 writeFileSync('sprites/autosprite/classic/hop_'+pitch+'.png',PNG.sync.write(atlas));
}
