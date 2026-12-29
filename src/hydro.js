import {markStrike} from './boss-contact.js';
import hydroArt from '../sprites/companion/tripo/hydro.json' with {type:'json'};
import {sheetTime} from './boss-patterns.js';
export {hydroArt};
export const jetRadius=.42,pumpRadius=1.18,jetEnd=12,jetStart=1.45;

export function hydroFrame(w){
  const {at,turn}=hydroArt;
  const {time,move:m}=w.clock;
  if(time<0||time>=m.recover)return -1;
  const t=m.deluge?(time<m.impact?Math.min(1,time)*1.4+1.35*time/m.impact:
    time<m.deluge.stop?2.75+time-m.impact:3.55+(time-m.deluge.stop)*.8):sheetTime(m,time);
  const reflected=w.outcome==='parry'&&time<m.hydro.stop;
  if(reflected&&t*1000>=at[turn]-1e-6)return at.findLastIndex(ms=>ms<=t*1000+1e-6);
  // Pulse through recoil and breathing without restarting the attack.
  let ms=t*1000;
  if(!reflected&&t>=3.14&&time<(m.hydro?.stop??m.deluge.stop))ms=Math.floor((t-3.14)/.14)%2?2990:2830;
  else if(t>=4.2&&t<4.83)ms=Math.floor((t-4.2)/.24)%2?3980:3730;
  for(let i=turn-1;i>=0;i--)if(at[i]<=ms+1e-6)return i;
  return 0;
}

// In the original firing frame, not the direction to the moving player.
export function curtainX(w,z,time=w.clock.time){
  const {open,close}=w.hydro;
  const u=Math.max(0,Math.min(1,(time-open)/(close-open)));
  return 1.42+.66*(1-u*u*(3-2*u))*Math.max(0,z-jetStart);
}
export function hydroRange(w,player,side=false){
  const dx=player.position.x-w.origin.x,dz=player.position.z-w.origin.z;
  const c=Math.cos(w.boss.yaw),s=Math.sin(w.boss.yaw);
  const z=dx*s+dz*c,x=Math.abs(dx*c-dz*s);
  if(z<jetStart||z>jetEnd)return false;
  return side?!w.cutStreams.has(Math.sign(dx*c-dz*s))&&Math.abs(x-curtainX(w,z))<=jetRadius:x<=pumpRadius;
}

// Use exactly the same discrete samples as pressure(), including the very
// first water from the muzzle. Never flash for a stream that passes outside.
export function curtainContact(w,player,window){
  const {time,move,cursor}=w.clock;
  if(time<w.hydro.open-window||time>=w.hydro.close||w.curtainResult==='hit')return null;
  const dx=player.position.x-w.origin.x,dz=player.position.z-w.origin.z;
  const c=Math.cos(w.boss.yaw),s=Math.sin(w.boss.yaw);
  const z=dx*s+dz*c,x=dx*c-dz*s,side=Math.sign(x);
  if(z<jetStart||z>jetEnd||w.cutStreams.has(side))return null;
  for(let i=cursor;i<move.markers.length;i++){
    const m=move.markers[i];
    if(m.at>time+window+1e-9)break;
    if(m.event==='curtain'&&Math.abs(Math.abs(x)-curtainX(w,z,m.at))<=jetRadius)
      return {at:m.at,side};
  }
  return null;
}

export function pressure(w,player,event,damage){
  const {boss,clock}=w,t=clock.time;
  const opening=event==='impact',wall=event==='curtain';
  if(opening){
    if(w.parry){
      w.outcome='parry';
      w.reflected=true;
      markStrike(w,player,w.outcome);
      boss.receive(damage,0,boss.yaw+Math.PI);
      return;
    }
    w.outcome='miss';
  }
  if(!wall&&w.outcome==='parry')return;
  const key=wall?'curtainResult':'outcome';
  if(w[key]==='hit'||!hydroRange(w,player,wall))return;
  if(player.roll&&player.roll<.8){
    w[key]='evade';
    return;
  }
  if(wall&&t<w.nextBlock-1e-9)return;
  if(wall&&w.frontal(player)&&player.blockImpact(.21,12)){
    w[key]='block';
    markStrike(w,player,w[key]);
    w.nextBlock=t+.2;
    return;
  }
  // Only the mouth jet breaks a held guard. A deflection at its leading
  // edge cancels the entire jet, including the remaining contact samples.
  w[key]='hit';
  // startHit drops the shield and turns the player. Preserve the plane
  // that actually broke, even for a late entry into a live jet.
  if(!wall)w.pumpHit={time:t,shield:player.guarding?
    {position:player.position.clone(),yaw:player.yaw}:null};
  player.yaw=Math.atan2(boss.position.x-player.position.x,boss.position.z-player.position.z);
  markStrike(w,player,w[key]);
  player.startHit(false,wall?14:38);
}
