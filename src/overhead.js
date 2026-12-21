// The overhead sheet has a broad crown, especially where the chin hides
// the chest. Locate that patch of fur in each pose, not at a fixed Y:
// the head leads a quadruped stride and inverts during a roll.
function crown(rgba,w,h) {
  const depth=new Uint8Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=y*w+x;
    if(rgba[i*4+3] && rgba[i*4+1]>=125)
      depth[i]=Math.min(depth[i-1]+3,depth[i-w]+3,depth[i-w-1]+4,depth[i-w+1]+4);
  }
  let sx=0,sy=0,total=0,peak=0;
  for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){
    const i=y*w+x;
    const d=depth[i]=Math.min(depth[i],depth[i+1]+3,depth[i+w]+3,depth[i+w-1]+4,depth[i+w+1]+4);
    if(d<16)continue;
    const weight=(d-15)**4;
    sx+=weight*(x+.5);sy+=weight*(y+.5);total+=weight;
    peak=Math.max(peak,d);
  }
  // A tucked or hidden head has no reliable patch. Keep those cels intact.
  return peak>=21?[Math.round(sx/total),Math.round(sy/total)+1]:null;
}

// A pixel-aligned local reduction. Skip two columns through the forehead
// and two rows, keeping eye highlights, the distant tail and foot pivot.
export function overheadPixels(rgba,w,h,ground) {
  const input=new Uint32Array(rgba.buffer,rgba.byteOffset,w*h);
  const centre=crown(rgba,w,h);
  if(!centre)return input;
  const [cx,cy]=centre,out=input.slice(),glints=[];
  for(let y=Math.max(0,cy-20);y<Math.min(ground-4,cy+20);y++){
    for(let x=Math.max(0,cx-20);x<Math.min(w,cx+20);x++){
      const dx=x+.5-cx,dy=y+.5-cy;
      const r2=dx*dx+dy*dy;
      if(r2>400)continue;
      const blend=Math.min(1,(400-r2)/204,(ground-4-y)/4);
      const u=Math.round(Math.max(-1,Math.min(1,dx*.138))*blend);
      const v=Math.round(Math.max(-1,Math.min(1,dy*.15))*blend);
      const i=y*w+x;
      if(rgba[i*4+2]>230 && rgba[i*4+3])glints.push(i);
      out[i]=input[(y+v)*w+x+u];
    }
  }
  // A single white dot can land in a skipped row. Keep it on the nearest
  // pupil pixel, without doubling a glint that survived the reduction.
  for(const i of glints){
    let found=false,nearest=i;
    for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
      const j=i+v*w+u;
      if(out[j]===input[i])found=true;
      if(out[j] && (out[j]&255)<(out[nearest]&255))nearest=j;
    }
    if(!found)out[nearest]=input[i];
  }
  return out;
}

// On the rear stride the shoulder blades pass underneath the head.
// Round out the flanks below the shoulders and taper towards the paws.
export function fitRearBack(pixels,w){
  for(let y=43;y<=65;y++){
    const row=pixels.subarray(y*w,(y+1)*w);
    const left=row.findIndex(Boolean),right=row.findLastIndex(Boolean);
    const span=right-left+1;
    if(left<0||span<15||span>=28)continue;
    const target=Math.min(28,22+2*(y-43),26+2*Math.max(0,y-52),18+2*(65-y));
    if(span>=target)continue;
    const start=Math.max(right+1-target,Math.min(left,(w-target)/2));
    const source=row.slice(left,right+1);
    for(let i=0;i<target;i++){
      row[start+i]=source[Math.floor((i+.5)*span/target)];
    }
  }
}
