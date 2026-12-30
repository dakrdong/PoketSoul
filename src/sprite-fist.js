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
      // Track raised/slamming fists for Gigantamax Gauntlet & March!
      let rX=-2.25,rY=3.10,rZ=2.35, lX=2.25,lY=3.10,lZ=2.35;
      if(m?.fortress&&w.fort){
        const b=m.beats;
        if(m.id==='gauntlet'){
          if(t<b[0].at-.06){lX=2.45;lY=5.55;lZ=1.75;rX=-2.35;rY=4.85;rZ=1.85;}
          else if(t<b[0].at+.22){lX=1.45;lY=0.75;lZ=3.35;next='jab';}
          else if(t<b[1].at-.06){rX=-2.45;rY=5.55;rZ=1.75;lX=2.35;lY=4.85;lZ=1.85;}
          else if(t<b[1].at+.22){rX=-1.45;rY=0.75;rZ=3.35;next='cross';}
          else if(t<b[2].at-.06){lX=2.25;lY=5.90;lZ=1.65;rX=-2.25;rY=5.90;rZ=1.65;}
          else if(t<m.recover-.45){lX=1.35;lY=0.65;lZ=3.45;rX=-1.35;rY=0.65;rZ=3.45;next='hammer';}
        }else if(m.id==='march'){
          if(t>=b[3].at+.22&&t<b[4].at-.06){lX=2.45;lY=5.55;lZ=1.75;}
          else if(t>=b[4].at-.06&&t<b[4].at+.22){lX=1.45;lY=0.80;lZ=3.35;next='jab';}
          else if(t>=b[4].at+.22&&t<b[5].at+.55){setWorld(mouth,bx,by,bz,sy,cy,gs,0,2.85,3.55);}
        }
      }
      setWorld(palm,bx,by,bz,sy,cy,gs,rX,rY,rZ);
      setWorld(claw,bx,by,bz,sy,cy,gs,lX,lY,lZ);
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
    }else if(w.barrage){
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
    update
  };
}
