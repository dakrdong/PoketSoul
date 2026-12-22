import {Vector3} from 'three';

export const parryWindow=.22;
const period=5, speed=2.45, radius=.42;
const offset=new Vector3();
function contactTime(position,velocity,center){
  offset.subVectors(center,position);
  const v=velocity.length();
  if(offset.lengthSq()<=radius*radius)return 0;
  if(!v)return Infinity;
  const along=offset.dot(velocity)/v;
  const d=radius*radius-offset.lengthSq()+along*along;
  return along<0||d<0?Infinity:(along-Math.sqrt(d))/v;
}

export class PracticeOrbs{
  constructor(){
    this.shots=[];
    this.flash=new Vector3();
    this.burst=0;
  }
  sync(target){
    if(this.target===target)return;
    this.target=target;
    this.shots.length=0;
    this.next=period;
    this.burst=0;
  }
  incoming(player){
    return this.shots.find(s=>!s.returning&&contactTime(s.position,s.velocity,player.position)<=parryWindow);
  }
  frontal(player,s){
    return -(s.velocity.x*Math.sin(player.yaw)+s.velocity.z*Math.cos(player.yaw))>=speed*.5;
  }
  reflect(player){
    const shot=this.shots.find(s=>!s.returning&&this.frontal(player,s)&&
      contactTime(s.position,s.velocity,player.position)<=parryWindow);
    if(!shot)return;
    this.flash.copy(player.position);
    this.burst=.34;
    shot.returning=true;
    shot.velocity.subVectors(this.target.position,shot.position).setLength(6);
    player.atkEvent='패링';
  }
  deflect(player){
    const shot=this.incoming(player);
    if(!shot)return false;
    this.flash.copy(player.position);
    this.burst=.34;
    if(player.position.distanceTo(this.target.position)<=1.9){
      this.shots.splice(this.shots.indexOf(shot),1);
    }else{
      shot.returning=true;
      shot.velocity.subVectors(this.target.position,shot.position).setLength(6);
    }
    return true;
  }
  advance(player,dt,start){
    this.sync(player.combat.targets.find(t=>t.hp>0&&!t.isBoss));
    const target=this.target;
    if(!target)return;
    this.burst=Math.max(0,this.burst-dt);
    this.next-=dt;
    while(this.next<=1e-9){
      if(!target.stun){
        const velocity=new Vector3().subVectors(player.position,target.position);
        if(!velocity.lengthSq())velocity.set(0,0,1);
        this.shots.push({position:target.position.clone(),velocity:velocity.setLength(speed),age:0,delay:Math.max(0,dt+this.next)});
      }
      this.next+=period;
    }
    for(let i=this.shots.length-1;i>=0;i--){
      const s=this.shots[i],time=Math.max(0,dt-s.delay);
      const center=s.returning?target.position:start.clone();
      const relative=s.velocity.clone();
      if(!s.returning&&dt>0){
        relative.sub(offset.subVectors(player.position,start).divideScalar(dt));
        if(s.delay)center.lerp(player.position,s.delay/dt);
      }
      s.delay=0;
      s.age+=time;
      if(contactTime(s.position,relative,center)<=time+1e-9){
        if(s.returning)target.receive(16,0,Math.atan2(s.velocity.x,s.velocity.z));
        else if(this.frontal(player,s)&&player.blockImpact()){
          this.flash.copy(s.position);
          this.burst=.12;
        }else if(!(player.roll&&player.roll<.8))player.startHit(false,8);
        this.shots.splice(i,1);
      }else if(s.age>9)this.shots.splice(i,1);
      else s.position.addScaledVector(s.velocity,time);
    }
  }
}
