// A white leading edge denotes the live surface. A tinted, narrower echo
// trails it. Gold belongs to the separately gated parry signal.
import {clamp,ice,earth,gold,tau,ramp} from './pixel-stage.js';
import {lanes,sweeps} from './turtle-contact.js';

export const amethyst=ramp('1a0c37 411567 64249b 953cef bc67ff e796ff fbd7ff ffffff');

// Use a single continuous depth stroke per rim. Caps of adjacent segments
// can overlap without pinholes, but unrelated objects still occlude it.
export function edge(stage,a,b,width,c=ice,k=1){
  if(Math.min(a.depth,b.depth)<.46||k<=0)return;
  const p=stage.stream.tube().along(a,b),r=Math.max(1,width*(a.scale+b.scale)*.5*k);
  p.beam(a.x,a.y,b.x,b.y,r,c[3],Math.min(1,k*2));
  p.beam(a.x,a.y,b.x,b.y,Math.max(1,r*.45),c[7],k);
}

export function rim(stage,axis,r,y,half,thick,k,c=ice,offset=0){
  if(k<=.035||r<=.02)return;
  const n=Math.min(80,Math.ceil(half*Math.max(10,r*4)));
  const path=stage.stream.tube();
  let prev;
  for(let j=0;j<=n;j++){
    const u=j/n,a=half*(2*u-1);
    const p=stage.local(axis,r*Math.sin(a),y,r*Math.cos(a)+offset);
    if(prev&&Math.min(p.depth,prev.depth)>.46){
      const line=path.along(prev,p);
      const end=half===Math.PI?1:Math.min(1,5*u,5*(1-u+1/n));
      const size=Math.max(1,p.scale*thick*end*(.48+.52*k));
      line.beam(prev.x,prev.y,p.x,p.y,size,c[3],Math.min(1,2*k));
      line.beam(prev.x,prev.y,p.x,p.y,Math.max(1,size*.42),c[7],k);
    }
    prev=p;
  }
}

// Static disc tests hit the whole area at once. A fixed thin boundary
// remains visible as the thicker inner ring expands to meet it on the beat.
export function disc(stage,position,radius,age,lead=.32,c=ice,force=false){
  if((!stage.world&&!force)||age< -lead||age>.16)return;
  const u=clamp(1+age/lead),k=clamp(1-age/.16);
  const axis={position,yaw:0};
  rim(stage,axis,radius,.065,Math.PI,age>=0?.16:.065,k*(.35+.65*u),c);
  if(age<0){
    const r=radius*(.25+.75*u);
    rim(stage,axis,r,.078,Math.PI,.115,u,c);
  }
}

// The whole sector resolves on one beat (unlike the rotating low sweep).
// Reveal it in the direction of travel and light the complete arc at contact.
export function slash(stage,axis,age,r,half,y,sign){
  if(!stage.world||age<-.19||age>.15)return;
  const u=clamp(1+age/.19),k=clamp(1-age/.15);
  if(u<.01)return;
  const yaw=axis.yaw+sign*(u-1)*half;
  rim(stage,{position:axis.position,yaw},r,y,half*u,.175,k*clamp(u*3));
  const a=sign*half*(2*u-1);
  const tip=stage.local(axis,r*Math.sin(a),y,r*Math.cos(a));
  const h=stage.local(axis,.44*r*Math.sin(a),y+.14,.44*r*Math.cos(a));
  edge(stage,h,tip,.13,ice,k*u);
  if(!stage.calm&&u>.24){
    rim(stage,{position:axis.position,yaw:yaw-.13*sign},r*.86,y-.1,half*(u-.18),.048,.67*k);
  }
}

export function meleeWake(stage,w,event,age){
  if(!stage.world||age<-.19||age>.15)return;
  const s=w.scale;
  if(sweeps[event]){
    const [radius,half]=sweeps[event];
    slash(stage,w.boss,age,radius*s,half,event==='tail'?.49:.83,event==='slap'?1:-1);
    return;
  }
  const [x,z,r]=lanes[event],k=clamp(1+age/.19)*clamp(1-age/.14);
  const axis={yaw:w.boss.yaw,position:stage.local(w.boss,x*s,0,0).world};
  const h=event==='tumble'?.39:.67;
  rim(stage,axis,r*s,h,Math.PI/2,.14,k,ice,z*s);
  for(const side of [-1,1]){
    const p=stage.local(axis,side*r*s,h,z*s);
    const q=stage.local(axis,side*r*s,h*.72,Math.max(0,z-1.1)*s);
    edge(stage,q,p,.061,ice,k);
  }
}

// Never infer an impact from the animation or a flash of white on the
// player. A miss, an i-frame and a protected lane produce no hit accent.
export function strikeFlash(stage,w){
  const hit=w.strike;
  if(!hit||(!stage.world&&!w.giant))return;
  const u=(w.clock.time-hit.at)/.15;
  if(u<0||u>=1)return;
  const q=stage.project(hit);
  if(q.depth<.56)return;
  const p=stage.over(q.depth-.27),c=hit.result==='hit'?earth:gold;
  const size=Math.min(q.scale*.79,stage.height*.13)*(stage.calm?.68:1);
  const {x,y}=q;
  for(let i=0;i<7;i++){
    const a=tau*i/7+.27,d=size*(i%3?.83:1.16);
    const dx=d*Math.cos(a),dy=d*Math.sin(a);
    p.beam(x+dx*u,y+dy*u,x+dx*(.59+.51*u),y+dy*(.59+.51*u),
      Math.max(1,size*.093*(1-u)),c[i%2?4:6],1-u*u);
  }
  for(const [f,color] of [[1,2],[.72,7]]){
    const r=f*size*(1-u)**2,h=r*.2;
    if(r>1)p.poly([[x-r,y],[x-h,y-h],[x,y-r],[x+h,y-h],[x+r,y],[x+h,y+h],[x,y+r],[x-h,y+h]],c[color]);
  }
}
