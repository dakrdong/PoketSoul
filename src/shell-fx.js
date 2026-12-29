import {disc,slash} from './strike-fx.js';
import {groundArc,clamp,earth,gold,water,star,tau,ripple} from './pixel-stage.js';
import {punchOffset,shellAnchor,shellFrame,shellArt} from './shell-motion.js';
import {Vector3} from 'three';
import {shellPeak,shellRadii,slideLength} from './water-cannon.js';
import {danger,guardBreak} from './guard-break.js';

const {sin,cos}=Math;
const anchor=new Vector3();

// Stepped bands, torn white edges and a separate sheet of fine droplets.
function spray(p,points,t,size){
  p=p.tube?.()??p;
  for(const [scale,ink] of [[1.15,0],[1,3],[.72,4],[.43,6],[.18,7]]){
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j];
      if(b.hidden||a.hidden)continue;
      const w=size*b.w*scale;
      (p.along?.(a,b)??p).beam(a.x,a.y,b.x,b.y,Math.max(.75,w),water[ink]);
    }
  }
  for(let j=2;j<points.length;j+=2){
    const {x,y,w,hidden}=points[j];
    const mist=p.at?.(points[j].depth)??p;
    if(hidden)continue;
    const a=j*2.4+t*13,d=size*(w*.65+.26*sin(j+t*24));
    mist.circle(x+d*cos(a),y+d*sin(a),Math.max(1,size*(.07+.065*sin(a*3))),water[5+j%3]);
  }
}

function streams(p,w,pose,ports,foot,ground,dot,pitch,stage,fist){
  const t=w.clock.time,{spin,kick,launch,apex}=w.shell;
  const whirl=clamp((t-spin+.14)/.18)*clamp((kick+.15-t)/.15);
  const boost=clamp((t-launch+.04)/.24)*clamp((launch+.56*(apex-launch)-t)/.26);
  const angle=shellArt.angles[pitch]*tau/360;
  const nozzles=shellArt.tips[pose.index];
  for(const side of [0,1]){
    const nozzle=fist?.ports[side],tip=nozzle?stage.project(nozzle):ports[side],base=ports[side+2],points=[];
    if(nozzle&&whirl){
      const {x,z}=w.boss.position;
      const start=Math.atan2(nozzle.x-x,nozzle.z-z),r=Math.hypot(nozzle.x-x,nozzle.z-z);
      for(let j=0;j<=22;j++){
        const f=j/22,v=f*whirl,a=start-v*1.5;
        const radius=r+(shellRadii[1]-r)*Math.sqrt(v);
        const point=stage.project({x:x+sin(a)*radius,z:z+cos(a)*radius},nozzle.y*(1-v*v)+.06*v*v);
        points.push({...point,w:whirl*(1-.45*f),hidden:point.depth<.4});
      }
      spray(stage.world?p:tip.depth>foot.depth?stage.ground:p,points,t,16*dot);
      continue;
    }
    if(whirl){
      // Each older element of the wake was emitted at an earlier angle.
      const [x,y,z]=nozzles[side];
      const start=Math.atan2(x,z)+pose.dir*tau/8,r=Math.hypot(x,z);
      for(let j=0;j<=22;j++){
        const u=j/22,v=u*whirl,a=start-v*1.5;
        const radius=r+(shellRadii[1]*45-r)*Math.sqrt(v);
        const depth=cos(a)*radius,dx=sin(a)*radius;
        const drop=y*v*v-14*v*(1-v)+3*v*sin(t*29+u*21);
        points.push({x:foot.x+dx*dot,y:tip.y+dot*((depth-r*cos(start))*sin(angle)+drop*cos(angle)),
          w:whirl*(1.06-.36*u+.18*sin(t*31-u*26)),hidden:depth<0&&Math.abs(dx)<69&&pitch<=1});
      }
      spray(p,points,t,16*dot);
      const end=points.at(-1);
      if(!end.hidden)ripple(p,end.x,end.y,19*dot*whirl,.34,water[6],1,t*3,.47);
    }else if(boost){
      const thrust=Math.max(25*dot,ground.y-tip.y);
      for(let j=0;j<=24;j++){
        const u=j/24,d=dot*u;
        const dx=(tip.x-base.x)*u*1.2+(side*2-1)*14*d*u+sin(22*u-31*t)*3*d;
        const radial=u*u*boost,axis=w.boss.position;
        const projected=nozzle?stage.project({
          x:nozzle.x+(nozzle.x-axis.x)*radial*.45,
          z:nozzle.z+(nozzle.z-axis.z)*radial*.45
        },nozzle.y*(1-u*boost)+.06):{x:tip.x+dx,y:tip.y+thrust*u*boost};
        points.push({...projected,w:boost*(1+u*.64+.23*sin(t*30-u*28))});
      }
      spray(p,points,t,17*dot);
      if(boost>.74){
        const end=points.at(-1);
        ripple(stage.ground,end.x,end.y,35*dot,.26,water[5],1.6,t*2,.4);
        for(let i=0;i<13;i++){
          const u=(t*4+i*.38)%1,a=i*2.4;
          if(end.world){
            const q=stage.project({x:end.world.x+cos(a)*u*1.24,z:end.world.z+sin(a)*u*1.24},.04+u*(1-u)*1.5);
            if(q.depth>.4)stage.over(q.depth).circle(q.x,q.y,q.scale*(1-u)*.11,water[4+i%4]);
          }else p.circle(end.x+cos(a)*u*dot*57,end.y-dot*(u*(1-u)*68+sin(a)*8),dot*(1-u)*5,water[4+i%4]);
        }
      }
    }
  }
}

