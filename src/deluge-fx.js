import {plateMeter} from './link-fx.js';
import {calling} from './beam-clash.js';
import {rim,edge as glowLine} from './strike-fx.js';
import {clamp,ramp,gold,water,earth,tau,groundArc} from './pixel-stage.js';
import {breakOnWall,floorWash} from './water-motion.js';
import {wallHalf,wallDepth,sealReach,chargeSeconds,wallSeconds} from './deluge.js';
import {hydroArt,hydroFrame} from './hydro.js';

const {sin,cos,max,min}=Math;
const rune=ramp('26162e 503569 8642be b457ec e277ff fac0ff fff1ff ffffff');
const safe=ramp('091927 083345 115955 169576 21d69c 68ffd7 adffdb fffff2');
const stone=ramp('111021 25243a 36374c 515771 687791 98a5b3 b4b9c6 dcd5d1');
const edge=(p,a,b,width,c,alpha=1)=>{
  if(a.depth>.45&&b.depth>.45)(p.along?.(a,b)??p).beam(a.x,a.y,b.x,b.y,width,c,alpha);
};
// Free camera: keep the nearest objective discoverable behind the player.
function guide(stage,f,player){
  const score=s=>(s.wall?s.wall.left+chargeSeconds:s.charge)-.2*s.position.distanceTo(player.position);
  const site=f.field.seals.reduce((a,b)=>score(a)>score(b)?a:b);
  const q=stage.project(site.wall?site.wall.hide:site.position,.25);
  const {width:w,height:h,unit:k}=stage;
  if(q.depth>.4&&q.x>0&&q.x<w&&q.y>0&&q.y<h)return;
  const angle=Math.atan2(q.depth<=0?h:q.y-.55*h,(q.depth<=0?-1:1)*(q.x-w*.5));
  const x=w*(.5+.32*cos(angle)),y=h*(.52+.26*sin(angle)),p=stage.hud??stage.stream;
  const c=site.wall?safe:gold;
  for(const j of [-1,1])for(const width of [5,2])
    p.beam(x,y,x-7*k*cos(angle+j*.64),y-7*k*sin(angle+j*.64),k*width,c[width===5?0:5]);
}
function bolt(p,x,y,k,c){
  const shape=[[0,-8],[6,-8],[1,-1],[5,-1],[-5,9],[-2,2],[-6,2]];
  for(const [s,ink] of [[1.35,c[0]],[1,c[5]],[.64,c[7]]])
    p.poly(shape.map(([a,b])=>[x+a*k*s,y+b*k*s]),ink);
}
function beacon(stage,site,t,near){
  const {position}=site;
  const p=stage.project(position,.27);
  if(p.depth<.45||p.x< -2*p.scale||p.x>stage.width+2*p.scale)return;
  if(!stage.world){
    groundArc(stage,position,sealReach,gold[2],2);
    groundArc(stage,position,sealReach-.1,gold[near?6:4],1);
    const half=Math.PI*site.charge/chargeSeconds;
    if(half>0)groundArc(stage,position,sealReach-.2,gold[6],2,half,half);
    if(!near)bolt(stage.ground,p.x,p.y,max(.45,min(1.2,p.scale*.031)),gold);
  }
  if(!near&&!site.charge)return;
  const intensity=site.charge/chargeSeconds;
  for(let i=0;i<3+intensity*5;i++){
    const u=(t*(.39+i%5*.08)+i*.382)%1,a=i*2.399+t*.49;
    const r=(1.17-.48*u)*(.8+.22*sin(i*5.));
    const at=h=>stage.project({x:position.x+cos(a)*r,z:position.z+sin(a)*r},.06+h*(.29+intensity*.92));
    edge(stage.stream,at(u),at(u*.91),max(1,stage.unit*1.2),gold[i%3+4],sin(u*3.14));
  }
  stage.emit?.(p.world,'lightning',.19+intensity*.45,1.95);
}

export function drawSeals(stage,w,player){
  const field=w.field,near=field.nearby(player.position);
  for(const site of field.seals){
    if(site.wall)rampart(stage,site.wall,field.time);
    else beacon(stage,site,field.time,near===site);
    plateMeter(stage,w,site,near===site);
  }
}

