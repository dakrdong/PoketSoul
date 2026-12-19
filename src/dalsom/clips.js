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

// ── Idle ────────────────────────────────────────────────────────────────
const idle={name:'Idle',label:'대기',duration:2.4,loop:true,ms:cels(16,150),pose:u=>{
  const breath=Math.sin(tau*u),late=Math.sin(tau*(u-.1));
  // One quick wing shiver per loop keeps the stillness alive.
  const near=((u-.62+1.5)%1-.5)/.05,shiver=Math.exp(-near*near),flick=shiver*Math.sin(tau*u*13);
  return P({root:{p:[0,-.007+.009*breath,0],s:[1-.01*breath,1+.014*breath,1]},
    chest:[-1.6*breath,0,0],head:[1.4*late,0,0],pom:[3*late,6*Math.sin(tau*(u-.3)),0],
    ...wings([3+3*late+9*shiver+5*flick,3+8*shiver,2+4*shiver],[3*flick,2*shiver,0]),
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
const strike=(name,label,keys)=>({name,label,duration:pilot[name].duration/1000,ms:pilot[name].ms,pose:keyed(keys)});

// 1 · the left wing whips from behind the shoulder across the front.
const atk1=strike('atk1','1타',[
  [0,stand],
  [.06,P({root:{p:[.01,-.03,-.035],r:[-2,14,3]},chest:[0,22,-4],head:[0,-30,0],hips:[0,-4,0],
    ...wings([30,70,24],[6,10,0],[-4,-4,0],[0,0,0]),...ants(-6,4),FL:{g:[0,.03,-.02]}}),'out'],
  [.11,P({root:{p:[-.015,-.045,.07],r:[4,-24,-4],s:[.97,.97,1.07]},chest:[3,-32,5],head:[-2,18,0],
    ...wings([8,110,8],[0,12,0],[4,10,2],[0,0,0]),...ants(24),FL:{g:[-.02,0,.07]}}),'whip'],
  [.143,P({root:{p:[-.015,-.04,.075],r:[5,-28,-4],s:[.99,.99,1.03]},chest:[3,-36,5],head:[-2,22,0],
    ...wings([6,116,6],[0,16,0],[6,12,2],[0,0,0]),...ants(10),FL:{g:[-.02,0,.07]}}),'out'],
  [.2,P({root:{p:[-.01,-.02,.04],r:[2,-14,-2]},chest:[0,-20,0],head:[0,14,0],
    ...wings([14,84,14],[2,6,0],[4,6,0],[0,0,0]),FL:{g:[-.01,.02,.04]}})],
  [.34,stand]
]);

// 2 · the right wing rises, then chops down across the body.
const atk2=strike('atk2','2타',[
  [0,stand],
  [.065,P({root:{p:[-.01,.005,-.03],r:[-9,-12,-4],s:[.98,1.04,.98]},chest:[-8,-16,0],head:[8,22,0],
    ...wings([0,-2,0],[0,0,0],[76,36,30],[12,6,6]),...ants(-8,4),FR:{g:[0,.035,-.02]}}),'out'],
  [.118,P({root:{p:[.015,-.05,.06],r:[9,22,5],s:[1.03,.94,1.05]},chest:[8,30,-4],head:[-4,-18,0],
    ...wings([4,10,2],[0,0,0],[-6,110,-8],[-4,12,0]),...ants(22),FR:{g:[.02,0,.07]}}),'whip'],
  [.154,P({root:{p:[.015,-.055,.065],r:[10,26,5],s:[1.04,.93,1.03]},chest:[8,34,-4],head:[-4,-22,0],
    ...wings([6,12,2],[0,0,0],[-10,116,-8],[-6,16,0]),...ants(8),FR:{g:[.02,0,.07]}}),'out'],
  [.23,P({root:{p:[.01,-.025,.035],r:[3,12,2]},chest:[2,18,0],head:[0,-12,0],
    ...wings([4,6,0],[0,0,0],[10,80,8],[2,6,0]),FR:{g:[.01,.02,.04]}})],
  [.36,stand]
]);

// 3 · a full turn to the left with both wings spread, the tips passing the front at the impact.
const whirl=(turn,lift=22,open=80)=>P({root:{p:[0,.01,0],r:[0,turn,0],s:[1.06,.94,1.06]},head:[0,10,0],
  ...tucked,...wings([lift,open,26],[6,8,4]),...ants(28,6)});
const atk3=strike('atk3','3타',[
  [0,stand],
  [.06,P({root:{p:[0,-.045,0],r:[0,-30,0],s:[1.05,.92,1.05]},chest:[0,-12,0],head:[0,24,0],
    ...wings([10,22,8]),...ants(-4,4)}),'out'],
  [.13,whirl(8,16,60),'in'],
  [.198,whirl(180),'lin'],
  [.272,whirl(350),'lin'],
  [.33,P({root:{p:[0,-.05,0],r:[0,372,0],s:[1.06,.9,1.06]},chest:[0,8,0],head:[0,-10,0],
    ...wings([14,44,12],[4,8,0]),...ants(10,6)}),'out'],
  [.4,P({root:{p:[0,-.012,0],r:[0,358,0]},...wings([6,12,4])})],
  [.48,P({root:{r:[0,360,0]}})]
]);

// 4 · a back flip that throws both wings up through the front and ends hovering.
const flip=(turn,spread)=>P({root:{p:[0,.16,0],r:[turn,0,0],s:[1.04,1.04,.94]},chest:[-10,0,0],head:[-12,0,0],hips:[14,0,0],
  ...tucked,...wings(spread,[6,8,4]),...ants(20,4)});
const hoverPose=P({root:{r:[-4,0,0]},chest:[-4,0,0],head:[6,0,0],...dangling,
  ...wings([50,58,24],[10,8,4]),...ants(-6,6)});
const atk4=strike('atk4','4타',[
  [0,stand],
  [.05,P({root:{p:[0,-.07,0],r:[8,0,0],s:[1.06,.88,1.03]},chest:[6,0,0],head:[-4,0,0],
    ...wings([-4,-2,-4]),...ants(8)}),'out'],
  [.085,P({root:{p:[0,.01,-.01],r:[-18,0,0],s:[.95,1.1,.97]},chest:[-8,0,0],head:[-6,0,0],
    FL:{pin:0,b:[-.01,.06,.03]},FR:{pin:0,b:[.01,.06,.03]},HL:{toe:-25},HR:{toe:-25},
    ...wings([4,12,4]),...ants(26)}),'in'],
  [.199,flip(-172,[18,52,22]),'lin'],
  [.3,flip(-300,[22,50,18]),'lin'],
  [.37,pose(hoverPose,{root:{r:[-352,0,0]},...wings([62,50,28],[12,8,4])}),'out'],
  [.416,pose(hoverPose,{root:{r:[-364,0,0]}}),'io'],
  // The drawings after the hover play only when no follow-up arrives.
  [.45,pose(hoverPose,{root:{r:[-366,0,0],s:[.97,1.05,.97]},...air([0,-.004,.02],[0,-.004,.01]),
    ...wings([68,46,30],[14,8,4]),...ants(-16,6)}),'in'],
  [.473,P({root:{r:[-360,0,0],s:[.98,1.04,.98]},...wings([64,48,28],[12,8,4]),...ants(-14,6)}),'lin'],
  [.495,P({root:{p:[0,-.07,0],r:[-360,0,0],s:[1.08,.86,1.04]},chest:[4,0,0],head:[-4,0,0],
    ...wings([2,34,4],[-4,6,0]),...ants(-20,10)}),'out'],
  [.52,P({root:{p:[0,-.03,0],r:[-360,0,0],s:[1.03,.95,1.02]},...wings([8,20,6]),...ants(-8,6)})]
]);
// Wing beats while the fourth hit hangs in the air.
const hover={name:'Hover',label:'체공',duration:.14,loop:true,fps:240,ms:cels(4,35),pose:u=>{
  const beat=Math.cos(tau*u);
  return pose(hoverPose,{root:{p:[0,-.012*beat,0],r:[-4,0,0]},
    ...wings([32+26*beat,58,24+6*beat],[4+10*beat,8,4]),...ants(-6+6*beat,6)});
}};

// 5 · winds up above the target, folds the wings and dives, then lands with both wings flung open.
const atk5=strike('atk5','5타',[
  [0,hoverPose],
  [.084,P({root:{p:[0,.02,-.02],r:[-28,0,0],s:[.96,1.07,.96]},chest:[-10,0,0],head:[14,0,0],...tucked,
    ...wings([82,30,36],[14,6,8]),...ants(-10,4)}),'out'],
  [.125,P({root:{p:[0,0,.03],r:[58,0,0],s:[.92,.92,1.16]},chest:[6,0,0],head:[-30,0,0],...diving,
    ...wings([-8,2,-6],[-6,0,0]),...ants(40)}),'whip'],
  [.2,P({root:{p:[0,0,.03],r:[62,0,0],s:[.9,.9,1.18]},chest:[6,0,0],head:[-32,0,0],...diving,
    ...wings([-8,2,-6],[-6,0,0]),...ants(44)}),'lin'],
  [.228,P({root:{p:[0,-.085,.02],r:[6,0,0],s:[1.14,.8,1.08]},chest:[8,0,0],head:[6,0,0],
    ...planted(.03,.04,-.02),...wings([-10,96,6],[-6,10,0]),...ants(-24,10)}),'whip'],
  [.3,P({root:{p:[0,-.075,.02],r:[5,0,0],s:[1.12,.83,1.07]},chest:[7,0,0],head:[5,0,0],
    ...planted(.03,.04,-.02),...wings([-6,92,8],[-4,10,0]),...ants(-18,10)}),'out'],
  [.36,P({root:{p:[0,0,.01],s:[.97,1.05,.98]},...planted(.02,.03,-.01),
    ...wings([36,64,22],[10,8,4]),...ants(12,4)}),'out'],
  [.455,P({root:{p:[0,-.012,0]},...planted(.01,.01,0),...wings([10,18,6]),...ants(-4,2)})],
  [.65,stand]
]);

// ── Finishers ───────────────────────────────────────────────────────────
// All five share one timing: the impact drawing starts at 300 ms.
const finisher=(n,label,keys)=>({name:'heavy'+n,label,duration:pilot.atk_heavy.duration/1000,
  ms:pilot.atk_heavy.ms,pose:keyed(keys)});

// After the first hit: sink back, then dart forward and burst the wings open.
const heavy1=finisher(1,'강 · 1타 뒤',[
  [0,stand],
  [.12,P({root:{p:[0,-.055,-.09],r:[-10,0,0],s:[1.05,.92,.95]},chest:[-6,0,0],head:[8,0,0],
    ...wings([52,22,26],[10,4,4]),...ants(-8,4)}),'out'],
  [.186,P({root:{p:[0,-.06,-.1],r:[-11,0,0],s:[1.06,.9,.94]},chest:[-6,0,0],head:[8,0,0],
    ...wings([58,20,28],[12,4,4]),...ants(-10,4)}),'lin'],
  [.27,P({root:{p:[0,-.03,.1],r:[6,0,0],s:[.9,.92,1.2]},chest:[4,0,0],head:[-8,0,0],
    FL:{g:[0,.02,.14]},FR:{g:[0,.02,.14]},...wings([-6,4,-4],[-6,0,0]),...ants(44)}),'whip'],
  [.3,P({root:{p:[0,-.045,.13],r:[10,0,0],s:[1.08,.9,1.06]},chest:[4,0,0],head:[-4,0,0],
    FL:{g:[0,0,.12]},FR:{g:[0,0,.12]},...wings([4,90,6],[0,10,0]),...ants(-12,8)}),'whip'],
  [.36,P({root:{p:[0,-.04,.125],r:[8,0,0],s:[1.06,.92,1.04]},chest:[4,0,0],head:[-4,0,0],
    FL:{g:[0,0,.12]},FR:{g:[0,0,.12]},...wings([0,94,4],[0,12,0]),...ants(-6,8)}),'out'],
  [.5,P({root:{p:[0,-.01,.04]},FL:{g:[0,.03,.05]},FR:{g:[0,.012,.03]},...wings([8,20,6])})],
  [.62,stand]
]);

// After the second: rear up with the wings wide, then clap them forward.
const heavy2=finisher(2,'강 · 2타 뒤',[
  [0,stand],
  [.13,P({root:{p:[0,.02,-.03],r:[-32,0,0],s:[.97,1.06,.97]},chest:[-10,0,0],head:[26,0,0],
    FL:{pin:0,b:[-.01,.05,.03]},FR:{pin:0,b:[.01,.05,.03]},
    ...wings([40,70,30],[10,10,6]),...ants(-6,6)}),'out'],
  [.2,P({root:{p:[0,.025,-.035],r:[-35,0,0],s:[.96,1.07,.96]},chest:[-11,0,0],head:[28,0,0],
    FL:{pin:0,b:[-.01,.055,.03]},FR:{pin:0,b:[.01,.055,.03]},
    ...wings([44,66,32],[12,10,6]),...ants(-8,6)}),'lin'],
  [.3,P({root:{p:[0,-.05,.05],r:[12,0,0],s:[1.08,.88,1.05]},chest:[8,0,0],head:[-6,0,0],
    FL:{g:[0,0,.05]},FR:{g:[0,0,.05]},...wings([-6,104,0],[0,14,0]),...ants(26)}),'whip'],
  [.345,P({root:{p:[0,-.05,.05],r:[11,0,0],s:[1.07,.9,1.04]},chest:[8,0,0],head:[-6,0,0],
    FL:{g:[0,0,.05]},FR:{g:[0,0,.05]},...wings([-8,108,0],[0,18,0]),...ants(8)}),'out'],
  [.47,P({root:{p:[0,-.01,.02]},FL:{g:[0,.02,.03]},FR:{g:[0,.008,.02]},...wings([16,50,12])})],
  [.62,stand]
]);

// After the third: two full turns, wings level like a spinning top.
const heavy3=finisher(3,'강 · 3타 뒤',[
  [0,stand],
  [.1,P({root:{p:[0,-.05,0],r:[0,-40,0],s:[1.05,.9,1.05]},chest:[0,-12,0],head:[0,26,0],
    ...wings([14,24,10]),...ants(-4,4)}),'out'],
  [.13,whirl(-24,18,60),'in'],
  [.3,whirl(430,24,86),'lin'],
  [.42,whirl(740,22,80),'lin'],
  [.47,P({root:{p:[0,-.06,0],r:[0,730,0],s:[1.07,.89,1.07]},chest:[0,8,0],head:[0,-10,0],
    ...wings([10,40,10],[4,8,0]),...ants(10,6)}),'out'],
  [.62,P({root:{r:[0,720,0]}})]
]);

// After the fourth: gather in the air, then plunge and slam both wings flat.
const heavy4=finisher(4,'강 · 4타 뒤',[
  [0,hoverPose],
  [.11,P({root:{p:[0,.01,0],r:[-30,0,0],s:[.95,1.08,.95]},chest:[-8,0,0],head:[20,0,0],...tucked,
    ...wings([74,18,36],[12,4,8]),...ants(-12,4)}),'out'],
  [.186,P({root:{p:[0,.015,0],r:[-33,0,0],s:[.94,1.09,.94]},chest:[-9,0,0],head:[22,0,0],...tucked,
    ...wings([78,16,38],[14,4,8]),...ants(-14,4)}),'lin'],
  [.25,P({root:{r:[70,0,0],s:[.9,.9,1.2]},chest:[6,0,0],head:[-38,0,0],...diving,
    ...wings([-8,0,-6],[-6,0,0]),...ants(46)}),'whip'],
  [.3,P({root:{p:[0,-.09,0],r:[4,0,0],s:[1.16,.78,1.1]},chest:[8,0,0],head:[8,0,0],
    ...planted(.035,.03,-.02),...wings([-14,92,-8],[-8,10,0]),...ants(-26,12)}),'whip'],
  [.37,P({root:{p:[0,-.08,0],r:[4,0,0],s:[1.13,.82,1.08]},chest:[7,0,0],head:[6,0,0],
    ...planted(.035,.03,-.02),...wings([-10,90,-6],[-6,10,0]),...ants(-20,12)}),'out'],
  [.44,P({root:{p:[0,.01,0],s:[.96,1.06,.97]},...planted(.02,.02,-.01),
    ...wings([40,60,24],[10,8,4]),...ants(12,4)}),'out'],
  [.55,P({root:{p:[0,-.01,0]},...wings([10,16,6])})],
  [.62,stand]
]);

// After the fifth: rear up tall with the wings overhead, then bring everything down.
const heavy5=finisher(5,'강 · 5타 뒤',[
  [0,stand],
  [.15,P({root:{p:[0,.03,-.05],r:[-48,0,0],s:[.96,1.07,.96]},chest:[-10,0,0],head:[38,0,0],
    FL:{pin:0,b:[-.01,.03,.06]},FR:{pin:0,b:[.01,.03,.06]},
    ...wings([70,40,40],[12,8,10]),...ants(-14,8)}),'out'],
  [.255,P({root:{p:[0,.035,-.055],r:[-52,0,0],s:[.95,1.08,.95]},chest:[-11,0,0],head:[40,0,0],
    FL:{pin:0,b:[-.01,.035,.06]},FR:{pin:0,b:[.01,.035,.06]},
    ...wings([76,36,42],[14,8,10]),...ants(-16,8)}),'lin'],
  [.3,P({root:{p:[0,-.085,.04],r:[10,0,0],s:[1.16,.78,1.1]},chest:[10,0,0],head:[2,0,0],
    ...planted(.02,.06,0),...wings([-16,90,-12],[-8,12,0]),...ants(-30,14)}),'whip'],
  [.38,P({root:{p:[0,-.075,.04],r:[9,0,0],s:[1.13,.82,1.08]},chest:[9,0,0],head:[2,0,0],
    ...planted(.02,.06,0),...wings([-12,88,-10],[-6,12,0]),...ants(-22,14)}),'out'],
  [.45,P({root:{p:[0,0,.02],s:[.97,1.05,.98]},...planted(.01,.03,0),
    ...wings([34,60,22],[10,8,4]),...ants(12,4)}),'out'],
  [.55,P({root:{p:[0,-.01,0]},...wings([10,18,6])})],
  [.62,stand]
]);

// ── Charge ──────────────────────────────────────────────────────────────
// Four drawings to gather, ten that repeat while held, four to let go.
const gather=(pulse=0)=>P({root:{p:[0,-.045-.006*pulse,0],s:[1.04+.01*pulse,.93-.012*pulse,1.04]},chest:[4,0,0],head:[6,0,0],
  ...wings([46+9*pulse,30,24],[10+6*pulse,6,4]),...ants(-10+7*pulse,8)});
const chargeIn=keyed([[0,stand],[.2,gather(),'out']]);
const chargeOut=keyed([[0,gather()],
  [.045,P({root:{p:[0,.012,0],s:[.96,1.07,.96]},...wings([6,92,8],[0,10,0]),...ants(14,6)}),'whip'],
  [.18,P({root:{p:[0,-.01,0]},...wings([10,20,6])})]]);
const charge={name:'Charge',label:'기 모으기',duration:1.047,ms:[...cels(4,50),...cels(10,1000/15),...cels(4,45)],
  pose:t=>t<.2?chargeIn(t):t<.867?gather(Math.sin(tau*(t-.2)/.667*3)):chargeOut(t-.867)};

export const clips=[idle,walk,run,roll,atk1,atk2,atk3,atk4,hover,atk5,heavy1,heavy2,heavy3,heavy4,heavy5,charge];
