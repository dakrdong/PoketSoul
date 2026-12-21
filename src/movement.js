import {GuardSteps} from './guard-steps.js';
import {PracticeOrbs} from './practice-orbs.js';
import { MathUtils, Vector3 } from 'three';
import {Combat} from './combat.js';
import {airWindows,fourthLanding} from './animation.js';
import {pilot,attackTravel,electric,inElectricRange} from './attacks.js';

export const maxRadius=9.5;
// World distance per complete cycle. The sprite sheets retain their own cadence.
export {strides as modelStrides} from './field-clips.js';
export const sheetStrides={walk:1.16,run:1.16};
export const sheetPace={walk:2.55,run:4.75};
// Accelerate off the planted paws and brake before the landing.
const retreat=u=>1-(1-u)**3*(1+3*u);
const sprintCost=15,dodgeCost=20;
const OCTANT=Math.PI/4;
function airArc(progress,[start,end],height){
  if(progress<=start || progress>=end)return 0;
  return Math.sin(Math.PI*(progress-start)/(end-start))*height;
}

export const rollHeight=progress=>airArc(progress,airWindows.roll,.28);
export const sheetRoll=player=>!!player.strides?.sheetRoll&&!player.rollSide&&!player.backstep;

export const ATK_SPEC={
  atk1:     {dur:pilot.atk1.duration/1000,cancelAt:.65,lunge:.62,step:1,frames:pilot.atk1.ms.length,label:'기본 1타 · 왼손 휘두름'},
  atk2:     {dur:pilot.atk2.duration/1000,cancelAt:.65,lunge:.72,step:2,frames:pilot.atk2.ms.length,label:'기본 2타 · 오른손 대각'},
  atk3:     {dur:pilot.atk3.duration/1000,cancelAt:.72,lunge:.82,step:3,frames:pilot.atk3.ms.length,label:'기본 3타 · 360° 꼬리 후리기'},
  atk4:     {dur:pilot.atk4.duration/1000,cancelAt:.80,lunge:.36,step:4,frames:pilot.atk4.ms.length,label:'기본 4타 · 백덤블링 공중'},
  atk5:     {dur:pilot.atk5.duration/1000,cancelAt:.70,lunge:2.10,step:5,frames:pilot.atk5.ms.length,label:'기본 5타 마무리 · 히어로 랜딩!'},
  atk_heavy:{dur:pilot.atk_heavy.duration/1000,cancelAt:1.0,lunge:.64,step:0,frames:pilot.atk_heavy.ms.length,label:'강공격 마무리타!'}
};

