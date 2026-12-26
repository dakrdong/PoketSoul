// Playable 3D Blastoise combat controller & PixelFX water/impact renderer (?hero=blastoise).
// Maps all 21 extracted ActionMeshV2 Blastoise motions to direct player controls with
// combo buffering, aerial shell flight physics, iron-defense steel glint, target damage,
// hitstop/camera shake, and PixelFX water torrents, tidal waves, and ground craters.
import {MathUtils} from 'three';
import {worldPoint,surfacePoint} from './contact.js';
import {footprint,heroContact,jetContact,jetProgress,jetPoint,jetLead,surfRadius} from './turtle-contact.js';
import {groundArc} from './pixel-stage.js';
import {maxRadius} from './movement.js';
import {water as blue,gold,earth,tau,star,ripple,clamp} from './pixel-stage.js';

const OCTANT=Math.PI/4;
const wrap=x=>x-Math.floor(x);
const lerp=(a,b,u)=>a+(b-a)*clamp(u);

// Render a projected water path one colour band at a time so the seams
// between segments never become a second series of impact flashes.
function waterPath(stream,points,width){
  stream=stream.tube?.()??stream;
  for(const i of [0,Math.floor(points.length/2),points.length-1])
    stream.emit?.(points[i].world,'water',.68,2.9);
  for(const [band,ink] of [[1.94,1],[1.65,3],[1.1,4],[.58,6],[.23,7]]){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      if(a.depth>.4&&b.depth>.4)(stream.along?.(a,b)??stream).beam(a.x,a.y,b.x,b.y,Math.max(1,(a.scale+b.scale)*.5*width*band),blue[ink]);
    }
  }
}

