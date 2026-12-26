import {MathUtils,Quaternion,Vector3} from 'three';
import {createPoseTicker} from './world3d.js';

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
    if(pose.layers)for(const layer of pose.layers)sample(layer,layer.weight);
    if(duration>0 && t-start<duration){
      const old=1-MathUtils.smoothstep(t-start,0,duration);
      blendPose(old);
    }else duration=0;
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
