import {width as innerWidth,height as innerHeight,handheld,sizeView,preferLandscape,viewPoint} from './game-view.js';
import {DriveKeys} from './drive.js';
import {touchPad} from './touch.js';
import {spriteCels} from './sprite-cels.js';
import {faceoff} from './faceoff.js';
import {phaseHealth,fortressMoves} from './fortress.js';
import {arenaRadius,between} from './giant-arena.js';
import {rimWarning} from './arena-rim.js';
import {createMouseLook} from './mouse-look.js';
import {frameProbe} from './frame-probe.js';
import {landingAge} from './power.js';
import {classicMotion,screwLift,sideHopClock} from './classic-motion.js';
import * as T from 'three';
import {spriteLook} from './sprite-look.js';
import {sprites} from './sprites.js';
import {
  animation,elevations,elevationTier,facing,groundView,modelElevations,
  modelPitchDegrees,orbitPitch,cameraFloor
} from './animation.js';
import {worldAura} from './world-aura.js';
import {barrierEffect} from './guard.js';
import {worldPixelStage} from './world-pixels.js';
import {BeamClash,calling,sealCost} from './beam-clash.js';
import {guideLink} from './link-fx.js';
import {clashCamera} from './clash-camera.js';
import {clashField} from './clash-field.js';
import {beamScene} from './beam-scene.js';
import {sealPosition} from './deluge.js';
import {drawSeals} from './deluge-fx.js';
import {createGiantFX} from './gmax-fx.js';
import {sanctuaryFX} from './sanctuary-fx.js';
import {pixelStage} from './pixel-stage.js';
import {lockMark} from './lock-mark.js';
import {pixelEffects} from './pixel-effects.js';
import {orbEffects} from './orb-fx.js';
import {waterEffects} from './water-fx.js';
import {Opponent} from './combat.js';
import {lookStep} from './companion-look.js';
import {Blastoise,bossCamera,lockOffset,bossCover,freeBossFrame,shellFraming} from './boss.js';
import {battleHud,sealKey} from './hud.js';
import {battleEvents} from './battle-events.js';
import {timeHold} from './time-hold.js';
import {impactEffects} from './impact-fx.js';
import {battleSound} from './sound.js';
import {gbCapture} from './gb-capture.js';
import {success,rematch} from './capture-time.js';
import {dissolve} from './capture-trajectory.js';
import {Duel} from './duel.js';
import {motionClock,turtle,actionmesh,bossActionmesh,heroName,query,contactInset} from './auto-motion.js';
import {ACTIONMESH_MOTIONS} from './actionmesh-field.js';
import {BLASTOISE_MOTIONS} from './blastoise-field.js';
import {BlastoiseHero} from './blastoise-play.js';
import {createWorld3D} from './world3d.js';
import {createScarecrow3D} from './scarecrow3d.js';
import {createSpriteFist} from './sprite-fist.js';
import vitalsArt from '../sprites/hud/vitals.png';
import gearArt from '../sprites/hud/gear.png';
import currencyArt from '../sprites/hud/souls.png';
import {pixelRenderer} from './pixel.js';
import {ashenCourt} from './ashen-court.js';
import {meadow} from './meadow.js';
import {nightMeadow} from './night.js';
import {particles,attackTrails} from './fx.js';
import {Player,modelStrides} from './movement.js';
import {electricFX} from './electric.js';
import {electric,pilot} from './attacks.js';

