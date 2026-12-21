import {evasionCrouch} from './evasion-pose.js';
import {rollHeight,sheetRoll} from './movement.js';
import {Vector3} from 'three';
import {fourthLanding} from './animation.js';
import {pilot} from './attacks.js';

// Distances come from the same rig file as the gait samples. The game owns
// steering, hit timing and vertical displacement, even during a somersault.
const wrap=x=>x-Math.floor(x);
const ramp=x=>Math.max(0,Math.min(1,x));
const ease=x=>ramp(x)**2*(3-2*ramp(x));

// Individual clips have ground clearance baked in. Interpolating local
// rotations from two different stances can still send a pad below zero.
export function pawClearance(scene,mesh){
  const {skinIndex,position}=mesh.geometry.attributes;
  const paws=mesh.skeleton.bones.map(b=>b.name.startsWith('Paw'));
  const pads=[],point=new Vector3();
  for(let i=0;i<position.count;i++){
    if(paws[skinIndex.getX(i)]||paws[skinIndex.getY(i)])pads.push(i);
  }
  return layers=>{
    if(layers.length<2)return 0;
    scene.updateMatrixWorld(true);
    let bottom=0;
    for(const i of pads)bottom=Math.min(bottom,mesh.getVertexPosition(i,point).y);
    return -bottom;
  };
}

// A drawing lasts for its entire exposure. Interpolate the rig through
// exposure centres, pinning impact, hold and release to controller time.
function exposure(track,u){
  const ms=u*track.duration;
  let x=0,y=0;
  for(let i=1;i<track.ms.length;i++){
    const next=track.ends[i-1];
    const pin=i===track.hit||track===pilot.atk4&&i>=22;
    const centre=next+(pin?0:track.ms[i]*.5);
    if(ms<=centre){
      const phase=(ms-x)/(centre-x);
      // A held drawing can settle. The fast cuts keep a continuous speed.
      const settle=ease((centre-x-18)/24);
      return (y+(next-y)*(phase+settle*(ease(phase)-phase)))/track.duration;
    }
    x=centre;y=next;
  }
  return 1-(1-u)*(track.duration-y)/(track.duration-x);
}

// Match the cut points of the original drawings, keeping the sub-frame
// portion for continuous skinning. Delaying a follow-up must not rewind
// the end of the airborne strike or trigger a second landing.
export function combatPose(player,state){
  const name=state?.motion?.clip;
  if(name==='charge'){
    const {charging,chargeTime:t,release}=player.combat;
    const u=!charging?14+(.18-release)/.045:
      t<.2?t/.05:4+((t-.2)*15+(t-.2)**2*.58)%10;
    const a=Math.floor(u),v=u-a;
    return [[name,ramp((a-1+ease(v+.5)+ease(v-.5))/18),1]];
  }
  if(name==='atk4'){
    const {fallStart,contact}=fourthLanding;
    const track=pilot.atk4,hold=track.ends[21]/track.duration,land=track.ends[24]/track.duration;
    const left=player.comboWindow;
    const u=player.atk?Math.min(hold,player.atkT):left>contact?
      hold+(land-hold)*ramp((fallStart-left)/(fallStart-contact)):land+(1-land)*ramp(1-left/contact);
    return [[name,exposure(track,u),1]];
  }
  if(/^(atk|heavy)[1-5]$/.test(name))return [[name,exposure(pilot[name]??pilot.atk_heavy,player.atkT),1]];
}

export function movementPose(player,t,continuing,state){
  const attack=combatPose(player,state);
  if(attack)return attack;
  const run=ease(player.runBlend);
  // The moving part of the sheet begins AFTER crouching. Evaluate the
  // rig at the centre of an exposure instead of running one drawing ahead.
  const travel=state?.motion?.travel;
  const phase=travel==null?null:wrap((travel-1.5/26)/3)*3;
  const step=phase==null?wrap(player.step/(2*Math.PI)):wrap(.11+phase);
  const cel=phase==null?undefined:6+phase*26/3;
  if(player.guardWeight){
    const up=player.guardWeight;
    const moving=player.speed*(1-up);
    const bridge=2*up*moving;
    const gait=moving*(1-up);
    // Sample the authored crouch in both directions while the walk clock runs.
    return [['Idle',wrap(t*24.003/56),1-gait-bridge],
      ['Down',1-up,bridge],['Walk',step,gait*(1-run),cel],
      ['Run',step,gait*run,cel]].filter(a=>a[2]>0);
  }
  if(player.strafe&&player.roll&&!sheetRoll(player))return [['Down',evasionCrouch(player,continuing),1]];
  if(player.roll>0){
    const u=player.roll;
    const low=player.rollStartSpeed+(Number(!!continuing)-player.rollStartSpeed)*ease((u-.38)/.14);
    // Gather from the current stride and open back up to that same phase.
    // Both roll clips have the same pivot throughout the turn.
    const gait=low*(1-ease(u/.14)*ease((1-u)/.16));
    const frame=ramp((26*u-.5)/25);
    return [['Roll',frame,1-low],['RollLow',frame,low-gait],['Walk',step,gait*(1-run)],
      ['Run',step,gait*run]].filter(a=>a[2]>0);
  }
  if(player.stance===0)return [['Idle',wrap(((player.afterFifth??t)*24.003-.5)/56),1]];
  const k=player.stance,gait=ease((k-.65)/.35);
  const stopping=state?.motion?.clip==='run'&&state.motion.index>=32;
  const u=stopping?k:ramp((k*6-.5)/5);
  return [['Down',u,1-gait,stopping?37-5*u:5*u],
    ['Walk',step,gait*(1-run),cel],['Run',step,gait*run,cel]].filter(a=>a[2]>0);
}

