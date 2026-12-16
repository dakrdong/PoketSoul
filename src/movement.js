import { MathUtils, Vector3 } from 'three';

export const maxRadius=9.5;
const OCTANT=Math.PI/4;
export class Player {
  constructor(){
    this.position=new Vector3();
    this.velocity=new Vector3();
    this.reset();
  }
  reset(){
    this.position.set(0,0,0);
    this.velocity.set(0,0,0);
    this.yaw=0;
    this.step=this.roll=this.spark=this.lock=this.speed=this.stance=0;
  }
  dodge(){
    if(this.lock<=0 && !this.spark){
      this.roll=.001;
      this.lock=.63;
      this.stance=this.speed=0;
    }
  }
  zap(){
    if(!this.roll && !this.spark) this.spark=.001;
  }
  advance(dt,keys,azimuth){
    this.lock=Math.max(0,this.lock-dt);
    const horizontal=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const vertical=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    const input=!!(horizontal||vertical);
    // 카메라 기준 8방향으로 고정한다. 회전과 속도에는 보간을 적용하지 않는다.
    if(input && this.roll<=.001 && !this.spark) {
      const index=Math.round(Math.atan2(horizontal,vertical)/OCTANT);
      this.yaw=azimuth+index*OCTANT;
    }
    const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
    const speed=input&&!this.spark&&!this.roll?(sprint?4.75:2.55):0;
    this.velocity.set(Math.sin(this.yaw)*speed,0,Math.cos(this.yaw)*speed);
    if(this.roll){
      const start=this.roll;
      this.roll=Math.min(1,this.roll+dt/.465);
      const dist=1.3*(Math.cos(Math.PI*start)-Math.cos(Math.PI*this.roll));
      this.position.x+=dist*Math.sin(this.yaw);
      this.position.z+=dist*Math.cos(this.yaw);
      if(this.roll>=1) this.roll=0;
    } else if(speed>0){
      // 한계선에서 미끄러지며 중간 방향으로 진행하지 않도록 이동 거리를 자른다.
      const along=this.position.dot(this.velocity)/speed;
      const room=Math.sqrt(Math.max(0,along*along+maxRadius**2-this.position.lengthSq()))-along;
      const travel=Math.min(speed*dt,Math.max(0,room));
      this.position.addScaledVector(this.velocity,travel/speed);
      this.step=(this.step+travel*2*Math.PI/1.16)%(2*Math.PI);
      if(travel<1e-6)this.velocity.set(0,0,0);
    }
    if(this.spark) {
      this.spark+=dt/.78;
      if(this.spark>=1) this.spark=0;
    }
    const moving=this.velocity.lengthSq()>.0001;
    this.stance=MathUtils.clamp(this.stance+(moving?dt/.135:-dt/.185),0,1);
    this.speed=MathUtils.smoothstep(this.stance,0,1);
  }
}
