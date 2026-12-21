import {Euler,MathUtils,Quaternion,Vector3} from 'three';
import {airWindows} from '../../src/animation.js';

const {sin,cos,PI}=Math,tau=2*PI;
const {lerp:mix,smoothstep:smooth,clamp}=MathUtils;
const v=(...args)=>new Vector3(...args);
const rot=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*PI/180,y*PI/180,z*PI/180));
const down=v(0,-1,0);
const align=(a,b)=>new Quaternion().setFromUnitVectors(down,b.clone().sub(a).normalize());
// Field camera: 45.14 logical dots per metre, 0.316 dots per sculpt unit.
export const units=143;
export const strides={walk:.82,run:1.54};
export const joints=[
  ['Root',null,[0,0,0]],['Pivot','Root',[0,54,0]],
  ['Hips','Pivot',[0,39,-4]],['Belly','Hips',[0,39,-4]],
  ['Spine','Hips',[0,57,-4]],['Ribcage','Spine',[0,57,-4]],
  ['Head','Spine',[0,106,6]],
  ['Tail','Hips',[-10,29,-40]],['TailTip','Tail',[-29,49,-49]],
  ...[1,-1].flatMap(s=>{
    const side=s===1?'L':'R';
    return [
      ['Ear'+side,'Head',[s*27,135,-7]],['EarTip'+side,'Ear'+side,[s*49,156,-24]],
      ['Arm'+side,'Spine',[s*22,60,0]],['Fore'+side,'Arm'+side,[s*22,45,0]],['PawF'+side,'Fore'+side,[s*22,30,0]],
      ['Thigh'+side,'Hips',[s*23,32,0]],['Shin'+side,'Thigh'+side,[s*23,19,0]],['Hock'+side,'Shin'+side,[s*23,8,0]],
      ['PawH'+side,'Hock'+side,[s*27,4,1]]
    ];
  })
];

// All paw paths are in world-aligned character space. While loaded, their
// local Z speed exactly cancels the distance advanced by the controller.
function stride(phase,duty,period,height){
  const f=phase-Math.floor(phase);
  const travel=period*units*duty;
  if(f<duty)return {z:travel*(.5-f/duty),lift:0,toe:0};
  const t=(f-duty)/(1-duty),arc=sin(PI*t);
  // Match horizontal velocity through lift-off and touch-down.
  const ease=smooth(t,0,1)-t*(1-t)*(1-2*t)*(1-duty)/duty;
  return {z:travel*(ease-.5),lift:height*arc**1.35,toe:arc*(22-35*t)};
}
const cycle=x=>x-Math.floor(x);
const pulse=(phase,peak)=>cos(tau*(phase-peak));
const rise=(x,a,b,c,d)=>smooth(x,a,b)*(1-smooth(x,c,d));