export const BLASTOISE_MOVES={
  jab:          {clip:'boxing_jab',        dur:.62, cancelAt:.56, lunge:.42, combo:1, label:'권투 1타 · 왼손 잽',
                 hits:[{at:.50, reach:3.0, arc:75, dmg:24, stun:4, shake:.6, fx:'melee'}]},
  cross:        {clip:'boxing_cross',      dur:.64, cancelAt:.58, lunge:.68, combo:2, label:'권투 2타 · 오른손 크로스',
                 hits:[{at:.52, reach:3.2, arc:78, dmg:38, stun:8, shake:1.0, fx:'melee'}]},
  lowTail:      {clip:'boxing_low_tail',   dur:1.05,cancelAt:.72, lunge:.48, combo:3, label:'권투 3타 · 하단 360° 꼬리 쓸기',
                 hits:[{at:.48, reach:3.2, arc:180, dmg:46, stun:12, shake:1.2, fx:'ring'}]},
  spinCombo:    {clip:'boxing_spin_combo', dur:1.60,cancelAt:.88, lunge:1.15,combo:4, label:'권투 4타 · 어깨·훅·꼬리 피니시',
                 hits:[
                   {at:.22, reach:3.0, arc:85,  dmg:32, stun:6,  shake:.9, fx:'melee'},
                   {at:.44, reach:3.2, arc:95,  dmg:36, stun:8,  shake:1.1,fx:'melee'},
                   {at:.62, reach:3.4, arc:150, dmg:56, stun:18, shake:1.6,fx:'ring'},
                 ]},
  hammer:       {clip:'hammer_slam',       dur:1.38,cancelAt:.92, lunge:.85, combo:0, label:'강공격 · 오른주먹 강타',
                 hits:[{at:.64, reach:3.4, arc:110, dmg:88, stun:26, shake:2.6, fx:'slam'}]},
  shoulder:     {clip:'barrage_shoulder',  dur:.96, cancelAt:.86, lunge:2.35,combo:0, label:'연계 강공격 · 어깨 돌진',
                 hits:[{at:.44, reach:3.1, arc:95,  dmg:78, stun:22, shake:2.2, fx:'slam'}]},
  roll:         {clip:'boxing_roll',       dur:.82, cancelAt:.88, lunge:2.65,combo:0, label:'회피 · 전방 껍질 구르기',
                 hits:[{at:.44, reach:2.8, arc:120, dmg:42, stun:10, shake:1.1, fx:'ring'}]},
  ironCounter:  {clip:'iron_bash_slap',    dur:1.38,cancelAt:.90, lunge:1.45,combo:0, label:'철벽 반격 · 등껍질 박치기+후려치기',
                 steel:true,
                 hits:[
                   {at:.27, reach:3.1, arc:140, dmg:68, stun:20, shake:1.9, fx:'slam'},
                   {at:.68, reach:3.5, arc:125, dmg:62, stun:16, shake:1.7, fx:'ring'},
                 ]},
  waterTwin:    {clip:'water_twin',        dur:.92, cancelAt:.82, lunge:-.18,combo:0, label:'물대포 · 양포신 동시 사격',
                 hits:[{at:.32, reach:9.0, width:.29, dmg:64, stun:10, shake:1.0, fx:'twin'}]},
  waterDrawback:{clip:'water_drawback',    dur:1.18,cancelAt:.86, lunge:-.28,combo:0, label:'차지 물대포 · 숙임 페이크 사격',
                 hits:[{at:.56, reach:10.0,width:.36, dmg:92, stun:22, shake:1.6, fx:'twin'}]},
  hydro:        {clip:'hydro_pump',        dur:2.35,cancelAt:.92, lunge:-.75,combo:0, label:'하이드로펌프',
                 hits:[
                   {at:.48, reach:11.5, width:.85, dmg:42, stun:8,  shake:1.2, fx:'hydro'},
                   {at:.56, reach:11.5, width:.85, dmg:42, stun:8,  shake:1.3, fx:'hydro'},
                   {at:.64, reach:11.5, width:.85, dmg:42, stun:8,  shake:1.4, fx:'hydro'},
                   {at:.72, reach:11.5, width:.85, dmg:44, stun:12, shake:1.7, fx:'hydro'},
                 ]},
  surf:         {clip:'surf_slam_burst',   dur:2.48,cancelAt:.92, lunge:.12, combo:0, label:'파도타기 강타·대폭발',
                 hits:[
                   {at:.42, reach:7.2, arc:180, dmg:58, stun:12, shake:1.8, fx:'surfOut'},
                   {at:.68, reach:7.2, arc:180, dmg:48, stun:10, shake:1.3, fx:'surfIn'},
                   {at:.84, reach:5.2, arc:180, dmg:96, stun:30, shake:2.8, fx:'surfBurst'},
                 ]},
  shell:        {clip:'shell_01_sweep_retract', dur:4.20, cancelAt:.96, lunge:0, combo:0, label:'껍질 필살기 · 회전→공중 급강하 강타',
                 hits:[
                   {at:.11, reach:3.2, arc:75, dmg:48, stun:10, shake:1.3, fx:'ring'},
                   {at:.29, reach:3.7, arc:180, dmg:45, stun:10, shake:1.2, fx:'ring'},
                   {at:.41, reach:3.7, arc:180, dmg:45, stun:10, shake:1.2, fx:'ring'},
                   {at:.79, reach:4.4, arc:180, dmg:145,stun:45, shake:3.5, fx:'meteor'},
                 ]},
  stun:         {clip:'stun',              dur:1.65,cancelAt:.95, lunge:-.35,combo:0, label:'경직 · 무릎꿇기', hits:[]},
};

