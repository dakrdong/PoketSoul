import {edge} from './strike-fx.js';
import {clamp,water,gold,earth,tau,star,ripple} from './pixel-stage.js';
import {danger,guardBreak,brokenRim} from './guard-break.js';
import {hydroArt,hydroFrame,hydroRange,curtainX,jetRadius,pumpRadius,jetEnd,jetStart} from './hydro.js';

const {sin,cos}=Math;
function lane(stage,axis,w,side){
  const floor=stage.ground,r=side?jetRadius:pumpRadius,c=side?water:danger;
  const offset=z=>side?side*curtainX(w,z):0;
  const {time:t,move:m}=w.clock;
  const live=side?t>=w.hydro.open:t>=m.impact;
  if(stage.world&&live){
    // The whole lane is active immediately, not just the foam at its end.
    const pulse=side?.74:.85+.15*Math.cos(21*t);
    for(const sign of [-1,1]){
      const pt=z=>stage.local(axis,offset(z)+sign*r,.105,z);
      for(let i=0;i<8;i++){
        const z=jetStart+(jetEnd-jetStart)*i/8;
        edge(stage,pt(z),pt(z+(jetEnd-jetStart)/8),side?.095:.158,c,pulse);
      }
    }
    return;
  }
  for(const edge of [-1,1]){
    let last;
    for(let j=0;j<=24;j++){
      const z=jetStart+(jetEnd-jetStart)*j/24;
      const q=stage.local(axis,offset(z)+edge*r,.045,z);
      if(last&&q.depth>1&&last.depth>1){
        floor.beam(last.x,last.y,q.x,q.y,side?2:3,c[2]);
        if(!side||(j+Math.floor(w.clock.time*15))%4)
          floor.line(last.x,last.y,q.x,q.y,c[side?5:4]);
        if(!side&&j%5===0){
          const point=stage.local(axis,edge*r*.69,.05,z+.18);
          floor.line(q.x,q.y,point.x,point.y,danger[6]);
        }
      }
      last=q;
    }
  }
}