const canvas=document.querySelector('canvas'), help=document.querySelector('#help');
const button=document.querySelector('#helpToggle'), keys=new DriveKeys();
sizeView();
for(const [id,url] of Object.entries({vitals:vitalsArt,gear:gearArt,souls:currencyArt})){
  document.getElementById(id).src=url;
}
const motion=motionClock();
const sideHop=sideHopClock();
document.body.classList.add('demo',turtle?'turtle':'mouse');
document.title=heroName+((actionmesh||turtle&&bossActionmesh)?' · 잿빛 성소':' · 2D 초원');
canvas.setAttribute('aria-label',document.title);
startGame();
function startGame(){
const turtleModel=turtle&&bossActionmesh;
const wantsModel=actionmesh||turtleModel;
const spriteField=!turtle&&!wantsModel;
const isNight=spriteField&&query.get('night')==='1';
// Unified 3D World + 3D Attack FX for both 3D rigs and upright 2D sprite panels (night meadow stays optional via ?night=1).
const useWorld3D=!isNight;
const renderModes=document.querySelector('#renderModes');
let renderMode=query.get('render');
if(!renderMode)try{renderMode=localStorage.getItem('poketsoul.render');}catch{}
// Explicit review links can override a single session. Retired sliders must
// never restore their stored values into a normal play session.
const qFps=Number(query.get('fps')),qAngle=Number(query.get('angleStep')),qSpeed=Number(query.get('speed'));
const timeScale=Number.isFinite(qSpeed)&&qSpeed>0?Math.max(.1,Math.min(2,Math.round(qSpeed*20)/20)):1;
const style={toon:query.get('toon')!=='0',dots:query.get('dots')!=='0',density:wantsModel?0:1,
  cel:useWorld3D&&renderMode!=='classic'&&query.get('ink')!=='0',
  spriteInk:query.get('ink')!=='0',
  shoulderRoll:query.get('roll')==='shoulder',timeScale,
  animFps:Number.isFinite(qFps)&&qFps>0?Math.max(6,Math.min(60,Math.round(qFps))):12,
  angleStep:Number.isFinite(qAngle)&&query.get('angleStep')?Math.max(0,Math.min(90,Math.round(qAngle/5)*5)):15};
canvas.dataset.animFps=String(style.animFps);
canvas.dataset.angleStep=String(style.angleStep);
canvas.dataset.speed=String(timeScale);
const graphics=document.querySelector('#graphics');
const filters=graphics.querySelectorAll('[aria-pressed]');
const modeLabel=renderModes.querySelector('.mode');
function syncFilters(){
  for(const b of filters)b.setAttribute('aria-pressed',String(style[b.id]));
  canvas.dataset.render=style.toon?(style.cel?'cel':'classic'):'raw';
  modeLabel.textContent=style.toon?(style.cel?'셀 셰이딩':'기존 3D'):'원본';
}
function switchRender(){
  style.cel=!(style.toon&&style.cel);
  style.toon=true;
  style.spriteInk=true;
  syncFilters();
  try{localStorage.setItem('poketsoul.render',canvas.dataset.render);}catch{}
  if(help.hidden)tell(modeLabel.textContent);
}
if(turtle)document.body.classList.add('turtlePlay');
if(useWorld3D){
  graphics.hidden=false;
  syncFilters();
  renderModes.onclick=switchRender;
  for(const b of filters)b.onclick=()=>{
    style[b.id]=!style[b.id];
    syncFilters();
  };
}
const heights=wantsModel?[groundView,...modelElevations]:elevations;
const requested=Number(query.get('pitch'));
const initialDegrees=wantsModel&&requested===-30?groundView:heights.includes(requested)?requested:0;
let elevation=T.MathUtils.degToRad(initialDegrees),pitch=elevationTier(elevation);
let viewPitch=initialDegrees,viewDir;
const heightLabel=deg=>deg===groundView?'지면':(deg>0?'+':deg<0?'−':'')+Math.abs(deg)+'°';
const heightControls=heights.map(deg=>{
  const b=document.createElement('button');
  b.textContent=heightLabel(deg);
  b.onclick=()=>{selectHeight(deg);b.blur();};
  return b;
});
document.querySelector('#heights').replaceChildren(...heightControls);
function showHeight(){
  heightControls.forEach((b,i)=>b.setAttribute('aria-pressed',String(heights[i]===viewPitch)));
}
function selectHeight(deg,notify=true){
  if(player.lockTarget)clearLock();
  elevation=T.MathUtils.degToRad(deg);
  pitch=elevationTier(elevation,pitch);
  viewPitch=deg;
  showHeight();
  if(notify)tell(heightLabel(deg));
}
showHeight();
let frozen=false;
const volume={music:.7,effects:.85};
try{Object.assign(volume,JSON.parse(localStorage.getItem('poketsoul.volume')));}catch{}
const sound=battleSound(volume);
function hushSound(){sound.hush(frozen||document.hidden);}
for(const input of document.querySelectorAll('#volumes input')){
  input.value=volume[input.name];
  input.oninput=()=>{
    volume[input.name]=Number(input.value);
    sound.mix();
    try{localStorage.setItem('poketsoul.volume',JSON.stringify(volume));}catch{}
  };
  input.onchange=()=>input.blur();
}
function freeze(value){
  frozen=value;
  hushSound();
  canvas.dataset.paused=String(frozen);
  document.getElementById('paused').hidden=!frozen||!help.hidden;
}
addEventListener('contextmenu',e=>e.preventDefault());
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.08,155);
const player=new Player(undefined,{strafe:!turtle&&(spriteField||wantsModel),faceSprint:(spriteField||actionmesh),lockStrafe:actionmesh});
const heroTurtle=turtle?new BlastoiseHero(player):null;
if(heroTurtle){
  // Spawn a sparring target ahead so playable Blastoise can immediately test every move!
  player.yaw=Math.PI;
  player.combat.targets.push(new Opponent(0,-3.6,0));
}
const stage=useWorld3D?worldPixelStage(scene,canvas,camera,style):pixelStage(scene,canvas,camera);
const drawBarrier=turtle?null:barrierEffect(scene,!useWorld3D);
const drawOrbs=player.orbs?orbEffects(stage):null;
if(drawOrbs){
  document.querySelector('#rollTip span').textContent='회피';
  document.querySelector('#guardTip').hidden=false;
  document.querySelector('#resources').hidden=false;
}
const night=isNight?nightMeadow(scene):null;
// The lamp owns the centre. Leave both its base and the character visible.
const drill=['salvo','radial','laser','arsenal',...Object.keys(fortressMoves)].includes(query.get('pattern'))?query.get('pattern'):null;
const clashPractice=spriteField&&query.get('pattern')==='clash';
const clashGiant=clashPractice&&query.get('giant')==='1';
const giantPreview=query.get('pattern')==='gmax'||!!drill;
const shellPreview=query.get('pattern')==='shell';
const hydroPreview=query.get('pattern')==='hydro';
const barragePreview=query.get('pattern')==='barrage';
const delugePreview=query.get('pattern')==='deluge';
const ironPreview=query.get('pattern')==='iron';
const surfPreview=query.get('pattern')==='surf';
const boxPreview=new Map([['boxroll','roll'],['boxspin','spin'],['boxing','mix']]).get(query.get('pattern'));
const patternPreview=shellPreview||hydroPreview||delugePreview||barragePreview||ironPreview||surfPreview||boxPreview;
// The real fight. Drills, model studies and ?mind=0 keep the written order.
const dueling=!turtle&&!query.has('demo')&&!patternPreview&&query.get('mind')!=='0';
const shelterDrill=drill&&query.get('cover')==='1';
const startPosition=clashPractice&&query.has('approach')?new T.Vector3(0,0,3.4):shelterDrill?new T.Vector3(0,0,13.45):delugePreview?sealPosition(0):night?new T.Vector3(patternPreview?-4.5:-1.36,0,1.32):new T.Vector3();
player.position.copy(startPosition);
const encounter=!turtle&&!query.has('demo');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const drawWater=encounter?waterEffects(stage,calm):null;
document.body.classList.toggle('duel',dueling);
document.querySelector('#drill').open=!dueling;
const framing=bossCamera();
let boss,bossDir,shotOffset=0;
function placeBoss(){
  shotOffset=0;
  if(!encounter)return;
  boss=new Blastoise(startPosition);
  if(barragePreview){
    boss.position.copy(startPosition).z-=10;
  }else if(delugePreview){
    boss.position.copy(startPosition).z-=5.5;
    boss.water.clock.openWithDeluge=true;
    boss.water.clock.time=-8;
  }else if(boxPreview){
    boss.position.copy(startPosition).z-=2.15;
    boss.water.clock.openWithBox=boxPreview;
  }else if(surfPreview){
    boss.position.copy(startPosition).z-=4;
    boss.water.clock.openWithSurf=true;
  }else if(ironPreview){
    boss.position.copy(startPosition).z-=1.55;
    boss.water.clock.openWithIron=true;
  }else if(shellPreview){
    boss.position.copy(startPosition).z-=2.5;
    boss.water.clock.openWithShell=true;
  }else if(hydroPreview){
    boss.position.copy(startPosition).z-=6.25;
    boss.water.clock.openWithHydro=true;
  }
  bossDir=undefined;
  player.combat.targets.push(boss);
  if(!dueling)return;
  boss.water.think(Math.random,true);
  if(giantPreview)boss.hp=boss.maxHp*.2;
  if(drill){
    const m=boss.water.mind;
    m.giant=m.enraged=m.awake=true;
    m.phase=2;
    boss.hp=boss.maxHp=phaseHealth;
    if(drill==='echo'&&query.has('rhythm'))m.echoVariant=Math.max(0,['A','B','C'].indexOf(query.get('rhythm')));
    m.practice=drill==='arsenal'?['salvo','radial','laser']:[drill];
    if(shelterDrill)boss.position.set(0,0,0);
    else boss.position.copy(startPosition).z-=query.has('close')?2.5:drill==='gauntlet'?3.2:drill==='march'?4.25:drill==='rally'?9:7;
    boss.yaw=0;
  }
  if(clashPractice){
    const w=boss.water;
    w.mind.awake=true;
    if(clashGiant){
      w.mind.giant=w.mind.enraged=true;w.mind.phase=2;
      boss.hp=boss.maxHp=phaseHealth;
    }
    for(const s of w.field.seals)s.charge=sealCost(w.giant);
    boss.position.set(0,0,clashGiant?-8:-6);
    boss.yaw=0;
    w.mind.take('deluge');w.clock.time=-1.3;
  }
  player.mortal=true;
  // Keep the starting reserve for the first exchange.
  player.combat.energy=40;
  player.yaw=Math.atan2(boss.position.x-startPosition.x,boss.position.z-startPosition.z);
  player.followCamera=true;
}
placeBoss();
let output;
try{ output=pixelRenderer(canvas); }
catch(error) { document.querySelector('#error').hidden=false; throw error; }
// True Unified 3D World Mode: runs the real 3D Ashen Court, 3D lighting/shadows,
// 3D depth-buffered PixelFX and 3D attack FX for both 3D rigs and upright 2D panels.
const world3d=useWorld3D?createWorld3D(scene,output.renderer,style,calm):null;
const {clashArt,root,dummy,display,displayModel,displayBossModel,setWorld3D,silhouette,displayTarget,caster}=sprites(scene,canvas,night,spriteField||wantsModel,wantsModel,world3d);
const updateHud=battleHud();
const updateSeal=sealKey(stage);
const linkKey=document.getElementById('linkKey');
const clash=new BeamClash();
const cinematic=clashArt?beamScene(document.getElementById('beamStage'),clashArt,calm):null;
const lens=clashCamera(camera,calm);
const beamField=cinematic?clashField(scene,calm):null;
let clashStamp=null,clashDrag=null,lastClashPhase='idle';
function invokeClash(){
  if(!cinematic||!boss||opening?.active||frozen||sheet||!help.hidden||!ruler.hidden||
      !clash.begin(boss.water,player))return false;
  lens.reset();clashStamp=null;clashDrag=null;
  keys.clear();drag=null;player.endGuard();
  linkKey.hidden=true;
  sound.open();sound.clear();impacts.clear();
  return true;
}
// Pointer lock already forwards relative movement to turnView. During the
// overlay an unlocked cursor and touch drags are delivered to the HUD.
addEventListener('pointermove',e=>{
  if(!clash.active||document.pointerLockElement===canvas)return;
  if(e.pointerType==='mouse'&&e.target===canvas&&mouseLook.active)return;
  if(e.pointerType==='mouse'&&!handheld)lens.turn(e.movementX,e.movementY);
  else if(clashDrag?.id===e.pointerId){
    const {x,y}=viewPoint(e);
    lens.turn((x-clashDrag.x)*2,(y-clashDrag.y)*2);
    clashDrag.x=x;clashDrag.y=y;
  }
},true);
for(const event of ['pointerup','pointercancel'])addEventListener(event,e=>{
  if(clashDrag?.id===e.pointerId)clashDrag=null;
},true);
linkKey.onpointerdown=e=>{if(e.button===0){e.preventDefault();invokeClash();}};
addEventListener('pointerdown',e=>{
  if(!clash.active)return;
  e.preventDefault();e.stopImmediatePropagation();
  if((handheld||e.pointerType!=='mouse')&&!clashDrag)clashDrag={id:e.pointerId,...viewPoint(e)};
  if(e.button===0&&e.isPrimary&&!document.hidden&&clashStamp!==null)
    clash.tap(Math.max(0,e.timeStamp-clashStamp)/1000);
},true);
addEventListener('mousedown',e=>{
  if(clash.active){e.preventDefault();e.stopImmediatePropagation();}
},true);
const observe=battleEvents(),pace=timeHold({calm,steady:!dueling}),impacts=impactEffects(stage);
const markLock=lockMark(stage,calm);
const veil=document.querySelector('#veil'),pain=document.querySelector('#pain'),flash=document.querySelector('#flash');
const banner=document.querySelector('#banner'),again=document.querySelector('#again');
const capture=dueling&&clashArt?gbCapture(again,sound,calm):null;
const duel=new Duel(capture?rematch:undefined);
let curtain=0,ache=0,spark=0,dash=0,finale=false;
const plants=[];
const scarecrow3d=wantsModel&&world3d?createScarecrow3D(scene,world3d,style):null;
const field=world3d?ashenCourt(scene,root,world3d):meadow(scene,root,plants,night,caster);
if(world3d)stage.emit=world3d.light.emit;
if(world3d&&encounter)stage.sanctuary=sanctuaryFX(scene,calm);
const giantFx=encounter?createGiantFX(scene,calm,world3d?world3d.protectHero:()=>{}) :null;
const fx=particles(stage,plants,!night&&!world3d);
const slash=attackTrails(stage);
const discharge=electricFX(stage);
let previewCombo=0,previewStrong=false,previewLevel=0,showTrails=true;
const impact=new T.Vector3();
const pixels=useWorld3D?worldAura(stage):pixelEffects(scene,canvas,()=>silhouette(output.renderer));
const drawCels=spriteField&&useWorld3D?spriteCels(scene,calm):null;
const spriteFist=useWorld3D&&!wantsModel?createSpriteFist(stage):null;
let drawModel,drawBoss,boxingHand=spriteFist;
const heroReady=!wantsModel?Promise.resolve(null):
  turtleModel?import('./blastoise-field.js').then(({blastoiseField})=>blastoiseField(output.renderer,{...caster,...night?.uniforms},style,useWorld3D?scene:null,world3d,stage)):
  import('./actionmesh-field.js').then(({actionmeshField})=>actionmeshField(output.renderer,{...caster,...night?.uniforms},style,useWorld3D?scene:null,world3d));
const bossReady=encounter&&bossActionmesh
  ?import('./blastoise-field.js').then(({blastoiseField})=>blastoiseField(output.renderer,null,style,useWorld3D?scene:null,world3d,stage))
    .catch(error=>{console.warn('거북왕 3D 모델을 불러오지 못해 기존 시트를 사용합니다.',error);return null;})
  :Promise.resolve(null);
const modelReady=Promise.all([heroReady,bossReady]).then(([hero,bossField])=>{
  boxingHand=(turtleModel?hero:bossField)?.fist??spriteFist;
  if(turtleModel&&hero){
    const fn=(p,time,dir,pitchDeg,compare,show,action,st,preview,cont,customPose,wEx)=>hero.renderHero(p,time,dir,pitchDeg,compare,show,preview?.clip,customPose,wEx);
    fn.strides=hero.strides;
    return {hero:fn,boss:null};
  }
  return {hero,boss:bossField?.renderBoss??null};
});

