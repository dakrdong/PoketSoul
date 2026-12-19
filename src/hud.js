import {tint} from './hero-theme.js';
export function battleHud(){
  const $=id=>document.getElementById(id);
  const level=$('power'),enemy=$('enemy'),bar=$('watts'),label=$('powerLabel');
  const phase=$('powerPhase'),amount=$('powerAmount'),practice=$('practice');
  level.setAttribute('aria-label',tint('전력','달빛'));
  return (c,target)=>{
    level.hidden=!(c.energy||c.charging);
    level.classList.toggle('boost',c.powered);
    const seconds=Math.ceil(c.remaining*10)/10;
    label.textContent=c.powered?tint('전력 해방','달빛 해방'):tint('전력','달빛');
    amount.textContent=c.powered?seconds.toFixed(1)+'초':c.energy+' / 100';
    phase.textContent=c.powered?'공격력 +30%':c.charging?'충전 중':'';
    const percent=c.powered?c.remaining*10:c.energy;
    bar.style.width=percent+'%';
    level.setAttribute('aria-valuenow',Math.ceil(percent));
    $('hold').classList.toggle('held',c.charging);
    practice.setAttribute('aria-pressed',String(!!target));
    enemy.hidden=!target;
    if(!target)return;
    $('health').textContent=target.hp+' / '+target.maxHp;
    $('hp').style.width=(100*target.hp/target.maxHp)+'%';
    $('shock').style.width=(target.stun?target.stun*20:target.shock)+'%';
    $('condition').textContent=target.stun?tint('마비 ','잠듦 ')+(Math.ceil(target.stun*10)/10).toFixed(1)+'초':tint('전기 ','달가루 ')+target.shock+' / 100';
    $('damage').textContent=!target.hp?'N으로 재소환':target.hits?target.hits+'회  −'+target.lastDamage:'명중 대기';
    enemy.classList.toggle('stun',target.stun>0);
    enemy.classList.toggle('struck',target.hitAge<.15);
  };
}
