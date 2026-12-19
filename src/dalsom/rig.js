// 달솜 (Dalsom) — an original PoketSoul creature: a cream, fluffy four-legged
// moth pup with coral plume antennae and a violet wing cape.
// Model space: +Y up, +Z forward, +X is the creature's left. 56 field pixels per unit.
// Every bone rests with an identity orientation, so a local Euler rotation
// reads the same on every joint: X nods down, Y turns left, Z rolls right.

const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/Math.hypot(...a));
const flip=p=>[-p[0],p[1],p[2]];
export const vec={add,sub,mul,dot,cross,unit,flip};

export const TONE={cream:0,white:1,violet:2,coral:3,indigo:4,peach:5,eye:6,glint:7};
export const PART={body:0,head:1,ruff:2,legFL:3,legFR:4,legHL:5,legHR:6,rump:7,wingL:8,wingR:9,antL:10,antR:11};

// Four steps per tone: highlight, lit, shade, deep shade. The deep shade doubles as the inner line.
export const palette={
  cream:['#fffaec','#f8e8c9','#dcc3ae','#a98da4'],
  white:['#ffffff','#fff9ee','#e3d8e6','#b3a2c4'],
  violet:['#b99dff','#8f6de8','#6645bd','#432b84'],
  coral:['#ffbba6','#f9806c','#cb5462','#93364f'],
  indigo:['#6a59ad','#3f3079','#2a1d58','#1a1238'],
  peach:['#fff0d6','#ffcda4','#ee9f80','#bd6c62'],
  eye:['#2a1d58','#2a1d58','#21164a','#1a1238'],
  glint:['#ffffff','#ffffff','#ffffff','#ffffff']
};
export const outline='#1f1538';

// The wing lies along the back like one half of a tent roof.
const hinge=[.06,.505,.035];
const wingTip=[.205,.375,-.5];
const wingLength=unit(sub(wingTip,hinge));
const slope=32*Math.PI/180;
const outward=[Math.cos(slope),-Math.sin(slope),0];
const wingWidth=unit(sub(outward,mul(wingLength,dot(outward,wingLength))));
const wingNormal=cross(wingLength,wingWidth);
const along=(s,w=0,n=0)=>add(add(add(hinge,mul(wingLength,s)),mul(wingWidth,w)),mul(wingNormal,n));
export const wing={hinge,length:wingLength,width:wingWidth,normal:wingNormal,along,span:.6};

// Antenna: a thin stalk, then a feathered plume that arches outward and droops at the tip.
const plume=[[.07,.655,.2],[.125,.765,.2],[.225,.805,.15],[.3,.735,.07]];
const between=(a,b,t)=>add(a,mul(sub(b,a),t));
const fore={hip:[.115,.225,.05],knee:[.12,.135,.001],ankle:[.125,.045,.06]};
const hind={hip:[.125,.235,-.25],knee:[.1315,.14,-.203],ankle:[.138,.045,-.265]};

// name, parent, head, tail. Left bones are mirrored into right bones below.
const centre=[
  ['Root',null,[0,0,0],[0,.2,0]],
  ['Hips','Root',[0,.32,-.11],[0,.31,-.33]],
  ['Chest','Root',[0,.33,-.11],[0,.43,.1]],
  ['Head','Chest',[0,.43,.1],[0,.6,.25]],
  ['Rump','Hips',[0,.31,-.33],[0,.32,-.46]],
  ['Pom','Rump',[0,.32,-.46],[0,.335,-.56]]
];
const left=[
  ['AntL1','Head',plume[0],plume[1]],
  ['AntL2','AntL1',plume[1],plume[2]],
  ['AntL3','AntL2',plume[2],plume[3]],
  ['WingL','Chest',hinge,along(.3)],
  ['WingL2','WingL',along(.3),along(.6)],
  ['ArmL','Chest',fore.hip,fore.knee],
  ['ForeL','ArmL',fore.knee,fore.ankle],
  ['PawFL','ForeL',fore.ankle,add(fore.ankle,[0,-.01,.08])],
  ['ThighL','Hips',hind.hip,hind.knee],
  ['ShinL','ThighL',hind.knee,hind.ankle],
  ['PawHL','ShinL',hind.ankle,add(hind.ankle,[0,-.01,.08])]
];
// AntL1 → AntR1, PawFL → PawFR, WingL2 → WingR2.
export const mirrorName=name=>name.replace(/L(\d?)$/,'R$1');
export const bones=[
  ...centre,
  ...left,
  ...left.map(([name,parent,head,tail])=>[mirrorName(name),mirrorName(parent),flip(head),flip(tail)])
].map(([name,parent,head,tail])=>({name,parent,head,tail}));

// Root rotations turn the body about this point, not about the ground under it.
export const pivot=[0,.3,-.09];

