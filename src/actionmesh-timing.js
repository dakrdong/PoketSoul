import {heroLowPhase} from './turtle-contact.js';
import {MathUtils} from 'three';
import {powers,quickStart} from './power.js';
import {pilot} from './attacks.js';
import {ATK_SPEC} from './movement.js';
import {airWindows,fourthLanding} from './animation.js';

const between=(a,b,t)=>MathUtils.lerp(a,b,MathUtils.clamp(t,0,1));

// Map the game hitbox to the captured strike. An optional entry point lets
// a charged or airborne follow-up omit the already played wind-up.
export function warpImpact(u,game,clip,entry=0){
  if(!(game>0&&game<1&&clip>entry&&clip<1))return between(entry,1,u);
  if(u<=game){
    const s=u/game;
    return between(entry,clip,s*(.82+.18*s));
  }
  return between(clip,1,(u-game)/(1-game));
}

// On the fourth clip the inverted strike is followed by forward-facing
// frames 31..33. Only play its ground recovery if the combo expires.
export function comboPhase(name,player,meta){
  const u=player.atkT;
  const hit=pilot[name].impact;
  const strike=meta.impactPhase;
  if(name==='atk5')return warpImpact(u,hit,strike,player.atkStartHeight>0?.35:0);
  if(name==='atk3'){
    if(u<=hit)return warpImpact(u,hit,strike);
    const cancel=ATK_SPEC.atk3.cancelAt;
    return u<cancel?between(strike,.87,(u-hit)/(cancel-hit)):between(.87,1,(u-cancel)/(1-cancel));
  }
  const turn=meta.hoverEnd+.02;
  const hold=turn+.02;
  if(player.atk==='atk4'){
    if(u<=hit)return warpImpact(u,hit,strike);
    const cancel=ATK_SPEC.atk4.cancelAt;
    return u<cancel?between(strike,turn,(u-hit)/(cancel-hit)):between(turn,hold,(u-cancel)/(1-cancel));
  }
  const {fallStart,contact}=fourthLanding;
  const left=player.comboWindow;
  if(left>fallStart)return between(hold,.66,(.38-left)/(.38-fallStart));
  if(left>contact)return between(.66,.74,(fallStart-left)/(fallStart-contact));
  return between(.74,1,1-left/contact);
}

// Use the same hitbox clock for multi-contact animations as for single hits.
export function piecewise(t,knots){
  if(t<=knots[0][0])return knots[0][1];
  for(let i=1;i<knots.length;i++){
    const [t0,u0]=knots[i-1],[t1,u1]=knots[i];
    if(t<=t1)return between(u0,u1,(t-t0)/(t1-t0));
  }
  return knots.at(-1)[1];
}

export const dashLanding=22/28;

// F14..64 in the capture. Give the rotation the whole airborne window.
// Take time from the still frames on either side of the landing crouch.
const rollKeys=[
  [0,0],[.11,6],[airWindows.roll[0],11],[.37,17],[.58,22.5],
  [airWindows.roll[1],28],[.83,33],[.9,42],[1,50]
];
export const forwardRollPhase=u=>piecewise(u,rollKeys)/50;

export function powerPhase(name,t,meta){
  const spec=powers[name],strike=meta.impactPhase;
  const [first,second]=spec.contacts;
  if(name==='power1'){
    return piecewise(t,[[0,0],[first/spec.dur,strike],[second/spec.dur,16/26],[1,1]]);
  }
  if(name==='power2'){
    // Get the tail past the target and face forward before a queued dash.
    return piecewise(t,[[0,0],[first/spec.dur,strike],[spec.cancelAt,18/25],[1,1]]);
  }
  return piecewise(t,[[0,0],[quickStart/spec.dur,strike],[1,dashLanding]]);
}

// Finish the wind-up before the short extension. Hold contact across the
// first render after a hit, even when the game clock steps over the marker.
function straight(clip,u,at,hit){
  const jab=clip==='boxing_jab';
  return piecewise(u,[[0,0],[at*.46,jab?6/17:1.5/11],
    [at*.66,jab?9/17:3/11],[at*.84,jab?10.55/17:4.55/11],
    [at,hit],[at+.055,hit],[at+.16,jab?14/17:8/11],[at+.36,1],[1,1]]);
}

export function bossStraight(time,boxing,clips){
  const {strikes,split}=boxing;
  const [first,second,third]=strikes.map(s=>s.at);
  if(time<split){
    const hit=clips.boxing_jab.impactPhase;
    const attack=at=>[[at-.155,9/17],[at-.088,10/17],[at,hit],[at+.036,hit],
      [at+.105,14/17],[at+.18,1]];
    // Last frame and F6 are the same high guard. The second jab travels
    // forward through the attack again, never backwards through its recoil.
    const u=time<first+.2?piecewise(time,[[0,0],[first-.39,6/17],...attack(first)])
      :piecewise(time,[[second-.24,6/17],...attack(second)]);
    return {clip:'boxing_jab',u,blend:.06};
  }
  const hit=clips.boxing_cross.impactPhase;
  const u=piecewise(time,[[split,0],[third-.32,1/11],[third-.19,3/11],
    [third-.09,4.35/11],[third,hit],[third+.04,hit],[third+.18,1]]);
  return {clip:'boxing_cross',u,blend:.06};
}

export function heroPhase(pose,meta){
  const {u,impact,entry,contacts}=pose;
  if(pose.clip==='boxing_low_tail')return heroLowPhase(u);
  if(impact&&(pose.clip==='boxing_jab'||pose.clip==='boxing_cross'))
    return straight(pose.clip,u,impact,meta.impactPhase);
  if(impact)return warpImpact(u,impact,meta.impactPhase,entry);
  if(!contacts)return u;
  const keys={
    boxing_spin_combo:[meta.shoulder,meta.hook,meta.tail],
    iron_bash_slap:[meta.bash,meta.slap],
    surf_slam_burst:[meta.slam,meta.gather,meta.burst],
    hydro_pump:[meta.roar,meta.blast,meta.blast+.02,meta.blast+.04],
  }[pose.clip];
  return keys?piecewise(u,[[0,0],...keys.map((phase,i)=>[contacts[i].at,phase]),[1,1]]):u;
}

export function shellRetraction({clip,u}){
  if(clip==='shell_01_sweep_retract')return MathUtils.smoothstep(u,.71,.98);
  if(clip==='shell_02_belly_spin')return 1;
  if(clip==='shell_03_inverted_ascent')return 1-MathUtils.smoothstep(u,0,.34);
  if(clip==='boxing_roll')return MathUtils.smoothstep(u,.18,.36)*(1-MathUtils.smoothstep(u,.66,.9));
  return 0;
}