const practiceTarget=turtle?new Opponent(0,3.24,Math.PI):null;
let tracking=turtle&&query.get('look')==='1',headTurn=0;
const homeRange=turtle?12.64:dueling?6.9:6.32;
// Behind the hero, a little above the shoulder, with the boss ahead.
const homeAz=dueling?Math.atan2(startPosition.x-boss.position.x,startPosition.z-boss.position.z):heroTurtle?.32:0,homeElevation=heroTurtle?.26:.18;
const framingWidth=.91;
let mode=turtle?3:0, t=0,az=homeAz,range=homeRange,drag=null, orbit=false;
if(/^[0-7]$/.test(query.get('dir')))az=-Number(query.get('dir'))*Math.PI/4;
let cheer=0, targetCheer=0, sheet=false;
const centers=turtle?new T.Vector3(-5.6,.14,5.6):new T.Vector3(-2.13,.14,2.1);
let mouseLook;
function compareViews(show){
  if(show)mouseLook?.release();
  sheet=show;
  if(show)focus.copy(player.position.set(0,0,0));
}
let previous=0, noticeTimer, orbitDelay=0;
// A Blastoise motion comparison can specify the same pitch as the sheet.
const useHomePitch=dueling||heroTurtle&&!(query.has('demo')&&query.has('pitch'));
if(useHomePitch)elevation=homeElevation;
const focus=startPosition.clone(), eye=new T.Vector3(), look=new T.Vector3();
const message=document.querySelector('#status');
const ruler=document.querySelector('#ruler'),measure=document.querySelector('#measure');
let measureRange=10.8;
const projectedFoot=new T.Vector3(), depthPoint=new T.Vector3();
// Eye-level crown heights in the eight idle views. Keep the same reference at other pitches.
const standingHeights=[45,43,46,44,44,44,46,43];
function setMeasure(on){
  if(on){clearLock();mouseLook?.release();}
  ruler.hidden=!on;
  measure.setAttribute('aria-pressed',String(on));
  if(on){
    sheet=false;
    measureRange=10.8;
    tell('정수리 기준 4배 · 드래그 / V 회전 · 5~8 고도');
  }else if(camera.view?.enabled)camera.clearViewOffset();
}
measure.onclick=()=>{setMeasure(ruler.hidden);measure.blur();};
function positionRuler(dir){
  // Use the sprite shader's projection depth and pixel snapping for the ground line.
  projectedFoot.copy(player.position).setY(0).project(camera);
  depthPoint.copy(player.position).setY(.97).applyMatrix4(camera.matrixWorldInverse);
  const scale=6.32/(180*Math.max(.5,-depthPoint.z));
  const height=standingHeights[dir]*4*scale;
  const y=Math.min(.78,1-Math.min(.36,(innerWidth<=560?150:116)/innerHeight));
  const x=innerWidth<560?.32:.41;
  camera.setViewOffset(innerWidth,innerHeight,
    ((1+projectedFoot.x)*.5-x)*innerWidth,((1-projectedFoot.y)*.5-y)*innerHeight,
    innerWidth,innerHeight);
  ruler.style.left=(x+Math.min(.09,32*scale/camera.aspect))*100+'%';
  ruler.style.bottom=Math.round((1-y)*canvas.height)/canvas.height*100+'%';
  ruler.style.height=height*100+'%';
}
let pad=null;
function resize(){
  if(handheld&&!turtle&&!pad)pad=touchPad(keys,touchAction);
  // Match the camera pullback in portrait windows. At the default zoom
  // every dot of the live face must have at least one screen sample.
  const samples=turtle&&mode===3?Math.min(864,Math.ceil(392*Math.max(1,(tracking?1.16:framingWidth)*innerHeight/innerWidth))):0;
  output.resize(mode,wantsModel && !turtle && mode===0 ? Math.ceil(180*framingWidth) : 0,
    // The 3D world is finished on its own dot grid. Give the final enlargement
    // real screen pixels, or the browser stretches some dots wider than others.
    useWorld3D?Math.min(1440,Math.max(360,Math.round(innerHeight*Math.min(2,devicePixelRatio)))):
    wantsModel?Math.min(900,Math.max(360,innerHeight)):samples);
  camera.aspect=innerWidth/innerHeight;
  camera.updateProjectionMatrix();
}
function tell(s) {
  clearTimeout(noticeTimer);
  message.textContent=s;
  message.hidden=false;
  noticeTimer=setTimeout(()=>{message.hidden=true;},1250);
}
function toggle(show) {
  if(show)leavePlay();
  help.hidden=!show;
  // A focused control must not keep Space once the panel is gone.
  if(!show&&help.contains(document.activeElement))document.activeElement.blur();
  if(dueling)freeze(show);
  button.setAttribute('aria-expanded',String(show));
  button.setAttribute('aria-label',show?'옵션 닫기':'옵션');
}
button.onclick=e=>{
  toggle(help.hidden);
  button.blur();
  if(e.pointerType==='mouse'&&canLook())mouseLook.request();
};
const lockOn=spriteLook();
function clearLock(){
  lockOn.clear();
  player.lockTarget=null;
  framing.reset();
}
function toggleLock(){
  const subject=player.combat.targets[0];
  if(frozen||sheet||!ruler.hidden||!subject?.hp)return;
  const on=lockOn.toggle(subject);
  player.lockTarget=on&&(subject.isBoss||!!heroTurtle)?subject:null;
  if(player.lockTarget){
    orbit=false;
    if(!heroTurtle)player.followCamera=true;
    if(!handheld)tell('락온');
  }else if(heroTurtle)tell('락온 해제');
}
function practice(){
  clearLock();
  previewClip=null;
  if(motionSelect)motionSelect.value='';
  if(turtle&&!heroTurtle){
    tracking=!tracking;
    resize();
    return;
  }
  if(heroTurtle){
    if(player.combat.targets.length){
      player.combat.targets.length=0;
      tell('허수아비 해제');
    }else{
      const yaw=az+Math.PI;
      player.combat.targets.push(new Opponent(player.position.x+3.4*Math.sin(yaw),player.position.z+3.4*Math.cos(yaw),yaw+Math.PI));
      tell('허수아비 소환 · 좌클릭/J 권투 · 우클릭/U 강타 · E/R/T/G 기술');
    }
    return;
  }
  player.orbs?.sync(null);
  boss?.water.reset();
  const current=player.combat.targets[0];
  if(current?.isBoss||current?.hp===0)player.combat.targets.length=0;
  if(player.combat.targets.length){
    player.combat.targets.length=0;
    if(boss?.hp)player.combat.targets.push(boss);
    tell('허수아비 해제');
    return;
  }
  sheet=orbit=false;
  // Position a training partner just within reach of a first forward swipe.
  if(player.strafe){
    player.followCamera=true;
    player.yaw=az+Math.PI;
  }
  const yaw=player.yaw+(player.strafe?.58:0);
  const x=player.position.x+1.65*Math.sin(yaw),z=player.position.z+1.65*Math.cos(yaw);
  player.combat.targets.push(new Opponent(x,z,yaw+Math.PI*1.25));
  if(!player.strafe)az=yaw-Math.PI*.39;
  selectHeight(30);
  if(!player.strafe)tell('허수아비 · J 기본 공격 / U 강공격');
}
function reset(){
  clearLock();
  freeze(false);
  setMeasure(false);
  previewCombo=0;
  compareViews(false);
  player.reset();
  heroTurtle?.reset();
  if(heroTurtle){
    player.yaw=Math.PI;
    player.combat.targets.push(new Opponent(0,-3.6,0));
  }
  placeBoss();
  player.position.copy(startPosition);
  focus.copy(player.position);
  capture?.reset();
  clash.reset();clashStamp=null;lastClashPhase='idle';linkKey.hidden=true;
  duel.reset();pace.reset();impacts.clear();sound.clear();
  ache=spark=dash=0;finale=false;player.fade=0;
  az=homeAz;viewDir=undefined;selectHeight(initialDegrees,false);
  if(useHomePitch)elevation=homeElevation;
  range=homeRange;cheer=targetCheer=0;orbit=false;orbitDelay=0;
  if((patternPreview||giantPreview)&&!query.has('dir'))toggleLock();
  keys.clear();
}
function previewElectric(){
  previewLevel=previewLevel%(electric.length-1)+1;
  playCombo(previewLevel,true);
}
const electricButton=document.querySelector('#electric');
electricButton.onclick=()=>{previewElectric();toggle(false);electricButton.blur();};
for(const b of document.querySelectorAll('#routes button')){
  b.onclick=()=>{playCombo(Number(b.dataset.level),true);toggle(false);b.blur();};
}
function playCombo(count=3,strong=false){
  if(player.blockDelay||player.guarding||player.exhausted)return;
  previewClip=null;
  if(motionSelect)motionSelect.value='';
  freeze(false);
  previewStrong=strong;
  // Replay the pilot without changing the current camera, direction or speed.
  compareViews(false);orbit=false;
  const yaw=player.yaw;
  const origin=player.position.clone();
  player.reset(true);
  if(player.lockTarget)player.followCamera=true;
  player.position.copy(player.combat.targets.length?origin:startPosition);
  player.yaw=yaw;
  focus.copy(player.position);
  previewCombo=count;
  player.lightAttack(keys,az);
}
const practiceButton=document.querySelector('#practice');
practiceButton.onclick=()=>{practice();practiceButton.blur();};
const hold=document.querySelector('#hold');
hold.onpointerdown=e=>{if(invokeClash())return;hold.setPointerCapture(e.pointerId);keys.add('KeyY');};
hold.onlostpointercapture=()=>keys.delete('KeyY');
const finishButton=document.querySelector('#finish');
finishButton.onclick=()=>{playCombo(5);toggle(false);finishButton.blur();};
const comboButton=document.querySelector('#combo');
comboButton.onclick=()=>{playCombo();toggle(false);comboButton.blur();};
const demo=query.get('demo'),bossDemo=query.get('bossDemo');
const activeMotionList=turtleModel?BLASTOISE_MOTIONS:ACTIONMESH_MOTIONS;
const actionIds=new Set(activeMotionList.map(([id])=>id));
const bossIds=new Set(BLASTOISE_MOTIONS.map(([id])=>id));
let previewClip=(actionmesh||turtleModel)&&actionIds.has(demo)?demo:null;
let previewBossClip=encounter&&bossActionmesh&&bossIds.has(bossDemo)?bossDemo:null;
const motionRow=document.querySelector('#motionShowcase');
const motionSelect=document.querySelector('#motionSelect');
const motionPlay=document.querySelector('#motionPlay');
if((actionmesh||turtleModel)&&motionRow&&motionSelect&&motionPlay){
  motionRow.hidden=false;
  const label=`${heroName} ${activeMotionList.length}종 모션 선택 (실시간 조작)`;
  motionSelect.replaceChildren(
    new Option(label, ''),
    ...activeMotionList.map(([id,desc])=>new Option(`${id} — ${desc}`, id))
  );
  if(previewClip)motionSelect.value=previewClip;
  const syncShowcase=()=>{
    motionPlay.textContent=previewClip?'중지':'시연';
    motionPlay.setAttribute('aria-pressed',String(!!previewClip));
  };
  syncShowcase();
  motionSelect.onchange=()=>{
    previewClip=motionSelect.value||null;
    if(previewClip){freeze(false);tell('3D 모션 시연 · '+previewClip);}
    syncShowcase();
    motionSelect.blur();
  };
  motionPlay.onclick=()=>{
    if(previewClip){previewClip=null;motionSelect.value='';tell('직접 조작 복귀');}
    else{previewClip=motionSelect.value||(turtleModel?'shell_01_sweep_retract':'run');motionSelect.value=previewClip;freeze(false);tell('3D 모션 시연 · '+previewClip);}
    syncShowcase();
    motionPlay.blur();
  };
}
const bossRow=document.querySelector('#bossShowcase');
const bossSelect=document.querySelector('#bossSelect');
const bossPlay=document.querySelector('#bossPlay');
if(encounter&&bossActionmesh&&bossRow&&bossSelect&&bossPlay){
  bossRow.hidden=false;
  bossSelect.replaceChildren(
    new Option('거북왕 21종 모션 선택 (AI 패턴)', ''),
    ...BLASTOISE_MOTIONS.map(([id,desc])=>new Option(`${id} — ${desc}`, id))
  );
  if(previewBossClip)bossSelect.value=previewBossClip;
  const syncBossShowcase=()=>{
    bossPlay.textContent=previewBossClip?'중지':'시연';
    bossPlay.setAttribute('aria-pressed',String(!!previewBossClip));
  };
  syncBossShowcase();
  bossSelect.onchange=()=>{
    previewBossClip=bossSelect.value||null;
    if(previewBossClip){freeze(false);tell('거북왕 3D 시연 · '+previewBossClip);}
    syncBossShowcase();
    bossSelect.blur();
  };
  bossPlay.onclick=()=>{
    if(previewBossClip){previewBossClip=null;bossSelect.value='';tell('거북왕 AI 복귀');}
    else{previewBossClip=bossSelect.value||'hammer_slam';bossSelect.value=previewBossClip;freeze(false);tell('거북왕 3D 시연 · '+previewBossClip);}
    syncBossShowcase();
    bossPlay.blur();
  };
}
if(!turtle&&/^(combo|heavy[1-5])$/.test(demo)){
  modelReady.then(()=>{
    const dir=az;
    practice();
    if(query.has('dir'))az=dir;
    if(query.has('pitch'))selectHeight(initialDegrees);
    if(demo==='combo')playCombo(5);
    else playCombo(Number(demo.at(-1)),true);
  });
}
function strike(){
  previewClip=null;
  if(motionSelect)motionSelect.value='';
  if(heroTurtle){heroTurtle.lightAttack(keys,az);return;}
  player.lightAttack(keys,az);
}
function touchAction(action){
  if(opening?.active||frozen||clash.active||duel.state!=='fight'||!help.hidden||!ruler.hidden)return;
  sound.open();
  if(sheet)reset();
  if(previewClip){previewClip=null;if(motionSelect)motionSelect.value='';}
  switch(action){
    case 'light':strike();break;
    case 'heavy':player.heavyAttack(keys,az);break;
    case 'dodge':player.dodge(keys,az);break;
    case 'parry':if(player.attemptParry())previewCombo=0;break;
    case 'flask':if(dueling)player.drinkFlask();break;
    case 'lock':toggleLock();break;
    case 'charge':
      if(!invokeClash()){targetCheer=0;keys.charging=true;}
      break;
  }
}
const mousePlay=(useWorld3D||dueling)&&!demo&&!bossDemo;
if(mousePlay){
  document.querySelector('#lookHint').textContent='클릭 후 이동';
  canvas.classList.add('mousePlay');
}
const opening=dueling&&useWorld3D&&!giantPreview&&!bossDemo&&!query.has('pattern')&&!query.has('dir')&&!query.has('profile')
  ?faceoff(camera,player,boss,calm,()=>{
    keys.clear();
    sound.engage();
    if(handheld)preferLandscape();
    else if(mousePlay&&matchMedia('(pointer:fine)').matches)mouseLook.request();
  },sound.prepare()):null;
