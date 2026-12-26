import {powers,quickStart,whipAngle,whipRadius} from './power.js';
import * as T from 'three';
import {rng} from '../vendor/pixelfx/src/core/index.js';
import {zigzag} from '../vendor/pixelfx/src/fx/lightning/_lib.js';
import {electric,pilot} from './attacks.js';

import {fever,gold,streak} from './pixel-stage.js';

export function electricFX(stage){
  const origin=new T.Vector3();
  let count=0,seed=0,actor,palette;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5;}
  function segment(a,b,width){
    const start=stage.local(actor,...a),end=stage.local(actor,...b);
    streak(stage.over((start.depth+end.depth)/2,.9),start,end,2*width*stage.unit,palette);
    count++;
  }
  function arc(a,b,width,jitter,steps=8){
    // Lift PixelFX's midpoint-displacement path into the plane of each 3D bolt.
    const {pts}=zigzag(rng(seed,count),0,0,steps*2,0,.095,0).paths[0];
    let prev=a;
    for(let i=1;i<pts.length;i++){
      const f=i/(pts.length-1),offset=pts[i][1]*jitter*.38;
      const next=i===pts.length-1?b:a.map((x,j)=>x+(b[j]-x)*f+(j===0?offset:random()*jitter));
      segment(prev,next,width*(1-f*.38));
      prev=next;
    }
  }
  const polar=(angle,r,h)=>[r*Math.sin(angle),h,r*Math.cos(angle)];
  return (player,enabled,tip)=>{
    if(!enabled)return;
    const c=player.combat,heavy=player.atk==='atk_heavy';
    const power=powers[player.atk];
    const boosted=power?c.powered:Number.isFinite(player.impactAge)&&player.atk?c.strike?.boost:c.powered;
    if(!power&&!heavy&&!c.charging&&!boosted)return;
    actor=player;
    palette=boosted?fever:gold;
    seed=13+Math.floor(c.time*22);
    count=0;
    if(boosted||c.charging){
      const k=boosted?1:c.energy/100;
      const segments=boosted?5:3;
      const phase=c.time*(boosted?5:3+1.2*k);
      for(let i=0;i<segments;i++){
        const a=phase+i*2*Math.PI/segments;
        const y=player.height+.57+.31*Math.sin(a*2+c.time*3);
        const r=.61+.1*Math.cos(3*a);
        const p=polar(a,r,y),q=polar(a+.84,r+.07,y+.21*Math.cos(a*3));
        arc(p,q,1.06+.31*k,.15,7);
        if(c.charging&&i===0){
          arc(p,[0,player.height+.41,.34],.65+.25*k,.14,6);
        }
      }
      if(c.charging){
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2-phase*.63;
          const u=(c.time*1.7+i*.25)%1;
          arc(polar(a,.85-.31*u,.045),polar(a+.16,.64-.25*u,.085+.22*u),.66,.07,4);
        }
      }
      if(tip&&boosted){
        const p=[tip.x,tip.y+player.height,tip.z];
        arc([0,player.height+.49,.22],p,1.07,.12,8);
        for(let i=0;i<3;i++)arc(p,p.map(v=>v+random()*.62),.72,.1,5);
      }
    }
    if(power)powerFX(player,player.atkT*power.dur,boosted);
    if(heavy)discharge(player);
  };
  function powerFX(player,t,boost){
    const width=boost?1.65:1;
    function sparks(p,r){
      for(let i=0;i<(boost?7:4);i++){
        const a=i*2.4+player.combat.time*8;
        arc(p,[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a),p[2]+r*random()],width,.09,4);
      }
    }
    if(player.atk==='power1'){
      if(t<.7){
        for(const side of [-1,1])sparks([side*.24,.59,.2],.08+t*.25);
      }else if(t<1.12){
        const hand=t<.90?1:-1;
        const u=T.MathUtils.clamp((t-(hand===1?.7:.9))/.2,0,1);
        for(let j=0;j<3;j++){
          const point=f=>polar(hand*(f-.5)*2.6,1.42-j*.12,.86-.53*f-j*.07);
          for(let i=0;i<10;i++){
            const f=u-(10-i)*.054;
            if(f>=0)segment(point(f),point(f+.054),width*(i+2)/9);
          }
        }
      }
    }else if(player.atk==='power2'){
      if(t<1){
        const lift=T.MathUtils.smoothstep(t,.07,.83);
        const p=[-.22,.46+.42*lift,-.60+.10*lift];
        sparks(p,.12+.38*t);
        arc([0,.28,-.19],p,width,.12);
      }else if(t<1.34){
        if(t<=1.3){
          const u=(t-1)/.3;
          const path=f=>polar(whipAngle(u,f),whipRadius(u,f),.31+.23*f+.08*Math.sin(Math.PI*2*u));
          arc(path(.14),path(.62),width,.09,5);
          arc(path(.62),path(1),width*1.35,.12,5);
        }
        if(t<1.11)return;
        const radius=2.65*T.MathUtils.smoothstep(t,1.1,1.15);
        const half=75*Math.PI/360;
        const ray=i=>polar(half*(i/5-1),radius,.23);
        for(let i=0;i<=10;i++){
          if(i)arc(ray(i-1),ray(i),width,.08,3);
          if(boost||i%2===0)arc([0,.47,.15],ray(i),width,.23);
        }
      }
    }else{
      const h=player.height;
      const load=T.MathUtils.smoothstep(t,0,.71);
      for(let i=0;i<5;i++){
        const a=i*1.257+t*4+4*t*t;
        arc(polar(a,.4,h+.12),polar(a+.65,.46,h+.75-.2*load),width*(.55+.45*load),.15);
      }
      // The stomp stays on the ground at the takeoff point while the
      // character and the leading ends of the bolts travel forward.
      origin.subVectors(player.dashOrigin,player.position).applyAxisAngle(T.Object3D.DEFAULT_UP,-player.yaw);
      if(t>=.71&&t<.9){
        sparks([origin.x-.18,.08,origin.z],.38);
        const ring=i=>[origin.x+Math.sin(i*Math.PI/8)*(t-.71)*6,.04,origin.z+Math.cos(i*Math.PI/8)*(t-.71)*6];
        for(let i=0;i<16;i++)segment(ring(i),ring(i+1),width);
      }
      if(t>quickStart)for(let i=-2;i<=2;i++){
        arc([i*.13,h+.34,.28],[origin.x+i*.24,.29+random()*.28,origin.z],width*1.35,.16,12);
      }
    }
  }
  function discharge(player){
    const level=player._atkChainFrom||1,s=electric[level];
    const t=player.atkT*pilot.atk_heavy.duration/1000;
    const age=player.impactAge;
    if(age>.29&&Number.isFinite(age))return;
    if(!Number.isFinite(age)){
      const u=t/.3;
      for(let j=0;j<3+level;j++){
        const a=j*2.4+17*t,r=.85-.48*u;
        const p=polar(a,r,player.height+.72+random()*.58);
        const q=polar(a+1,.55*r,player.height+.7+.38*random());
        arc(p,q,.5+u*.55,.14,5);
      }
    }else{
      const fade=Math.max(.02,1-age/.29);
      const radius=s.reach;
      const width=1.55*fade+.32;
      const start=[0,.7,.15];
      if(level===1){
        for(const a of [-1,0,1]){
          arc(start,[s.halfWidth*a,.65+a*.10,radius],width*(a?.58:1.65),.25,10);
        }
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          segment([0,.65,radius],[.34*fade*Math.cos(a),.65+.34*fade*Math.sin(a),radius],width*.76);
        }
      }else{
        const rays=[0,0,6,11,14,16][level];
        const sweep=level===3?age*5:0;
        for(let j=0;j<rays;j++){
          const a=-s.halfAngle+2*s.halfAngle*j/(level===2?rays-1:rays)+sweep;
          const tip=polar(a,radius,.10);
          const half=polar(a+.09*random(),radius*.49,.13+Math.abs(random())*.48);
          arc(level>=4?[0,.14,0]:start,half,width*.68,.2,5);
          arc(half,tip,width*.76,.24,6);
          if(level>=3&&j%3===0)arc(tip,polar(a+.05,radius,.12+fade*.62),width*.6,.14,4);
        }
        // A broken rim marks the reach of the fan or ring.
        const parts=level===2?24:68;
        for(let i=0;i<parts;i++){
          const a=-s.halfAngle+i*2*s.halfAngle/parts;
          if(i%7!==5)segment(polar(a,radius,.095),polar(a+2*s.halfAngle/parts,radius,.095),.92*fade);
        }
        if(level===5){
          // A low expanding front travels from the tail strike to the outer rim.
          const front=radius*Math.min(1,age/.23);
          for(let i=0;i<36;i++){
            const a=i*Math.PI/18;
            segment(polar(a,front,.16),polar(a+Math.PI/18,front,.16),1.7*fade);
          }
        }
        if(level===4&&age<.18){
          arc([.43,5.5,-.38],[0,.09,.08],width*2.35,.62,17);
          for(let j=0;j<4;j++){
            const a=j*Math.PI*.5+.3;
            arc(polar(a,radius*.70,3.5),polar(a,radius*.61,.1),width*.82,.38,12);
          }
        }
      }
    }
  }
}
