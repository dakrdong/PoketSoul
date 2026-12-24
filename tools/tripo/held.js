// The 2D sheet, the rig as it plays today, and the same rig shown as held
// drawings. All three receive the same input at 60 steps a second.
import {WebGLRenderer,Vector2} from 'three';
import {tripoField} from '../../src/tripo-field.js';
import {tripoField as inkField} from '../../src/tripo-field.js?ink';
import {movementPose} from '../../src/tripo-motion.js';
import {motionSheets,motionCell} from '../../src/auto-motion.js';
import {overheadPixels} from '../../src/overhead.js';
import {attackPixels} from '../../src/attack-fit.js';
import {strikeSheets} from '../../src/strike-sheets.js';
import idle_00 from '../../sprites/autosprite/idle.png';
import idle_p30 from '../../sprites/autosprite/direct/idle_p30.png';
import idle_p60 from '../../sprites/autosprite/direct/idle_p60.png';
import run_00 from '../../sprites/autosprite/direct/run_00.png';
import run_p30 from '../../sprites/autosprite/direct/run_p30.png';
import run_p60 from '../../sprites/autosprite/direct/run_p60.png';
import roll_00 from '../../sprites/autosprite/direct/roll_00.png';
import roll_p30 from '../../sprites/autosprite/direct/roll_p30.png';
import roll_p60 from '../../sprites/autosprite/direct/roll_p60.png';
import {pilot} from '../../src/attacks.js';
import {holdPose} from './hold.mjs';
import {replay} from './replay.mjs';

const W=144,H=104,DOTS=45,VIEW=150,FLOOR=116;
const $=q=>document.querySelector(q);
const query=new URLSearchParams(location.search);
const sheets={...strikeSheets,idle:[,idle_00,idle_p30,idle_p60],run:[,run_00,run_p30,run_p60],roll:[,roll_00,roll_p30,roll_p60]};
const trials=[['idle','대기'],['walk','걷기'],['run','달리기'],['roll','구르기'],['charge','충전'],['combo','5연타'],
  ['heavy1','강 1'],['heavy2','강 2'],['heavy3','강 3'],['heavy4','강 4']];
const names=['정면','앞 오른쪽','오른쪽','뒤 오른쪽','뒤','뒤 왼쪽','왼쪽','앞 왼쪽'];
const pick=(k,list,other)=>list.includes(query.get(k))?query.get(k):other;
const view={trial:pick('motion',trials.map(t=>t[0]),'combo'),dir:(+query.get('dir')||0)%8,pitch:+pick('pitch',['0','30','60'],'0'),
  hold:query.get('hold')!=='0',ink:query.get('ink')!=='0'};
if(!query.has('dir'))view.dir=2;

const images=new Map();
async function cel(motion,dir,pitch){
  const src=sheets[motion.clip]?.[1+pitch/30];
  if(!src)return null;
  if(!images.has(src)){const img=new Image();img.src=src;images.set(src,img.decode().then(()=>img));}
  const id=[motion.clip,motion.index,dir,pitch].join();
  if(images.has(id))return images.get(id);
  const [x,y]=motionCell(motion,dir),c=new OffscreenCanvas(W,H),g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(await images.get(src),x*W,y*H,W,H,0,0,W,H);
  const data=g.getImageData(0,0,W,H);
  let px=new Uint32Array(data.data.buffer);
  if(pitch===60)px=overheadPixels(data.data,W,H,81);
  if(/^(atk|heavy)/.test(motion.clip))px=attackPixels(px,W,H,1+pitch/30,dir);
  g.putImageData(new ImageData(new Uint8ClampedArray(px.buffer,px.byteOffset,px.byteLength),W,H),0,0);
  images.set(id,c);
  return c;
}

const caster=()=>({ink:{},inkGround:{},inkGrid:{value:new Vector2()}});
const gpu=new WebGLRenderer({alpha:true});
const style={toon:true,dots:true,density:0};
const fields={plain:await tripoField(gpu,caster(),style),ink:await inkField(gpu,caster(),style)};
const buffer=new Uint8Array(W*H*4);
function read(target){
  gpu.readRenderTargetPixels(target,0,0,W,H,buffer);
  const c=new OffscreenCanvas(W,H),data=new ImageData(W,H);
  data.data.set(buffer);
  c.getContext('2d').putImageData(data,0,0);
  return c;
}
// Jumping the clock by a second per drawing drops the renderer's own
// blending and inertia, which would add in-betweens again.
function painter(field,held){
  let last,shot,count=0;
  return (actor,dir,pitch,frame)=>{
    const {p,t,state}=actor;
    let preview=null,time=t;
    if(held){
      const layers=frame?[[frame[0],frame[1],1]]:holdPose(movementPose(p,t,false,state),state.motion);
      const id=JSON.stringify(layers);
      if(id===last)return shot;
      last=id;time=++count;preview={layers,height:p.height};
    }
    field(p,time,dir,pitch,false,(target,contact)=>{shot={image:read(target),contact};},state.motion.clip,state,preview,false);
    return shot;
  };
}
async function film({trial,dir,pitch,hold,ink}){
  const field=fields.plain,now=painter(field,false),next=painter(ink?fields.ink:fields.plain,hold);
  const list=[],marks=[];
  let start,prev;
  for(const {include,ref,actor} of replay(trial,field.strides)){
    actor.state.lowView=false;
    const a=now(actor,dir,pitch);
    const motion=actor.state.motion;
    const b=next(actor,dir,pitch);
    if(!include)continue;
    start??=ref.p.position.clone();
    const lift=p=>Math.round(DOTS*(p.height||0)*Math.cos(pitch*Math.PI/180));
    const go=p=>p.position.distanceTo(start)*DOTS*Math.sin(dir*Math.PI/4);
    const m={...ref.state.motion},hit=(pilot[m.clip]??(/^heavy/.test(m.clip)?pilot.atk_heavy:null))?.hit;
    if(hit!=null&&m.index>=hit&&!(prev?.clip===m.clip&&prev.index>=hit))marks.push(list.length);
    prev=m;
    list.push({cels:[{image:await cel(m,dir,pitch),contact:81},a,b],lifts:[lift(ref.p),lift(actor.p),lift(actor.p)],
      moves:[go(ref.p),go(actor.p),go(actor.p)],motion:m,poses:motion});
  }
  return {list,marks};
}

