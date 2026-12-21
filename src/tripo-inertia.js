// Short residuals in local bone space (D. Bollo, GDC 2018, slides 36–44).
// The mixer keeps absolute control of the pivot, body, feet and contact times.
import {Quaternion,Vector3} from 'three';

// Quintic with zero final value, velocity and acceleration. Shorten the
// interval for fast approaches, and suppress a velocity away from the goal.
export function decay(elapsed,duration,speed){
  const span=speed<0?Math.min(duration,-5/speed):duration;
  const u=Math.min(1,elapsed/span),v=Math.min(0,speed*span),a=Math.max(0,-8*v-20);
  return (1-u)**3*(1+(3+v)*u+(6+3*v+.5*a)*u*u);
}
function logRotation(out,from,to,scratch){
  scratch.copy(to).invert().premultiply(from);
  const {x,y,z,w}=scratch,s=Math.hypot(x,y,z);
  return out.set(x,y,z).multiplyScalar(s<1e-8?0:2*Math.atan2(s,Math.abs(w))/s*(w<0?-1:1));
}
function residual(offset,velocity,limit){
  const rate=velocity.dot(offset)/Math.max(1e-10,offset.lengthSq());
  offset.clampLength(0,limit);
  return rate;
}
function follow(bone,duration,reach){
  const pos=new Vector3(),rot=new Quaternion(),prev=new Vector3(),prevQ=new Quaternion();
  const offset=new Vector3(),angle=new Vector3(),axis=new Vector3(),correction=new Quaternion();
  const velocity=new Vector3(),omega=new Vector3();
  let age=Infinity,linear=0,angular=0;
  function apply(dt,change,reset){
    pos.copy(bone.position);
    rot.copy(bone.quaternion);
    if(reset)age=Infinity;
    else if(change){
      linear=residual(offset.subVectors(prev,pos),velocity,reach);
      angular=residual(logRotation(angle,prevQ,rot,correction),omega,.17);
      axis.copy(angle).normalize();
      age=0;
    }
    age+=dt;
    if(age<duration){
      bone.position.addScaledVector(offset,decay(age,duration,linear));
      correction.setFromAxisAngle(axis,angle.length()*decay(age,duration,angular));
      bone.quaternion.premultiply(correction);
    }
    if(dt>0||reset){
      const rate=reset?0:1/dt;
      velocity.subVectors(bone.position,prev).multiplyScalar(rate);
      logRotation(omega,bone.quaternion,prevQ,correction).multiplyScalar(rate);
      prev.copy(bone.position);
      prevQ.copy(bone.quaternion);
    }
  }
  // Three can skip writes on unchanged tracks. Never leak a correction
  // into the next sampled pose or into a second camera's base rotation.
  function restore(){
    bone.position.copy(pos);
    bone.quaternion.copy(rot);
  }
  return {apply,restore};
}
export function tripoInertia(scene,units){
  const tracks=[['Head',.080,3],['EarL',.105,0],['EarR',.105,0],['Tail',.115,0]]
    .map(([name,duration,reach])=>follow(scene.getObjectByName(name),duration,reach/units));
  let lastTime,lastMode;
  return {
    apply(time,layers){
      const mode=layers.reduce((a,b)=>a[2]>=b[2]?a:b)[0].replace('RollLow','Roll');
      const dt=time-(lastTime??time),reset=lastTime==null||dt<0||dt>.125;
      for(const t of tracks)t.apply(dt,mode!==lastMode,reset);
      lastTime=time;
      lastMode=mode;
    },
    restore(){for(const t of tracks)t.restore()}
  };
}
