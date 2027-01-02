import {Vector3} from 'three';
import {beatSeconds} from './boss-rhythm.js';
import {amethyst as plume,edge,rim,disc} from './strike-fx.js';
import {clamp,tau,ice,earth,gold,star} from './pixel-stage.js';
import {guardBreak,danger} from './guard-break.js';
import {footprint,bands,bandIndex,gapAngle,safeHalf,groupOf,orbEnd,rallyBlast} from './fortress.js';

const {sin,cos,PI}=Math;
function core(stage,v,r,c,energy=1){
  const q=stage.project(v);
  if(q.depth<.56||r<.002)return;
  const size=Math.max(1,q.scale*r),p=stage.over(q.depth-r*.78);
  p.glow(q.x,q.y,size*2.48,c[3],.51*energy);
  p.circle(q.x,q.y,size,c[3]);
  p.circle(q.x,q.y,.78*size,c[5]);
  star(p,q.x,q.y,size*.73,c[7]);
}
function shatter(stage,center,u,scale,c,fall=false){
  if(u<0||u>=1)return;
  const pos=new Vector3(),n=stage.calm?9:24;
  for(let i=0;i<n;i++){
    const a=i*2.39996,h=.54+(i*23%13)*.083,d=.24+.077*(i%8);
    const sample=t=>{
      pos.copy(center);pos.x+=cos(a)*d*scale*t;pos.z+=sin(a)*d*scale*t;
      pos.y+=scale*(h*t-1.32*t*t);
      return stage.project(pos,Math.max(.038,pos.y));
    };
    const b=sample(u);
    if(pos.y<0)continue;
    const a0=sample(Math.max(0,u-(fall?.045:.12)));
    edge(stage,a0,b,(fall?.13:.066)*scale,c,1-u*.73);
  }
}
function pulse(stage,at,duration,r,c){
  if(duration<0||duration>=.4)return;
  const k=duration/.4,center=at.clone().setY(.11);
  rim(stage,{position:center,yaw:0},r*(1-(1-k)**3),.14,PI,.22,1-k,c);
  stage.emit(center,c===plume?'fever':'parry',2.42*(1-k)**3,r*1.16);
  shatter(stage,center,k,r*.88,earth,true);
}
function chamber(stage,port,r,c){
  if(!port||port.visible===false||r<=0)return;
  const {tip,direction}=port;
  const front=tip.clone().addScaledVector(direction,.04);
  core(stage,front,r,c);
  edge(stage,stage.project(tip),stage.project(front.addScaledVector(direction,r*2.8)),r*.78,c);
}
function groundAttack(stage,w,p,cue,hand){
  const {clock:{time:t,move:m},boss,fort:f,ports}=w,hammer=m.id==='gauntlet';
  const {beats}=m;
  let point;
  for(const {i,at} of beats){
    const age=t-at;
    if(age<-.46||age>.4)continue;
    const {position,r}=footprint(w,i);
    const fist=hammer&&i!==3||!hammer&&i===4;
    const c=hammer&&i===3?plume:ice;
    disc(stage,position,r,age,.42,c,true);
    if(age<0&&age>-.27&&fist&&hand){
      const hands=hammer&&i===2?[hand.palm,hand.claw]:[i===1?hand.palm:hand.claw];
      for(const v of hands)if(v){
        const from=v.clone().addScaledVector(f.n,-.64).setY(v.y+.87);
        edge(stage,stage.project(from),stage.project(v),.17,ice,clamp((age+.27)/.17));
      }
    }
    pulse(stage,position,age,r,c);
    if(age<=0&&cue){
      point=fist&&hand?(i===1?hand.palm:hand.claw):
        !hammer&&i===5?hand?.mouth:position.clone().lerp(p.position,.74).setY(.25);
    }
    if(hammer&&ports&&i<3&&age>-.35&&age<.13){
      const k=1-Math.abs(age+.11)/.24;
      ports.forEach((port,j)=>{
        if(j<=7&&(i===2||groupOf(j)===i))chamber(stage,port,(j?.258:.52)*k,plume);
      });
    }
  }
  if(hammer&&t>1.82&&t<2.64&&ports)chamber(stage,ports[0],.54*clamp((t-1.82)/.55),plume);
  if(cue)cue(stage.project(point??p.position,point?.y??.63),1.14);
}