function rampart(stage,wall,t){
  const {normal:n,right:r,position:pos,hide,height:h,side}=wall;
  const at=(x,y,z)=>stage.project({x:pos.x+r.x*x+n.x*z,z:pos.z+r.z*x+n.z*z},y*h);
  const shade=wall.covered?safe:gold;
  if(!stage.sanctuary){
  const panel=(a,b,c,d,color)=>{
    if(min(a.depth,b.depth,c.depth,d.depth)<.42)return;
    stage.over((a.depth+b.depth)/2).poly([a,b,c,d].map(q=>[q.x,q.y]),color);
  };
  const p=stage.stream;
  const L=wallHalf/5;
  for(let i=-2;i<=2;i++){
    const x=i*2*L,y=2.91-.19*Math.abs(i),d=wallDepth;
    const a=x-L,b=x+L;
    for(const s of [-1,1]){
      const z=d*s;
      panel(at(a,0,z),at(b,0,z),at(b,y,z),at(a,y,z),stone[2+(i&1)]);
      panel(at(x+s*L,0,d),at(x+s*L,0,-d),at(x+s*L,y,-d),at(x+s*L,y,d),stone[1]);
      const line=(l,u,m,v,w,c)=>edge(p,at(l,u,z+s*.024),at(m,v,z+s*.024),w,c);
      line(a,0,a,y,2,stone[0]);
      line(a+.04,.1,a+.04,y,1,stone[5]);
      for(const bar of [.28,y-.25,y-.08])line(a,bar,b,bar,2,bar===y-.25?shade[4]:stone[5]);
      if(i===0)line(x,.38,x,y-.35,2,shade[5]);
      else{
        const c=shade[i%2?4:5];
        line(a,y*.49,x,y*.62,1.5,c);
        line(x,y*.62,b,y*.49,1.5,c);
        line(x,y*.62,x,y-.25,1.5,c);
      }
    }
    panel(at(a,y,d),at(b,y,d),at(b,y,-d),at(a,y,-d),stone[6]);
  }
  }
  // Project both edges of the actual shadow from the moving source.
  if(wall.r>.1)for(const s of [-1,1]){
    const boundary=z=>s*(wallHalf-.16)*(1+z/wall.r)-wall.offset*z/wall.r;
    for(let j=0;j<10;j++){
      const z=.56+j*.48,q=at(boundary(z),.06,side*z);
      if(Math.abs(boundary(z))>7||(q.world&&Math.hypot(q.world.x,q.world.z)>9.35))break;
      edge(stage.ground,q,at(boundary(z+.31),.06,side*(z+.31)),1.15,safe[5],1-j*.07);
    }
  }
  const half=Math.PI*wall.left/wallSeconds;
  groundArc(stage,hide,.76,safe[4],1.3,half,half);
  stage.emit?.(hide,'heal',.56*h,2.7);
  const dt=wallSeconds-wall.left;
  if(dt<.76||wall.left<.75){
    const u=clamp((wall.left<.75?.75-wall.left:dt)/.76);
    for(let j=0;j<14;j++){
      const a=j*2.4;
      const q=stage.project({x:pos.x+cos(a)*(1.2+u),z:pos.z+sin(a)*(1+u)},.04+u*(1-u)*(1+j%8));
      if(q.depth>.5)stage.over(q.depth).circle(q.x,q.y,max(1,(1-u)*q.scale*.12),j%3?stone[j%6]:earth[5]);
    }
  }
}

function drawPressure(stage,w,origin,end,t){
  const v=clamp((w.flood.stop-t)*8);
  const age=t-w.flood.impact;
  const b=stage.project(end);
  const radius=(.59+.035*sin(44*t))*v;
  stage.sanctuary.jet(origin,end,radius,t,0,0,.49);
  stage.emit(origin,'water',.78*v,2.48);
  stage.emit(end,'water',1.76*v,2.78);
  for(let j=0;j<3;j++){
    const s=(t*1.9+j/3)%1;
    stage.emit(origin.clone().lerp(end,s),'water',.58*v,2.35);
  }
  if(w.flood.wall)breakOnWall(stage,w.flood.wall,end,age,v);
  else if(b.depth>.48){
    const at=stage.project(end,.045);
    floorWash(stage.stream,at,at.scale*1.3,(age*1.83)%1,water);
  }
}

