import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import current from '../../models/pikachu-tripo-v2-motion.glb';
import prior from '../../models/pikachu-tripo-v2.glb';
import front from '../../raw/pikachu/smooth-v2/front.png';
import right from '../../raw/pikachu/smooth-v2/right.png';
import back from '../../raw/pikachu/smooth-v2/back.png';

const $=s=>document.querySelector(s);
async function start(){
 const canvas=$('canvas');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));
 renderer.setClearColor(0xffffff,0);
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 const group=new T.Group();
 const loader=new GLTFLoader();
 const models=await Promise.all([prior,current].map(async bytes=>{
   const {scene:root,animations,parser}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
   group.add(root);
   const mixer=new T.AnimationMixer(root);
   return {root,mixer,clips:animations,extras:parser.json.extras};
 }));
 const {profileYaw,profileOffset}=models[1].extras;
 const base=178/143;
 scene.add(group,new T.HemisphereLight(0xfffdfc,0xffe4d3,1.95));
 for(const [pos,colour,intensity] of [[[-3,6,4],0xfff9f5,1.64],[[5,3,-3],0xe9f5ff,1.15],[[1,1,5],0xffffff,.42]]){
   const light=new T.DirectionalLight(colour,intensity);
   light.position.set(...pos);
   scene.add(light);
 }
 camera.position.z=3;
 const control=new OrbitControls(camera,canvas);
 control.enablePan=false;
 control.minZoom=.65;control.maxZoom=3;
 const modes=['','Idle','Walk','Run','Roll'];
 let mode=0,elapsed=0,previous=0,dirty=true,paused=false,speed=1;
 const scrub=$('#frame'),pause=$('#pause');
 const duration=()=>models[1].clips.find(c=>c.name===modes[mode])?.duration||1;
 const period=()=>duration()+(mode===4?.45:0);
 function hold(value){
   paused=value;pause.textContent=value?'▶':'Ⅱ';
   pause.setAttribute('aria-label',value?'재생':'일시정지');
   dirty=true;
 }
 function seek(frame){
   hold(true);
   elapsed=(frame+(+scrub.max+1))%(+scrub.max+1)/scrub.max*duration();
 }
 pause.onclick=()=>hold(!paused);
 scrub.oninput=()=>seek(+scrub.value);
 $('#prev').onclick=()=>seek(+scrub.value-1);
 $('#next').onclick=()=>seek(+scrub.value+1);
 $('#speed').onclick=e=>{
   speed=speed===1?.5:1;e.currentTarget.textContent=speed+'×';
 };
 function select(group,k){
   document.querySelectorAll('#'+group+' button').forEach((b,i)=>b.setAttribute('aria-pressed',k===i));
   dirty=true;
 }
 function orient(i){
   const deg=[0,profileYaw,90,180][i],r=T.MathUtils.degToRad(deg);
   camera.position.set(-3*Math.sin(r),0,3*Math.cos(r));
   camera.zoom=1;
   camera.updateProjectionMatrix();
   control.update();
   select('angle',i);
   $('img').src=[front,right,right,back][i];
   $('#caption').textContent='AGY · '+['정면','오른쪽','오른쪽','뒷면'][i];
 }
 function play(k){
   mode=k;elapsed=0;hold(false);
   $('#transport').hidden=!mode;
   scrub.max=k?models[1].clips.find(c=>c.name===modes[k]).tracks[0].times.length-1:1;
   for(const {mixer,clips} of models){
     mixer.stopAllAction();
     if(k)mixer.clipAction(clips.find(c=>c.name===modes[k])).reset().play();
   }
   select('motion',k);
 }
 function choose(k){
   models.forEach(({root},i)=>root.visible=i===k);
   select('model',k);
   $('#version').textContent=k?'새 모델':'이전 모델';
 }
 for(const [g,fn] of Object.entries({angle:orient,motion:play,model:choose})){
   document.querySelectorAll('#'+g+' button').forEach((b,i)=>b.onclick=()=>fn(i));
 }
 control.addEventListener('change',()=>{dirty=true});
 control.addEventListener('start',()=>select('angle',-1));
 new ResizeObserver(()=>{
   const {clientWidth:w,clientHeight:h}=canvas;
   if(!w||!h)return;
   renderer.setSize(w,h,false);
   const side=base/(2*(479/608)),a=w/h;
   camera.right=side*Math.max(1,a);camera.left=-camera.right;
   camera.top=side*Math.max(1,1/a);camera.bottom=-camera.top;
   camera.updateProjectionMatrix();dirty=true;
 }).observe(canvas);
 const params=new URLSearchParams(location.search);
 choose(params.has('old')?0:1);
 play(Math.max(0,modes.findIndex(m=>m.toLowerCase()===params.get('motion'))));
 orient(({front:0,side:2,back:3})[params.get('view')]??1);
 if(mode&&params.has('frame'))seek(Math.max(0,Math.min(+scrub.max,Math.floor(+params.get('frame')||0))));
 function draw(now){
   const dt=previous?Math.min((now-previous)/1000,.07):0;previous=now;
   if(mode&&(!paused||dirty)){
     if(!paused)elapsed=(elapsed+dt*speed)%period();
     const phase=Math.min(1,elapsed/duration());
     for(const {mixer,clips} of models){
       const clip=clips.find(c=>c.name===modes[mode]);
       mixer.setTime(phase*clip.duration);
     }
     scrub.value=Math.round(phase*scrub.max);
     $('#count').textContent=scrub.value+'/'+scrub.max;
     dirty=true;
   }
   if(dirty){
     const yaw=control.getAzimuthalAngle();
     $('#degree').textContent=Math.round(-yaw*180/Math.PI)+'°';
     const shift=((337.5-304)*base/486-profileOffset)/Math.sin(profileYaw*Math.PI/180);
     const moving=mode===2||mode===3;
     const scale=moving?.84:1;
     group.scale.setScalar(scale);
     group.position.set(0,base*(.5-558/608)*608/479+(moving?.18:0),moving?.105:mode?0:shift);
     renderer.render(scene,camera);dirty=false;
   }
   requestAnimationFrame(draw);
 }
 $('#status').remove();
 requestAnimationFrame(draw);
}
start().catch(err=>{$('#status').textContent='모델을 불러오지 못했습니다';console.error(err)});
