import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {angles,pivots,width,height,loadSculpt,render,retouch} from './companion-camera.mjs';
import {rig,pose} from './companion-pose.mjs';
import {HAMMER} from './companion-action.mjs';

const base='sprites/companion/tripo/hammer';
const parts=rig(await loadSculpt('models/companion-tripo.glb'));
const cols=16,rows=Math.ceil(HAMMER.length*8/cols),at=HAMMER.map(f=>f.at),tips=[],insets=[];
for(const [pitch,angle] of angles.entries()){
  const sheet=new PNG({width:cols*width,height:rows*height});
  const offsets=[];
  const a=angle*Math.PI/180;
  for(const [i,bash] of HAMMER.entries()){
    const model=pose(parts,{bash,pitch});
    if(!pitch)tips.push([model.fist]);
    // Leave room above the raised fist in back views without rescaling the boss.
    let offset=0;
    for(const {xyz:v} of model)for(let k=0;k<v.length;k+=3){
      const r=Math.max(Math.abs(v[k]),Math.abs(v[k+2]),(Math.abs(v[k])+Math.abs(v[k+2]))*Math.SQRT1_2);
      offset=Math.max(offset,Math.ceil(v[k+1]*Math.cos(a)+r*Math.abs(Math.sin(a))-pivots[pitch]+3));
    }
    offsets.push(offset);
    for(let d=0;d<8;d++){
      const data=Buffer.from(retouch(render(model,angle,d,{samples:3,pivot:pivots[pitch]+offset})).buffer);
      PNG.bitblt({width,height,data},sheet,0,0,width,height,(i%2*8+d)*width,Math.floor(i/2)*height);
    }
  }
  insets.push(offsets);
  writeFileSync(base+'_'+angle+'.png',PNG.sync.write(sheet,{filterType:0,deflateStrategy:0}));
  console.log('내려찍기',angle);
}
writeFileSync(base+'.json',JSON.stringify({cols,rows,angles,pivots,at,tips,insets})+'\n');
