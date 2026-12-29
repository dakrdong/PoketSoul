import {disc,edge,rim,amethyst,strikeFlash} from './strike-fx.js';
import {fortressEffects} from './fortress-fx.js';
import {rushHalfWidth,rushContact} from './gmax.js';
import {radialFront} from './gmax-fire.js';
import {artilleryCue} from './gmax-fire-fx.js';
import {boxingEffects} from './boxing-fx.js';
import {waterVolley,floorWash} from './water-motion.js';
import {surfacePoint} from './contact.js';
import {parryGlint} from './parry-cue.js';
import {delugeEffects} from './deluge-fx.js';
import {shellEffects} from './shell-fx.js';
import {hydroEffects} from './hydro-fx.js';
import {ironEffects} from './iron-fx.js';
import {surfEffects} from './surf-fx.js';
import art from '../sprites/companion/tripo/water.json';
import body from '../sprites/companion/tripo/atlas.json';
import volleyArt from '../sprites/companion/tripo/barrage.json';
import {returnTime,rainRadius,slamRadius,splashRadius,rushRadius} from './water-cannon.js';
import {groundArc,water as blue,gold,earth,tau,star,ripple,clamp} from './pixel-stage.js';
import {hammerArt,hammerFrame} from './hammer.js';
import {marchArt,marchFrame} from './march.js';
import {facing} from './animation.js';

const {sin,cos}=Math;
// Reproject the original mesh sockets through the sprite camera. This uses
// the same snapped foot, perspective scale and contact inset as sprites.js.
export function sockets(origin,dot,pose,dir,pitch,meta=art){
  const a=dir*tau/8,p=meta.angles[pitch]*tau/360;
  return meta.tips[pose].map(([x,y,z])=>{
    const depth=z*cos(a)-x*sin(a);
    const row=meta.pivots[pitch]+depth*sin(p)*(p<0?Math.min(1,y/155):1)-y*cos(p);
    return {x:origin.x+(x*cos(a)+z*sin(a))*dot,
      y:origin.y+(row-body.ground+body.contactInset[pitch])*dot,near:depth};
  });
}

// A dark lee edge, a broken white crest and a moving inner current keep each
// projectile legible over the night field and the pale sky.
function globe(p,x,y,r,t,c=blue){
  if(r<2.1){p.circle(x,y,r,c[5]);return;}
  p.circle(x,y,r+1,c[0]);
  p.circle(x,y,r,c[2]);
  p.circle(x-.04*r,y-.14*r,.83*r,c[4]);
  p.ellipse(x-.26*r,y-.39*r,r*.37,r*.22,c[7]);
  p.arc(x,y,r*.8,Math.max(1,r*.13),.12,1.21,c[5]);
  if(r>=6)p.circle(x+.32*r,y-.45*r,.11*r,c[6]);
}
function gather(p,{x,y,world,scale},r,t,bright,side=1){
  if(world)p.emit?.(world,'water',bright?.72:.19+Math.min(.36,r/scale),2.2);
  for(let j=0;j<4;j++){
    const u=(t*1.24+j*.25)%1,a=j*1.57+side*(t*3+u*1.65);
    const radius=r*(1+1.46*(1-u)**2);
    const dx=x+cos(a)*radius,dy=y+sin(a)*radius;
    p.circle(dx,dy,Math.max(1,r*.17),blue[5]);
  }
  globe(p,x,y,r,t);
  if(bright)star(p,x-r*.5,y-r*.5,.76*r,blue[7]);
}

