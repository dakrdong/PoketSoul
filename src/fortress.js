// Giant repertoire. The score, combat, stage, rig and sound share these beat times.
import {Vector3,MathUtils} from 'three';
import {between,runway} from './giant-arena.js';
import {checkCadence} from './boss-rhythm.js';
import {shielded} from './vitals.js';
import {markStrike} from './boss-contact.js';

const smooth=MathUtils.smoothstep;
export const phaseHealth=1600;
export const fortressMenu={
  gauntlet:{near:0,far:4.2,weight:2.4,giantOnly:true},
  echo:{near:0,far:Infinity,weight:1.15,giantOnly:true},
  march:{near:0,far:9,weight:1.7,giantOnly:true},
  fault:{near:0,far:Infinity,weight:1.12,breaker:true,wide:true,giantOnly:true},
  rally:{near:5.6,far:Infinity,weight:1.55,giantOnly:true}
};
function score(id,times,kinds,harm,recover,options={}){
  checkCadence(id,times);
  const beats=times.map((at,i)=>({at,i,kind:kinds[i],harm:harm[i],event:'contact'}));
  const markers=[...beats];
  if(id==='echo'||id==='rally'){
    for(const {i,at} of beats){
      const launch=id==='echo'?at-.32:i?(at+times[i-1])/2:at-.85;
      markers.push({at:launch,event:'launch',i});
    }
    markers.push({at:times.at(-1)+(id==='rally'?.31:.22),event:'backfire'});
  }
  markers.sort((a,b)=>a.at-b.at);
  return {id,effect:id,fortress:true,beats,markers,impact:times[0],release:times[0]-.25,
    poses:[[0,1]],recover,next:recover,...options};
}
export const echoes=[[3.5,4,4.5,5],[3.5,4,4.75,5.125],[3.5,3.875,4.625,5.125]].map((times,variant)=>
  score('echo',times,['bullet','bullet','bullet','beam'],[8,8,9,18],times.at(-1)+3.18,{variant}));
export const fortressMoves={
  gauntlet:score('gauntlet',[1,1.5,2.75,3.25],['heavy','heavy','heavy','wave'],[10,10,20,13],5.25),
  echo:echoes[0],
  march:score('march',[1.5,2,2.5,3.5,4,4.5],['heavy','heavy','heavy','heavy','heavy','heavy'],[7,7,7,11,12,19],6.25),
  fault:score('fault',[1.5,2,2.5,4,4.5,5],Array(6).fill('wave'),[13,13,13,26,16,16],6.55,
    {breaker:{start:1,release:4,hit:4}}),
  rally:score('rally',[3,4.5,5.5,6.25,6.75],Array(5).fill('orb'),[18,20,22,24,27],10.7)
};
export const groupOf=i=>i===0?3:i===1||i>=8?2:i%2?1:0;
export const bands=[0,6.3,12.45,19.96];
export const bandIndex=i=>[2,1,0,0,1,2][i];
export const gapAngle=i=>(i%3)*Math.PI/8;
export const safeHalf=.135;
export function safeLane(angle,i){
  // Four open paths, rotated between courses. The central detonation has no gaps.
  return i!==3&&Math.cos((angle-gapAngle(i))*4)>Math.cos(safeHalf*4);
}
export function faultZone(p,i){
  const r=Math.hypot(p.x,p.z),band=bandIndex(i);
  return r>=bands[band]&&r<bands[band+1]&&!(r>.35&&safeLane(Math.atan2(p.x,p.z),i));
}
// The launch marker locks the target and starts the pressure sound.
// Keep that tell and every parry window independent from the short beam flight.
export const rallyBlast=contact=>contact-.14;
export const orbEnd=7.06;
export function openFortress(w,p){
  const {clock,boss}=w;
  const move=clock.move;
  // A missed volley shortens only this performance, never the shared score.
  clock.selected={...move,markers:move.markers.slice()};
  const n=new Vector3(Math.sin(boss.yaw),0,Math.cos(boss.yaw));
  const fire=w.fort={n,shots:[],wins:0,down:0,failAt:null,
    step:0,limit:runway(boss.position,n),target:p.position.clone().setY(.67)};
  if(move.id==='echo'||move.id==='rally')w.fire=fire;
}
export function fortressPhase(w){
  const {id,beats}=w.move,t=w.time;
  if(t>=beats.at(-1).at+.22)return 'recover';
  return t<beats[0].at-.32?'tell':id;
}

