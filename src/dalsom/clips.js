// 달솜's motion set. Each clip is a pose function sampled by tools/dalsom/build.mjs
// and shown as held drawings (clip.ms). One-shot clips take seconds, loops take
// the phase 0..1. Heights and travel come from the game: every clip is authored
// in place, relative to the height the field already gives the actor.
import {REST,pose,keyed} from './pose.js';
import {pilot} from '../attacks.js';

export const stand=pose(REST);
const P=change=>pose(stand,change);
const tau=2*Math.PI;
const cels=(count,ms)=>Array.from({length:count},()=>ms);

// Wings: lift raises the tip, open swings it away from the back, twist raises
// the outer edge. One description drives both sides unless a second is given.
const wl=(lift=0,open=0,twist=0)=>[lift,-open,twist];
const wr=(lift=0,open=0,twist=0)=>[lift,open,-twist];
const wings=(a,tip=[0,0,0],b=a,tipB=tip)=>({wingL:wl(...a),wingL2:wl(...tip),wingR:wr(...b),wingR2:wr(...tipB)});
// Antennae: back sweeps both toward the tail, out spreads them, curl bends the plume.
const ants=(back=0,out=0,curl=0)=>({
  antL:[[-back*.45,0,-out*.5],[-back*.35-curl,0,-out*.3],[-back*.2-curl,0,-out*.2]],
  antR:[[-back*.45,0,out*.5],[-back*.35-curl,0,out*.3],[-back*.2-curl,0,out*.2]]
});
// Legs carried by the body instead of planted on the field.
const air=(fore,hind)=>({
  FL:{pin:0,b:fore},FR:{pin:0,b:[-fore[0],fore[1],fore[2]]},
  HL:{pin:0,b:hind},HR:{pin:0,b:[-hind[0],hind[1],hind[2]]}
});
const tucked=air([-.01,.075,.03],[-.01,.08,.07]);
const dangling=air([0,.03,.02],[0,.022,.03]);
const diving=air([0,.02,.1],[0,.05,-.12]);
const planted=(spread=0,fore=0,hind=0)=>({
  FL:{g:[spread,0,fore]},FR:{g:[-spread,0,fore]},HL:{g:[spread,0,hind]},HR:{g:[-spread,0,hind]}
});

// ── Upright stance ─────────────────────────────────────────────────────
// Waiting and fighting happen on the hind paws: the back stands almost
// straight, the head sits level on top, the fore paws hang in front of the
// belly and the tail sticks out behind. While upright the third scale is
// the body's height.
const lean=-70,bow=-6,nod=70,sit=16;
const torso=(lean+bow)*Math.PI/180;
// The field's forward and up, as the chest sees them.
const ahead=[-Math.sin(-torso),Math.cos(torso)],above=[Math.cos(torso),Math.sin(-torso)];
// A fore paw while upright. At rest it hangs a little ahead of the shoulder.
// reach pushes it forward, raise lifts it, side spreads it from the middle.
const arm=(reach=0,raise=0,side=0)=>{
  const f=.06+reach,u=-.15+raise;
  return {pin:0,b:[side,.18+f*ahead[0]+u*above[0],-.01+f*ahead[1]+u*above[1]]};
};
const arms=(reach=0,raise=0,side=0)=>({FL:arm(reach,raise,side),FR:arm(reach,raise,-side)});
const feet=(spread=.015,forward=.2)=>({HL:{g:[spread,0,forward]},HR:{g:[-spread,0,forward]}});
export const up=P({root:{p:[0,.1,.05],r:[lean,0,0]},chest:[bow,0,0],head:[nod,0,0],hips:[sit,0,0],rump:[30,0,0],pom:[6,0,0],
  ...arms(),...feet(),...wings([10,14,6],[4,2,0])});
const U=change=>pose(up,change);

