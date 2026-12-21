import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {tripoShaders} from '../../src/tripo-field.js';
import {rollHeight} from '../../src/movement.js';
import original from '../../models/pikachu-tripo-rigged.glb';
import alternate from 'alternate-model';
import meta from '../../sprites/autosprite/clips.json';
import idle from '../../sprites/autosprite/idle.png';
import idle30 from '../../sprites/autosprite/direct/idle_p30.png';
import idle60 from '../../sprites/autosprite/direct/idle_p60.png';
import run from '../../sprites/autosprite/direct/run_00.png';
import run30 from '../../sprites/autosprite/direct/run_p30.png';
import run60 from '../../sprites/autosprite/direct/run_p60.png';
import roll from '../../sprites/autosprite/direct/roll_00.png';
import roll30 from '../../sprites/autosprite/direct/roll_p30.png';
import roll60 from '../../sprites/autosprite/direct/roll_p60.png';

const $=sel=>document.querySelector(sel);
const images={idle:[idle,idle30,idle60],run:[run,run30,run60],roll:[roll,roll30,roll60]};
const names=['정면','우측 앞','우측','우측 뒤','후면','좌측 뒤','좌측','좌측 앞'];
const params=new URLSearchParams(location.search);
let mode=['Idle','Walk','Run','Roll'].find(n=>n.toLowerCase()===params.get('motion'))||'Run';
let dir=/^[0-7]$/.test(params.get('dir'))?Number(params.get('dir')):2;
let pitch=[0,30,60].includes(+params.get('pitch'))?+params.get('pitch'):0;
let dots=true,playing=!params.has('stop'),speed=params.has('native')?1:.5,previous=0,dirty=true;
let phase=T.MathUtils.clamp(Number(params.get('phase'))||0,0,1);
let otherPhase=phase,synced=!params.has('native'),rigs=[];
const W=120,H=100,units=143,scale=.316*units;
// Sheets anchor on the lowest paw even from above. The two 3D cameras
// instead share a pivot at the ground point between the feet.
const base=()=>mode==='Roll'?82:78;
const ground=()=>base()-pitch*.35;
const radians=()=>T.MathUtils.degToRad(pitch);
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
const {vertexShader,fragmentShader,resolveShader}=tripoShaders;

async function actor(id,data){
  const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const canvas=$(id),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false});
  renderer.setClearColor(0,0);
  const mixer=new T.AnimationMixer(scene),tracks=new Map();
  for(const clip of animations){
    const a=mixer.clipAction(clip).setEffectiveWeight(0).setLoop(T.LoopOnce,1).play();
    a.paused=true;
    a.clampWhenFinished=true;
    tracks.set(clip.name,a);
  }
  for(const name of ['Walk','Run','Idle','Roll'])if(!tracks.has(name))throw Error('Missing motion '+name);
  // No camera-facing head adjustments, per-rig limb ink, bone edits or
  // pose-dependent bounds fitting. Preserve all authored joint motion.
  const toon={value:true};
  const light={value:new T.Vector3(-.65,1,.8).normalize()};
  scene.traverse(node=>{
    if(!node.isMesh)return;
    node.frustumCulled=false;
    const geo=node.geometry;
    geo.setAttribute('limbs',new T.BufferAttribute(new Float32Array(2*geo.attributes.position.count),2));
    const material=mat=>new T.ShaderMaterial({vertexShader,fragmentShader,defines:{UNITS:units.toFixed(1)},
      uniforms:{toon,light,lift:{value:0},albedo:{value:mat.map}}});
    node.material=Array.isArray(node.material)?node.material.map(material):material(node.material);
  });
  const camera=new T.OrthographicCamera(-W/2/scale,W/2/scale,1,-1,.01,800/units);
  const pass=new T.WebGLRenderTarget(W*6,H*6,nearest),block={value:4};
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{surface:{value:pass.texture},toon,block},
    vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:resolveShader,depthTest:false,depthWrite:false
  }));
  resolve.frustumCulled=false;
  const duration=name=>tracks.get(name).getClip().duration;
  function show(u){
    const size=dots?4:1;
    if(canvas.width!==W*6/size)renderer.setSize(W*6/size,H*6/size,false);
    block.value=size;toon.value=dots;
    for(const [name,a] of tracks){
      a.enabled=true;
      a.time=u*a.getClip().duration;
      a.setEffectiveWeight(name===mode?1:0);
    }
    mixer.update(0);
    scene.rotation.y=dir*Math.PI/4;
    camera.top=ground()/scale;
    camera.bottom=(ground()-H)/scale;
    camera.updateProjectionMatrix();
    camera.rotation.x=-radians();
    camera.position.set(0,0,400/units).applyQuaternion(camera.quaternion);
    renderer.setRenderTarget(pass);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(resolve,camera);
  }
  return {duration,show};
}

