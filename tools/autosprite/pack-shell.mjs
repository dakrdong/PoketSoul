import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {angles,pivots,width,height,loadSculpt,render,retouch} from './companion-camera.mjs';
import {rig} from './companion-pose.mjs';
import {frames as shellFrames} from './shell-action.mjs';
import {frames as hydroFrames,turn} from './hydro-action.mjs';
import {frames as ironFrames} from './iron-action.mjs';
import {frames as surfFrames} from './surf-action.mjs';
import {frames as boxingFrames,split,shoulderStart} from './boxing-action.mjs';
import {shellPose} from './companion-shell.mjs';

const hydro=process.argv.includes('--hydro');
const iron=process.argv.includes('--iron');
const surf=process.argv.includes('--surf');
const boxing=process.argv.includes('--boxing');
const frames=boxing?boxingFrames:surf?surfFrames:iron?ironFrames:hydro?hydroFrames:shellFrames;
const base='sprites/companion/tripo/'+(boxing?'boxing':surf?'surf':iron?'iron':hydro?'hydro':'shell');
const parts=rig(await loadSculpt('models/companion-tripo.glb'));
const cols=16,rows=15,capacity=cols*rows/8,at=frames.map(f=>f.at),tips=[],insets=[];
const pages=boxing?[0,1,2]:hydro||iron||surf?[0]:[0,1];
if(at.length>capacity*pages.length)throw Error('공격 시트 용량 초과');

// Keep dot scale invariant. Shift the camera pivot inside the cel, then
// cancel the shift on the billboard and on its emitter coordinates.
function offset(model,pitch){
  const angle=angles[pitch]*Math.PI/180;
  let top=Infinity,bottom=-Infinity;
  for(const {xyz} of model)for(let i=0;i<xyz.length;i+=3){
    const y=xyz[i+1],x=Math.abs(xyz[i]),z=Math.abs(xyz[i+2]);
    const depth=Math.max(x,z,(x+z)*Math.SQRT1_2);
    const dy=depth*Math.abs(Math.sin(angle))*(angle<0?Math.min(1,y/155):1);
    const line=pivots[pitch]-y*Math.cos(angle);
    top=Math.min(top,line-dy);
    bottom=Math.max(bottom,line+dy);
  }
  const d=bottom-top>height-8?Math.round((height-top-bottom)/2):
    Math.max(Math.ceil(4-top),Math.min(0,Math.floor(height-4-bottom)));
  if(!Number.isFinite(d)||top+d<2||bottom+d>height-2)throw Error('셀 경계 초과 '+[top,bottom]);
  return d;
}

const only=process.argv.find(s=>s.startsWith('--page='))?.split('=')[1];
if(only&&!pages.includes(Number(only)))throw Error('페이지 번호를 확인하세요.');
for(const [pitch,angle] of angles.entries()){
  const offsets=[];
  for(const page of pages){
    const sheet=only&&page!==Number(only)?null:new PNG({width:cols*width,height:rows*height});
    for(let j=0;j<capacity;j++){
      const i=page*capacity+j;
      if(!frames[i])break;
      const model=shellPose(parts,frames[i],pitch);
      if(pitch===1)tips.push(model.tips);
      const shift=offset(model,pitch);
      offsets.push(shift);
      if(!sheet)continue;
      for(let d=0;d<8;d++){
        const data=Buffer.from(retouch(render(model,angle,d,{samples:3,pivot:pivots[pitch]+shift})).buffer);
        PNG.bitblt({width,height,data},sheet,0,0,width,height,(j%2*8+d)*width,Math.floor(j/2)*height);
      }
    }
    if(!sheet)continue;
    writeFileSync(base+(pages.length===1?'':page)+'_'+angle+'.png',PNG.sync.write(sheet,{filterType:0,deflateStrategy:0}));
    console.log(boxing?'권투':surf?'파도타기':iron?'철벽 반격':hydro?'쌍포 봉쇄':'등껍질 회전',angle,page);
  }
  insets.push(offsets);
}
writeFileSync(base+'.json',JSON.stringify({cols,rows,angles,pivots,at,tips,insets,turn:hydro?turn:undefined,
  ...(boxing?{split,shoulderStart}:{})})+'\n');
