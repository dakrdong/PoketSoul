// Motion for the second sheet. Units match the 178-unit bind sculpt.
// The floor is Y=0 and travel is +Z. All four trajectories are in the
// moving character's space, independent of the tilt of its spine.
import {Euler,MathUtils,Quaternion,Vector3,Matrix4} from 'three';
import {joints as baseRig,units} from './motion.mjs';
import {strikes,strikePose,takes} from './strike.mjs';
import {sheetPace,sheetStrides} from '../../src/movement.js';
import {support} from '../../src/tripo-gait.js';
const {lerp:mix,smoothstep:smooth,clamp}=MathUtils;
const {sin,cos,PI}=Math,turn=PI*2;
const v=(...a)=>new Vector3(...a);
const q=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*PI/180,y*PI/180,z*PI/180));
const scalar=x=>v(x,x,x);
const cycle=x=>x-Math.floor(x);
const pulse=(x,a,b,c,d)=>smooth(x,a,b)*(1-smooth(x,c,d));
const down=v(0,-1,0);
const aim=(a,b)=>new Quaternion().setFromUnitVectors(down,b.clone().sub(a).normalize());
// Anchor the fitted tail at the middle of the first visible brown segment.
// Its inherited pivot lies at the inner edge of the original socket.
const tailBind=v(-22,29,-40);
const tipOffset=v(...baseRig.find(([id])=>id==='TailTip')[2]).sub(tailBind);
// Keep the wide blade outside the pelvis during a roll. Steer its long
// axis in world space and bank the flat side towards the ground on contact.
function bladeFrame(axis,normal){
  const y=axis.normalize(),x=v().crossVectors(y,normal).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,v().crossVectors(x,y)));
}
const bladeRest=bladeFrame(v(-33,73,-18),v(-.5,0,.866)).invert();
function sweepBlade(u,spin,rotation){
  const weight=pulse(u,.40,.51,.72,.825);
  if(!weight)return;
  const t=25*u;
  const yaw=curve(t,[[9,-22],[13,-19],[14,-22,-9],[16,-92,-45],[18,-165,-15],[20,-159]])*PI/180;
  const rise=curve(t,[[9,1.3],[12,.83,-.43],[14,-.10],[15.6,.30],[16.25,.30],[18,-.31],[20,.50]]);
  const bank=pulse(t,12,15.4,16.6,19.3)*PI*.5;
  const axis=v(sin(yaw),rise,cos(yaw)).normalize();
  const normal=v(-cos(yaw),0,sin(yaw)).applyAxisAngle(axis,-bank);
  const local=q(-spin).multiply(bladeFrame(axis,normal)).multiply(bladeRest);
  rotation.slerp(local,weight);
}
const fittedRig=baseRig.map(j=>j[0]==='Tail'?[j[0],j[1],tailBind.toArray()]:j);
// Extra skin controls are baked into the GLB. The field only needs linear skinning.
export const joints=[...fittedRig,['Nape','Spine',[0,76,-3]],...[1,-1].flatMap(s=>{
  const side=s===1?'L':'R';
  return [
    ['ArmBend'+side,'Arm'+side,[22*s,52.5,0]],
    ['ForeArc'+side,'Fore'+side,[22*s,45,0]],
    ['ForeBend'+side,'Fore'+side,[22*s,37.5,0]],
    ['ThighBend'+side,'Thigh'+side,[23*s,19,0]]
  ];
}),['Rump','Belly',[0,39,-4]],['Neck','Spine',[0,90,-6]]];
// Use the same time and world displacement as the field sheet. Shorter
// support windows keep the wrists within reach over the longer stride.
const walkPeriod=sheetStrides.walk/sheetPace.walk;
const headRatio=.90;
export const strides={...sheetStrides};
export const clips=[['Idle',56/24.003,72],['Down',.24,24],['Walk',walkPeriod,80],['Run',strides.run/sheetPace.run,72],
  ['Roll',.465,84],['RollLow',.465,84],...strikes];

