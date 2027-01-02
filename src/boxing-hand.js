import {Vector3} from 'three';
import {ice,gold,streak,star} from './pixel-stage.js';

function handEffects(stage){
  return {
    streak(trail){
      for(let i=1;i<trail.length;i++){
        const u=i/trail.length;
        for(const offset of [-.055,0,.055]){
          const a=trail[i-1].p,b=trail[i].p;
          const start=stage.project(a,a.y+offset*(u-.1)),end=stage.project(b,b.y+offset*u);
          streak(stage.over(end.depth),start,end,Math.max(.6,end.scale*u*(offset?.026:.084)),ice);
        }
      }
    },
    spark(p,yaw,u){
      if(u>=.58)return;
      const c=Math.cos(yaw),s=Math.sin(yaw),at=stage.project(p);
      if(at.depth<=.4)return;
      stage.emit?.(p,'parry',1.32*(1-u/.58)**2,2.3);
      if(u<.22)star(stage.skin(at),at.x,at.y,.24*at.scale*(1-u/.22),gold[7]);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,r=(i%2?.43:.65)*(.6+1.5*u);
        const tip=d=>{
          const x=Math.cos(a)*r*d,z=(i%3-1)*.24*d;
          return stage.project({x:p.x+c*x+s*z,y:p.y+Math.sin(a)*r*d,z:p.z+c*z-s*x});
        };
        const b=tip(1);
        streak(stage.over(b.depth),tip(u*1.72),b,Math.max(.65,b.scale*.058),i%3?ice:gold);
      }
    }
  };
}

// Find three spread samples across each claw cluster on the supplied game skin.
// getVertexPosition() includes the same morph and bone weights as the visible hand.
function fistSamples(mesh,side){
  const pos=mesh.geometry.attributes.position,ids=[];
  for(let i=0;i<pos.count;i++){
    if(side*pos.getX(i)>.31&&pos.getY(i)>.36&&pos.getY(i)<.52&&
      pos.getZ(i)>(side>0?.29:.36))ids.push(i);
  }
  ids.sort((a,b)=>pos.getX(a)-pos.getX(b));
  return [.15,.5,.85].map(f=>ids[Math.floor(ids.length*f)]);
}

export function trackPunch(mesh,group,stage){
  const fx=stage?handEffects(stage):null;
  const left=fistSamples(mesh,1),right=fistSamples(mesh,-1);
  const pos=mesh.geometry.attributes.position;
  function cluster(test){
    const ids=[];
    for(let i=0;i<pos.count;i++)if(test(pos.getX(i),pos.getY(i),pos.getZ(i)))ids.push(i);
    return Array.from({length:9},(_,i)=>ids[Math.floor((i+.5)*ids.length/9)]);
  }
  // Sample the forward lip in bind space. A cut along Z alone puts the
  // origin on the inner wall when the two cannons swivel to converge.
  const guns=[-1,1].map(side=>cluster((x,y,z)=>x*side>.35&&y>.79&&z>.04&&
    .61*side*x+.46*y+.62*z>.744));
  const jaw=cluster((x,y,z)=>y>.68&&z>.31&&Math.abs(x)<.15);
  // Sample actual patches of the moving game mesh. In particular, the tail
  // sweeps behind the body before crossing the player's azimuth.
  const tailTip=cluster((x,y,z)=>z<-.52);
  const upperArm=cluster((x,y,z)=>x<-.28&&y>.56&&y<.64&&z>.14);
  const plates=cluster((x,y,z)=>z<-.38&&y>.37&&y<.56);
  const tail=new Vector3(),shoulder=new Vector3(),back=new Vector3();
  const ports=[new Vector3(),new Vector3()],mouth=new Vector3(),palm=new Vector3(),claw=new Vector3();
  function sample(ids,v){
    v.setScalar(0);
    for(const i of ids)v.add(mesh.getVertexPosition(i,point));
    return v.divideScalar(ids.length).applyMatrix4(mesh.matrixWorld);
  }
  const point=new Vector3(),tip=new Vector3(),trail=[];
  let event='';
  return {tip,fx,ports,mouth,palm,claw,tail,shoulder,back,streak:()=>fx?.streak(trail),get event(){return event;},update({clip,u},time,giant=null){
    const next=clip==='iron_bash_slap'&&u>.5?'slap':clip==='shell_01_sweep_retract'?'shell':
      clip==='hammer_slam'&&u>.45&&u<.67?'hammer':clip==='boxing_jab'?'jab':clip==='boxing_cross'?'cross':
      clip==='boxing_spin_combo'&&u>.27&&u<.49?'hook':'';
    if(next!==event||time<(trail.at(-1)?.time??0))trail.length=0;
    event=next;
    if(!clip)return;
    group.updateMatrixWorld(true);
    if(giant){
      const {arms,tail:base,trunk}=giant.userData.joints;
      mouth.set(0,-.038,.123).applyMatrix4(giant.userData.joints.head.matrixWorld);
      palm.set(-.159,-.156,.187).applyMatrix4(arms[0].matrixWorld);
      claw.set(.159,-.156,.187).applyMatrix4(arms[1].matrixWorld);
      shoulder.set(-.08,-.009,.041).applyMatrix4(arms[0].matrixWorld);
      tail.set(0,-.065,-.196).applyMatrix4(base.matrixWorld);
      back.set(0,.20,-.273).applyMatrix4(trunk.matrixWorld);
    }else{
      if(clip==='boxing_spin_combo'||clip==='boxing_low_tail'||clip==='boxing_roll')sample(tailTip,tail);
      if(clip==='boxing_spin_combo'||clip==='barrage_shoulder')sample(upperArm,shoulder);
      if(clip==='iron_bash_slap'||clip==='boxing_roll')sample(plates,back);
      if(/^(water_|hydro_|barrage_|shell_|surf_)/.test(clip)){
        guns.forEach((ids,i)=>sample(ids,ports[i]));
        sample(jaw,mouth);
      }
      if(/^(hammer_|iron_|shell_|boxing_)/.test(clip)){
        sample(right,palm);
        sample(left,claw);
      }
    }
    (giant??mesh).userData.lip?.(mouth);
    if(!event)return;
    tip.copy(event==='cross'||event==='slap'||event==='hammer'?palm:claw);
    while(trail.length&&(time-trail[0].time>.095||trail.length>=36))trail.shift();
    if(time!==trail.at(-1)?.time)trail.push({time,p:tip.clone()});
  }};
}
