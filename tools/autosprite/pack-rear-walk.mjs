// Convert approved AGY artwork to the classic pixel grid. No pose synthesis.
import {PNG} from 'pngjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('../../',import.meta.url)));
const read=path=>PNG.sync.read(readFileSync(path));
const strip=read('raw/pikachu/rear30/hop.png');
assert.equal(strip.width,1344);
assert.equal(strip.height,756);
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
const atlas=new PNG({width:144*8,height:104});
const level=read('raw/pikachu/rear30/walk.png');
const poses=new PNG({width:144*9,height:104});
for(let i=0;i<9;i++){
  const sheet=i===8?level:strip,cell=i===8?5:i;
  const offset=(x,y)=>4*((378*Math.floor(cell/4)+y)*sheet.width+336*(cell%4)+x);
  // Keep the hips centred, independently of the swinging tail.
  const cx=168,cy=189;
  let area=0;
  for(let y=0;y<378;y++)for(let x=0;x<336;x++)area+=sheet.data[offset(x,y)+3]/255;
  assert.ok(area>34000&&area<43000);
  const scale=Math.sqrt(area/1240);
  const pixels=[];
  let bottom=-Infinity;
  for(let y=-48;y<48;y++)for(let x=-58;x<58;x++){
    let r=0,g=0,b=0,a=0;
    for(let v=0;v<5;v++)for(let u=0;u<5;u++){
      const sx=Math.floor(cx+(x+(u+.5)/5)*scale),sy=Math.floor(cy+(y+(v+.5)/5)*scale);
      if(sx<0||sx>=336||sy<0||sy>=378)continue;
      const o=offset(sx,sy),alpha=sheet.data[o+3];
      a+=alpha;r+=sheet.data[o]*alpha;g+=sheet.data[o+1]*alpha;b+=sheet.data[o+2]*alpha;
    }
    if(a<255*12)continue;
    pixels.push([x,y,...nearest(r/a,g/a,b/a)]);
    bottom=Math.max(y,bottom);
  }
  // Both paws push off together, clear the ground by four dots, then land.
  const lift=[0,0,0,2,4,4,0,0,0][i];
  const center=80-lift-bottom;
  const soles=[-1,1].map(side=>Math.max(...pixels.filter(([x])=>side*x>1).map(([,y])=>y)));
  if(i<8)assert.ok(Math.abs(soles[0]-soles[1])<=1, 'Uneven hind paw contact in frame '+i);
  for(const [x,y,r,g,b] of pixels){
    assert.ok(center+y>0);
    poses.data.set([r,g,b,255],4*((center+y)*poses.width+i*144+72+x));
  }
}
// The overhead cycle sweeps from lowered ears through level to raised
// ears at takeoff. Register the AGY poses at the lower back stripe.
PNG.bitblt(poses,atlas,0,0,atlas.width,atlas.height,0,0);
const sweep=[[1,-1],[4,6],[4,3],[3,0],[2,-4],[5,0],[4,5],[1,-1]];
for(const [frame,[pose,dy]] of sweep.entries()){
  if(frame===pose)continue;
  const seam=[64,65,62,59,58,59,64,64][frame];
  const fromY=Math.max(0,-dy),toY=Math.max(0,dy);
  PNG.bitblt(poses,atlas,pose*144,fromY,144,seam-toY,frame*144,toY);
}
// The level pose has a sideways tail. Take only its unobscured ear
// and mirror it behind the upright tail on the opposite side.
for(const frame of [1,6]){
  const dy=sweep[frame][1];
  for(let y=35;y<=44;y++){
    for(let x=(y>=37&&y<=40?29:34);x<56;x++){
      const src=4*((y+2)*poses.width+8*144+44+x);
      for(const side of [x,55-x]){
        if(side<28&&side>=13)continue;
        const dst=4*((y+dy)*atlas.width+frame*144+44+side);
        atlas.data.writeUInt32BE(poses.data.readUInt32BE(src),dst);
      }
    }
  }
}
// Use the same tail from the landing drawing all the way around the cycle.
// Each pair bounds one row of the old painted-in tail, relative to x=50.
const rows=(left,right)=>left.map((x,i)=>[50+x,50+right[i]]);
const landing=rows(
  [13,12,12,11,11,10,10,9,9,8,7,7,7,7,8,10,11,13,14,15,16,16,16,15,14,14,14,15,16,17,18,18,18,18,19,20,20],
  [14,14,15,16,16,17,18,19,19,19,20,21,22,23,23,23,24,25,26,26,25,24,23,22,21,21,22,23,24,23,23,22,22,23,23,23,22]);
