import {Vector3} from 'three';
import {pikachuContact,surfacePoint} from './contact.js';
import {catchesIron} from './iron.js';

const EPS=1e-9;
const damage={atk1:10,atk2:12,atk3:16,atk4:18,atk5:26,atk_heavy:30};
export function connects(player,target){
  return !!pikachuContact(player,target);
}

// One independent status clock per opponent. Physical hits do not refresh decay.
export class Opponent{
  constructor(x,z,yaw){
    this.position=new Vector3(x,0,z);
    this.yaw=yaw;
    this.hp=this.maxHp=2000;
    this.shock=this.stun=this.quiet=this.clock=0;
    this.hitAge=Infinity;
    this.lastDamage=this.totalDamage=this.hits=0;
    this.kick=0;
  }
  advance(dt){
    const free=Math.max(0,dt-this.stun);
    this.stun=Math.max(0,this.stun-dt);
    if(this.stun<EPS)this.stun=0;
    this.clock+=free;
    this.hitAge+=dt;
    if(this.shock>0){
      this.quiet+=dt;
      const steps=Math.floor((this.quiet+EPS)/5);
      this.shock=Math.max(0,this.shock-5*steps);
      this.quiet-=5*steps;
    }
  }
  receive(amount,volts,angle,point=null){
    if(this.water?.growing)return;
    this.hitPoint=point;
    this.lastDamage=amount;
    this.totalDamage=Math.round((this.totalDamage+amount)*10)/10;
    this.hp=Math.max(0,Math.round((this.hp-amount)*10)/10);
    this.hits++;
    this.kick=angle;
    this.hitAge=0;
    if(!volts||this.water?.rushing&&this.water.clock.phase!=='kneel'||this.water?.flood&&this.water.clock.time<this.water.flood.stop)return;
    this.quiet=0;
    this.shock+=volts;
    if(this.shock>=100){
      this.shock=0;
      this.stun=5;
    }
  }
}

export class Combat{
  constructor(){
    this.targets=[];
    this.energy=this.fraction=this.remaining=this.chargeTime=this.release=0;
    this.charging=this.locked=false;
    this.strike=null;
    this.time=0;
  }
  get powered(){return this.remaining>0;}
  rewardParry(){
    // A barrier can spend stored energy during the timed boost.
    // Refill that reserve without restarting the boost timer.
    if(this.powered)this.energy=Math.min(100,this.energy+10);
    else this.gain(10);
  }
  gain(n){
    if(this.powered)return;
    this.energy=Math.min(100,this.energy+n);
    if(this.energy===100){
      this.remaining=10;
      this.fraction=0;
      this.locked=true;
      this.endCharge();
    }
  }
  endCharge(){
    if(this.charging)this.release=.18;
    this.charging=false;
    this.chargeTime=0;
  }
  advance(dt,held,allowed,channel=false){
    this.time+=dt;
    for(const target of this.targets)target.advance(dt);
    if(!held)this.locked=false;
    if(held && allowed && !this.powered && !this.locked){
      this.charging=true;
      this.release=0;
      const spent=Math.min(dt,(100-this.energy)*.1-this.fraction);
      this.chargeTime+=spent;
      this.fraction+=spent;
      // Barrier drain can leave less than one whole charge unit to fill.
      const room=100-this.energy;
      const points=this.fraction*10+EPS>=room?room:Math.floor((this.fraction+EPS)*10);
      this.fraction=Math.max(0,this.fraction-points*.1);
      this.gain(points);
      dt-=spent;
    }else if(held&&allowed&&channel){
      // A full personal meter must not prevent channeling a floor seal.
      this.charging=true;
      this.release=0;
      this.chargeTime+=dt;
    }else this.endCharge();
    this.release=allowed?Math.max(0,this.release-dt):0;
    if(this.powered){
      this.remaining-=dt;
      if(this.remaining<EPS)this.energy=this.remaining=0;
    }
  }
  // Called only when the simulation crosses the contact frame, before hitstop.
  powerImpact(player,spec,from,step=0,targets=this.targets){
    const boost=this.powered,amount=spec.damage*(boost?1.5:1);
    const hits=targets.filter(target=>{
      if(target.hp<=0||target.water?.growing||target.water?.height>1.2)return false;
      if(!from)return connects(player,target);
      if(player.crossed.has(target))return false;
      // Swept capsule, including the end caps on a short frame.
      const path=player.position.clone().sub(from);
      const delta=target.position.clone().sub(from);
      const u=Math.max(0,Math.min(1,delta.dot(path)/(path.lengthSq()||1)));
      if(delta.addScaledVector(path,-u).lengthSq()>(target.isBoss?1.37+.96*((target.water?.scale??1)-1):.65)**2)return false;
      player.crossed.add(target);
      return true;
    }).filter(target=>!catchesIron(target.water,step,from??player.position));
    if(!hits.length)return;
    const volts=boost?15:10;
    for(const target of hits)target.receive(amount,volts,player.yaw,from?surfacePoint(player.position,target,.46):pikachuContact(player,target));
    const point=from?surfacePoint(player.position,hits[0],.46):pikachuContact(player,hits[0]);
    this.strike={time:this.time,action:player.atk,boost,volts,hits,amount,point};
    player.impactAge=0;
    if(player.awarded)return;
    player.awarded=true;
    if(boost){
      this.energy=Math.min(100,this.energy+spec.points);
      this.remaining+=spec.points/10;
    }else this.gain(spec.points);
  }
  impact(player,step=0,targets=this.targets){
    const heavy=player.atk==='atk_heavy',boost=this.powered;
    const amount=Math.round(damage[player.atk]*(boost?13:10))/10;
    const volts=heavy?(boost?15:10):(boost?5:0);
    // The redirected volley owns the one counter hit, even at point blank.
    const hits=targets.filter(target=>target.hp>0&&
      !(player.parrying&&target.water)&&
      connects(player,target)&&!catchesIron(target.water,step,player.position));
    for(const target of hits)target.receive(amount,volts,player.yaw,pikachuContact(player,target));
    if(hits.length||!player.sweepConnected){
      const point=hits.length?pikachuContact(player,hits[0]):null;
      this.strike={time:this.time,action:player.atk,boost,volts,hits,amount,point};
    }
    if(hits.length&&!player.parrying)this.gain(heavy?10:5);
  }
  // Keep lunges from carrying the attacker past a target before contact.
  travel(player,distance,clearance=1.07){
    const s=Math.sin(player.yaw),c=Math.cos(player.yaw);
    for(const target of this.targets){
      if(target.hp<=0)continue;
      const x=target.position.x-player.position.x,z=target.position.z-player.position.z;
      const lateral=x*c-z*s,forward=x*s+z*c;
      const radius=target.clearance??clearance;
      if(forward>0 && Math.abs(lateral)<radius){
        distance=Math.min(distance,Math.max(0,forward-Math.sqrt(radius**2-lateral**2)));
      }
    }
    return distance;
  }
}