// ── Idle ────────────────────────────────────────────────────────────────
const idle={name:'Idle',label:'대기',duration:2.4,loop:true,ms:cels(16,150),pose:u=>{
  const breath=Math.sin(tau*u),late=Math.sin(tau*(u-.1));
  // One quick wing shiver per loop keeps the stillness alive.
  const near=((u-.62+1.5)%1-.5)/.05,shiver=Math.exp(-near*near),flick=shiver*Math.sin(tau*u*13);
  return U({root:{p:[0,.096+.008*breath,.05],r:[lean+.8*late,0,0],s:[1-.01*breath,1,1+.012*breath]},
    chest:[bow-1.5*breath,0,0],head:[nod+1.5*late,0,0],pom:[6+3*late,7*Math.sin(tau*(u-.3)),0],
    FL:arm(0,.012*breath),FR:arm(0,.012*late),
    ...wings([10+3*late+9*shiver+5*flick,14+10*shiver,6+4*shiver],[4+3*flick,2+2*shiver,0]),
    ...ants(-4*late,3*breath)});
}};

// ── Locomotion ──────────────────────────────────────────────────────────
// One leg's path. While it carries weight the paw moves back at ground speed,
// so it stays on its spot in the field. Then it lifts and swings forward.
function stride(phase,duty,travel,lift,centre=0){
  const f=phase-Math.floor(phase);
  // Pointing the toes down pivots on the toes: the ankle rises to keep them on the field.
  const heel=toe=>toe<0?.07*Math.sin(-toe*Math.PI/180):0;
  if(f<duty){
    const k=f/duty,toe=k>.7?-16*(k-.7)/.3:0;
    return {g:[0,heel(toe),centre+travel*(.5-k)],toe};
  }
  const k=(f-duty)/(1-duty),e=k*k*(3-2*k),toe=-16*(1-k)**3+10*k**4;
  return {g:[0,heel(toe)+lift*Math.sin(Math.PI*k)**.8,centre+travel*(e-.5)],toe};
}
// World distance covered by one full cycle of each gait.
export const strides={walk:.74,run:1.44};
const walkDuty=.3;
const walk={name:'Walk',label:'걷기',duration:strides.walk/2.55,loop:true,fps:120,
  ms:cels(8,strides.walk/2.55*125),pose:u=>{
    const a=tau*u,travel=strides.walk*walkDuty;
    const down=Math.cos(2*(a-tau*walkDuty/2));  // 1 in the middle of each diagonal's support
    const lean=Math.cos(a-tau*walkDuty/2);       // 1 while the left fore paw carries weight
    const reach=Math.cos(a);                     // 1 as the left fore paw lands
    return P({root:{p:[.006*lean,-.012-.018*down,0],r:[1.5*Math.sin(2*a),0,-2.2*lean]},
      chest:[1.5*down,-5*reach,0],hips:[-1*down,5*reach,0],head:[-2*down,4*reach,1.5*lean],
      rump:[2*down,-4*reach,0],
      ...wings([9-6*down,7,5],[3-4*down,3,0]),...ants(13+4*down),
      FL:stride(u,walkDuty,travel,.07,.012),HR:stride(u-.04,walkDuty,travel,.06),
      FR:stride(u+.5,walkDuty,travel,.07,.012),HL:stride(u+.46,walkDuty,travel,.06)});
  }};

// Phase 0 lands the hind paws. The body opens out in the air, lands on the
// fore paws, then gathers. The wings beat once per bound.
function cycle(keys){
  const f=keyed([...keys,[keys[0][0]+1,keys[0][1],keys[0][2]]]);
  return u=>{
    let x=u-Math.floor(u);
    if(x<keys[0][0])x+=1;
    return f(x);
  };
}
const runDuty=.2;
const runBody=cycle([
  [0,P({root:{p:[0,-.03,0],r:[-5,0,0],s:[1.03,1.04,.94]},hips:[-12,0,0],chest:[3,0,0],head:[3,0,0],
    ...wings([30,10,10],[8,4,0]),...ants(20)})],
  [.12,P({root:{p:[0,-.05,0],r:[-7,0,0],s:[1.03,.97,1]},hips:[-5,0,0],chest:[-2,0,0],head:[8,0,0],
    ...wings([6,14,4],[-6,4,0]),...ants(22)})],
  [.3,P({root:{p:[0,.04,0],r:[-3,0,0],s:[.95,.95,1.1]},hips:[11,0,0],chest:[-7,0,0],head:[8,0,0],
    ...wings([2,20,4],[-4,6,0]),...ants(34)})],
  [.48,P({root:{p:[0,-.02,0],r:[4,0,0],s:[.98,.98,1.04]},hips:[5,0,0],chest:[1,0,0],head:[-4,0,0],
    ...wings([14,14,6],[2,4,0]),...ants(26)})],
  [.6,P({root:{p:[0,-.04,0],r:[5,0,0],s:[1.03,.98,.97]},hips:[-4,0,0],chest:[4,0,0],head:[-7,0,0],
    ...wings([26,10,8],[6,4,0]),...ants(20)})],
  [.82,P({root:{p:[0,.012,0],r:[2,0,0],s:[1.04,1.05,.92]},hips:[-16,0,0],chest:[8,0,0],head:[-7,0,0],
    ...wings([40,8,12],[10,4,0]),...ants(24)})]
]);
const run={name:'Run',label:'달리기',duration:strides.run/4.75,loop:true,fps:120,
  ms:cels(8,strides.run/4.75*125),pose:u=>{
    const travel=strides.run*runDuty;
    return pose(runBody(u),{
      HL:stride(u,runDuty,travel,.1,.07),HR:stride(u-.05,runDuty,travel,.1,.07),
      FL:stride(u-.46,runDuty,travel,.09,.03),FR:stride(u-.53,runDuty,travel,.09,.03)});
  }};

