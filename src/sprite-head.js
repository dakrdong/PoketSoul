import {CanvasTexture,NearestFilter} from 'three';
import {pixelPalette} from './bw-palette.js';

// Registration measured in a 96-unit view of each 256px drawing.
// Each directional cut follows the ears and jaw of its source drawing.
const masks=[
 'M35 34 L21 7 H84 L69 33 Q75 59 52 58 Q29 59 35 34',
 'M55 35 L33 27 V10 H83 L85 49 Q82 67 60 62 Q46 58 55 35',
 'M57 38 L44 26 V14 H90 V51 Q82 69 61 62 Q50 53 57 38',
 'M53 30 L37 21 V6 H86 L84 45 Q80 59 64 55 Q48 46 53 30',
 'M28 35 L12 21 V7 H75 L58 35 L58 45 Q42 42 28 48 Z'
].map(d=>new Path2D(d+' Z'));
const mounts={
 idle:[[52,37,15],[54,37,15],[55,37,15],[53,37,15],[43,37,15]],
 run:[[51,[55,53,49,40,36,55,55,54],15],[[65,65,67,65,65,64,64,65],[52,53,52,51,45,42,45,53],15],[[68,69,69,68,67,68,69,68],[56,54,53,54,41,52,51,57],14],[[66,66,65,66,66,65,67,67],[43,52,50,47,43,40,36,44],15],[44,[40,44,40,45,37,34,39,42],16]],
 walk:[[52,[40,46,41,40,40,47,44,40],17],[66,[48,48,49,48,46,46,45,46],16],[70,[48,47,48,47,48,48,48,48],16],[66,[42,43,42,42,42,44,44,42],16],[44,[39,37,37,37,39,38,39,39],16]],
};
function port(clip,dir,frame){
 const row=Math.min(dir,8-dir);
 const [xs,ys,r]=mounts[clip]?.[row]??[44,39,16];
 const x=xs[frame]??xs;
 return {x:dir>4?96-x:x,y:ys[frame]??ys,r:r[frame]??r,row,sign:dir>4?-1:1};
}
export function headLayers(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  const smooth=new CanvasTexture(canvas);
  smooth.flipY=false;
  smooth.premultiplyAlpha=true;
  const small=document.createElement('canvas');
  small.width=small.height=64;
  const ctx=small.getContext('2d',{willReadFrequently:true});
  ctx.imageSmoothingQuality='high';
  const pixel=new CanvasTexture(small);
  pixel.flipY=false;
  pixel.generateMipmaps=false;
  pixel.magFilter=pixel.minFilter=NearestFilter;
  let last='';
  return (atlas,donor,clip,frame,body,head,dots)=>{
    const key=[clip,frame,body,head,dots].join('/');
    const result=dots?pixel:smooth;
    if(last===key)return result;
    const to=port(clip,body,frame),from=port('walk',head,0);
    const scale=canvas.width/96;
    c.setTransform(scale,0,0,scale,0,0);
    c.clearRect(0,0,96,96);
    c.drawImage(atlas.image,frame*256,atlas.image.height===256?0:body*256,256,256,0,0,96,96);
    if(clip==="idle")c.clearRect(0,0,96,frame===4?29:25);
    c.save();
    c.translate(to.x,to.y);
    c.scale(to.sign*to.r,to.r);
    // Preserve the shoulder behind the jaw and the tail behind the ears.
    c.beginPath();
    c.moveTo(-1,-.25);
    c.lineTo(to.row===0?-.95:-1.65,-.63);
    c.lineTo(to.row===0?-2:-2.35,-2.7);
    c.lineTo(to.row===4?1.8:2.35,-2.7);
    c.lineTo(to.row===4?.86:1.65,-.63);
    c.lineTo(1,.1);
    if(to.row>0&&to.row<4){
      c.lineTo(2,.1);
      c.lineTo(2,.8);
      c.lineTo(.62,.8);
    }
    c.quadraticCurveTo(0,.54,-.84,.32);
    c.closePath();
    c.clip();
    c.clearRect(-4,-4,8,8);
    c.restore();
    c.save();
    c.translate(to.x,to.y);
    if(from.row===4)c.translate(0,to.r*.34);
    const ratio=to.r/from.r;
    c.scale(from.sign*ratio,ratio);
    c.translate(-(head>4?96-from.x:from.x),-from.y);
    c.clip(masks[from.row]);
    c.drawImage(donor.image,0,from.row*256,256,256,0,0,96,96);
    c.restore();
    if(dots){
      ctx.clearRect(0,0,64,64);
      ctx.drawImage(canvas,0,0,64,64);
      const image=ctx.getImageData(0,0,64,64);
      pixelPalette(image.data,64);
      ctx.putImageData(image,0,0);
    }
    result.needsUpdate=true;
    last=key;
    return result;
  };
}
