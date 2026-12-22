import hammerArt from '../sprites/companion/tripo/hammer.json';
export {hammerArt};
export function hammerFrame(water){
  const ms=water.slamTime*1000;
  return ms>=hammerArt.at.at(-1)?-1:hammerArt.at.findLastIndex(at=>at<=ms+1e-6);
}
