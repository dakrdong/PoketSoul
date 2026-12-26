import {MathUtils,Vector3} from 'three';

export const sealReach=1.42,wallHalf=1.38,wallDepth=.24,raiseTime=.38;
const {clamp,smoothstep}=MathUtils;

// Two choices, normally at either flank. Reserve the wall's entire width,
// a route around it and a full hiding place even at the edge of the court.
function sites(origin,player){
  const toward=player.clone().sub(origin);
  const yaw=Math.atan2(toward.x,toward.z),gap=toward.length();
  const radius=clamp(gap+.95,4,6.6);
  const list=[];
  for(const r of [radius,4.2,5.4,6.6]){
    for(let i=0;i<32;i++){
      const a=yaw+(i-16)*Math.PI/16;
      const normal=new Vector3(Math.sin(a),0,Math.cos(a)),right=new Vector3(normal.z,0,-normal.x);
      const position=origin.clone().addScaledVector(normal,r);
      if(position.length()<1.45||position.length()>7.8)continue;
      if([-1,1].some(s=>position.clone().addScaledVector(right,s*1.98).length()>9.06))continue;
      const hide=position.clone().addScaledVector(normal,1.7);
      if(hide.length()>8.95||hide.length()<1.05)continue;
      list.push({normal,right,position,hide,r,
        cost:Math.abs(Math.abs(a-yaw)-.5)*4+Math.abs(r-radius)+position.distanceTo(player)*.16});
    }
  }
  list.sort((a,b)=>a.cost-b.cost);
  const best=list[0];
  const other=list.find(site=>site.position.distanceTo(best.position)>3.36);
  return other?[best,other]:[best];
}

export class Deluge{
  constructor(origin,player,impact){
    this.origin=origin.clone();
    this.impact=impact;
    this.seals=sites(origin,player);
    this.wall=null;
    this.raisedAt=Infinity;
    this.time=0;
    this.covered=false;
    this.hitPoint=player.clone();
    this.prev=player.clone();
    this.temp=new Vector3();
  }
  get height(){
    return smoothstep(this.time-this.raisedAt,0,raiseTime)*
      (1-smoothstep(this.time-this.impact,1.06,1.68));
  }
  nearby(pos){
    return this.seals.find(s=>s.position.distanceToSquared(pos)<=sealReach**2);
  }
  ignite(pos,t){
    if(this.wall||t>=this.impact)return;
    const site=this.nearby(pos);
    if(!site)return;
    this.wall=site;
    this.raisedAt=t;
  }
  // Intersect the ray from the boss with the wall's own plane. Test the
  // entire hero footprint, not the camera projection or a distance buff.
  trace(pos,t){
    this.time=t;
    const wall=this.wall;
    if(wall&&this.height>.12){
      const {position,normal,right,r}=wall;
      const off=this.temp.subVectors(pos,position);
      let z=off.dot(normal);
      const x=off.dot(right),pad=wallDepth+.32;
      if(Math.abs(x)<wallHalf+.26&&Math.abs(z)<pad){
        const previous=this.temp.subVectors(this.prev,position).dot(normal);
        const side=Math.abs(previous)<.05?1:Math.sign(previous);
        pos.addScaledVector(normal,side*pad-z);
        z=side*pad;
      }
      if(t<=this.impact){
        const distance=r+z;
        const intercept=x*r/Math.max(.001,distance);
        this.covered=this.height>=.9&&z>=pad-1e-6&&Math.abs(intercept)<=wallHalf-.16;
        if(this.covered){
          this.hitPoint.copy(position).addScaledVector(right,intercept).addScaledVector(normal,-wallDepth);
          this.hitPoint.y=1.58;
        }
      }
    }
    if(t<=this.impact&&!this.covered)this.hitPoint.copy(pos).setY(.56);
    this.prev.copy(pos);
  }
}

export function delugeHit(w,player){
  const {flood,boss,clock}=w;
  flood.trace(player.position,clock.time);
  if(flood.covered){w.outcome='cover';return;}
  w.outcome='hit';
  player.yaw=boss.yaw+Math.PI;
  player.startHit(false,75,true);
}
