// 달솜 스튜디오: 실시간 도트 렌더를 방향·고도·셀 단위로 보고, 2D 원화를
// 겹쳐 실루엣 일치율을 재고, 셀마다 포즈를 보정한다.
import * as T from 'three';
import {createActor} from './render.js';
import {clips} from './clips.js';
import {bake,toClip,corrected,channels,celIndex,celStart} from './pose.js';
import saved from './fixes.js';
import {frame} from './rig.js';

const $=id=>document.getElementById(id);
const {width,height}=frame;
const names=['정면','오른쪽 앞','오른쪽','오른쪽 뒤','후면','왼쪽 뒤','왼쪽','왼쪽 앞'];
const pitches=[0,15,30,45,60];
const query=new URLSearchParams(location.search);

async function main(){
  const renderer=new T.WebGLRenderer({canvas:document.createElement('canvas'),alpha:true,antialias:false});
  const actor=await createActor(renderer);
  const byName=new Map(clips.map(c=>[c.name,c]));
  let fixes=structuredClone(saved);
  try{
    const kept=JSON.parse(localStorage.getItem('dalsom-fixes')||'null');
    if(kept)fixes=kept;
  }catch{}
  const state={clip:byName.has(query.get('clip'))?query.get('clip'):clips[0].name,progress:0,playing:query.get('play')!=='0',rate:1,
    dir:Number(query.get('dir'))||0,pitch:query.has('pitch')&&pitches.includes(Number(query.get('pitch')))?Number(query.get('pitch')):30,
    stepped:query.get('smooth')!=='1',mode:'live',channel:channels[0].key,rest:0};
  if(query.has('at'))state.progress=Number(query.get('at'));

  const pixels=new Uint8Array(width*height*4);
  function paint(ctx,target){
    renderer.readRenderTargetPixels(target,0,0,width,height,pixels);
    ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels),width,height),0,0);
  }
  function figure(parent,label){
    const box=document.createElement('figure');
    box.innerHTML='<canvas width="'+width+'" height="'+height+'"></canvas><figcaption>'+label+'</figcaption>';
    parent.append(box);
    return box;
  }
  const live=$('live'),reference=$('reference');
  live.width=reference.width=width;live.height=reference.height=height;
  const liveCtx=live.getContext('2d',{willReadFrequently:true}),referenceCtx=reference.getContext('2d',{willReadFrequently:true});
  const views=names.map((label,d)=>{
    const box=figure($('views'),label);
    box.onclick=()=>{state.dir=d;refresh(true);};
    return box;
  });

  for(const clip of clips)$('clip').add(new Option(clip.label||clip.name,clip.name));
  for(const deg of pitches)$('pitch').add(new Option((deg?'+':'')+deg+'°',deg));
  $('clip').value=state.clip;$('pitch').value=state.pitch;
  $('clip').onchange=()=>{state.clip=$('clip').value;state.progress=0;refresh(true);};
  $('pitch').onchange=()=>{state.pitch=Number($('pitch').value);refresh(true);};
  $('rate').onchange=()=>{state.rate=Number($('rate').value);};
  const play=on=>{state.playing=on;$('play').setAttribute('aria-pressed',String(on));};
  $('play').onclick=()=>play(!state.playing);
  $('stepped').onclick=()=>{state.stepped=!state.stepped;$('stepped').setAttribute('aria-pressed',String(state.stepped));refresh();};
  $('stepped').setAttribute('aria-pressed',String(state.stepped));
  $('seek').oninput=()=>{play(false);state.progress=Number($('seek').value)/1000;refresh();};
  addEventListener('keydown',e=>{
    if(e.target instanceof HTMLInputElement&&e.target.type!=='range'||e.target instanceof HTMLTextAreaElement)return;
    const clip=byName.get(state.clip),cel=celIndex(clip,state.progress);
    if(e.code==='Space'){e.preventDefault();play(!state.playing);}
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
      e.preventDefault();play(false);
      const next=(cel+(e.code==='ArrowRight'?1:clip.ms.length-1))%clip.ms.length;
      state.progress=celStart(clip,next)+1e-6;refresh();
    }
  });

  // The 2D reference: one cell of a sheet, registered by its lower centre.
  const art={image:null,mask:null};
  $('file').onchange=()=>{
    const file=$('file').files[0];
    if(!file)return;
    const image=new Image();
    image.onload=()=>{art.image=image;if(state.mode==='live')setMode('both');refresh(true);};
    image.src=URL.createObjectURL(file);
  };
  for(const id of ['cellW','cellH','column','rowIndex','shiftX','shiftY'])$(id).oninput=()=>refresh(true);
  $('mix').oninput=()=>refresh();
  $('follow').onclick=()=>{$('follow').setAttribute('aria-pressed',String($('follow').getAttribute('aria-pressed')!=='true'));refresh(true);};
  function setMode(mode){
    state.mode=mode;
    for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  }
  for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{setMode(b.dataset.mode);refresh();};
  function drawReference(cel){
    referenceCtx.clearRect(0,0,width,height);
    art.mask=null;
    if(!art.image)return;
    const w=Number($('cellW').value)||width,h=Number($('cellH').value)||height;
    const column=$('follow').getAttribute('aria-pressed')==='true'?cel:Number($('column').value)||0;
    if($('follow').getAttribute('aria-pressed')==='true')$('column').value=column;
    const x=Math.round((width-w)/2)+(Number($('shiftX').value)||0),y=height-h+(Number($('shiftY').value)||0);
    referenceCtx.drawImage(art.image,column*w,(Number($('rowIndex').value)||0)*h,w,h,x,y,w,h);
    const data=referenceCtx.getImageData(0,0,width,height).data;
    // Treat an opaque backdrop the colour of the first dot as empty.
    const flat=data[3]>250,mask=new Uint8Array(width*height);
    for(let i=0;i<mask.length;i++){
      const o=4*i;
      mask[i]=flat?Math.abs(data[o]-data[0])+Math.abs(data[o+1]-data[1])+Math.abs(data[o+2]-data[2])>24:data[o+3]>127;
    }
    art.mask=mask;
  }
  function compare(){
    const out=$('match');
    live.style.opacity=state.mode==='reference'?0:state.mode==='both'?Number($('mix').value)/100:1;
    reference.style.opacity=state.mode==='live'||state.mode==='diff'?0:1;
    if(!art.mask){out.textContent='';return;}
    const image=liveCtx.getImageData(0,0,width,height),data=image.data;
    let both=0,either=0;
    for(let i=0;i<art.mask.length;i++){
      const mine=data[4*i+3]>127,theirs=art.mask[i]===1;
      if(mine||theirs)either++;
      if(mine&&theirs)both++;
      if(state.mode!=='diff')continue;
      // Magenta: only the model. Cyan: only the drawing. Grey: both agree.
      const colour=mine&&theirs?[70,70,84,255]:mine?[255,64,190,255]:theirs?[60,220,255,255]:[0,0,0,0];
      data.set(colour,4*i);
    }
    if(state.mode==='diff')liveCtx.putImageData(image,0,0);
    out.textContent=either?Math.round(100*both/either)+'%':'';
  }

  // Pose corrections, stored per clip and cel as offsets on the rig's controls.
  for(const channel of channels){
    const b=document.createElement('button');
    b.textContent=channel.label;b.dataset.channel=channel.key;
    b.onclick=()=>{state.channel=channel.key;sliders();};
    $('bones').append(b);
  }
  const axes=['rx','ry','rz'];
  function entry(create){
    const clip=byName.get(state.clip),cel=celIndex(clip,state.progress);
    if(!create)return fixes[clip.name]?.[cel]?.[state.channel];
    return ((fixes[clip.name]??={})[cel]??={})[state.channel]??=[0,0,0];
  }
  function sliders(){
    const channel=channels.find(c=>c.key===state.channel),value=entry()||[0,0,0];
    for(const b of $('bones').children){
      b.setAttribute('aria-pressed',String(b.dataset.channel===state.channel));
      const used=fixes[state.clip]?.[celIndex(byName.get(state.clip),state.progress)]?.[b.dataset.channel];
      b.style.color=used?'#9cf5ff':'';
    }
    $('boneName').textContent='· '+channel.label+(channel.move?' (0.01 단위)':' (도)');
    axes.forEach((id,i)=>{
      const range=channel.move?30:120;
      $(id).min=-range;$(id).max=range;
      const shown=channel.move?value[i]*100:value[i];
      $(id).value=shown;$(id+'Out').textContent=Math.round(shown);
    });
  }
  let pending=0;
  function rebake(){
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(()=>{
      const clip=byName.get(state.clip);
      actor.add(toClip(bake(corrected(clip,fixes[clip.name]))));
      store();refresh(true);
    });
  }
  function store(){
    for(const [clip,cels] of Object.entries(fixes)){
      for(const [cel,list] of Object.entries(cels)){
        for(const [key,v] of Object.entries(list))if(v.every(n=>!n))delete list[key];
        if(!Object.keys(list).length)delete cels[cel];
      }
      if(!Object.keys(cels).length)delete fixes[clip];
    }
    const text=JSON.stringify(fixes);
    $('json').value='export default '+text+';';
    try{localStorage.setItem('dalsom-fixes',text);}catch{}
  }
  axes.forEach((id,i)=>{
    $(id).oninput=()=>{
      play(false);
      const channel=channels.find(c=>c.key===state.channel);
      entry(true)[i]=channel.move?Number($(id).value)/100:Number($(id).value);
      $(id+'Out').textContent=$(id).value;
      rebake();
    };
  });
  $('drop').onclick=()=>{
    const clip=byName.get(state.clip),cel=celIndex(clip,state.progress);
    if(fixes[clip.name])delete fixes[clip.name][cel];
    rebake();sliders();
  };
  $('copy').onclick=async()=>{
    $('json').select();
    try{await navigator.clipboard.writeText($('json').value);}catch{document.execCommand('copy');}
  };
  $('json').onchange=()=>{
    try{
      fixes=JSON.parse($('json').value.replace(/^\s*export default\s*/,'').replace(/;\s*$/,''));
      for(const clip of clips)actor.add(toClip(bake(corrected(clip,fixes[clip.name]))));
      store();refresh(true);sliders();
    }catch{$('json').value='export default '+JSON.stringify(fixes)+';';}
  };
  for(const clip of clips)if(fixes[clip.name])actor.add(toClip(bake(corrected(clip,fixes[clip.name]))));
  store();

  const sheet=$('sheet');
  let sheetKey='',lastKey='';
  function shown(clip,progress){
    return state.stepped?celStart(clip,celIndex(clip,progress)):progress;
  }
  function refresh(all){
    const clip=byName.get(state.clip),cel=celIndex(clip,state.progress),u=shown(clip,state.progress);
    const key=[clip.name,u,state.dir,state.pitch].join('/');
    if(all||key!==lastKey){
      lastKey=key;
      actor.blink(false);
      actor.pose([[clip.name,u,1]]);
      views.forEach((box,d)=>{
        paint(box.firstChild.getContext('2d'),actor.draw(1,d,state.pitch));
        box.setAttribute('aria-current',String(d===state.dir));
      });
      paint(liveCtx,actor.draw(0,state.dir,state.pitch));
      drawReference(cel);
    }else if(state.mode==='diff')paint(liveCtx,actor.frames[0]);
    compare();
    $('seek').value=Math.round(state.progress*1000);
    $('cel').textContent=(cel+1)+' / '+clip.ms.length;
    const wanted=[clip.name,state.dir,state.pitch,JSON.stringify(fixes[clip.name]||0)].join('/');
    if(wanted!==sheetKey){
      sheetKey=wanted;
      sheet.replaceChildren();
      clip.ms.forEach((ms,i)=>{
        actor.pose([[clip.name,celStart(clip,i),1]]);
        const box=figure(sheet,(i+1)+' · '+Math.round(ms)+'ms');
        paint(box.firstChild.getContext('2d'),actor.draw(2,state.dir,state.pitch));
        box.onclick=()=>{play(false);state.progress=celStart(clip,i)+1e-6;refresh();};
      });
      $('sheetInfo').textContent='· '+names[state.dir]+' · '+clip.ms.length+'장 · '+Math.round(clip.duration*1000)+'ms';
      actor.pose([[clip.name,u,1]]);
    }
    [...sheet.children].forEach((box,i)=>box.setAttribute('aria-current',String(i===cel)));
    sliders();
  }
  let previous=performance.now();
  function tick(now){
    const dt=Math.min(.1,(now-previous)/1000);
    previous=now;
    if(state.playing){
      const clip=byName.get(state.clip);
      if(state.rest>0)state.rest-=dt;
      else{
        state.progress+=dt*state.rate/clip.duration;
        if(state.progress>=1){
          // One-shot clips pause on their last drawing before replaying.
          state.progress=clip.loop?state.progress%1:0;
          if(!clip.loop){state.rest=.45;state.progress=.999999;setTimeout(()=>{if(state.progress>.99)state.progress=0;},450);}
        }
      }
      refresh();
    }
    requestAnimationFrame(tick);
  }
  refresh(true);
  // Handle for automated checks: pose any clip and read back the drawn frame.
  globalThis.dalsomStudio={actor,state,refresh,clips:byName,
    frame(name,progress,dir=state.dir,pitch=state.pitch){
      actor.pose([[name,progress,1]]);
      renderer.readRenderTargetPixels(actor.draw(3,dir,pitch),0,0,width,height,pixels);
      return new ImageData(new Uint8ClampedArray(pixels),width,height);
    }};
  // ?strip=Walk&dir=2&cols=8 lays every drawing of a clip across the page.
  // Several clips or directions may be listed with commas.
  function strip(names,dirs,pitch=state.pitch,cols=8,crop=[14,0,116,96]){
    let board=$('strip');
    if(!board){
      board=document.createElement('canvas');
      board.id='strip';
      board.style.cssText='position:absolute;left:0;top:0;z-index:9;background:#9fcb86;width:100%;image-rendering:pixelated';
      document.body.append(board);
    }
    const [cx,cy,w,h]=crop,cells=[];
    for(const name of names)for(const dir of dirs){
      const clip=byName.get(name);
      clip.ms.forEach((ms,i)=>cells.push([name,celStart(clip,i),dir,i,Math.round(celStart(clip,i)*clip.duration*1000)]));
      while(cells.length%cols)cells.push(null);
    }
    board.width=cols*w;board.height=Math.ceil(cells.length/cols)*h;
    const ctx=board.getContext('2d');
    ctx.font='8px monospace';
    cells.forEach((cell,i)=>{
      if(!cell)return;
      const [name,progress,dir,cel,ms]=cell,x=i%cols*w,y=Math.floor(i/cols)*h;
      ctx.putImageData(globalThis.dalsomStudio.frame(name,progress+1e-6,dir,pitch),x-cx,y-cy,cx,cy,w,h);
      ctx.fillStyle='#86b56f';ctx.fillRect(x,y+71-cy,w,1);
      ctx.fillStyle='#1b1820';ctx.fillText((cel?'':name+' ')+cel+' · '+ms,x+2,y+8);
    });
    return cells.length;
  }
  globalThis.dalsomStudio.strip=strip;
  // Drawings that touch the frame edge, where part of the body would be cut off.
  globalThis.dalsomStudio.clipped=(dirs=[0,1,2,3,4,5,6,7],heights=pitches)=>{
    const found=[];
    for(const clip of clips)clip.ms.forEach((ms,cel)=>{
      for(const dir of dirs)for(const pitch of heights){
        const data=globalThis.dalsomStudio.frame(clip.name,celStart(clip,cel)+1e-6,dir,pitch).data;
        let cut=false;
        for(let x=0;x<width&&!cut;x++)cut=data[4*x+3]>0||data[4*((height-1)*width+x)+3]>0;
        for(let y=0;y<height&&!cut;y++)cut=data[4*y*width+3]>0||data[4*(y*width+width-1)+3]>0;
        if(cut)found.push(clip.name+' '+cel+' d'+dir+' p'+pitch);
      }
    });
    return found;
  };
  if(query.has('strip')){
    strip(query.get('strip').split(','),(query.get('dir')||'2').split(',').map(Number),state.pitch,
      Number(query.get('cols'))||8,query.has('crop')?query.get('crop').split(',').map(Number):undefined);
  }
  document.body.dataset.ready='1';
  requestAnimationFrame(tick);
}
main().catch(error=>{
  document.body.dataset.error=String(error?.stack||error);
  console.error(error);
});