// Cubic Hermite sections with explicit velocities in units per cycle.
// Match the velocity of the planted foot at both ends of each return.
function curve(t,keys){
  for(let i=1;i<keys.length;i++){
    const [a,p,v0=0]=keys[i-1],[b,r,v1=0]=keys[i];
    if(t<=b){
      const h=b-a,u=clamp((t-a)/h,0,1);
      return p+(r-p)*u*u*(3-2*u)+h*u*(1-u)*((1-u)*v0-u*v1);
    }
  }
  return keys.at(-1)[1];
}
function periodic(u,keys){
  const [start,...value]=keys[0];
  return curve(cycle(u-start)+start,[...keys,[start+1,...value]]);
}
export function step(run,fore,left,u){
  const stride=(run?strides.run:strides.walk)*units;
  const [offset,duty]=support(run,fore,left),f=cycle(u-offset);
  const half=stride*duty*.5,base=run?(fore?29:-35):(fore?24:-31);
  const planted=f<=duty;
  if(planted)return {z:base+half-stride*f,y:0,pitch:0,planted,load:sin(PI*f/duty)**2};
  const t=(f-duty)/(1-duty);
  if(!run){
    // Fold the wrist under the chest before swinging through. Open the
    // pad for the catch, then keep it level for the whole support phase.
    const arc=sin(PI*t),speed=-stride*(1-duty);
    const z=curve(t,[[0,-half,speed],[.11,-half-5],[.50,0,1.95*stride*duty],[.89,half+5],[1,half,speed]]);
    const pitch=fore?curve(t,[[0,0],[.36,24],[.61,6,-105],[.78,-12],[1,0]]):
      arc**2*(32-48*t);
    const y=(fore?8.5:6.3)*arc**1.65*(1+.15*sin(turn*t));
    return {z:base+z,y,pitch,planted};
  }
  // The hands gather first. At full extension the hind toes point back,
  // with a second short flight as the tucked legs switch under the body.
  const velocity=-stride*(1-duty);
  const z=fore?[[0,base-half,velocity],[.09,2],[.31,21,108],[.67,66],[1,base+half,velocity]]:
    [[0,base-half,velocity],[.22,-75],[.48,-61,119],[.84,-8],[1,base+half,velocity]];
  const y=fore?[[0,0],[.17,9,46],[.43,17,50],[.61,24],[.86,12,-110],[1,0]]:
    [[0,0],[.17,19,128],[.45,38],[.69,24,-120],[1,0]];
  // Lift the wrist before flexing the longer fingers on toe-off.
  const pitch=fore?[[0,0],[.17,32],[.34,-19,-230],[.62,-65],[1,0]]:
    [[0,0],[.20,67],[.50,42,-85],[.84,-14],[1,0]];
  return {z:curve(t,z),y:curve(t,y),pitch:curve(t,pitch),planted};
}

function gait(run,t){
  const wave=(phase,mult=1)=>cos(turn*(t-phase)*mult);
  if(!run)return {hip:44.5-1.22*wave(.10,2)+1.1*wave(.69),pitch:78-5.4*wave(.30),stretch:1.055,
    // Side cels 6–14 rise on the gather and dip as the wrist catches.
    // Keep the crest late relative to the ribs and avoid stretching the neck.
    headY:68.3+11.3*wave(.352)-1.7*wave(.38,2),headZ:47.2+1.1*wave(.38),nod:-3.2-6.2*wave(.286),
    sway:1.23*wave(.20),counter:.84*wave(.015),ear:7*wave(.265)-2.5*wave(.36,2),
    tail:5.1*wave(.135)+1.3*wave(.21,2)-1.6};
  // Side drawings: compress, push, long flight, catch on the front paws,
  // then pass the hind paws underneath. The skull lags the chest.
  return {
    hip:periodic(t,[[.12,41],[.38,56],[.62,59],[.84,50,-62]]),
    pitch:periodic(t,[[.02,84,-64],[.22,70],[.45,84,82],[.74,105],[.9,95,-85]]),
    stretch:periodic(t,[[.035,1],[.45,1.32],[.75,1.16,-.65]]),
    headY:periodic(t,[[.075,57],[.28,74,62],[.43,82],[.65,64,-97],[.84,51]]),
    headZ:periodic(t,[[.04,46],[.32,56,29],[.51,61],[.81,54,-42]]),
    nod:periodic(t,[[.05,1,-75],[.26,-12],[.52,-2,64],[.795,15]]),
    sway:.6*wave(.24),counter:.42*wave(.2),
    ear:periodic(t,[[.08,1,65],[.28,10],[.56,-9],[.83,7]]),
    tail:periodic(t,[[.115,12],[.4,-7],[.66,2],[.82,11]])
  };
}