const strideAt=(t,beats)=>beats.slice(0,4).reduce((u,{at},i)=>u+(i===3?1.55:1.14)*smooth(t,at-(i===3?.74:.39),at-.24),0);
export function moveFortress(w,p){
  const {fort:f,boss,clock:{time:t,move:m}}=w;
  if(!f||t<0)return;
  if(m.id==='march'){
    const d=strideAt(t,m.beats),gap=boss.position.distanceTo(p.position);
    const add=Math.min(d-f.step,Math.max(0,gap-boss.clearance),Math.max(0,f.limit));
    if(add>0){boss.position.addScaledVector(f.n,add);f.limit-=add;}
    f.step=d;
  }
  if(m.id==='echo'||m.id==='rally'){
    const shot=f.shots.at(-1);
    if(!shot||t>shot.at)f.target.copy(p.position).setY(.67);
    f.n.subVectors(f.target,boss.position).setY(0).normalize();
  }
}
// One footprint drives both the live marking and the hit. Lateral offsets are in boss space.
export function footprint(w,i){
  const {boss,clock:{move:m},fort:f}=w;
  let x=0,z=0,r=0;
  if(m.id==='gauntlet'){
    x=[.92,-.92,0,0][i];z=i<2?2.70:2.53;r=[1.79,1.79,2.75,4.95][i];
  }else if(m.id==='march'){
    x=[.88,-.88,.88,-.88,.91,0][i];z=i<4?.72:i===4?2.83:3.81;r=[3.55,3.55,3.55,4.2,2.1,2.02][i];
  }else if(m.id==='fault')return {position:new Vector3(),r:bands[bandIndex(i)+1]};
  else return {position:f.shots[i]?.target??f.target,r:m.id==='rally'?.97:i===3?1.42:1.13};
  const position=boss.position.clone().addScaledVector(f.n,z);
  position.x+=x*f.n.z;position.z-=x*f.n.x;
  return {position,r};
}
function threat(w,p,i){
  const {clock:{move:m},fort:f,boss}=w;
  if(m.id==='fault')return faultZone(p.position,i)&&!(p.height>.63&&i!==3);
  if(m.id==='echo'||m.id==='rally'){
    if(!f.shots[i]||f.shots[i].block)return false;
  }
  const {position,r}=footprint(w,i);
  return Math.hypot(p.position.x-position.x,p.position.z-position.z)<=r&&
    !between(boss.position,p.position)&&!(m.id==='march'&&i<4&&p.height>.7);
}
export function fortLead(w,p){
  const {move:m,time:t,cursor}=w.clock,mark=m.markers[cursor];
  if(!w.fort||mark?.event!=='contact'||w.counter===mark.i||!threat(w,p,mark.i))return Infinity;
  return Math.max(0,mark.at-t);
}
export function fortProfile(w){
  const {move:m,cursor}=w.clock,{i,at,kind}=m.markers[cursor];
  const hand=m.id==='gauntlet'&&i<3||m.id==='march'&&i===4;
  const profile={kind,at,i,giant:true,low:false,side:i%2?-1:1};
  if(hand){profile.socket=i===1?'palm':'claw';profile.side=i===1?-1:1;}
  if(m.id==='march'&&i===5)profile.socket='mouth';
  if(m.id==='echo')profile.port=w.ports?.[w.fort.shots[i].port]?.tip;
  if(m.id==='rally'){
    profile.port=w.ports?.[0]?.tip;
    profile.delay=(m.beats[i+1]?.at-at)/2||orbEnd-at;
  }
  return profile;
}
function shorten(w,at){
  const {move:m,cursor}=w.clock;
  m.markers.length=cursor;
  m.recover=m.next=at;
}
export function fortEvent(w,p,event,i,damage){
  const {fort:f,clock:{move:m,time:t},boss}=w;
  if(event==='launch'){
    const {at}=m.beats[i];
    const target=p.position.clone().setY(.67);
    f.target.copy(target);
    const block=between(boss.position,target);
    const end=block?boss.position.clone().lerp(target,block.t).setY(1.48):target;
    const port=m.id==='rally'?0:[2,3,1,0][i];
    f.shots[i]={t,at,target,end,port,block:!!block};
    return;
  }
  if(event==='backfire'){
    if(f.wins===m.beats.length){
      f.down=t;
      if(m.id==='rally')boss.receive(120,0,boss.yaw+Math.PI,boss.position.clone().setY(2.6));
    }else shorten(w,t+1);
    return;
  }
  if(event!=='contact')return;
  const {harm}=m.beats[i],orb=m.id==='rally';
  if(w.counter===i){
    w.outcome='parry';
    f.wins++;
    if(!orb)boss.receive(m.id==='echo'&&i<3?damage/4:damage,0,boss.yaw+Math.PI);
  }else if(!threat(w,p,i))w.outcome='miss';
  else if(shielded(p)||p.knockdown||w.dodgedBreaker||p.roll&&p.roll<.8)w.outcome='evade';
  else if(!(m.breaker&&m.breaker.hit===t)&&w.frontal(p)&&p.blockImpact(.24))w.outcome='block';
  else{
    w.outcome='hit';
    p.yaw=Math.atan2(boss.position.x-p.position.x,boss.position.z-p.position.z);
    p.startHit(m.id==='fault'||m.id==='march'&&i<4,harm);
  }
  const ground=m.id==='fault'||m.id==='march'&&i<4||m.id==='gauntlet'&&i===3;
  markStrike(w,p,w.outcome,ground?.28:.64);
  w.contacts[i]=w.outcome;
  const shot=f.shots[i];
  if(shot){
    shot.result=w.outcome;
    if(orb){
      if(w.outcome==='parry')shot.bounce=p.position.clone().setY(.67);
      else{f.failAt=t;shorten(w,t+1.13);}
    }
  }
}
