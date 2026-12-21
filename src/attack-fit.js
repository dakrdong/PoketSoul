// Measure the broad part of the drawing. A row must be filled for five
// pixels vertically, so a swinging arm or the tip of the tail can't set
// the width on its own.
export function bodySpan(pixels,w,h){
  const spans=[];
  let mass=0,moment=0;
  for(let y=2;y<h-2;y++){
    let run=0,width=0,mid=0;
    for(let x=0;x<w;x++){
      const i=y*w+x;
      if(pixels[i]&&pixels[i-2*w]&&pixels[i+2*w]){
        if(++run>width){width=run;mid=x+1-run*.5;}
      }else run=0;
    }
    if(width>11){
      spans.push(width);
      mass+=width*width;
      moment+=width*width*mid;
    }
  }
  spans.sort((a,b)=>b-a);
  return [spans[Math.floor(spans.length*.34)]||0,Math.round(moment/(mass||1))];
}

// Front and rear idle widths, in dots, for -30°, level, +30° and +60°.
const idleWidths=[[29,29],[27,27],[26,25],[28,27]];
export function attackPixels(pixels,w,h,pitch,dir){
  if(dir!==0&&dir!==4)return pixels;
  const [span,cx]=bodySpan(pixels,w,h);
  const extra=span-idleWidths[pitch][dir/4];
  if(extra<3)return pixels;
  const pairs=Math.min(4,Math.floor((extra-1)/2));
  const result=new Uint32Array(pixels.length);
  // Remove pairs of interior columns with low contrast, preserving the
  // centre line, single-dot glints and the entire length of an outstretched
  // limb beyond the torso. No rescaling or change to the vertical pivot.
  for(const sign of [-1,1]){
    const origin=sign<0?cx-1:cx;
    const limit=sign<0?cx:w-cx;
    const skip=new Set();
    for(let j=0;j<pairs;j++){
      const target=(j+.5)*span/(2*pairs);
      let best=Infinity,choice;
      for(let depth=Math.max(1,Math.round(target)-2);depth<=Math.min(limit-2,Math.round(target)+2);depth++){
        if(skip.has(depth-1)||skip.has(depth))continue;
        let cost=Math.abs(depth-target)*1.5;
        for(let i=origin+sign*depth;i<pixels.length;i+=w){
          const c=pixels[i],left=pixels[i-1],right=pixels[i+1];
          if(c===left||c===right)continue;
          cost+=left===right?5:1;
          if((c&0xffffff)===0xf2fdff)cost+=200;
        }
        if(cost<best){best=cost;choice=depth;}
      }
      if(choice!==undefined)skip.add(choice);
    }
    let removed=0;
    for(let d=0;d<limit;d++){
      if(skip.has(d)){removed++;continue;}
      for(let i=origin+sign*d;i<pixels.length;i+=w)result[i-sign*removed]=pixels[i];
    }
  }
  return result;
}
