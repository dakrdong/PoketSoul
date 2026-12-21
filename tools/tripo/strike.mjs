// Retarget the edited AutoSprite cuts, not a new fixed-rate copy of them.
// Angles below are in degrees, offsets in the same units as the bind sculpt.
import {Euler,Quaternion,Vector3,MathUtils} from 'three';
import {pilot} from '../../src/attacks.js';
import {timeline} from '../autosprite/battle-cuts.cjs';

const {lerp,clamp,smoothstep}=MathUtils;
const rad=Math.PI/180;
const q=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(rad*x,rad*y,rad*z,'YXZ'));
const vec=(...a)=>new Vector3(...a);
const turn=(b,pivot,r)=>{
  b.p.sub(pivot).applyQuaternion(r).add(pivot);
  b.r.premultiply(r);
};

// Monotone Hermite interpolation. A reversal has zero velocity, while
// consecutive ascending keys pass through contact without stopping there.
function sample(keys,t){
  const end=keys.length-1;
  if(t<=keys[0][0])return keys[0][1];
  if(t>=keys[end][0])return keys[end][1];
  const i=keys.findIndex(k=>k[0]>t)-1;
  const slope=j=>(keys[j+1][1]-keys[j][1])/(keys[j+1][0]-keys[j][0]);
  const tangent=j=>{
    if(!j||j===end)return 0;
    const a=slope(j-1),b=slope(j);
    return a*b<=0?0:2*a*b/(a+b);
  };
  const [x,y]=keys[i],span=keys[i+1][0]-x,u=(t-x)/span;
  return lerp(y,keys[i+1][1],u*u*(3-2*u))+span*u*(1-u)*((1-u)*tangent(i)-u*tangent(i+1));
}

// Continuous headings reconstructed from the eight authored directions.
// Only the rotation of the trunk is unwrapped. Ears and wrists trail it.
function readTake(name){
  const ref=name==='heavy5'?'heavy2':name;
  const cells=timeline('00',ref,2),timelineFront=timeline('00',ref,0);
  const track=name==='charge'?null:pilot[name]??pilot.atk_heavy;
  const duration=track?track.duration/1000:cells.length/15;
  let yaw=0;
  const guide=cells.map(({dir,dx},i)=>{
    yaw+=((dir-2-yaw/45+12)%8-4)*45;
    return {x:timelineFront[i].dx/.316,z:dx/.316,yaw};
  });
  const smooth=(key,width)=>guide.map((_,i)=>{
    let sum=0,mass=0;
    for(let j=-3;j<=3;j++){
      const a=Math.exp(-.5*(j/width)**2);
      sum+=a*guide[clamp(i+j,0,guide.length-1)][key];mass+=a;
    }
    return [i,sum/mass];
  });
  const axes=[smooth('x',1),smooth('z',1),smooth('yaw',.92)];
  const frames=guide.map((_,i)=>[i?track?track.ends[i-1]/track.duration:i/guide.length:0,i]);
  frames.push([1,guide.length]);
  return {duration,axes,frames,at:u=>{
    let j=frames.findIndex(([time])=>time>u);
    if(j<1)return u<=0?0:guide.length;
    return j-1+(u-frames[j-1][0])/(frames[j][0]-frames[j-1][0]);
  }};
}
const names=['atk1','atk2','atk3','atk4','atk5','heavy1','heavy2','heavy3','heavy4','heavy5','charge'];
export const takes=new Map(names.map(name=>[name,readTake(name)]));
export const strikes=Array.from(takes,([name,{duration}])=>[name,duration,Math.ceil(120*duration)]);

