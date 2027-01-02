// Shared by the raised floor, movement, boss lanes and both kinds of rounds.
// A band is playable only once its last slab has reached the level of the court.
export const baseRadius=9.5,outerRadius=2*baseRadius,bossLimit=outerRadius-1.95;
export const normalBossLimit=8.4;
export const course=[10,12.45,14.9,17.25,19.95];
export const riseDelay=.18,rowDelay=.57,stagger=.29,liftTime=.82;
export const landed=riseDelay+stagger+liftTime;
export const expanded=landed+4*rowDelay;
export const age=w=>!w?.giant?0:w.growing?w.clock.time:expanded+1;
export function arenaRadius(w){
  const u=Math.min(1,Math.max(0,(age(w)-landed)/(expanded-landed)));
  return baseRadius+(outerRadius-baseRadius)*u;
}

// Tangential walls in the first course leave wide running lanes between
// them. The taller, offset pillars cover the gaps further out.
export const coverStones=Array.from({length:12},(_,i)=>{
  const pillar=i>=8;
  const a=(pillar?(i-8)*2+.5:i)*Math.PI/4,s=Math.sin(a),c=Math.cos(a);
  const r=pillar?16.22:11.35;
  return {x:r*s,z:r*c,s,c,a,half:pillar?.84:1.55,depth:pillar?.84:.55,
    height:pillar?3.65:2.43,pillar,ready:landed+(pillar?2*rowDelay:0)};
});

// Clip a swept segment in each block's local plane. Return the entry face
// as well as its time, so even a rapid dash can glide along a wall.
export function blockRay(x,z,dx,dz,pad=0){
  let best=null;
  for(const wall of coverStones){
    const {s,c}=wall,rx=x-wall.x,rz=z-wall.z;
    const u=rx*c-rz*s,v=rx*s+rz*c,du=dx*c-dz*s,dv=dx*s+dz*c;
    const a=wall.half+pad,b=wall.depth+pad;
    if(Math.abs(u)>=a&&u*du>=0||Math.abs(v)>=b&&v*dv>=0)continue;
    const nearU=du?(-Math.sign(du)*a-u)/du:-Infinity;
    const nearV=dv?(-Math.sign(dv)*b-v)/dv:-Infinity;
    const t=Math.max(nearU,nearV);
    if(t>1||best&&t>=best.t)continue;
    if(t<0){
      // A tracer can start inside a parapet when a muzzle overhangs it.
      if(pad===0)best={wall,t:0,nx:0,nz:0};
      continue;
    }
    if(Math.abs(u+du*t)>a+1e-7||Math.abs(v+dv*t)>b+1e-7)continue;
    const side=nearU>nearV,sign=-Math.sign(side?du:dv);
    best={wall,t,nx:sign*(side?c:s),nz:sign*(side?-s:c)};
  }
  return best;
}
export function between(a,b){
  return blockRay(a.x,a.z,b.x-a.x,b.z-a.z);
}
export function slide(p,dx,dz,pad=.38){
  for(let i=0;i<3;i++){
    const hit=blockRay(p.x,p.z,dx,dz,pad);
    if(!hit){p.x+=dx;p.z+=dz;return i>0;}
    const {t,nx,nz}=hit;
    p.x+=t*dx+nx*1e-5;p.z+=t*dz+nz*1e-5;
    const into=dx*nx+dz*nz;
    dx=(dx-into*nx)*(1-t);dz=(dz-into*nz)*(1-t);
  }
  return true;
}
export const shellPadding=1.77;
export function runway(p,n){
  const d=p.x*n.x+p.z*n.z;
  const length=Math.max(0,-d+Math.sqrt(Math.max(0,d*d+bossLimit**2-p.x*p.x-p.z*p.z)));
  const hit=blockRay(p.x,p.z,n.x*length,n.z*length,shellPadding);
  return hit?Math.max(0,hit.t*length-.0001):length;
}
export function bossTravel(w,d){
  if(!w.giant||!d)return d;
  const yaw=w.boss.yaw,sign=Math.sign(d);
  return sign*Math.min(Math.abs(d),runway(w.origin,{x:sign*Math.sin(yaw),z:sign*Math.cos(yaw)}));
}
