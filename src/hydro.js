import hydroArt from '../sprites/companion/tripo/hydro.json' with {type:'json'};
export {hydroArt};
export const jetRadius=.42,pumpRadius=1.18,jetEnd=12,jetStart=1.45;

export function hydroFrame(w){
  const {at,turn}=hydroArt;
  const {time:t,move:m}=w.clock;
  if(t<0||t>=m.recover)return -1;
  const reflected=w.outcome==='parry'&&t<m.hydro.stop;
  if(reflected&&t*1000>=at[turn]-1e-6)return at.findLastIndex(ms=>ms<=t*1000+1e-6);
  // Pulse through recoil and breathing without restarting the attack.
  let ms=t*1000;
  if(!reflected&&t>=3.14&&t<m.hydro.stop)ms=Math.floor((t-3.14)/.14)%2?2990:2830;
  if(t>=4.2&&t<4.83)ms=Math.floor((t-4.2)/.24)%2?3980:3730;
  for(let i=turn-1;i>=0;i--)if(at[i]<=ms+1e-6)return i;
  return 0;
}

// In the original firing frame, not the direction to the moving player.
export function curtainX(w,z){
  const {open,close}=w.hydro;
  const u=Math.max(0,Math.min(1,(w.clock.time-open)/(close-open)));
  return 1.42+.66*(1-u*u*(3-2*u))*Math.max(0,z-jetStart);
}
export function hydroRange(w,player,side=false){
  const dx=player.position.x-w.origin.x,dz=player.position.z-w.origin.z;
  const c=Math.cos(w.boss.yaw),s=Math.sin(w.boss.yaw);
  const z=dx*s+dz*c,x=Math.abs(dx*c-dz*s);
  if(z<jetStart||z>jetEnd)return false;
  return side?Math.abs(x-curtainX(w,z))<=jetRadius:x<=pumpRadius;
}

export function pressure(w,player,event,damage){
  const {boss,clock}=w,t=clock.time;
  const opening=event==='impact',wall=event==='curtain';
  if(opening){
    if(w.parry){
      w.outcome='parry';
      w.reflected=true;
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
  player.startHit(false,wall?14:38);
}
