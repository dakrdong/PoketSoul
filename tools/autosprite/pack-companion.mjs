import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {angles,pivots,width as w,height as h,loadSculpt,render,retouch,ink} from './companion-camera.mjs';
import {rig,pose} from './companion-pose.mjs';
import {IMPACT,SHOULDER,ROOT_DOTS} from './companion-action.mjs';

const folder='sprites/companion/tripo/',preview='artifacts/companion/';
for(const dir of [folder,preview])mkdirSync(dir,{recursive:true});
const model='models/companion-tripo.glb',parts=rig(await loadSculpt(model));
const directions=['down','southeast','right','northeast','up','northwest','left','southwest'];
const cols=directions.length,columns=cols*angles.length,walkCount=16;
const shoulderRow=1+walkCount,lookLeftRow=shoulderRow+SHOULDER.length,lookRightRow=lookLeftRow+1;
const rows=lookRightRow+1,ground=pivots[1]+1,dotsPerUnit=45;
assert.ok(columns*w<=8192&&rows*h<=8192);
const atlas=new PNG({width:columns*w,height:rows*h});
const raw=new PNG({width:w*cols*2,height:h*angles.length*2});
const idle=new PNG({width:w*cols,height:h*angles.length});
const image=(pixels,width=w,height=h)=>({width,height,data:Buffer.from(pixels.buffer)});
const save=(name,png)=>writeFileSync(name,PNG.sync.write(png,{filterType:0,deflateLevel:8,deflateStrategy:0}));
const poses=[{},...Array.from({length:walkCount},(_,i)=>({gait:i+1})),
  ...SHOULDER.map(bash=>({bash})),{look:-45},{look:45}];
let totalMs=0;
const frames=SHOULDER.map(({name,ms},i)=>{
  const frame={name,ms,row:shoulderRow+i,startMs:totalMs,
    advanceStart:(ROOT_DOTS[i-1]||0)/dotsPerUnit,advanceEnd:ROOT_DOTS[i]/dotsPerUnit};
  if(i===IMPACT)frame.events=['footfall','impact'];
  if(i===3)frame.events=['pushOff'];
  totalMs+=ms;
  return frame;
});
const data={model,image:'atlas.png',w,h,ground,rows,columns,pitch:angles,directionsPerPitch:cols,
  contactInset:pivots.map(y=>pivots[1]-y),directions,dotsPerUnit,idleRow:0,walkRow:1,walkCount,
  shoulderRow,shoulderCount:SHOULDER.length,lookLeftRow,lookRightRow,lookYaw:[-45,45],
  walk:{fps:16,loop:true},shoulder:{totalMs,loop:false,footfalls:1,contactFrame:IMPACT,
    contactRow:shoulderRow+IMPACT,leadShoulder:'right',root:{distance:ROOT_DOTS.at(-1)/dotsPerUnit},frames}};
const checks=[];
for(const [tier,angle] of angles.entries()){
  for(const [row,opts] of poses.entries()){
    const posed=pose(parts,{pitch:tier,...opts});
    for(let d=0;d<cols;d++){
      if(row===0){
        // Untouched model, exact orthographic view. The ground correction
        // and facial adjustment belong only to the in-game final drawings.
        const shot=render(parts,angle,d,{samples:2,pivot:tier?pivots[tier]:201,grounded:false});
        PNG.bitblt(image(shot.rgba,shot.w,shot.h),raw,0,0,shot.w,shot.h,d*shot.w,tier*shot.h);
      }
      const frame=render(posed,angle,d,{samples:3,pivot:pivots[tier]});
      const pixels=retouch(frame);
      const col=tier*cols+d;
      const cell=image(pixels);
      if(row===0)PNG.bitblt(cell,idle,0,0,w,h,d*w,tier*h);
      PNG.bitblt(cell,atlas,0,0,w,h,col*w,row*h);
      let left=w,right=0,top=h,bottom=0,count=0,shell=0;
      for(let i=0;i<pixels.length;i++)if(pixels[i]){
        const x=i%w,y=Math.floor(i/w);
        left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);count++;
        if(pixels[i]===ink[10]||pixels[i]===ink[11]||pixels[i]===ink[12])shell++;
      }
      assert.ok(left>0&&top>0&&right<w-1&&bottom<h-1&&count>11000,'셀 경계 '+[tier,d,row]);
      if(tier===1&&d===0&&row===0)assert.deepEqual([bottom-top+1,bottom+1],[180,ground]);
      checks.push({tier,d,row,left,top,right,bottom,count,shell});
    }
  }
  console.log(angle,checks.length);
}
assert.equal(checks.length,columns*rows);
writeFileSync(preview+'cells.json',JSON.stringify(checks));
save(folder+'idle.png',idle);
save('raw/companion/tripo-views.png',raw);
save(folder+'atlas.png',atlas);
writeFileSync(folder+'atlas.json',JSON.stringify(data,null,2)+'\n');
console.log('총',checks.length,'칸',atlas.width,atlas.height);