function targets(name,u){
  const run=name==='Run',loop=run||name==='Walk',roll=name.startsWith('Roll');
  const still=name==='Idle',low=name==='RollLow';
  const k=still?0:loop||low?1:name==='Down'?smooth(u,0,1):pulse(u,.07,.235,.80,1);
  const breath=still?periodic(u,[[0,.55,-6],[9/56,-1],[21/56,1],[33/56,-1],[45/56,1],[53/56,-.41]]):0;
  const curl=roll?.61*pulse(u,.225,.43,.63,.81):0;
  const squash=roll?pulse(u,0,.135,.155,.265)+pulse(u,.68,.80,.83,1):0;
  // The source first plants the palms, then carries the ears down through
  // the inversion. Finish over the paws before unfolding to stand.
  const spin=roll?curve(u,[[0,0],[.22,0],[.32,16,255],[.44,66,600],[.535,138,880],
    [.635,235,970],[.74,331,586],[.852,360],[1,360]]):0;
  const g=loop?gait(run,u):{hip:43.5,pitch:78,stretch:1.055,headY:66.5,headZ:47.5,nod:-3.2,sway:0,counter:0,ear:0,tail:0};
  const world=new Map();
  const bone=(name,p,r=q(),scale=v(1,1,1))=>world.set(name,{p,r,scale});
  const {sway,counter}=g;
  const hip=v(sway,mix(39+.35*breath,g.hip,k)-7*squash+9*curl,mix(-4,-12,k)-5*curl);
  // The shoulder girdle receives the landing first. The pelvis pushes
  // through on takeoff and the back rounds again during the gather.
  const flexion=run?4.8*cos(turn*(u-.84)):loop?1.8*cos(2*turn*(u-.29)):0;
  const hq=q(k*g.pitch-15*curl-flexion*.45,-4*counter,1.65*counter);
  const cq=q(k*g.pitch+18*curl+flexion,4.5*counter,-1.9*counter);
  const size=v(1-.085*k+.022*squash,mix(1,g.stretch,k)-.20*curl,1-.145*k-.04*squash);
  const chest=v(0,18*size.y,0).applyQuaternion(hq).add(hip);
  // Lift the low pelvis behind the ribcage. The gallop already drives
  // the hips up in flight, so ease the extra lift away near its apex.
  const walking=name==='Walk'||name==='Down'?k:0;
  const lowered=run?1:walking;
  const lift=lowered*(run?3.2-2.2*smooth(g.hip,43,58):3.8);
  hip.y+=lift;
  hip.z-=8.5*lowered;
  const gaze=loop?gait(run,cycle(u-(run?.025:.032))):g;
  // Rest the head over the shoulders. Keep the flight arc and the
  // rolled pose independent of the walking silhouette.
  const skull=v(sway*.38,mix(106+.65*breath,mix(g.headY,gaze.headY,.72),k)-9*squash-9*curl-3*walking,
    mix(1.7,g.headZ,k)-26*curl-4.5*walking-(run?10:0));
  const tuck=roll?.48*pulse(u,.205,.38,.55,.79):0;
  const headQ=q(k*gaze.nod+87*tuck+10*squash+.6*breath+4*walking,1.6*counter,-1.15*counter);
  const headScale=headRatio*(1-.08*k-.035*lowered);
  // Taper the pelvis and upper legs together. Preserve the sagittal
  // profile, and keep the planted paw tracks independent of this width.
  const pelvis=size.clone().add(v(-.088,.045*lowered,0));
  bone('Root',v());bone('Pivot',v(0,50,0));bone('Hips',hip,hq);bone('Belly',hip,hq,pelvis);
  // Keep the cap rounded over the folding thigh even during the gallop.
  bone('Rump',hip.clone().add(v(0,2*lowered,-7*lowered)),hq,pelvis);
  bone('Spine',chest,cq);bone('Ribcage',chest,cq,size.clone().multiply(v(mix(.94,.85,k),1,1-.1*k)));bone('Head',skull,headQ,scalar(headScale));

  // Keep the upright root inside the rounded flank and the tip clear of
  // the back of the head. Fade both offsets out as the spine tilts forward.
  const tail=v(0,-10,mix(-31.5,-33,k)).multiply(size).applyQuaternion(hq).add(hip);
  // Seat the root on the rear slope and limit the upward flick on landing.
  tail.add(v(0,-10*lowered,-6.5*lowered));
  const follow=g.tail*(run?.69:.8)+breath*3;
  const tailQ=q(mix(-12,run?-37:-23,k)-lowered*(run?3:9)+follow,-k*34+counter*5,-follow*.32);
  if(roll)tail.add(v(0,12*pulse(u,.533,.61,.655,.713),0).applyQuaternion(q(-spin)));
  if(roll)sweepBlade(u,spin,tailQ);
  const ts=1-(run?.18:.10)*k-(roll?.10*pulse(u,.45,.58,.70,.81):0);
  const tipQ=tailQ.clone().multiply(q(follow*.44,follow*.26,0));
  bone('Tail',tail,tailQ,scalar(ts));
  bone('TailTip',tipOffset.clone().multiplyScalar(ts).applyQuaternion(tailQ).add(tail),tipQ,scalar(ts));
  for(const s of [1,-1]){
    const left=s===1,side=left?'L':'R';
    const ear=v(s*27,29,-13).multiplyScalar(headScale).applyQuaternion(headQ).add(skull);
    const flick=gaze.ear+(loop?sin(turn*u+s*.57)*1.8:breath*1.9);
    const earQ=headQ.clone().multiply(q(k*(run?-29:-20)+flick-128*tuck-9*squash,-s*k*9,s*(1.7*flick-6*curl)));
    const es=headRatio*(1-.07*k-.15*curl);
    bone('Ear'+side,ear,earQ,scalar(es));
    bone('EarTip'+side,v(s*22,21,-17).multiplyScalar(es).applyQuaternion(earQ).add(ear),
      earQ.clone().multiply(q(flick*.68-8*curl,s*flick*.28,0)),scalar(es));

    // These are the shoulder path and the paw target. Solve the two links
    // only after filtering the path so their lengths cannot be averaged away.
    const front=loop?step(run,true,left,u):{z:24,y:0,pitch:0};
    const push=run?pulse(u,.11,.34,.53,.74):0;
    const anchor=v(21*s,67.5+.5*breath,10.5);
    const shoulderPhase=loop?s*.5*(cos(turn*(u-.32))-cos(turn*(u-.549))):0;
    const joint=run?v(s*21+sway*.4,36+(g.hip-46)*.35-(g.pitch-85)*.29+push*4,
      21+.33*(front.z-29)-2*s*counter):
      v(s*19.8-sway*.4,38.5-.4*(g.pitch-78)-6*squash+1.2*s*counter,
        17.9+5*shoulderPhase);
    anchor.lerp(joint,k);
    anchor.x-=s*2.4*lowered;
    // Keep the palm centre on the old contact track. The wrist sits
    // behind it and yields as the animal transfers its weight to the pad.
    const load=front.load??0;
    const end=v(15.5*s,44+.55*breath,28.5+.65*breath);
    end.lerp(v((run?17.5:15.4)*s,8.4-.8*load+front.y,front.z-4.2),k);
    end.x-=s*(run?3.8:2.9)*lowered;
    end.lerp(v(17*s,28,13),curl);
    const pitch=run?front.pitch*(front.pitch<0?.35:.72):front.pitch;
    // Turn the relaxed paws in towards each other without flattening
    // their profile. Only the supporting palm compresses under load.
    const pawQ=q(31,-s*18,-s*23).slerp(q(pitch-27*curl),k);
    bone('Arm'+side,anchor);
    bone('PawF'+side,end,pawQ,v(1+.035*load,1-.8*load/8.4,1));

    const rear=loop?step(run,false,left,u):{z:-31,y:0,pitch:0};
    const footQ=q(rear.pitch+38*curl,-s*8*k,0);
    const shoe=v(1-.15*k,1+.08*k,1-.40*k);
    const foot=v(26*s,4,1).lerp(v((run?16:14.8)*s,4*shoe.y+rear.y,rear.z),k);
    foot.x-=s*(run?3.3:3)*lowered;
    foot.lerp(v(s*19,18,-5),curl);
    const ankle=v(0,5,-4).applyQuaternion(footQ).add(foot);
    const thigh=v(21.3*s,28,.4).lerp(v(19.7*s+sway,g.hip-10-6*squash+4*curl,
      -29+.15*(rear.z+35)+1.8*s*counter),k);
    // Keep the thigh seated in the pelvis as the foot reaches back.
    thigh.x-=s*6.1*lowered;
    thigh.y+=lift;
    thigh.z+=lowered*(-1.1-.07*(rear.z+31)-s*counter);
    // The longer walking backswing belongs at the ankle. Keep the
    // femur seated under the pelvis instead of following the toes out.
    if(name==='Walk')thigh.z+=3.15*smooth(-rear.z,32,55);
    const knee=thigh.clone().lerp(ankle,.48);
    knee.z+=mix(1.2,clamp(13-.23*thigh.distanceTo(ankle),2,10),k);
    // A folded knee can pass directly under the hip. Give the upper
    // leg a stable sagittal bend axis even when the two centres coincide.
    const reach=knee.clone().sub(thigh),lowerH=aim(knee,ankle);
    const angle=Math.atan2(-reach.z,Math.hypot(7,reach.y))*180/PI;
    bone('Thigh'+side,thigh,q(.42*angle,0,-s*1.5*k),scalar(1+.045*k));
    bone('Shin'+side,knee,lowerH);
    bone('Hock'+side,ankle,lowerH);
    bone('PawH'+side,foot,footQ,shoe);
  }

  return {world,spin,stance:k};
}

