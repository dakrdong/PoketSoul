// The water attack uses the same mesh, skin weights, camera and palette as look_*.
import {writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {angles,pivots,width,height,loadSculpt,render,retouch} from './companion-camera.mjs';
import {rig,pose} from './companion-pose.mjs';

const parts=rig(await loadSculpt('models/companion-tripo.glb'));
const views=[-54,-27,0,27,54];
const poses=[[.25,0],[.55,0],[.8,0],[1,0],[.86,1],[.64,.45]];
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const rad=Math.PI/180;
// Brace both feet, lower the centre, spread the claws and pivot the barrels
// forward in their sockets. Recoil travels back through the shoulders.
function brace(x,y,z,arm,head,load,kick){
  const side=Math.sign(x),upper=ease((y-32)/72),body=ease((y-9)/43);
  const barrel=ease((y-128)/16)*ease((Math.abs(x)-47)/13)*ease((z+9)/14);
  if(barrel){
    const u=Math.abs(x)-59,v=y-134,w=z-3;
    const tilt=rad*(38*load-8*kick)*barrel,turn=rad*24*load*barrel;
    const f=w*Math.cos(tilt)+v*Math.sin(tilt);
    y=134+v*Math.cos(tilt)-w*Math.sin(tilt);
    x=side*(59+u*Math.cos(turn)-f*Math.sin(turn));
    z=3+u*Math.sin(turn)+f*Math.cos(turn)-kick*barrel*5;
  }
  const lean=(load*10-kick*14)*upper*rad;
  const h=y-55;
  y=55+h*Math.cos(lean)-z*Math.sin(lean)-body*(load*11+kick*3);
  z=z*Math.cos(lean)+h*Math.sin(lean)-body*kick*6;
  const reach=arm*ease((125-y)/60);
  x+=side*reach*(load*9+kick*5);
  y+=reach*(load*13+kick*6)-head*load*5;
  z+=reach*(load*10-kick*9);
  return [x,y,z];
}
const tips=[[0,0],...poses].map(([load,kick])=>[-1,1].map(side=>
  brace(side*79.5,156.5,24,0,0,load,kick).map(v=>Math.round(v*100)/100)));
const cols=16,rows=poses.length*views.length/2;
const path='sprites/companion/tripo/water';
writeFileSync(path+'.json',JSON.stringify({cols,rows,views,angles,pivots,tips})+'\n');
for(const [pitch,angle] of angles.entries()){
  const sheet=new PNG({width:cols*width,height:rows*height});
  for(const [n,[load,kick]] of poses.entries())for(const [v,look] of views.entries()){
    const frame=pose(parts,{pitch,look});
    for(const {xyz,weights} of frame){
      for(let i=0,k=0;i<xyz.length;i+=3,k+=4){
        const a=brace(xyz[i],xyz[i+1],xyz[i+2],weights[k+1],weights[k],load,kick);
        xyz.set(a,i);
      }
    }
    for(let d=0;d<8;d++){
      const cell=(n*views.length+v)*8+d;
      const pixels=retouch(render(frame,angle,d,{samples:3,pivot:pivots[pitch]}));
      PNG.bitblt({width,height,data:Buffer.from(pixels.buffer)},sheet,
        0,0,width,height,cell%cols*width,Math.floor(cell/cols)*height);
    }
  }
  writeFileSync(path+'_'+angle+'.png',PNG.sync.write(sheet,{filterType:0,deflateStrategy:0}));
  console.log('완료',angle);
}