function burst(p,ground,r,u,ink){
  const {x,y}=ground;
  const width=r*(1-(1-u)**3),k=1-u;
  for(const j of [0,1]){
    ripple(p,x,y,width*(1-j*.16),.27,ink[j?4:6],Math.max(1,4*k),u*1.5,.3+u);
  }
  for(let j=0;j<32;j++){
    const a=tau*j/32,reach=width*(.64+.34*sin(j*7)**2);
    const h=4*u*k*r*(.08+.4*sin(j*11)**2);
    if(p.project&&ground.world){
      const radial=reach/ground.scale,origin=ground.world;
      const at={x:origin.x+cos(a)*radial,z:origin.z+sin(a)*radial};
      const base=p.project(at,.04),tip=p.project(at,.04+h/ground.scale);
      if(base.depth<.4||tip.depth<.4)continue;
      const spray=p.along(base,tip),dx=r*.08*base.scale/ground.scale;
      if(j%2===0&&u<.55){
        spray.poly([[base.x-dx,base.y],[base.x+dx,base.y],[tip.x,tip.y]],ink[3+j%3],k);
        spray.line(base.x,base.y,tip.x,tip.y,ink[6],k);
      }
      spray.circle(tip.x,tip.y,Math.max(.7,dx*.34*k),ink[4+j%4]);
      continue;
    }
    const ex=x+cos(a)*reach,ey=y+sin(a)*reach*.27;
    if(j%2===0&&u<.55){
      const dx=cos(a)*r*.08;
      p.poly([[ex-dx,ey],[ex+dx,ey],[ex+dx*2,ey-h]],ink[3+j%3],k);
      p.line(ex,ey,ex+dx*2,ey-h,ink[6],k);
    }
    p.circle(ex,ey-h,r*.027*k,ink[4+j%4]);
    if(j%3===0)p.rect(ex-1,ey-.6*h,5*k,4*k,earth[3+j%3]);
  }
}

// First the ground splits under the fist. The spray passes over the cracks,
// leaving a smaller, slower shower of stone on the way down.
function crater(p,ground,r,u){
  const k=1-u;
  for(let j=0;j<13;j++){
    const a=j*tau/13+.24*sin(j*4),reach=r*(.55+.21*cos(j*7))*clamp(u*9);
    if(p.project&&ground.world){
      const at=(d,angle,lift)=>p.project({
        x:ground.world.x+d*cos(angle)/ground.scale,z:ground.world.z+d*sin(angle)/ground.scale
      },.045+lift/ground.scale);
      const bend=at(reach*.62,a+.16,0),end=at(reach,a,0);
      const chip=at(reach+u*r*.58,a,4*u*k*r*(.22+.25*sin(14*j)**2));
      if(bend.depth>.45&&end.depth>.45){
        p.beam(ground.x,ground.y,bend.x,bend.y,Math.max(1,3*k),earth[0],k);
        p.line(bend.x,bend.y,end.x,end.y,earth[1],k);
      }
      if(chip.depth>.45){
        const d=r*.043*k*chip.scale/ground.scale,t=p.at(chip.depth);
        t.circle(chip.x,chip.y,d,earth[1]);
        t.line(chip.x-d,chip.y,chip.x,chip.y-d,earth[5]);
      }
      continue;
    }
    const x=ground.x+reach*cos(a),y=ground.y+reach*sin(a)*.31;
    const bx=ground.x+reach*.62*cos(a+.16),by=ground.y+reach*.19*sin(a+.16);
    p.beam(ground.x,ground.y,bx,by,Math.max(1,3*k),earth[0],k);
    p.line(bx,by,x,y,earth[1],k);
    p.line(x,y,x+r*.14*cos(a-.53),y+r*.07*sin(a-.53),earth[2],k);
    const lift=4*u*k*r*(.22+.25*sin(14*j)**2),d=r*.043*k;
    const xx=x+u*r*.58*cos(a),yy=y-lift;
    p.poly([[xx-d,yy],[xx,yy-d*1.4],[xx+d,yy],[xx,yy+d]],earth[1]);
    p.line(xx-d,yy,xx,yy-d*1.4,earth[5]);
  }
  if(u<.23)ripple(p,ground.x,ground.y,r*u*3,.3,water[7],4*(1-u/.23));
}

