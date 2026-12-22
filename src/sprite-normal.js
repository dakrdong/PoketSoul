import {DataTexture} from 'three';

// Coverage radii in dots. The widest has to reach the middle of the body, or
// everything further in than that comes out flat and faces the viewer.
export const heroRadii=[2,5,10],bossRadii=[6,16,38];

// Estimate rounded volume from coverage at several scales. Ignore ink
// luminance so eyes, cheeks and markings stay painted on the surface.
export function bakeNormals(rgba,out,w=64,h=64,radii=heroRadii){
  const stride=w+1;
  const sum=new Int32Array(stride*(h+1));
  for(let y=0;y<h;y++){
    let row=0;
    for(let x=0;x<w;x++){
      row+=rgba[(y*w+x)*4+3];
      sum[(y+1)*stride+x+1]=sum[y*stride+x+1]+row;
    }
  }
  function box(x,y,r){
    const l=Math.max(0,x-r),t=Math.max(0,y-r)*stride;
    const b=Math.min(h,y+r+1)*stride,right=Math.min(w,x+r+1);
    return (sum[b+right]-sum[t+right]-sum[b+l]+sum[t+l])/(255*(2*r+1)**2);
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(!rgba[i+3]){
      out[i]=out[i+1]=128;
      out[i+2]=out[i+3]=255;
      continue;
    }
    let nx=0,ny=0;
    for(const r of radii){
      nx+=box(x-r,y,r)-box(x+r,y,r);
      ny+=box(x,y+r,r)-box(x,y-r,r);
    }
    const k=127/Math.hypot(nx,ny,1);
    out[i]=128+k*nx;
    out[i+1]=128+k*ny;
    out[i+2]=128+k;
    out[i+3]=255;
  }
}

// Keep only recently displayed cels resident, including the fitted +60
// and attack textures. Do not rescale rectangular sheets into square maps.
export function normalLibrary(w=64,h=64,radii=heroRadii){
  const cache=new Map();
  const canvas=document.createElement('canvas');
  canvas.width=w;
  canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  return (atlas,index)=>{
    const key=[atlas.uuid,index.x,index.y,index.z,index.w].join('/');
    let map=cache.get(key);
    if(map)cache.delete(key);
    else{
      if(cache.size>=96){
        const first=cache.keys().next().value;
        cache.get(first).dispose();
        cache.delete(first);
      }
      map=new DataTexture(new Uint8Array(w*h*4),w,h);
    }
    cache.set(key,map);
    if(map.userData.sourceVersion!==atlas.version){
      const image=atlas.image;
      let rgba;
      if(atlas.isDataTexture){
        // fitCel has already selected and corrected this single frame.
        rgba=image.data;
      }else{
        const sw=image.width/index.z,sh=image.height/index.w;
        ctx.clearRect(0,0,w,h);
        ctx.drawImage(image,index.x*sw,index.y*sh,sw,sh,0,0,w,h);
        rgba=ctx.getImageData(0,0,w,h).data;
      }
      bakeNormals(rgba,map.image.data,w,h,radii);
      map.userData.sourceVersion=atlas.version;
      map.needsUpdate=true;
    }
    return map;
  };
}