// Start exactly on the rendered port. Join the simulated lane in world
// space and vary the width with perspective. Keep a whole jet on one
// layer so there is no round seam in the middle when facing the camera.
function stream(stage,axis,w,port,side){
  const t=w.clock.time,points=[],power=!side,r=side?jetRadius:pumpRadius;
  const start=side?1.68:2.6;
  stage.emit?.(port.world,'water',power?1.18:.93,3.2);
  const floor=stage.ground;
  const forward=stage.local(axis,0,0,3).depth<stage.local(axis,0,0,0).depth;
  const sculpted=stage.sanctuary&&port.world;
  if(sculpted){
    const end=stage.local(axis,side?side*curtainX(w,jetEnd):0,.54,jetEnd);
    stage.sanctuary.jet(port.world,end.world,r*.84,t,side>0?1:0,1,power?.49:1);
  }
  const painter=stage.world?stage.stream.tube():forward?stage.stream:floor;
  for(let j=0;j<=32;j++){
    const u=j/32,z=start+(jetEnd-start)*u;
    const x=side?side*curtainX(w,z):0;
    const a=stage.local(axis,x,.54+(power?.74:1.36)*(1-clamp(u*4))**2,z);
    if(j===10||j===19||power&&j%8===0)stage.emit?.(a.world,'water',power?1.02:.81,power?3.45:2.95);
    const join=clamp(1-u*5);
    if(join&&port.world&&a.world){
      const p=a.world,b=port.world;
      Object.assign(a,stage.project({x:p.x+(b.x-p.x)*join,y:p.y+(b.y-p.y)*join,z:p.z+(b.z-p.z)*join}));
    }else{
      if(port.depth)a.depth+=(port.depth-a.depth)*join;
      a.x+=(port.x-a.x)*join;
      a.y+=(port.y-a.y)*join;
    }
    const phase=t*24-j*1.5+side;
    a.r=Math.min(48,r*a.scale*(.82+.055*sin(phase))*(1-.65*join));
    a.f=sin(phase);
    if(a.depth<1)break;
    points.push(a);
    if(stage.world&&j>1){
      // Detach sheets of spray from the jet, on ballistic paths that
      // travel with the flow instead of bright bands glued to the camera.
      const phase=(t*2.38+j*.38197)%1,k=1-phase;
      const wind=(j%2?1:-1)*(r+.12+phase*(.25+r*.47));
      const point=v=>stage.local(axis,x+wind,.5+4*v*(1-v)*r*1.32-.32*v,z+v*1.7);
      const cap=point(phase),tail=point(Math.max(0,phase-.086));
      if(cap.depth>.65&&tail.depth>.65)
        stage.over(cap.depth).along(tail,cap).beam(cap.x,cap.y,tail.x,tail.y,Math.max(1,.058*cap.scale*k),water[j%3+4]);
    }
    if(j>3&&j%3===0){
      const q=stage.local(axis,x,.03,z);
      ripple(floor,q.x,q.y,a.r*1.48,.22,water[5],1,t+j,.53);
    }
  }
  if(sculpted)return;
  for(const [size,ink,shift] of [[2.04,1,0],[1.94,2,0],[1.67,3,0],[1.09,4,.1],[.61,5,.14],[.21,7,.18]]){
    for(let j=1;j<points.length;j++){
      const a=points[j-1],b=points[j];
      (painter.along?.(a,b)??painter).beam(a.x+a.f*a.r*shift,a.y-a.r*shift,b.x+b.f*b.r*shift,b.y-b.r*shift,
        Math.max(1,(a.r+b.r)*.5*size*(1+.11*b.f)),water[ink]);
    }
  }
  for(let j=1;j<points.length-1;j++){
    const a=points[j],b=points[j+1],p=painter.along?.(a,b)??painter;
    const k=j%2?1:-1,x=k*a.r*(1.17+.31*a.f),y=.5*a.r*cos(t*19-j*2);
    p.beam(a.x+x,a.y+y,b.x+x,b.y+y,Math.max(1,a.r*.15),water[4+j%4]);
    if(j%4===0)star(p,a.x+x*1.25,a.y-y,a.r*.26,water[6]);
    if(power&&j%6===Math.floor(t*21)%6)p.arc(a.x,a.y,a.r*1.08,1.5,phaseOf(j,t),phaseOf(j,t)+3.9,water[7]);
  }
}
const phaseOf=(i,t)=>i*2.4+t*11;

// Spray breaks out on both sides of the player and follows the knockback.
function pumpContact(stage,w,player){
  const hit=w.pumpHit;
  if(!hit)return;
  const age=w.clock.time-hit.time;
  brokenRim(stage,hit.shield,age);
  if(!hydroRange(w,player)||player.roll)return;
  const at=stage.project(player.position,.5+player.height);
  if(at.depth<1)return;
  const p=stage.over(at.depth);
  const {x,y,scale:r}=at,kick=1-clamp(age/.26),t=age*19;
  for(const side of [-1,1])for(let i=0;i<9;i++){
    const u=(age*3.4+i*.382+side*.14+1)%1;
    const lift=(.36+.22*sin(i*7+side)+kick*.41)*4*u*(1-u);
    const px=x+side*r*(.31+u*(.53+.24*sin(i*13+side)+kick*.35));
    const py=y+r*(.19+.19*cos(i*5)-lift+.35*u);
    const size=Math.max(.7,r*(.09+.028*sin(i*6))*(1-u));
    p.beam(px,py,px-side*size*1.7,py+size*(1-u*3),size*1.85,water[3+i%3]);
    p.circle(px,py,size*.76,water[7]);
  }
}

