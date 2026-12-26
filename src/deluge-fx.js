import {clamp,ramp,gold,water,earth,tau,star,groundArc} from './pixel-stage.js';
import {wallHalf,wallDepth,sealReach} from './deluge.js';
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
  const site=f.wall??f.seals.reduce((a,b)=>a.position.distanceToSquared(player.position)<
    b.position.distanceToSquared(player.position)?a:b);
  const q=stage.project(f.wall?site.hide:site.position,.25);
  const {width:w,height:h,unit:k}=stage;
  if(q.depth>.4&&q.x>0&&q.x<w&&q.y>0&&q.y<h)return;
  const angle=Math.atan2(q.depth<=0?h:q.y-.55*h,(q.depth<=0?-1:1)*(q.x-w*.5));
  const x=w*(.5+.32*cos(angle)),y=h*(.52+.26*sin(angle)),p=stage.hud??stage.stream;
  const c=f.wall?safe:gold;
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
  const p=stage.project(position,.62+.07*sin(t*5));
  groundArc(stage,position,sealReach,gold[2],2);
  groundArc(stage,position,sealReach-.1,gold[near?7:5],1);
  groundArc(stage,position,.58,gold[4],2);
  if(p.depth<.5)return;
  const ink=stage.over(p.depth);
  for(let i=0;i<8;i++){
    const a=i*tau/8,point=r=>stage.project({x:position.x+cos(a)*r,z:position.z+sin(a)*r},.07);
    edge(stage.ground,point(1.07),point(1.39),stage.unit*2,gold[5]);
    const u=(t*.8+i*.382)%1;
    const dust=stage.project({x:position.x+cos(a+t)*.66,z:position.z+sin(a+t)*.66},.08+u*.9);
    if(dust.depth>.5)stage.over(dust.depth).circle(dust.x,dust.y,1.2*stage.unit,gold[i%2?4:6]);
  }
  const k=max(stage.unit*.8,min(1.7*stage.unit,p.scale*.046));
  ink.glow(p.x,p.y,k*16,gold[4],near?.95:.62);
  bolt(stage.hud??ink,p.x,p.y,k,gold);
  stage.emit?.(p.world,'lightning',near?1.8:.9,2.6);
}

// Bevelled stone ribs are drawn with perspective depth on both faces.
// Their outward normal is also the analytic occlusion plane used by trace().
function rampart(stage,f){
  const {normal:n,right:r,position:pos,hide}=f.wall;
  const {height:h,time:t}=f;
  if(h<.01)return;
  const at=(x,y,z)=>stage.project({x:pos.x+r.x*x+n.x*z,z:pos.z+r.z*x+n.z*z},y*h);
  const p=stage.stream,shade=f.covered?safe:gold;
  const panel=(a,b,c,d,color)=>{
    if(min(a.depth,b.depth,c.depth,d.depth)<.42)return;
    if(p.panel)p.panel(a,b,c,d,color);
    else stage.over((a.depth+b.depth)/2).poly([a,b,c,d].map(q=>[q.x,q.y]),color);
  };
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
  // Bound the lit wedge by the same rays as the collision test.
  const band=z=>(wallHalf-.16)*(f.wall.r+z)/f.wall.r;
  for(const s of [-1,1]){
    for(let j=0;j<12;j++){
      const z=.56+j*.54,q=at(s*band(z),.07,z);
      if((q.world&&Math.hypot(q.world.x,q.world.z)>9.45))break;
      edge(stage.ground,q,at(s*band(z+.44),.07,z+.44),1.55,safe[5]);
    }
  }
  groundArc(stage,hide,.9,safe[4],2);
  for(let i=0;i<3;i++){
    const z=1.23+i*.44+(t*.75%1)*.35;
    for(const s of [-1,1])edge(stage.ground,at(.39*s,.09,z),at(0,.09,z+.23),2,safe[6]);
  }
  stage.emit?.(hide,'heal',1.45*h,2.7);
  const dt=t-f.raisedAt;
  if(dt<.76||t>f.impact+1){
    const u=clamp((t>f.impact+1?t-f.impact-1:dt)/.76);
    for(let j=0;j<36;j++){
      const a=j*2.4;
      const q=stage.project({x:pos.x+cos(a)*(1.2+u),z:pos.z+sin(a)*(1+u)},.04+u*(1-u)*(1+j%8));
      if(q.depth>.5)stage.over(q.depth).circle(q.x,q.y,max(1,(1-u)*q.scale*.12),j%3?stone[j%6]:earth[5]);
    }
  }
}

