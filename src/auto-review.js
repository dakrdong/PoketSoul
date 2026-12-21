import {Player} from './movement.js';
import {motionClock,motionSheets,motionCell,gait,runIndex,rollIndex,viewHeights,initialPitch,turtle,heroName,walkFrames,frameSize,contactInset} from './auto-motion.js';
import turnaround from '../sprites/companion/turnaround.png';
import clips from '../sprites/autosprite/clips.json';
import {airWindows,animation} from './animation.js';
import {compareIdle} from './idle-review.js';
import strikes from '../sprites/autosprite/combat/clips.json';
import {pilot,attackFrame,electric} from './attacks.js';

// Record a buffered combo with the gameplay controller. Seeking reuses the
// same cancel times, air path and hit stops as play, even in reverse.
function recordCombo(level){
  const player=new Player(),keys=new Set(),clock=motionClock(),frames=[]
  player.lightAttack(keys,0)
  while(player.atk&&frames.length<1000){
    const time=frames.length*.004
    const pose=animation(player,time,0,false)
    frames.push({...clock(player,time,pose),height:player.height})
    if(player.comboStep<level)player.lightAttack(keys,0)
    else if(level<5)player.heavyAttack(keys,0)
    player.advance(.004,keys,0)
  }
  return frames
}
function chainReview(panel,images,directions,labels,reset){
  const section=document.createElement('section')
  section.id='chainPreview'
  section.innerHTML='<h2>연속 동작 <select id="chainRoute" aria-label="콤보 선택"></select> <small></small></h2><div class="angles"></div>'
  const choose=section.querySelector('select'),info=section.querySelector('small')
  for(const level of [5,1,2,3,4]){
    choose.add(new Option(level===5?'기본 1 → 5타':labels['heavy'+level],level))
  }
  const initial=Number(new URLSearchParams(location.search).get('chain'))
  if([1,2,3,4].includes(initial))choose.value=String(initial)
  let frames=recordCombo(+choose.value)
  choose.onchange=()=>{frames=recordCombo(+choose.value);reset()}
  const ctx=directions.map(name=>{
    const box=document.createElement('figure')
    box.innerHTML='<canvas width="110" height="166"></canvas><figcaption>'+name+'</figcaption>'
    section.lastElementChild.append(box)
    return box.firstChild.getContext('2d')
  })
  panel.querySelector('#strips').before(section)
  function show(ms,pitch,ratio,source){
    section.hidden=source
    if(source)return
    const i=ratio==null?Math.min(frames.length-1,Math.floor(ms/4)%(frames.length+65)):Math.round(ratio*(frames.length-1))
    const pose=frames[i],{clip,index,height}=pose
    const lift=Math.round(46*height*Math.cos(viewHeights[pitch]*Math.PI/180))
    info.textContent=labels[clip]+' · '+(index+1)+' / '+strikes[clip].count
    ctx.forEach((g,d)=>{
      const [col,row]=motionCell(pose,d)
      g.clearRect(0,0,110,166)
      g.fillStyle='#38595678'
      g.fillRect(34,148,42,3)
      g.drawImage(images[clip][pitch],col*144,row*104,144,104,-17,67-lift,144,104)
      g.canvas.dataset.motion=clip
      g.canvas.dataset.frame=index
      g.canvas.dataset.pitch=viewHeights[pitch]
    })
    return i/(frames.length-1)
  }
  return {show,timeAt:u=>4*u*(frames.length-1)}
}