export function hydroEffects(stage,w,foot,dot,dir,pitch,player,visible,{sockets,gather,jet,splash,fist,cue}){
  const {time:t,move}=w.clock,{open,close,stop}=w.hydro;
  const index=hydroFrame(w);
  if(index<0)return;
  const {ground,project}=stage,axis={position:w.origin,yaw:w.boss.yaw};
  const ports=sockets(foot,dot,index,dir,pitch,hydroArt);
  if(fist)fist.ports.forEach((v,i)=>{ports[i]=stage.project(v);});
  const mouth=fist?stage.project(fist.mouth):ports[5];
  const burst=t-move.impact,parried=w.outcome==='parry';
  if(t<close){
    if(cue){
      const dx=player.position.x-w.origin.x,dz=player.position.z-w.origin.z;
      const z=dx*sin(axis.yaw)+dz*cos(axis.yaw);
      const side=Math.sign(dx*cos(axis.yaw)-dz*sin(axis.yaw));
      cue(stage.local(axis,side*curtainX(w,z),.68,z),.82);
    }
    for(const s of [-1,1]){
      if(w.cutStreams.has(s)&&!(w.answer?.curtain&&w.answer.side===s&&t<w.answer.at))continue;
      const port=ports[s<0?0:1];
      if(t>open-.2)lane(stage,axis,w,s);
      if(t<open){
        if(visible&&t>.27)gather(stage.skin(port),port,dot*(5+14*clamp((t-.27)/.53)),t,t>open-.09,s);
      }else{
        stream(stage,axis,w,port,s);
        if(visible)stage.skin(port).glow(port.x,port.y,dot*23,water[5],.65);
      }
    }
  }else if(burst<0){
    lane(stage,axis,w,0);
    if(visible){
      const u=(t-close)/(move.impact-close);
      gather(stage.skin(mouth),mouth,dot*(6+22*u),t,false);
      guardBreak(stage,foot,dot,mouth,w,cue);
    }
  }else if(parried){
    if(!visible||burst>.76)return;
    const source=project(w.aim,.72),u=burst/.24;
    if(source.depth>1)jet(stage.over(source.depth),source,mouth,12*dot,t,1,u,(u-.5)/.8,gold,false);
    splash(stage.skin(mouth),mouth,dot*55,(burst-.15)/.54,gold);
  }else if(t<stop){
    lane(stage,axis,w,0);
    stream(stage,axis,w,mouth,0);
    pumpContact(stage,w,player);
    if(visible){
      const p=stage.skin(mouth);
      p.glow(mouth.x,mouth.y,dot*36,water[5],.73);
      if(burst<.12)star(p,mouth.x,mouth.y,32*dot*(1-burst/.12),water[7]);
    }
  }
  if(!visible)return;
  if(burst>=0&&burst<.58){
    for(const s of [-1,1])for(let i=0;i<12;i++){
      const u=(burst*1.8+i*.38197)%1;
      const q=stage.local(w.boss,s*(1.1+u*.55),.04+.52*u*(1-u),-u*1.35);
      if(q.depth>1)(ground.at?.(q.depth)??ground).circle(q.x,q.y,1+2*(1-u),earth[2+i%3]);
    }
  }
  if(t>=stop&&t<stop+1.65){
    for(const port of ports.slice(0,2))for(let i=0;i<12;i++){
      const u=((t-stop)*1.35+i*.382)%1;
      const fade=clamp((stop+1.65-t)*2)*(1-u);
      if(port.world){
        const vapor=stage.project({x:port.world.x+sin(i*4+t*6)*(.1+u*.25),z:port.world.z+u*.25*cos(i*14)},port.world.y+u*1.44);
        if(vapor.depth>.4)stage.over(vapor.depth).circle(vapor.x,vapor.y,vapor.scale*(.09+u*.17),water[6+i%2],.6*fade);
      }else stage.skin(port).circle(port.x+sin(i*4+t*6)*dot*(5+u*12),port.y-u*dot*65,dot*(4+u*8),water[6+i%2],.6*fade);
    }
  }
}