// Filter the joints in character space before computing parent-relative
// tracks. Never filter planted paws, their rotation, or the roll pivot.
function soften(name,u,world){
  if(name==='Idle'||name==='Down')return;
  const combat=takes.get(name);
  const loop=!combat&&!name.startsWith('Roll');
  const amount=loop||combat?1:pulse(u,0,.09,.91,1);
  if(!amount)return;
  const frames=clips.find(c=>c[0]===name)[2];
  const samples=[];
  for(let i=-7;i<=7;i++){
    const t=u+i/frames;
    samples.push(!i?world:combat?strikePose(name,clamp(t,0,1),targets).world:
      targets(name,loop?cycle(t):clamp(t,0,1)).world);
  }
  for(const [id,b] of world){
    if(/^(PawH|Hock|Pivot|Root)/.test(id)||!combat&&id.startsWith('Paw'))continue;
    // Symmetric in controller time, so filtering doesn't delay the hit.
    const sigma=combat?(/^(Arm|PawF)/.test(id)?(name==='atk1'?.021:.018):.011)*frames/combat.duration:
      /^(Arm|Thigh)/.test(id)?2.65:/^(Fore|Shin)/.test(id)?1.85:2.1;
    const p=v(),r=new Quaternion(0,0,0,0);
    let total=0;
    for(const [j,frame] of samples.entries()){
      const target=frame.get(id),a=target.r;
      const w=Math.exp(-.5*((j-7)/sigma)**2),sign=a.dot(b.r)<0?-w:w;
      p.addScaledVector(target.p,w);
      r.set(r.x+sign*a.x,r.y+sign*a.y,r.z+sign*a.z,r.w+sign*a.w);
      total+=w;
    }
    b.p.lerp(p.divideScalar(total),amount);
    b.r.slerp(r.normalize(),amount);
  }
}