function drawPressure(stage,w,origin,end,t){
  const p=stage.stream.tube?.()??stage.stream;
  const u=clamp((t-w.flood.impact)/1.05),v=1-u**5;
  const forward=end.clone().sub(origin).normalize();
  const a=stage.project(origin),b=stage.project(end);
  const radius=(.68+.07*sin(44*t))*v;
  for(const [width,ink] of [[2.14,1],[2,3],[1.76,4],[1.17,6],[.64,7]]){
    let last=a;
    for(let i=1;i<=14;i++){
      const s=i/14,q=stage.project({x:origin.x+(end.x-origin.x)*s,
        y:origin.y+(end.y-origin.y)*s,z:origin.z+(end.z-origin.z)*s});
      edge(p,last,q,(last.scale+q.scale)*.5*radius*width,water[ink]);
      last=q;
    }
  }
  for(let j=0;j<10;j++){
    const s=(t*2.47+j*.1)%1,k=radius*(1+.14*sin(s*10+t*25));
    const q=stage.project({x:origin.x+(end.x-origin.x)*s,y:origin.y+(end.y-origin.y)*s,z:origin.z+(end.z-origin.z)*s});
    if(q.depth<.5)continue;
    const r=q.scale*k,ink=stage.over(max(.36,q.depth-radius));
    ink.arc(q.x,q.y,r*1.14,max(1,r*.1),j+t*8,j+t*8+2.2,water[7]);
    if(j%3===0)stage.emit?.(q.world,'water',2*v,3.25);
  }
  for(let j=0;j<46;j++){
    const a=j*2.4,s=(j*.38197+t*2.7)%1,d=radius*(.48+s*2.3);
    const point=h=>stage.project({x:end.x+forward.z*cos(a)*d*h-forward.x*s,
      y:max(.07,end.y+sin(a)*d*h-s*s*.67),z:end.z-forward.x*cos(a)*d*h-forward.z*s});
    const q=point(1);
    edge(stage.stream,q,point(.68),max(1,q.scale*.088*(1-s)),water[4+j%4]);
  }
  if(b.depth>.5)star(stage.over(b.depth),b.x,b.y,b.scale*radius,water[7]);
}

export function delugeEffects(stage,w,foot,dot,dir,pitch,player,{sockets,fist,gather}){
  const f=w.flood,t=f.time,age=t-f.impact;
  if(age>1.7)return;
  const ports=fist?null:sockets(foot,dot,hydroFrame(w),dir,pitch,hydroArt)
    .map(p=>({...p,depth:foot.depth-p.near/45,scale:foot.scale}));
  const mouth=fist?stage.project(fist.mouth):ports[5];
  if(f.wall)rampart(stage,f);
  else if(age<0)for(const site of f.seals)beacon(stage,site,t,f.nearby(player.position)===site);
  const end=f.hitPoint,src=fist?.mouth??w.boss.position.clone().setY(2.8);
  if(age<0){
    if(!f.covered)guide(stage,f,player);
    const u=t/f.impact,c=f.covered?safe:rune,target=stage.project(end);
    // The sightline stops at cover. There is deliberately no parry flash.
    if(mouth.depth>.45&&target.depth>.45){
      edge(stage.stream,mouth,target,3*stage.unit,c[1]);
      edge(stage.stream,mouth,target,1.5*stage.unit,c[f.covered?5:4]);
    }
    groundArc(stage,player.position,.88,c[5],2);
    for(let i=0;i<10;i++){
      if(i>=10-t)break;
      groundArc(stage,w.boss.position,2.6,c[4],2,i*tau/10,.27);
    }
    for(let i=0;i<2;i++){
      const port=fist?stage.project(fist.ports[i]):ports[i];
      if(port.depth>.5)gather(stage.skin(port),port,port.scale*(.16+.22*u),t,false,i*2-1);
    }
    const orb=stage.local(w.boss,0,src.y+.13,1.83);
    if(orb.depth>.5&&t>1.4){
      const k=clamp((t-1.4)/7.7);
      gather(stage.skin(orb),orb,orb.scale*(.11+.67*k),t,false);
      const r=orb.scale*(.34+.66*k);
      for(let j=0;j<3;j++){
        const a=t*(2+j)+j*2.1;
        stage.over(orb.depth).arc(orb.x,orb.y,r*(1+j*.18),stage.unit*1.55,a,a+1.76,rune[4+j]);
      }
    }
    for(let i=0;i<30;i++){
      const v=(i*.38197+t*(.45+u*.57))%1,a=i*2.4+t*2.42+v*3.15;
      const at=s=>stage.local(w.boss,cos(a+s)*(.54+3.32*(1-v)),.1+v*src.y,1.45*v+sin(a+s)*(.54+3.32*(1-v)));
      const p=at(0);
      edge(stage.stream,p,at(-.16),max(1,p.scale*.07),water[i%3+4],.8);
    }
  }else if(age<1.05){
    if(stage.world&&fist)drawPressure(stage,w,src,end,t);
    else{
      const b=stage.project(end);
      for(const [size,i] of [[1.42,1],[1.18,4],[.78,5],[.31,7]])edge(stage.stream,mouth,b,size*dot*45,water[i]);
    }
    groundArc(stage,end,1+age*2.7,water[6],2);
  }
}
