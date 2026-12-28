// The painted court owns a small set of colours, like the sheet art. A baked
// lookup sends every lit surface to its nearest swatch in OKLab, so light can
// stay physical while the picture keeps clean, flat clusters of dots.
import {Data3DTexture,NearestFilter,RGBAFormat,UnsignedByteType} from 'three';
import {spriteColors} from './sprite-ink.js';
import {blastoiseColors} from './blastoise-ink.js';

export const courtColors=[
  // Slate, from the pit below the court to the bright haze.
  '06060c','0b0d17','121624','1a2032','232b40','2e384f','3b4860','4b5a72','5f7085','78899a','95a4ae','b4bfc2','d3d8d3',
  // Neutral dust, where cold haze meets firelight.
  '232229','383740','4f4d54','6a686d','8b888a',
  // Violet dusk in the deepest shade.
  '110b18','1c1426','2a1e36','3c2c47','533f58',
  // Eclipse and coals.
  '150a0b','26110f','3d1b14','5a2a1a','7b3d20','a25829','c67b38','e09f4d','f0c270','f8dfa0','fff4d4',
  // Brass and weathered stone in warm light.
  '272022','3c302d','564639','735f4d','927b61','b1997a',
  '6e1a14','a82a19','de4f27',
  // Stone under a battle light: giant energy, charged water and healing.
  '3a1a52','56277a','7b3a9e','a65cc4','14304a','1f5779','3a8bb0','7fcfe6','bfeaf4','f6fcff','1d5546','459a76',
];
const cast=(hex,m,add=[0,0,0])=>hex.match(/../g).map((b,i)=>
  Math.round(Math.max(0,Math.min(255,parseInt(b,16)*m[i]+add[i]))).toString(16).padStart(2,'0')).join('');
// Paint shades toward its own neighbour on the sheet. Pikachu falls from
// yellow to gold to amber, never to olive. Only blue skin, steel and white go
// cold in the shade, and the plastron turns to umber.
const {cheekShade,cheek,blush,white,...fur}=spriteColors;
const {seam,bark,umber,shell,ochre,sand,tan,belly,cream,...cold}=blastoiseColors;
export const actorColors=[...new Set([
  ...Object.values(spriteColors),...Object.values(blastoiseColors),
  'e2a11d','c8790f',
  ...[...Object.values(cold),white].flatMap(hex=>[cast(hex,[.76,.76,.88]),cast(hex,[.50,.51,.68],[2,2,6])]),
  ...[seam,bark,umber,shell,ochre,sand,tan,belly,cream].flatMap(hex=>[cast(hex,[.82,.73,.70]),cast(hex,[.60,.49,.49])]),
  // Skin, shell and plates inside the violet field of the giant form.
  '2b1836','4a2440','6b3348','8f4f63','b67a80','d9a094','f0c4b4',
  '3d3a78','5650a0','7470c0','8a5cb4','b48acc','dcc2e8',
  // Edge light from the eclipse, the open sky and charged water.
  'ffe2a0','ffc163','ecd8b8','d2b48e','d8e8f4','9fbfe0','6fe3ff',
])];

const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
export function oklab(r,g,b){
  r=linear(r);g=linear(g);b=linear(b);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];
}
const bytes=hex=>hex.match(/../g).map(v=>parseInt(v,16));

// Square-root spacing leaves enough cells to separate the darkest swatches.
export const lutSize=36;
export function bakePalette(colors,hue=1.5){
  const swatches=colors.map(hex=>{const rgb=bytes(hex);return {rgb,lab:oklab(...rgb.map(v=>v/255))};});
  const data=new Uint8Array(lutSize**3*4);
  let i=0;
  for(let b=0;b<lutSize;b++)for(let g=0;g<lutSize;g++)for(let r=0;r<lutSize;r++,i+=4){
    const [L,A,B]=oklab(...[r,g,b].map(v=>(v/(lutSize-1))**2));
    let best,near=Infinity;
    for(const s of swatches){
      const d=(L-s.lab[0])**2+hue*((A-s.lab[1])**2+(B-s.lab[2])**2);
      if(d<near){near=d;best=s;}
    }
    data.set(best.rgb,i);
    data[i+3]=255;
  }
  return data;
}
export function paletteTexture(colors,hue){
  const map=new Data3DTexture(bakePalette(colors,hue),lutSize,lutSize,lutSize);
  map.format=RGBAFormat;
  map.type=UnsignedByteType;
  map.minFilter=map.magFilter=NearestFilter;
  map.needsUpdate=true;
  return map;
}

export const paletteLookGLSL=`
  uniform sampler3D uCourtLut,uActorLut;
  float bayer(vec2 p){
    vec2 a=mod(floor(p),4.),b=mod(a,2.),c=floor(a*.5);
    return (4.*(b.x*2.+b.y*3.-4.*b.x*b.y)+c.x*2.+c.y*3.-4.*c.x*c.y+.5)/16.-.5;
  }
  vec3 swatch(sampler3D lut,vec3 c,float spread,vec2 dot2){
    vec3 s=sqrt(clamp(c,0.,1.))+spread*bayer(dot2);
    return texture(lut,(clamp(s,0.,1.)*${(lutSize-1).toFixed(1)}+.5)/${lutSize.toFixed(1)}).rgb;
  }`;
