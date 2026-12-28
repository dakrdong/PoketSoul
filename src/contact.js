import {Vector3,MathUtils} from 'three';
import {pilot,electric} from './attacks.js';

// Local +Z is always the combatant's forward axis, regardless of the camera.
export function localOffset(actor,target){
  const dx=target.x-actor.position.x,dz=target.z-actor.position.z;
  const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw);
  return {x:dx*c-dz*s,z:dx*s+dz*c};
}
export function worldPoint(actor,x,y,z){
  const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw);
  return new Vector3(actor.position.x+x*c+z*s,y,actor.position.z+z*c-x*s);
}
export function surfacePoint(origin,target,y){
  const p=origin.clone().sub(target.position).setY(0);
  const gap=p.length();
  return p.setLength(Math.min(gap,target.isBoss?.96*(target.water?.scale??1):.24)).add(target.position).setY(y);
}

// The slash is an active extension of the paw/tail. Its leading edge and
// the combat clock traverse the same path. Contact at u=.5 is straight ahead.
export const sweepAngle={atk1:-1.36,atk2:1.31,atk3:Math.PI};
export const landingRadius=1.82;
export function strokePoint(action,u,out){
  const a=(2*u-1)*sweepAngle[action];
  switch(action){
    case 'atk1':return out.set(1.22*Math.sin(a),.49+.11*Math.cos(a),1.22*Math.cos(a));
    case 'atk2':return out.set(1.28*Math.sin(a),1.23-1.10*u,1.28*Math.cos(a));
    case 'atk3':return out.set(1.56*Math.sin(a),.46+.15*Math.sin(a+.3),1.56*Math.cos(a));
    case 'atk4':{
      const pitch=(u-.5)*Math.PI*1.15;
      return out.set(.18*Math.sin(pitch),.4+1.05*Math.sin(pitch),1.09*Math.cos(pitch));
    }
    default:return out.set(.12*(1-u),.11+1.42*(1-u*u),.28-1.26*(1-u));
  }
}
export function strokePhase(track,progress){
  const [first,last]=track.stroke,ms=progress*track.duration;
  const start=track.ends[first-1],mid=track.impact*track.duration,end=track.ends[last-1];
  return MathUtils.clamp(.5+.5*(ms-mid)/(ms<mid?mid-start:end-mid),0,1);
}

export function sweepTime(p,target){
  const {x,z}=localOffset(p,target.position),track=pilot[p.atk];
  const a=Math.atan2(x,z),half=sweepAngle[p.atk];
  const side=MathUtils.clamp(a/half,-1,1);
  const [first,last]=track.stroke;
  const end=track.ends[(side<0?first:last)-1]/track.duration;
  return MathUtils.lerp(track.impact,end,Math.abs(side));
}

export function clawTime(player,target,pass){
  const {x,z}=localOffset(player,target.position);
  const side=MathUtils.clamp(Math.atan2(x,z)/1.30,-1,1);
  return pass===0?.8+.1*side:1-.1*side;
}

export function pikachuContact(p,target){
  const {x,z}=localOffset(p,target.position),gap=Math.hypot(x,z);
  if(target.water?.growing)return null;
  const base=target.water?.height??0;
  const boss=target.isBoss;
  const action=p.atk,angle=Math.abs(Math.atan2(x,z));
  const reach=boss?.96*(target.water?.scale??1):.24;
  const h=p.height||0;
  let y,ok=false;
  if(action==='atk_heavy'){
    const level=p._atkChainFrom||1,s=electric[level];
    if(!s)return null;
    y=level===1?.65:.28;
    const edge=boss?reach:0;
    if(s.halfWidth){
      const dx=Math.max(0,Math.abs(x)-s.halfWidth);
      ok=z>=0&&Math.hypot(dx,Math.max(0,z-s.reach))<=edge+1e-8;
    }else ok=inSector(angle,gap,s.halfAngle,s.reach,edge);
  }else if(action==='power1'||action==='power2'){
    const swipe=action==='power1';
    ok=inSector(angle,gap,swipe?1.3:75*Math.PI/360,swipe?1.42:2.65,boss?reach:swipe?.23:0);
    y=swipe?.61:.43;
  }else if(action==='atk5'){
    ok=gap<=landingRadius+(boss?reach:0);y=.18;
  }else if(action==='atk4'){
    ok=z>=0&&Math.hypot(x,Math.max(0,z-1.09))<=reach+.14;y=.4+h;
  }else if(sweepAngle[action]){
    const u=MathUtils.clamp(.5+.5*Math.atan2(x,z)/sweepAngle[action],0,1);
    const tip=strokePoint(action,u,new Vector3());
    ok=inSector(angle,gap,Math.abs(sweepAngle[action]),Math.hypot(tip.x,tip.z),reach+.105);
    y=h+tip.y;
  }
  if(!ok||base>y+.18||y>base+(boss?3.95:1.72))return null;
  return surfacePoint(p.position,target,y);
}

export function inSector(angle,gap,half,reach,radius){
  if(gap>reach+radius+1e-8)return false;
  if(angle<=half+1e-9)return true;
  if(!radius||angle-half>=Math.PI*.5)return false;
  const d=angle-half;
  return Math.hypot(gap*Math.sin(d),Math.max(0,gap*Math.cos(d)-reach))<=radius+1e-8;
}