function fault(stage,w,p,cue,foot,dot){
  const {clock:{time:t,move:m}}=w;
  for(const {at,i} of m.beats){
    const age=t-at;
    if(age< -beatSeconds||age>.32)continue;
    const b=bandIndex(i),lo=bands[b],hi=bands[b+1],c=i===3?danger:plume;
    const k=clamp(1+age/beatSeconds)*clamp(1-age/.32);
    for(let j=0;j<4;j++){
      const axis={position:{x:0,z:0},yaw:gapAngle(i)+(j+.5)*PI/2};
      const half=PI/4-(i===3?0:safeHalf);
      const r=i<3?hi-(hi-lo)*k:lo+(hi-lo)*k;
      const border=i===3&&age<0?Math.max(.65,k):k;
      for(const radius of [lo,hi])if(radius&&radius<19.5)rim(stage,axis,radius,.125,half,.12,border,c);
      if(age<0&&r>.1)rim(stage,axis,r,.155,half,.09,k,c);
      if(i!==3)for(const s of [-1,1]){
        const end=d=>stage.local(axis,d*sin(s*half),.122,d*cos(half));
        edge(stage,end(lo),end(hi),.084,c,k);
      }
      if(age>=0){
        for(let n=0;n<6;n++){
          const a=axis.yaw+half*(n-2.5)/3;
          const d=lo+(hi-lo)*(.4+.33*sin(5*n)),h=(1+n%3)*sin(PI*age/.32)*.49;
          edge(stage,stage.project({x:sin(a)*d,z:cos(a)*d},.02),
            stage.project({x:sin(a)*(d+.13),z:cos(a)*(d+.13)},h),.15,c,k);
        }
      }
    }
  }
  if(t<4&&w.ports){
    const top=w.ports[0];
    chamber(stage,top,.56*clamp((t-1)/2.84),danger);
    guardBreak(stage,foot,dot,stage.project(top.tip),w,null);
  }
  if(cue)cue(stage.project(p.position,.38),1.11);
}

function projectile(stage,from,to,u,r,c,spin){
  const pos=new Vector3().lerpVectors(from,to,u);
  const head=stage.project(pos),line=stage.stream.tube();
  if(head.depth<.5)return head;
  // Twisted filaments taper behind the moving core. Each segment tests its own depth.
  const tail=Math.min(.31,2.6/Math.max(.1,from.distanceTo(to)),u);
  const side=new Vector3().subVectors(to,from).cross(new Vector3(0,1,0)).normalize();
  for(const s of [-1,0,1]){
    let prev=head;
    for(let j=1;j<=10;j++){
      const v=j/10,a=v*5+spin;
      const q=new Vector3().lerpVectors(from,to,u-v*tail).addScaledVector(side,s*r*cos(a));
      q.y+=s*r*sin(a);
      const end=stage.project(q);
      if(end.depth>.5)line.along(prev,end).beam(prev.x,prev.y,end.x,end.y,
        Math.max(1,head.scale*r*(1-v*.91)*(s?.26:1.4)),c[s?6:4],1-.82*v);
      prev=end;
    }
  }
  core(stage,pos,r,c);
  stage.emit(pos,c===gold?'parry':'fever',1.66,2.04);
  return head;
}

// Lock the aim on the original beat. The orb then pinches down in the
// muzzle before a straight, depth-tested lance crosses the entire lane.
function batteryCharge(stage,port,r,t,u,initial,main){
  if(port.visible===false)return;
  const {tip,direction}=port;
  const lift=.54+.31*u+.04*Math.sin(13*t);
  const radius=r*Math.max(initial,lift);
  chamber(stage,port,radius,plume);
  stage.emit(tip,'fever',1.3*radius,2.35);
  if(stage.calm)return;
  const n=main?5:2;
  for(let i=0;i<n;i++){
    const f=(t*1.62+i/n)%1;
    const a=i*2.4+t*3;
    const q=tip.clone().addScaledVector(direction,r*(.3+.85*(1-f)));
    const spread=r*(.65+1.25*(1-f));
    q.x+=cos(a)*spread;
    q.y+=sin(a)*spread;
    core(stage,q,r*.13*f,ice,.62);
  }
}