export const clips=[
  ['Idle',2.4,48],['Down',.16,16],['Walk',strides.walk/2.55,32],['Run',strides.run/4.75,40],
  ['Roll',.465,56],['RollLow',.465,56]
];
export function pose(name,u){
  const loop=name==='Walk'||name==='Run',run=name==='Run',rolling=name.startsWith('Roll');
  const stand=name==='Idle';
  const [launch,land]=airWindows.roll;
  const curl=rolling?rise(u,.13,.34,.60,.79):0;
  const bend=rolling?rise(u,0,.12,.18,.31)+rise(u,.69,.8,.82,1):0;
  const spin=rolling?360*(.72*clamp((u-.155)/.65,0,1)+.28*smooth(u,.155,.805)):0;
  const k=stand?0:name==='Down'?smooth(u,0,1):name==='Roll'?rise(u,0,launch,land,1):1;
  const breath=stand?sin(tau*u):0;
  const sway=name==='Walk'?pulse(u,.2):0;
  const flex=run?pulse(u,.34):0;
  const bounce=loop?(run?4*pulse(u,.34)+4.6*pulse(2*u,.68):-2.1*pulse(2*u,.41)):0;
  // Keep the spine full when horizontal. Lift the body just enough to clear
  // the folded paws without changing any of their world-space trajectories.
  const y=50+bounce-7*curl-7*bend;
  const lean=run?8*pulse(u,.55):name==='Walk'?2*sin(tau*2*u):0;
  const lateral=1.55*sway;
  const hips=v(lateral,mix(39+.5*breath,y,k),mix(-4,-10-4*flex,k));
  const hipQ=rot(k*(80+lean-6*curl),-4*sway,1.8*sway);
  const chestQ=rot(k*(81+lean+12*curl),4*sway,-2.5*sway);
  const torsoScale=v(1-.05*k+.04*bend,1+.17*k+.08*flex-.10*curl,1-.11*k-.05*bend);
  const chest=v(0,18*torsoScale.y,0).applyQuaternion(hipQ).add(hips);
  // The same posture weight drives Down, both gaits and the roll entrances.
  // Keep the skull rigid across steps and let the ears follow its sockets.
  const headSize=1-.10*k,earSize=1-.06*k;
  const head=v(.65*lateral,mix(106+breath,69+.66*bounce-.52*lean-24*curl-11*bend,k),
    mix(6,54+6*flex-18*curl,k));
  const headQ=rot(k*(1+.68*lean+42*curl+10*bend)+(stand?.9*breath:0),2.5*sway,-1.2*sway);
  const world=new Map(),local=new Map();
  function bone(b,p,q=rot(),s=v(1,1,1)){
    world.set(b,{p,q,s});
  }
  bone('Root',v());
  bone('Pivot',v(0,54,0));
  bone('Hips',hips,hipQ);
  bone('Belly',hips,hipQ,torsoScale);
  bone('Spine',chest,chestQ);
  bone('Ribcage',chest,chestQ,torsoScale);
  bone('Head',head,headQ,v().setScalar(headSize));
  // The tail base rides the rump, while its upper zigzag follows the push
  // with a short delay. Fold it across the back on the inverted drawing.
  const tail=v(-10+6*k,-10-8*k,-36+5*k).multiply(torsoScale).applyQuaternion(hipQ).add(hips);
  const wave=loop?pulse(u,.52):stand?.38*sin(tau*(u-.14)):0;
  const fold=rolling?rise(u,.32,.49,.65,.82):0;
  const tailQ=rot(k*(run?-32:-20)+wave*(run?12:5)+fold*68,-39*k+fold*44+3*sway,-3*wave);
  const tipQ=tailQ.clone().multiply(rot((run?8:4)*wave+fold*16,4*wave,0));
  const tailScale=1-.07*k-.26*fold;
  bone('Tail',tail,tailQ,v(tailScale,tailScale,tailScale));
  bone('TailTip',v(-19,20,-9).multiplyScalar(tailScale).applyQuaternion(tailQ).add(tail),tipQ,
    v(tailScale,tailScale,tailScale));

  for(const s of [1,-1]){
    const left=s>0,side=left?'L':'R';
    const ear=v(s*27,29,-13).multiplyScalar(headSize).applyQuaternion(headQ).add(head);
    const flick=loop?pulse(u+(left?0:.07),.47):stand?sin(tau*(u+.12*s)):0;
    const sweep=k*(run?-36:-22)+flick*(run?8:3)-curl*29-bend*7;
    const earQ=headQ.clone().multiply(rot(sweep,-s*k*9,-s*2*flick));
    bone('Ear'+side,ear,earQ,v().setScalar(earSize));
    bone('EarTip'+side,v(s*22,21,-17).multiplyScalar(earSize).applyQuaternion(earQ).add(ear),
      earQ.clone().multiply(rot(4*flick-9*curl,0,0)),v().setScalar(earSize));

    for(const fore of [true,false]){
      // Four distinct footfalls in Walk, rear drive and paired front catch
      // in Run. The paw nearer the centre of the stride lifts first.
      const phase=run?u-(fore?.465:.005)-(left?0:.065):u-(fore?0:.76)-(left?0:.5);
      const path=loop?stride(phase,run?.195:.495,run?strides.run:strides.walk,
        run?(fore?16:21):(fore?12:12)):{z:0,lift:0,toe:0};
      const shoulder=fore?v(26*s,59,20):v(25*s,30,-2);
      shoulder.lerp(v((fore?26:24)*s+lateral,y-(fore?9:8)+(fore?-1:1)*lean*.26,
        (fore?24:-35)+(fore?1:-1)*(5*flex-7*curl)+s*sway*(fore?-3:3)),k);
      // Shape the rear hock above the foot. The toe pitches only when lifted.
      const drive=run&&!fore?rise(cycle(phase),.18,.34,.58,.80):0;
      const footQ=rot(path.toe+drive*36+curl*38,-s*k*14,0);
      const flight=run?8*rise(u,.265,.35,.39,.465)+4*rise(u,.74,.82,.90,1):0;
      const lift=path.lift+curl*(fore?15:17)+flight;
      const foot=v(mix(27,18,k)*s,4+lift+drive*4,mix(1,-37+path.z+curl*19,k));
      const end=fore?v(16*s,43+breath,29).lerp(v(s*20,8.5+lift,30+path.z-curl*13),k)
        :v(0,5,-2.5).applyQuaternion(footQ).add(foot);
      const axis=end.clone().sub(shoulder);
      const length=axis.length(),reach=fore?39:41;
      const pole=v(0,axis.z,-axis.y).normalize().multiplyScalar(fore?-1:1);
      const arc=Math.sqrt(Math.max(0,reach*reach-length*length))*.31;
      const elbow=shoulder.clone().lerp(end,fore?.51:.52).addScaledVector(pole,mix(1.4,arc,k));
      const upper=align(shoulder,elbow),lower=align(elbow,end);
      const midQ=upper.clone().slerp(lower,.5);
      const w=fore?1:mix(1.04,.98,k);
      const scale=v(w,w,w);
      bone((fore?'Arm':'Thigh')+side,shoulder,upper,scale);
      bone((fore?'Fore':'Shin')+side,elbow,midQ,scale);
      bone((fore?'PawF':'Hock')+side,end,lower,scale);
      if(!fore)bone('PawH'+side,foot,footQ,v(1-.12*k,1+.1*k,1-.42*k));
    }
  }
  // Store local TRS keys, preserving the hierarchy for DCC editing. All
  // non-uniform scales are on leaf bones, so there is no parent shear.
  for(const [name,parent] of joints){
    const {p,q,s}=world.get(name);
    const base=world.get(parent),inv=base?.q.clone().invert();
    const t=base?p.clone().sub(base.p).applyQuaternion(inv).divide(base.s):p.clone();
    const r=base?inv.multiply(q):q.clone();
    if(name==='Pivot')r.copy(rot(spin));
    local.set(name,{t:t.divideScalar(units).toArray(),r:r.toArray(),s:base?s.clone().divide(base.s).toArray():s.toArray()});
  }
  return local;
}
