import marchArt from '../sprites/companion/tripo/march.json';
export {marchArt};

// The firing pose and both projected muzzles must use the very same cel.
export function marchFrame(time){
  return marchArt.at.findLastIndex(at=>at<=time+1e-9);
}
