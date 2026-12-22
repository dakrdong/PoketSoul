import {PNG} from 'pngjs';
import {readFileSync,writeFileSync} from 'node:fs';
import {powers} from '../src/power.js';

const load=file=>PNG.sync.read(readFileSync(file));
const raw='raw/pikachu/power/agy/';
const base='sprites/autosprite/';
const angles=[-30,0,30,60],w=144,h=104;
const idle=['direct/idle_m30','idle','direct/idle_p30','direct/idle_p60'].map(n=>load(base+n+'.png'));
const read=(a,x,y)=>a.data.readUInt32BE((y*a.width+x)*4);
function cut(a,l,t,width,height){
  const seen=new Uint8Array(width*height);
  let main=[];
  for(let i=0;i<seen.length;i++){
    if(seen[i])continue;
    const q=[i],region=[];
    while(q.length){
      const k=q.pop();
      if(seen[k])continue;
      seen[k]=1;
      const x=k%width,y=Math.floor(k/width);
      if((read(a,l+x,t+y)&255)<128)continue;
      region.push(k);
      if(x)q.push(k-1);
      if(y)q.push(k-width);
      if(x+1<width)q.push(k+1);
      if(y+1<height)q.push(k+width);
    }
    if(region.length>main.length)main=region;
  }
  if(main.length<350)throw Error('Missing cel '+[l,t,main.length]);
  const xs=main.map(k=>k%width),ys=main.map(k=>Math.floor(k/width));
  const keep=new Set(main);
  return {size:main.length,x:xs.reduce((a,b)=>a+b)/main.length,y:Math.max(...ys)+1,

    pixel(x,y){return x>=0&&x<width&&keep.has(y*width+x)?read(a,x+l,y+t):0;}};
}
const refs=idle.map(a=>Array.from({length:8},(_,d)=>{
  const slot=56*d;
  return cut(a,slot%16*w,Math.floor(slot/16)*h,w,h);
}));
// The long tail is rendered as an articulated layer during the spin.
// Tag the resting tail in the atlas so the unlit review and G toggle
// can still display the full original cel. Values are relative to
// the hip in the four rows of AGY sheet 24 (left and right mirrored).
const tailSeams=[
  [14,12,10,12,10,12,10,11],
  [15,12,11,16,11,16,12,11],
  [14,12,10,12,10,12,10,10],
  [14,13,10,11,10,11,10,11]
];
function restingTail(x,y,j,d){
  const side=d<4?72-x:x-71;
  if(side>24)return true;
  const top=j===3?[30,36,39,53,60,52,40,43][d]:[43,45,42,43,46,43,42,45][d];
  const bottom=j===3?[57,65,67,76,82,76,67,65][d]:72;
  if(y<top||y>bottom)return false;
  if(j===3&&d===0&&y>48)return side>=15;
  if(d===0&&j<3&&y>61)return side>=11;
  return side>=tailSeams[j][d]&&(y>63||d!==0||side>=16);
}
function split(a,id){
  if(!a.data.some((v,i)=>i%4===3&&!v))throw Error('Missing native transparency');
  return angles.map((_,j)=>refs[j].map((ref,d)=>{
    // The kneeling turnaround was drawn counter-clockwise. Reorder views,
    // without mirroring the weight-bearing arm and knee.
    const col=id===29?(8-d)%8:d;
    const x=Math.round(col*a.width/8),y=Math.round(j*a.height/4);
    const cel=cut(a,x,y,Math.round((col+1)*a.width/8)-x,Math.round((j+1)*a.height/4)-y);
    // Match the ink area in the same view. Adjust for nearest-neighbour
    // rounding without stretching either axis or warping individual limbs.
    let scale=Math.sqrt(ref.size/cel.size),error=Infinity,best;
    for(let trial=0;trial<4;trial++){
      let n=0;
      for(let v=0;v<h;v++)for(let u=0;u<w;u++){
        if(cel.pixel(Math.floor(cel.x+(u+.5-ref.x)/scale),Math.floor(cel.y+(v+.5-ref.y)/scale)))n++;
      }
      if(Math.abs(n-ref.size)<error){best=scale;error=Math.abs(n-ref.size);}
      if(error<ref.size*.01)break;
      scale*=Math.sqrt(ref.size/n);
    }
    scale=best;
    // Preserve the forward shift of the shoulders on the two lunging
    // cels. The centred idle silhouette otherwise pulls the torso back.
    const lean=(id===25||id===26)?Math.round(5*Math.sin(d*Math.PI/4)):0;
    const dst=new PNG({width:w,height:h});
    for(let v=0;v<h;v++)for(let u=0;u<w;u++){
      const px=Math.floor(cel.x+(u+.5-ref.x-lean)/scale),py=Math.floor(cel.y+(v+.5-ref.y)/scale);
      const color=cel.pixel(px,py);
      if(color){
        const alpha=id===24&&restingTail(u,v,j,d)?192:255;
        dst.data.writeUInt32BE(((color&0xffffff00)|alpha)>>>0,(v*w+u)*4);
      }
    }
    return dst;
  }));
}
const cells=new Map();
function get(i){
  if(!cells.has(i))cells.set(i,split(load(raw+String(i).padStart(2,'0')+'.png'),i));
  return cells.get(i);
}
if(process.argv.length>2){
 const ids=process.argv.slice(2).map(Number);
 const out=new PNG({width:8*96,height:ids.length*96});
 ids.forEach((id,y)=>get(id)[Number(process.env.ROW??1)].forEach((a,x)=>PNG.bitblt(a,out,24,6,96,96,x*96,y*96)));
 writeFileSync('artifacts/power/check.png',PNG.sync.write(out));
}
else{
  for(const [name,{cels}] of Object.entries(powers)){
    for(const [j,angle] of angles.entries()){
      const out=new PNG({width:w*8,height:h*cels.length});
      cels.forEach(([,id,turn=0],i)=>{
        for(let d=0;d<8;d++)PNG.bitblt(get(id)[j][(8+d+turn)%8],out,0,0,w,h,d*w,i*h);
      });
      writeFileSync(base+'power/'+name+'_'+angle+'.png',PNG.sync.write(out));
    }
  }
}

// Isolate just the reaching paw and bolt from the AGY cels for the sweep
// echoes. The rest of the character must never appear on those trails.
if(process.argv.length===2){
  for(const [part,id,dir,x,y,width,height] of [
    ['paw','04',0,103,92,18,21],
    ['tail','24',2,11,75,50,54]
  ]){
    const a=load(raw+id+'.png');
    if(a.width!==1344||a.height!==756)throw Error('Update crop for '+part);
    const region=new PNG({width,height});
    PNG.bitblt(a,region,dir*168+x,189+y,width,height,0,0);
    writeFileSync(base+'power/'+part+'.png',PNG.sync.write(region));
  }
}