function lance(stage,port,shot,t,r){
  const fire=rallyBlast(shot.at);
  const {tip}=port;
  if(t<fire){
    const u=clamp((t-shot.t)/(fire-shot.t));
    const k=clamp((fire-t)/.108);
    batteryCharge(stage,port,r*(.37+.63*k),t,u,1-u*.48,true);
    return stage.project(tip);
  }
  const u=clamp((t-fire)/(shot.at-fire));
  const front=tip.clone().lerp(shot.end,u);
  const a=stage.project(tip),b=stage.project(front);
  const kick=1-clamp((t-fire)/.115);
  chamber(stage,port,r*(.49+.82*kick),ice);
  stage.emit(tip,'fever',(stage.calm?1.45:3.2)*kick,3.5);
  if(u>0&&Math.min(a.depth,b.depth)>.46){
    const beam=stage.stream.tube().along(a,b);
    const size=Math.max(1,r*(a.scale+b.scale)*.29);
    const width=size*(.68+.46*kick);
    beam.beam(a.x,a.y,b.x,b.y,width*1.62,plume[2],.72);
    beam.beam(a.x,a.y,b.x,b.y,width,plume[4]);
    beam.beam(a.x,a.y,b.x,b.y,Math.max(1,width*.52),ice[7]);
  }
  core(stage,front,r*.56,ice);
  stage.emit(front,'fever',1.53,2.6);
  return b;
}

function battery(stage,w,p,cue){
  const {fort:f,ports,clock:{time:t,move:m}}=w;
  if(!ports)return;
  const orb=m.id==='rally';
  if(!orb){
    for(const {at,i} of m.beats){
      const age=t-(at-3);
      // Each section of the battery keeps its own echo between the call
      // (three seconds before contact) and release, even on the syncopated bars.
      if(age<-.14||f.shots[i])continue;
      const k=clamp(1+age/.14),flash=clamp(1-age/.29);
      const pressure=clamp(age/(3-.32));
      ports.forEach((port,j)=>{
        if(groupOf(j)!==i)return;
        batteryCharge(stage,port,(i===3?.68:.38)*k,t,pressure,flash,j===0);
      });
    }
  }else if(!f.shots[0]&&ports[0].visible!==false){
    const charge=clamp(t/1.97);
    chamber(stage,ports[0],charge*.69,plume);
    for(let j=0;j<10;j++){
      const v=(t*1.32+j*.31)%1,a=t*2.1+j*2.4;
      const q=ports[0].tip.clone().add(new Vector3(cos(a),sin(a),cos(a*2)).multiplyScalar((1-v)*2.37));
      core(stage,q,.091*v*charge,ice);
    }
  }
  let pin;
  for(const {i,at} of m.beats){
    const shot=f.shots[i];
    if(!shot)continue;
    const port=ports[shot.port],r=orb?.30+.066*i:i===3?.43:.226;
    const u=clamp((t-shot.t)/(at-shot.t));
    if(t<=at){
      const end=shot.end;
      if(!shot.block)disc(stage,end,footprint(w,i).r,t-at,.31,plume,true);
      if(orb){
        pin=lance(stage,port,shot,t,i===0?.69:.50+.047*i);
        continue;
      }
      ports.forEach((gun,j)=>{
        if(groupOf(j)===i&&j!==shot.port){
          if(u<.30)chamber(stage,gun,.30*(1-u/.30),ice);
          const front=new Vector3().lerpVectors(gun.tip,end,u);
          const back=new Vector3().lerpVectors(gun.tip,end,Math.max(0,u-.21));
          edge(stage,stage.project(back),stage.project(front),.086,plume,.83);
        }
      });
      pin=projectile(stage,port.tip,end,u,r,plume,t*21);
      if(u<.36)chamber(stage,port,r*(1.16-u*2),ice);
    }else if(shot.bounce){
      const back=m.beats[i+1]?(at+m.beats[i+1].at)*.5:orbEnd;
      if(t<back)projectile(stage,shot.bounce,port.tip,(t-at)/(back-at),r+.046,gold,-t*24);
    }else if(shot.result!=='parry'&&t<at+.33){
      shatter(stage,shot.end,(t-at)/.33,1.67,plume);
    }
    if(!orb&&shot.result==='parry'&&t-at<.31)chamber(stage,port,.39*clamp(1-(t-at)/.31),gold);
  }
  if(cue)cue(pin??stage.project(p.position,.67),orb?1.32:1);
  const age=t-f.down;
  if(f.down&&age<.72){
    const at=ports[0].tip;
    shatter(stage,at,age/.72,6.65,gold);
    stage.emit(at,'fever',4*(1-age/.72),6.6);
    core(stage,at,1.6*(1-age/.72),gold);
    ports.forEach(port=>chamber(stage,port,.39*clamp(1-age/.48),ice));
  }
}
export function fortressEffects(stage,w,p,cue,hand,foot,dot){
  if(!w.fort)return;
  switch(w.clock.move.id){
    case 'fault':return fault(stage,w,p,cue,foot,dot);
    case 'echo':case 'rally':return battery(stage,w,p,cue);
    default:return groundAttack(stage,w,p,cue,hand);
  }
}