export class Player {
  constructor(strides=sheetStrides,{strafe=false,faceSprint=false}={}){
    this.faceSprint=faceSprint;
    this.strafe=strafe;
    this.strides=strides;
    this.position=new Vector3();
    this.velocity=new Vector3();
    this.reset();
  }
  reset(keepCombat=false){
    if(!keepCombat){
      this.combat=new Combat();
      this.stamina=100;
      this.exhausted=0;
    }
    this.guarding=false;
    this.guardAge=this.guardBlend=this.guardReach=0;
    this.guardSteps=null;
    if(!keepCombat&&this.strafe)this.orbs=new PracticeOrbs();
    this.parrying=this.backstep=false;
    this.rollSide=this.rollYaw=0;
    this.position.set(0,0,0);
    this.velocity.set(0,0,0);
    this.yaw=0;
    this.followCamera=false;
    this.gaitSide=this.gaitStride=0;
    this.gaitForward=1;
    this.step=this.roll=this.rollStartSpeed=this.spark=this.lock=this.speed=this.stance=0;
    this.runBlend=0;
    this.runningForward=false;
    this.jump=this.dashFwd=this.dashSide=this.hit=this.knockdown=this.height=0;
    this.sideDir=1;
    this.atk=null;
    this.atkT=0;
    this.atkStartHeight=0;
    this.afterFifth=null;
    this.comboStep=0;
    this.comboWindow=0;
    this.queuedAtk=null;
    this.atkEvent=null;
    this._atkChainFrom=0;
    this.hitStop=0;
    this.impactAge=Infinity;
  }
  startGuard(azimuth){
    if(!this.strafe||this.guarding||this.exhausted||this.busy()||this.jump||this.height||this.combat.energy<=0)return;
    this._clearCombat();
    this.combat.endCharge();
    this.guarding=this.followCamera=true;
    this.guardAge=0;
    // Keep the planted foot and the current blend when a release is reversed.
    if(!this.guardBlend){
      this.guardSteps=new GuardSteps();
      this.guardBlend=1-this.stance;
    }
    this.yaw=azimuth+Math.PI;
    this.orbs.reflect(this);
  }
  get guardWeight(){
    return MathUtils.smoothstep(this.guardBlend,0,1);
  }
  endGuard(){
    this.guarding=false;
  }
  spendStamina(amount){
    this.stamina=Math.max(0,this.stamina-amount);
    if(this.stamina<1e-8){
      this.stamina=this.runBlend=0;
      this.exhausted=3;
      this.endGuard();
    }
  }
  busy(){
    return !!(this.roll||this.spark||this.dashFwd||this.dashSide||this.hit||this.knockdown||this.atk);
  }
  _clampStep(dx,dz){
    const nx=this.position.x+dx, nz=this.position.z+dz;
    const r=Math.hypot(nx,nz);
    if(r>maxRadius){
      const s=maxRadius/r;
      this.position.x=nx*s;
      this.position.z=nz*s;
    } else {
      this.position.x=nx;
      this.position.z=nz;
    }
  }
  _snapInputDir(keys,azimuth){
    if(!keys) return;
    const h=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const v=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    if(h||v) this.yaw=azimuth+Math.round(Math.atan2(h,v)/OCTANT)*OCTANT;
  }
  _clearCombat(){
    this.parrying=this.backstep=false;
    this.rollSide=this.rollYaw=0;
    this.hitStop=0;
    this.impactAge=Infinity;
    this.atk=null;this.atkT=0;this.comboStep=0;this.comboWindow=0;this.queuedAtk=null;
  }
  _launchAtk(name,keys,azimuth,chainFrom=0){
    this._snapInputDir(keys,azimuth);
    this.jump=0;
    this.atk=name;
    this.afterFifth=null;
    this.hitStop=0;
    this.impactAge=Infinity;
    this.atkT=0;
    this.atkStartHeight=this.height;
    this.queuedAtk=null;
    this.comboWindow=0;
    this.stance=this.speed=0;
    this._atkChainFrom=chainFrom;
    const spec=ATK_SPEC[name];
    if(name==='atk_heavy' && electric[chainFrom]){
      this.atkEvent=`${chainFrom}타 → ${electric[chainFrom].name}`;
    } else {
      this.atkEvent=spec.label;
    }
    this.comboStep=spec.step;
  }
  lightAttack(keys,azimuth){
    if(this.guarding||this.exhausted)return;
    if(this.parrying||this.hit||this.knockdown||this.roll||this.dashFwd||this.dashSide||this.spark) return;
    if(this.atk){
      // 1~4타 진행 중 입력 시 다음 타 선입력 버퍼링 (5타 중엔 강공격만 예약 가능)
      if(this.comboStep>=1 && this.comboStep<=4 && this.atk!=='atk_heavy'){
        this.queuedAtk='light';
      }
      return;
    }
    const nextStep=(this.comboWindow>0 && this.comboStep>=1 && this.comboStep<=4)?this.comboStep+1:1;
    this._launchAtk('atk'+nextStep,keys,azimuth,nextStep-1);
  }
  electricHits(target){
    return this.atk==='atk_heavy' && this.impactAge<.10 &&
      inElectricRange(this._atkChainFrom||1,this.position,this.yaw,target);
  }
  heavyAttack(keys,azimuth){
    if(this.guarding||this.exhausted)return;
    if(this.parrying||this.hit||this.knockdown||this.roll||this.dashFwd||this.dashSide||this.spark) return;
    const from=this.comboStep;
    if(!electric[from])return;
    if(this.atk)this.queuedAtk='heavy';
    else if(this.comboWindow>0)this._launchAtk('atk_heavy',keys,azimuth,from);
  }
  dodge(keys,azimuth){
    if(this.parrying||this.guarding||this.exhausted)return;
    if(this.strafe&&!this.hit&&!this.knockdown&&!this.roll&&!this.jump&&!this.dashSide&&!this.dashFwd&&!this.spark&&this.orbs.deflect(this)){
      this._clearCombat();
      this.height=this.lock=0;
      this._launchAtk('atk3');
      this.combat.rewardParry();
      this.parrying=true;
      this.comboStep=0;
      this.atkEvent='패링';
      return;
    }
    if(this.hit||this.knockdown||this.spark||this.dashFwd||this.dashSide||this.roll||this.jump) return;
    if(this.atk && this.atkT<.55) return;
    if(this.lock<=0 || this.atk){
      this._clearCombat();
      this.height=0;
      this.rollStartSpeed=this.speed;
      if(this.strafe&&keys){
        const h=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
        const v=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
        this.followCamera=true;
        this.backstep=v>0&&!h;
        // Commit the dodge type on key-down. A later Shift release or
        // stamina cost must not turn a forward tumble into a side roll.
        const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
        this.rollSide=sprint?0:h;
        this.rollYaw=azimuth+(h?Math.atan2(h,v):Math.PI);
        this.yaw=sprint&&h?this.rollYaw:azimuth+Math.PI;
      }
      if(this.strafe)this.spendStamina(dodgeCost);
      this.roll=.001;
      this.lock=this.backstep?.38:.63;
      this.stance=this.speed=0;
    }
  }
  startJump(){
    if(this.guarding||this.exhausted)return;
    if(this.lock<=0 && !this.busy() && !this.jump){
      this._clearCombat();
      this.jump=.001;
    }
  }
  startDashFwd(keys,azimuth){
    if(this.guarding||this.exhausted)return;
    if(this.hit||this.knockdown||this.spark||this.dashFwd||this.dashSide||this.roll) return;
    if(this.atk && this.atkT<.50) return;
    if(this.lock<=0 || this.atk){
      this._clearCombat();
      this._snapInputDir(keys,azimuth);
      this.jump=0;
      this.dashFwd=.001;
      this.lock=.42;
      this.stance=this.speed=0;
    }
  }
  startDashSide(sign=1){
    if(this.guarding||this.exhausted)return;
    if(this.hit||this.knockdown||this.spark||this.dashFwd||this.dashSide||this.roll) return;
    if(this.atk && this.atkT<.50) return;
    if(this.lock<=0 || this.atk){
      this._clearCombat();
      this.jump=0;
      this.sideDir=sign>=0?1:-1;
      this.dashSide=.001;
      this.lock=.40;
      this.stance=this.speed=0;
    }
  }
  startHit(){
    if(this.knockdown) return;
    this._clearCombat();
    this.endGuard();
    this.roll=this.spark=this.jump=this.dashFwd=this.dashSide=0;
    this.hit=.001;
    this.lock=.40;
    this.stance=this.speed=0;
  }
  startKnockdown(){
    this._clearCombat();
    this.endGuard();
    this.roll=this.spark=this.jump=this.dashFwd=this.dashSide=this.hit=0;
    this.knockdown=.001;
    this.lock=1.0;
    this.stance=this.speed=0;
  }
  zap(){
    if(this.guarding||this.exhausted)return;
    if(!this.busy() && !this.jump){
      this._clearCombat();
      this.spark=.001;
    }
  }
  advance(dt,keys,azimuth){
    const origin=this.orbs&&this.position.clone();
    // Split at contact, even when a slow render frame crosses it at 2x.
    // Input is still accepted while the pose and combo timers are frozen.
    const held=keys.has('KeyY');
    const stationary=!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].some(k=>keys.has(k));
    let advanced=0;
    while(dt>1e-9){
      if(this.hitStop>0){
        const frozen=Math.min(dt,this.hitStop);
        this.hitStop-=frozen;
        this.impactAge+=frozen;
        this.combat.advance(frozen,held,false);
        dt-=frozen;
        continue;
      }
      const track=pilot[this.atk];
      const until=track && !Number.isFinite(this.impactAge)
        ? (track.impact-this.atkT)*track.duration/1000 : Infinity;
      // Pass any leftover time to the next swing instead of losing up to
      // one display frame at each buffered link. A late input chains now.
      const link=this.queuedAtk && track
        ? Math.max(0,ATK_SPEC[this.atk].cancelAt-this.atkT)*track.duration/1000
        : Infinity;
      const activeSprint=this.strafe&&!this.exhausted&&!this.guarding&&!this.busy()&&!stationary&&
        (keys.has('ShiftLeft')||keys.has('ShiftRight'));
      const step=Math.min(dt,until,link,this.exhausted||Infinity,
        activeSprint?this.stamina/sprintCost:Infinity,this.guarding?this.combat.energy/3:Infinity);
      this.combat.advance(step,held,stationary&&!this.busy()&&!this.jump&&!this.height&&!this.guarding&&!this.exhausted);
      const rolling=this.roll>0;
      this._advance(step,keys,azimuth);
      if(this.strafe){
        if(this.exhausted){
          this.stamina=Math.min(100,this.stamina+5*step);
          this.exhausted=Math.max(0,this.exhausted-step);
          if(this.exhausted<1e-8)this.exhausted=0;
        }else if(activeSprint&&this.velocity.lengthSq())this.spendStamina(sprintCost*step);
        else if(!rolling)this.stamina=Math.min(100,this.stamina+10*step);
        if(this.guarding){
          this.guardAge+=step;
          this.combat.energy=Math.max(0,this.combat.energy-3*step);
          if(this.combat.energy<1e-8){this.combat.energy=0;this.endGuard();}
        }
      }
      dt-=step;
      advanced+=step;
      this.impactAge+=step;
      if(step===until && track===pilot[this.atk]){
        this.atkT=track.impact;
        this.impactAge=0;
        this.combat.impact(this);
        const connected=this.combat.strike.hits.length>0;
        this.hitStop=(connected ? track.contactStop??track.stop : track.stop)/1000;
      }
    }
    this.orbs?.advance(this,advanced,origin);
    return advanced;
  }
  _advance(dt,keys,azimuth){
    this.lock=Math.max(0,this.lock-dt);
    if(this.comboWindow>0){
      this.comboWindow=Math.max(0,this.comboWindow-dt);
      if(this.comboWindow===0) this.comboStep=0;
    }
    const horizontal=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
    const vertical=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
    const input=!!(horizontal||vertical);
    if(this.afterFifth!=null){
      if(input||this.busy()||this.jump||this.combat.charging)this.afterFifth=null;
      else this.afterFifth+=dt;
    }
    const canSteer=!this.spark&&!this.dashFwd&&!this.dashSide&&!this.hit&&!this.knockdown&&!this.atk&&(!this.roll||(!this.strafe&&this.roll<=.001));
    const travelYaw=azimuth+Math.round(Math.atan2(horizontal,vertical)/OCTANT)*OCTANT;
    if(canSteer){
      // Keep the initial inspection angle until the first movement input.
      if(this.strafe&&!this.roll){
        if(input)this.followCamera=true;
        if(this.followCamera)this.yaw=azimuth+Math.PI;
      }else if(input)this.yaw=travelYaw;
    }
    // Guard timing remains immediate. Only the visual handoff is eased.
    if(this.guarding||this.guardBlend){
      if(this.busy()||this.jump||this.combat.charging){
        this.guardBlend=this.guardReach=0;
      }else{
        this.guardBlend=MathUtils.clamp(this.guardBlend+(this.guarding?dt:-dt)/.24,0,1);
        this.guardReach=MathUtils.clamp(this.guardReach+(this.guarding?dt:-dt)/.10,0,1);
        if(!this.guardBlend)this.guardReach=0;
      }
    }
    const sprint=!this.guarding&&!this.exhausted&&(keys.has('ShiftLeft')||keys.has('ShiftRight'));
    const nextBlend=this.stance===0?Number(sprint):
      MathUtils.clamp(this.runBlend+(sprint?dt:-dt)/.15,0,1);
    const pace=this.strides.pace;
    const baseSpeed=pace&&!this.strides.sheetClock?
      MathUtils.lerp(pace.walk,pace.run,MathUtils.smoothstep(nextBlend,0,1)):
      sprint?sheetPace.run:sheetPace.walk;
    const walkSpeed=pace&&!this.strides.sheetClock?pace.walk:sheetPace.walk;
    const allowedSpeed=this.guarding?walkSpeed*.5:this.exhausted?walkSpeed:baseSpeed;
    const sideWalk=this.faceSprint&&this.strafe&&horizontal&&!this.guarding&&!sprint&&!this.jump;
    const speed=input&&!this.busy()?allowedSpeed*(this.jump?.82:sideWalk?.70:1):0;
    this.runningForward=this.faceSprint&&sprint&&speed>0&&canSteer&&!this.roll;
    if(this.runningForward)this.yaw=travelYaw;
    this.velocity.set(Math.sin(travelYaw)*speed,0,Math.cos(travelYaw)*speed);

    if(this.knockdown){
      const start=this.knockdown;
      this.knockdown=Math.min(1,this.knockdown+dt/.95);
      // 0..0.72 구간에서 뒤로 날아가 착지 후 미끄러지고, 0.72..1.0에서 일어난다.
      const s0=Math.min(1,start/.72), s1=Math.min(1,this.knockdown/.72);
      const dist=2.5*((1-(1-s1)**2)-(1-(1-s0)**2));
      this._clampStep(-dist*Math.sin(this.yaw),-dist*Math.cos(this.yaw));
      const air=this.knockdown<.52?Math.sin(Math.PI*(this.knockdown/.52))*.85:0;
      this.height=air;
      if(this.knockdown>=1){this.knockdown=0;this.height=0;}
    } else if(this.hit){
      const start=this.hit;
      this.hit=Math.min(1,this.hit+dt/.38);
      const s0=Math.min(1,start/.55), s1=Math.min(1,this.hit/.55);
      const dist=.65*((1-(1-s1)**2)-(1-(1-s0)**2));
      this._clampStep(-dist*Math.sin(this.yaw),-dist*Math.cos(this.yaw));
      this.height=0;
      if(this.hit>=1) this.hit=0;
    } else if(this.dashFwd){
      const start=this.dashFwd;
      this.dashFwd=Math.min(1,this.dashFwd+dt/.34);
      const dist=1.55*(Math.cos(Math.PI*start)-Math.cos(Math.PI*this.dashFwd));
      this._clampStep(dist*Math.sin(this.yaw),dist*Math.cos(this.yaw));
      this.height=Math.sin(Math.PI*this.dashFwd)*.16;
      if(this.dashFwd>=1){this.dashFwd=0;this.height=0;}
    } else if(this.dashSide){
      const start=this.dashSide;
      this.dashSide=Math.min(1,this.dashSide+dt/.34);
      const dist=1.25*(Math.cos(Math.PI*start)-Math.cos(Math.PI*this.dashSide));
      const sideYaw=this.yaw+this.sideDir*(Math.PI/2);
      this._clampStep(dist*Math.sin(sideYaw),dist*Math.cos(sideYaw));
      this.height=Math.sin(Math.PI*this.dashSide)*.14;
      if(this.dashSide>=1){this.dashSide=0;this.height=0;}
    } else if(this.atk){
      const spec=ATK_SPEC[this.atk];
      const start=this.atkT;
      this.atkT=Math.min(1,this.atkT+dt/spec.dur);
      // 전진 이동 커브 (5타 급강하는 F0~F2 구간에 집중 돌진, 1~4타·강공격은 타격 구간 전진)
      const moveEnd=this.atk==='atk5'?.42:this.atk==='atk_heavy'?.55:.65;
      const s0=Math.min(1,start/moveEnd), s1=Math.min(1,this.atkT/moveEnd);
      const track=pilot[this.atk];
      const reach=this.atk==='atk_heavy'?electric[this._atkChainFrom||1].lunge:spec.lunge;
      const dist=reach*(track
        ? attackTravel(track,this.atkT)-attackTravel(track,start)
        : (1-s0)**2-(1-s1)**2);
      const travel=this.parrying?0:this.combat.travel(this,dist);
      this._clampStep(travel*Math.sin(this.yaw),travel*Math.cos(this.yaw));
      // 공중 높이 곡선
      if(this.atk==='atk4'){
        // Reach the apex at the queued handoff. Otherwise the body drops
        // just before the dive winds up and appears to bounce in midair.
        const u=MathUtils.clamp((this.atkT-.15)/(spec.cancelAt-.15),0,1);
        const settle=MathUtils.smoothstep(this.atkT,spec.cancelAt,1);
        this.height=1.22*u*(2-u)-.50*settle;
      } else if(this.atk==='atk5'){
        // Start from the current altitude, then accelerate into the impact cel.
        const startDive=track.push[0];
        const wind=MathUtils.smoothstep(this.atkT,0,startDive);
        const dive=MathUtils.clamp((this.atkT-startDive)/(track.impact-startDive),0,1);
        this.height=(this.atkStartHeight+.23*wind)*(1-dive*dive);
      } else if(this.atk==='atk_heavy'){
        // 3타는 회전하며 살짝 뜨고, 4타는 공중에서 충전한 뒤 낙뢰와 함께 착지한다.
        const u=this.atkT;
        const fall=MathUtils.clamp((u-.30)/(track.impact-.30),0,1);
        this.height=this._atkChainFrom===4
          ? (this.atkStartHeight+.48*MathUtils.smoothstep(u,0,.3))*(1-fall*fall)
          : this._atkChainFrom===3 ? .16*Math.sin(Math.PI*MathUtils.smoothstep(u,.21,.72)) : 0;
      } else if(this.atk==='atk3'){
        const turn=MathUtils.clamp((this.atkT-.18)/.52,0,1);
        this.height=Math.sin(Math.PI*turn)*.16;
      } else {
        this.height=0;
      }
      // 선입력 콤보 캔슬 발동
      if(this.queuedAtk && this.atkT+1e-9>=spec.cancelAt){
        const q=this.queuedAtk;
        const from=this.comboStep;
        if(q==='heavy') this._launchAtk('atk_heavy',keys,azimuth,from);
        else this._launchAtk('atk'+(from+1),keys,azimuth,from);
      } else if(this.atkT>=1){
        const finished=this.atk;
        this.atk=null;
        this.atkT=0;
        if(this.parrying){this.parrying=false;this.comboStep=this.comboWindow=0;}
        else if(finished==='atk1'||finished==='atk2'||finished==='atk3'||finished==='atk4'){
          this.comboWindow=finished==='atk4'?.38:.42;
        } else if(finished==='atk5'){
          // 5타 착지 후에도 짧은 시간 동안 마지막 강공격을 받는다.
          this.comboStep=5;
          this.comboWindow=.22;
          // Retain the sub-frame remainder for the visual transition only.
          this.afterFifth=Math.max(0,dt-(1-start)*spec.dur);
          this.height=0;
        } else {
          this.comboStep=0;
          this.comboWindow=0;
          this.height=0;
        }
      }
    } else if(this.roll){
      const start=this.roll;
      this.roll=Math.min(1,this.roll+dt/(this.backstep?.245:.465));
      const dist=this.backstep?1.6*(retreat(start)-retreat(this.roll)):
        1.3*(Math.cos(Math.PI*start)-Math.cos(Math.PI*this.roll));
      if(this.rollSide||this.backstep)this.yaw=azimuth+Math.PI;
      const travel=this.rollSide||this.backstep?this.rollYaw:this.yaw;
      this._clampStep(dist*Math.sin(travel),dist*Math.cos(travel));
      this.height=this.backstep?airArc(this.roll,[.09,.82],.135):
        this.strafe&&!sheetRoll(this)?0:rollHeight(this.roll);
      if(this.roll>=1){
        this.roll=this.height=this.rollSide=0;
        this.backstep=false;
        if(this.strafe&&this.followCamera)this.yaw=azimuth+Math.PI;
      }
    } else {
      if(speed>0){
        // 한계선에서 미끄러지며 중간 방향으로 진행하지 않도록 이동 거리를 자른다.
        const along=this.position.dot(this.velocity)/speed;
        const room=Math.sqrt(Math.max(0,along*along+maxRadius**2-this.position.lengthSq()))-along;
        const travel=Math.min(speed*dt,Math.max(0,room));
        this.position.addScaledVector(this.velocity,travel/speed);
        if(!this.jump && travel>=1e-6){
          // Advance once for both clips so a Shift change never resets the step.
          this.runBlend=nextBlend;
          const {walk,run}=this.strides;
          const stride=MathUtils.lerp(walk,run,MathUtils.smoothstep(this.runBlend,0,1));
          // A directional sprint always plays the forward stride, including S.
          const stridingSideways=this.strafe&&!this.runningForward;
          const direction=stridingSideways&&vertical>0?-1:1;
          const length=Math.hypot(horizontal,vertical);
          if(this.guardBlend)this.guardSteps.walk(travel,-horizontal/length,-vertical/length);
          this.gaitSide=stridingSideways?-horizontal*direction/length:0;
          this.gaitForward=stridingSideways?-vertical/length:1;
          // Short lateral steps leave room for the returning foot.
          const lateral=this.strides.sideWalk??.55;
          this.gaitStride=this.gaitSide?Math.min(stride,MathUtils.lerp(lateral,.82,this.runBlend)/Math.abs(this.gaitSide)):stride;
          this.step=(this.step+direction*travel*2*Math.PI/this.gaitStride)%(2*Math.PI);
          if(this.step<0)this.step+=2*Math.PI;
        }
        if(travel<1e-6)this.velocity.set(0,0,0);
      }
      if(this.jump){
        this.jump=Math.min(1,this.jump+dt/.58);
        // 웅크림 3칸, 공중 13칸, 착지 5칸.
        this.height=airArc(this.jump,airWindows.jump,1.12);
        if(this.jump>=1){this.jump=0;this.height=0;}
      } else if(this.height>0){
        // 4타 종료 후 추가 입력이 없으면 공중 체공 유예 후 부드럽게 착지
        if(this.comboStep===4){
          const {fallStart,contact}=fourthLanding;
          const fall=MathUtils.clamp((fallStart-this.comboWindow)/(fallStart-contact),0,1);
          this.height=.72*(1-fall*fall);
        } else {
          this.height=Math.max(0,this.height-dt*4.5);
        }
      } else {
        this.height=0;
      }
    }

    if(this.spark) {
      this.spark+=dt/.78;
      if(this.spark>=1) this.spark=0;
    }
    if(this.guardBlend&&!this.velocity.lengthSq())this.guardSteps.stop(dt);
    const moving=this.velocity.lengthSq()>.0001 && !this.jump && this.height<=.01;
    this.stance=MathUtils.clamp(this.stance+(moving?dt/.135:-dt/.185),0,1);
    this.speed=MathUtils.smoothstep(this.stance,0,1);
  }
}