// The same compressed poses join the fourth strike, its two airborne
// follow-ups and the unchained landing. Coordinates refer to sprite cels.
function beats(name,f){
  const at=keys=>sample(keys,f);
  const pulse=(a,b,c,d)=>smoothstep(f,a,b)*(1-smoothstep(f,c,d));
  let low=0,lean=0,nod=0,bank=0,turnover=0,reach=0,lift=0,spread=0,fold=0,fly=0,flare=0,lag=0;
  let hand=0,wind=0;
  if(name==='atk1'||name==='atk2'){
    const first=name==='atk1';
    hand=first?-1:1;
    wind=first?pulse(0,3,3.5,6):pulse(0,2,3,5.5);
    const hit=pulse(3.2,6,7,13);
    reach=hit;
    lift=first?at([[0,0],[2,-.12],[6,.84],[10,.94],[13,.5],[17,0]]):
      at([[0,.7],[3,1],[6,.33],[9,-.16],[13,.15],[17,0]]);
    low=first?.11*wind:.28*pulse(4,8,10,15);
    bank=hand*(6*wind-7*hit);
    lean=first?-6*hit:at([[0,-6],[3,-9],[8,10],[13,3],[17,0]]);
    nod=first?-4*hit:10*hit;
    fly=first?pulse(4,7,9,13):pulse(-4,-1,2,6);
    lag=hand*(8*wind-15*hit);
  }else if(name==='atk3'||name==='heavy3'){
    const strong=name==='heavy3';
    fly=strong?pulse(5,8,16,19):pulse(5,9,22,26);
    flare=strong?pulse(4,9,15,20):pulse(5,10,22,26);
    low=strong?.42*(1-fly)*pulse(-4,-1,19,23):
      at([[0,.25],[3,0],[7,.24],[11,0],[23,0],[29,.46],[33,0]]);
    lean=fly*(strong?-13:5);
    spread=fly*.67;lift=fly*.35;
    fold=fly*.3;lag=fly*(strong?-24:-16);
  }else if(name==='atk4'){
    // Open the spine before tucking, invert backwards, then look down.
    turnover=at([[0,0],[4,0],[6,-29],[8,-116],[10,-192],[12,-231],[15,-252],[17,-260],[22,-262],[23,-274],[25,-337],[27,-360]]);
    low=at([[0,.65],[3,.70],[6,.06],[9,.35],[12,.55],[17,.30],[22,.30],[25,.57],[27,0]]);
    fly=pulse(3,6,23,25);fold=pulse(5,10,14,18);
    spread=.68*pulse(3,6,8,10);lift=pulse(3,6,7,10);
    reach=.45*pulse(14,17,22,25);nod=12*fold;
  }else if(name==='atk5'||name==='heavy4'){
    const bolt=name==='heavy4';
    turnover=bolt?at([[0,98],[3,-13],[8,-16],[10,-7],[12,26],[16,17],[22,0]]):
      at([[0,98],[5,85],[10,59],[12,38],[16,22],[23,4],[31,0]]);
    low=bolt?at([[0,.30],[3,0],[9,0],[12,.68],[18,.57],[22,0]]):
      at([[0,.30],[7,.32],[12,.70],[16,.64],[24,.46],[32,0]]);
    fly=1-smoothstep(f,9,12);
    reach=bolt?at([[0,.45],[3,.5],[8,.6],[12,.88],[18,.55],[22,0]]):.45*fly+.64*pulse(8,12,15,23);
    lift=bolt?pulse(0,3,8,12):0;
    spread=pulse(10,13,16,23)*.44;
    nod=-18*pulse(9,12,17,23);
  }else if(name==='heavy1'){
    hand=1;
    low=at([[0,0],[6,.33],[10,0],[12,.28],[16,.36],[22,.16],[23,0]]);
    wind=pulse(2,6,8,11);reach=pulse(8,12,17,23);
    lift=.64*pulse(7,10,13,21);lean=-11*wind+12*reach;nod=-14*reach;
    fly=pulse(8,10,11,13);
  }else if(name==='heavy2'||name==='heavy5'){
    // The fifth finisher reuses the rising second take in the sprite sheet.
    const burst=pulse(8,12,16,22);
    low=.36*pulse(1,5,7,11);
    lift=.30*pulse(1,5,9,12)+burst;
    reach=.58*pulse(0,5,10,14)+.31*burst;spread=burst;
    lean=-17*burst;nod=-13*burst;
  }else if(name==='charge'){
    const t=(f-4)*Math.PI/5;
    const active=smoothstep(f,0,4)*(1-smoothstep(f,14,17));
    low=active*(.17+.13*Math.cos(t));lean=4*active;
    reach=.37*active;lift=active*(.37-.11*Math.cos(t));spread=-.37*active;
    nod=6*active*Math.sin(t);lag=active*4*Math.cos(t);
  }
  return {low,lean,nod,bank,turnover,reach,lift,spread,fold,fly,flare,lag,hand,wind};
}