// Solid leading volume, irregular tapered wake and spray. The leading tip
// reaches the saved destination on the very same sample as the hit event.
function torrent(p,x,y,r,dx,dy,t){
  const len=Math.hypot(dx,dy)||1,nx=-dy/len*r,ny=dx/len*r;
  for(const [w,k,ink] of [[1,1,0],[.83,.94,2],[.59,.82,4],[.3,.68,6]])
    p.poly([[x-nx*w,y-ny*w],[x+nx*w,y+ny*w],[x+dx*k,y+dy*k]],blue[ink]);
  for(const s of [-1,1]){
    const u=s>0?.72:.45;
    p.circle(x+dx*u+s*nx*.85,y+dy*u+s*ny*.85,Math.max(1,r*.2),blue[5]);
  }
  globe(p,x,y,r,t);
}
function splash(p,at,r,u,c){
  if(u<0||u>=1||at.depth<.25)return;
  if(at.world&&p.project)return floorWash(p,at,r,u,c);
  const {x,y}=at,s=1-u;
  const width=r*(.38+u*(1.9-u));
  ripple(p,x,y,width,.24,c[5],Math.max(1,2.4*s),u,u);
  ripple(p,x,y,width*.76,.24,c[7],1,2*u,.6+u);
  // Curl the two side crests outward, then break them into foam.
  for(const side of [-1,1]){
    for(let i=0;i<7;i++){
      const reach=r*(.53+.38*sin(i*17+side));
      const height=reach*3.65*u*s;
      const bx=x+side*width*(.08+i*.08),by=y+sin(i*5)*width*.14;
      const ex=bx+side*reach*u*.95,ey=by-height;
      const curl=side*height*(.09+.27*u),w=r*(.12+.03*cos(i))*clamp(1-u/.69);
      if(w>0){
        const mx=bx+side*height*.12,my=by-height*.62;
        p.poly([[bx-w,by],[mx-w*.55,my],[ex+curl,ey],[mx+w*.55,my],[bx+w,by]],c[2+i%3]);
        p.line(bx,by,mx,my,c[4]);
        p.line(mx,my,ex+curl,ey,c[5]);
        p.circle(bx,by,w,c[4+i%3]);
        p.circle(bx,by-w*.65,w*.51,c[6]);
      }
      const foam=Math.max(.6,r*s*(.045+.039*sin(i*17)**2));
      p.circle(ex+curl,ey,foam,c[5+i%3]);
      p.dot(ex+curl,ey-foam*.72,c[7]);
      p.dot(ex+side*r*.28,ey-r*.19,c[5]);
      if(i%3===0)star(p,ex+curl,ey,2*s,c[7]);
    }
  }
}
function targetRing(p,at,r,remaining,warn=false){
  if(at.depth<.4)return;
  const c=warn?gold:blue;
  const u=clamp(remaining/.55);
  ripple(p,at.x,at.y,r-1,.23,c[2],2,remaining*4,.26);
  ripple(p,at.x,at.y,r,.23,c[u>.45?4:6],1,remaining*4,.26);
  if(u<1)ripple(p,at.x,at.y,r*u,.23,c[6],1);
  for(const d of [-1,1]){
    const x=at.x+d*r;
    p.line(x-2,at.y,x+2,at.y,c[7]);
    p.line(x,at.y-2,x,at.y+2,c[7]);
  }
}
function jet(p,from,to,r,t,side,u,tail,c,cue){
  const high=clamp(u),low=clamp(tail);
  if(low>=high)return;
  const path=[],a=from.world,b=to.world;
  if(p.project&&a&&b){
    const length=Math.hypot(b.x-a.x,b.z-a.z)||1;
    const rad=Math.min(.37,Math.max(.165,2*r/(from.scale+to.scale)));
    const point=v=>{
      const arc=v*v*(1-v)*rad;
      return p.project({
        x:a.x+(b.x-a.x)*v+(b.z-a.z)/length*side*arc*4,
        y:a.y+(b.y-a.y)*v+arc*4,
        z:a.z+(b.z-a.z)*v-(b.x-a.x)/length*side*arc*4
      });
    };
    p.emit?.(point(high).world,c===gold?'parry':'water',.65,1.7);
    return waterVolley(p,point,u,low,rad,side,c,cue);
  }
  for(let i=0;i<=30;i++){
    const v=low+(high-low)*i/30,bow=v*(1-v)*r;
    const x=from.x+(to.x-from.x)*v+side*bow*7;
    const y=from.y+(to.y-from.y)*v-bow*4;
    path.push({x,y,w:sin(t*34-v*23+side),foam:cos(t*21-v*19)});
  }
  // Keep all the overlapping round caps of one colour beneath the next band.
  for(const [size,shift,ink] of [[1.94,0,0],[1.65,0,2],[1.27,.03,4],[.55,.05,6]]){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i];
      if(a.depth<.3||b.depth<.3)continue;
      const stroke=p.along?.(a,b)??p;
      stroke.beam(a.x+shift*r*a.w,a.y+shift*r*a.foam,b.x+shift*r*b.w,b.y+shift*r*b.foam,
        Math.max(1,r*size*(1+.085*b.w)),c[ink]);
    }
  }
  for(let i=4;i<path.length;i+=10){
    const {x,y,w,foam}=path[i];
    const spray=p.at?.(path[i].depth)??p;
    spray.circle(x+side*r*(1+w*.4),y+r*foam,r*.21,c[4+i%4]);
    spray.dot(x-side*r*(1+foam*.28),y+r*w,c[6]);
  }
  const prev=path.at(-1);
  if(u<=1){
    p=p.at?.(prev.depth)??p;
    globe(p,prev.x,prev.y,r,t,c);
    if(cue)cue(prev,.75);
  }
}
function socket(stage,foot,point){
  const p=stage.project(point);
  return {...p,near:(foot.depth-p.depth)*45};
}

