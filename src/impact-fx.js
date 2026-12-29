// Contact effects for the duel, drawn with the same dot painter as the rest
// of the field. Everything is anchored in world space and driven by events.
import {spatialImpact} from './strike-geometry.js';
import {returnSpray} from './water-motion.js';
import {responsePoint} from './parry-feedback.js';
import {amethyst} from './strike-fx.js';
import {Vector3} from 'three';
import {gold,ice,fever,water,earth,ramp,ripple,streak,star,tau,clamp} from './pixel-stage.js';
import {rng} from '../vendor/pixelfx/src/core/index.js';
import {crackle,zigzag} from '../vendor/pixelfx/src/fx/lightning/_lib.js';

const {sin,cos,PI}=Math;
const blood=ramp('2a0f24 5b1530 98203a d8374a ff6a5c ffa98a ffe3c4 ffffff');
const leaf=ramp('17301f 24563a 3b8a4c 79c556 c6ee6a f3ffa6 fffcd8 ffffff');
// How high the blow lands on the shell, its size, and the angle of the cut.
const blows={
  atk1:[1.05,.62,-.5],atk2:[1.15,.68,.6],atk3:[.95,.86,.08],atk4:[1.95,.84,-1.2],atk5:[1.1,1.15,1.45],
  power1:[1.05,.84,.75],power2:[1.1,1.25,.05],power3:[1.3,1.45,0],atk_heavy:[1.35,1.15,0],counter:[1.35,.8,.4]
};
const easeOut=u=>1-(1-u)**3;
const returnInk={orb:gold,jab:gold,sweep:gold,heavy:fever,drop:water,wave:water,bullet:amethyst,beam:amethyst};

// A short, travelling pair of tapering strokes. The tail stays at the
// resolved contact while the head follows the near side of a moving shell.
function riposte(stage,e,boss,u,hand){
  const {profile,at,c}=e,end=responsePoint(boss,at,profile,hand);
  const dx=end.x-at.x,dz=end.z-at.z,d=Math.max(.1,Math.hypot(dx,dz));
  const head=1-(1-u)**1.35,tail=Math.max(0,head-.54);
  const split=profile.kind==='beam'||profile.kind==='wave';
  for(const hand of split?[-1,1]:[profile.side]){
    let prev;
    for(let i=0;i<=9;i++){
      const f=tail+(head-tail)*i/9;
      const bow=hand*sin(f*PI)*(profile.low?.53:split?.40:.21)*profile.size;
      const q=stage.project({x:at.x+dx*f+dz/d*bow,z:at.z+dz*f-dx/d*bow,
        y:at.y+(end.y-at.y)*f+sin(f*PI)*(profile.low?.06:.26)});
      if(prev&&Math.min(prev.depth,q.depth)>.4){
        const pen=stage.over(q.depth),width=q.scale*(.015+.068*(i/9)**2)*profile.size;
        streak(pen,prev,q,width,c);
        if(i===9)star(pen,q.x,q.y,Math.max(1,width*1.1),gold[7]);
      }
      prev=q;
    }
  }
}

