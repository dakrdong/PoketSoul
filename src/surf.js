import {markStrike} from './boss-contact.js';
import {beatPath,beatSeconds,travelAt,arrivalAt} from './boss-rhythm.js';
import surfArt from '../sprites/companion/tripo/surf.json' with {type:'json'};
import {sheetTime} from './boss-patterns.js';
import {parryWindow} from './practice-orbs.js';
export {surfArt};

export function surfFrame(w){
  const {time:t,move:m}=w.clock;
  const frameTime=sheetTime(m,t);
  return t<0||t>=m.recover?-1:surfArt.at.findLastIndex(ms=>ms<=frameTime*1000+1e-6);
}

// Pin the opening radius to a half beat. Nothing follows the player
// after the tell. Moving inward or outward still changes the crossing.
export function tideTiming(w,player){
  const m=w.clock.move,{peak,reverse,gather,inside,outside}=m.surf;
  const f=(w.origin.distanceTo(player.position)-inside)/(outside-inside);
  const pass=(start,end,u)=>{
    const tick=beatSeconds/2,span=end-start;
    const near=tick*Math.round(u*span/tick-1e-9);
    return beatPath(u,Math.max(tick,Math.min(span-tick,near))/span);
  };
  return [pass(m.release,peak,f),pass(reverse,gather,1-f)];
}

// One radial path for the visual crest, crossing test and warning time.
export function waveRadius(w,t=w.clock.time){
  const {peak,reverse,gather,inside,outside}=w.surf;
  const start=w.clock.move.release;
  const f=t<peak?travelAt(w.tides?.[0],(t-start)/(peak-start)):t<reverse?1:
    1-travelAt(w.tides?.[1],(t-reverse)/(gather-reverse));
  return inside+(outside-inside)*Math.max(0,Math.min(1,f));
}
export function waveArrival(w,pass,gap){
  const m=w.clock.move,{inside,outside,peak,reverse,gather}=w.surf;
  const u=(gap-inside)/(outside-inside);
  return pass===0?m.release+(peak-m.release)*arrivalAt(w.tides?.[0],u):
    reverse+(gather-reverse)*arrivalAt(w.tides?.[1],1-u);
}
export function surfThreat(w,player){
  const {time:t,move:m}=w.clock,{peak,reverse,gather,inside,outside,blast}=w.surf;
  const gap=w.origin.distanceTo(player.position);
  const i=t<=peak?0:t<gather?1:2;
  if(w.contacts[i]||w.counter===i)return -1;
  if(i===2)return gap<=blast&&m.impact-t<=parryWindow+1e-9&&t<m.impact?i:-1;
  if(gap<inside||gap>outside||i===1&&t<reverse-parryWindow)return -1;
  const lead=waveArrival(w,i,gap)-t;
  return lead>=-1e-9&&lead<=parryWindow+1e-9?i:-1;
}

export function surfHit(w,player,i,damage){
  if(w.contacts[i])return;
  const t=w.clock.time,{peak,gather,blast,outside}=w.surf;
  const gap=w.origin.distanceTo(player.position);
  const counter=w.counter===i;
  if(i<2){
    const remaining=i===0?gap-waveRadius(w):waveRadius(w)-gap;
    const crossed=remaining<=1e-8&&w.waveGap[i]>0;
    w.waveGap[i]=remaining;
    const end=i===0?peak:gather;
    // A successful timed deflection stays attached to the accepted crest.
    if(counter&&t+1e-9<w.surfParryAt&&t<end)return;
    if(!counter&&!crossed&&Math.abs(remaining)>1e-8){
      if(t>=end)w.contacts[i]='miss';
      return;
    }
    if(!counter&&gap>outside+1e-8){
      if(t>=end)w.contacts[i]='miss';
      return;
    }
  }
  if(counter){
    w.outcome='parry';
    w.boss.receive(damage,0,w.boss.yaw+Math.PI);
  }else if(i===2&&gap>blast)w.outcome='miss';
  else if(w.dodgedBreaker||player.roll&&player.roll<.8)w.outcome='evade';
  else if(i!==2&&w.frontal(player)&&player.blockImpact(.28,20))w.outcome='block';
  else{
    w.outcome='hit';
    if(i===2&&player.guarding)w.surfShield={position:player.position.clone(),yaw:player.yaw};
    const dx=w.origin.x-player.position.x,dz=w.origin.z-player.position.z;
    player.yaw=Math.atan2(dx,dz)+(i===1?Math.PI:0);
    player.startHit(false,i===2?36:18);
  }
  w.contacts[i]=w.outcome;
  markStrike(w,player,w.outcome,i===2?.35:.56);
  w.surfContact={i,time:t,position:player.position.clone(),result:w.outcome};
}

export function deflectSurf(w,player){
  const i=surfThreat(w,player);
  w.counter=i;
  w.surfParryAt=i===2?w.clock.move.impact:waveArrival(w,i,w.origin.distanceTo(player.position));
}
