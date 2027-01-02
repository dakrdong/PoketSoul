import {catchHeight} from './capture-time.js';

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mix=(a,b,u)=>a+(b-a)*u;
function ease(x){x=clamp(x,0,1);return x*x*(3-2*x);}
export const dissolve=t=>clamp((t-.75)/.78,0,1);

// The origin stays on the slate directly beneath the defeated combatant.
// Project the throw and the drop through the existing combat lens.
export function ballPath(stage,hero,site,t,giant){
  const foot=stage.project(site,0);
  const from=stage.project(hero,hero.y+.82);
  const u=ease((t-.46)/.57);
  const height=catchHeight(t);
  const radius=clamp(Math.round(.46*foot.scale),8,Math.max(9,Math.round(stage.height/17)));
  const lift=clamp((giant?3.65:1.93)*foot.scale,2.55*radius,stage.height*.45);
  const gap=from.x-foot.x,side=gap<0?-1:1;
  // A ball directly behind the hero can be completely hidden at grazing
  // camera angles. Let it roll to the free side within the boss footprint.
  const overlap=Math.abs(gap)<radius+from.scale*.36&&Math.abs(from.y-foot.y)<radius+from.scale;
  const margin=radius+4;
  const x=clamp(foot.x-(overlap?side*(radius+from.scale*.39):0),margin,stage.width-margin);
  const y=clamp(foot.y,2*radius+5,stage.height-4);
  const approach=side*lift*.69*(1-ease((t-1.72)/.5));
  const bx=clamp(mix(from.x,x+approach,u),margin,stage.width-margin);
  const by=clamp(mix(from.y,y-radius-lift*height,u)-Math.sin(Math.PI*u)*radius*1.86,margin+3,stage.height-margin);
  const depth=mix(from.depth,foot.depth,u);
  return {x:Math.round(bx),y:Math.round(by),floorY:y,radius,height,
    depth:Math.max(.1,depth-(.22+height*(giant?2.12:1.15))),foot};
}
