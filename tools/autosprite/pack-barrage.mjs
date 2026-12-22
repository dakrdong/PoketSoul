// Use the existing AGY shoulder cells and lift the two barrels independently.
import {readFileSync,writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {angles,pivots,width,height,loadSculpt,render,retouch} from './companion-camera.mjs';
import {SHOULDER} from './companion-action.mjs';
import {lift,raiseCannons} from './companion-cannon.mjs';
import {rig,pose} from './companion-pose.mjs';

const base='sprites/companion/tripo/';
const source=PNG.sync.read(readFileSync(base+'atlas.png'));
const meta=JSON.parse(readFileSync(base+'atlas.json'));
const parts=rig(await loadSculpt('models/companion-tripo.glb'));
const tips=Array.from({length:4},(_,row)=>[-1,1].map(side=>
  lift(side*79.5,156.5,24,0,row).map(n=>Math.round(n*100)/100)));
// Interpolate joint coordinates, never the finished pixels. Push off with
// the rear foot, step under the advancing shell, then brace the lead foot.
function between(index,u,front,back){
  const a=SHOULDER[index],b=SHOULDER[index+1];
  const pose={...a,front,back};
  for(const k in pose)if(typeof a[k]==='number')pose[k]=a[k]+(b[k]-a[k])*u;
  return pose;
}
const travel=[
  between(3,.28,[13,6,-5],[-17,1,14]),
  between(3,.55,[9,0,0],[-7,8,-4]),
  between(3,.72,[-4,0,6],[14,6,-4]),
  between(3,.8,[-12,2,8],[11,0,0]),
  between(3,.92,[2,9,-6],[-4,0,4]),
  between(4,.52,[14,4,-4],[-17,0,14])
];
const cols=16,offset=tips.length+meta.shoulderCount,rows=(offset+travel.length)/2;
const rush=[7,offset,offset+1,offset+2,offset+3,offset+4,8,offset+5];
writeFileSync(base+'barrage.json',JSON.stringify({cols,rows,tips,angles,pivots,rush})+'\n');
for(const [pitch,angle] of angles.entries()){
  const sheet=new PNG({width:cols*width,height:rows*height});
  for(let i=0;i<offset+travel.length;i++){
    const partsAtRest=i<4?pose(parts,{pitch}):i>=offset?pose(parts,{pitch,bash:travel[i-offset]}):null;
    if(i<4)raiseCannons(partsAtRest,i);
    for(let d=0;d<8;d++){
      const x=(d+i%2*8)*width,y=Math.floor(i/2)*height;
      if(!partsAtRest)PNG.bitblt(source,sheet,(pitch*8+d)*width,(i-4+meta.shoulderRow)*height,width,height,x,y);
      else{
        const data=Buffer.from(retouch(render(partsAtRest,angle,d,{samples:3,pivot:pivots[pitch]})).buffer);
        PNG.bitblt({width,height,data},sheet,0,0,width,height,x,y);
      }
    }
  }
  writeFileSync(base+'barrage_'+angle+'.png',PNG.sync.write(sheet,{filterType:0,deflateStrategy:0}));
  console.log('완료',angle);
}