// Legs solved by two-bone IK. The pole is the side the middle joint bends toward.
export const legs={
  FL:{parent:'Chest',upper:'ArmL',lower:'ForeL',paw:'PawFL',pole:[0,0,-1],...fore},
  FR:{parent:'Chest',upper:'ArmR',lower:'ForeR',paw:'PawFR',pole:[0,0,-1],hip:flip(fore.hip),knee:flip(fore.knee),ankle:flip(fore.ankle)},
  HL:{parent:'Hips',upper:'ThighL',lower:'ShinL',paw:'PawHL',pole:[0,0,1],...hind},
  HR:{parent:'Hips',upper:'ThighR',lower:'ShinR',paw:'PawHR',pole:[0,0,1],hip:flip(hind.hip),knee:flip(hind.knee),ankle:flip(hind.ankle)}
};

// Bones that lag behind their parent. Stiffness pulls back to the keyed pose,
// damping removes the swing, gravity lets the tips droop, and limit caps how
// far (degrees) the bone may stray from its keyed direction.
export const springs=[
  {bone:'Pom',stiffness:210,damping:13,gravity:.5,limit:50},
  {bone:'Rump',stiffness:300,damping:18,gravity:0,limit:16},
  ...['L','R'].flatMap(s=>[
    {bone:'Ant'+s+'1',stiffness:300,damping:16,gravity:.3,limit:26},
    {bone:'Ant'+s+'2',stiffness:190,damping:11,gravity:.7,limit:38},
    {bone:'Ant'+s+'3',stiffness:130,damping:9,gravity:1,limit:48},
    {bone:'Wing'+s+'2',stiffness:420,damping:24,gravity:.3,limit:20}
  ])
];

// Signed-distance primitives, grouped into separately polygonised shells.
// k is the smooth-union radius with the shapes listed before it.
// g is the skin group. Only neighbouring groups share weights.
const ell=(c,r,o={})=>({type:'ell',c,r,...o});
const cone=(a,b,r1,r2,o={})=>({type:'cone',a,b,r1,r2,...o});
const ring=n=>Array.from({length:n},(_,i)=>{
  // A scalloped collar around the neck axis, tilted with the neck.
  const a=(i+.5)*2*Math.PI/n,radius=.158,tilt=42*Math.PI/180;
  const x=Math.cos(a)*radius,up=Math.sin(a)*radius;
  return ell([x,.395+up*Math.cos(tilt),.085-up*Math.sin(tilt)],[.074,.074,.068],
    {bone:'Chest',tone:TONE.white,part:PART.ruff,g:'ruff',k:.03,sigma:.035});
});
const leg=(joint,upper,lower,paw,part,g,thick)=>[
  cone(joint.hip,joint.knee,thick,.062,{bone:upper,tone:TONE.cream,part,g,k:.05,sigma:.04,mirror:true}),
  cone(joint.knee,joint.ankle,.058,.055,{bone:lower,tone:TONE.cream,part,g,k:.03,sigma:.03,mirror:true}),
  ell(add(joint.ankle,[0,-.008,.024]),[.063,.04,.082],{bone:paw,tone:TONE.indigo,part,g,k:.022,sigma:.025,mirror:true})
];
export const shells={
  body:{cell:.011,prims:[
    ell([0,.335,-.02],[.185,.165,.2],{bone:'Chest',tone:TONE.cream,part:PART.body,g:'torso',k:0,sigma:.075}),
    ell([0,.315,-.235],[.18,.16,.185],{bone:'Hips',tone:TONE.cream,part:PART.body,g:'torso',k:.06,sigma:.075}),
    ell([0,.305,-.385],[.115,.105,.12],{bone:'Rump',tone:TONE.cream,part:PART.rump,g:'rump',k:.05,sigma:.05}),
    ell([0,.33,-.5],[.074,.07,.07],{bone:'Pom',tone:TONE.coral,part:PART.rump,g:'rump',k:.016,sigma:.03}),
    ...leg(fore,'ArmL','ForeL','PawFL',PART.legFL,'legF',.07),
    ...leg(hind,'ThighL','ShinL','PawHL',PART.legHL,'legH',.088),
    ell([0,.39,.075],[.175,.15,.1],{rot:[-42,0,0],bone:'Chest',tone:TONE.white,part:PART.ruff,g:'ruff',k:.04,sigma:.04}),
    ...ring(9),
    ell([0,.5,.185],[.215,.195,.195],{bone:'Head',tone:TONE.cream,part:PART.head,g:'head',k:.028,sigma:.03}),
    ell([0,.452,.35],[.085,.058,.07],{bone:'Head',tone:TONE.cream,part:PART.head,g:'head',k:.04,sigma:.03})
  ]},
  wing:{cell:.009,mirror:true,prims:[
    ell(along(.03),[.058,.052,.058],{tone:TONE.violet,part:PART.wingL,k:0}),
    ell(along(.19,.01),[.2,.088,.025],{basis:[wingLength,wingWidth,wingNormal],tone:TONE.violet,part:PART.wingL,k:.045}),
    ell(along(.4,.04),[.2,.158,.023],{basis:[wingLength,wingWidth,wingNormal],tone:TONE.violet,part:PART.wingL,k:.045})
  ],chain:{bones:['WingL','WingL2'],points:[hinge,along(.3),along(.6)],blend:.09}},
  antenna:{cell:.0062,mirror:true,prims:[
    cone(plume[0],plume[1],.019,.016,{tone:TONE.indigo,part:PART.antL,k:0}),
    // Overlapping tufts give the plume a scalloped edge from every side.
    ...[[between(plume[1],plume[2],.2),.03],[between(plume[1],plume[2],.72),.039],
      [between(plume[2],plume[3],.28),.037],[between(plume[2],plume[3],.68),.03],[plume[3],.02]
    ].map(([at,r])=>ell(at,[r,r,r],{tone:TONE.coral,part:PART.antL,k:.008}))
  ],chain:{bones:['AntL1','AntL2','AntL3'],points:plume,blend:.035}}
};
export const skinNeighbours={
  torso:['ruff','head','legF','legH','rump'],ruff:['torso','head'],head:['ruff','torso'],
  rump:['torso'],legF:['torso'],legH:['torso','rump']
};