const rising=rows(
  [11,10,10,10,9,9,9,8,8,8,7,7,7,8,9,11,13,14,16,17,17,16,16,15,15,15,16,17,19,19,18,17,17,17,16,16,17,18],
  [13,14,15,16,16,17,18,18,19,20,21,21,22,23,23,24,25,26,26,25,24,23,22,21,21,22,22,23,24,24,23,23,22,23,22,21,22,23]);
const launch=rows(
  [11,10,10,10,9,8,8,8,8,7,7,6,7,8,10,11,13,15,17,17,16,16,15,15,16,16,17,18,18,17,18,18,19,19,20,20,20],
  [13,14,15,16,17,18,18,18,19,20,21,22,23,23,24,25,25,25,24,23,22,21,21,21,22,23,23,23,24,23,22,22,22,23,23,23,23]);
const apex=rows(
  [2,2,2,2,2,3,3,3,3,3,3,3,3,5,9,11,13,14,14,13,13,13,14,15,16,17,18,19,20,20,19],
  [7,8,10,11,12,14,15,16,17,19,20,21,22,22,22,22,21,21,20,19,19,21,22,22,22,22,22,23,23,23,23]);
const descent=rows(
  [7,6,6,6,6,6,5,5,5,5,4,4,4,5,6,8,9,12,14,15,15,14,13,14,15,15,16,18,17,17,17,18,19,19,19],
  [9,10,11,12,13,14,15,17,18,18,19,21,21,22,23,24,24,23,22,21,20,20,19,20,21,22,23,23,22,22,22,22,23,23,23]);
const painted=Buffer.from(atlas.data);
const at=(frame,x,y)=>4*(atlas.width*y+144*frame+x);
const cycle=[
  [landing,33,69,16],[rising,32,69,6],[rising,29,66,-12],[launch,28,64,-30],
  [apex,32,62,-39],[descent,27,61,-31],[rising,31,68,-12],[landing,33,69,6]
];
for(const [frame,[mask,top,rootY,degrees]] of cycle.entries()){
  // Reveal the obscured fur from the opposite side of this same drawing.
  for(const [j,[l,r]] of mask.entries()){
    const y=top+j;
    for(let x=l;x<=r;x++){
      const mirror=Math.max(143-x,r+1,y>=rootY-23&&y<rootY-15?78:0);
      atlas.data.writeUInt32BE(painted.readUInt32BE(at(frame,mirror,y)),at(frame,x,y));
    }
  }
  // Inverse rotation about the rump. No scaling or changing the tail length.
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const rotated=new Map();
  for(let y=rootY-39;y<=rootY+2;y++)for(let x=32;x<=112;x++){
    const dx=x-72,dy=y-rootY;
    const u=Math.round(72+c*dx+s*dy),v=Math.round(69-s*dx+c*dy);
    const bounds=landing[v-33];
    if(!bounds||u<bounds[0]||u>bounds[1])continue;
    const rgba=painted.readUInt32BE(at(0,u,v));
    if(rgba&255)rotated.set(at(frame,x,y),rgba);
  }
  const radius=Math.max(...Array.from(rotated.keys(),index=>{
    const pixel=index/4;
    return Math.hypot(pixel%atlas.width-frame*144-72,Math.floor(pixel/atlas.width)-rootY);
  }));
  assert.ok(rotated.has(at(frame,72,rootY))&&Math.abs(radius-Math.hypot(9,36))<1);
  // Retain a continuous one-dot rim where rotation skips a diagonal pixel.
  const rim=painted.readUInt32BE(at(0,62,34));
  for(const [index,rgba] of rotated){
    const edge=[4,-4,4*atlas.width,-4*atlas.width].some(d=>!rotated.has(index+d));
    atlas.data.writeUInt32BE(edge&&((rgba>>>16)&255)>160?rim:rgba,index);
  }
}
for(let frame=0;frame<8;frame++){
  for(let y=cycle[frame][2]+3;y<104;y++){
    const start=at(frame,0,y),end=start+144*4;
    assert.ok(atlas.data.subarray(start,end).equals(painted.subarray(start,end)));
  }
}
writeFileSync('sprites/autosprite/classic/rear-walk.png',PNG.sync.write(atlas));