export class BlastoiseHero{
  constructor(player){
    this.player=player;
    this.reset();
  }
  reset(){
    this.move=null;
    this.age=0;
    this.fired=new Set();
    this.comboStep=0;
    this.comboWindow=0;
    this.queued=null;
    this.guarding=false;
    this.guardPhase=0; // 0..1 (0=open, 1=full 180-deg shell wall)
    this.guardTime=0;
    this.chargeKey=false;
    this.chargeAge=0;
    this.hitStop=0;
    this.shake=0;
    this.shakeTime=0;
    this.bursts=[];
    this.event=null;
    this.player.height=0;
  }
  get busy(){return !!(this.move||this.guarding||this.guardPhase>.05);}
  get steel(){
    if(this.guarding&&this.guardPhase>.45)return this.guardTime;
    if(this.move&&BLASTOISE_MOVES[this.move].steel&&this.age<BLASTOISE_MOVES[this.move].dur*.78)return this.age;
    return -1;
  }
  _aim(keys,az){
    const p=this.player;
    if(p.lockTarget?.hp){
      p.yaw=Math.atan2(p.lockTarget.position.x-p.position.x,p.lockTarget.position.z-p.position.z);
      return;
    }
    if(keys){
      const h=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'));
      const v=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'));
      if(h||v){
        p.yaw=az+Math.round(Math.atan2(h,v)/OCTANT)*OCTANT;
        return;
      }
    }
    // Without movement input, aim away from camera so attacks fire forward into the field!
    if(Number.isFinite(az))p.yaw=az+Math.PI;
  }
  startMove(id,keys,az){
    const spec=BLASTOISE_MOVES[id];
    if(!spec)return false;
    this._aim(keys,az);
    this.guarding=false;
    this.guardPhase=0;
    this.chargeKey=false;
    this.chargeAge=0;
    this.waterEntry=0;
    this.move=id;
    this.age=0;
    this.fired.clear();
    this.fronts=[];
    this.queued=null;
    this.comboStep=spec.combo;
    this.comboWindow=0;
    this.event=spec.label;
    this.player.velocity.set(0,0,0);
    this.player.height=0;
    return true;
  }
  lightAttack(keys,az){
    if(this.guarding&&this.guardPhase>.35)return this.startMove('ironCounter',keys,az);
    if(this.move){
      const cur=BLASTOISE_MOVES[this.move];
      if(cur.combo>=1&&cur.combo<=3)this.queued='light';
      return false;
    }
    const chain=['jab','cross','lowTail','spinCombo'];
    const idx=(this.comboWindow>0&&this.comboStep>=1&&this.comboStep<=3)?this.comboStep:0;
    return this.startMove(chain[idx],keys,az);
  }
  heavyAttack(keys,az){
    if(this.guarding&&this.guardPhase>.35)return this.startMove('ironCounter',keys,az);
    if(this.move){
      const cur=BLASTOISE_MOVES[this.move];
      if(cur.combo>=1&&cur.combo<=4)this.queued='shoulder';
      return false;
    }
    if(this.comboWindow>0&&this.comboStep>=1&&this.comboStep<=4)return this.startMove('shoulder',keys,az);
    return this.startMove('hammer',keys,az);
  }
  roll(keys,az){
    if(this.move&&this.age<BLASTOISE_MOVES[this.move].dur*.55)return false;
    return this.startMove('roll',keys,az);
  }
  startGuard(az){
    if(this.move&&this.age<BLASTOISE_MOVES[this.move].dur*BLASTOISE_MOVES[this.move].cancelAt)return;
    if(this.move){this.move=null;this.age=0;}
    this.guarding=true;
    if(Number.isFinite(az))this.player.yaw=az+Math.PI;
    this.event='철벽 방어 (유지 중 공격 시 반격!)';
  }
  endGuard(){this.guarding=false;}
  startWater(){
    if(this.guarding)return;
    if(this.move&&this.age<BLASTOISE_MOVES[this.move].dur*BLASTOISE_MOVES[this.move].cancelAt)return;
    if(this.move){this.move=null;this.age=0;}
    this.chargeKey=true;
    this.chargeAge=0;
  }
  releaseWater(keys,az){
    if(!this.chargeKey)return;
    const held=this.chargeAge;
    this.chargeKey=false;
    this.chargeAge=0;
    if(!this.move&&!this.guarding){
      this.startMove(held>=.22?'waterDrawback':'waterTwin',keys,az);
      if(this.move==='waterDrawback')this.waterEntry=lerp(0,.34,held/.45);
    }
  }
  triggerSkill(id,keys,az){
    if(this.move&&this.age<BLASTOISE_MOVES[this.move].dur*.70)return false;
    return this.startMove(id,keys,az);
  }
  _clampStep(dx,dz){
    const p=this.player;
    const nx=p.position.x+dx,nz=p.position.z+dz,r=Math.hypot(nx,nz);
    if(r>maxRadius){const s=maxRadius/r;p.position.set(nx*s,0,nz*s);}
    else p.position.set(nx,0,nz);
  }
  _resolveHit(h,area,hitTargets,first,move=this.move){
    const p=this.player;
    const punch=move==='spinCombo'&&h===BLASTOISE_MOVES.spinCombo.hits[1]?'hook':
      move==='jab'||move==='cross'?move:null;
    if(hitTargets.length){
      for(const t of hitTargets)t.receive(h.dmg,h.stun,area.yaw);
      const y=punch?1.08:h.fx==='hydro'?1.05:h.fx==='twin'?.72:h.fx==='melee'?.87:.37;
      const point=surfacePoint(area.position,hitTargets[0],y);
      p.combat.strike={time:p.combat.time,action:move,punch,point,boost:h.dmg>=75,volts:h.stun,hits:hitTargets,amount:h.dmg};
      this.hitStop=Math.min(.09,.03+h.dmg*.00045);
    }
    if(!first||punch&&!hitTargets.length)return;
    if(h.shake){
      this.shake=Math.max(this.shake,h.shake);
      this.shakeTime=.20;
    }
    if(['surfOut','surfIn','hydro'].includes(h.fx))return;
    // A physical body check is not a circular area attack.
    const body=['roll','shoulder','spinCombo','ironCounter','lowTail'].includes(this.move);
    if(body&&!punch)return;
    this.bursts.push({
      area,arc:h.arc,move,hit:h,
      kind:h.fx,
      punch,
      origin:area.position,
      yaw:p.yaw,
      reach:area.radius,
      age:0,
      dur:h.fx==='meteor'?.80:h.fx==='surfBurst'?.75:h.fx==='hydro'?.35:h.fx==='twin'?.48:.46,
    });
  }
  advance(dt,keys,az){
    // Split release/contact before advancing any clock. Simulate moving
    // fronts in small steps so the hit pause keeps the crest on the victim.
    while(dt>1e-9){
      if(this.hitStop>0){
        const pause=Math.min(this.hitStop,dt);
        this.hitStop-=pause;
        dt-=pause;
        continue;
      }
      const spec=BLASTOISE_MOVES[this.move];
      let step=dt;
      if(spec){
        const next=spec.hits.find((h,i)=>!this.fired.has(i)&&h.at*spec.dur>this.age+1e-8);
        if(next)step=Math.min(step,next.at*spec.dur-this.age);
        if(['surf','lowTail','waterTwin','waterDrawback','roll','shoulder'].includes(this.move))
          step=Math.min(step,1/240);
      }
      if(this.bursts.some(b=>b.kind==='twin'))step=Math.min(step,1/240);
      this._advanceMotion(step,keys,az);
      dt-=step;
    }
  }
  _advanceMotion(dt,keys,az){
    const p=this.player;
    this.shakeTime=Math.max(0,this.shakeTime-dt);
    if(this.shakeTime<=0)this.shake=0;
    for(let i=this.bursts.length-1;i>=0;i--){
      const burst=this.bursts[i];
      burst.age+=dt;
      // The shot keeps its original source, yaw and one-hit set when the
      // player cancels recovery into a roll or turns away after release.
      if(burst.kind==='twin'){
        const {area,move,hit,age}=burst;
        const targets=p.combat.targets.filter(t=>t?.hp>0&&!area.seen.has(t)&&
          jetContact(area,t,age-dt,age));
        for(const t of targets)area.seen.add(t);
        if(targets.length)this._resolveHit(hit,area,targets,false,move);
      }
      if(burst.age>=burst.dur)this.bursts.splice(i,1);
    }
    if(this.comboWindow>0){
      this.comboWindow=Math.max(0,this.comboWindow-dt);
      if(this.comboWindow===0)this.comboStep=0;
    }
    if(this.chargeKey){
      this.chargeAge+=dt;
      if(this.chargeAge>=.45)this.releaseWater(keys,az);
    }
    if(this.guarding||this.guardPhase>0){
      if(this.move){this.guarding=false;this.guardPhase=0;}
      else{
        this.guardPhase=MathUtils.clamp(this.guardPhase+(this.guarding?dt:-dt)/.36,0,1);
        this.guardTime=this.guarding?this.guardTime+dt:0;
      }
    }
    if(!this.move)return;

    const spec=BLASTOISE_MOVES[this.move];
    const prevU=this.age/spec.dur;
    this.age=Math.min(spec.dur,this.age+dt);
    const u=this.age/spec.dur;
    const s=Math.sin(p.yaw),c=Math.cos(p.yaw);

    // Move-specific world locomotion & aerial height curves
    if(this.move==='shell'){
      // 0..0.95s sweep+slide, 0.95..1.95s belly spin, 1.95..2.85s launch ascent (0->3.4m), 2.85..3.32s dive slam!
      const t0=prevU*spec.dur,t1=this.age;
      const crash=spec.hits[3].at*spec.dur;
      const dive=t=>clamp((t-2.85)/(crash-2.85));
      // Include the fraction of the final frame before contact at every FPS.
      if(t1>2.85&&t0<crash){
        const step=2.6*(dive(t1)**2-dive(t0)**2);
        const capped=p.combat.travel(p,step,1.5);
        this._clampStep(capped*s,capped*c);
      }
      if(t1>1.95&&t1<crash){
        if(t1<2.85){
          const a=(t1-1.95)/.90;
          p.height=3.4*a*(2-a);
        }else{
          p.height=3.4*(1-dive(t1)**2);
        }
      }else p.height=0;
    }else if(spec.lunge){
      // Smooth forward lunge (or backward hydro recoil)
      const m0=spec.lunge<0?.42:.12,m1=spec.lunge<0?.78:.70;
      const f=x=>MathUtils.smoothstep(x,m0,m1);
      const step=spec.lunge*(f(u)-f(prevU));
      if(Math.abs(step)>1e-6){
        const capped=step>0?p.combat.travel(p,step,1.63):step;
        this._clampStep(capped*s,capped*c);
      }
      p.height=0;
    }

    // Each front owns its launch point and its per-target hit list. These
    // clocks also drive the projected FX, including during a hit pause.
    for(const [i,h] of spec.hits.entries()){
      const first=!this.fired.has(i)&&u>=h.at-1e-8;
      const low=this.move==='lowTail',wave=h.fx==='surfIn'||h.fx==='surfOut';
      const dash=this.move==='roll'||this.move==='shoulder';
      const moving=low||wave||dash&&u<=.70;
      if(first)this.fired.add(i);
      if(!first&&!moving)continue;
      if(!this.fired.has(i)&&!(low&&u>=.24||wave&&u>=spec.hits[0].at))continue;
      const area=this.fronts[i]??={...footprint(p,this.move,h),yaw:p.yaw,reach:h.reach,seen:new Set(),width:h.width};
      if(low||dash)area.position.copy(p.position);
      if(i===1&&wave)area.position=this.fronts[0].position;
      const targets=h.fx==='twin'?[]:p.combat.targets.filter(t=>t?.hp>0&&!area.seen.has(t)&&heroContact(this.move,spec,i,area,t,prevU,u));
      for(const t of targets)area.seen.add(t);
      if(first||targets.length)this._resolveHit(h,area,targets,first);
    }

    // Combo cancel buffer
    if(this.queued&&u>=spec.cancelAt-1e-6){
      const q=this.queued;
      const step=this.comboStep;
      this.queued=null;
      if(q==='shoulder')this.startMove('shoulder',keys,az);
      else{
        const next=['jab','cross','lowTail','spinCombo'][step];
        if(next)this.startMove(next,keys,az);
      }
      return;
    }

    if(this.age>=spec.dur-1e-6){
      const done=this.move;
      this.move=null;
      this.age=0;
      p.height=0;
      if(BLASTOISE_MOVES[done].combo>=1&&BLASTOISE_MOVES[done].combo<=4){
        this.comboWindow=.55;
      }else{
        this.comboStep=0;
      }
    }
  }
  // Exact 3D clip + normalized phase u for blastoise-field.js renderHero!
  pose(t){
    if(this.move){
      const spec=BLASTOISE_MOVES[this.move];
      if(this.move==='shell'){
        const ct=this.age;
        if(ct<.95)return {clip:'shell_01_sweep_retract',u:clamp(ct/.95),impact:spec.hits[0].at*spec.dur/.95,blend:.05};
        if(ct<1.95)return {clip:'shell_02_belly_spin',u:wrap((ct-.95)/.50),blend:.03};
        if(ct<2.85)return {clip:'shell_03_inverted_ascent',u:clamp((ct-1.95)/.90),blend:.04};
        return {clip:'shell_04_dive_slam',u:clamp((ct-2.85)/1.35),impact:(spec.hits[3].at*spec.dur-2.85)/1.35,blend:.04};
      }
      return {clip:spec.clip,u:clamp(this.age/spec.dur),blend:.065,
        impact:spec.hits.length===1?spec.hits[0].at:null,
        contacts:spec.hits.length>1?spec.hits:null,
        entry:this.move==='waterDrawback'?this.waterEntry:0};
    }
    if(this.guarding||this.guardPhase>.02){
      const u=this.guarding&&this.guardPhase>=.99
        ?.86+.12*(.5-.5*Math.cos((this.guardTime-.36)*5.2))
        :lerp(0,.86,this.guardPhase);
      return {clip:'iron_guard',u,blend:.06};
    }
    if(this.chargeKey){
      return {clip:'water_drawback',u:lerp(0,.34,this.chargeAge/.45),blend:.07};
    }
    if(this.player.velocity.lengthSq()>.001){
      const u=wrap(this.player.step/(2*Math.PI));
      const weight=MathUtils.smoothstep(this.player.runBlend,0,1);
      const clip=weight===1?'barrage_march':'walk';
      const layers=weight>0&&weight<1?[{clip:'barrage_march',u,weight}]:null;
      return {clip,group:'march',u,layers,blend:.10};
    }
    return {clip:'idle',u:wrap(t/1.92),blend:.11};
  }
  // Draw live PixelFX water jets, tidal rings, hydro beams, and shockwave craters!
  drawFX(stage,fist){
    if(!stage)return;
    const {project,ground,stream}=stage;
    const p=this.player;
    if(this.move&&fist?.event&&BLASTOISE_MOVES[this.move].hits.length){
      const spec=BLASTOISE_MOVES[this.move],hit=spec.hits[['hook','slap'].includes(fist.event)?1:0];
      const age=hit?this.age-hit.at*spec.dur:Infinity;
      if(age>-.16&&age<.055)fist.streak();
    }

    // Active continuous visuals during Hydro Pump, Surf waves, Shell spin, Iron Guard glint
    if(this.guarding&&this.guardPhase>.55){
      const at=project(p.position,1.15);
      if(at.depth>.4){
        const pulse=Math.sin(this.guardTime*14);
        if(pulse>0)star(stream.at?.(at.depth)??stream,at.x+Math.cos(this.guardTime*7)*14,at.y-6,6+pulse*5,blue[7]);
      }
    }
    if(this.move==='hydro'&&this.fronts[0]){
      const spec=BLASTOISE_MOVES.hydro,h=spec.hits[0];
      const mouth=fist?.mouth??worldPoint(p,0,2.36,1.3);
      const from=project(mouth),to=project(worldPoint(p,0,.8,h.reach));
      if(this.age<=spec.hits.at(-1).at*spec.dur+.045&&from.depth>.4&&to.depth>.4){
        const r=Math.max(4,to.scale*h.width),path=[from];
        // Turn down into the same shoulder-height lane as the collision.
        for(let i=1;i<=20;i++){
          const z=1.45+(h.reach-1.45)*i/20;
          const point=worldPoint(p,0,.86,z);
          point.lerp(mouth,Math.max(0,1-i/5)**2);
          path.push(project(point));
        }
        waterPath(stream,path,h.width);
        star(stream.at?.(from.depth)??stream,from.x,from.y,r*1.2,blue[7]);
        ripple(ground,to.x,to.y,r*2.4,.26,blue[5],2,this.age*12,.25);
      }
    }
    if(this.move==='surf'&&this.fronts[0]){
      const spec=BLASTOISE_MOVES.surf;
      const rad=surfRadius(spec,this.age/spec.dur),origin=this.fronts[0].position;
      if(rad>.03){
        groundArc(stage,origin,rad,blue[2],4);
        groundArc(stage,origin,rad,blue[6],2);
        groundArc(stage,origin,rad*.95,blue[7]);
      }
    }
    const lowU=this.age/BLASTOISE_MOVES.lowTail.dur;
    if(this.move==='lowTail'&&lowU>=.24&&lowU<=.72){
      const a=p.yaw+(lowU-.48)*Math.PI/.24;
      groundArc(stage,p.position,2.6,blue[5],2,a-.34,.34,.43);
    }
    // Impact burst pool
    for(const b of this.bursts){
      const u=clamp(b.age/b.dur),k=1-u;
      if(b.kind==='twin'){
        const shot=b.area,head=jetProgress(b.age);
        if(fist?.ports&&!shot.ports)shot.ports=fist.ports.map(port=>port.clone());
        for(const side of [-1,1]){
          const back=Math.max(-jetLead,head-.84);
          if(back>=1)continue;
          const end=project(jetPoint(shot,side,head));
          const points=[back];
          for(let i=1;i<=5;i++){
            const f=jetLead*(i/5-1);
            if(back<f&&f<head)points.push(f);
          }
          points.push(head);
          waterPath(stream,points.map(f=>project(jetPoint(shot,side,f))),shot.width);
          if(head>=1&&end.depth>.4)ripple(ground,end.x,end.y,end.scale*(.5+u*1.5),.25,blue[5],Math.max(1,2.2*k),u*8,.25);
        }
      }else if(b.kind==='slam'||b.kind==='meteor'||b.kind==='surfBurst'){
        const at=project(b.origin,.03);
        stage.emit?.({x:b.origin.x,y:.46,z:b.origin.z},b.kind==='surfBurst'?'water':'parry',2.2*k**3,4.6);
        if(at.depth>.4){
          const maxR=at.scale*b.reach;
          const col=b.kind==='surfBurst'?blue:earth;
          groundArc(stage,b.origin,b.reach,col[4],Math.max(1,3.2*k));
          groundArc(stage,b.origin,b.reach*(.18+u*.65),blue[6],Math.max(1,2*k));
          for(let j=0;j<10;j++){
            const ang=j*tau/10+u*.5;
            const px=at.x+Math.cos(ang)*maxR*(.2+u*.75),py=at.y+Math.sin(ang)*maxR*(.2+u*.75)*.24-maxR*.35*u*k;
            const dist=b.reach*(.2+u*.75);
            const drop=stage.world?project({x:b.origin.x+Math.cos(ang)*dist,z:b.origin.z+Math.sin(ang)*dist},.05+b.reach*.35*u*k):{x:px,y:py};
            if(!(drop.depth<.4))(stream.at?.(drop.depth)??stream).circle(drop.x,drop.y,Math.max(1,4.5*k),blue[5+j%3]);
          }
          if(u<.25)star(stream.at?.(at.depth)??stream,at.x,at.y,maxR*.32*(1-u/.25),gold[7]);
        }
      }else if(b.kind==='ring'){
        const half=b.arc*Math.PI/180;
        groundArc(stage,b.origin,b.reach,blue[5],Math.max(1,2.4*k),b.yaw,half);
        groundArc(stage,b.origin,b.reach*(.6+u*.4),gold[6],1,b.yaw,half);
      }else if(b.kind==='melee'){
        if(fist&&!b.tip&&b.punch===fist.event)b.tip=fist.tip.clone();
        if(b.tip){fist.fx.spark(b.tip,b.yaw,u);continue;}
        const at=project(worldPoint(b.area,0,1,2.1));
        if(at.depth>.4){
          star(stream.at?.(at.depth)??stream,at.x,at.y,Math.max(3,at.scale*.65*k),gold[7]);
          (stream.at?.(at.depth)??stream).ring(at.x,at.y,at.scale*(.35+u*.75),Math.max(1,2*k),blue[6]);
        }
      }
    }
  }
}
