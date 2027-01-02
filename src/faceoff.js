import {width as innerWidth,height as innerHeight} from './game-view.js';
import {Vector3,MathUtils} from 'three';

// Frame both actors in the arena. Only the lens travels, never the fighters.
export function faceoff(camera,player,boss,calm,start,preroll){
  const layer=document.getElementById('faceoff'),gate=layer.querySelector('.gate');
  const button=gate.querySelector('button'),ink=layer.querySelector('.ink');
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
    const vertical=1-MathUtils.smoothstep(innerWidth/innerHeight,.7,1.08);
    const width=Math.min(innerWidth*(.52+.42*vertical)/160,innerHeight*(.224+.012*vertical)/38);
    const dot=width<1?width:Math.min(6,Math.floor(width));
    box.style.width=160*dot+'px';
    box.style.left=Math.round(innerWidth*(.266+.234*vertical)-80*dot)+'px';
    box.style.bottom=Math.round(innerHeight*.025)+'px';
  }
  const origin=new Vector3(),axis=new Vector3(),offset=new Vector3();
  const ready=()=>!layer.hidden;
  let lastDraw=-Infinity;
  const half=Math.tan(camera.fov*Math.PI/360);
  const gap=axis.subVectors(player.position,boss.position).length();
  const home=Math.atan2(axis.x,axis.z);
  boss.yaw=home;
  // Solve the two horizontal screen anchors at their actual depths. Narrow
  // screens need a longer dolly and a taller sightline to clear the button.
  let angle=home,lift=0,scale=1;
  const play=camera.quaternion.clone();
  function compose(){
    const a=camera.aspect,vertical=1-smooth(a,.6,1.22);
    const f=Math.max(.404+.225*vertical,.282/a);
    scale=f/half;
    const nearK=Math.min(.42,(.495-.19*vertical)*a*f);
    const farK=Math.min(.42,(.54-.37*vertical)*a*f);
    const r=2.38+.49*vertical;
    angle=home+Math.atan(farK)+Math.asin(Math.min(.95,r*(nearK+farK)/gap/Math.hypot(1,farK)));
    const far=r+gap*Math.cos(angle-home);
    const foot=1.115-.115*vertical,other=.733-.288*vertical;
    const h=(foot-other)*2*f/(1/r-1/far);
    lift=.5+h/(2*f*r)-foot;
    const sn=Math.sin(angle),cs=Math.cos(angle);
    origin.set(r*(sn+nearK*cs),h,r*(cs-nearK*sn)).add(player.position);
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
    box.hidden=false;
    addEventListener('resize',sizeCall);
  }
  button.addEventListener('click',begin);
  return {
    get active(){return active;},
    skip(now){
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
      if(!box.hidden){
        drawCall(age);
        if(age<speech)return;
        age-=speech;
        box.hidden=true;
        removeEventListener('resize',sizeCall);
        ink.hidden=false;
      }
      mix=smooth(age,0,calm?.68:1.28);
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
    view(az){
      compose();
      const delta=angle-az;
      return az+Math.atan2(Math.sin(delta),Math.cos(delta))*(1-mix);
    },
    bearing(az){
      const fromBoss=Math.atan2(origin.x-boss.position.x,origin.z-boss.position.z);
      return az+Math.atan2(Math.sin(fromBoss-az),Math.cos(fromBoss-az))*(1-mix);
    },
    frame(){
      if(!active||mix>=1)return;
      offset.copy(camera.position);
      camera.position.lerpVectors(origin,offset,mix);
      axis.set(0,1,0);
      play.copy(camera.quaternion);
      camera.quaternion.setFromAxisAngle(axis,angle).slerp(play,mix);
      const dy=camera.view?.enabled?camera.view.offsetY:0;
      const z=MathUtils.lerp(scale,1,mix),edge=(1-z)*.5;
      camera.setViewOffset(innerWidth,innerHeight,innerWidth*edge,
        innerHeight*edge+z*MathUtils.lerp(lift*innerHeight,dy,mix),innerWidth*z,innerHeight*z);
    },
    ready(){
      if(!loaded||!layer.hidden||!active)return;
      layer.hidden=false;
      button.focus({preventScroll:true});
    }
  };
}
