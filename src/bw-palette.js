// Opaque character colours sampled from The Spriters Resource, asset 35120.
// Excludes page background, labels, and the alternative palette swatches.
export const bwColors=[
  0xf7e752,0xf7bd21,0xde9400,0x9c5200,0x633108,0xfff7a5,
  0xc62118,0xe75a42,0x454546,0x282828,0x737384,0xfeffff,0x000000
];
const rgb=bwColors.map(n=>[n>>16,n>>8&255,n&255]);
function nearest(r,g,b){
  let best=Infinity,index=0;
  for(let i=0;i<rgb.length;i++){
    const [x,y,z]=rgb[i];
    const error=3*(x-r)**2+4*(y-g)**2+2*(z-b)**2;
    if(error<best){index=i;best=error;}
  }
  return index;
}

// Retain a one-pixel contour, including the tips and gaps between paws.
export function pixelPalette(data,width){
  const row=width*4;
  for(let i=0;i<data.length;i+=4)data[i+3]=data[i+3]<116?0:255;
  for(let i=0;i<data.length;i+=4){
    if(!data[i+3])continue;
    const edge=!data[i-1]||!data[i+7]||!data[i-row+3]||!data[i+row+3];
    const index=nearest(data[i],data[i+1],data[i+2]);
    const color=edge?(index===0||index===1||index===5?4:12):index;
    data.set(rgb[color],i);
  }
}
