import {disc} from './strike-fx.js';
import {beatSeconds} from './boss-rhythm.js';
import {clamp,water,gold,tau,star,ripple} from './pixel-stage.js';
import {guardBreak,danger,brokenRim} from './guard-break.js';
import {surfArt,surfFrame,waveRadius} from './surf.js';

const {cos,sin}=Math;
const band=(p,a,b,c,d,ink,opacity=1)=>p.panel?p.panel(a,b,c,d,ink,opacity):p.poly([[a.x,a.y],[b.x,b.y],[c.x,c.y],[d.x,d.y]],ink,opacity);
function ring(stage,axis,r,t,c,warning=false){
  const ground=stage.ground;
  let prev;
  for(let j=0;j<=112;j++){
    const a=tau*j/112,x=sin(a),z=cos(a);
    const at=stage.local(axis,x*r,.045,z*r);
    if(prev&&at.depth>1&&prev.depth>1){
      const k=Math.floor(t*14);
      if(warning||(j+k)%5){
        ground.beam(prev.x,prev.y,at.x,at.y,warning?4:2,c[2]);
        ground.line(prev.x,prev.y,at.x,at.y,c[warning?5:6]);
      }
      if(warning&&j%7===0){
        const tip=stage.local(axis,x*(r+.24),.05,z*(r+.24));
        for(const side of [-1,1])ground.line(at.x+side*z*3,at.y-side*x*2,tip.x,tip.y,c[6]);
      }
    }
    prev=at;
  }
}

// A world-space cross section: trailing shallows, rising face, lip and
// advancing foam. The far half sits behind the shell. The near face
// washes over the shell and stays beneath the player.
function tide(stage,axis,w){
  const {time:t,move:m}=w.clock,{peak,reverse,gather}=w.surf;
  const r=waveRadius(w),going=t<peak,back=t>=reverse;
  const flow=1-2*clamp((t-peak)/(reverse-peak));
  const force=clamp((t-m.release+.05)*5)*clamp((gather-t+.08)*4);
  const far=stage.ground,near=stage.stream;
  const center=stage.project(w.origin,0);
  const count=192;
  let last;
  for(let j=0;j<=count;j++){
    const a=tau*j/count,x=sin(a),z=cos(a);
    const world=(d,y)=>stage.local(axis,x*d,y,z*d);
    const v=sin(13*a+6*t),q=sin(27*a-9*t),curl=.5+.5*sin(a*8+t*4);
    const foamWave=sin(51*a+14*t)*.5+.5;
    const h=(.78+.16*v+.10*q+.34*curl+(back?.16:0))*force;
    // Keep the bright lip on the simulated radius. The folds and foam
    // change sides on reversal, never spilling past the live edge.
    const rr=r-flow*(.14+.06*q);
    const base=world(rr,.045);
    if(base.depth<1.55){last=null;continue;}
    const tail=world(Math.max(.2,rr-flow*(.97+.29*v)),.04);
    const mid=world(rr-flow*.38,(.38+.14*q)*h);
    const lip=world(r,h);
    if(j%32===0&&j<count)stage.emit?.(lip.world,'water',.57*force,2.9+.5*r);
    const seam=world(rr+.09*flow,h*(.81-.28*foamWave));
    const trough=world(rr+.05*flow,h*(.28+.1*v+.1*q));
    const toe=world(r,.06);
    const wash=world(r-(.46+.12*foamWave+.14*v)*flow,.03);
    const now={tail,mid,lip,seam,trough,toe,wash};
    if(last){
      const face=stage.world?stage.over(lip.depth):base.depth<center.depth?near:far;
      const width=Math.min(7,base.scale*.106);
      band(far,last.tail,tail,mid,last.mid,water[2]);
      if(q<.7)(far.along?.(last.tail,tail)??far).line(last.tail.x,last.tail.y,tail.x,tail.y,water[4]);
      if(curl>.42)face.line(last.mid.x,last.mid.y,mid.x,mid.y,water[5]);
      band(face,last.mid,mid,lip,last.lip,water[3]);
      band(face,last.seam,seam,trough,last.trough,water[2]);
      band(face,last.trough,trough,toe,last.toe,water[1]);
      band(face,last.lip,lip,seam,last.seam,water[4]);
      band(face,last.toe,toe,wash,last.wash,water[3]);
      face.beam(last.toe.x,last.toe.y,toe.x,toe.y,width*(.55+foamWave),water[4]);
      face.line(last.toe.x,last.toe.y,toe.x,toe.y,water[7]);
      if(v>-.3)face.line(last.trough.x,last.trough.y,trough.x,trough.y,water[3]);
      if(q>.2)face.line(last.wash.x,last.wash.y,wash.x,wash.y,water[5]);
      if(j%3===0){
        face.line(trough.x,trough.y,toe.x,toe.y,water[3]);
        face.circle(toe.x,toe.y-width*.55,width*.51,water[6]);
      }
      face.beam(last.lip.x,last.lip.y,lip.x,lip.y,Math.max(1,width*1.54),water[5]);
      face.line(last.lip.x,last.lip.y,lip.x,lip.y,water[7]);
      if(v+.4*q>-.4){
        const foam=width*(.6+.68*curl+.5*foamWave);
        face.beam(lip.x,lip.y,seam.x,seam.y,foam,water[5]);
        face.circle(lip.x,lip.y,foam,water[5]);
        face.circle(lip.x,lip.y-foam*.43,foam*.69,water[7]);
        if(j%4===0)face.circle(seam.x,seam.y,width*.51,water[7]);
      }
      if(j%2===0){
        const u=(t*2.8+j*.38197)%1;
        const speck=world(rr-flow*(.08+.56*u),h+(.29+.32*curl)*4*u*(1-u));
        (face.at?.(speck.depth)??face).circle(speck.x,speck.y,Math.max(.7,width*(1-u)*.91),water[j%3+5]);
        if(j%12===0)star(face,speck.x,speck.y,width*.9,water[7]);
      }
    }
    last=now;
  }
  if(!going&&!back)ring(stage,axis,r-.28,t,water);
}