// Project the controller's vertical arc into the current camera view.
function rollHeight(index,pitch){
  const [start,end]=airWindows.roll;
  const progress=(index+.5)/clips.roll.count;
  const phase=Math.max(0,Math.min(1,(progress-start)/(end-start)));
  return Math.round(.28*45*Math.sin(phase*Math.PI)*Math.cos(viewHeights[pitch]*Math.PI/180));
}
export async function reviewMotions(){
  document.title=heroName+' · 8방향 검수';
  document.body.classList.add('inspecting');
  const panel=document.querySelector('#inspection');
  panel.hidden=false;
  const $=sel=>panel.querySelector(sel);
  const directions=['정면','오른쪽 앞','오른쪽','오른쪽 뒤','후면','왼쪽 뒤','왼쪽','왼쪽 앞'];
  const set=new URLSearchParams(location.search).get('set');
  if(!turtle&&set==='idle')return compareIdle(panel,directions);
  const battle=!turtle&&set==='combat';
  const idleLink=document.createElement('a');
  idleLink.textContent='대기 고도 비교';
  if(!turtle)$('#otherHero').before(idleLink);
  const labels=turtle?{walk:'이동'}:battle?{
    atk1:'1타 · 가로베기',atk2:'2타 · 내려베기',atk3:'3타 · 꼬리 후리기',
    atk4:'4타 · 올려치기',atk5:'5타 · 급강하',
    // This review lists original sprite sheets. The fifth discharge is a model clip.
    ...Object.fromEntries(electric.slice(1).map((s,i)=>['heavy'+(i+1),(i+1)+'타 → '+s.name])
      .filter(([clip])=>strikes[clip])),
    charge:'기 모으기'
  }:{idle:'대기',run:'이동',roll:'구르기'};
  const active=turtle?{walk:{count:walkFrames,fps:16}}:battle?strikes:clips;
  const group=document.createElement('a');
  group.textContent=battle?'이동 · 구르기':'공격 · 기 모으기';
  if(!turtle)$('#otherHero').before(group);
  const [w,h,ground]=frameSize;
  let pitch=initialPitch;
  const heights=$('#reviewPitch');
  const walkView=turtle?'blastoise':'auto';
  $('#otherHero').textContent=turtle?'피카츄 보기':'거북왕 보기';
  $('h1').textContent=document.title;
  function updateLinks(){
    const suffix='&pitch='+viewHeights[pitch]+'&speed='+rate;
    idleLink.href='?hero=auto&review=1&set=idle&pitch='+(pitch===1?60:viewHeights[pitch])+'&speed='+rate;
    group.href='?hero=auto&review=1'+(battle?'':'&set=combat')+suffix;
    $('#toGame').href='?hero='+walkView+suffix;
    $('#otherHero').href='?hero='+(turtle?'auto':'blastoise')+'&review=1'+suffix;
  }
  const images={},rows=[];
  for(const [clip,label] of Object.entries(labels)){
    images[clip]=motionSheets[clip].map(src=>{const img=new Image();img.src=src;return img;});
    const list=document.createElement('section');
    list.innerHTML='<h2>'+label+' <small></small></h2><div class="angles"></div>';
    const contexts=directions.map((name,d)=>{
      const box=document.createElement('figure');
      box.innerHTML='<canvas width="108" height="100"></canvas><figcaption>'+name+'</figcaption>';
      if(turtle){box.firstChild.width=w;box.firstChild.height=h;}
      list.lastElementChild.append(box);
      return box.firstChild.getContext('2d');
    });
    $('#strips').append(list);
    rows.push({clip,contexts,info:list.querySelector('small')});
  }
  if(turtle){
    const sheet=document.createElement('section');
    sheet.id='turnaround';
    sheet.innerHTML='<h2>기준 3면도 <small>0°</small></h2><img alt="정면, 오른쪽, 후면">';
    sheet.lastChild.src=turnaround;
    panel.append(sheet);
  }
  await Promise.all(Object.values(images).flat().map(img=>img.decode()));
  const seek=$('#frameSeek'),pause=$('#freeze'),source=$('#source');
  let rate=new URLSearchParams(location.search).get('speed')==='0.25'?.25:1,playing=true,elapsed=0;
  let offsets={},scrub=null;
  const showChain=battle&&chainReview(panel,images,directions,labels,()=>$('#rewind').click());
  heights.selectedIndex=pitch;
  heights.onchange=()=>{pitch=heights.selectedIndex;updateLinks();paint();};
  addEventListener('keydown',e=>{
    if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^Digit[5-8]$/.test(e.code)){
      heights.selectedIndex=Number(e.code.at(-1))-5;heights.onchange();
    }
  });
  if(turtle)seek.max=walkFrames-1;
  function setRate(n){
    rate=n;updateLinks();
    for(const b of panel.querySelectorAll('[data-rate]'))b.setAttribute('aria-pressed',String(+b.dataset.rate===n));
  }
  function paused(value){
    playing=!value;
    pause.textContent=playing?'일시정지':'재생';
  }
  function paint(){
    if(battle){
      const u=showChain.show(elapsed,pitch,scrub,source.checked);
      if(u!=null&&playing)seek.value=Math.round(u*seek.max);
    }
    for(const {clip,contexts,info} of rows){
      const time=elapsed/1000+(offsets[clip]||0);
      const {count,fps}=active[clip];
      let index=Math.floor(time*fps)%count;
      if(!source.checked&&clip==='walk')index=Math.floor(time*count*2.55/(1.16*2))%count;
      if(!source.checked&&clip==='run')index=runIndex(time*2.55/1.16);
      if(!source.checked&&clip==='roll'){
        const turn=time%1.04;
        index=rollIndex(turn/.465);
      }
      if(battle&&!source.checked&&playing&&clip!=='charge'){
        const spec=pilot[clip]||pilot.atk_heavy;
        const ms=(time*1000)%(spec.duration+spec.stop+260);
        const contact=spec.duration*spec.impact;
        index=attackFrame(spec,(ms-Math.min(spec.stop,Math.max(0,ms-contact)))/spec.duration);
      }
      if((turtle||clip==='idle'||(clip==='atk3'&&source.checked))&&playing)seek.value=battle?Math.round(index*seek.max/(count-1)):index;
      info.textContent=(index+1)+' / '+count;
      contexts.forEach((g,d)=>{
        const [col,row]=motionCell({clip,index:turtle?index+1:index},d);
        if(turtle){
          g.clearRect(0,0,w,h);
          g.fillStyle='#38595678';g.fillRect(48,ground-contactInset[pitch],160,4);
          g.drawImage(images[clip][pitch],col*w,row*h,w,h,0,0,w,h);
          g.canvas.dataset.frame=index;g.canvas.dataset.pitch=viewHeights[pitch];
          return;
        }
        g.clearRect(0,0,108,100);
        g.fillStyle='#38595678';g.fillRect(33,83,42,3);g.fillRect(29,84,50,1);
        const lift=clip==='roll'?rollHeight(index,pitch):0;
        g.drawImage(images[clip][pitch],col*144,row*104,144,104,-18,2-lift,144,104);
        g.canvas.dataset.frame=index;g.canvas.dataset.pitch=viewHeights[pitch];
      });
    }
  }
  for(const button of panel.querySelectorAll('[data-rate]'))button.onclick=()=>setRate(+button.dataset.rate);
  pause.onclick=()=>{
    if(!playing&&scrub!=null){
      // Resume from the inspected point in the chain.
      if(battle&&!source.checked)elapsed=showChain.timeAt(scrub);
      scrub=null;
      if(battle&&!source.checked)offsets={};
    }
    paused(playing);
  };
  $('#rewind').onclick=()=>{elapsed=0;offsets={};scrub=null;paused(false);paint()};
  seek.oninput=()=>{
    paused(true);elapsed=0;
    const u=+seek.value/Number(seek.max);
    if(battle)scrub=u;
    for(const clip of Object.keys(active)){
      const {count,fps}=active[clip];
      offsets[clip]=(Math.round(u*(count-1))+.001)/fps;
    }
    if(!source.checked&&turtle)offsets.walk=(Math.round(u*(walkFrames-1))+.001)*1.16*2/(walkFrames*2.55);
    if(!source.checked&&!turtle&&!battle){
      offsets.run=(Math.round(u*(gait.count-1))+.001)*1.16*gait.strides/(gait.count*2.55);
      offsets.roll=u*.465;
    }
    paint();
  };
  source.onchange=()=>{
    if(battle)seek.max=source.checked?55:360;
    $('#rewind').click();
  };
  if(battle)seek.max=360;
  setRate(rate);paint();
  let last=performance.now();
  function tick(now){
    if(playing){elapsed+=Math.max(0,Math.min(100,now-last))*rate;paint()}
    last=now;requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