export function delugeEffects(stage,w,foot,dot,dir,pitch,player,{sockets,fist,gather}){
  const f=w.flood,t=f.time,age=t-f.impact;
  if(t>=f.stop)return;
  const ports=fist?null:sockets(foot,dot,hydroFrame(w),dir,pitch,hydroArt)
    .map(p=>({...p,depth:foot.depth-p.near/45,scale:foot.scale}));
  const mouth=fist?stage.project(fist.mouth):ports[5];
  const end=f.hitPoint,src=fist?.mouth??w.boss.position.clone().setY(2.8);
  // Bracket only the actual end of the beam. A wall takes the pressure
  // in its own plane, leaving the protected side clear.
  if(stage.world&&age>-.65){
    const c=f.covered?safe:rune,k=clamp(1+age/.65);
    if(f.covered){
      const {right}=f.wall;
      for(const side of [-1,1]){
        const pole=y=>stage.project({x:end.x+side*.68*right.x,z:end.z+side*.68*right.z},y);
        glowLine(stage,pole(.38),pole(.38+1.9*k),.093,safe,k);
      }
    }else{
      const r=age<0?1.65-k:.65+.07*sin(age*15);
      rim(stage,{position:end,yaw:0},r,.08,Math.PI,.16,k,c);
    }
  }
  if(age<0){
    if(!f.covered&&!calling(w))guide(stage,f,player);
    const u=t/f.impact,c=f.covered?safe:rune,target=stage.project(end);
    // The sightline stops at cover. There is deliberately no parry flash.
    if(mouth.depth>.45&&target.depth>.45){
      edge(stage.stream,mouth,target,3*stage.unit,c[1]);
      edge(stage.stream,mouth,target,1.5*stage.unit,c[f.covered?5:4]);
    }
    if(!stage.world||age<-.65)groundArc(stage,player.position,.88,c[5],2);
    for(let i=0;i<10;i++){
      if(i>=10*(1-u))break;
      groundArc(stage,w.boss.position,2.6,c[4],2,i*tau/10,.27);
    }
    for(let i=0;!w.giant&&i<2;i++){
      const port=fist?stage.project(fist.ports[i]):ports[i];
      if(port.depth>.5)gather(stage.skin(port),port,port.scale*(.065+.11*u),t,false,i*2-1);
    }
    const orb=fist?mouth:stage.local(w.boss,0,src.y-.12,w.giant?1.6:2.24);
    if(orb.depth>.5&&t>.95){
      const k=clamp((t-.95)/(f.impact-1.1));
      if(stage.sanctuary){
        stage.sanctuary.orb(orb.world,.11+.51*k,t,k**4);
        stage.emit(orb.world,'water',.62+.76*k,2.82);
      }else gather(stage.skin(orb),orb,orb.scale*(.11+.67*k),t,false);
      const r=orb.scale*(.22+.56*k);
      for(let j=0;j<2;j++){
        const a=t*3+j*Math.PI;
        if(stage.sanctuary){
          const path=v=>stage.local(w.boss,sin(v)*r/orb.scale,src.y-.12+cos(v)*r/orb.scale,2.24+.29*sin(v));
          for(let l=0;l<11;l++)edge(stage.stream,path(a+l*.17),path(a+l*.17+.17),1+l*.11,rune[4+j]);
        }else stage.over(orb.depth).arc(orb.x,orb.y,r*(1+j*.18),stage.unit*1.55,a,a+1.76,rune[4+j]);
      }
    }
    for(let i=0;i<8;i++){
      const v=(i*.38197+t*(.45+u*.57))%1,a=i*2.4+t*2.42+v*3.15;
      const at=s=>stage.local(w.boss,cos(a+s)*(.54+3.32*(1-v)),.1+v*src.y,1.45*v+sin(a+s)*(.54+3.32*(1-v)));
      const p=at(0);
      edge(stage.stream,p,at(-.16),max(1,p.scale*.07),water[i%3+4],.8);
    }
  }else{
    if(stage.world&&fist)drawPressure(stage,w,src,end,t);
    else{
      const b=stage.project(end);
      for(const [size,i] of [[1.42,1],[1.18,4],[.78,5],[.31,7]])edge(stage.stream,mouth,b,size*dot*45,water[i]);
    }
    if(!stage.world)groundArc(stage,end,.53+age*3.2%2.65,water[5],1.35);
  }
}
