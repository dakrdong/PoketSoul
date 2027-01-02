import {gbIntro} from './gb-intro.js';
import {Vector3,MathUtils} from 'three';

// Two live views share the same actors, pose time, shadow and pixel grid.
export function faceoff(camera,player,boss,calm,start,preroll,art){
  const layer=document.getElementById('faceoff'),gate=layer.querySelector('.gate');
  const button=gate.querySelector('button'),ink=layer.querySelector('.ink');
  const retro=art?gbIntro(layer,button,art,calm):null;
  const box=layer.querySelector('.callout'),letters=box.querySelectorAll('g path');
  // Glyphs share a 160 by 38 logical screen with the stepped border.
  const times=[0,.072,.147,.30,.37,.44,.51];
  const speech=calm?1.22:1.52;
  let typed=0;
  function drawCall(seconds){
    while(typed<times.length&&(calm||seconds>=times[typed])){
      letters[typed++].style.visibility='visible';
    }
  }
  function sizeCall(){
    if(retro){
      const dot=Math.min(innerWidth*.94/160,innerHeight*.26/38);
      box.style.width=160*(dot>=1?Math.floor(dot):dot)+'px';
      return;
    }
    const vertical=1-MathUtils.smoothstep(innerWidth/innerHeight,.7,1.08);
    const width=Math.min(innerWidth*(.52+.42*vertical)/160,innerHeight*(.224+.012*vertical)/38);
    const dot=width<1?width:Math.min(6,Math.floor(width));
    box.style.width=160*dot+'px';
    box.style.left=Math.round(innerWidth*(.266+.234*vertical)-80*dot)+'px';
    box.style.bottom=Math.round(innerHeight*.025)+'px';
  }
  const left=camera.clone(),right=camera.clone(),axis=new Vector3();
  const pair={left,right,axis};
  const usual=2*Math.tan(camera.fov*Math.PI/360);
  const ready=()=>!layer.hidden;
  let lastDraw=-Infinity;
  function setView(cam,p,theta,span,x,y,height,pitch){
    // Use a lens shift to place each fighter within the half frame.
    const r=span/usual;
    cam.position.set(r*Math.cos(pitch)*Math.sin(theta),height+r*Math.sin(pitch),r*Math.cos(pitch)*Math.cos(theta));
    cam.position.add(p).lerp(camera.position,mix);
    cam.rotation.set(-pitch,theta,0,'YXZ');
    cam.quaternion.slerp(camera.quaternion,mix);
    const dy=camera.view?.enabled?camera.view.offsetY:0;
    cam.setViewOffset(innerWidth,innerHeight,(.5-x)*innerWidth*(1-mix),MathUtils.lerp((.5-y)*innerHeight,dy,mix),innerWidth,innerHeight);
    cam.updateMatrixWorld();
  }
  let loaded=false;
  preroll.then(()=>{loaded=true;});
  let age=-1,mix=0,active=true;
  const smooth=MathUtils.smoothstep;
  const release=calm?.75:1.36;
  document.body.classList.add('faceoff');
  function begin(){
    if(age>=0||!active||layer.hidden)return;
    age=0;
    gate.hidden=true;
    start();
    sizeCall();
    drawCall(0);
    if(retro&&!calm)box.style.transform='translate(-50%,115%)';
    box.hidden=false;
    addEventListener('resize',sizeCall);
  }
  button.addEventListener('click',begin);
  return {
    get active(){return active;},
    skip(now){
      if(retro&&ready())retro(now/1000,age);
      if(age>=0||!ready())return false;
      if(now-lastDraw<1000/30-.5)return true;
      lastDraw=now;
      return false;
    },
    key(e){
      if(e.metaKey||e.ctrlKey||e.altKey||e.code==='Tab')return;
      e.preventDefault();
      if(!e.repeat&&['Enter','NumpadEnter','Space'].includes(e.code))begin();
    },
    advance(dt){
      if(!active||age<0||document.hidden)return;
      age+=dt;
      if(retro){
        if(!calm)box.style.transform='translate(-50%,'+Math.round(115*(1-smooth(age,0,.16)))+'%)';
        drawCall(age);
        if(age<speech)return;
        if(!calm&&age<speech+.24){
          layer.style.opacity=1-smooth(age,speech,speech+.24);
          return;
        }
        box.hidden=true;
        removeEventListener('resize',sizeCall);
        active=false;
        layer.hidden=true;
        document.body.classList.remove('faceoff');
        return;
      }
      if(!box.hidden){
        drawCall(age);
        if(age<speech)return;
        age-=speech;
        box.hidden=true;
        removeEventListener('resize',sizeCall);
        ink.hidden=false;
      }
      mix=calm?Number(age>=.27):smooth(age,.09,1.23);
      const sweep=calm?1:smooth(age,0,.26);
      ink.style.clipPath='inset(0 '+(100*(1-sweep))+'% 0 0)';
      ink.style.opacity=smooth(age,0,.09)*(1-smooth(age,release-.32,release));
      if(!calm)ink.style.transform='rotate(-5deg) scale('+(1+.26*(1-sweep)+.057*age)+')';
      if(age>=release){
        active=false;
        layer.hidden=true;
        document.body.classList.remove('faceoff');
      }
    },
    frame(){
      if(retro||!active||mix>=1)return null;
      const a=camera.aspect;
      const vertical=1-smooth(a,.7,1.08);
      const rear=player.yaw-Math.PI+.44;
      const front=boss.yaw;
      pair.follow=mix;
      const heroSpan=Math.max(1.86,MathUtils.lerp(2.89,1.68,vertical)/a,2.81*vertical);
      const bossSpan=Math.max(6.42,MathUtils.lerp(13.18,7.20,vertical)/a,12.0*vertical);
      setView(left,player.position,rear,heroSpan,.271+.137*vertical,1,.355+.06*vertical,.065);
      setView(right,boss.position,front,bossSpan,.779-.187*vertical,.39-.16*vertical,2.03,.06);
      axis.set(1-.74*vertical,.156+.844*vertical,1-smooth(mix,.42,.85));
      return pair;
    },
    ready(){
      if(!loaded||!layer.hidden||!active)return;
      if(retro&&!retro(performance.now()/1000))return;
      layer.hidden=false;
      button.focus({preventScroll:true});
    }
  };
}