// The source has three different strides. Keep the original stance clock,
// including backwards travel, but select the corresponding surface sample.
// At action boundaries carry the outgoing local transforms briefly through
// the mix. No change to player time, root travel, impact or hold duration.
export function poseSequence(){
  let cycle=0,prior,last,source,at=0,previous;
  const combat=name=>/^(atk|heavy|charge)/.test(name);
  return (layers,time)=>{
    const dt=time-last;
    const reset=last==null||dt<0||dt>.125;
    const run=layers.find(([name])=>name==='Run');
    if(reset||!run)cycle=0;
    if(run&&run[3]==null){
      const phase=wrap(run[1]-.11);
      if(!reset&&prior!=null)cycle=(cycle+Math.round(prior-phase)+3)%3;
      prior=phase;
      run[3]=6+(cycle+phase)*26/3;
    }else prior=null;
    const mode=layers[0][0];
    if(reset)source=null;
    else if(mode!==previous[0][0]&&(combat(mode)||combat(previous[0][0]))){
      at=last;
      source=previous;
    }
    previous=layers;
    last=time;
    if(!source)return layers;
    const blend=ease((time-at)/(/^atk[1-4]$/.test(mode)?.042:.065));
    if(blend>=1||layers.some(([name])=>source.some(([id])=>id===name))){
      source=null;
      return layers;
    }
    const fade=(list,factor)=>list.map(([name,u,w,i])=>[name,u,w*factor,i]);
    return [...fade(layers,blend),...fade(source,1-blend)];
  };
}

// Rotate the render targets themselves, so the descending strike leaves
// a short history of real model poses at their previous world positions.
export function diveHistory(targets){
  const trail=[],pool=[];
  let previous;
  return (player,enabled)=>{
    const {duration,push,impact}=pilot.atk5;
    const active=enabled&&player.atkT>=push[0]&&player.atkT<impact;
    const ms=player.atkT*duration;
    if(!active||ms<previous?.ms){
      while(trail.length)pool.push(trail.pop().frame);
      previous=null;
      if(!active)return trail;
    }
    if(previous&&ms-previous.ms>=23){
      if(trail.length===3)pool.push(trail.pop().frame);
      trail.unshift({...previous,frame:targets[0]});
      targets[0]=pool.pop();
      previous=null;
    }
    previous??={pos:new Vector3(),ms};
    previous.pos.copy(player.position).setY(player.height);
    return trail;
  };
}

// Loop in place for inspecting the silhouette, including in three-view mode.
// Any actual movement or dodge gives the controls back to the player.
export function motionDemo(kind,time,strides){
  let t=time;
  const walkRate=(strides.pace?.walk??2.55)/strides.walk;
  const runRate=(strides.pace?.run??4.75)/strides.run;
  if(kind==='gaits'){
    t%=6.4;
    if(t<.5||t>=5.95)return {motion:'idle',layers:[['Idle',0,1]]};
    if(t<.66||t>=4.5&&t<4.66){
      const u=t<.66?(t-.5)/.16:(4.66-t)/.16;
      return {motion:'walk',layers:[['Down',u,1]]};
    }
    if(t<4.5){
      t-=.66;
      const x=ramp((t-1.8)/.2),u=ease(x);
      const elapsed=.2*x**3*(1-.5*x)+Math.max(0,t-2);
      const step=wrap(t*walkRate+elapsed*(runRate-walkRate));
      const amount=ease(t/.10)*ease((3.84-t)/.11);
      return {motion:u<.5?'walk':'run',layers:[['Down',1,1-amount],['Walk',step,(1-u)*amount],['Run',step,u*amount]].filter(a=>a[2]>0)};
    }
    kind='roll';t-=4.66;
  }
  if(kind==='roll'){
    const u=t%1.29;
    if(u<.21||u>=.675)return {motion:'idle',layers:[['Idle',0,1]]};
    const x=(u-.21)/.465;
    const pose={roll:x,rollStartSpeed:0,strafe:true,strides,runBlend:0,step:0};
    if(sheetRoll(pose))return {motion:'roll',height:rollHeight(x),layers:movementPose(pose,t,false)};
    return {motion:'roll',height:0,pose,layers:[['Down',evasionCrouch(pose,false),1]]};
  }
  const run=kind==='run',step=wrap(t*(run?runRate:walkRate));
  return {motion:kind,layers:[[run?'Run':'Walk',step,1]]};
}
