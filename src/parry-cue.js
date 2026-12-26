import {clamp,gold,tau} from './pixel-stage.js';
import {parryWindow} from './practice-orbs.js';

// The hot pin is present from the first actionable frame. The four arcs
// converge as the blow lands. Success, block and damage own the next frame.
export function parryGlint(stage,point,left,calm=false,size=1){
  if(!point||point.depth<.45||left==null)return;
  const {x,y,world,depth}=point;
  const u=calm?.56:clamp(1-left/parryWindow);
  const r=stage.unit*size,reach=(8+6*u*u)*r;
  const radius=(15-9*u)*r;
  if(world)stage.emit(world,'parry',1.72+1.65*u*u,2.45);
  // The glow has some thickness in front of the sampled knuckles. Respect
  // intervening bodies, even when two jets cross in the camera projection.
  const p=world?stage.over(Math.max(.32,depth-.26)):stage.skin(point);
  p.glow(x,y,reach*1.7,gold[3],calm?.35:.72);
  // Thin timing ticks share the warning layer so even a tucked tail can
  // telegraph a hit. The light itself stays in the 3D scene.
  const ticks=stage.hud??stage.stream;
  for(let i=0;i<4;i++){
    const a=tau*(i+.5)/4;
    ticks.arc(x,y,radius,2.5*r,a-.35,a+.35,gold[1]);
    ticks.arc(x,y,radius,1.2*r,a-.33,a+.33,gold[5]);
  }
  for(const [width,length,ink] of [[.34,1,2],[.23,.93,4],[.11,.77,7]]){
    const w=width*reach,h=length*reach;
    ticks.poly([[x-h*1.45,y],[x-w,y-w],[x,y-h],[x+w,y-w],
      [x+h*1.45,y],[x+w,y+w],[x,y+h],[x-w,y+w]],gold[ink]);
  }
  ticks.circle(x,y,Math.max(1,reach*.18),gold[7]);
}