// A direct practice link can start in phase two. Only a live transformation
// in the actual fight should switch the score to the phase-two theme.
const rehearsal=(useWorld3D||!!drill)&&!turtle&&!opening;
if(rehearsal)sound.play(drill||clashGiant?'giant':'battle');
if(opening){
  // Browsers can defer ambience until the first accepted user gesture.
  const unlock=()=>{if(opening.active)sound.open();};
  addEventListener('pointerdown',unlock,{once:true,capture:true});
  addEventListener('keydown',unlock,{once:true,capture:true});
}
function canLook(){
  if(handheld||opening?.active||clash.active)return false;
  return mousePlay&&help.hidden&&ruler.hidden&&!sheet&&!frozen&&duel.state==='fight';
}
function turnView(dx,dy){
  if(clash.active){lens.turn(dx,dy);return;}
  if(!canLook()||player.lockTarget||(!dx&&!dy))return;
  orbit=false;
  az-=dx*.0030;
  elevation=T.MathUtils.clamp(elevation+dy*.0021,T.MathUtils.degToRad(Math.max(-22,heights[0])),Math.PI/3);
}
function leavePlay(){
  pad?.clear();
  mouseLook.release();
  heroTurtle?.endGuard();
  player.endGuard();
  keys.clear();
  drag=null;
  canvas.classList.remove('moving');
}
mouseLook=createMouseLook(canvas,{
  turn:turnView,
  onUnlock(){
    // The browser normally consumes Escape instead of sending a keydown.
    if(!opening?.active&&!clash.active&&!document.hidden&&help.hidden&&duel.state==='fight')toggle(true);
  },
  onFallback(){tell('마우스 고정 제한 · 화면 안에서 마우스로 시점 이동');}
});
document.addEventListener('visibilitychange',()=>{
  clashStamp=null;
  if(document.hidden)leavePlay();
  hushSound();
});
again.onclick=()=>{reset();again.blur();if(canLook())mouseLook.request();};
addEventListener('keydown',e=>{
  if(opening?.active){opening.key(e);return;}
  sound.open();
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(clash.active){e.preventDefault();return;}
  if(!e.repeat&&(e.code==='KeyE'||e.code==='KeyY')&&invokeClash()){e.preventDefault();return;}
  if(capture&&duel.state==='won'){
    if(duel.encore&&!e.repeat&&['Enter','NumpadEnter','Space','Backspace','Digit1'].includes(e.code)){
      e.preventDefault();
      again.click();
    }
    return;
  }
  if(useWorld3D&&e.code==='F2'){
    e.preventDefault();
    if(!e.repeat)switchRender();
    return;
  }
  if(e.code==='Escape'){
    if(e.repeat)return;
    if(!ruler.hidden){setMeasure(false);return;}
    toggle(help.hidden);
    button.blur();
    return;
  }
  if(e.target.closest?.('button,summary') && (e.code==='Space'||e.code==='Enter'))return;
  if(e.code==='Digit9'||e.code==='Pause'){
    if(!e.repeat){
      freeze(!frozen);
      if(frozen)leavePlay();
    }
    return;
  }
  if(frozen&&/^(Key[JUYN]|Space)$/.test(e.code))return;
  // A keyboard start is also a user gesture. Never capture while adjusting options.
  if(!e.repeat&&canLook()&&/^(Key[WASDJUEF]|Arrow(Up|Down|Left|Right)|Space)$/.test(e.code)
     &&!e.target.closest?.('button,input,select,summary,a'))mouseLook.request();
  // Playable 3D Blastoise (?hero=blastoise) direct combat & skill controls!
  if(heroTurtle){
    if(previewClip&&/^(Key[WASDJUERTGFKN]|Space|Arrow)/.test(e.code)){
      previewClip=null;
      if(motionSelect)motionSelect.value='';
      if(motionPlay){motionPlay.textContent='시연';motionPlay.setAttribute('aria-pressed','false');}
    }
    if(e.code==='KeyQ'){if(!e.repeat)toggleLock();return;}
    if(e.code==='KeyF'){if(!e.repeat&&!frozen)heroTurtle.startGuard(az);return;}
    if(e.code==='KeyE'){if(!e.repeat&&!frozen)heroTurtle.startWater();return;}
    if(e.code==='Space'){e.preventDefault();if(!e.repeat&&!frozen)heroTurtle.roll(keys,az);return;}
    if(e.code==='KeyJ'){if(!e.repeat&&!frozen)heroTurtle.lightAttack(keys,az);return;}
    if(e.code==='KeyU'){if(!e.repeat&&!frozen)heroTurtle.heavyAttack(keys,az);return;}
    if(e.code==='KeyR'){if(!e.repeat&&!frozen)heroTurtle.triggerSkill('hydro',keys,az);return;}
    if(e.code==='KeyT'){if(!e.repeat&&!frozen)heroTurtle.triggerSkill('surf',keys,az);return;}
    if(e.code==='KeyG'){if(!e.repeat&&!frozen)heroTurtle.triggerSkill('shell',keys,az);return;}
    if(e.code==='KeyK'){if(!e.repeat&&!frozen)heroTurtle.triggerSkill('stun',keys,az);return;}
  }
  // One charge clock, two keys: E sits under the hand that moves.
  if(!turtle&&e.code==='KeyE'){
    if(!e.repeat&&!frozen){if(sheet)reset();targetCheer=0;keys.add('KeyY');}
    return;
  }
  if(!turtle&&e.code==='KeyQ'){
    if(!e.repeat)toggleLock();
    return;
  }
  if(player.strafe&&e.code==='KeyF'){
    if(e.repeat||frozen||!ruler.hidden)return;
    if(sheet)reset();
    if(previewClip){previewClip=null;if(motionSelect)motionSelect.value='';}
    if(player.attemptParry())previewCombo=0;
    return;
  }
  if(/^Key[EFKLQTXZ]$/.test(e.code)||dueling&&e.code==='KeyR'&&frozen)return;
  if(turtle&&/^Key[BGIJMOUY]$/.test(e.code))return;
  if(previewClip&&/^(Key[WASDJUYNEFR]|Space|Arrow)/.test(e.code)){
    previewClip=null;
    if(motionSelect)motionSelect.value='';
    if(motionPlay){motionPlay.textContent='시연';motionPlay.setAttribute('aria-pressed','false');}
  }
  if(turtle&&e.code==='Space'){e.preventDefault();return;}
  if(sheet && /^(Key[WASDCVJUNY]|Space|Arrow)/.test(e.code))reset();
  if(!ruler.hidden&&/^Key[BIJNOUY]$/.test(e.code))setMeasure(false);
  keys.add(e.code);
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  switch(e.code){
    case 'KeyH':case 'Slash':
      toggle(help.hidden);
      if(canLook())mouseLook.request();
      break;
    case 'KeyR':if(dueling)player.drinkFlask();else reset();break;
    case 'Backspace':case 'Digit1':reset();break;
    case 'Digit2':reset();az=-Math.PI/2;break;
    case 'Digit3':reset();az=Math.PI;break;
    case 'Digit4':{const show=!sheet;reset();compareViews(show);break;}
    case 'Digit5':case 'Digit6':case 'Digit7':case 'Digit8':selectHeight(e.code==='Digit5'?heights[0]:elevations[Number(e.code.at(-1))-5]);break;
    case 'KeyT':if(sheet)reset();targetCheer=1-targetCheer;break;
    case 'KeyN':practice();break;
    case 'KeyY':sheet=false;targetCheer=0;break;
    case 'KeyC':clearLock();targetCheer=0;az=player.yaw+Math.PI;range=turtle?15:10.55;elevation=.245;orbit=false;break;
    case 'KeyV':clearLock();orbit=!orbit;break;
    case 'KeyM':setMeasure(ruler.hidden);break;
    case 'KeyP':
      if(wantsModel){
        if(style.dots)style.density=(style.density+1)%3;
        style.dots=true;
        syncFilters();
        tell(useWorld3D
          ?['기본 3D 도트 (192p)','고밀도 3D 도트 (240p)','초고밀도 3D 도트 (320p)'][style.density]
          :turtleModel
          ?['기본 도트 (288×300)','고밀도 도트 (384×400)','초고밀도 도트 (576×600)'][style.density]
          :['기본 도트 (144×104)','고밀도 도트 (216×156)','초고밀도 도트 (288×208)'][style.density]);
      }else{mode=(mode+1)%output.levels;resize();tell(canvas.width+' × '+canvas.height);}
      break;
    case 'Space':player.dodge(keys,az);break;
    case 'KeyZ':player.startDashSide(1);break;
    case 'KeyX':player.startDashSide(-1);break;
    case 'KeyI':playCombo();break;
    case 'KeyO':playCombo(5);break;
    case 'KeyB':previewElectric();break;
    case 'KeyG':showTrails=!showTrails;tell(showTrails?'공격 연출 켜짐':'공격 연출 꺼짐');break;
    case 'KeyJ':player.lightAttack(keys,az);break;
    case 'KeyU':player.heavyAttack(keys,az);break;
    case 'KeyK':player.startHit();break;
    case 'KeyL':player.startKnockdown();break;
    case 'KeyE':player.zap();break;
  }
});
addEventListener('keyup',e=>{
  if(heroTurtle){
    if(e.code==='KeyF')heroTurtle.endGuard();
    if(e.code==='KeyE')heroTurtle.releaseWater(keys,az);
  }
  if(e.code==='KeyF')player.endGuard();
  keys.delete(e.code==='KeyE'?'KeyY':e.code);
});
addEventListener('blur',leavePlay);
canvas.addEventListener('pointerdown',e=>{
  sound.open();
  const mouse=e.pointerType==='mouse'&&!handheld;
  if(!help.hidden){
    e.preventDefault();
    toggle(false);
    if(mouse&&canLook())mouseLook.request();
    return;
  }
  if(sheet) reset();
  if((!turtle||heroTurtle)&&e.button===1){
    e.preventDefault();
    toggleLock();
    return;
  }
  if(mouse&&canLook()){
    const entering=!mouseLook.active;
    mouseLook.request();
    // The click that enters play should never throw a punch.
    if(e.button===0&&!entering)strike();
    return;
  }
  if(e.button===2||mouseLook.active||frozen||(handheld&&drag))return;
  const {x,y}=viewPoint(e);
  drag={id:e.pointerId,x,y,sx:x,sy:y,btn:e.button,moved:false};
  orbit=false;
  if(e.isTrusted)canvas.setPointerCapture(e.pointerId);
  if(e.button===0) canvas.classList.add('moving');
});
// A second button pressed during the first sends no pointerdown of its own.
// Both attacks sit on the mouse, so read such presses here.
canvas.addEventListener('mousedown',e=>{
  if((turtle&&!heroTurtle)||frozen||!ruler.hidden||!help.hidden)return;
  if(e.button===2){
    previewClip=null;if(motionSelect)motionSelect.value='';
    if(heroTurtle)heroTurtle.heavyAttack(keys,az);
    else player.heavyAttack(keys,az);
  }
  else if(e.button===0&&e.buttons&2&&mouseLook.active)strike();
});
canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {x,y}=viewPoint(e);
  if(Math.hypot(x-drag.sx,y-drag.sy)>6) drag.moved=true;
  if(drag.btn===0 && drag.moved&&!player.lockTarget){
    az-=(x-drag.x)*.008;
    elevation=T.MathUtils.clamp(elevation+(y-drag.y)*.005,T.MathUtils.degToRad(heights[0]),Math.PI/3);
  }
  drag.x=x;drag.y=y;
});
canvas.addEventListener('pointerup',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const {x,y}=viewPoint(e);
  if(!handheld&&!frozen&&(!turtle||heroTurtle)&&!drag.moved&&ruler.hidden&&Math.hypot(x-drag.sx,y-drag.sy)<=6&&drag.btn===0)strike();
  drag=null;canvas.classList.remove('moving');
});
canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId){drag=null;canvas.classList.remove('moving');}});
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  if(sheet) reset();
  if(player.lockTarget)return;
  const zoom=Math.exp(.0011*e.deltaY*(e.deltaMode===1?16:1));
  if(!ruler.hidden)measureRange=T.MathUtils.clamp(measureRange*zoom,10.2,17);
  else range=T.MathUtils.clamp(range*zoom,turtle?9:3.65,turtle?24:12.5);
},{passive:false});
addEventListener('resize',()=>{
  if(sizeView()&&pad){pad.clear();drag=clashDrag=null;canvas.classList.remove('moving');}
  resize();
});
resize();
const tanHalfFov=Math.tan(T.MathUtils.degToRad(camera.fov*.5));
// Everything the fight puts over the picture, in real time.
function overlays(dt){
  if(opening?.active)return;
  if(delugePreview||patternPreview&&useWorld3D)sound.play('battle');
  if(!dueling)return;
  if(duel.advance(dt)){reset();curtain=1;}
  curtain=Math.max(0,curtain-dt*1.15);
  veil.style.opacity=Math.max(duel.veil,Math.min(1,curtain*1.3));
  ache=Math.max(0,ache-dt*2.1);
  const faint=player.dead?.5:player.hp<=28?.30+.10*Math.sin(t*5.2):0;
  pain.style.opacity=Math.max(ache*.72,faint);
  spark=Math.max(0,spark-dt*1.9);
  flash.style.opacity=calm?0:spark;
  const words=capture&&duel.state==='won'?'':duel.words;
  if(words)banner.textContent=words;
  banner.dataset.show=String(!!words);
  banner.dataset.end=duel.state;
  if(duel.encore&&again.hidden)leavePlay();
  again.hidden=!duel.encore;
  const mind=boss.water.mind;
  let track=opening||rehearsal?'battle':'field';
  if(duel.state==='lost')track='defeat';
  else if(duel.state==='won')track=capture?(duel.age>=success?'victory':null):duel.encore?'field':duel.age>1?'victory':null;
  else if(player.combat.targets[0]===boss&&mind.awake){
    if(boss.water.growing&&boss.water.clock.time<3.42){
      sound.prepareGiant();
      track=null;
    }else if(mind.giant)track='giant';
    else if(!rehearsal&&mind.enraged&&!opening)track='fury';
    else track='battle';
  }
  sound.play(track,duel.state==='won'?.5:1.1);
}
const probe=query.has('profile')?frameProbe(canvas):null;
function tick(now){
  if(opening?.active&&opening.skip(now)){requestAnimationFrame(tick);return;}
  probe?.begin(now);
  const rawDt=Math.min(.05,(now-previous)/1000);
  previous=now;
  opening?.advance(rawDt);
  // Clash time is real foreground time. Never stretch the five seconds
  // with the simulation dt cap, a hit hold, or an animation rate setting.
  const wasClashing=clash.active,previousFinish=clash.finish;
  if(wasClashing&&!document.hidden){
    clash.advance(clashStamp===null?0:Math.max(0,now-clashStamp)/1000,boss.water,player);
    clashStamp=now;
  }
  if(wasClashing){
    sound.clash(clash.phase,lastClashPhase,clash.won,previousFinish,clash.finish,clash.giant);
    lastClashPhase=clash.phase;
  }
  const entering=opening?.active,paused=frozen||entering||wasClashing;
  if(previewCombo&&!paused){
    if(previewStrong && player.comboStep===previewCombo)player.heavyAttack(keys,az);
    if(!player.atk||!player.comboStep||player.comboStep>=previewCombo)previewCombo=0;
    else if(!player.queuedAtk)player.lightAttack(keys,az);
  }
  const wasRolling=player.strafe&&player.roll>0;
  if(boss)boss.water.disabled=sheet||!ruler.hidden;
  const moveKeys=heroTurtle?.busy?new Set():keys;
  const dt=paused?0:player.advance(pace.advance(rawDt*timeScale),moveKeys,az);
  if(heroTurtle&&!paused){
    heroTurtle.advance(dt,keys,az);
    if(heroTurtle.event){tell(heroTurtle.event);heroTurtle.event=null;}
    // Respawn defeated training dummy automatically after 2s so combos never run dry
    const t0=player.combat.targets[0];
    if(t0&&t0.hp<=0&&t0.hitAge>1.8){t0.hp=t0.maxHp;t0.shock=t0.stun=0;}
  }
  const observed=observe(player,boss,paused?0:rawDt*timeScale);
  // Settlement still awards damage and stun. Their presentation has
  // already played at contact and the bounce, inside the cinematic.
  const events=wasClashing&&!clash.active&&clash.won
    ?observed.filter(e=>e.type!=='strike'&&e.type!=='stagger'):observed;
  const gapToBoss=boss?boss.position.distanceTo(player.position):Infinity;
  spriteFist?.update(boss,boss?.water,t);
  pace.react(events,1-T.MathUtils.smoothstep(gapToBoss,3,12));
  impacts.react(events,player,boss,boxingHand);
  duel.react(observed);
  const catching=capture&&duel.state==='won';
  if(catching&&!capture.view){
    capture.begin(camera,root,dummy);
    leavePlay();
    sound.clear();
  }
  if(!clash.active)sound.react(events,player,boss,az+shotOffset,heroTurtle,rawDt>0?dt/rawDt:timeScale);
  sound.advance(dt,player);
  for(const e of events){
    if(e.type==='hurt')ache=Math.max(ache,e.heavy?1:.62);
    if(e.type==='heal')ache=0;
    if(e.type==='parry'&&!e.reflection)spark=.16;
    if(e.type==='kill'||e.type==='stagger')spark=.24;
  }
  const continuing=wasRolling&&['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].some(k=>keys.has(k));
  if(continuing&&!player.roll)player.speed=player.stance=1;
  t+=entering?rawDt:dt;
  const preview=previewClip?{motion:previewClip,clip:previewClip}:null;
  if(player.atkEvent){
    if(!dueling)tell(player.atkEvent);
    player.atkEvent=null;
  }
  const acting=player.speed>.01 || player.busy() || player.jump;
  if(acting) orbitDelay=.85;
  orbitDelay-=rawDt;
  if(orbit && orbitDelay<=0)az+=.42*dt;
  const lift=Math.min(1,player.height/1.12);
  const dashGlow=Math.sin(Math.PI*(player.dashFwd||player.dashSide))*.75;
  const atkGlow=(player.atk==='atk5'||player.atk==='atk_heavy')?Math.sin(Math.PI*player.atkT)*.85:0;
  const combat=player.combat,current=combat.targets[0];
  const target=sheet||(current?.isBoss&&(!current.hp||!ruler.hidden))?null:current;
  // The beaten boss stays in the picture until the last dot has gone.
  const body=duel.state==='won'&&current===boss&&!boss.hp&&(catching?dissolve(duel.age)<1:duel.remains>0)&&!sheet?boss:null;
  if(player.lockTarget&&player.lockTarget!==target){
    if(body){lockOn.clear();player.lockTarget=null;finale=true;}
    else clearLock();
  }
  const locked=!!player.lockTarget;
  const frame=framing.sample(az,player,target?.isBoss?target:body,locked||finale&&duel.age<2.7,paused?0:rawDt,camera.aspect);
  if(boss){
    boss.fade=catching?dissolve(duel.age):1-duel.remains;
    boss.down=duel.state==='won'?duel.age:0;
    boss.rattle=pace.holding&&combat.strike?.hits.includes(boss)&&combat.time-combat.strike.time<.2?pace.rattle:0;
  }
  player.fade=duel.state==='lost'?T.MathUtils.smoothstep(duel.age,1.3,2.9)*.98:0;
  if(frame){
    az=frame.az;
    if(!wasClashing&&locked&&!player.busy()&&!player.runningForward&&!player.landing?.pose)player.yaw=az+Math.PI;
  }
  let subject=target??body;
  if(tracking&&!sheet&&!target){
    // A world-space path, independent of camera orbit and player motion.
    practiceTarget.position.x=3.45*Math.sin(t*1.28);
    practiceTarget.yaw=Math.atan2(player.position.x-practiceTarget.position.x,
      player.position.z-practiceTarget.position.z);
    practiceTarget.advance(dt);
    subject=practiceTarget;
  }
  const voltage=combat.powered?.84+.14*Math.sin(t*23):combat.charging?.2+combat.energy*.006:0;
  const glow=Math.max(Math.sin(Math.PI*player.spark),dashGlow,atkGlow,showTrails?voltage:0);
  updateHud(combat,target??(body&&duel.age<1.6?body:null),player);
  overlays(paused||document.hidden?0:rawDt);
  if(player.speed>.12||player.busy()||player.jump) targetCheer=0;
  cheer=T.MathUtils.damp(cheer,targetCheer,10,dt);
  focus.lerp(player.position,1-Math.exp(-dt*(player.backstep?48:17)));
  eye.copy(focus);
  const training=target&&!target.isBoss&&player.orbs?1-T.MathUtils.smoothstep(target.position.distanceTo(player.position),3.6,6):0;
  if(training)eye.lerp(target.position,.17*training);
  else if(!player.orbs&&target&&target.position.distanceTo(player.position)<3.6)eye.lerp(target.position,.35);
  const strong=player.atk==='atk_heavy'?(player._atkChainFrom||1):0;
  // Show the leading edge of a wide discharge without changing manual zoom.
  const frameWide=strong>=2 && showTrails
    ? T.MathUtils.smoothstep(player.atkT,0,pilot.atk_heavy.impact)*
      (1-T.MathUtils.smoothstep(player.atkT,.64,1)):0;
  eye.y=(turtle?1.92:.97)-.136*player.speed-.46*frameWide+(heroTurtle?player.height*.55:0);
  const pullback=frameWide?(electric[strong].reach-1.8)*frameWide*(1.1+2.4*Math.max(0,Math.sin(elevation))):0;
  // Fall back a little at a run and close in again when the hero stops.
  dash=T.MathUtils.damp(dash,dueling&&player.runningForward?1:0,3.2,dt);
  let distance=ruler.hidden?(range+pullback+.85*dash+training*1.25+(heroTurtle?player.height*1.35:0))*Math.max(1,(sheet?(turtle?2.26:1.78):tracking?1.16:framingWidth)/camera.aspect)
    :measureRange*Math.max(1,.6/camera.aspect,480/innerHeight);
  let cameraPitch=wantsModel?orbitPitch(elevation,eye.y,distance):elevation;
  const shell=target?.water?.shell?target.water:null;
  const flight=shell?shellFraming(shell,true):0;
  if(flight){
    distance+=Math.max(0,20.5-distance)*flight;
    const pad=shell.clock.time>=shell.shell.launch?shell.origin:target.position;
    eye.lerp(pad.clone().setY(eye.y),.5*flight);
  }
  const giantZoom=subject?.water?.zoom??0;
  distance+=giantZoom*Math.max(11.55,14/camera.aspect);
  if(frame){
    const k=frame.weight;
    distance=T.MathUtils.lerp(distance,frame.distance,k);
    cameraPitch=T.MathUtils.lerp(cameraPitch,frame.pitch,k);
    eye.x=T.MathUtils.lerp(eye.x,frame.x,k);
    eye.z=T.MathUtils.lerp(eye.z,frame.z,k);
    eye.y=T.MathUtils.lerp(eye.y,.97,k);
  }
  // Show the new routes while the shell is inside the water, then return
  // to the player's sightline for the roar. Do not change steering yaw.
  if(subject?.water?.growing&&!calm){
    const t=subject.water.clock.time;
    const reveal=T.MathUtils.smoothstep(t,.16,1.67)*(1-T.MathUtils.smoothstep(t,2.06,3.72));
    distance+=Math.max(0,Math.max(33,48/camera.aspect)-distance)*reveal;
    cameraPitch+=Math.max(0,.71-cameraPitch)*reveal;
    eye.x*=1-.55*reveal;
    eye.z*=1-.55*reveal;
  }
  // See the lane on either side of the moving fissure before committing to it.
  if(locked&&target?.water?.clock.move.id==='fault'&&!calm){
    const t=target.water.clock.time;
    const reveal=T.MathUtils.smoothstep(t,0,1.14)*(1-T.MathUtils.smoothstep(t,5.13,6.49));
    distance+=Math.max(0,Math.max(24,31/camera.aspect)-distance)*reveal;
    cameraPitch+=Math.max(0,.72-cameraPitch)*reveal;
    eye.x*=1-.18*reveal;
    eye.z*=1-.18*reveal;
  }
  const flood=target?.water?.flood;
  const wide=flood?T.MathUtils.smoothstep(flood.time,0,.75)*(1-T.MathUtils.smoothstep(flood.time,flood.stop,flood.stop+1.35)):0;
  // Move the lens off the boss–wall axis without rotating lock-on movement.
  // Start the arc only after the player has had time to find their seal.
  const side=locked&&useWorld3D&&wide&&!calling(target?.water)?wide*T.MathUtils.smoothstep(flood.time,2,4.85):0;
  const jet=target?.water?.hydro,clock=target?.water?.clock;
  const cross=locked&&useWorld3D&&jet&&!calm?T.MathUtils.smoothstep(clock.time,jet.close,clock.move.impact-.35)*
    (1-T.MathUtils.smoothstep(clock.time,jet.stop,jet.stop+.82)):0;
  const sweep=locked&&clock?.move.id==='laser'&&!calm?T.MathUtils.smoothstep(clock.time,0,2.1)*
    (1-T.MathUtils.smoothstep(clock.time,clock.move.stop,clock.move.recover)):0;
  if(sweep){
    eye.x=T.MathUtils.lerp(eye.x,target.position.x,.43*sweep);
    eye.z=T.MathUtils.lerp(eye.z,target.position.z,.43*sweep);
  }
  shotOffset=T.MathUtils.damp(shotOffset,side*(calm?.53:1.04)+cross*.46+sweep*.66,6,paused?0:rawDt);
  if(cross){
    eye.x=T.MathUtils.lerp(eye.x,target.position.x,.36*cross);
    eye.z=T.MathUtils.lerp(eye.z,target.position.z,.36*cross);
    cameraPitch+=.11*cross;
  }
  const shot=clash.active?lens.sample(clash,player,boss,rawDt,!!world3d,pitch):null;
  const shotAz=shot?.az??(catching?capture.view.yaw:az+shotOffset);
  if(wide){
    // Leave room for the extended crown above the 2D giant's roar.
    const crownRoom=!wantsModel&&target.water.giant?25:0;
    const room=Math.max(crownRoom,(14.2-2.4*side+Math.max(0,gapToBoss-6)*1.36)/Math.min(1,camera.aspect));
    distance+=Math.max(0,room-distance)*wide;
    cameraPitch+=Math.max(0,.46-.14*side-cameraPitch)*wide;
    eye.x=T.MathUtils.lerp(eye.x,(player.position.x+target.position.x)/2,side);
    eye.z=T.MathUtils.lerp(eye.z,(player.position.z+target.position.z)/2,side);
    eye.y=T.MathUtils.lerp(eye.y,1.32,side);
  }
  const foreground=subject?.isBoss&&!sheet&&ruler.hidden&&!entering&&
    freeBossFrame(eye,subject.position,shotAz,cameraPitch,distance,camera.aspect,
      (1-(frame?.weight??0))*(1-giantZoom)*(1-flight)*(1-wide));
  if(foreground){
    distance=foreground.distance;
    cameraPitch=foreground.pitch;
  }
  if(shot)cameraPitch=shot.close?.07:shot.pitch;
  // A grounded character cannot show its underside.
  const actorPitch=catching?capture.view.pitch:wantsModel?Math.max(0,cameraPitch):cameraPitch;
  // Snap only the actor. Camera orbit, steering and combat still use the continuous angles.
  const viewAz=entering?opening.view(shotAz):shotAz;
  const state=animation(player,t,viewAz,cheer>.5,actorPitch,pitch,viewDir);
  viewDir=state.dir;
  if(spriteField&&!shot)state.look=lockOn.sample(player,target,az,viewDir);
  canvas.dataset.locked=String(locked||!!state.look);
  state.motion=motion(player,t,state);
  if(spriteField){
    if(shot){
      state.dir=viewDir=shot.heroDir;
      const t=clash.age;
      state.motion={clip:'power3',index:t<.13?0:t<.23?1:t<.41?2:t<.64?3:4};
    }
    const facingDir=state.look&&!player.runningForward?state.look.head:state.dir;
    if(!shot)state.motion=sideHop(player,classicMotion(player,state.motion,state.pitch,facingDir),dt);
    canvas.dataset.pose=state.motion.clip;
    if(state.look&&!player.runningForward&&['idle','run'].includes(state.motion.clip))state.dir=state.look.head;
    canvas.dataset.idle='classic';
    canvas.dataset.bodyDir=canvas.dataset.headDir=state.dir;
  }
  const action=state.motion.clip;
  const turtlePose=heroTurtle?heroTurtle.pose(t):null;
  if(turtlePose)state.turtlePose=turtlePose;
  const shownMotion=heroTurtle?(preview?.clip??turtlePose.clip):player.guarding?'guard':player.parrying?'parry':player.backstep?'backstep':preview?.motion??(spriteField&&action==='run'&&!player.runningForward?'walk':drawModel && action==='run' && player.runBlend<.5?'walk':action);
  if(canvas.dataset.motion!==shownMotion)canvas.dataset.motion=shownMotion;
  canvas.dataset.cel=state.motion.rearFrame??state.motion.index;
  const snapped=drawModel?modelPitchDegrees(actorPitch,viewPitch):elevations[state.pitch];
  const nextPitch=wantsModel&&!frame&&elevation<=T.MathUtils.degToRad(groundView)?groundView:snapped;
  if(state.pitch!==pitch||nextPitch!==viewPitch){
    if(!shot&&nextPitch!==viewPitch&&!frame)tell(heightLabel(nextPitch));
    pitch=state.pitch;
    viewPitch=nextPitch;
    showHeight();
  }
  root.position.copy(player.position);
  if(action==='sidestep'){
    root.position.x+=state.motion.x;
    root.position.z+=state.motion.z;
  }
  root.rotation.y=player.yaw;
  const useModel=!!drawModel;
  const shownPitch=useModel?snapped:elevations[pitch],shownDir=sheet?2:viewDir;
  if(turtle){
    headTurn=state.motion.index===0&&!heroTurtle?.busy?lookStep(player,subject,headTurn):0;
    if(canvas.dataset.look!==String(headTurn))canvas.dataset.look=headTurn;
  }
  if(!useModel){
    root.visible=true;
    display(state,sheet?centers:null,glow,!shot&&showTrails?player:null,useModel,headTurn,t,player);
  }
  if(heroTurtle)root.material.uniforms.steel.value=heroTurtle.steel;
  const screwHeight=action==='sideRoll'?screwLift(player.roll):0;
  root.position.y=player.height+(preview?.height??0)+screwHeight+(state.motion.lift??0);
  if(canvas.dataset.pitch!==String(shownPitch))canvas.dataset.pitch=shownPitch;
  if(canvas.dataset.dir!==String(shownDir))canvas.dataset.dir=shownDir;
  const source=wantsModel?'actionmesh':'sprite';
  if(canvas.dataset.source!==source)canvas.dataset.source=source;
  const enemyAz=entering?opening.bearing(shotAz):viewAz;
  const dir=shot?shot.bossDir:subject?facing(subject.yaw,enemyAz,subject.isBoss?bossDir:undefined):0;
  const gaze=subject?.isBoss?subject.gaze(subject,player,dt,enemyAz,dir):null;
  if(subject?.isBoss)bossDir=dir;
  const overlap=subject?.isBoss?bossCover(player.position,subject.position,shotAz,cameraPitch,distance):0;
  const cover=useWorld3D?0:overlap;
  if(clash.downed&&!clash.downed.stun)clash.downed=null;
  displayTarget(subject,dir,pitch,!shot&&(locked||!!state.look),shot?0:gaze?.step,cover,t,player,catching,clash,enemyAz,cameraPitch);
  spriteFist?.update(subject,subject?.water,t);
  canvas.dataset.boss=String(!!subject?.isBoss);
  canvas.dataset.gaze=String(Math.round(gaze?.degrees??0));
  canvas.dataset.turning=String(!!(boss?.water.roaming&&boss.water.mind.pivoting));
  canvas.dataset.bossDir=subject?.isBoss?String(dir):'';
  const rawY=eye.y+distance*Math.sin(cameraPitch);
  let camY=rawY, horiz=distance*Math.cos(cameraPitch);
  look.copy(eye);
  if(rawY<cameraFloor){
    // 공중 시야(-30° 로우앵글)에서는 카메라가 지면에 박히지 않도록 풀밭 위로 고정하고 상공을 올려다본다.
    camY=cameraFloor;
    horiz=Math.sqrt(Math.max(1,distance*distance-(eye.y-camY)*(eye.y-camY)));
    const under=cameraFloor-rawY;
    const footAng=Math.atan2(-camY,horiz);
    const maxLookY=camY+horiz*Math.tan(footAng+Math.atan(.76*tanHalfFov));
    const maxExtra=Math.max(0,maxLookY-eye.y);
    if(maxExtra>0) look.y=eye.y+maxExtra*Math.tanh(under/(maxExtra+.001));
  }
  // Frame a standing character around 62% of screen height. Project the
  // neutral ground plane only so the jump, follow lag and hit shake still read.
  if(!sheet&&ruler.hidden){
    const slope=(camY-look.y)/horiz;
    const projected=.5+look.y/(2*tanHalfFov*(horiz+camY*slope));
    const feet=turtle?Math.min(tracking?(camera.aspect<1?.57:.69):.91,.60+.235*homeRange/distance):Math.min(.86,.62+.15*6.32/distance)-.05*frameWide-.055*training;
    const inset=contactInset[pitch]*6.32/(180*(distance+(eye.y-.97)*Math.sin(cameraPitch)));
    const shift=projected-feet+inset-flight*.145-giantZoom*.146;
    const base=frame?T.MathUtils.lerp(shift,lockOffset(frame,tanHalfFov),frame.weight):shift;
    let offset=T.MathUtils.lerp(base,projected-.68-giantZoom*.118,wide);
    if(foreground){
      const feetY=.5+foreground.footSlope/(2*tanHalfFov);
      offset+=foreground.weight*Math.max(0,Math.min(projected-.33,feetY-.80)-offset);
    }
    if(giantZoom){
      // The over-shoulder laser camera moves the look point away from the
      // player. Project the actual feet, including the lateral camera arc.
      const along=(player.position.x-eye.x)*Math.sin(shotAz)+(player.position.z-eye.z)*Math.cos(shotAz);
      const s=Math.sin(cameraPitch),c=Math.cos(cameraPitch);
      const feetY=.5+(eye.y*c+along*s)/(2*tanHalfFov*Math.max(.1,distance+eye.y*s-along*c));
      offset+=giantZoom*Math.max(0,feetY-.824-offset);
    }
    camera.setViewOffset(innerWidth,innerHeight,0,Math.round(offset*innerHeight),innerWidth,innerHeight);
  }else if(camera.view?.enabled)camera.clearViewOffset();
  camera.position.set(eye.x+Math.sin(shotAz)*horiz,camY,eye.z+Math.cos(shotAz)*horiz);
  const landed=landingAge(player);
  const crash=shell?shell.clock.time-shell.shell.crash:-1;
  if(crash>=0&&crash<.22){
    const u=crash/.22,amp=distance*2*tanHalfFov/180*(1-u)**2;
    const shake=new T.Vector3(1.4*Math.sin(17*u),-4.2*Math.cos(16*u),0)
      .applyAxisAngle(new T.Vector3(0,1,0),az).multiplyScalar(amp);
    camera.position.add(shake);
    look.add(shake);
  }else if(showTrails&&!sheet&&landed<.16){
    const u=landed/.16,amp=distance*2*tanHalfFov/180*(1-u)**2;
    const shake=new T.Vector3(.52*Math.sin(18*u),-3.3*Math.cos(13*u),0)
      .applyAxisAngle(new T.Vector3(0,1,0),az).multiplyScalar(amp);
    camera.position.add(shake);
    look.add(shake);
  }else if(showTrails && pilot[player.atk]?.contactStop && combat.strike?.hits.length && player.impactAge<.085){
    // One short impulse along the attack, damped before the next wind-up.
    const phase=player.impactAge/.085;
    const kick=distance*2*tanHalfFov/180*(player.atk==='atk1'?1.1:1.45)*(1-phase)**2;
    const shake=new T.Vector3(Math.sin(player.yaw),player.atk==='atk1'?.36:-.55,Math.cos(player.yaw))
      .multiplyScalar(kick*Math.cos(phase*7));
    camera.position.add(shake);
    look.add(shake);
  }else if(showTrails && (strong||['atk3','atk4','atk5'].includes(player.atk)) && player.impactAge<.135){
    const phase=player.impactAge/.135;
    const amplitude=distance*2*tanHalfFov/180*(strong?1.15+strong*.45:player.atk==='atk5'?2.9:1.7)*(1-phase)**2;
    const dx=amplitude*Math.cos(phase*20),dy=amplitude*Math.sin(phase*26)*.75;
    const shake=new T.Vector3(Math.cos(az)*dx,dy,-Math.sin(az)*dx);
    camera.position.add(shake);
    look.add(shake);
  }
  if(showTrails&&!sheet&&ruler.hidden){
    const dot=distance*2*tanHalfFov/180,jolt=pace.shake();
    const push=new T.Vector3(Math.cos(az)*jolt.x*dot,jolt.y*dot,-Math.sin(az)*jolt.x*dot);
    camera.position.add(push);
    look.add(push);
  }
  if(heroTurtle&&heroTurtle.shake>0&&!sheet){
    const u=heroTurtle.shakeTime/.20,amp=distance*2*tanHalfFov/180*heroTurtle.shake*u;
    const dx=amp*Math.cos(u*24),dy=amp*Math.sin(u*28)*.75;
    const push=new T.Vector3(Math.cos(az)*dx,dy,-Math.sin(az)*dx);
    camera.position.add(push);
    look.add(push);
  }
  camera.lookAt(look);
  if(catching)capture.hold(camera);
  if(shot)lens.place(camera);
  if(entering)opening.frame();
  const split=shot?.split??null;
  camera.updateMatrixWorld();
  spriteFist?.alignPorts(subject?.water,dir,dummy.userData.artPitch??pitch,camera,dummy);
  if(!ruler.hidden){
    camera.clearViewOffset();
    positionRuler(state.dir);
  }
  const power=showTrails && player.atk && !sheet
    ? Math.max(0,1-player.impactAge/.165)**2*(strong?.56+strong*.21:player.atk==='atk5'?1.35:player.atk==='atk3'?1:.57):0;
  const bearing=player.yaw+(strong?0:player.atk==='atk1'?-.55:.55);
  const offset=player.atk==='atk5'||strong>=3?0:.98;
  const contact=combat.strike?.point;
  if(contact&&combat.time-combat.strike.time<.165&&combat.strike.action===player.atk)
    impact.set(contact.x-player.position.x,contact.z-player.position.z,power);
  else impact.set(Math.sin(bearing)*offset,Math.cos(bearing)*offset,power);
  world3d?.light.begin(t);
  probe?.split(1);
  stage.begin(player.position,subject?.position);
  if(!sheet)rimWarning(stage,player,t,calm);
  const tip=slash(state,player,showTrails&&!sheet&&!turtle);
  if(world3d){
    field(t,camera,player.wallContact,player.water,dummy);
    if(!sheet&&showTrails){
      const hue=combat.powered?'fever':'lightning';
      if(glow>0)stage.emit(stage.local(player,0,player.height+.58,.42).world,
        hue,.70*glow,2.36);
      if(tip)stage.emit(stage.local(player,tip.x,tip.y+player.height,tip.z).world,hue,.84,2.25);
    }
  }else field(t,camera,lift,glow,sheet?centers:null,player.speed,impact,tip,combat.powered,locked?target.position:null,boss?.water);
  // The live shadow uses the light directions just updated by the field.
  const heroHitGlow=(player.hit&&(target?.water?.outcome==='hit'||target?.water?.curtainResult==='hit'||target?.water?.slamResult==='hit'||player.hitVertical))
    ?3.5*Math.max(0,1-player.hit/.35):0;
  let heroPose;
  if(useModel){
    const wHero={y:root.position.y,charge:glow+heroHitGlow,boost:combat.powered,steel:heroTurtle?heroTurtle.steel:-1,az:viewAz};
    heroPose=drawModel(player,t,viewDir,snapped,sheet,displayModel,action,state,preview,continuing,turtlePose,wHero);
  }
  drawBarrier?.(player,t,heroPose,sheet,stage);
  if(heroTurtle&&!sheet)heroTurtle.drawFX(stage,boxingHand);
  if(!useModel&&heroHitGlow>0)root.material.uniforms.charge.value+=heroHitGlow;
  if(drawBoss&&subject?.isBoss){
    const bossPitchDeg=T.MathUtils.clamp(T.MathUtils.radToDeg(cameraPitch),-25,60);
    const du=dummy.material.uniforms;
    const bossClip=drawBoss(subject,t,dir,bossPitchDeg,displayBossModel,previewBossClip,gaze?.degrees??0,{
      steel:du.steel.value,charge:du.charge.value,az:viewAz,opponent:player,level:gaze?.level
    });
    canvas.dataset.bossSource='actionmesh';
    if(canvas.dataset.bossMotion!==bossClip)canvas.dataset.bossMotion=bossClip;
  }else if(drawBoss&&useWorld3D){
    drawBoss(null,t,0,0,displayBossModel,null,0,null);
  }else if(subject?.isBoss){
    canvas.dataset.bossSource='sprite';
  }
  if(useWorld3D){
    scarecrow3d?.update(subject,t,az);
    setWorld3D(!!useModel,!!drawBoss);
    canvas.dataset.world='3d';
  }
  probe?.split(2);
  if(showTrails&&!sheet)fx(t,dt,player,camera,screwHeight>.03);
  else fx(t,dt,{...player,atk:null,landing:null},camera);
  discharge(player,showTrails&&!sheet&&!turtle,tip);
  pixels(player,state,dt,showTrails&&!sheet&&!turtle,!overlap&&stage.heroBehind);
  drawOrbs?.(player.orbs,player,t);
  if(!sheet)impacts.draw(paused?0:rawDt*timeScale,boss,cameraPitch,drawModel?.tailTip,boxingHand);
  if(drawWater){
    const water=!clash.active&&target?.water?.active?target.water:null;
    const fieldWater=!shot?.close&&target?.water&&!target.water.disabled&&target.hp>0?target.water:null;
    stage.sanctuary?.begin(fieldWater,player);
    updateSeal(fieldWater?.field,player,fieldWater?.giant);
    giantFx?.(fieldWater,t,stage);
    if(fieldWater)drawSeals(stage,fieldWater,player);
    const lead=water?.parryLead(player)??null;
    drawWater(water,shotAz,dir,pitch,player,cover,boxingHand,lead);
    drawCels?.(water,boxingHand);
    if(cinematic){
      if(water&&(calling(water)||clashPractice))cinematic.preload(water.giant);
      guideLink(stage,water,player,linkKey);
      canvas.dataset.clash=clash.active?clash.phase:calling(water)?'ready':'';
      canvas.dataset.share=clash.active?clash.share.toFixed(4):'';
    }
    canvas.dataset.radius=arenaRadius(player.water).toFixed(2);
    canvas.dataset.shelter=(water?.artillery||water?.clock.move.id==='echo')&&!water.clock.move.breaker&&between(water.boss.position,player.position)?'1':'0';
    canvas.dataset.pattern=water?.clock.move.id??'';
    canvas.dataset.attack=water?.clock.phase??'';
    const breaker=water?.clock.move.breaker;
    const charging=breaker&&water.clock.time>=breaker.start&&water.clock.time<breaker.release;
    canvas.dataset.breakerCharge=charging?(breaker.release-water.clock.time).toFixed(3):'';
    canvas.dataset.result=water?.outcome??'';
    canvas.dataset.curtain=water?.curtainResult??'';
    canvas.dataset.slam=water?.slamResult??'';
    canvas.dataset.rain=water?.shells.map(s=>s.result).filter(Boolean).join(',')??'';
    canvas.dataset.shellHits=water?.contacts.join(',')??'';
    canvas.dataset.surfHits=water?.surf?water.contacts.join(','):'';
    canvas.dataset.bossHeight=(water?.height??0).toFixed(3);
    canvas.dataset.stamina=player.stamina.toFixed(2);
    canvas.dataset.hp=player.hp;
    canvas.dataset.flasks=player.flasks;
    canvas.dataset.bossHp=boss.hp;
    canvas.dataset.stun=boss.stun.toFixed(2);
    canvas.dataset.gap=gapToBoss.toFixed(2);
    canvas.dataset.duel=duel.state;
    canvas.dataset.phase=boss.water.giant?'gmax':boss.water.mind?.phase??'';
    canvas.dataset.parryMiss=player.parryMiss.toFixed(3);
    canvas.dataset.wall=String(player.wallContact>0);
    canvas.dataset.parry=String(lead!==null);
    canvas.dataset.parryMs=lead===null?'':String(Math.ceil(lead*1000-1e-6));
  }
  // Last, so that no effect on the body covers it.
  markLock(paused?0:rawDt,!clash.active&&!sheet&&!player.dead&&wide<.6&&(locked||state.look)?target:null,dir,pitch);
  if(canvas.dataset.bgm!==sound.track)canvas.dataset.bgm=sound.track;
  if(catching)capture.draw(duel.age,boss.water.giant,duel.encore,stage,camera);
  beamField?.update(clash,shot,stage);
  stage.end();
  probe?.split(3);
  if(world3d)world3d.render(camera,stage.active,!shot&&!!(subject?.water?.giant||overlap),split);
  else output.render(scene,camera);
  // Wait for both live sheets, including the actual pitch chosen on load.
  if(entering&&(!spriteField||[root,dummy].every(node=>node.material.uniforms.atlas.value?.image?.width>1)))opening.ready();
  cinematic?.draw(clash,shot);
  pad?.sync(handheld&&!opening?.active&&duel.state==='fight'&&!clash.active&&!frozen&&help.hidden&&ruler.hidden&&!sheet,player);
  probe?.end();
  requestAnimationFrame(tick);
}
modelReady.then(({hero,boss:bossRenderer})=>{
  if((patternPreview||giantPreview)&&!query.has('dir'))toggleLock();
  drawModel=hero;
  drawBoss=bossRenderer;
  if(hero)player.strides=hero.strides??modelStrides;
  requestAnimationFrame(tick);
},error=>{
  document.querySelector('#error').hidden=false;
  throw error;
});
}