function hammer(stage,w,foot,dot,dir,pitch,fist,cue){
  const {project}=stage,t=w.slamTime,i=hammerFrame(w);
  if(i<0)return;
  const hand=fist?socket(stage,foot,fist.palm):sockets(foot,dot,i,dir,pitch,hammerArt)[0];
  disc(stage,w.slamAim,slamRadius,t,.45);
  if(!stage.world&&t>=0&&t<.23)groundArc(stage,w.slamAim,slamRadius,blue[6],2);
  const at=project(w.slamAim,.03),r=at.scale*slamRadius;
  if(t<0){
    if(!stage.world&&t>-.58)targetRing(stage.ground,at,r,-t,!!cue);
    const p=stage.skin(hand);
    const charge=clamp((t+1.65)/1.4);
    const radius=dot*(9+charge*15);
    const {x,y}=hand;
    if(fist)stage.emit(fist.palm,'water',charge*.66,1.75);
    for(let j=0;j<2;j++){
      const a=t*5+j*Math.PI;
      p.arc(x,y,radius,u=>1+u*radius*.125,a,a+1.64,cue?gold[5]:blue[5]);
    }
    for(let j=0;j<5;j++){
      const u=(t*2.4+j*.382+5)%1,a=j*2.4+t*2;
      const d=radius*(2.3-u*1.68);
      p.circle(x+cos(a)*d,y+sin(a)*d,1+u*charge,blue[4+j%4]);
    }
    cue?.(hand);
    if(fist&&t>-.23)fist.streak();
    else if(!fist&&t>-.17){
      const [last]=sockets(foot,dot,i-1,dir,pitch,hammerArt);
      for(const s of [-1,1]){
        p.beam(last.x+s*radius*.7,last.y,x+s*radius*.6,y,radius*.18,blue[4]);
        p.line(last.x+s*radius*.7,last.y,x+s*radius*.6,y,blue[7]);
      }
    }
  }else if(t<.57){
    const u=t/.57,k=1-u;
    if(stage.world){
      const c=['parry','block'].includes(w.slamResult)?gold:blue;
      splash(stage.over(at.depth),at,r,u,c);
      for(let j=0;j<12;j++){
        const a=tau*j/12,dist=slamRadius*(.26+u*1.27);
        const d=project({x:w.slamAim.x+cos(a)*dist,z:w.slamAim.z+sin(a)*dist},.04+slamRadius*u*k*(1.64+sin(7*j)));
        if(d.depth<.4)continue;
        const size=k*(.035+.05*sin(j*5)**2)*slamRadius*d.scale;
        const chip=stage.over(d.depth);
        chip.circle(d.x,d.y,size,earth[2+j%2]);
        chip.line(d.x-size,d.y,d.x,d.y-size,earth[5]);
      }
      if(t<.08)star(stage.skin(hand),hand.x,hand.y,13*(1-t/.08),c[7]);
      return;
    }
    // Match the first spark to the knuckles in the billboard, then let the
    // wave spread across the projected ground plane at the collision point.
    const pin=clamp(1-t/.145);
    at.x+=(hand.x-at.x)*pin*pin;
    at.y+=(hand.y+13*dot-at.y)*pin*pin;
    const c=w.slamResult==='parry'||w.slamResult==='block'?gold:blue;
    if(at.depth>.3){
      const p=stage.over(at.depth);
      for(let j=0;j<9;j++){
        const a=j*2.4;
        const x=at.x+cos(a)*r*(.24+.76*u),y=at.y+sin(a)*r*u*.22;
        p.line(at.x,at.y,x,y,earth[1],k);
        p.line(x,y,x+cos(a+.85)*r*.19,y+sin(a+.85)*r*.1,earth[2],k);
        p.rect(x,y-r*u*k*(1+j%4),k*4,k*3,earth[3+j%3]);
      }
      splash(p,at,r,u,c);
      for(let j=0;j<12;j++){
        const angle=tau*j/12,spread=(.32+u*1.6)*r;
        const x=at.x+cos(angle)*spread,y=at.y+sin(angle)*spread*.23-r*u*k*(1.6+sin(j*7));
        const size=k*(.03+.055*sin(j*5)**2)*r;
        p.poly([[x-size,y],[x,y-size],[x+size,y+size],[x-size*.7,y+size]],earth[2]);
        p.line(x-size,y,x,y-size,earth[5]);
      }
      if(t<.08)star(p,at.x,at.y,13*(1-t/.08),c[7]);
    }
  }
}
function barrage(stage,w,foot,dot,dir,pitch,cue,visible,az,fist){
  const {project,unit}=stage;
  const {time:t,phase,move}=w.clock;
  const pose=w.pose-1,impact=-w.remaining;
  if(visible&&pose<4){
    const next=move.markers.find(m=>m.event==='lob'&&m.at>t);
    if(next){
      const i=next.i%2,charge=clamp(1-(next.at-t)/.42);
      const port=fist?socket(stage,foot,fist.ports[i]):w.marching?sockets(foot,dot,marchFrame(t),dir,pitch,marchArt)[i]:
        sockets(foot,dot,pose,dir,pitch,volleyArt)[i];
      gather(stage.skin(port),port,dot*(5+charge*14),t,charge>.91,i*2-1);
    }
  }
  if(t>=move.release)disc(stage,w.aim,rushRadius,impact,.31);
  const focus=project(w.aim,.57);
  const shoulder=phase==='rush'&&fist?project(fist.shoulder):
    stage.world?stage.local(w.boss,-.82,1.76,1.12):{x:foot.x-40*dot,y:foot.y-88*dot};
  if(visible&&phase==='signal')star(stage.world?stage.skin(shoulder):stage.stream,shoulder.x,shoulder.y,dot*23,blue[7]);
  if(visible&&phase==='rush'){
    const warn=!!cue;
    for(const s of [-1,1])for(let j=0;j<9;j++){
      const v=(j*.382+t*3)%1;
      const x=foot.x+s*dot*(79+v*32+8*sin(j*7)),y=foot.y-dot*(7+j*9+v*24);
      if(stage.world){
        const a=stage.local(w.boss,s*(1.5+.4*v),.15+.19*j+v*.47,-v*1.1);
        const b=stage.local(w.boss,s*(1.43+.4*v),.12+.19*j+v*.41,.34-v*1.1);
        if(a.depth>.4&&b.depth>.4)stage.over(a.depth).along(a,b).beam(a.x,a.y,b.x,b.y,dot*(2+j%3),warn?gold[5]:blue[4+j%3]);
      }else stage.ground.beam(x,y,x-s*dot*9,y+dot*19,dot*(2+j%3),warn?gold[5]:blue[4+j%3]);
    }
    if(stage.world&&fist){
      const hub={position:fist.shoulder,yaw:w.boss.yaw};
      rim(stage,hub,.48,fist.shoulder.y,1.44,.135,clamp(1+impact/.42));
    }
    cue?.(shoulder);
  }
  if(impact>=0)splash(stage.over(focus.depth),focus,unit*25,impact/.36,['block','parry'].includes(w.outcome)?gold:blue);
  if(visible)hammer(stage,w,foot,dot,dir,pitch,fist,phase==='slam'?cue:null);
  const marked=[];
  for(const shot of w.shells){
    const {aim,launch,landing,side,result}=shot;
    const age=t-launch,left=landing-t;
    disc(stage,aim,rainRadius,-left,.275);
    const at=project(aim,.03);
    if(at.depth<.4)continue;
    const r=rainRadius*at.scale;
    if(left>0&&!marked.some(v=>v.distanceToSquared(aim)<.16)){
      marked.push(aim);
      if(!stage.world)targetRing(stage.ground,at,r,left);
      else if(left>.275)rim(stage,{position:aim,yaw:0},rainRadius,.055,Math.PI,.048,.44);
    }
    if(age<.42){
      // After discharge only the camera can move the launch point on screen.
      const start=project(shot.origin,0),depth=project(shot.origin,.97).depth;
      if(depth>.5){
        const size=unit*6.32/Math.max(2,depth),angle=facing(shot.yaw,az);
        if(fist&&!shot.port)shot.port=fist.ports[side].clone();
        const port=shot.port?socket(stage,foot,shot.port):shot.marching?sockets(start,size,marchFrame(launch),angle,pitch,marchArt)[side]:
          sockets(start,size,2+side,angle,pitch,volleyArt)[side];
        const u=age/.45,dx=(at.x-port.x)*.16;
        if(stage.world&&shot.port){
          const point=v=>project({
            x:shot.port.x+(aim.x-shot.port.x)*v*.16,
            y:shot.port.y+4.4*v,
            z:shot.port.z+(aim.z-shot.port.z)*v*.16
          });
          waterVolley(stage.stream,point,u,0,.36,side*2-1);
        }else torrent(stage.skin(port),port.x+dx*u,port.y-size*198*u,17*size,-dx*.26,59*size*clamp(age/.12),t);
      }
    }
    if(left>0&&left<.56){
      const to=project(aim,.43),u=left/.45,s=side*2-1;
      const warned=phase==='rain'&&shot===w.shells[move.markers[w.clock.cursor].i];
      if(stage.world){
        const point=v=>project({x:aim.x+cos(shot.yaw)*s*v*.64,z:aim.z-sin(shot.yaw)*s*v*.64},
          .43+4.32*v*(1.15-.15*v));
        waterVolley(stage.stream,f=>point(1-f),1-left/.56,0,.35,s,blue,warned?cue:null);
      }else{
        const x=to.x+s*u*at.scale*.64,y=to.y-at.scale*4.32*u*(1.15-.15*u);
        if(warned)cue?.({x,y,depth:at.depth});
        torrent(stage.over(at.depth),x,y,at.scale*.323,s*.24*at.scale,-1.18*at.scale,t);
      }
    }
    if(result)splash(stage.over(at.depth),result==='block'?project(aim,.73):at,r*.86,-left/.36,
      result==='block'||result==='parry'?gold:blue);
  }
}
export function waterEffects(stage,calm=false){
  stage.calm=calm;
  return (w,az,dir,pitch,player,cover,fist,lead)=>{
    if(!w||w.clock.time<0)return;
    const cue=lead==null?null:(point,size)=>parryGlint(stage,point,lead,calm,size);
    const {project,unit}=stage;
    const {time:t,move,phase}=w.clock;
    const pos=w.boss.position,foot=project(pos,0),depth=project(pos,.97).depth;
    const visible=depth>.5&&(stage.world||cover<=.7);
    const dot=w.scale*unit*6.32/Math.max(2,depth);
    const rebound=move.effect==='water'&&w.parry==='tail'&&w.outcome==='parry';
    if(!rebound&&!w.strike?.answer)strikeFlash(stage,w);
    if(w.growing)return;
    if(move.fortress)return fortressEffects(stage,w,player,cue,fist,foot,dot);
    if(w.artillery){
      if(stage.world&&w.fire&&w.ports&&move.id!=='radial'){
        artilleryCue(stage,w,player,cue);
        return;
      }
      if(cue&&w.ports){
        if(move.id==='radial'){
          // Do not jump between spinning ports during a single parry window.
          const front=radialFront(w);
          const dx=player.position.x-pos.x,dz=player.position.z-pos.z;
          const f=(front?.radius??0)/Math.max(.001,Math.hypot(dx,dz));
          cue(project({x:pos.x+dx*f,z:pos.z+dz*f},.41),.85);
        }else cue(project(w.ports[0].tip),1.09);
      }
      return;
    }
    if(w.rushing){
      if(stage.world&&w.lane&&!w.lane.hit){
        const lane=w.lane,run=clamp(1+(t-lane.go)/.23);
        const half=Math.asin(rushHalfWidth/rushContact);
        rim(stage,w.boss,rushContact,.46,half,.22,run,amethyst);
        for(const side of [-1,1]){
          const r=side*rushHalfWidth;
          edge(stage,stage.local(w.boss,r,.12,-.27),stage.local(w.boss,r,.46,rushContact*Math.cos(half)),.098,amethyst,run);
        }
      }
      if(cue){
        const p=fist?stage.project(fist.shoulder):stage.local(w.boss,-.86,2.59,1.7);
        cue(p,1.14);
      }
      return;
    }
    if(w.flood){
      delugeEffects(stage,w,foot,dot,dir,pitch,player,{sockets,fist,gather});
      return;
    }
    if(w.boxing){
      if(visible)boxingEffects(stage,w,foot,dot,dir,pitch,cue,sockets,fist);
      return;
    }
    if(w.surf){
      surfEffects(stage,w,foot,dot,dir,pitch,player,visible,{sockets,gather,jet,splash,fist,cue});
      return;
    }
    if(w.iron){
      if(visible)ironEffects(stage,w,foot,dot,dir,pitch,cue,sockets,fist);
      return;
    }
    if(w.shell){
      if(visible||t>=move.shell.launch)shellEffects(stage,w,dir,pitch,sockets,player,fist,cue);
      return;
    }
    if(w.hydro){
      hydroEffects(stage,w,foot,dot,dir,pitch,player,visible,{sockets,gather,jet,splash,fist,cue});
      return;
    }
    if(w.far){
      if(t<=move.recover)barrage(stage,w,foot,dot,dir,pitch,cue,visible,az,fist);
      return;
    }
    if(w.remaining<-.86||(!visible&&t<move.release))return;
    const ports=fist?fist.ports.map(p=>socket(stage,foot,p)):sockets(foot,dot,w.pose,dir,pitch);
    if(t<move.release){
      const charge=t/move.release,pull=move.draw?clamp(1-Math.abs(t-move.draw)*3.5):0;
      ports.forEach((port,i)=>gather(stage.skin(port),port,dot*(4+charge*14+pull*4),t,phase==='signal',i*2-1));
      return;
    }
    const aim=project(w.aim,.56),ground=project(w.aim,.02);
    if(aim.depth<.35)return;
    const hit=-w.remaining,size=Math.max(4*unit,Math.min(9*unit,14*dot));
    const counter=w.outcome==='parry',shield=counter||w.outcome==='block';
    if(!rebound)disc(stage,w.aim,splashRadius,hit,move.impact-move.release);
    if(!stage.world&&hit<0)targetRing(stage.ground,ground,ground.scale*splashRadius,-hit,!!cue);
    if(visible&&(hit<0||(!counter&&hit<.15))){
      const u=(t-move.release)/(move.impact-move.release);
      ports.forEach((port,i)=>jet(stage.over(aim.depth),port,aim,size,t,(i*2-1)*(stage.world?1:Math.sign(ports[1].x-ports[0].x)),u,hit/.15,blue,cue));
    }
    if(rebound){
      // Leave the ends to the two real-time bursts. A short pulse runs
      // between them on the same clock as the reflected damage.
      if(visible&&hit<returnTime){
        const u=hit/returnTime,origin=project(w.strike,.56);
        const center=project(surfacePoint(w.aim,w.boss,1.96));
        jet(stage.over(origin.depth),origin,center,size*.93,t,1,u,u-.36,gold,false);
      }
      return;
    }
    if(counter&&visible){
      const u=hit/returnTime,center=stage.world?project(pos,1.96):{x:foot.x,y:foot.y-90*dot,depth};
      if(u<1.24)for(const s of [-1,1])jet(stage.over(aim.depth),aim,center,size*.82,t,s,u,(u-.56)/.68,gold,false);
      splash(stage.skin(center),center,size*4,(hit-returnTime)/.43,gold);
    }
    splash(stage.over(shield?aim.depth:ground.depth),shield?aim:ground,size*4,hit/.45,shield?gold:blue);
  };
}
