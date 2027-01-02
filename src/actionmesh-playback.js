import {MathUtils,Quaternion,Vector3} from 'three';
import {weightLayer} from './pose-weight.js';
import {recoilPatches} from './hit-recoil.js';
import {createPoseTicker} from './world3d.js';
import {bossScale,cannonRig,windHammer} from './turtle-aim.js';

// Both packed rigs are flat sets of surface joints. Each clip contains one
// local translation and one quaternion per joint. Use Three's own GLTF track
// interpolants, then blend from the pose that was actually on screen.
export function createPosePlayer(scene,mesh,animations,style){
  const bones=mesh.skeleton.bones;
  const byName=new Map(bones.map(b=>[b.name,b]));
  const clips=new Map(animations.map(clip=>[clip.name,clip]));
  const samples=new Map();
  const tick=createPoseTicker();
  const source=bones.map(()=>({p:new Vector3(),q:new Quaternion()}));
  const p=new Vector3(),q=new Quaternion();
  let active=null,start=0,duration=0,lastTime=null;

  // The flat surface rig has no arm chain. Weight each patch from its
  // bind-space position, rotating the trunk as one piece while feet stay put.
  const bind=clips.has('iron_bash_slap')?mesh.skeleton.boneInverses.map(m=>
    new Vector3().setFromMatrixPosition(m.clone().invert())):null;
  const act=weightLayer(mesh,!!bind);
  const aimCannons=bind&&cannonRig(mesh,bind);
  const bend=new Quaternion(),axisX=new Vector3(1,0,0),pivot=new Vector3(0,.32,0);
  function aimContact({clip,u,nearTarget}){
    const pulse=(peak,before,after)=>MathUtils.smoothstep(u,peak-before,peak)*
      (1-MathUtils.smoothstep(u,peak,peak+after));
    const slap=clip==='iron_bash_slap'?pulse(.69,.155,.17):0;
    const hammer=clip==='hammer_slam'?pulse(.66,.18,.19):0;
    const hook=clip==='boxing_spin_combo'?pulse(.40,.09,.095):0;
    const shoulder=clip==='boxing_spin_combo'?pulse(.20,.09,.10):0;
    const sweep=clip==='shell_01_sweep_retract'?pulse(.48,.29,.22):0;
    const dive=clip==='shell_04_dive_slam'?pulse(.40,.17,.26):0;
    const jab=nearTarget&&clip==='boxing_jab'?pulse(12/17,.13,.12):0;
    const cross=nearTarget&&clip==='boxing_cross'?pulse(6/11,.16,.18):0;
    // Short opponents meet the forearm earlier. Limit the follow-through
    // without moving the feet, retargeting a dodge, or changing attack time.
    const shorten=MathUtils.clamp((cross?2.70:2.52)-(nearTarget??3),0,.62);
    if(!(slap||hammer||hook||shoulder||sweep||dive||jab||cross))return;
    for(let i=1;i<bones.length;i++){
      const {x,y,z}=bind[i],bone=bones[i];
      const upper=MathUtils.smoothstep(y,.19,.45);
      const arm=upper*MathUtils.smoothstep(Math.abs(x),.225,.36)*
        MathUtils.smoothstep(z,.02,.245)*(1-MathUtils.smoothstep(y,.57,.74));
      const pitch=upper*(slap*.53+sweep*.33+shoulder*.14);
      if(pitch){
        bend.setFromAxisAngle(axisX,pitch);
        bone.position.sub(pivot).applyQuaternion(bend).add(pivot);
        bone.quaternion.premultiply(bend);
      }
      const punch=x<0?cross:jab;
      if(punch){
        bone.position.y-=arm*punch*.073;
        bone.position.z-=arm*punch*shorten/3.986;
      }
      if(x<0){
        bone.position.x+=arm*hammer*.096;
        bone.position.y-=arm*(hammer*.078+slap*.13+shoulder*.10);
        bone.position.z+=arm*(hammer*.214+dive*.073);
      }else{
        bone.position.y-=arm*(hook*.108+sweep*.133);
        bone.position.z+=arm*sweep*.114;
      }
    }
  }

  // The supplied skin has no neck node. Treat the facial patches as a
  // rigid group, fading the rotation into the collar in bind space. Work
  // on a newly sampled pose so head tracking never accumulates drift.
  const neck=new Vector3(),up=new Vector3(),forward=new Vector3(),look=new Quaternion();
  const nod=new Quaternion(),right=new Vector3();
  const skull=bind?.map(({x,y,z},i)=>({i,weight:
    MathUtils.smoothstep(y,.636,.748)*MathUtils.smoothstep(z,.064,.155)*
    (1-MathUtils.smoothstep(Math.abs(x),.175,.237))})).filter(b=>b.weight>0);
  const landmark=bind?.reduce((best,v,i)=>v.z>bind[best].z&&v.y>.78?i:best,0);
  function faceTarget({lookYaw,lookDown=0,lookAt,clip}){
    if(lookYaw==null||!skull)return;
    const anchor=bones[landmark];
    neck.set(0,.754,.205).sub(bind[landmark]).applyQuaternion(anchor.quaternion).add(anchor.position);
    up.set(0,1,0).applyQuaternion(anchor.quaternion);
    if(up.y<.45)return;
    // The guard, jabs and walk each have an authored turn inside the clip.
    // Solve against the sampled nose, not the shell's world heading.
    forward.set(0,0,1).applyQuaternion(anchor.quaternion);
    right.set(1,0,0).applyQuaternion(anchor.quaternion);
    const relaxed=clip==='idle'||clip==='walk';
    const limit=relaxed?.87:.61;
    const delta=lookYaw-Math.atan2(forward.x,forward.z);
    const error=Math.atan2(Math.sin(delta),Math.cos(delta));
    const fade=1-MathUtils.smoothstep(Math.abs(error),2.55,Math.PI);
    const turn=MathUtils.clamp(error,-limit,limit)*MathUtils.smoothstep(up.y,.45,.87)*fade;
    // The head drops over a metre between idle and a braced shot. Solve
    // elevation after the clip, including the pitch already in the take.
    if(lookAt){
      const gap=Math.hypot(lookAt.x-neck.x*bossScale,lookAt.z-neck.z*bossScale);
      const goal=Math.atan2(neck.y*bossScale-lookAt.y,Math.max(2.05,gap));
      const current=Math.atan2(-forward.y,Math.hypot(forward.x,forward.z));
      const desired=MathUtils.clamp(goal*.86,-.48,.63);
      lookDown=MathUtils.clamp(desired-current,-.42,relaxed?.68:.56)*fade*
        MathUtils.smoothstep(up.y,.45,.82);
    }
    for(const {i,weight} of skull){
      const b=bones[i];
      look.setFromAxisAngle(up,turn*weight);
      if(lookDown)look.multiply(nod.setFromAxisAngle(right,lookDown*weight));
      b.position.sub(neck).applyQuaternion(look).add(neck);
      b.quaternion.premultiply(look);
    }
  }

  function sample({clip,u},weight=1){
    if(weight<=0)return;
    const animation=clips.get(clip);
    let tracks=samples.get(clip);
    if(!tracks){
      tracks=animation.tracks.map(track=>{
        const [name,property]=track.name.split('.');
        const bone=byName.get(name);
        return {value:bone[property],interpolant:track.createInterpolant(),rotation:property==='quaternion'};
      });
      samples.set(clip,tracks);
    }
    const time=MathUtils.clamp(u,0,1)*animation.duration;
    for(const {value,interpolant,rotation} of tracks){
      const a=interpolant.evaluate(time);
      if(weight>=1)value.fromArray(a);
      else if(rotation)value.slerp(q.fromArray(a),weight);
      else value.lerp(p.fromArray(a),weight);
    }
  }

  const from=new Vector3(),to=new Vector3(),center=new Vector3();
  const delta=new Quaternion(),turn=new Quaternion(),undo=new Quaternion();
  const axis=new Vector3();
  let previousTurn=null;
  function blendPose(old){
    // The flat rig has no pelvis parent. Estimate a common rotation from
    // local patch frames so a half-turn never lerps through the torso.
    from.setScalar(0);
    to.setScalar(0);
    turn.set(0,0,0,0);
    for(let i=1;i<bones.length;i++){
      from.add(source[i].p);
      to.add(bones[i].position);
      delta.copy(source[i].q).multiply(q.copy(bones[i].quaternion).invert());
      const s=turn.dot(delta)<0?-1:1;
      turn.set(turn.x+s*delta.x,turn.y+s*delta.y,turn.z+s*delta.z,turn.w+s*delta.w);
    }
    from.divideScalar(bones.length-1);
    to.divideScalar(bones.length-1);
    center.lerpVectors(to,from,old);
    turn.normalize();
    // Keep the same arc if a moving target crosses 180° during a cancel.
    if((previousTurn?turn.dot(previousTurn):turn.w)<0)turn.set(-turn.x,-turn.y,-turn.z,-turn.w);
    (previousTurn??=new Quaternion()).copy(turn);
    undo.copy(turn).invert();
    axis.set(turn.x,turn.y,turn.z);
    const angle=2*Math.atan2(axis.length(),turn.w);
    turn.setFromAxisAngle(axis.normalize(),angle*old);
    for(let i=1;i<bones.length;i++){
      const bone=bones[i];
      p.copy(source[i].p).sub(from).applyQuaternion(undo);
      bone.position.sub(to).lerp(p,old).applyQuaternion(turn).add(center);
      q.multiplyQuaternions(undo,source[i].q);
      bone.quaternion.slerp(q,old).premultiply(turn);
    }
  }

  function applyPose(pose,t,contact=false){
    const key=pose.group??pose.clip;
    // t is game time. Slow motion should expose more intermediate poses,
    // not turn a 20 fps drawing cadence into a 5 fps slideshow at 0.25x.
    const rate=Math.min(1,style.timeScale??1);
    if(!tick(t/rate,style.animFps??60,contact?key+'-contact':key))return;
    if(active!==key){
      // A second cancel during a crossfade must not resurrect the previous
      // clip's unblended frame. The first sample also works in stepped mode.
      duration=active===null?0:(pose.blend??.08);
      start=t-MathUtils.clamp(t-lastTime,0,duration*.4);
      active=key;
      previousTurn=null;
      for(let i=0;i<bones.length;i++){
        source[i].p.copy(bones[i].position);
        source[i].q.copy(bones[i].quaternion);
      }
    }
    lastTime=t;
    sample(pose);
    if(bind&&pose.clip==='hammer_slam')windHammer(bones,bind,pose.u);
    if(bind)aimContact(pose);
    if(pose.layers)for(const layer of pose.layers)sample(layer,layer.weight);
    if(bind&&pose.rest){
      for(let i=1;i<bones.length;i++){
        bones[i].position.lerp(bind[i],pose.rest);
        bones[i].quaternion.slerp(q.identity(),pose.rest);
      }
    }
    if(pose.accent)act(pose,t);
    faceTarget(pose);
    aimCannons?.(pose.cannons);
    if(duration>0 && t-start<duration){
      const old=1-MathUtils.smoothstep(t-start,0,duration);
      blendPose(old);
    }else duration=0;
    recoilPatches(bones,pose.hit);
    scene.updateMatrixWorld(true);
  }
  return {
    applyPose,hasClip:name=>clips.has(name),
    blending:pose=>duration>0||active!==(pose.group??pose.clip),
  };
}

// Walk and sprint share a distance clock. At takeoff and braking the crouch
// owns the pose near standing, then yields to the moving paws without a cut.
export function groundGait(player){
  const step=player.step/(2*Math.PI);
  const strafe=player.strafing&&!player.runningForward;
  if(strafe&&Math.abs(player.gaitSide)>.45){
    return {clip:player.gaitSide>0?'sideLeft':'sideRight',u:step,blend:.10};
  }
  const reverse=strafe&&player.gaitForward<-.35;
  const run=MathUtils.smoothstep(player.runBlend,0,1);
  const pose=reverse?{clip:'reverse',u:1-step}:
    run===1?{clip:'run',u:step}:{clip:'walk',u:step};
  pose.group=reverse?'reverse':'forward';
  pose.blend=.085;
  const weight=1-MathUtils.smoothstep(player.stance,.48,1);
  if(weight===1)return {...pose,clip:'crouchDown',u:player.stance/.76};
  if(!reverse&&run>0&&run<1)pose.layers=[{clip:'run',u:step,weight:run}];
  if(weight>0)(pose.layers??=[]).push({clip:'crouchDown',u:Math.min(1,player.stance/.76),weight});
  return pose;
}