// The trailing rim leaves short, world-anchored streaks. Already released
// clods stay on the ground as the body slides away from them.
function skid(stage,w,t){
  const {impact,shell}=w.clock.move;
  const p=stage.ground;
  for(let i=0;i<11;i++){
    const u=i/12,distance=slideLength*u*(2-u);
    const age=(t-impact-u*(shell.settle-impact))/.37;
    if(age<0||age>=1||distance>w.slide)continue;
    const x=distance-w.slide-1.22,z=.2+.71*sin(i*4.1);
    const a=stage.local(w.boss,x,0,z),b=stage.local(w.boss,x-.36,0,z);
    const k=1-age;
    p.line(a.x,a.y,b.x,b.y,earth[2],k);
    const y=a.y-a.scale*age*k*(1.15+.67*sin(i*4));
    p.circle(b.x,y,k*a.scale*.12,earth[3+i%3],k);
    p.dot(b.x-1,y-1,earth[6],k);
  }
}

// Project the circle on the field itself so its edge stays on the damage
// radius as the camera moves. The blue gaps close on the targeting beat.
function landingMarker(stage,w){
  const {lock,crash}=w.shell,t=w.clock.time;
  const fixed=t>=lock,ink=fixed?danger:water,p=stage.ground;
  const target={position:w.aim,yaw:0},r=shellRadii[3];
  const point=(a,d)=>stage.local(target,cos(a)*d,.04,sin(a)*d);
  const flash=fixed&&t-lock<.09;
  const countdown=clamp((crash-t)/(crash-lock));
  for(const edge of [true,false]){
    if(!edge&&(!fixed||stage.world))break;
    const radius=edge?r:r*countdown;
    let last=point(0,radius);
    for(let i=1;i<=64;i++){
      const next=point(tau*i/64,radius);
      if(last.depth>.5&&next.depth>.5&&(fixed||(i+Math.floor(t*24))%8<5)){
        if(edge)p.beam(last.x,last.y,next.x,next.y,flash?4:2,ink[fixed?3:4]);
        p.line(last.x,last.y,next.x,next.y,ink[flash?7:6]);
      }
      last=next;
    }
  }
  if(fixed){
    for(let i=0;i<4;i++){
      const a=i*tau/4,tip=point(a,.28),outer=point(a,.88);
      p.beam(tip.x,tip.y,outer.x,outer.y,2,danger[5]);
    }
  }
}