// ── Roll ────────────────────────────────────────────────────────────────
// The field lifts the actor between 97 and 346 ms. One forward turn fits inside.
const ball=turn=>P({root:{r:[turn,0,0],s:[1.06,1.06,.9]},chest:[26,0,0],head:[30,0,0],hips:[-24,0,0],
  rump:[-10,0,0],...tucked,...wings([-6,-4,-6],[-4,0,0]),...ants(36)});
const roll={name:'Roll',label:'구르기',duration:.465,ms:[38,34,32,30,30,30,30,30,30,32,34,36,38,41],pose:keyed([
  [0,stand],
  [.045,P({root:{p:[0,-.06,.01],r:[12,0,0],s:[1.06,.88,1.03]},chest:[8,0,0],head:[10,0,0],
    ...wings([-4,-2,-4]),...ants(10)}),'out'],
  [.097,P({root:{p:[0,-.01,.03],r:[42,0,0],s:[.96,1.06,.98]},chest:[18,0,0],head:[22,0,0],hips:[-8,0,0],
    FL:{pin:0,b:[-.01,.19,-.07]},FR:{pin:0,b:[.01,.19,-.07]},HL:{toe:-25},HR:{toe:-25},
    ...wings([-6,-4,-6]),...ants(30)}),'in'],
  [.16,ball(105),'lin'],[.22,ball(190),'lin'],[.28,ball(275),'lin'],
  [.346,P({root:{p:[0,-.02,0],r:[352,0,0]},chest:[10,0,0],head:[4,0,0],
    FL:{g:[0,0,.03]},FR:{g:[0,0,.03]},HL:{pin:0,b:[-.01,.05,.05]},HR:{pin:0,b:[.01,.05,.05]},
    ...wings([20,30,10]),...ants(18)}),'lin'],
  [.385,P({root:{p:[0,-.07,0],r:[366,0,0],s:[1.08,.86,1.04]},chest:[4,0,0],head:[-6,0,0],
    ...wings([34,44,16],[10,8,0]),...ants(-10,6)}),'out'],
  [.465,P({root:{r:[360,0,0]}})]
])};

// ── Light attacks ───────────────────────────────────────────────────────
// Times follow src/attacks.js. The contact drawing starts exactly at the impact.
// Every strike starts and ends upright. Turning the root spins the body about
// the field's vertical; the third chest angle twists the shoulders about the spine.
const strike=(name,label,keys)=>({name,label,duration:pilot[name].duration/1000,ms:pilot[name].ms,pose:keyed(keys)});

