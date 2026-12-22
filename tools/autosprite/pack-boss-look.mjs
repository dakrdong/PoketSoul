// Reuse the companion rig and palette. Only the neck weight changes between rows.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {angles,pivots,width,height,loadSculpt,render,retouch} from './companion-camera.mjs';
import {rig,pose} from './companion-pose.mjs';
import {headSteps,headDegrees} from '../../src/companion-look.js';

const parts=rig(await loadSculpt('models/companion-tripo.glb'));
for(const [pitch,angle] of angles.entries()){
  const sheet=new PNG({width:8*width,height:(2*headSteps+1)*height});
  for(let i=-headSteps;i<=headSteps;i++){
    const frame=pose(parts,{pitch,look:i*headDegrees});
    for(let d=0;d<8;d++){
      const pixels=retouch(render(frame,angle,d,{samples:3,pivot:pivots[pitch]}));
      PNG.bitblt({width,height,data:Buffer.from(pixels.buffer)},sheet,
        0,0,width,height,d*width,(i+headSteps)*height);
    }
  }
  const file='sprites/companion/tripo/look_'+angle+'.png';
  writeFileSync(file,PNG.sync.write(sheet,{filterType:0,deflateStrategy:0}));
  console.log(file);
}
