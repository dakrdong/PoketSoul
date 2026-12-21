// Orthographic sprite camera. Work in the same units as the game art,
// with the forward axis along Z, and the pivot between the feet.
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {Box3,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {PNG} from 'pngjs';
export const width=256,height=264,angles=[-30,0,30,60];
export async function loadSculpt(path){
  const raw=readFileSync(path);
  const gltf=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async blob=>{
    let bytes=Buffer.from(await blob.arrayBuffer());
    if(bytes[0]!==137)bytes=execFileSync('ffmpeg',['-loglevel','error','-i','pipe:0','-vcodec','png','-f','image2pipe','pipe:1'],{input:bytes,maxBuffer:80e6});
    return PNG.sync.read(bytes);
  };
  const {scene}=await gltf.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
  scene.updateMatrixWorld(true);
  const box=new Box3().setFromObject(scene,true),c=box.getCenter(new Vector3());
  const scale=178/(box.max.y-box.min.y);
  const parts=[];
  scene.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    if(!geo.attributes.normal)geo.computeVertexNormals();
    const {position:p,uv,normal}=geo.attributes;
    const count=p.count;
    const xyz=new Float32Array(3*count),n=xyz.slice(),st=new Float32Array(2*count);
    for(let i=0;i<count;i++){
      xyz[i*3]=-(p.getZ(i)-c.z)*scale;
      xyz[i*3+1]=(p.getY(i)-box.min.y)*scale;
      xyz[i*3+2]=(p.getX(i)-c.x)*scale;
      n[3*i]=-normal.getZ(i);n[3*i+1]=normal.getY(i);n[3*i+2]=normal.getX(i);
      st[2*i]=uv.getX(i);st[2*i+1]=uv.getY(i);
    }
    const tex=mesh.material.map.image;
    parts.push({xyz,n,st,indices:geo.index?.array||Uint32Array.from({length:count},(_,i)=>i),tex});
  });
  return parts;
}

export function render(parts,angle,d,{samples=2,pivot=202,zoom=1,grounded=true}={}){
  const w=width*samples,h=height*samples,size=w*h,scale=samples*zoom;
  const a=d*Math.PI/4,p=angle*Math.PI/180;
  const C=Math.cos(a),S=Math.sin(a),c=Math.cos(p),s=Math.sin(p);
  const depth=new Float32Array(size).fill(-1e5);
  const rgba=new Uint32Array(size),light=new Float32Array(size);
  for(const {xyz,n,st,indices,tex} of parts){
    const vertex=xyz.length/3;
    const X=new Float32Array(vertex),Y=X.slice(),Z=X.slice(),L=X.slice();
    for(let i=0;i<vertex;i++){
      const j=3*i,x=xyz[j],y=xyz[j+1],z=xyz[j+2],v=z*C-x*S;
      X[i]=w*.5+(x*C+z*S)*scale;
      // The game's negative orbit stops at the ground. Flatten the depth
      // contribution below the waist so soles never turn toward the viewer.
      const floor=grounded&&angle<0?Math.min(1,Math.max(0,y/155)):1;
      Y[i]=pivot*samples+(v*s*floor-y*c)*scale;
      Z[i]=v*c+y*s;
      const nx=n[j]*C+n[j+2]*S,nz=n[j+2]*C-n[j]*S;
      L[i]=-.36*nx+.72*(n[j+1]*c-nz*s)+.59*(nz*c+n[j+1]*s);
    }
    const colors=new Uint32Array(tex.data.buffer,tex.data.byteOffset,tex.width*tex.height);
    for(let k=0;k<indices.length;k+=3){
      const i=indices[k],j=indices[k+1],l=indices[k+2],x=X[i],y=Y[i];
      const ax=X[j]-x,ay=Y[j]-y,bx=X[l]-x,by=Y[l]-y,det=ax*by-bx*ay;
      if(Math.abs(det)<1e-7)continue;
      const x0=Math.max(0,Math.ceil(Math.min(x,X[j],X[l])-.5));
      const y0=Math.max(0,Math.ceil(Math.min(y,Y[j],Y[l])-.5));
      const x1=Math.min(w-1,Math.floor(Math.max(x,X[j],X[l])-.5));
      const y1=Math.min(h-1,Math.floor(Math.max(y,Y[j],Y[l])-.5));
      for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
        const du=u+.5-x,dv=v+.5-y;
        const t=(du*by-dv*bx)/det,r=(dv*ax-du*ay)/det,q=1-r-t;
        if(t<-.00001||r<-.00001||q<-.00001)continue;
        const index=v*w+u,z=q*Z[i]+t*Z[j]+r*Z[l];
        if(z<=depth[index])continue;
        const tx=st[2*i]*q+st[2*j]*t+st[2*l]*r,ty=st[2*i+1]*q+st[2*j+1]*t+st[2*l+1]*r;
        const col=Math.floor((tx-Math.floor(tx))*tex.width),row=Math.floor((ty-Math.floor(ty))*tex.height);
        rgba[index]=colors[row*tex.width+col]|0xff000000;
        light[index]=L[i]*q+L[j]*t+L[l]*r;
        depth[index]=z;
      }
    }
  }
  return {rgba,light,depth,w,h,samples};
}

