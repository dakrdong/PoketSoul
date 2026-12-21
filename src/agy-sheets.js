import backstep from '../raw/pikachu/agy-frames/backstep-preview.png';
import sidestep from '../raw/pikachu/agy-frames/sidestep.png';
import {CanvasTexture,NearestFilter,ImageLoader} from 'three';
import idle from '../raw/pikachu/agy-frames/idle.png';
import walk from '../raw/pikachu/agy-frames/walk.png';
import run from '../raw/pikachu/agy-frames/run.png';
import {pixelPalette} from './bw-palette.js';

export const sources={idle,walk,run,sidestep,backstep};
export const cellSize=64,ground=54;
export function makeAtlas(image,dots){
  const canvas=document.createElement('canvas');
  const size=dots?cellSize:Math.min(256,image.width/8);
  const w=256,h=w,rows=image.height===w?1:8;
  canvas.width=size*8;
  canvas.height=size*rows;
  const context=canvas.getContext('2d');
  context.imageSmoothingQuality='high';
  for(let dir=0;dir<rows;dir++){
    const mirror=dir>4;
    context.setTransform(mirror?-1:1,0,0,1,mirror?canvas.width:0,0);
    for(let i=0;i<8;i++){
      const source=image.width===1280?[0,1,2,3,4,3,1,0][i]:i;
      context.drawImage(image,source*w,(mirror?8-dir:dir)*h,w,h,
        (mirror?7-i:i)*size,dir*size,size,size);
    }
  }
  if(dots){
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    pixelPalette(pixels.data,canvas.width);
    context.putImageData(pixels,0,0);
  }
  const texture=new CanvasTexture(canvas);
  texture.flipY=false;
  if(dots){
    texture.minFilter=texture.magFilter=NearestFilter;
    texture.generateMipmaps=false;
  }else texture.premultiplyAlpha=true;
  return texture;
}

export function frameLibrary(manager){
  const loader=new ImageLoader(manager);
  const frames=Object.fromEntries(Object.entries(sources).map(([key,url])=>[key,{image:loader.load(url)}]));
  return (clip,dots)=>{
    const set=frames[clip];
    if(!set?.image.naturalWidth)return null;
    return set[dots?'pixel':'smooth']??=makeAtlas(set.image,dots);
  };
}
