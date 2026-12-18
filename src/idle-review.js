import {idleTakes,query,initialPitch,viewHeights,motionCell} from './auto-motion.js';
import {idle} from '../sprites/autosprite/clips.json';

// A shared clock keeps the four approved views on the same exposure through
// scrubbing, changing tiers, and changing which direction is enlarged.
export async function compareIdle(panel,names){
  const $=s=>panel.querySelector(s);
  panel.classList.add('compareIdle');
  const title='피카츄 · 대기 고도 비교';
  document.title=$('h1').textContent=title;
  const go=$('#toGame'),back=$('#otherHero');
  back.textContent='이동 · 구르기';
  go.textContent='게임에서 보기 ↗';
  const pitch=$('#reviewPitch'),seek=$('#frameSeek'),play=$('#freeze');
  const rateButtons=[...panel.querySelectorAll('[data-rate]')];
  const readout=document.createElement('small');
  $('#source').parentElement.replaceWith(readout);
  let tier=query.has('pitch')?initialPitch:3;
  let direction=Math.max(0,Math.min(7,parseInt(query.get('dir'),10)||0));
  let index=0,clock=0,playing=true,speed=query.get('speed')==='0.25'?.25:1;
  const display=$('#strips');
  display.innerHTML='<div id="idleFocus"></div><div id="idleChoice"><h2>정본 대기 · 8방향</h2><span>방향 선택　← →</span></div><div class="angles"></div>';
  const focus=viewHeights.map(angle=>{
    const node=document.createElement('figure');
    node.innerHTML='<figcaption>'+(angle>0?'+':'')+angle+'°'+' <span></span></figcaption><canvas width="104" height="84"></canvas>';
    $('#idleFocus').append(node);
    return {node,ctx:node.lastElementChild.getContext('2d')};
  });
  const thumbs=names.map((name,n)=>{
    const button=document.createElement('button');
    button.innerHTML='<canvas width="104" height="84"></canvas>'+name;
    button.onclick=()=>{direction=n;refresh();};
    $('.angles').append(button);
    return button;
  });
  const images=new Map();
  await Promise.all(idleTakes.map(async src=>{
    const img=new Image();img.src=src;await img.decode();images.set(src,img);
  }));
  function draw(g,src,d){
    const [col,row]=motionCell({clip:'idle',index},d);
    g.clearRect(0,0,104,84);
    g.fillStyle='#19333044';
    g.fillRect(33,72,38,2);g.fillRect(36,71,32,4);
    g.drawImage(images.get(src),col*144,row*104,144,104,-20,-9,144,104);
    g.canvas.dataset.frame=index;
    g.canvas.dataset.dir=d;
  }
  function paint(){
    focus.forEach(({ctx},i)=>draw(ctx,idleTakes[i],direction));
    thumbs.forEach((button,d)=>draw(button.firstChild.getContext('2d'),idleTakes[tier],d));
    readout.textContent=(index+1)+' / '+idle.count;
    seek.value=index;
  }
  function refresh(){
    pitch.selectedIndex=tier;
    thumbs.forEach((b,d)=>b.setAttribute('aria-pressed',String(d===direction)));
    rateButtons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.rate===speed)));
    focus.forEach(({node},i)=>{
      node.dataset.selected=String(i===tier);
      node.querySelector('span').textContent=names[direction];
    });
    const suffix='&pitch='+viewHeights[tier]+'&speed='+speed;
    go.href='?hero=auto&dir='+direction+suffix;
    back.href='?hero=auto&review=1'+suffix;
    play.textContent=playing?'일시정지':'재생';
    paint();
  }
  pitch.onchange=()=>{tier=pitch.selectedIndex;refresh();};
  play.onclick=()=>{playing=!playing;refresh();};
  $('#rewind').onclick=()=>{index=clock=0;playing=true;refresh();};
  seek.max=idle.count-1;
  seek.oninput=()=>{playing=false;clock=index=+seek.value;refresh();};
  rateButtons.forEach(b=>b.onclick=()=>{speed=+b.dataset.rate;refresh();});
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(/^Digit[5-8]$/.test(e.code))tier=Number(e.code.at(-1))-5;
    else if(e.target!==pitch&&e.target!==seek&&['ArrowLeft','ArrowRight'].includes(e.code)){
      direction=(direction+(e.code==='ArrowLeft'?7:1))%8;
    }else return;
    e.preventDefault();refresh();
  });
  refresh();
  let last=performance.now();
  function tick(now){
    if(playing){
      clock=(clock+Math.min(now-last,100)*speed*idle.fps/1000)%idle.count;
      if(Math.floor(clock)!==index){index=Math.floor(clock);paint();}
    }
    last=now;requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