// Markings are painted in rest space, so they stay sharp at any mesh density
// and move with the skin. Later entries paint over earlier ones.
function onHead(azimuth,elevation,right,up,depth,shift=[0,0,0]){
  const centre=[0,.5,.185],radii=[.215,.195,.195];
  const a=azimuth*Math.PI/180,e=elevation*Math.PI/180;
  const d=[Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)];
  const t=1/Math.hypot(d[0]/radii[0],d[1]/radii[1],d[2]/radii[2]);
  const normal=unit([d[0]/radii[0]**2,d[1]/radii[1]**2,d[2]/radii[2]**2]);
  const side=unit(cross([0,1,0],normal)),lift=cross(normal,side);
  return {c:add(add(centre,mul(d,t)),shift),basis:[side,lift,normal],r:[right,up,depth]};
}
const eye=onHead(31,2,.043,.06,.06);
const paint=(shape,tone,o={})=>({...shape,tone,...o});
export const decals=[
  paint({c:[0,.44,.365],r:[.1,.072,.085]},TONE.white,{parts:[PART.head]}),
  paint({c:[0,.47,.416],r:[.021,.015,.02]},TONE.indigo,{parts:[PART.head]}),
  paint(eye,TONE.eye,{parts:[PART.head],mirror:true,kind:'eye'}),
  // Both glints sit toward the upper left of the screen, like the light.
  paint({...eye,c:add(eye.c,[-.014,.027,.004]),r:[.017,.017,.05]},TONE.glint,{parts:[PART.head],kind:'glint'}),
  paint({...eye,c:add(flip(eye.c),[-.014,.027,.004]),basis:eye.basis.map(flip),r:[.017,.017,.05]},TONE.glint,{parts:[PART.head],kind:'glint'}),
  paint({c:along(.69,.06),basis:[wingLength,wingWidth,wingNormal],r:[.165,.3,.1]},TONE.cream,{parts:[PART.wingL],mirror:true}),
  paint({c:along(.37,.055),basis:[wingLength,wingWidth,wingNormal],r:[.064,.064,.09]},TONE.peach,{parts:[PART.wingL],mirror:true}),
  paint({c:along(.37,.055),basis:[wingLength,wingWidth,wingNormal],r:[.028,.028,.09]},TONE.indigo,{parts:[PART.wingL],mirror:true})
];

const mirrored={[PART.legFL]:PART.legFR,[PART.legHL]:PART.legHR,[PART.wingL]:PART.wingR,[PART.antL]:PART.antR};
export const mirrorPart=part=>mirrored[part]??part;
const identity=[[1,0,0],[0,1,0],[0,0,1]];
// One entry per painted region, with the right-hand copies written out.
export function decalList(){
  return decals.flatMap(d=>{
    const one={c:d.c,axes:d.basis||identity,r:d.r,tone:d.tone,parts:d.parts,kind:d.kind||''};
    if(!d.mirror)return [one];
    return [one,{...one,c:flip(d.c),axes:one.axes.map(flip),parts:d.parts?.map(mirrorPart)}];
  });
}

// Field frame shared by the game and the studio.
export const frame={width:144,height:104,ground:70,scale:56};