export function impactEffects(stage){
  const live=[],motes=[],R=rng(9,41);
  let seed=1,yaw=0,primed=null;
  const tip=new Vector3();
  // A narrow fan follows the outbound velocity. The returning shell hit
  // throws cooler droplets out to either side with a slower fall.
  function spray(at,angle,back){
    const n=stage.calm?5:back?17:8;
    for(let i=0;i<n&&motes.length<190;i++){
      const side=i%2?1:-1,a=angle+side*R.range(.48,1.42);
      const speed=R.range(2.9,back?5.7:7.8);
      const v=new Vector3(sin(a)*speed,R.range(.55,back?4.1:3.1),cos(a)*speed);
      motes.push({at:at.clone(),v,age:0,life:R.range(.17,back?.51:.30),size:R.range(.028,.076),
        c:back?water:gold,gravity:back?17:8,trail:true});
    }
  }
  // `skin` marks a blow on the boss itself. It has to show on the body.
  const spawn=(type,at,life,more)=>{if(live.length<40)live.push({type,at:at.clone(),age:0,life,yaw,seed:seed++,...more});};
  function shards(at,n,{speed=3,up=2.2,c=gold,size=.05,life=.42,gravity=9}={}){
    for(let i=0;i<n&&motes.length<190;i++){
      const a=(i+R.range(0,1))*tau/n,v=speed*R.range(.35,1);
      motes.push({at:at.clone(),v:new Vector3(sin(a)*v,up*R.range(.3,1.2),cos(a)*v),age:0,life:life*R.range(.6,1.2),size:size*R.range(.6,1.3),c,gravity,trail:true});
    }
  }
  function rise(at,n,{radius=.6,height=.4,c=leaf,life=1.1,speed=1.3,size=.045}={}){
    for(let i=0;i<n&&motes.length<190;i++){
      const a=R.range(0,tau),r=radius*Math.sqrt(R.range(0,1));
      motes.push({at:at.clone().add(new Vector3(sin(a)*r,R.range(0,height),cos(a)*r)),v:new Vector3(sin(a)*.12,speed*R.range(.4,1),cos(a)*.12),
        age:-R.range(0,.3),life:life*R.range(.6,1.2),size:size*R.range(.7,1.4),c,gravity:-.4});
    }
  }
  function contact(player,target,y){
    const at=player.position.clone().sub(target.position).setY(0);
    const gap=at.length();
    if(gap>1e-6)at.multiplyScalar(Math.min(target.isBoss?.95:.3,gap*.6)/gap);
    return at.add(target.position).setY(y+player.height*.4);
  }
  const draw={
    // A cut that opens along its own direction, then thins from the tail.
    slash(p,e,x,y,s,u){
      const size=e.size*s,[ca,sa]=[cos(e.angle),sin(e.angle)],head=clamp(u/.22),tail=clamp((u-.2)/.8)**1.6;
      const at=v=>{const k=2*v-1,b=.26*(1-k*k)*e.bend;return [x+size*(ca*k-sa*b),y+size*(sa*k+ca*b)];};
      for(const [w,i] of [[1,1],[.72,3],[.46,5],[.24,7]])for(let j=0;j<14;j++){
        const a=tail+(head-tail)*j/14,b=tail+(head-tail)*(j+1)/14,m=(a+b)/2;
        const width=w*size*.24*sin(PI*m)*(1-.6*u);
        if(width>.4)p.beam(...at(a),...at(b),width,e.c[i]);
      }
    },
    flare(p,e,x,y,s,u){
      const r=e.size*s*(.45+.75*easeOut(u)),fade=1-u;
      if(u<.45)p.glow(x,y,r*1.15,e.c[4],.75*(1-u/.45));
      for(let i=0;i<e.rays;i++){
        const a=e.angle+i*tau/e.rays+.2*sin(e.seed*3+i*5),long=i%2?.62:1;
        const from=r*(.12+.7*u),to=r*long*(1.02+.1*sin(i*9+e.seed));
        if(to<=from)continue;
        for(const [w,c] of [[.17,e.c[2]],[.10,e.c[5]],[.045,e.c[7]]])
          p.beam(x+cos(a)*from,y+sin(a)*from,x+cos(a)*to,y+sin(a)*to,Math.max(1,w*r*fade),c);
      }
      if(u<.35)p.circle(x,y,r*.30*(1-u/.35)+1,e.c[7]);
    },
    ring(p,e,x,y,s,u){
      const r=e.size*s*(.18+.95*easeOut(u));
      const w=Math.max(1,Math.min(5,.15*r)*(1-u));
      ripple(p,x,y,r+1,e.squeeze??.94,e.c[3],w+1.5,e.seed+3*u,.2+u*1.1);
      ripple(p,x,y,r,e.squeeze??.94,e.c[5],w,e.seed+3*u,.2+u*1.1);
      if(u<.6)ripple(p,x,y,r*.8,e.squeeze??.94,e.c[7],1,-e.seed,.4+u);
    },
    // Residual current crawling over the shell after an electric blow.
    arcs(p,e,x,y,s,u){
      const frame=Math.floor(e.age*22),q=rng(e.seed,frame);
      for(let i=0;i<e.count;i++){
        const a=q.range(0,tau),r=e.size*s*q.range(.2,.6),b=a+q.range(1.2,2.8),d=e.size*s*q.range(.5,1);
        crackle(p,zigzag(q,x+cos(a)*r,y+sin(a)*r*1.1,x+cos(b)*d,y+sin(b)*d*1.1,.3,.5),(1-u)**.6*.95,e.c,.2);
      }
    },
    cross(p,e,x,y,s,u){
      // Four long points, the fixed sign for a perfect answer.
      const r=e.size*s*(1-.55*u),w=Math.max(1,Math.min(5,r*.12)*(1-u));
      p.glow(x,y,r*.9*(1-u),e.c[4],.7);
      for(const [a,k] of [[0,1.5],[PI/2,1],[PI/4,.5],[-PI/4,.5]])for(const d of [-1,1]){
        // Three nested spikes, each shorter and hotter, taper the point.
        for(const [len,wide,ink] of [[1,.5,3],[.72,1,5],[.42,1.5,6],[.62,.45,7]])
          p.beam(x,y,x+d*cos(a)*r*k*len,y+d*sin(a)*r*k*len,Math.max(1,w*wide*(k>.6?1:.6)),e.c[ink]);
      }
    }
  };
  const flat={
    shock(p,e,x,y,s,u){
      const r=e.size*s*easeOut(u);
      for(const [k,c,w] of [[1,e.c[2],.07],[.97,e.c[5],.045],[.93,e.c[7],.018]])ripple(p,x,y,r*k,e.squeeze,c,Math.max(1,Math.min(6,w*r)*(1-u)),e.seed,u*1.2);
    },
    crack(p,e,x,y,s,u){
      const q=rng(e.seed,2),r=e.size*s*Math.min(1,u*9),n=9;
      for(let i=0;i<n;i++){
        const a=i*tau/n+q.range(-.2,.2),k=r*q.range(.55,1),mx=x+cos(a+.16)*k*.5,my=y+sin(a+.16)*k*.5*e.squeeze;
        const c=earth[u<.7?0:1],w=Math.max(1,.05*r*(1-u));
        p.beam(x+cos(a)*r*.12,y+sin(a)*r*.12*e.squeeze,mx,my,w,c);
        p.line(mx,my,x+cos(a)*k,y+sin(a)*k*e.squeeze,c);
      }
    }
  };
  const quake=(at,size=2.4)=>{
    spawn('crack',at,1.5,{size,c:earth,flat:true});
    spawn('shock',at,.42,{size:size*1.25,c:earth,flat:true});
    shards(at,18,{speed:4.2,up:3.4,c:earth,size:.085,life:.55});
  };
  return {
    clear(){live.length=motes.length=0;primed=null;},
    react(events,player,boss,hand){
      yaw=player.yaw;
      for(const e of events)switch(e.type){
        case 'strike':{
          if(e.waterReturn){
            const dir=boss.kick+PI;
            spawn('flare',e.point,.19,{skin:true,size:.85,c:water,angle:.24,rays:9,yaw:dir+PI});
            if(stage.world)spawn('returnSpray',e.point,.42,{yaw:dir});
            else spawn('ring',e.point,.24,{skin:true,size:.82,c:ice,yaw:dir+PI});
            spray(e.point,dir,true);
            break;
          }
          // The boxing controller already spawns the burst at the knuckles.
          if(e.punch)break;
          const [y,size,angle]=blows[e.action]??blows.atk1,k=e.target.isBoss?1:.62;
          const at=e.point??contact(player,e.target,y*k),c=e.boost?fever:gold,big=e.action==='atk5'||e.action==='power2'||e.action==='power3'||e.action==='atk_heavy';
          const grow=e.action==='atk_heavy'?.8+.12*e.level:1;
          if(e.action!=='atk_heavy'&&e.action!=='power3')spawn('slash',at,big?.30:.20,{skin:true,size:size*k*grow,angle,bend:e.action==='atk2'?-1:1,c});
          if(e.action==='power1')spawn('slash',at,.22,{skin:true,size:size*k*.8,angle:angle+.28,bend:-1,c});
          spawn('flare',at,big?.26:.15,{skin:true,size:size*k*grow*(big?.95:.62),angle:angle+.4,rays:big?12:7,c});
          if(big){
            spawn('ring',at,.32,{skin:true,size:size*k*grow,c});
            spawn('arcs',at,.46,{skin:true,size:size*k*1.1,count:e.action==='power3'||e.level>3?5:3,c});
          }else if(e.volts)spawn('arcs',at,.24,{skin:true,size:size*k,count:2,c});
          shards(at,big?18:7,{speed:big?4.6:2.8,c,size:big?.07:.048});
          break;
        }
        case 'tailCharge':
          primed={player,age:0,life:e.lead,seed:seed++,profile:e.profile};
          break;
        case 'recoil':{
          const {profile,start}=e,{kind,low,side,giant}=profile;
          const point=hand?responsePoint(boss,start,profile,hand):e.point;
          const scale=profile.size*(giant?1.46:1)*(stage.calm?.71:1);
          const dir=Math.atan2(point.x-start.x,point.z-start.z),c=returnInk[kind];
          spawn('glint',point,.144,{profile,start,c,size:scale});
          spawn('flare',point,.17,{skin:true,c,size:.81*scale,angle:side*.35,rays:scale>1?10:7,yaw:dir});
          if(kind==='wave'||kind==='drop'){
            if(stage.world&&kind==='wave')spawn('returnSpray',point,.36,{yaw:dir+PI});
            spray(point,dir+PI,true);
          }else if(kind==='sweep'){
            spawn('slash',point,.16,{skin:true,c,size:scale,angle:side*(low?.14:.56),bend:side,yaw:dir});
          }else if(kind==='heavy'||kind==='beam'){
            spawn('ring',point,.21,{skin:true,c,size:.87*scale,yaw:dir});
          }
          if(c!==water)shards(point,stage.calm?3:Math.ceil(8*scale),{c,speed:4.1,up:2.2,life:.22});
          break;
        }
        case 'parry':{
          primed=null;
          if(e.reflection){
            const a=e.reflection,at=new Vector3(a.x,a.y,a.z);
            const angle=Math.atan2(boss.position.x-at.x,boss.position.z-at.z);
            if(e.profile){
              const {kind,size,side,low,giant,delay}=e.profile;
              const k=size*(stage.calm?.7:1)*(giant?1.21:1);
              spawn('cross',at,.116,{size:k,c:gold,bias:giant?.45:.27});
              if(kind==='sweep')spawn('slash',at,.148,{size:1.33*k,c:gold,yaw:angle,angle:side*(low?.15:.49),bend:-side});
              else if(kind!=='jab')spawn('ring',at,.165,{size:.96*k,c:gold,yaw:angle});
              if(!stage.calm&&kind!=='orb')spawn('riposte',at,delay,{profile:e.profile,c:returnInk[kind]});
              spray(at,angle,false);
              break;
            }
            spawn('cross',at,.115,{size:stage.calm?.63:.98,c:gold});
            spawn('ring',at,.18,{size:.94,c:gold,yaw:angle});
            spray(at,angle,false);
            break;
          }
          const at=player.position.clone().setY(.67+player.height);
          if(boss){
            const delta=boss.position.clone().sub(player.position);
            if(delta.lengthSq()>.01)at.add(delta.setLength(.55));
          }
          spawn('cross',at,.26,{size:1.48,c:gold});
          spawn('arcs',at,.36,{size:1.45,count:3,c:gold});
          spawn('shock',player.position,.31,{flat:true,size:1.48,c:gold});
          spawn('ring',at,.36,{size:1.5,c:gold});
          shards(at,22,{speed:6,up:2.6,c:gold,size:.05,life:.36});
          break;
        }
        case 'block':case 'clang':{
          const at=player.position.clone().add(new Vector3(sin(player.yaw)*.6,.75,cos(player.yaw)*.6));
          spawn('flare',at,.16,{size:.7,angle:.3,rays:8,c:ice});
          shards(at,9,{speed:3.4,c:e.type==='clang'?gold:ice});
          break;
        }
        case 'shatter':shards(player.position.clone().setY(.7),26,{speed:4.4,up:3,c:ice,size:.08,life:.6});break;
        case 'hurt':{
          const at=player.position.clone().setY(.55);
          spawn('flare',at,e.heavy?.26:.18,{size:e.heavy?1.15:.72,angle:.2,rays:e.heavy?12:8,c:blood});
          shards(at,e.heavy?18:8,{speed:e.heavy?4.4:2.6,c:blood});
          if(e.heavy)spawn('ring',at,.3,{size:1.1,c:blood});
          break;
        }
        case 'heal':
          rise(player.position,26);
          spawn('shock',player.position,.6,{size:1.1,c:leaf,flat:true});
          break;
        case 'death':rise(player.position,24,{c:ice,life:2,speed:.8,radius:.4});break;
        case 'stagger':{
          const at=contact(player,boss,1.5);
          spawn('ring',at,.5,{skin:true,size:2.4,c:ice});
          spawn('flare',at,.4,{skin:true,size:1.9,angle:.1,rays:14,c:ice});
          shards(at,30,{speed:5.4,up:4,c:ice,size:.085,life:.7});
          quake(boss.position,2.1);
          break;
        }
        case 'kill':{
          const at=contact(player,boss,1.4);
          spawn('cross',at,.6,{skin:true,size:2.6,c:gold});
          spawn('ring',at,.7,{skin:true,size:3.4,c:gold});
          shards(at,40,{speed:6,up:4.6,c:gold,size:.09,life:1});
          break;
        }
        case 'enrage':
          for(let i=0;i<3;i++)spawn('shock',boss.position,.75+.2*i,{size:3+2.2*i,c:water,flat:true});
          spawn('ring',boss.position.clone().setY(1.7),.7,{size:3.4,c:water});
          shards(boss.position.clone().setY(1.2),44,{speed:5.4,up:5,c:water,size:.10,life:.95});
          break;
        case 'tread':{
          const side=(Math.round(boss.water.mind.stride/1.16)%2?1:-1)*.55;
          const at=boss.position.clone().add(new Vector3(cos(boss.yaw)*side,.05,-sin(boss.yaw)*side));
          for(let i=0;i<6;i++)motes.push({at:at.clone(),v:new Vector3(R.range(-1,1),R.range(.3,.9),R.range(-1,1)),age:0,life:.45,size:R.range(.06,.12),c:earth,gravity:1.2});
          break;
        }
      }
    },
    // dt is real time, so sparks keep flying while a blow holds the scene.
    draw(dt,boss,pitch,tailTip,hand){
      if(primed){
        const {player:p,age,life,seed}=primed;
        const active=primed.profile?boss?.water?.answer===primed.profile:boss?.water?.parry;
        if(!p.parrying||!active||age>=life)primed=null;
        else{
          if(tailTip)tailTip(tip);
          else{
            const a=p.yaw+tau*(p.atkT-.5);
            tip.set(p.position.x+.89*sin(a),p.height+.62,p.position.z+.89*cos(a));
          }
          const q=stage.project(tip);
          if(q.depth>.45){
            const pen=stage.over(q.depth-.08),k=.6+.4*age/life;
            star(pen,q.x,q.y,Math.max(2,q.scale*.115*k),gold[6]);
            if(!stage.calm){
              draw.arcs(pen,{seed,age,count:2,size:.30,c:gold},q.x,q.y,q.scale,.12);
              stage.emit?.(tip,'lightning',.65*k,1.12);
            }
          }
          primed.age+=dt;
        }
      }
      const squeeze=Math.max(.16,sin(pitch));
      if(boss?.hp>0&&boss.water?.mind?.phase===2&&!boss.stun&&R.range(0,1)<dt*34)
        rise(boss.position,1,{radius:1.25,height:1.9,c:water,life:.8,speed:2.1,size:.06});
      if(boss?.hp&&boss.stun&&R.range(0,1)<dt*8)spawn('arcs',boss.position.clone().setY(1.5),.22,{skin:true,size:1.5,count:2,c:ice});
      if(boss&&!boss.hp&&boss.fade>0&&boss.fade<1)rise(boss.position,1+Math.floor(dt*60),{radius:1.2,height:2.6*(1-boss.fade)+.3,c:gold,life:1.6,speed:1.5,size:.06});
      for(let i=live.length-1;i>=0;i--){
        const e=live[i];
        e.age+=dt;
        const u=e.age/e.life;
        if(u>=1){live.splice(i,1);continue;}
        if(e.type==='riposte'){
          if(boss?.hp&&boss.water?.answer===e.profile)riposte(stage,e,boss,u,hand);
          continue;
        }
        if(e.type==='glint'){
          if(!boss?.hp||boss.water?.answer!==e.profile)continue;
          const pos=responsePoint(boss,e.start,e.profile,hand);
          const q=stage.project(pos);
          if(q.depth<.55)continue;
          const pen=stage.over(q.depth-.17*boss.water.scale);
          const r=Math.min(q.scale*e.size*.61,stage.height*.11)*(1-u*u);
          for(let j=0;j<6;j++){
            const a=.34+j*PI/3,k=j%3===0?1.32:.84;
            const x=q.x+cos(a)*r*k,y=q.y+sin(a)*r*k;
            pen.beam(q.x,q.y,x,y,Math.max(1,r*.21),e.c[3]);
            pen.beam(q.x,q.y,x,y,Math.max(1,r*.092),e.c[7]);
          }
          star(pen,q.x,q.y,Math.max(1,r*.38),gold[7]);
          stage.emit?.(pos,'parry',1.2*(1-u),e.size+1);
          continue;
        }
        const a=stage.project(e.at,e.flat?.04:e.at.y);
        if(a.depth<.4)continue;
        if(stage.world){
          if(e.type==='returnSpray'){returnSpray(stage,e.at,e.yaw,u);continue;}
          if(e.type==='cross'||e.type==='flare'||e.type==='shock'){
            const hue=e.c===leaf?'heal':e.c===ice||e.c===water?'water':e.c===blood?'wound':e.type==='cross'?'parry':'lightning';
            const power=e.type==='cross'?2.8:e.type==='shock'?.62:1.83;
            stage.emit?.(e.at,hue,power*(1-u)**2,2+e.size);
          }
          if(spatialImpact(stage,e,u))continue;
        }
        if(e.flat)flat[e.type](stage.ground,Object.assign(e,{squeeze}),a.x,a.y,a.scale,u);
        else draw[e.type](stage.over(a.depth-(e.bias??0),e.skin?.9:-.35),e,a.x,a.y,a.scale,u);
      }
      for(let i=motes.length-1;i>=0;i--){
        const m=motes[i];
        m.age+=dt;
        if(m.age<0)continue;
        const u=m.age/m.life;
        if(u>=1||m.at.y<0){motes.splice(i,1);continue;}
        const from=m.trail?m.at.clone().addScaledVector(m.v,-.026):null;
        m.at.addScaledVector(m.v,dt);
        m.v.y-=m.gravity*dt;
        const a=stage.project(m.at);
        if(a.depth<.4)continue;
        const size=Math.max(1,m.size*a.scale*(1-u*u)),p=stage.over(a.depth);
        if(from&&size>1.2)streak(p,a,stage.project(from),size,m.c);
        else if(size>2.6)star(p,a.x,a.y,size*.8,m.c[u<.5?6:4]);
        else p.rect(Math.round(a.x),Math.round(a.y),Math.ceil(size),Math.ceil(size),m.c[u<.35?7:u<.7?5:3]);
      }
    }
  };
}