// The same stepped palette as the companion turnaround. Opaque pixels
// plus transparent clear. Keep highlights on teeth, claws and eyes.
export const ink=['000000','172031','293653','37507a','4d6a96','6489bb','7aa2ce','a5c6e0',
  '412d25','60412f','815538','a5734e','c99965','ad8e64','d4b888','efd59d','ffe6af',
  '535c65','849096','abb8ba','d6dfd9','fff8df'].map((v,i)=>i?parseInt('ff'+v.slice(4)+v.slice(2,4)+v.slice(0,2),16):0);
export const pivots=[220,220,201,174];
function pigment(r,g,b,l){
  const k=(r+g+b)/3;
  if(k<44)return 1;
  if(b-r>13&&b-g>6){
    const z=.55*g+.45*b+21*(l-.5);
    return z<65?2:z<92?3:z<132?4:z<162?5:z<202?6:7;
  }
  if(r-b>25&&r-g>8){
    if(g-b>r-g*1.04&&r>167||r>211){
      const z=.44*r+.56*g+17*(l-.5);
      return z<164?13:z<200?14:z<236?15:16;
    }
    const z=.68*r+.32*g+22*(l-.5);
    return z<80?8:z<101?9:z<131?10:z<171?11:12;
  }
  const v=k+24*(l-.6);
  return v<71?1:v<107?17:v<156?18:v<201?19:v<240?20:21;
}
export function retouch({rgba,w,depth,light,samples:s}){
  const n=width*height,plane=new Uint8Array(n),z=new Float32Array(n),out=new Uint32Array(n);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    let count=0,r=0,g=0,b=0,l=0,high=-1e5,dark=0,glint=0;
    for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++){
      const j=(s*y+dy)*w+s*x+dx,c=rgba[j];
      if(!c)continue;
      const red=c&255,green=c>>8&255,blue=c>>16&255;
      r+=red;g+=green;b+=blue;l+=light[j];
      if(red+green+blue<195)dark++;
      if(red+green+blue>735)glint++;
      high=Math.max(high,depth[j]);count++;
    }
    z[i]=high;
    if(count<s*s*.46)continue;
    plane[i]=dark>=count*.48?1:glint>=count*.4?21:pigment(r/count,g/count,b/count,l/count);
  }
  for(let i=width+1;i<n-width-1;i++){
    const c=plane[i],a=i-1,b=i+1,d=i-width,e=i+width;
    if(!c){
      if(plane[a]||plane[b]||plane[d]||plane[e])out[i]=ink[1];
      continue;
    }
    const edge=Math.max(z[a],z[b],z[d],z[e])-z[i];
    let color=c;
    if(edge>7)color=c>=8&&c<=16?8:1;
    else if((plane[a]===plane[b]&&plane[b]===plane[d]||plane[a]===plane[b]&&plane[a]===plane[e])&&c!==1&&c!==21)color=plane[a]||c;
    out[i]=ink[color];
  }
  return out;
}