// Spirals stay on the field, irrespective of camera pitch. During the
// undertow each strand runs inwards, toward the fixed blast centre.
function foamTrails(stage,axis,outer,t,inward){
  const p=stage.ground;
  for(let i=0;i<12;i++){
    let prev;
    const spin=t*.82+i*tau/12;
    for(let j=0;j<16;j++){
      const u=(i*.38197+t*(inward?1.65:.84)+j*.017)%1;
      const a=spin+u*1.38;
      const r=1+(outer-1)*(inward?1-u:u);
      const q=stage.local(axis,r*sin(a),.06,r*cos(a));
      if(prev&&prev.depth>1&&q.depth>1&&u>.017){
        const width=Math.min(4,q.scale*.11)*(j/16);
        p.beam(prev.x,prev.y,q.x,q.y,Math.max(1,width),water[2+(j>>2)],.86);
        if(j>10)p.line(prev.x,prev.y,q.x,q.y,water[6]);
      }
      prev=q;
    }
  }
}
function geysers(stage,axis,w,foot,age){
  const {blast}=w.surf,c=water;
  const far=stage.ground,near=stage.stream;
  const u=clamp(age/.73),power=clamp(age*13+.26)*(1-u*u);
  ring(stage,axis,blast,age,c);
  // One pressurised pool under the geysers. Keep the plume behind the
  // head and the front spray on the shell.
  let prev;
  const reach=blast*(.84+.16*clamp(age*8))*(1-.45*u*u);
  for(let j=0;j<=96;j++){
    const a=tau*j/96,r=reach*(.92+.04*sin(15*a+age*17)+.04*sin(33*a));
    const rim=stage.local(axis,sin(a)*r,.07,cos(a)*r);
    if(prev&&rim.depth>1&&prev.depth>1){
      far.tri(foot.x,foot.y,prev.x,prev.y,rim.x,rim.y,c[2]);
      far.beam(prev.x,prev.y,rim.x,rim.y,Math.max(1,5*(1-u)),c[4]);
      far.line(prev.x,prev.y,rim.x,rim.y,c[7]);
    }
    prev=rim;
  }
  const seed=stage.local(axis,0,.78,0);
  if(age<.23)(near.at?.(seed.depth)??near).glow(seed.x,seed.y,foot.scale*3,c[5],.72*(1-age/.23));
  ripple(stage.world?far:near,foot.x,foot.y,foot.scale*(1.5+u),.4,c[5],3*(1-u),age*15,.8);
  for(let i=0;i<26;i++){
    const a=tau*i/26+age*.25,x=sin(a),z=cos(a);
    const r=reach*(.46+.14*sin(13*i)),height=(2.15+1.24*sin(7*i)+.92*cos(3*i))*power;
    const base=stage.local(axis,x*r,.06,z*r);
    if(base.depth<1.4)continue;
    const p=stage.world?stage.over(base.depth).tube():base.depth>=foot.depth?far:near;
    const size=Math.min(31,.67*base.scale)*(1-u);
    const lift=height*(.94+.16*cos(i*15));
    const path=[];
    for(let j=0;j<=7;j++){
      const v=j/7,radius=r+(.49+1.28*u+.28*sin(i*9))*v*v;
      const q=stage.local(axis,x*radius,lift*v*(1.56-.56*v)+.06,z*radius);
      path.push(q);
    }
    for(const [k,ink] of [[1.6,2],[1.28,3],[.91,4],[.52,5],[.2,7]]){
      for(let j=1;j<path.length;j++){
        const q=path[j],b=path[j-1];
        (p.along?.(b,q)??p).beam(b.x,b.y,q.x,q.y,Math.max(.7,size*k*(1-j*.093)),c[ink]);
      }
    }
    const top=path.at(-1);
    ripple(p,base.x,base.y,size*1.24,.33,c[5],1.6,age*12+i,.84);
    (p.at?.(top.depth)??p).circle(top.x,top.y,size*.29,c[6]);
    for(let j=0;j<6;j++){
      const f=(j*.382+i*.77+age*2.5)%1;
      const dx=top.x+size*1.65*sin(j*9+i*3)*f,dy=top.y-size*f*(1-f)*4;
      const foam=p===far?far:stage.over(top.depth);
      foam.circle(dx,dy,Math.max(.5,(1-f)*size*.26),c[4+j%4]);
      if(!j)star(foam,dx,dy,2.8*(1-u),c[7]);
    }
  }
}
export function surfEffects(stage,w,foot,dot,dir,pitch,player,visible,{sockets,jet,splash,gather,fist,cue}){
  const {ground}=stage,{time:t,move:m}=w.clock,s=w.surf;
  const index=surfFrame(w);
  if(index<0)return;
  const axis={position:w.origin,yaw:w.boss.yaw};
  const ports=sockets(foot,dot,index,dir,pitch,surfArt);
  if(fist){
    fist.ports.forEach((point,i)=>{ports[i]=stage.project(point);});
    ports[5]=stage.project(fist.mouth);
  }
  const age=t-m.impact;
  if(t<m.release){
    if(t>.32)ring(stage,axis,1.48+.28*sin(t*9),t,water);
    if(t>.28)foamTrails(stage,axis,2.3,t,true);
  }
  if(t>.45&&t<1.87&&visible){
    for(const sign of [-1,1]){
      const port=ports[sign<0?0:1],to=stage.local(axis,sign*1.98,.08,1.22);
      if(t<m.signal)gather(stage.skin(port),port,dot*(5+9*clamp((t-.45)*2)),t,false,sign);
      else if(to.depth>1)jet(stage.skin(port),port,to,dot*12,t,sign,(t-m.signal)/.25,(t-1.54)/.33,water,false);
    }
  }
  if(t>=m.release&&t<s.gather){
    foamTrails(stage,axis,waveRadius(w),t,t>=s.reverse);
    tide(stage,axis,w);
  }
  if(cue&&t<s.gather){
    const a=Math.atan2(player.position.x-w.origin.x,player.position.z-w.origin.z)-axis.yaw;
    const r=waveRadius(w);
    cue(stage.local(axis,sin(a)*r,1.23,cos(a)*r));
  }
  disc(stage,w.origin,s.blast,age,beatSeconds,danger);
  if(t>=s.gather&&age<0){
    if(!stage.world||age< -beatSeconds){
      ring(stage,axis,s.blast,t,danger,true);
      ring(stage,axis,Math.max(.28,s.blast*(-age)/(m.impact-s.gather)),t,water);
    }
    foamTrails(stage,axis,s.blast,t,true);
    if(visible){
      const core=stage.local(axis,0,.98,1.4);
      gather(stage.over(core.depth),core,(14+24*clamp((t-s.gather)/(m.impact-s.gather)))*dot,t,false);
      guardBreak(stage,foot,dot,core,w,cue);
    }
  }
  if(age>=0&&age<.73){
    geysers(stage,axis,w,foot,age);
    brokenRim(stage,w.surfShield,age);
    splash(ground,foot,dot*143,age/.73,water);
    splash(stage.over(foot.depth),foot,dot*89,age/.52,water);
  }
  const hit=w.surfContact;
  if(!hit||t-hit.time>.35||hit.result==='miss'||hit.result==='evade')return;
  const at=stage.project(hit.position,hit.result==='block'?.62:.41),u=(t-hit.time)/.35;
  const c=hit.result==='hit'?water:gold;
  if(at.depth>1){
    splash(stage.over(at.depth),at,Math.min(26,at.scale*.54),u,c);
    if(hit.result==='parry'&&visible)jet(stage.over(at.depth),at,ports[5],dot*8,t,1,u*1.5,u*1.5-.46,gold,false);
  }
}
