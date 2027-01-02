import {handheld} from './game-view.js';
import {calling,insideCircle,sealCost,liveSeal} from './beam-clash.js';
import {parryRecovery} from './movement.js';
import {maxHealth} from './vitals.js';
import {chargeSeconds,wallSeconds} from './deluge.js';

export function sealKey(stage){
  const badge=document.getElementById('sealKey'),key=badge.querySelector('kbd'),bar=badge.querySelector('span');
  return (field,player,giant=false)=>{
    const s=field?.nearby(player.position)??field?.seals.find(s=>s.wall?.covered);
    if(!s||player.dead){badge.hidden=true;return;}
    const pos=stage.project(player.position,1.22);
    if(pos.depth<.4){badge.hidden=true;return;}
    const mode=s.wall?'wall':field.charging===s?'charge':'ready';
    const amount=s.wall?s.wall.left/wallSeconds:s.charge/chargeSeconds;
    const x=100*pos.x/stage.width;
    badge.hidden=false;
    badge.style.setProperty('--gate',100*sealCost(giant)/chargeSeconds+'%');
    badge.classList.toggle('linked',!s.wall&&liveSeal(s,giant));
    badge.style.left='clamp(58px, '+x+'%, 100% - 58px)';
    badge.style.top='clamp(42px, '+(100*pos.y/stage.height)+'% - 18px, 100% - 45px)';
    if(badge.dataset.mode!==mode){
      badge.dataset.mode=mode;
      bar.setAttribute('aria-label',s.wall?'장벽 남은 시간':'장벽 충전');
    }
    const label=s.wall?s.wall.left.toFixed(1):'E';
    if(key.textContent!==label)key.textContent=label;
    const value=Math.round(amount*100);
    if(bar.getAttribute('aria-valuenow')!==String(value)){
      bar.setAttribute('aria-valuenow',value);
      bar.firstElementChild.style.transform='scaleX('+amount+')';
    }
  };
}

export function battleHud(){
  const $=id=>document.getElementById(id);
  const level=$('power'),enemy=$('enemy'),bar=$('watts'),label=$('powerLabel');
  const phase=$('powerPhase'),amount=$('powerAmount'),practice=$('practice');
  level.setAttribute('aria-label','전력');
  const electric=$('electricTrack'),stamina=$('stamina');
  const life=$('life'),flasks=$('flasks'),slots=$('slots');
  const surge=$('deluge'),timer=surge.querySelector('strong'),hint=surge.querySelector('b'),progress=surge.querySelector('i');
  let before=0,shown=0;
  function text(node,v){
    const str=String(v);
    if(node.textContent!==str)node.textContent=str;
  }
  function fill(track,value){
    track.firstElementChild.style.transform='scaleX('+value/100+')';
    track.setAttribute('aria-valuenow',Math.ceil(value));
  }
  return (c,target,player)=>{
    const w=target?.water,f=w?.flood;
    const drill=w?.clock.openWithDeluge&&w.clock.time<0;
    surge.hidden=!drill&&(!f||f.time>=f.stop);
    if(!surge.hidden){
      const firing=f?.time>=f?.impact;
      const mode=drill?'prep':calling(w)?(insideCircle(player)?'link':'center'):w.outcome==='hit'?'hit':f.covered?'cover':
        f.field.seals.some(s=>s.wall)?'hide':f.field.nearby(player.position)?'activate':'seek';
      const left=drill?-w.clock.time:(firing?f.stop:f.impact)-f.time;
      if(surge.dataset.mode!==mode)surge.dataset.mode=mode;
      text(surge.firstElementChild,drill?'사전 준비':firing?'분사 중':'하이드로펌프');
      const holdHint=handheld?'충전 길게':'E 길게';
      text(hint,({link:handheld?'충전':'E 충전',center:'중앙으로',prep:holdHint,cover:'엄폐',hide:'돌벽 뒤로',activate:holdHint,seek:'충전한 문양으로',hit:'직격'})[mode]);
      text(timer,(Math.ceil(left*10)/10).toFixed(1));
      progress.style.transform='scaleX('+left/(drill?8:firing?f.stop-f.impact:f.impact)+')';
    }
    if(player?.strafe){
      const key=$('parryKey');
      key.classList.toggle('cooling',player.parryMiss>0);
      if(player.parryMiss)key.style.setProperty('--recovery',Math.ceil(100*player.parryMiss/parryRecovery)+'%');
      fill(electric,c.energy);
      fill(stamina,player.stamina);
      $('resources').classList.toggle('tired',!!player.exhausted);
      text($('fatigue'),player.exhausted?'지침 '+Math.ceil(player.exhausted):'');
    }
    const duel=!!player?.mortal;
    life.hidden=slots.hidden=!duel;
    if(duel){
      const width=100*player.hp/maxHealth+'%';
      for(const bar of life.children)bar.style.width=width;
      life.setAttribute('aria-valuenow',Math.ceil(player.hp));
      life.classList.toggle('low',player.hp<=28);
      text(flasks,player.flasks);
      slots.classList.toggle('dry',!player.flasks);
    }
    // The duel already shows the current on its own track.
    level.hidden=duel?!c.powered:!(c.energy||c.charging);
    level.classList.toggle('boost',c.powered);
    const seconds=Math.ceil(c.remaining*10)/10;
    text(label,c.powered?'전력 해방':'전력');
    text(amount,c.powered?seconds.toFixed(1)+'초':Math.ceil(c.energy)+' / 100');
    text(phase,c.powered?(player?.atk?.startsWith('power')?'공격력 +50%':'공격력 +30%'):c.charging?'충전 중':'');
    const percent=c.powered?Math.min(100,c.remaining*10):c.energy;
    bar.style.width=percent+'%';
    level.setAttribute('aria-valuenow',Math.ceil(percent));
    $('hold').classList.toggle('held',c.charging);
    const boss=target?.isBoss;
    practice.setAttribute('aria-pressed',String(!!target&&!boss));
    const grand=!!(boss&&target.water.mind);
    enemy.classList.toggle('boss',grand);
    enemy.hidden=!target||(grand?!target.water.mind.awake:boss&&player.lockTarget!==target&&target.hitAge>2&&!target.stun);
    if(enemy.hidden){before=target?.totalDamage??0;return;}
    const giant=grand&&target.water.giant&&(!target.water.growing||target.water.clock.time>=3.14);
    enemy.classList.toggle('fortress',!!giant);
    text($('enemyName'),giant?'Ⅱ  거다이맥스 거북왕':boss?'거북왕':'허수아비');
    if(!grand)text($('health'),target.hp+' / '+target.maxHp);
    $('hp').style.width=$('hpTrail').style.width=(100*target.hp/target.maxHp)+'%';
    $('shock').style.width=(target.stun?target.stun*20:target.shock)+'%';
    text($('condition'),target.stun?'마비 '+(Math.ceil(target.stun*10)/10).toFixed(1)+'초':'전기 '+target.shock+' / 100');
    text($('damage'),!target.hp?'N으로 재소환':target.hits?target.hits+'회  −'+target.lastDamage:boss?'':'명중 대기');
    if(grand){
      // One running total per exchange.
      if(target.hitAge>2.2)before=target.totalDamage;
      shown=Math.round(target.totalDamage-before);
      text($('health'),shown>0?shown:'');
      $('lockKey').hidden=player.lockTarget===target||!target.hp;
      enemy.classList.toggle('raging',target.water.mind.enraged);
    }else $('lockKey').hidden=true;
    enemy.classList.toggle('stun',target.stun>0);
    enemy.classList.toggle('struck',target.hitAge<.15);
  };
}