// 1 · the left wing cocks behind the shoulder, then whips across the front.
const atk1=strike('atk1','1타',[
  [0,up],
  [.06,U({root:{p:[.01,.08,.02],r:[lean-4,22,3]},chest:[-8,0,16],head:[nod,0,-6],
    ...wings([34,74,20],[6,10,0],[10,30,6],[0,0,0]),...ants(-6,4),FL:arm(-.02,.05,.03)}),'out'],
  [.11,U({root:{p:[-.015,.075,.1],r:[lean+14,-30,-4],s:[.97,.98,1.06]},chest:[-4,0,-26],head:[nod-4,0,8],
    ...wings([-44,102,-6],[-8,12,0],[16,40,6],[0,0,0]),...ants(24),FL:arm(.1,.02,-.02),FR:arm(-.02,0)}),'whip'],
  [.143,U({root:{p:[-.015,.075,.105],r:[lean+16,-34,-4],s:[.99,.99,1.03]},chest:[-4,0,-30],head:[nod-4,0,8],
    ...wings([-50,106,-8],[-10,16,0],[18,42,6],[0,0,0]),...ants(10),FL:arm(.1,.02,-.02),FR:arm(-.02,0)}),'out'],
  [.2,U({root:{p:[-.01,.09,.08],r:[lean+6,-16,-2]},chest:[-8,0,-16],
    ...wings([-10,80,4],[0,6,0],[12,36,8],[0,0,0]),FL:arm(.04,.01)})],
  [.34,up]
]);

// 2 · the right wing lifts overhead, then chops down through the front.
const atk2=strike('atk2','2타',[
  [0,up],
  [.065,U({root:{p:[-.01,.115,.03],r:[lean-8,-16,-3],s:[.98,.98,1.05]},chest:[-12,0,-14],head:[nod-4,0,4],
    ...wings([10,34,6],[0,0,0],[24,150,10],[8,8,4]),...ants(-8,4),FR:arm(-.02,.1,-.03)}),'out'],
  [.118,U({root:{p:[.015,.06,.1],r:[lean+22,24,4],s:[1.03,1.05,.94]},chest:[0,0,22],head:[nod-8,0,-6],
    ...wings([14,40,6],[0,0,0],[-52,98,-8],[-8,12,0]),...ants(22),FR:arm(.1,-.03,.02),FL:arm(-.02,0)}),'whip'],
  [.154,U({root:{p:[.015,.055,.105],r:[lean+24,28,4],s:[1.04,1.05,.93]},chest:[0,0,26],head:[nod-8,0,-6],
    ...wings([16,42,6],[0,0,0],[-58,102,-8],[-10,16,0]),...ants(8),FR:arm(.1,-.04,.02),FL:arm(-.02,0)}),'out'],
  [.23,U({root:{p:[.01,.08,.08],r:[lean+8,12,2]},chest:[-6,0,10],
    ...wings([12,36,8],[0,0,0],[-14,80,4],[0,6,0]),FR:arm(.04,0)})],
  [.36,up]
]);

// 3 · a full turn to the left on the spot, both wings level like a top.
const whirl=(turn,lift=0,open=92)=>U({root:{p:[0,.11,.05],r:[lean+6,turn,0],s:[1.05,1.05,.95]},
  HL:{pin:0,b:[0,.03,.04]},HR:{pin:0,b:[0,.03,.04]},...arms(0,.02,.02),
  ...wings([lift,open,10],[4,8,4]),...ants(28,6)});
const atk3=strike('atk3','3타',[
  [0,up],
  [.06,U({root:{p:[0,.06,.05],r:[lean+4,-30,0],s:[1.04,1.04,.93]},chest:[-8,0,-12],
    ...wings([20,50,8]),...ants(-4,4)}),'out'],
  [.13,whirl(8,10,70),'in'],
  [.198,whirl(180),'lin'],
  [.272,whirl(350),'lin'],
  [.33,U({root:{p:[0,.06,.05],r:[lean+6,372,0],s:[1.05,1.05,.92]},chest:[-8,0,8],
    ...wings([6,60,8],[4,8,0]),...ants(10,6)}),'out'],
  [.4,U({root:{p:[0,.09,.05],r:[lean,358,0]},...wings([12,40,8])})],
  [.48,U({root:{r:[lean,360,0]}})]
]);

// 4 · a back flip off the hind paws that ends hanging on beating wings.
const flip=(turn,spread)=>P({root:{p:[0,.16,0],r:[turn,0,0],s:[1.04,1.04,.94]},chest:[-10,0,0],head:[-12,0,0],hips:[14,0,0],
  ...tucked,...wings(spread,[6,8,4]),...ants(20,4)});
const hang=-62;
const hoverPose=U({root:{p:[0,0,0],r:[hang,0,0]},chest:[bow,0,0],head:[nod-10,0,0],hips:[8,0,0],rump:[20,0,0],
  ...arms(0,.02,.02),HL:{pin:0,b:[0,.022,.03]},HR:{pin:0,b:[0,.022,.03]},
  ...wings([20,105,10],[10,8,4]),...ants(-6,6)});