export function shellEffects(stage,w,dir,pitch,sockets,player,fist,cue){
  const {project,unit}=stage,{time:t,move}=w.clock;
  const pos=shellAnchor(anchor,w),ground=project(t>=w.shell.crash?w.aim:w.boss.position,.02),foot=project(pos,w.height);
  if(foot.depth<.5||t>=move.recover)return;
  const dot=unit*6.32/Math.max(2,project(pos,w.height+.97).depth);
  const pose=shellFrame(w,dir);
  if(!stage.world){
    const offset=punchOffset(w,pose,pitch);
    foot.x+=offset.x*dot;
    foot.y+=offset.y*dot;
  }
  const tips=i=>sockets(foot,dot,i,pose.dir,pitch,shellArt);
  const ports=tips(pose.index),hand=fist?project(w.airborne?fist.palm:fist.claw):ports[4];
  slash(stage,w.boss,t-move.impact,shellRadii[0],75*Math.PI/180,.73,1);
  disc(stage,w.aim,shellRadii[3],t-w.shell.crash,.41,danger);
  if(!stage.world&&t>=move.impact&&t<move.impact+.2)
    groundArc(stage,w.boss.position,shellRadii[0],water[6],2,w.boss.yaw,75*Math.PI/180);
  if(!stage.world&&t>=w.shell.crash&&t<w.shell.crash+.2)groundArc(stage,w.aim,shellRadii[3],water[6],2);
  const {spin,kick,launch,apex,lock,crash}=w.shell;
  const mark=move.markers[w.clock.cursor];
  if(t>=move.signal&&t<move.release){
    const p=stage.skin(hand);
    p.glow(hand.x,hand.y,23*dot,water[5],.6);
  }
  if(t>=move.release&&t<1.18){
    const trail=[],p=stage.skin(hand);
    for(let j=Math.max(4,pose.index-4);j<=pose.index;j++){
      const {x,y}=tips(j)[4];
      trail.push({x,y,w:(j-pose.index+5)/5});
    }
    if(!stage.world){
      if(fist)fist.streak();
      else spray(p,trail,t,17*dot);
      if(t>=move.impact&&t<1.12)star(p,hand.x,hand.y,18*dot,gold[7]);
    }
  }
  if(w.slide>0&&t<move.shell.settle+.37)skid(stage,w,t);
  if(t>=1.42&&t<1.76)burst(stage.ground,ground,ground.scale*2.1,(t-1.42)/.34,earth);
  if(t>=spin-.14&&t<kick+.15||t>=launch-.04&&t<apex)streams(stage.stream,w,pose,ports,foot,ground,dot,pitch,stage,fist);
  if(t>=launch-.02&&t<launch+.31){
    const pad=t<launch?ground:project(w.origin,.02);
    burst(stage.ground,pad,pad.scale*2.3,(t-launch+.02)/.33,water);
  }
  for(const beat of move.markers){
    if(beat.event!=='whirl')continue;
    if(stage.world)disc(stage,w.boss.position,shellRadii[beat.i],t-beat.at,.37);
    else if(t>=beat.at&&t<beat.at+.17)
      groundArc(stage,w.boss.position,shellRadii[beat.i],water[6],2);
  }
  if(t>=kick&&t<crash){
    if(w.airborne)landingMarker(stage,w);
    const core=t<launch?stage.local(w.boss,0,1.5,.6):hand;
    guardBreak(stage,foot,dot,core,w,cue);
  }else if(mark?.event==='impact')cue?.(hand);
  else if(mark?.event==='whirl'){
    const left=mark.at-t;
    if(left<.42){
      const r=shellRadii[mark.i]*ground.scale;
      const c=cue?gold:water,sy=Math.max(.18,sin(shellArt.angles[pitch]*tau/360));
      const floor=stage.ground;
      if(!stage.world){
        groundArc(stage,w.boss.position,shellRadii[mark.i],c[4],2);
        ripple(floor,ground.x,ground.y,r*clamp(left/.42),sy,c[6],1,t,.43);
      }
      if(cue){
        const a=Math.atan2(player.position.x-pos.x,player.position.z-pos.z)-w.boss.yaw;
        cue(stage.local(w.boss,1.64*sin(a),.92,1.64*cos(a)));
      }
    }
  }
  if(t>lock&&t<crash){
    // Project the committed path, including depth, into this camera's view.
    const from=project(w.origin,shellPeak),to=project(w.aim,.02);
    const dx=from.x-to.x,dy=from.y-to.y,len=Math.max(1,Math.hypot(dx,dy));
    const speed=Math.sqrt(w.diveProgress),behind=stage.world?stage.stream.along(from,to):stage.ground;
    for(let j=0;j<12;j++){
      const u=(t*3.2+j*.38)%1,x=foot.x+dot*(j%2?1:-1)*(77+17*sin(j*7));
      const y=foot.y-dot*(32+u*110),trail=dot*(14+64*u)*speed/len;
      behind.beam(x,y,x+dx*trail,y+dy*trail,1+dot,water[4+j%3]);
    }
  }
  if(t>=crash&&t<crash+.62){
    const u=(t-crash)/.62,floor=stage.ground;
    crater(floor,ground,shellRadii[3]*ground.scale,u);
    burst(floor,ground,shellRadii[3]*ground.scale,u,['block','parry'].includes(w.outcome)?gold:water);
    if(u<.19)star(floor,ground.x,ground.y,dot*31*(1-u/.19),gold[7]);
  }
}
