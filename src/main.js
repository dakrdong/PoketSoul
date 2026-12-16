import * as T from 'three';
import {sprites} from './sprites.js';
import {animation,elevations} from './animation.js';
import {pixelRenderer} from './pixel.js';
import {meadow} from './meadow.js';
import {particles} from './fx.js';
import {Player} from './movement.js';

const canvas=document.querySelector('canvas'), help=document.querySelector('#help');
const button=document.querySelector('button'), keys=new Set();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.08,155);
const player=new Player();
const {root,display}=sprites(scene,canvas);
const field=meadow(scene,root),fx=particles(scene);
let output;
try{ output=pixelRenderer(canvas); }
catch(error) { document.querySelector('#error').hidden=false; throw error; }

let mode=0, t=0,az=0,elevation=.119,pitch=1,range=6.32,drag=null, orbit=false;
let cheer=0, targetCheer=0, sheet=false;
const centers=new T.Vector3(-2.13,.14,2.1);
function compareViews(show){sheet=show;}
let previous=0, noticeTimer, orbitDelay=0;
const focus=new T.Vector3(), eye=new T.Vector3(), look=new T.Vector3();
const pitchNames=['로우앵글','아이레벨','쿼터뷰','하이앵글'];
const message=document.querySelector('#status');
function resize(){
  output.resize(mode);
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
  help.hidden=!show;
  button.setAttribute('aria-expanded',String(show));
  button.querySelector('path').setAttribute('d',show?'M2 2h2v2H2z M4 4h2v2H4z M6 6h2v2H6z M8 8h2v2H8z M10 10h2v2h-2z M10 2h2v2h-2z M8 4h2v2H8z M4 8h2v2H4z M2 10h2v2H2z':'M4 1h6v2H4z M2 3h2v3H2z M10 3h2v4h-2z M8 6h2v2H8z M6 7h2v3H6z M6 11h2v2H6z');
}
button.onclick=()=>{toggle(help.hidden);button.blur();};
function reset(){
  compareViews(false);
  player.reset();
  focus.copy(player.position);
  az=0;elevation=.119;pitch=1;range=6.32;cheer=targetCheer=0;orbit=false;orbitDelay=0;
  keys.clear();
}
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(e.code==='Escape'){toggle(false);button.blur();return;}
  if(e.target===button && (e.code==='Space'||e.code==='Enter')) return;
  if(sheet && /^(Key[WASDCEV]|Space|Arrow)/.test(e.code))reset();
  keys.add(e.code);
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat)return;
  switch(e.code){
    case 'KeyH':case 'Slash':toggle(help.hidden);break;
    case 'KeyR':case 'Digit1':reset();break;
    case 'Digit2':reset();az=-Math.PI/2;break;
    case 'Digit3':reset();az=Math.PI;break;
    case 'Digit4':{const show=!sheet;reset();compareViews(show);break;}
    case 'KeyT':if(sheet)reset();targetCheer=1-targetCheer;break;
    case 'KeyC':targetCheer=0;az=player.yaw+Math.PI;range=10.55;elevation=.245;orbit=false;break;
    case 'KeyV':orbit=!orbit;break;
    case 'KeyP':mode=(mode+1)%output.levels;resize();tell(canvas.width+' × '+canvas.height);break;
    case 'Space':player.dodge();break;
    case 'KeyE':player.zap();break;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{keys.clear();drag=null;canvas.classList.remove('moving');});
canvas.addEventListener('pointerdown',e=>{
  if(!help.hidden){toggle(false);return;}
  if(sheet) reset();
  drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  orbit=false;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('moving');
});
canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  az-=(e.clientX-drag.x)*.008;
  elevation=T.MathUtils.clamp(elevation+(e.clientY-drag.y)*.005,-.55,1.12);
  drag.x=e.clientX;drag.y=e.clientY;
});
canvas.addEventListener('lostpointercapture',()=>{drag=null;canvas.classList.remove('moving');});
canvas.addEventListener('wheel',e=>{
  e.preventDefault();
  if(sheet) reset();
  range=T.MathUtils.clamp(range*Math.exp(.0011*e.deltaY*(e.deltaMode===1?16:1)),3.65,12.5);
},{passive:false});
addEventListener('resize',resize);
resize();
const tanHalfFov=Math.tan(T.MathUtils.degToRad(camera.fov*.5));
function tick(now){
  const dt=Math.min(.05,(now-previous)/1000);
  previous=now;
  t+=dt;
  player.advance(dt,keys,az);
  if(player.speed>.01 || player.roll) orbitDelay=.85;
  orbitDelay-=dt;
  if(orbit && orbitDelay<=0)az+=.42*dt;
  const lift=Math.sin(Math.PI*player.roll), glow=Math.sin(Math.PI*player.spark);
  if(player.speed>.12||player.roll) targetCheer=0;
  cheer=T.MathUtils.damp(cheer,targetCheer,10,dt);
  const state=animation(player,t,az,cheer>.5,elevation,pitch);
  if(state.pitch!==pitch){
    pitch=state.pitch;
    const deg=elevations[pitch];
    tell(`고도 ${deg>0?'+':''}${deg}° · ${pitchNames[pitch]}`);
  }
  root.position.copy(player.position);
  root.rotation.y=player.yaw;
  display(state,sheet?centers:null,glow);
  root.position.y=lift*.28;
  focus.lerp(player.position,1-Math.exp(-dt*17));
  eye.copy(focus);
  eye.y=.97-.136*player.speed;
  const distance=range*Math.max(1,(sheet?1.78:.91)/camera.aspect);
  const minCamY=.24;
  const rawY=eye.y+distance*Math.sin(elevation);
  let camY=rawY, horiz=distance*Math.cos(elevation);
  look.copy(eye);
  if(rawY<minCamY){
    // 공중 시야(-30° 로우앵글)에서는 카메라가 지면에 박히지 않도록 풀밭 위로 고정하고 상공을 올려다본다.
    camY=minCamY;
    horiz=Math.sqrt(Math.max(1,distance*distance-(eye.y-camY)*(eye.y-camY)));
    const under=minCamY-rawY;
    const footAng=Math.atan2(-camY,horiz);
    const maxLookY=camY+horiz*Math.tan(footAng+Math.atan(.76*tanHalfFov));
    const maxExtra=Math.max(0,maxLookY-eye.y);
    if(maxExtra>0) look.y=eye.y+maxExtra*Math.tanh(under/(maxExtra+.001));
  }
  camera.position.set(eye.x+Math.sin(az)*horiz,camY,eye.z+Math.cos(az)*horiz);
  camera.lookAt(look);
  camera.updateMatrixWorld();
  field(t,camera,lift,glow,sheet?centers:null,player.speed);
  fx(t,dt,player,camera);
  output.render(scene,camera);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
