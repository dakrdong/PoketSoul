import {Vector4,MathUtils} from 'three';

// Retain at most two planted patches. Sampling the alpha silhouette instead
// of a fixed hip offset also works when the sprite changes sheets mid-step.
export function soleSpans(rgba,w,h,ground,base=0){
  const band=Math.max(3,Math.round(h*.027));
  const out=[];
  let start=-1,bottom=-1;
  for(let x=0;x<=w;x++){
    let y=h-1;
    if(x<w)for(;y>=Math.max(base,ground-band);--y){
      if(rgba[((y-base)*w+x)*4+3]>=128)break;
    }
    if(x<w&&y>=Math.max(base,ground-band)){
      if(start<0)start=x;
      bottom=Math.max(bottom,y+1);
    }else if(start>=0){
      if(x-start>=2)out.push({x:(start+x-w)*.5,width:x-start,bottom});
      start=bottom=-1;
    }
  }
  return out.sort((a,b)=>b.width-a.width).slice(0,2);
}

export function soleContact(){
  const cache=new WeakMap(),surface=document.createElement('canvas');
  const ctx=surface.getContext('2d',{willReadFrequently:true});
  const patches={value:Array.from({length:4},()=>new Vector4())};
  function spans(texture,cell,ground){
    const img=texture.image;
    if(!img?.width)return [];
    let memo=cache.get(texture);
    if(!memo){memo=new Map();cache.set(texture,memo);}
    const key=[cell.x,cell.y,cell.z,cell.w,ground,texture.version].join('/');
    if(memo.has(key))return memo.get(key);
    // DataTexture is reused for dynamically fitted or turret-corrected cels.
    if(texture.isDataTexture)memo.clear();
    const w=Math.round(img.width/cell.z),h=Math.round(img.height/cell.w);
    let ranges;
    if(texture.isDataTexture){
      ranges=soleSpans(img.data,w,h,ground);
    }else{
      const y0=Math.max(0,Math.min(h-1,ground-Math.ceil(h*.04)));
      if(surface.width<w)surface.width=w;
      if(surface.height<h-y0)surface.height=h-y0;
      ctx.clearRect(0,0,w,h-y0);
      ctx.drawImage(img,cell.x*w,cell.y*h+y0,w,h-y0,0,0,w,h-y0);
      ranges=soleSpans(ctx.getImageData(0,0,w,h-y0).data,w,h,ground,y0);
    }
    memo.set(key,ranges);
    return ranges;
  }
  function project(panel,first,camera){
    const list=patches.value;
    list[first].w=list[first+1].w=0;
    const u=panel?.material?.uniforms;
    if(!panel?.visible||!u?.cellSize||!u.atlas.value?.image||panel.position.y>.38||Math.abs(u.turn.value)>.05)return;
    const base=u.cellSize.value.y-7-u.padding.value+u.poseOffset.value.y;
    const feet=spans(u.atlas.value,u.index.value,Math.round(base));
    const m=camera.matrixWorld.elements,pitch=Math.max(.34,m[9]);
    const dot=.022141*u.artScale.value;
    const k=1/Math.max(.1,Math.hypot(m[8],m[10]));
    for(let j=0;j<feet.length;j++){
      const foot=feet[j];
      const side=(foot.x*(u.flipX.value?-1:1)+u.poseOffset.value.x)*dot;
      const front=Math.min(Math.max(0,foot.bottom-base)*dot/pitch,first?2.4*u.artScale.value:.65);
      const lift=panel.position.y+Math.max(0,base-foot.bottom)*dot;
      const radius=MathUtils.clamp(foot.width*.86*dot,first?.39:.137,(first?.94:.39)*u.artScale.value);
      const alpha=(1-u.fade.value)*(1-MathUtils.smoothstep(lift,.014,first?.36:.15));
      list[first+j].set(panel.position.x+m[0]*side+m[8]*k*front,
        panel.position.z+m[2]*side+m[10]*k*front,radius,alpha);
    }
  }
  return {patches,project};
}