const atk4=strike('atk4','4타',[
  [0,up],
  [.05,U({root:{p:[0,.03,.05],r:[lean+12,0,0],s:[1.05,1.05,.88]},chest:[-2,0,0],head:[nod-8,0,0],
    ...wings([4,20,0]),...ants(8)}),'out'],
  [.085,U({root:{p:[0,.13,.03],r:[lean-22,0,0],s:[.96,.96,1.1]},chest:[-14,0,0],head:[nod-10,0,0],
    ...arms(0,.08),...wings([20,60,8]),...ants(26)}),'in'],
  [.199,flip(-172,[18,52,22]),'lin'],
  [.3,flip(-300,[22,50,18]),'lin'],
  [.37,pose(hoverPose,{root:{r:[-360+hang+8,0,0]},...wings([24,140,12],[12,8,4])}),'out'],
  [.416,pose(hoverPose,{root:{r:[-360+hang,0,0]}}),'io'],
  // The drawings after the hover play only when no follow-up arrives.
  [.45,pose(hoverPose,{root:{r:[-360+hang-4,0,0],s:[.97,.97,1.05]},
    ...wings([24,136,12],[14,8,4]),...ants(-16,6)}),'in'],
  [.473,U({root:{r:[-360+lean,0,0],s:[.98,.98,1.04]},...wings([22,130,12],[12,8,4]),...ants(-14,6)}),'lin'],
  [.495,U({root:{p:[0,.04,.05],r:[-360+lean+10,0,0],s:[1.07,1.07,.86]},
    ...wings([6,70,4],[-4,6,0]),...ants(-20,10)}),'out'],
  [.52,U({root:{p:[0,.08,.05],r:[-360+lean,0,0],s:[1.02,1.02,.96]},...wings([10,44,8]),...ants(-8,6)})]
]);
// Wing beats while the fourth hit hangs in the air.
const hover={name:'Hover',label:'체공',duration:.14,loop:true,fps:240,ms:cels(4,35),pose:u=>{
  const beat=Math.cos(tau*u);
  return pose(hoverPose,{root:{p:[0,-.012*beat,0]},
    ...wings([20+6*beat,105+28*beat,10],[4+10*beat,8,4]),...ants(-6+6*beat,6)});
}};

// 5 · winds up above the target, folds the wings and dives, then lands on the
// hind paws with both wings flung open.
const slam=(depth=1,front=-16)=>U({root:{p:[0,.1-.09*depth,.07],r:[lean+16*depth,0,0],s:[1+.12*depth,1+.1*depth,1-.2*depth]},
  chest:[bow+6*depth,0,0],head:[nod-20*depth,0,0],...feet(.04,.2),...arms(.06,-.06,.05),
  ...wings([front,98,6],[-6,10,0]),...ants(-24,10)});
const atk5=strike('atk5','5타',[
  [0,hoverPose],
  [.084,pose(hoverPose,{root:{p:[0,.02,-.02],r:[hang-12,0,0],s:[.96,.96,1.07]},chest:[bow-6,0,0],head:[nod-4,0,0],
    ...wings([30,156,16],[14,6,8]),...ants(-10,4)}),'out'],
  [.125,P({root:{p:[0,0,.03],r:[58,0,0],s:[.92,.92,1.16]},chest:[6,0,0],head:[-30,0,0],...diving,
    ...wings([-8,2,-6],[-6,0,0]),...ants(40)}),'whip'],
  [.2,P({root:{p:[0,0,.03],r:[62,0,0],s:[.9,.9,1.18]},chest:[6,0,0],head:[-32,0,0],...diving,
    ...wings([-8,2,-6],[-6,0,0]),...ants(44)}),'lin'],
  [.228,slam(1),'whip'],
  [.3,slam(.86,-12),'out'],
  [.36,U({root:{p:[0,.12,.05],s:[.97,.97,1.05]},...wings([30,80,14],[10,8,4]),...ants(12,4)}),'out'],
  [.455,U({root:{p:[0,.09,.05]},...wings([14,44,8]),...ants(-4,2)})],
  [.65,up]
]);