const sheet=$('#ref').getContext('2d');
sheet.canvas.width=W;
sheet.canvas.height=H;
const cache=new Map();
function reference(u){
  // The original game uses one locomotion atlas at two speeds.
  const key=mode==='Idle'?'idle':mode==='Roll'?'roll':'run';
  const source=images[key][pitch/30];
  if(!cache.has(source)){
    const img=new Image();
    img.onload=()=>{dirty=true};
    img.src=source;cache.set(source,img);
  }
  const img=cache.get(source);
  if(!img.naturalWidth)return;
  const {count,cols}=meta[key];
  // Frames 16–24 of the current atlas form one complete stride starting
  // at hind paw contact. The next contact is the first frame of the loop.
  const i=key==='run'?16+Math.floor((u%1)*9):Math.min(count-1,Math.floor(count*u));
  const cell=dir*count+i;
  const lift=key==='roll'?Math.round(45*rollHeight(u)*Math.cos(radians())):0;
  sheet.clearRect(0,0,W,H);
  sheet.drawImage(img,144*(cell%cols),104*Math.floor(cell/cols),144,104,W/2-72,base()-81-lift,144,104);
}
function controls(){
  for(const b of document.querySelectorAll('#motion button'))b.setAttribute('aria-pressed',b.dataset.name===mode);
  for(const b of document.querySelectorAll('#pitch button'))b.setAttribute('aria-pressed',Number(b.dataset.level)===pitch);
  $('#angle').textContent=names[dir];
  $('#label').textContent=mode==='Walk'||mode==='Run'?'2D 이동 원화':'2D 원화';
  $('#mode').setAttribute('aria-pressed',dots);
  $('#mode').textContent=dots?'도트':'3D';
  $('.stage').classList.toggle('dots',dots);
  $('.stage').style.setProperty('--line',100*base()/H+'%');
  $('.stage').classList.toggle('overhead',pitch>0);
  $('#play').setAttribute('aria-label',playing?'일시 정지':'재생');
  $('#play path').setAttribute('d',playing?'M2 1h4v14H2zM10 1h4v14h-4z':'M3 1l12 7-12 7z');
  $('#speed').textContent=speed+'×';
  if(rigs.length){
    const periods=rigs.map(r=>r.duration(mode));
    const same=Math.abs(periods[0]-periods[1])<.001;
    $('#timing').hidden=same;
    $('#timing').setAttribute('aria-pressed',synced);
    $('#timing').textContent=synced?'주기 맞춤':'각자 재생';
    document.querySelectorAll('figcaption small').forEach((el,i)=>{
      el.textContent=same?'':periods[i].toFixed(2)+'초';
    });
  }
  dirty=true;
}
for(const b of document.querySelectorAll('#motion button'))b.onclick=()=>{mode=b.dataset.name;otherPhase=phase=0;controls()};
for(const b of document.querySelectorAll('#pitch button'))b.onclick=()=>{pitch=Number(b.dataset.level);controls()};
$('#prev').onclick=()=>{dir=(dir+7)%8;controls()};
$('#next').onclick=()=>{dir=(dir+1)%8;controls()};
$('#speed').onclick=()=>{speed=speed===1?.25:speed*2;controls()};
$('#timing').onclick=()=>{synced=!synced;otherPhase=phase;controls()};
$('#play').onclick=()=>{playing=!playing;controls()};
$('#mode').onclick=()=>{dots=!dots;controls()};
$('#seek').oninput=e=>{playing=false;otherPhase=phase=Number(e.target.value)/1000;controls()};
addEventListener('keydown',e=>{
  if(e.target.matches('input,button'))return;
  if(e.code==='Space'){e.preventDefault();$('#play').click()}
  if(e.code==='ArrowRight')$('#next').click();
  if(e.code==='ArrowLeft')$('#prev').click();
});
controls();
Promise.all([actor('#first',original),actor('#second',alternate)]).then(actors=>{
  rigs=actors;
  controls();
  $('#status').textContent='';
  function draw(now){
    if(playing&&previous){
      const dt=Math.min(.06,(now-previous)/1000)*speed;
      const end=mode==='Roll'?1.6:1;
      phase=(phase+dt/actors[0].duration(mode))%end;
      otherPhase=synced||$('#timing').hidden?phase:(otherPhase+dt/actors[1].duration(mode))%end;
      dirty=true;
    }
    previous=now;
    if(dirty){
      dirty=false;
      const u=Math.min(1,phase);
      reference(u);
      actors[0].show(u);
      actors[1].show(Math.min(1,otherPhase));
      $('#seek').value=Math.round(u*1000);
      $('#progress').textContent=Math.round(u*100)+'%';
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}).catch(e=>{$('#status').textContent='모델을 불러오지 못했습니다';console.error(e)});
