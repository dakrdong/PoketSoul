import {localDelta} from './game-view.js';
import {parryRecovery} from './movement.js';

// The silhouettes are drawn on a shared 24-unit grid.
const art={
  light:'<path d="m3 18 4-7 13-9-9 13zm6 3 6-8 7-6-5 9zm-6-9 2-6 8-5z"/>',
  heavy:'<path d="m20 1-11 9 1 2-4 1-2-2-2 2 4 4-5 4 2 2 4-5 4 4 2-2-2-2 1-4 2 1 9-11-8 5z"/><path fill="#fff7c2" d="m22 2-9 10-1-1z"/>',
  dodge:'<circle cx="14.5" cy="7.5" r="3"/><path d="m4 17 4-8 4 1 4 4 3-1-1 3-4 1-4-3-2 4zm0-4H0l2-2h3zm2-4H2l2-2h3z"/><path fill="none" stroke="currentColor" stroke-width="1.8" d="M6 4a10 10 0 1 1-2 14"/><path d="M3 2v6l6-1z"/>',
  parry:'<path fill-rule="evenodd" d="M12 1 22 5v5q0 8-10 13Q2 18 2 10V5zm0 2.5L4.5 7v3q0 6 7.5 10 7.5-4 7.5-10V7z"/><path d="m14 5-7 8h4l-1 5 7-9h-4z"/>',
  flask:'<path fill="#ffdb93" d="M8 1h8v3H8z"/><path fill="#ffeac1" d="M8 5h8v4l4 4v7h-2v2H6v-2H4v-7l4-4z"/><path fill="#961b3b" d="M10 6h4v5l4 3v5H6v-5l4-3z"/><path fill="#ff5261" d="M6 14h12v3H6z"/><path fill="white" d="M8 13h2v3H8z"/>',
  lock:'<path d="M2 2h7v2H4v5H2zm13 0h7v7h-2V4h-5zM2 15h2v5h5v2H2zm18 0h2v7h-7v-2h5z"/><path fill-rule="evenodd" d="m12 5 7 7-7 7-7-7zm0 3-4 4 4 4 4-4z"/><circle cx="12" cy="12" r="1.5"/>',
  charge:'<path d="M12 1 4 14h6l-1 9 11-14h-7l4-8z"/>'
};
const labels={light:'약공격',heavy:'강공격',dodge:'구르기',parry:'패링',flask:'포션',lock:'락온',charge:'충전'};
const icon=name=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${art[name]}</svg>`;

export function touchPad(keys,press){
  const pad=document.createElement('div');
  pad.id='touchPad';
  pad.hidden=true;
  pad.innerHTML='<div id="thumb" role="group" aria-label="이동 조이스틱"><i></i></div><div id="cluster"></div>';
  const thumb=pad.firstElementChild,knob=thumb.firstElementChild;
  const buttons={},held=new Map();
  let pointer=null,cx,cy,reach;
  function move(e){
    if(pointer!==e.pointerId)return;
    const {x,y}=localDelta(e.clientX-cx,e.clientY-cy);
    keys.steer(x/reach,y/reach);
    const k=reach/Math.max(reach,Math.hypot(x,y));
    knob.style.transform=`translate(${x*k}px,${y*k}px)`;
    thumb.classList.toggle('sprint',!!keys.stick?.run);
  }
  function center(){
    pointer=null;
    keys.stick=null;
    knob.style.transform='';
    thumb.classList.remove('moving','sprint');
  }
  function release(e){
    if(e.pointerId===pointer)center();
    const action=held.get(e.pointerId);
    if(!action)return;
    held.delete(e.pointerId);
    buttons[action].classList.remove('down');
    if(action==='charge')keys.charging=false;
  }
  function clear(){
    center();
    for(const pointerId of held.keys())release({pointerId});
  }
  function bind(node,down){
    node.addEventListener('pointerdown',e=>{
      if(pad.hidden||e.button!==0)return;
      e.preventDefault();
      if(e.isTrusted)node.setPointerCapture(e.pointerId);
      down(e);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])node.addEventListener(event,release);
  }
  bind(thumb,e=>{
    if(pointer!==null)return;
    const r=thumb.getBoundingClientRect();
    cx=r.left+r.width/2;cy=r.top+r.height/2;reach=r.width*.41;
    pointer=e.pointerId;
    thumb.classList.add('moving');
    move(e);
  });
  thumb.addEventListener('pointermove',move);
  for(const [action,label] of Object.entries(labels)){
    const node=buttons[action]=document.createElement('button');
    node.type='button';
    node.dataset.pad=action;
    node.setAttribute('aria-label',action==='parry'?'배리어 패링':label);
    node.innerHTML=icon(action)+'<span>'+label+'</span>';
    if(action==='flask')node.insertAdjacentHTML('beforeend','<b></b>');
    (['flask','lock','charge'].includes(action)?pad:pad.lastElementChild).appendChild(node);
    bind(node,e=>{
      if(node.classList.contains('down'))return;
      node.classList.add('down');
      held.set(e.pointerId,action);
      press(action);
    });
    // Assistive activation has no preceding pointer event.
    node.addEventListener('click',e=>{if(e.detail===0&&!pad.hidden&&action!=='charge')press(action);});
  }
  document.body.appendChild(pad);
  pad.addEventListener('contextmenu',e=>e.preventDefault());
  addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  let lastCount=-1,lastMiss=-1,lastLock;
  function sync(visible,player){
    if(!visible){
      if(!pad.hidden){pad.hidden=true;clear();}
      return;
    }
    if(pad.hidden)pad.hidden=false;
    if(lastCount!==player.flasks){
      lastCount=player.flasks;
      buttons.flask.lastElementChild.textContent=String(lastCount);
      buttons.flask.classList.toggle('empty',!lastCount);
    }
    const miss=Math.ceil(100*player.parryMiss/parryRecovery);
    if(lastMiss!==miss){
      lastMiss=miss;
      buttons.parry.style.setProperty('--miss',miss+'%');
      buttons.parry.classList.toggle('cooling',miss>0);
    }
    if(lastLock!==!!player.lockTarget){
      lastLock=!!player.lockTarget;
      buttons.lock.setAttribute('aria-pressed',String(lastLock));
    }
  }
  return {sync,clear};
}