// ── Finishers ───────────────────────────────────────────────────────────
// All five share one timing: the impact drawing starts at 300 ms.
const finisher=(n,label,keys)=>({name:'heavy'+n,label,duration:pilot.atk_heavy.duration/1000,
  ms:pilot.atk_heavy.ms,pose:keyed(keys)});

// After the first hit: sink back, then step in and burst both wings open.
const heavy1=finisher(1,'강 · 1타 뒤',[
  [0,up],
  [.12,U({root:{p:[0,.06,-.02],r:[lean-6,0,0],s:[1.04,1.04,.92]},chest:[-10,0,0],head:[nod+2,0,0],
    ...arms(-.03,.02),...wings([26,30,12],[8,4,4]),...ants(-8,4)}),'out'],
  [.186,U({root:{p:[0,.055,-.03],r:[lean-8,0,0],s:[1.05,1.05,.9]},chest:[-10,0,0],head:[nod+2,0,0],
    ...arms(-.03,.02),...wings([30,28,14],[10,4,4]),...ants(-10,4)}),'lin'],
  [.27,U({root:{p:[0,.09,.14],r:[lean+30,0,0],s:[.94,.94,1.14]},chest:[-2,0,0],head:[nod-20,0,0],
    ...arms(.12,.02),...feet(.015,.24),...wings([10,20,0],[-6,0,0]),...ants(44)}),'whip'],
  [.3,U({root:{p:[0,.07,.18],r:[lean+24,0,0],s:[1.06,1.06,.92]},chest:[-4,0,0],head:[nod-14,0,0],
    ...arms(.13,0,.03),...feet(.015,.28),...wings([-20,96,4],[0,10,0]),...ants(-12,8)}),'whip'],
  [.36,U({root:{p:[0,.075,.175],r:[lean+22,0,0],s:[1.05,1.05,.94]},chest:[-4,0,0],head:[nod-14,0,0],
    ...arms(.13,0,.03),...feet(.015,.28),...wings([-24,100,2],[0,12,0]),...ants(-6,8)}),'out'],
  [.5,U({root:{p:[0,.09,.09]},...arms(.03,0),HL:{g:[.015,.02,.23]},HR:{g:[-.015,.006,.22]},...wings([8,50,8])})],
  [.62,up]
]);

// After the second: stretch tall with the wings wide, then clap them forward.
const heavy2=finisher(2,'강 · 2타 뒤',[
  [0,up],
  [.13,U({root:{p:[0,.13,.03],r:[lean-12,0,0],s:[.97,.97,1.06]},chest:[-12,0,0],head:[nod+6,0,0],
    ...arms(-.02,.1,.04),...wings([36,84,20],[10,10,6]),...ants(-6,6)}),'out'],
  [.2,U({root:{p:[0,.135,.025],r:[lean-14,0,0],s:[.96,.96,1.07]},chest:[-13,0,0],head:[nod+8,0,0],
    ...arms(-.02,.11,.04),...wings([40,80,22],[12,10,6]),...ants(-8,6)}),'lin'],
  [.3,U({root:{p:[0,.05,.1],r:[lean+26,0,0],s:[1.07,1.07,.88]},chest:[0,0,0],head:[nod-16,0,0],
    ...arms(.12,-.02,-.03),...wings([-58,100,0],[0,14,0]),...ants(26)}),'whip'],
  [.345,U({root:{p:[0,.05,.1],r:[lean+25,0,0],s:[1.06,1.06,.9]},chest:[0,0,0],head:[nod-16,0,0],
    ...arms(.12,-.02,-.03),...wings([-62,104,0],[0,18,0]),...ants(8)}),'out'],
  [.47,U({root:{p:[0,.09,.07]},...arms(.03,0),...wings([0,60,8])})],
  [.62,up]
]);

// After the third: two full turns on the spot.
const heavy3=finisher(3,'강 · 3타 뒤',[
  [0,up],
  [.1,U({root:{p:[0,.05,.05],r:[lean+4,-40,0],s:[1.05,1.05,.9]},chest:[-8,0,-14],
    ...wings([20,40,10]),...ants(-4,4)}),'out'],
  [.13,whirl(-24,10,70),'in'],
  [.3,whirl(430,4,96),'lin'],
  [.42,whirl(740,2,92),'lin'],
  [.47,U({root:{p:[0,.05,.05],r:[lean+6,730,0],s:[1.06,1.06,.9]},chest:[-8,0,8],
    ...wings([6,60,8],[4,8,0]),...ants(10,6)}),'out'],
  [.62,U({root:{r:[lean,720,0]}})]
]);

