import muzzleCells from '../sprites/companion/tripo/muzzle-cells.json';
import {armBeat} from './sprite-beats.js';
import {footprint} from './fortress.js';
// Virtual 3D world-space socket tracker for 2D upright character panels.
// Exposes the exact same interface as trackPunch() in boxing-hand.js so every
// 3D-world attack effect (waterVolley, hydro, surf, boxing, shell, iron, deluge,
// fortress, impact sparks & fist streaks) runs identically to the 3D edition!
import {Vector3} from 'three';
import {handEffects} from './boxing-hand.js';
import waterArt from '../sprites/companion/tripo/water.json';
import volleyArt from '../sprites/companion/tripo/barrage.json';
import {marchArt,marchFrame} from './march.js';
import {hammerArt,hammerFrame} from './hammer.js';
import {hydroArt,hydroFrame} from './hydro.js';
import {surfArt,surfFrame} from './surf.js';
import {boxingArt,boxingFrame} from './boxing.js';
import {ironArt,ironFrame} from './iron.js';
import {shellArt,shellFrame,shellAnchor} from './shell-motion.js';

// Exact canonical dots-per-meter scale matching 3D Blastoise & Pikachu rigs (45.1651 dots/m).
const FIELD_PIXELS=180/(2*6.32*Math.tan(35*Math.PI/360));
const INV_PX=1/FIELD_PIXELS;

