import {landingAge} from './power.js';
import * as T from 'three';
import {seedRandom} from './meadow.js';
import {pilot} from './attacks.js';

import {gold,earth,ice,ripple,streak} from './pixel-stage.js';

export function particles(stage,plants=[],pollen=true) {
  const rand=seedRandom(741);
  const white=ice[7],yellow=gold[5],dust=earth[6];
  const motes=Array.from({length:pollen?86:0},()=>({x:rand()*27-13.5,y:rand()*2.2,z:rand()*27-13.5,phase:rand()*6.28}));
  const puffs=[];
  let lastStep=-1,discharged=false,lastStrike=null,lastLanding=null;
  function speck(p,r,color,end=null) {
    const a=stage.project(p);
    if(a.depth<.35)return;
    const layer=stage.over(a.depth,end?.9:-.35);
    const size=Math.max(1,Math.round(r*a.scale));
    if(end)streak(layer,a,stage.project(end),size,color===white?ice:gold);
    else{
      if(color===dust&&size>1)layer.rect(a.x-size/2,a.y-size/2+1,size,size,earth[3]);
      layer.rect(a.x-size/2,a.y-size/2,size,size,color);
    }
  }
  const v=new T.Vector3(),projected=new T.Vector3();
  return function(t,dt,player,camera,airborne=false){
    for(const m of motes){
      const r=.019*Math.max(0,Math.sin(m.phase+t*1.4));
      if(r<=.007) continue;
      v.set(m.x+.44*Math.sin(.55*t+m.phase),m.y+.17*Math.sin(t+m.phase),m.z);
      projected.copy(v).project(camera);
      if(Math.abs(projected.x)>.53/camera.aspect && projected.z<1) speck(v,r,white);
    }
    const dashing=player.dashFwd||player.dashSide;
    const atkFx=player.atk==='atk5' && player.atkT<.55 ? player.atkT
      : player.atk==='atk_heavy' && player.atkT>.32 && player.atkT<.68 ? player.atkT
      : (player.atk==='atk3'||player.atk==='atk4') && player.atkT>.25 && player.atkT<.70 ? player.atkT : 0;
    const cur=player.roll?Math.floor(10*player.roll)+500:dashing?Math.floor(14*dashing)+900:atkFx?Math.floor(16*atkFx)+1500:player.knockdown&&player.knockdown>.52&&player.knockdown<.75?Math.floor(14*player.knockdown)+1200:Math.floor(player.step/Math.PI);
    if(((player.speed>.45 && !player.jump)||player.roll||dashing||atkFx||(player.knockdown>.52&&player.knockdown<.75)) && !airborne && cur!==lastStep){
      const slam=(player.atk==='atk5'&&player.atkT>=.34)||(player.atk==='atk_heavy'&&player.atkT>=.42);
      const n=slam?7:3;
      for(let j=0;j<n;j++){
        const spread=slam?.85:.46;
        puffs.push({p:player.position.clone().add(v.set(rand()*spread-spread/2,.076+(atkFx&&!slam?player.height*.6:0),rand()*spread-spread/2)),vy:.34+rand()*(slam?.95:.52),r:.052+(slam?.08:.053)*rand(),age:0,bolt:!!(dashing||atkFx)&&j%2===0});
      }
      lastStep=cur;
    }
    // Ballistic dirt clods and sparks originate at the actual contact
    // point and keep their world position when the camera or player moves.
    if(player.landing&&player.landing!==lastLanding&&landingAge(player)<.09){
      lastLanding=player.landing;
      // A fast, low skirt of dust and a smaller set of ballistic sparks.
      for(let j=0;j<38&&puffs.length<145;j++){
        const a=(j+rand())*Math.PI*2/38,bolt=j%4===0;
        const speed=bolt?2+2.5*rand():3.2+2.8*rand();
        const velocity=new T.Vector3(Math.sin(a)*speed,(bolt?2.6:1.15)+rand(),Math.cos(a)*speed);
        const p=lastLanding.position.clone().add(v.set(.15*Math.sin(a),.06,.15*Math.cos(a)));
        puffs.push({p,velocity,age:0,r:bolt?.075:.10+rand()*.08,life:bolt?.36:.25,bolt,ice:player.combat.powered});
      }
    }
    const strike=player.combat?.strike;
    if(strike&&strike!==lastStrike){
      lastStrike=strike;
      if(player.atk&&player.impactAge<.14){
        const slam=player.atk==='atk5'||(player.atk==='atk_heavy'&&player._atkChainFrom===4);
        const n=slam?29:player.atk==='atk3'?12:7;
        const origin=player.position.clone();
        if(!slam){
          origin.x+=.85*Math.sin(player.yaw);
          origin.z+=.85*Math.cos(player.yaw);
          origin.y=player.height+.53;
        }else origin.y=.08;
        for(let j=0;j<n&&puffs.length<145;j++){
          const a=(j+rand()*.6)*Math.PI*2/n;
          const speed=(slam?2.9:1.4)*(.5+.85*rand());
          const velocity=new T.Vector3(Math.sin(a)*speed,(slam?2.35:1.05)+rand()*1.8,Math.cos(a)*speed);
          puffs.push({p:origin.clone(),velocity,age:0,r:(slam?.068:.04)+rand()*.043,
            life:slam?.44:.19,bolt:j%3!==1,ice:strike.boost});
        }
      }
    }
    // Ground contacts spark once per discharge, including during hitstop.
    if(player.atk!=='atk_heavy'||!Number.isFinite(player.impactAge))discharged=false;
    else if(!discharged){
      discharged=true;
      for(const point of plants){
        if(puffs.length>=120)break;
        if(player.electricHits(point)){
          puffs.push({p:point.clone(),vy:.7+rand()*1.15,r:.042+rand()*.04,age:0,bolt:true});
        }
      }
    }
    for(let i=puffs.length-1;i>=0;i--){
      const f=puffs[i];
      f.age+=dt;
      const life=f.life||.34;
      if(f.age>life||f.p.y<0){puffs.splice(i,1);continue;}
      if(f.velocity){
        f.p.addScaledVector(f.velocity,dt);
        f.p.y-=9*dt*dt;
        f.velocity.y-=18*dt;
      }else f.p.y+=(f.vy-f.age*1.7)*dt;
      const tail=f.velocity&&f.bolt?v.copy(f.p).addScaledVector(f.velocity,-.034):null;
      speck(f.p,f.r*(1-f.age/life),f.bolt?(f.ice?white:yellow):dust,tail);
    }
    const s=player.spark;
    if(!s) return;
    const power=Math.sin(Math.PI*s);
    const noise=seedRandom(Math.floor(s*17)*109);
    // 번개는 얼굴 바깥쪽에서 갈라져 시점이 달라져도 눈을 가리지 않는다.
    const at=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(camera.quaternion)
      .add(player.position).add(new T.Vector3(0,1.085,0));
    for(let j=0;j<7;j++){
      const angle=j*2*Math.PI/7+.16+.25*s+.22*noise();
      const x=Math.cos(angle),y=Math.sin(angle);
      const spread=(.76+.62*noise())*power;
      const distance=.50+.27*Math.abs(y);
      let start=at(x*distance,y*distance,-.31);
      for(let k=1;k<=6;k++){
        const r=distance+spread*k/6;
        const side=(k%2?1:-1)*(.027+noise()*.125);
        const end=at(x*r-y*side,y*r+x*side,-.27+.33*noise());
        speck(start,(.071-k*.008)*power,yellow,end);
        const a=start.clone().addScaledVector(camera.getWorldDirection(v),-.035);
        const b=end.clone().addScaledVector(v,-.035);
        speck(a,(.035-k*.004)*power,white,b);
        if(k===3 || k===4) {
          const branch=at(x*(r+.12)-y*side*3,y*(r+.12)+x*side*3,-.2);
          speck(end,.019*power,white,branch);
        }
        start=end;
      }
      for(let k=0;k<3;k++){
        const p=at(x*(distance+spread+.36*noise()),y*(distance+spread+.36*noise()),-.2);
        speck(p,.043*power,white);
      }
    }
  };
}