// Rest lengths measured along the two segments of the original standing pose.
const upperLength=16.8,lowerLength=15.15;
function solveArm(world,side,low,walking,combat){
  const shoulder=world.get('Arm'+side),paw=world.get('PawF'+side);
  const dir=paw.p.clone().sub(shoulder.p),d=dir.length();
  dir.normalize();
  // The scapula glides on the ribs. Ease into extension before a straight
  // elbow becomes singular, and leave clearance for the paw during recovery.
  const softMax=(a,b,w)=>Math.max(a,b)+Math.max(0,w-Math.abs(a-b))**2/(4*w);
  const reach=-softMax(-softMax(d,walking?25:22,6),-31.5,combat?5:mix(.7,6.5,low));
  shoulder.p.addScaledVector(dir,d-reach);
  const along=(upperLength**2-lowerLength**2+reach**2)/(2*reach);
  const height=Math.sqrt(upperLength**2-along**2);
  const s=side==='L'?1:-1;
  const sweep=mix(.2,1,low);
  // Keep the bend plane relative to the turning chest in a strike.
  const collar=world.get('Spine').r;
  const local= combat?dir.clone().applyQuaternion(collar.clone().invert()):dir;
  const pole=v(s*mix(1.15,.26,low),-local.z*sweep,local.y*sweep);
  if(combat)pole.applyQuaternion(collar);
  pole.addScaledVector(dir,-dir.dot(pole)).normalize();
  const elbow=shoulder.p.clone().addScaledVector(dir,along).addScaledVector(pole,height);
  shoulder.r.copy(aim(shoulder.p,elbow));
  if(combat){
    // Reconstruct a hinge frame from the normal of the elbow plane.
    // A shortest arc from the bind pose alone rolls the forearm when
    // the guard crosses the chest. Let the humerus carry that rotation.
    const y=shoulder.p.clone().sub(elbow).normalize();
    const z=dir.clone().cross(pole).multiplyScalar(s).normalize();
    const x=y.clone().cross(z);
    const hinge=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
    shoulder.r.slerp(hinge,.62);
  }
  // Both child translations now lie on local -Y. Blending any two
  // clips therefore preserves the same lengths between sampled keys.
  const lower=combat?new Quaternion().setFromUnitVectors(
    elbow.clone().sub(shoulder.p).normalize(),paw.p.clone().sub(elbow).normalize()
  ).multiply(shoulder.r):aim(elbow,paw.p);
  world.set('Fore'+side,{p:elbow,r:lower,scale:scalar(1)});
}

