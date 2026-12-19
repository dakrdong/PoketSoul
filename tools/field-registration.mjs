// Fit the projected surface to the *inside* of the one-pixel ink outline.
// All distances, including the fitted controls, are in original field pixels.
import {deform,spacing,gridSize as n,left,bottom} from '../src/model-views.js';

export function raster(xyz,faces,emit){
  for(let j=0;j<faces.length;j+=3){
    const i=faces[j]*3,k=faces[j+1]*3,l=faces[j+2]*3;
    const x=xyz[i],y=xyz[i+1],u=xyz[k]-x,v=xyz[k+1]-y,r=xyz[l]-x,s=xyz[l+1]-y;
    const det=u*s-r*v;
    if(Math.abs(det)<1e-8)continue;
    const xmax=Math.max(x,xyz[k],xyz[l]),ymax=Math.max(y,xyz[k+1],xyz[l+1]);
    for(let py=Math.floor(Math.min(y,xyz[k+1],xyz[l+1]))+.5;py<=ymax;py++)
      for(let px=Math.floor(Math.min(x,xyz[k],xyz[l]))+.5;px<=xmax;px++){
        const b=((px-x)*s-(py-y)*r)/det,c=((py-y)*u-(px-x)*v)/det;
        if(b>=-1e-6 && c>=-1e-6 && b+c<=1.000001)emit(px,py,j,1-b-c,b,c);
      }
  }
}

const size=96,area=size*size;
export const index=(x,y)=>(Math.floor(y)+18)*size+Math.floor(x)+48;
export function surfaceDepth(xyz,faces){
  const z=new Float32Array(area).fill(-100);
  raster(xyz,faces,(x,y,j,a,b,c)=>{
    const k=index(x,y);
    z[k]=Math.max(z[k],xyz[3*faces[j]+2]*a+xyz[3*faces[j+1]+2]*b+xyz[3*faces[j+2]+2]*c);
  });
  return z;
}
const neighbors=[1,-1,size,-size];
function outline(inside){
  const p=[];
  inside.forEach((on,k)=>{
    if(on && neighbors.some(d=>!inside[k+d]))p.push([k%size-47.5,Math.floor(k/size)-17.5]);
  });
  return p;
}
function closest(points,x,y){
  let best=Infinity,hit;
  for(const p of points){
    const d=(p[0]-x)**2+(p[1]-y)**2;
    if(d<best){best=d;hit=p;}
  }
  return hit;
}

export function fit(xyz,faces,pixel){
  const mask=Uint8Array.from({length:area},(_,k)=>Number(!!pixel(k%size-47.5,Math.floor(k/size)-17.5)));
  const inner=mask.map((v,i)=>v && neighbors.every(d=>mask[i+d]));
  const target=outline(inner);
  // Take the bounding box of the posed mesh, including the feet. A high
  // camera can put their projected positions well below the rig origin.
  const frame=[];
  for(let k=0;k<2;k++){
    const src=xyz.filter((v,i)=>i%3===k),dst=target.map(p=>p[k]);
    const low=Math.min(...src),high=Math.max(...src);
    const lo=Math.min(...dst)-.5,hi=Math.max(...dst)+.5;
    frame[k]=Math.max(.81,Math.min(1.24,(hi-lo)/(high-low)));
    frame[k+2]=lo-low*frame[k];
  }
  const grid=new Float32Array(n*n*2);
  let initial,best=0,result;
  for(const radius of [10,9,8,7,6,5,4,3.6,3.2,3,2.8,2.6,2.4,2.2,2]){
    const current=deform(xyz,grid,frame);
    const depth=surfaceDepth(current,faces),source=outline(depth.map(v=>Number(v>-100)));
    let and=0,or=0;
    for(let i=0;i<area;i++){
      if(inner[i] && depth[i]>-100)and++;
      if(inner[i] || depth[i]>-100)or++;
    }
    const overlap=and/or;
    initial??=overlap;
    if(overlap>best){best=overlap;result=grid.slice();}
    // Symmetric closest-contour correspondences. Wide kernels align the
    // whole skull first. Fine kernels then pull the ear and tail tips in.
    const disp=new Float32Array(n*n*3);
    function add([x,y],[u,v]){
      const cx=(x-left)/spacing,cy=(y-bottom)/spacing;
      const reach=Math.ceil(radius*2/spacing);
      const trust=Math.min(1,radius/Math.max(1,Math.hypot(x-u,y-v)));
      for(let j=Math.max(0,Math.floor(cy)-reach);j<=Math.min(n-1,cy+reach);j++)
        for(let i=Math.max(0,Math.floor(cx)-reach);i<=Math.min(n-1,cx+reach);i++){
          const d=((i-cx)**2+(j-cy)**2)*spacing**2/(4*radius*radius);
          if(d>=1)continue;
          const w=(1-d)**3*trust,k=(j*n+i)*3;
          disp[k]+=(u-x)*w;disp[k+1]+=(v-y)*w;disp[k+2]+=w;
        }
    }
    for(const p of source)add(p,closest(target,...p));
    for(const p of target)add(closest(source,...p),p);
    const update=grid.slice();
    for(let j=0;j<n*n;j++){
      for(let c=0;c<2;c++){
        const i=2*j+c;
        update[i]+=.81*disp[3*j+c]/(disp[3*j+2]+.65);
      }
    }
    // Smooth and bound the local slope to avoid folding the surface.
    for(let k=0;k<3;k++){
      for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++)for(let c=0;c<2;c++){
        const m=2*(j*n+i)+c;
        const adjacent=[update[m-2],update[m+2],update[m-2*n],update[m+2*n]];
        const mean=adjacent.reduce((s,x)=>s+x,0)*.25;
        const slope=Math.max(...adjacent.map(x=>Math.abs(update[m]-x)));
        update[m]+=(slope>1.15 ? .74 : .08)*(mean-update[m]);
      }
    }
    grid.set(update);
  }
  return {frame,initial,best,grid:Int8Array.from(result,x=>Math.round(Math.max(-127,Math.min(127,x*12))))};
}
