import {shieldReach,shieldHeight} from './guard.js';
import {beatSeconds} from './boss-rhythm.js';
import {ramp,clamp,ice,tau,star} from './pixel-stage.js';

export const danger=ramp('2a1027 541329 961934 d72343 ff3947 ff715a ffc598 fffde6');

// The broken shield is readable without colour. Keep the final flash on
// the striking limb, separate from the earlier warning about holding guard.
const shield=[
  '.....1111........',
  '..11166671.11....',
  '116654471.176111.',
  '16444471.17444661',
  '1543371.174333451',
  '15437111743333451',
  '15437777111333451',
  '15433111777133451',
  '15433371.17333451',
  '.154371.17333451.',
  '.15471.173333451.',
  '..1571.17333451..',
  '...11.17444551...',
  '......1755511....',
  '.......1111......'
];
export function guardBreak(stage,foot,dot,source,w,cue){
  const {time,move:{breaker:b}}=w.clock;
  if(!b||time<b.start||time>=b.hit)return;
  const answered=w.clock.move.fortress?w.counter===3:w.shell?w.counter===3:w.surf?w.counter===2:!!w.parry;
  if(answered)return;
  if(cue)return cue(source);
  const u=clamp((time-b.start)/(b.release-b.start)),left=b.hit-time;
  const p=stage.hud??stage.stream;
  const size=stage.height>=210?2:1;
  // Slide beside the rising shell, leaving the face and raised fist clear.
  const lift=w.airborne?clamp(w.height/2.5):0;
  const x=Math.round(foot.x+lift*(76*dot+15*size)*(foot.x>stage.width*.62?-1:1));
  const y=Math.round(Math.max(18*size,foot.y-166*dot-size*10)*(1-lift)+
    Math.max(stage.height*.22,foot.y-81*dot)*lift);
  // The shield tightens and brightens for the final beat. Keep gold
  // exclusive to parries, including the ordinary hits in a red combo.
  const lastBeat=left<=beatSeconds+1e-9;
  p.glow(x,y,(lastBeat?20:14)*size,danger[4],lastBeat?.87:.52);
  for(const [i,row] of shield.entries())for(let j=0;j<row.length;j++){
    if(row[j]!=='.')p.rect(x+(j-8)*size,y+(i-7)*size,size,size,danger[+row[j]]);
  }
  for(const s of [-1,1]){
    const dx=s*size*(lastBeat?9:10+5*(1-u));
    const ink=danger[lastBeat?7:4];
    p.beam(x+dx,y,x+dx+s*size*4,y-size*4,size*2,ink);
    p.beam(x+dx,y,x+dx+s*size*4,y+size*4,size*2,ink);
  }
  if(source.depth<.45)return;
  // Draw inward-moving embers through the whole windup. The final warning
  // sound remains separate, at 750 ms. Gold is reserved for a live parry.
  const r=Math.max(7,Math.min(19,20*dot)),{world}=source;
  const hot=world?stage.over(source.depth-.21):stage.skin(source);
  stage.emit?.(world,'wound',.48+u*.85,2.8);
  hot.glow(source.x,source.y,r*(1.1+.9*u),danger[4],.34+.38*u);
  const age=stage.calm?0:time-b.start;
  for(let i=0;i<14;i++){
    const f=(age*(.48+i%3*.11)+i*.618)%1,a=i*2.4+age*.96+f;
    const d=(1.55-1.36*f)*(1.08-.4*u),c=Math.cos(a),s=Math.sin(a);
    const q=world?stage.project({x:world.x+c*d,y:world.y+s*d,z:world.z+d*Math.sin(i*7)*.62}):
      {x:source.x+c*r*2*d,y:source.y+s*r*2*d};
    if(q.depth<.36)continue;
    const ink=world?stage.over(q.depth):hot;
    ink.beam(q.x,q.y,q.x+r*.4*(c+s*.4),q.y+r*.4*(s-c*.4),1+u,danger[3],.7);
    ink.circle(q.x,q.y,Math.max(1,r*.11),danger[left<.75?7:5]);
  }
}

// The rim breaks at the old guard plane, not at the player's recoiling feet.
export function brokenRim(stage,shield,age){
  const {sin,cos}=Math,u=clamp(age/.24);
  if(!shield||u>=1)return;
  const floor=stage.project(shield.position,0);
  for(let i=0;i<10;i++){
    const angle=tau*i/10+.12,span=(.46+.1*sin(i*13))*(1-u);
    const r=.72+u*(.73+.21*sin(i*9));
    const point=a=>stage.local(shield,r*cos(a),shieldHeight+r*sin(a)-.52*u*u,shieldReach-u*.88);
    const a=point(angle),b=point(angle+span*.48),c=point(angle+span);
    if(a.depth<1||b.depth<1||c.depth<1||shieldHeight+r*sin(angle+span*.48)<.52*u*u)continue;
    const size=Math.max(1,floor.scale*.095*(1-u)),p=stage.over(b.depth);
    (p.along?.(a,b)??p).beam(a.x,a.y,b.x,b.y,size,ice[1]);
    (p.along?.(b,c)??p).beam(b.x,b.y,c.x,c.y,size,ice[2]);
    (p.along?.(a,b)??p).line(a.x,a.y,b.x,b.y,ice[7]);
    (p.along?.(b,c)??p).line(b.x,b.y,c.x,c.y,ice[5]);
    if(i%2===0)star(p,b.x,b.y,3*(1-u),ice[7]);
  }
}