export function createSpriteFist(stage){
  const fx=stage?handEffects(stage):null;
  const ports=[new Vector3(),new Vector3()];
  const mouth=new Vector3(),palm=new Vector3(),claw=new Vector3();
  const tail=new Vector3(),shoulder=new Vector3(),back=new Vector3();
  const tip=new Vector3(),origin=new Vector3(),trail=[];
  let event='';

  function setWorld(out,bx,by,bz,sy,cy,sc,lx,ly,lz){
    return out.set(
      bx+(lx*cy+lz*sy)*sc,
      by+ly*sc,
      bz+(lz*cy-lx*sy)*sc
    );
  }
  function setDots(out,bx,by,bz,sy,cy,sc,d,zScale=0.65,minY=0){
    if(!d)return out;
    const lx=d[0]*INV_PX,ly=Math.max(minY,d[1]*INV_PX),lz=d[2]*INV_PX*zScale;
    return setWorld(out,bx,by,bz,sy,cy,sc,lx,ly,lz);
  }

  // Project the authored socket through the discrete sprite view first.
  // The panel itself is vertical in the live camera, including its pitch
  // compensation. Apply this only to rendering, after combat has stepped.
  function alignPorts(w,dir,pitch,camera,panel){
    const pump=panel?.userData?.pump;
    if(pump){
      const m=camera.matrixWorld.elements;
      const unit=panel.material.uniforms.artScale.value*.022141;
      const k=unit*pump.mouthX,depth=pump.behind?-.46:.12;
      const cp=Math.hypot(m[8],m[10])||1;
      mouth.copy(panel.position);
      mouth.x+=(k*m[10]+depth*m[8])/cp;
      mouth.z+=(-k*m[8]+depth*m[10])/cp;
      mouth.y+=unit*pump.mouthHeight/Math.max(.5,cp);
      return;
    }
    if(!w||w.giant||(!w.far&&w.clock.move.effect!=='water'))return;
    const art=w.marching?marchArt:w.far?volleyArt:waterArt;
    const frame=w.marching?marchFrame(w.clock.time):w.far?w.pose-1:w.pose;
    const row=art.tips[frame];
    if(!row||w.far&&w.clock.time>=w.clock.move.release)return;
    const a=dir*Math.PI/4,p=art.angles[pitch]*Math.PI/180;
    const v=camera.matrixWorld.elements;
    const sin=v[8]/(Math.hypot(v[8],v[10])||1),cos=v[10]/(Math.hypot(v[8],v[10])||1);
    const comp=1/Math.max(.50,Math.sqrt(1-Math.min(.96,Math.max(0,v[9]))**2));
    const u=panel.material.uniforms,k=u.motionWeight.value;
    const sheet=w.marching?'march':w.far?'barrage':'water';
    const cell=u.index.value.y*u.index.value.z+u.index.value.x;
    const measured=w.pose||w.marching?muzzleCells[sheet][pitch][cell]:null;
    for(let i=0;i<2;i++){
      const [x,y,z]=row[i],depth=z*Math.cos(a)-x*Math.sin(a);
      const hole=measured?.[i];
      const px=hole?hole[0]+.5-u.cellSize.value.x/2:x*Math.cos(a)+z*Math.sin(a);
      const py=hole?u.cellSize.value.y-7-u.padding.value-hole[1]-.5:
        y*Math.cos(p)-depth*Math.sin(p)*(p<0?Math.min(1,y/155):1)+1;
      const lateral=(px+k.x*120+u.poseOffset.value.x)*.022141;
      const h=(py+k.y*136+u.poseOffset.value.y)*.022141*comp;
      const face=!hole&&depth<0?-.045:.07;
      ports[i].copy(panel.position);
      ports[i].x+=lateral*cos+face*sin;
      ports[i].z+=-lateral*sin+face*cos;
      ports[i].y+=h;
    }
  }

  function update(boss,w,time){
    if(!boss||!w){
      event='';
      trail.length=0;
      return;
    }
    const {time:t,move:m,phase}=w.clock;
    const sc=w.scale??1;
    let bx=boss.position.x,by=w.height??0,bz=boss.position.z;
    if(w.shell){
      shellAnchor(origin,w);
      bx=origin.x;bz=origin.z;
    }
    const sy=Math.sin(boss.yaw),cy=Math.cos(boss.yaw);

    // Default neutral world sockets (aligned to upright 2D Blastoise panel at z=0)
    setWorld(ports[0],bx,by,bz,sy,cy,sc,-1.55,3.30,0.45);
    setWorld(ports[1],bx,by,bz,sy,cy,sc, 1.55,3.30,0.45);
    setWorld(mouth,   bx,by,bz,sy,cy,sc, 0.00,2.85,0.68);
    setWorld(palm,    bx,by,bz,sy,cy,sc,-1.45,1.80,0.95);
    setWorld(claw,    bx,by,bz,sy,cy,sc, 1.45,1.80,0.95);
    setWorld(shoulder,bx,by,bz,sy,cy,sc,-1.05,2.20,0.65);
    setWorld(tail,    bx,by,bz,sy,cy,sc, 0.00,0.48,-1.55);
    setWorld(back,    bx,by,bz,sy,cy,sc, 0.00,2.10,-0.95);

    let next='';

    if(w.giant){
      const gs=sc*0.5; // 1.0 at full Gigantamax (scale=2)
      setWorld(mouth,   bx,by,bz,sy,cy,gs, 0.00,4.95, 2.35);
      setWorld(shoulder,bx,by,bz,sy,cy,gs,-1.85,4.25, 1.85);
      setWorld(tail,    bx,by,bz,sy,cy,gs, 0.00,1.15,-3.55);
      setWorld(back,    bx,by,bz,sy,cy,gs, 0.00,4.25,-2.55);
      if(w.ports?.length>=4){
        ports[0].copy(w.ports[2].tip);
        ports[1].copy(w.ports[3].tip);
      }else{
        setWorld(ports[0],bx,by,bz,sy,cy,gs,-1.72,5.80,-0.55);
        setWorld(ports[1],bx,by,bz,sy,cy,gs, 1.72,5.80,-0.55);
      }
      // Use the very same raised / driving / planted beat as the visible cel.
      const arm=armBeat(w);
      for(const side of [-1,1]){
        const hand=side>0?claw:palm;
        const active=arm&&(!arm.side||arm.side===side);
        const lift=active?arm.lift:0;
        setWorld(hand,bx,by,bz,sy,cy,gs,side*(2.25+.19*lift),3.1+2.69*lift,2.35-.60*lift);
        if(active&&m.id!=='fault'){
          const at=footprint(w,arm.i).position;
          if(!arm.side){at.x+=side*.9*cy;at.z-=side*.9*sy;}
          hand.lerp(at.setY(.46*gs),arm.drive);
          if(arm.dt>=-.16&&arm.dt<=.16)next=!arm.side?'hammer':side>0?'jab':'cross';
        }
      }
      if(m?.id==='march'&&t>=m.beats[4].at+.22&&t<m.beats[5].at+.55)
        setWorld(mouth,bx,by,bz,sy,cy,gs,0,2.85,3.55);
      if(w.boxing){
        for(const s of w.boxing.strikes){
          if(!['jab','cross','hook'].includes(s.event))continue;
          const d=Math.abs(t-s.at);
          if(d>.153)continue;
          const side=s.event==='cross'?-1:1;
          const hand=side>0?claw:palm;
          hand.lerp(setWorld(origin,bx,by,bz,sy,cy,gs,side*.88,1.05,3.45),1-(d/.153)**2);
          next=s.event;
        }
      }
    }else if(w.hydro||w.flood){
      const k=hydroFrame(w);
      if(k>=0){
        const row=hydroArt.tips[k];
        setDots(ports[0],bx,by,bz,sy,cy,sc,row[0],0.45,2.75);
        setDots(ports[1],bx,by,bz,sy,cy,sc,row[1],0.45,2.75);
        setDots(palm,    bx,by,bz,sy,cy,sc,row[4],0.55,1.10);
        // Keep mouth orb & pressure beam anchored squarely on the upright panel's mouth (+0.65m in front of panel)
        setWorld(mouth,bx,by,bz,sy,cy,sc,0,2.85,0.68);
      }
    }else if(w.surf){
      const k=surfFrame(w);
      if(k>=0){
        const row=surfArt.tips[k];
        setDots(ports[0],bx,by,bz,sy,cy,sc,row[0],0.45,2.65);
        setDots(ports[1],bx,by,bz,sy,cy,sc,row[1],0.45,2.65);
        setDots(palm,    bx,by,bz,sy,cy,sc,row[4],0.55,1.10);
        setWorld(mouth,bx,by,bz,sy,cy,sc,0,2.85,0.68);
      }
    }else if(w.boxing){
      const k=boxingFrame(w);
      if(k>=0){
        const row=boxingArt.tips[k];
        setDots(ports[0],bx,by,bz,sy,cy,sc,row[0]);
        setDots(ports[1],bx,by,bz,sy,cy,sc,row[1]);
        setDots(palm,    bx,by,bz,sy,cy,sc,row[4]);
        setDots(claw,    bx,by,bz,sy,cy,sc,row[5]);
        setDots(shoulder,bx,by,bz,sy,cy,sc,row[6]);
        setDots(tail,    bx,by,bz,sy,cy,sc,row[7]);
        setDots(back,    bx,by,bz,sy,cy,sc,row[8]);
        // Match active boxing strike event for 3D fist streaks
        for(const s of w.boxing.strikes){
          const age=t-s.at;
          if(age>=-.20&&age<.08){
            if(s.event==='jab'||s.event==='cross'||s.event==='hook'){next=s.event;break;}
          }
        }
      }
    }else if(w.iron){
      const k=ironFrame(w);
      if(k>=0){
        const row=ironArt.tips[k];
        setDots(ports[0],bx,by,bz,sy,cy,sc,row[0]);
        setDots(ports[1],bx,by,bz,sy,cy,sc,row[1]);
        setDots(palm,    bx,by,bz,sy,cy,sc,row[4]);
        setDots(back,    bx,by,bz,sy,cy,sc,row[5]);
        if(!m.counter&&t>=m.iron.slap-.22&&t<m.iron.slap+.08)next='slap';
      }
    }else if(w.shell){
      const pose=shellFrame(w,0);
      if(pose&&pose.index>=0){
        const row=shellArt.tips[pose.index];
        setDots(ports[0],bx,by,bz,sy,cy,sc,row[0]);
        setDots(ports[1],bx,by,bz,sy,cy,sc,row[1]);
        setDots(palm,    bx,by,bz,sy,cy,sc,row[4]);
        setDots(claw,    bx,by,bz,sy,cy,sc,row[4]);
        if(t>=m.release&&t<1.18)next='shell';
      }
    }else if(w.far){
      if(w.marching){
        const k=marchFrame(t);
        if(k>=0){
          const row=marchArt.tips[k];
          setDots(ports[0],bx,by,bz,sy,cy,sc,row[0]);
          setDots(ports[1],bx,by,bz,sy,cy,sc,row[1]);
        }
      }else if(w.pose>0&&w.pose<=volleyArt.tips.length){
        const row=volleyArt.tips[w.pose-1];
        setDots(ports[0],bx,by,bz,sy,cy,sc,row[0]);
        setDots(ports[1],bx,by,bz,sy,cy,sc,row[1]);
      }
      const hi=hammerFrame(w);
      if(hi>=0){
        setDots(palm,bx,by,bz,sy,cy,sc,hammerArt.tips[hi][0]);
        if(w.slamTime>=-.25&&w.slamTime<.06)next='hammer';
      }
      if(phase==='rush'||phase==='signal'){
        setWorld(shoulder,bx,by,bz,sy,cy,sc,-0.82,1.76,1.12);
      }
    }else if(w.pose>=0&&w.pose<waterArt.tips.length){
      const row=waterArt.tips[w.pose];
      setDots(ports[0],bx,by,bz,sy,cy,sc,row[0]);
      setDots(ports[1],bx,by,bz,sy,cy,sc,row[1]);
    }

    if(next!==event||time<(trail.at(-1)?.time??0))trail.length=0;
    event=next;
    if(!event)return;
    tip.copy(event==='cross'||event==='slap'||event==='hammer'?palm:claw);
    while(trail.length&&(time-trail[0].time>.095||trail.length>=36))trail.shift();
    if(time!==trail.at(-1)?.time)trail.push({time,p:tip.clone()});
  }

  return {
    tip,fx,ports,mouth,palm,claw,tail,shoulder,back,
    streak:()=>fx?.streak(trail),
    get event(){return event;},
    update,alignPorts
  };
}
