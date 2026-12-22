// Combine the existing walk with the elevated barrels. Split the exposure at
// every shot so neither a short recoil nor a foot plant resets the other.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {blastoiseScore,compileScore,marchAt} from '../../src/boss-patterns.js';
import {angles,pivots,width,height,loadSculpt,render,retouch} from './companion-camera.mjs';
import {rig,pose} from './companion-pose.mjs';
import {raiseCannons} from './companion-cannon.mjs';

const base='sprites/companion/tripo/march';
const {march,markers}=compileScore(blastoiseScore).range.move;
const parts=rig(await loadSculpt('models/companion-tripo.glb'));
const ports=[{xyz:new Float32Array([-79.5,156.5,24,79.5,156.5,24]),weights:new Float32Array(8)}];

function feet(t){
  const {phase,distance}=marchAt(march,t);
  const step=Math.min(3,Math.floor(phase)),u=phase-step;
  const before=Math.max(0,step-1),after=Math.min(3,step+1);
  const swing=before+(after-before)*u*u*(3-2*u);
  const offset=anchor=>(anchor*march.stride-distance)*45;
  return {phase,right:offset(step%2?swing:step),left:offset(step%2?step:swing)};
}

const frames=[];
function segment(start,end,row){
  const count=Math.max(1,Math.round((end-start)/.07));
  const dt=(end-start)/count;
  for(let i=0;i<count;i++){
    const at=start+i*dt;
    frames.push({at,row,stance:feet(at+dt/2)});
  }
}
let from=march.start;
for(const shot of markers.filter(m=>m.event==='lob')){
  segment(from,shot.at,1);
  from=shot.at+march.recoil;
  segment(shot.at,from,2+shot.i%2);
}
if(from<march.end-1e-8)segment(from,march.end,1);

const cols=16,rows=Math.ceil(frames.length/2);
if(rows*height>4096)throw Error('보행 시트 높이 초과');
const draw=(parts,{row,stance},pitch)=>raiseCannons(pose(parts,{pitch,march:stance}),row);
const tips=frames.map(frame=>{
  const [a,b,c,d,e,f]=Array.from(draw(ports,frame,1)[0].xyz,n=>Math.round(n*100)/100);
  return [[a,b,c],[d,e,f]];
});
const at=frames.map(f=>f.at);
writeFileSync(base+'.json',JSON.stringify({cols,rows,angles,pivots,at,tips})+'\n');
for(const [pitch,angle] of angles.entries()){
  const sheet=new PNG({width:cols*width,height:rows*height});
  for(const [i,frame] of frames.entries()){
    const raised=draw(parts,frame,pitch);
    for(let d=0;d<8;d++){
      const data=Buffer.from(retouch(render(raised,angle,d,{samples:3,pivot:pivots[pitch]})).buffer);
      PNG.bitblt({width,height,data},sheet,0,0,width,height,(d+i%2*8)*width,Math.floor(i/2)*height);
    }
  }
  writeFileSync(base+'_'+angle+'.png',PNG.sync.write(sheet,{filterType:0,deflateStrategy:0}));
  console.log('보행 중 곡사',angle,frames.length*8,'칸');
}