// Ground contact expands in the XZ plane from a fixed point of impact.
function groundWave(stage,player){
  const landed=landingAge(player)<.29;
  if(!landed&&!(player.atk==='atk5'&&player.impactAge<.30))return;
  const a=stage.project(landed?player.landing.position:player.position,.065);
  if(a.depth<.5)return;
  const age=landed?landingAge(player)/.29:player.impactAge/.30;
  const r=a.scale*(.25+1.95*age*(2-age));
  const c=player.combat.powered?ice:gold;
  ripple(stage.ground,a.x,a.y,r,.24,c[5],stage.unit*(2.6-1.6*age),age,age*1.5);
  ripple(stage.ground,a.x,a.y,r*.79,.24,c[7],1,-age,age*1.9);
}

export function strokePoint(action,u,out){
  const a=(u-.5)*Math.PI*2
  switch(action){
    case 'atk1':
      return out.set(-1.10*Math.sin(a*.55),.49+.11*Math.cos(a*.5),.13+1.09*Math.cos(a*.55))
    case 'atk2':
      return out.set(1.14*Math.sin(a*.52),1.23-1.10*u,.14+1.14*Math.cos(a*.52))
    case 'atk3':
      return out.set(1.56*Math.sin(a),.46+.15*Math.sin(a+.3),1.56*Math.cos(a))
    case 'atk4':{
      const angle=(u-.55)*Math.PI*1.15
      return out.set(.18*Math.sin(angle),.4+1.05*Math.sin(angle),1.09*Math.cos(angle))
    }
    default:
      return out.set(.12*(1-u),.11+1.42*(1-u*u),.28-1.26*(1-u))
  }
}

export function attackTrails(stage){
  const steps=38
  const point=new T.Vector3()
  return (state,player,enabled)=>{
    if(enabled)groundWave(stage,player)
    const track=pilot[state.action]
    if(!enabled||!player.atk||!track?.stroke)return null
    const [first,last]=track.stroke,ms=player.atkT*track.duration
    const start=track.ends[first-1],finish=track.ends[last-1]
    if(ms<start||ms>=finish+92)return null
    const i=state.frame
    const head=Math.min(1,(i-first+(ms-track.ends[i-1])/track.ms[i])/(last-first))
    const fade=T.MathUtils.clamp((ms-finish)/92,0,1)
    const spin=state.action==='atk3',upper=state.action==='atk4',dive=state.action==='atk5'
    const span=(spin?.58:upper?.68:.86)*(1-fade)
    const boosted=player.combat.powered||player.combat.strike?.boost&&Number.isFinite(player.impactAge)
    const c=boosted?ice:gold
    let previous
    for(let j=0;j<=steps;j++){
      const f=j/steps,u=head-Math.min(head,span)*(1-f)
      strokePoint(state.action,u,point)
      if(dive)point.y-=1.42*(1-head*head)
      const at=stage.local(player,point.x,point.y+player.height,point.z)
      if(previous){
        const width=(spin||upper?.21:.15)*at.scale*Math.sqrt(f)*(1-.65*fade)*(1-.56*f**14)
        const layer=stage.over((previous.depth+at.depth)/2,.9)
        streak(layer,previous,at,width,c)
        if(j%4!==0)layer.line(previous.x,previous.y+width,at.x,at.y+width,c[4],.85-fade*.75)
      }
      previous=at
    }
    return point
  }
}
