import {shieldReach,shieldHeight} from './guard.js';
import {ramp,clamp,ice,tau,gold,star} from './pixel-stage.js';
import {parryWindow} from './practice-orbs.js';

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
export function guardBreak(stage,foot,dot,source,left,available){
  if(left<=0||left>.75)return;
  const p=stage.stream,flash=available&&left<=parryWindow+1e-9;
  const size=stage.height>=210?2:1;
  const x=Math.round(foot.x),y=Math.round(Math.max(18*size,foot.y-166*dot-size*10));
  p.glow(x,y,14*size,danger[4],.52);
  for(const [i,row] of shield.entries())for(let j=0;j<row.length;j++){
    if(row[j]!=='.')p.rect(x+(j-8)*size,y+(i-7)*size,size,size,danger[+row[j]]);
  }
  for(const s of [-1,1]){
    const dx=s*size*(10+5*clamp(left/.75));
    p.beam(x+dx,y,x+dx+s*size*4,y-size*4,size*2,danger[4]);
    p.beam(x+dx,y,x+dx+s*size*4,y+size*4,size*2,danger[4]);
  }
  const c=flash?gold:danger,r=Math.max(7,Math.min(18,20*dot));
  stage.skin(source).glow(source.x,source.y,r*1.7,c[4],.65);
  if(flash){
    p.ring(source.x,source.y,r*(1+left/parryWindow*.58),2,gold[4]);
    star(p,source.x,source.y,r*1.35,gold[7]);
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
    p.beam(a.x,a.y,b.x,b.y,size,ice[1]);
    p.beam(b.x,b.y,c.x,c.y,size,ice[2]);
    p.line(a.x,a.y,b.x,b.y,ice[7]);
    p.line(b.x,b.y,c.x,c.y,ice[5]);
    if(i%2===0)star(p,b.x,b.y,3*(1-u),ice[7]);
  }
}