export function strikePose(name,u,targets){
  const take=takes.get(name),f=take.at(u);
  const b=beats(name,f);
  const base=targets('Down',b.low),{world}=base;
  const joint=id=>world.get(id);
  const [shift,drive,yaw]=take.axes.map(axis=>sample(axis,f));
  const spin=name==='atk3'||name==='heavy3';
  const activity=(name==='atk1'||name==='charge'?smoothstep(f,0,1):1)*(1-smoothstep(f,take.frames.length-4,take.frames.length-2));
  const hip=joint('Hips').p.clone();
  const pair=name==='atk1'||name==='atk2';
  const pivot=pair?.63*yaw*activity:0;
  const twist=spin?0:yaw*activity-pivot;
  const guard=name==='atk1'?smoothstep(f,2,6)*(1-smoothstep(f,12,17)):
    name==='atk2'?1-smoothstep(f,4,6.7):0;
  const swipe=name==='atk2'?smoothstep(f,4,6)*(1-smoothstep(f,10,15)):0;
  const bend=q(b.lean,.83*twist,b.bank);
  const hipQ=q(.35*b.lean,.44*twist,b.bank*.5);
  // One shared aerial pose across the hold, dive and heavy discharge.
  // The chest points down while the neck lets the muzzle look ahead.
  const hang=name==='atk4'?smoothstep(f,12,17)*(1-smoothstep(f,22,26)):
    name==='atk5'?1-smoothstep(f,4,11):name==='heavy4'?1-smoothstep(f,0,3):0;
  const headQ=q(b.nod-39*hang,.17*twist,-.6*b.bank);
  const headCentre=joint('Head').p.clone();
  for(const [id,bone] of world){
    if(/^(Head|Ear)/.test(id))turn(bone,headCentre,headQ);
    if(/^(Spine|Ribcage|Head|Ear|Arm|PawF)/.test(id))turn(bone,hip,bend);
    if(/^(Hips|Belly|Rump|Tail)/.test(id))turn(bone,hip,hipQ);
  }
  for(const s of [1,-1]){
    const l=s===1?'L':'R';
    const arm=joint('Arm'+l),paw=joint('PawF'+l);
    const active=b.hand===0||s===b.hand;
    const draw=active?b.reach:b.reach*.16;
    const lift=active?b.lift:b.lift*.25;
    const across=b.hand?b.hand*draw*.35:0;
    // Wind up around the side of the ribcage. Driving the hand straight
    // through its shoulder makes the arm direction reverse in one sample.
    const coil=active?b.wind:0;
    const extension=vec(s*(b.spread*23-6+16*coil)+across*25,
      -24+lift*36+draw*15-5*coil,14+draw*23-3*coil);
    if(!active)extension.x-=s*b.reach*7;
    extension.lerp(vec(-s*7,-7,23),b.fold);
    extension.lerp(vec(s*10,6,30),hang);
    // Carry the guard across the combo cut. Both paws pass outside
    // the cheek before the leading pad swings down along the muzzle.
    if(pair){
      extension.lerp(vec(s*3,16,25),guard);
      extension.lerp(vec(-s*3,-6-19*smoothstep(f,6,8),31-15*smoothstep(f,6,8)),swipe);
    }
    extension.clampLength(22.5,31);
    const weight=Math.max(guard,swipe,draw,Math.abs(lift),Math.abs(b.spread),b.fold,b.wind,hang,active?0:b.reach*.55);
    const target=extension.clone().applyQuaternion(bend).add(arm.p);
    paw.p.lerp(target,weight);
    const wrist=new Quaternion().setFromUnitVectors(vec(0,-1,0),extension.normalize());
    wrist.premultiply(bend);
    paw.r.slerp(wrist,.88*weight);
    const foot=joint('PawH'+l),ankle=joint('Hock'+l),knee=joint('Shin'+l);
    const carry=vec(-s*4,5+11*b.fold,-5-11*b.fold+s*3).multiplyScalar(b.fly);
    foot.p.add(carry);ankle.p.add(carry);knee.p.addScaledVector(carry,.55);
    foot.r.premultiply(q(18*b.fly+28*b.fold,0,-s*5*b.fly));
    const earQ=q((pair?-21*guard:-b.lag)-12*b.fold-8*b.flare-24*hang,0,s*(5*b.fold-12*b.flare-6*hang));
    const ear=joint('Ear'+l);
    turn(joint('EarTip'+l),ear.p,earQ);ear.r.premultiply(earQ);
  }
  // The blade follows the hip, then swings past it. The tail socket never
  // translates relative to the pelvis during a spinning strike.
  const tail=joint('Tail'),tip=joint('TailTip');
  // Sweep the blade towards the rump before rotating backwards. Otherwise
  // its outer corner becomes the lowest point of the airborne somersault.
  const tuck=name==='atk4'?smoothstep(f,4,7)*(1-smoothstep(f,8,12)):0;
  const tailQ=q(-41*b.flare+13*b.fold+45*tuck-98*hang,-36*b.flare+.72*b.lag+23*tuck-35*hang,b.bank+32*tuck);
  turn(tip,tail.p,tailQ);tail.r.premultiply(tailQ);
  return {...base,spin:b.turnover,yaw:spin?yaw:pivot,offset:vec(shift,0,drive).multiplyScalar(activity)};
}