function bendControls(world,walking,stance,combat){
  const rib=world.get('Ribcage'),head=world.get('Head');
  const nape=v(0,19,-3).multiply(rib.scale).applyQuaternion(rib.r).add(rib.p);
  // Steer the collar towards a point inside the skull. Limit the reach
  // so the collar never follows the face through a somersault.
  const pull=head.p.clone().sub(nape).clampLength(0,22);
  // The elbow pole and collar follow the stance, independent of head scale.
  const low=smooth(stance,0,1);
  const tilt=rib.r.clone().slerp(aim(pull,v()),.28*low);
  const scale=rib.scale.clone().multiply(v(.975-.045*low,1,.89+.04*low));
  nape.z+=2.5*(1-low);
  nape.addScaledVector(pull,.065+.12*low);
  // Round the top of the collar into the skull when the head is up.
  // Let it flatten again on impact, as the shoulders rise past the chin.
  const rise=low*smooth(head.p.y-rib.p.y,5,16);
  nape.y+=2.2*rise;
  scale.z+=.105*rise;
  world.set('Nape',{p:nape,r:tilt,scale});
  // The back of the skull settles onto a short neck. The face still
  // follows Head, but the soft tissue behind the cheeks follows the spine.
  const base=v(0,-16,-12).multiply(head.scale).applyQuaternion(head.r).add(head.p);
  world.set('Neck',{p:base.lerp(nape,.72*low),r:head.r.clone().slerp(rib.r,.11*low),
    scale:head.scale.clone().multiply(v(1-.1*low,1,1-.08*low))});
  for(const side of ['L','R']){
    solveArm(world,side,low,walking,combat);
    const a=world.get('Arm'+side),fore=world.get('Fore'+side),c=world.get('PawF'+side);
    // Let the raised palm follow the lower arm. Release the coupling
    // before touchdown so all toes still arrive at the same height.
    if(!combat&&low){
      const air=smooth(c.p.y,9,24);
      c.r.slerp(fore.r,.25*air*low);
    }
    // Rotate only the skin at the crease halfway between links. The
    // forearm's actual axis still points directly at the paw.
    const b={p:fore.p,r:a.r.clone().slerp(fore.r,.5),scale:scalar(1)};
    world.set('ForeArc'+side,b);
    // Place skin rings on a curve through the elbow. A half-angle
    // rotation at each ring preserves thickness on the outside of bends.
    const bow=b.p.clone().sub(a.p.clone().lerp(c.p,.5)).multiplyScalar(combat?.25:.16);
    for(const [id,start,end] of [['ArmBend',a,b],['ForeBend',b,c]]){
      const p=start.p.clone().lerp(end.p,.5).add(bow);
      const r=start.r.clone().slerp(end.r,.5);
      const width=1+.055*(1-Math.abs(start.r.dot(end.r)));
      world.set(id+side,{p,r,scale:v(width,1,width)});
    }
    const thigh=world.get('Thigh'+side),knee=world.get('Shin'+side);
    const lower=v(0,-13,0).multiply(thigh.scale).applyQuaternion(thigh.r).add(thigh.p);
    const delta=knee.p.clone().sub(lower).clampLength(0,10);
    const bulge=1+.05*smooth(delta.y,0,10);
    world.set('ThighBend'+side,{p:lower.addScaledVector(delta,.48),r:thigh.r,
      scale:thigh.scale.clone().multiply(v(bulge,1,bulge))});
  }
}

export function pose(name,u){
  const action=takes.has(name);
  const {world,spin,stance,yaw,offset}=action?strikePose(name,u,targets):targets(name,u),local=new Map();
  soften(name,u,world);
  bendControls(world,name==='Walk',stance,action);
  for(const [id,parent] of joints){
    const {p,r,scale}=world.get(id),base=world.get(parent),inv=base?.r.clone().invert();
    const rel=base?p.clone().sub(base.p).applyQuaternion(inv).divide(base.scale):p.clone();
    // Set this after filtering so pelvic sway cannot pull the socket off-axis.
    if(id==='Tail')rel.x=0;
    const localQ=base?inv.multiply(r):r.clone();
    if(id==='Pivot')localQ.copy(q(spin,yaw));
    if(id==='Root'&&offset)rel.add(offset);
    const relativeScale=base?scale.clone().divide(base.scale):scale;
    local.set(id,{t:rel.divideScalar(units).toArray(),r:localQ.toArray(),s:relativeScale.toArray()});
  }
  return local;
}
