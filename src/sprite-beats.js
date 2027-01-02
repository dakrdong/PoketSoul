import {rallyBlast} from './fortress.js';

// All amounts are sampled from the combat clock. Skipping a draw or pausing
// never accumulates an offset. Positive drive is the outgoing blow.
function ease(x){
  x=Math.min(1,Math.max(0,x));
  return x*x*(3-2*x);
}
function pulse(dt,rise,hold,fall){
  return ease(1+dt/rise)*(1-ease((dt-hold)/fall));
}
// The shield sheet already looks backward. Feed only the intermediate
// eighth turns to the upright art, including the return from a missed trap.
export function ironStep(m,t){
  const {open,settle,unwind,slap}=m.iron;
  const start=m.counter?settle:m.impact+.08;
  const end=m.counter?settle+unwind:slap-.16;
  return Math.round(4*ease(t/open)*(1-ease((t-start)/(end-start))));
}
export function shellSteps(m,t){
  if(m.id!=='radial'){
    const back=m.stop==null?m.recover-.88:m.stop+(m.id==='salvo'?.25:.18);
    const turn=1-ease(t/(m.id==='echo'?.40:.65))+ease((t-back)/.65);
    return Math.round(turn*4);
  }
  // Three full turns, with the same ramp in the body and the gun mounts.
  const u=Math.max(0,Math.min(1,(t-.45)/(m.recover-.7)));
  const v=u<.2?u*u/.4:u>.8?.8-(1-u)*(1-u)/.4:u-.1;
  return Math.round(v*30);
}
// The seated sheet is indexed by the dorsal normal. Column 0 presents
// the shell, whereas column 0 of the walking sheet presents the face.
export function batteryPose(w,dir,yaw){
  const {move:m,time:t}=w.clock;
  const barrage=m?.id==='echo'||m?.id==='rally';
  if(!(barrage?w.fort:w.artillery&&(m?.id==='salvo'||m?.id==='laser')))return;
  if(t<=0)return {pose:'idle',dir,steel:-1};
  const step=shellSteps(m,t);
  if(w.fort?.down){
    const pose=t<m.recover-.45?(m.id==='echo'?'stun':'fell'):'idle';
    const unwind=Math.round(4*ease((t-w.fort.down)/.45));
    return {pose,dir:(dir+4+unwind)%8,steel:-1};
  }
  // Salvo's own footwork owns its traverse. Echo and rally lock a fresh
  // heading per shot without rotating the combatant or changing the hit.
  const n=barrage?w.fort.n:null;
  const arc=n?Math.atan2(n.x,n.z)-yaw:0;
  const offset=Math.round(Math.atan2(Math.sin(arc),Math.cos(arc))*4/Math.PI);
  const bearing=(dir+Math.round(offset*(4-step)/4)+8)%8;
  if(step>0)return {pose:step===4?'idle':step===2?'walk_m':'walk',
    dir:(bearing+step+4)%8,steel:-1};
  return {pose:'salvo_seat',dir:bearing,steel:-1};
}

// Cull at the same octant boundary as the painted carapace. Keep the
// hidden world sockets alive for projectile trails and contact marks.
export function dorsalMount(layout,column,x){
  if(layout==='radial')return true;
  const face=(column+(layout==='salvo'?4:0))%8;
  return face===2?x<=0:face===6?x>=0:face>=3&&face<=5;
}

export function armBeat(w){
  const {move:m,time:t}=w.clock;
  if(t<0||!m?.fortress||!w.fort)return;
  const march=m.id==='march',fault=m.id==='fault';
  if(!march&&!fault&&m.id!=='gauntlet')return;
  let i;
  if(march)i=4;
  else if(fault)i=t<m.beats[3].at-.84?0:3;
  else i=t<m.beats[0].at+.22?0:t<m.beats[1].at+.28?1:2;
  const dt=t-m.beats[i].at;
  const side=march?1:fault||i===2?0:i===0?1:-1;
  const prep=side?i===1?.29:.54:.84;
  if(dt < -prep||dt>(side?.28:.72))return;
  const drive=pulse(dt,side?.155:.215,side?.065:.24,side?.21:.48);
  const lift=ease((dt+prep)/(prep-.15))*(1-ease((dt+.155)/.14));
  return {i,dt,side,drive,lift};
}
export function armCel({side,dt}){
  if(!side)return dt<-.145?'gauntlet_raise':'gauntlet_slam';
  if(dt<-.12)return side===1?'gauntlet_r':'gauntlet_l';
  return dt<-.055||dt>.16?side===1?'gauntlet_l':'gauntlet_r':'gauntlet_slam';
}
export function launchAt(m,i){
  if(m.id==='echo')return m.beats[i].at-.32;
  if(m.id==='rally')return rallyBlast(m.beats[i].at);
  return m.release;
}

// Vector components: upper-body shear, vertical compression, signed shoulder
// roll and punch. All are zero at the ground in the shared panel/depth shader.
export function bodyBeat(out,w,dir){
  out.set(0,0,0,0);
  const {move:m,time:t}=w.clock;
  if(!m||t<0)return;
  const a=dir*Math.PI/4,forward=Math.sin(a),across=Math.cos(a);
  const arm=armBeat(w);
  if(arm){
    const {lift,drive,side}=arm;
    out.set(forward*(.135*drive-.044*lift)+across*side*(.058*drive-.072*lift),
      .046*lift-.115*drive,side*across*(.14*drive-.074*lift),0);
  }else if(w.boxing){
    for(const s of w.boxing.strikes){
      const jab=s.event==='jab',right=s.event==='cross'||s.event==='shoulder';
      if(!jab&&!right&&s.event!=='hook')continue;
      const dt=t-s.at;
      const hit=pulse(dt,jab?.123:.19,.034,jab?.132:.218);
      const load=pulse(dt+.17,jab?.15:.29,0,.15);
      const side=right?-1:1;
      out.x+=forward*(.154*hit-.043*load)+across*side*(.058*load-.041*hit);
      out.y-=hit*(jab?.113:.142)+.034*load;
      out.z+=across*side*(hit*.094-load*.043);
      out.w+=side*hit;
    }
  }else if(m.id==='march'){
    for(let i=0;i<4;i++){
      const dt=t-m.beats[i].at;
      const step=pulse(dt,.139,.04,.228)-.34*pulse(dt+.19,.16,.04,.126);
      out.x+=(i%2?-1:1)*step*across*.077;
      out.y-=step*.083;
    }
    const thrust=pulse(t-m.beats[5].at,.21,.13,.332);
    out.x+=forward*thrust*.13;
    out.y-=thrust*.126;
  }else if(m.id==='rally'||m.id==='echo'||m.id==='laser'||m.id==='twin'||m.id==='drawback'){
    const count=m.id==='echo'||m.id==='rally'?m.beats.length:1;
    for(let i=0;i<count;i++){
      const at=launchAt(m,i);
      if(!Number.isFinite(at))continue;
      const kick=pulse(t-at-.04,.045,.01,.216);
      out.x-=forward*kick*.073;
      out.y+=kick*.037-.048*pulse(t-at+.1,.35,.02,.12);
      out.z+=kick*(i%2?-1:1)*.034*across;
    }
  }
}
