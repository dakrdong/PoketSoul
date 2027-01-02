import {PNG} from 'pngjs';
import meta from '../sprites/companion/gmax/gmax.json' with {type:'json'};

// The painted atlases mix camera headings and actor headings. Normalise
// once during packing, before building relief maps and fitting the guns.
// A negative column borrows the intact opposite cel, flipped about its pivot.
export function sourceColumn(name,d){
  if(name==='fell')return (8-d)%8;
  if(name==='roar'&&d===3)return -3;
  if(name==='walk'||name==='walk_m'||name==='roar'){
    if(d%2)return 8-d;
    if(name==='roar'&&d===6)return -2;
  }
  if(['idle','stun','stampede_scrape','stampede_rush','laser_fire',
      'gauntlet_r','gauntlet_raise','march_stomp','march_headbutt'].includes(name)&&d===5)return -3;
  if((name==='stampede_rush'||name==='march_stomp')&&d===7)return -1;
  return d;
}

const {w,h,cols,poses}=meta;
const count=w*h;
const offsets=[-1,1,-w,w];
function repair(pixels,name,d,ground){
  const solid=new Uint8Array(count),queue=new Int32Array(count);
  const colors=new Uint32Array(pixels.buffer,pixels.byteOffset,count);
  let top=h;
  for(let i=0;i<count;i++)if(pixels[i*4+3]>=128){
    solid[i]=1;
    if(top===h)top=Math.floor(i/w);
  }
  // Gaps left by stripping the old gun layer can run out to the sky.
  // Join the shoulders to the shell only inside the upper trunk. Leave
  // open space under the chin, between feet and outside the silhouette.
  const rear=d===3||d===5,profile=d===2||d===6;
  const raised=name==='gauntlet_raise'||name==='fell';
  for(let y=top;y<ground;y++){
    const t=(y-top)/(ground-top);
    let span=t>.20&&t<.54?18:0;
    if(name==='roar'&&(profile||rear)&&t>.13&&t<.54)span=44;
    if(raised&&t>.24&&t<.49)span=38;
    if(!span)continue;
    let prev=-w;
    for(let x=0;x<w;x++)if(solid[y*w+x]){
      if(x-prev<=span&&prev>=38&&x<w-38){
        for(let k=prev+1;k<x;k++)solid[y*w+k]=2;
      }
      prev=x;
    }
  }
  // Flood from the corners. Colour only the enclosed voids and narrow
  // seams, using adjacent ink and midtones sampled from this very cel.
  let n=1;solid[0]=3;
  for(let j=0;j<n;j++){
    const k=queue[j];
    for(const off of offsets)if(solid[k+off]===0){
      solid[k+off]=3;queue[n++]=k+off;
    }
  }
  n=0;
  for(let i=0;i<count;i++){
    if(solid[i]===1||solid[i]===3)continue;
    for(const off of offsets)if(solid[i+off]===1){
      // Borrow from behind the line art, keeping the drawn border intact.
      const k=i+off*4;
      colors[i]=colors[solid[k]===1?k:i+off];
      solid[i]=4;queue[n++]=i;break;
    }
  }
  for(let j=0;j<n;j++){
    const i=queue[j];
    for(const off of offsets){
      const k=i+off;
      if(solid[k]===0||solid[k]===2){
        solid[k]=4;colors[k]=colors[i];queue[n++]=k;
      }
    }
  }
  // The pole tips left above a few empty sockets are disconnected
  // fragments. Retain the component connected to the centre of the trunk.
  const seed=Math.floor((ground+top)*.5)*w+w/2;
  if(solid[seed]===3)throw Error('몸통 중심 확인 '+name+' '+d);
  queue[0]=seed;solid[seed]=5;n=1;
  for(let j=0;j<n;j++){
    const i=queue[j];
    for(const off of offsets){
      const k=i+off;
      if(solid[k]===1||solid[k]===4){solid[k]=5;queue[n++]=k;}
    }
  }
  let scrap=0;
  for(let i=0;i<count;i++)if(solid[i]===1||solid[i]===4){
    colors[i]=0;scrap++;
  }
  if(scrap>640)throw Error('분리된 부위 확인 '+name+' '+d);
}

export function seatShell(src,angle){
  const ground=meta.pivots[meta.angles.indexOf(angle)];
  if(!ground||src.width!==w*cols||src.height!==h*meta.rows)throw Error('거대형 시트 규격 확인');
  const out=new PNG({width:src.width,height:src.height});
  const tile=new PNG({width:w,height:h});
  for(const [name,id] of Object.entries(poses))for(let d=0;d<8;d++){
    const col=sourceColumn(name,d),from=id*8+Math.abs(col),to=id*8+d;
    PNG.bitblt(src,tile,from%cols*w,Math.floor(from/cols)*h,w,h,0,0);
    repair(tile.data,name,Math.abs(col),ground);
    if(col<0){
      const row=new Uint32Array(tile.data.buffer,tile.data.byteOffset,count);
      for(let i=0;i<count;i+=w)row.subarray(i,i+w).reverse();
    }
    PNG.bitblt(tile,out,0,0,w,h,to%cols*w,Math.floor(to/cols)*h);
  }
  return out;
}