const canvases=[...document.querySelectorAll('figure canvas')];
for(const c of canvases){c.width=VIEW;c.height=VIEW;}
let reel={list:[],marks:[]},at=0,playing=!query.has('frame'),speed=+pick('speed',['0.25','0.5','1'],'1'),job=0,rest=0;
function show(){
  const f=reel.list[at];
  if(!f)return;
  canvases.forEach((c,i)=>{
    const g=c.getContext('2d');
    g.clearRect(0,0,VIEW,VIEW);
    if(view.pitch===0){
      g.fillStyle='#b7bdb0';g.fillRect(0,FLOOR,VIEW,1);
      for(let x=-(f.moves[i]%22.5)-22.5;x<VIEW+23;x+=22.5)g.fillRect(Math.round(x),FLOOR+1,1,3);
    }
    const {image,contact}=f.cels[i]??{};
    if(image)g.drawImage(image,(VIEW-W)/2,FLOOR-contact-f.lifts[i]);
  });
  $('#seek').value=at;
  $('#count').textContent=`${at+1}/${reel.list.length}`;
}
async function load(){
  const id=++job;
  for(const b of document.querySelectorAll('[data-motion]'))b.setAttribute('aria-pressed',b.dataset.motion===view.trial);
  for(const b of document.querySelectorAll('[data-pitch]'))b.setAttribute('aria-pressed',+b.dataset.pitch===view.pitch);
  $('#hold').setAttribute('aria-pressed',view.hold);
  $('#ink').setAttribute('aria-pressed',view.ink);
  $('#angle').textContent=names[view.dir];
  await new Promise(r=>setTimeout(r));
  const next=await film(view);
  if(id!==job)return;
  const same=next.list.length===reel.list.length;
  reel=next;at=same?at:0;
  if(query.has('frame')){at=Math.min(reel.list.length-1,+query.get('frame'));query.delete('frame');}
  $('#seek').max=reel.list.length-1;
  $('#marks').replaceChildren(...reel.marks.map(m=>{const i=document.createElement('i');i.style.left=100*m/(reel.list.length-1)+'%';return i;}));
  document.body.dataset.ready=view.trial;
  show();
}
$('#motions').append(...trials.map(([id,name])=>{const b=document.createElement('button');b.dataset.motion=id;b.textContent=name;b.onclick=()=>{view.trial=id;at=0;load();};return b;}));
for(const b of document.querySelectorAll('[data-pitch]'))b.onclick=()=>{view.pitch=+b.dataset.pitch;load();};
const turn=n=>{view.dir=(view.dir+n+8)%8;load();};
$('#prev').onclick=()=>turn(-1);
$('#next').onclick=()=>turn(1);
$('#hold').onclick=()=>{view.hold=!view.hold;load();};
$('#ink').onclick=()=>{view.ink=!view.ink;load();};
const play=on=>{playing=on;$('#play').setAttribute('aria-label',on?'정지':'재생');$('#play path').setAttribute('d',on?'M2 1h4v14H2zM10 1h4v14h-4z':'M3 1l12 7-12 7z');};
$('#play').onclick=()=>play(!playing);
$('#speed').onclick=()=>{speed=speed===1?.25:speed*2;$('#speed').textContent=speed+'×';};
$('#speed').textContent=speed+'×';
$('#seek').oninput=e=>{play(false);at=+e.target.value;show();};
addEventListener('keydown',e=>{
  if(e.code==='Space'){e.preventDefault();play(!playing);}
  const step={ArrowRight:1,ArrowLeft:-1}[e.code];
  if(step&&reel.list.length){e.preventDefault();play(false);at=(at+step+reel.list.length)%reel.list.length;show();}
});
play(playing);
let before,carry=0;
function tick(now){
  if(playing&&before&&reel.list.length){
    carry+=Math.min(.1,(now-before)/1000)*60*speed;
    let moved=false;
    while(carry>=1){
      carry--;
      if(rest>0){rest--;continue;}
      at++;moved=true;
      if(at>=reel.list.length){at=0;rest=/idle|walk|run/.test(view.trial)?0:18;}
    }
    if(moved)show();
  }
  before=now;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
globalThis.film=o=>film({...view,...o});
// One row per pane, for checking many frames at a glance.
globalThis.strip=async(trial,dir,pitch,from,to,every)=>{
  const {list}=await film({...view,trial,dir,pitch}),cw=112,ch=112,k=2;
  const frames=list.slice(from,to||undefined).filter((_,i)=>i%every===0);
  const c=document.createElement('canvas'),g=c.getContext('2d');
  c.width=frames.length*cw*k;c.height=3*ch*k;
  g.imageSmoothingEnabled=false;g.fillStyle='#f9faf6';g.fillRect(0,0,c.width,c.height);
  frames.forEach((f,x)=>f.cels.forEach(({image,contact},y)=>{
    if(image)g.drawImage(image,(W-cw)/2,0,cw,H,x*cw*k,(y*ch+88-contact-f.lifts[y])*k,cw*k,H*k);
  }));
  return c.toDataURL();
};
await load().catch(e=>{$('#wait').textContent='불러오지 못했습니다';throw e;});