// After the fourth: gather in the air, then plunge and land with both wings flat.
const heavy4=finisher(4,'강 · 4타 뒤',[
  [0,hoverPose],
  [.11,pose(hoverPose,{root:{p:[0,.01,0],r:[hang-10,0,0],s:[.95,.95,1.08]},chest:[bow-4,0,0],head:[nod-4,0,0],
    ...wings([36,150,20],[12,4,8]),...ants(-12,4)}),'out'],
  [.186,pose(hoverPose,{root:{p:[0,.015,0],r:[hang-12,0,0],s:[.94,.94,1.09]},chest:[bow-5,0,0],head:[nod-2,0,0],
    ...wings([40,154,22],[14,4,8]),...ants(-14,4)}),'lin'],
  [.25,P({root:{r:[70,0,0],s:[.9,.9,1.2]},chest:[6,0,0],head:[-38,0,0],...diving,
    ...wings([-8,0,-6],[-6,0,0]),...ants(46)}),'whip'],
  [.3,slam(1.05,-20),'whip'],
  [.37,slam(.9,-16),'out'],
  [.44,U({root:{p:[0,.12,.05],s:[.96,.96,1.06]},...wings([30,80,14],[10,8,4]),...ants(12,4)}),'out'],
  [.55,U({root:{p:[0,.09,.05]},...wings([12,40,8])})],
  [.62,up]
]);

// After the fifth: rise tall with the wings overhead, then bring everything down.
const heavy5=finisher(5,'강 · 5타 뒤',[
  [0,up],
  [.15,U({root:{p:[0,.11,.02],r:[lean-14,0,0],s:[.96,.96,1.07]},chest:[-12,0,0],head:[nod+8,0,0],
    ...arms(-.02,.12,.03),...wings([12,136,10],[8,8,6]),...ants(-14,8)}),'out'],
  [.255,U({root:{p:[0,.11,.015],r:[lean-16,0,0],s:[.95,.95,1.08]},chest:[-13,0,0],head:[nod+10,0,0],
    ...arms(-.02,.13,.03),...wings([14,140,12],[10,8,6]),...ants(-16,8)}),'lin'],
  [.3,pose(slam(1.05,-56),{...arms(.1,-.08,.04),...ants(-30,14)}),'whip'],
  [.38,pose(slam(.9,-50),{...arms(.1,-.08,.04),...ants(-22,14)}),'out'],
  [.45,U({root:{p:[0,.12,.05],s:[.97,.97,1.05]},...wings([26,80,14],[10,8,4]),...ants(12,4)}),'out'],
  [.55,U({root:{p:[0,.09,.05]},...wings([12,42,8])})],
  [.62,up]
]);

// ── Charge ──────────────────────────────────────────────────────────────
// Four drawings to gather, ten that repeat while held, four to let go.
const gather=(pulse=0)=>U({root:{p:[0,.065-.006*pulse,.05],r:[lean+6,0,0],s:[1.04+.01*pulse,1.04,.93-.012*pulse]},
  chest:[bow,0,0],head:[nod-2,0,0],...arms(.02,.03+.01*pulse,.02),
  ...wings([30+9*pulse,70,16],[10+6*pulse,6,4]),...ants(-10+7*pulse,8)});
const chargeIn=keyed([[0,up],[.2,gather(),'out']]);
const chargeOut=keyed([[0,gather()],
  [.045,U({root:{p:[0,.12,.05],s:[.96,.96,1.07]},...arms(.06,.1,.08),...wings([-6,100,6],[0,10,0]),...ants(14,6)}),'whip'],
  [.18,up]]);
const charge={name:'Charge',label:'기 모으기',duration:1.047,ms:[...cels(4,50),...cels(10,1000/15),...cels(4,45)],
  pose:t=>t<.2?chargeIn(t):t<.867?gather(Math.sin(tau*(t-.2)/.667*3)):chargeOut(t-.867)};

export const clips=[idle,walk,run,roll,atk1,atk2,atk3,atk4,hover,atk5,heavy1,heavy2,heavy3,heavy4,heavy5,charge];
