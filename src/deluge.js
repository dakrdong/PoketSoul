import {markStrike} from './boss-contact.js';
import {MathUtils,Vector3} from 'three';

export const sealReach=1.42,sealRadius=3.65,chargeSeconds=10,wallSeconds=7;
export const wallHalf=1.38,wallDepth=.24,raiseTime=.32;
const EPS=1e-9,pad=wallDepth+.32;

export function sealPosition(i){
  const a=-Math.PI/4+i*2*Math.PI/3;
  return new Vector3(Math.sin(a)*sealRadius,0,Math.cos(a)*sealRadius);
}

// The arena owns these charges. Changing attacks, running out of personal
// energy, being struck or stunning the boss must not reset a partial seal.
export class SealField{
  constructor(){
    this.time=0;
    this.raised=0;
    this.seals=[0,1,2].map(i=>({position:sealPosition(i),charge:0,wall:null}));
    this.charging=null;
    this.prev=new Vector3();
  }
  nearby(pos){
    return this.seals.find(s=>s.position.distanceToSquared(pos)<=sealReach**2);
  }
  advance(dt,player,boss,charging){
    this.time+=dt;
    this.charging=charging?this.nearby(player.position):null;
    for(const s of this.seals){
      if(s.wall){
        if(this.charging===s)this.charging=null;
        const w=s.wall;
        w.left=Math.max(0,w.left-dt);
        if(w.left<EPS){s.wall=null;continue;}
      }else if(s===this.charging){
        s.charge+=dt;
        if(s.charge+EPS<chargeSeconds)continue;
        // The wall rises at the forward lip. A player in the middle of
        // the seal is already on the sheltered side when the last pip lights.
        const n=s.position.clone().sub(boss.position);
        const dist=n.length();
        if(dist<.001)n.copy(s.position);
        n.normalize();
        const position=s.position.clone().addScaledVector(n,-Math.min(.9,dist*.45));
        s.wall={position,normal:n,right:new Vector3(n.z,0,-n.x),
          left:wallSeconds-Math.max(0,s.charge-chargeSeconds),hide:new Vector3()};
        this.raised++;
        s.charge=0;
        this.charging=null;
      }
      if(!s.wall)continue;
      const w=s.wall;
      w.height=MathUtils.smoothstep(wallSeconds-w.left,0,raiseTime);
      const x=player.position.x-w.position.x,z=player.position.z-w.position.z;
      const depth=x*w.normal.x+z*w.normal.z;
      if(Math.abs(depth)<pad&&Math.abs(x*w.right.x+z*w.right.z)<wallHalf+.26){
        const prior=(this.prev.x-w.position.x)*w.normal.x+(this.prev.z-w.position.z)*w.normal.z;
        const side=w.left>wallSeconds-raiseTime||prior>=0?1:-1;
        player.position.addScaledVector(w.normal,side*pad-depth);
      }
      // The stone stays put even when the boss changes sides.
      const bx=boss.position.x-w.position.x,bz=boss.position.z-w.position.z;
      const signed=-(bx*w.normal.x+bz*w.normal.z);
      w.side=signed<0?-1:1;
      w.r=Math.abs(signed);
      w.offset=bx*w.right.x+bz*w.right.z;
      w.hide.copy(w.position).addScaledVector(w.normal,1.37*w.side);
      w.covered=false;
    }
    this.prev.copy(player.position);
  }
}

export class Deluge{
  constructor(field,player,move){
    this.field=field;
    this.impact=move.impact;
    this.stop=move.deluge.stop;
    this.time=0;
    this.covered=false;
    this.hitPoint=player.clone();
    this.wall=null;
  }
  trace(pos,t){
    this.time=t;
    let first=Infinity;
    this.wall=null;
    for(const s of this.field.seals){
      const w=s.wall;
      if(!w||w.r<.001)continue;
      const x=pos.x-w.position.x,z=pos.z-w.position.z;
      const behind=(x*w.normal.x+z*w.normal.z)*w.side;
      if(behind<pad-1e-6)continue;
      const u=w.r/(w.r+behind);
      const cross=w.offset*(1-u)+(x*w.right.x+z*w.right.z)*u;
      if(Math.abs(cross)>wallHalf-.16||u>=first)continue;
      first=u;
      this.wall=w;
      this.hitPoint.copy(w.position).addScaledVector(w.right,cross).addScaledVector(w.normal,-w.side*wallDepth);
      this.hitPoint.y=1.58;
    }
    this.covered=!!this.wall;
    if(this.wall)this.wall.covered=true;
    else this.hitPoint.copy(pos).setY(.56);
  }
}

// Track continuously throughout the jet. Exposure is one heavy blow per cast,
// including when a wall crumbles or the player walks out midway through.
export function delugeHit(w,player){
  const f=w.flood;
  if(f.time<f.impact||f.time>=f.stop||w.outcome==='hit')return;
  if(f.covered){w.outcome='cover';return;}
  w.outcome='hit';
  markStrike(w,player,w.outcome);
  player.yaw=w.boss.yaw+Math.PI;
  player.startHit(false,75,true);
}
