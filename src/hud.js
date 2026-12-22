export function battleHud(){
  const $=id=>document.getElementById(id);
  const level=$('power'),enemy=$('enemy'),bar=$('watts'),label=$('powerLabel');
  const phase=$('powerPhase'),amount=$('powerAmount'),practice=$('practice');
  level.setAttribute('aria-label','전력');
  const electric=$('electricTrack'),stamina=$('stamina');
  function fill(track,value){
    track.firstElementChild.style.transform='scaleX('+value/100+')';
    track.setAttribute('aria-valuenow',Math.ceil(value));
  }
  return (c,target,player)=>{
    if(player?.strafe){
      fill(electric,c.energy);
      fill(stamina,player.stamina);
      $('resources').classList.toggle('tired',!!player.exhausted);
      $('fatigue').textContent=player.exhausted?'지침 '+Math.ceil(player.exhausted):'';
    }
    level.hidden=!(c.energy||c.charging);
    level.classList.toggle('boost',c.powered);
    const seconds=Math.ceil(c.remaining*10)/10;
    label.textContent=c.powered?'전력 해방':'전력';
    amount.textContent=c.powered?seconds.toFixed(1)+'초':Math.ceil(c.energy)+' / 100';
    phase.textContent=c.powered?(player?.atk?.startsWith('power')?'공격력 +50%':'공격력 +30%'):c.charging?'충전 중':'';
    const percent=c.powered?Math.min(100,c.remaining*10):c.energy;
    bar.style.width=percent+'%';
    level.setAttribute('aria-valuenow',Math.ceil(percent));
    $('hold').classList.toggle('held',c.charging);
    const boss=target?.isBoss;
    practice.setAttribute('aria-pressed',String(!!target&&!boss));
    enemy.hidden=!target||(boss&&player.lockTarget!==target&&target.hitAge>2&&!target.stun);
    if(enemy.hidden)return;
    $('enemyName').textContent=boss?'거북왕':'허수아비';
    $('health').textContent=target.hp+' / '+target.maxHp;
    $('hp').style.width=(100*target.hp/target.maxHp)+'%';
    $('shock').style.width=(target.stun?target.stun*20:target.shock)+'%';
    $('condition').textContent=target.stun?'마비 '+(Math.ceil(target.stun*10)/10).toFixed(1)+'초':'전기 '+target.shock+' / 100';
    $('damage').textContent=!target.hp?'N으로 재소환':target.hits?target.hits+'회  −'+target.lastDamage:boss?'':'명중 대기';
    enemy.classList.toggle('stun',target.stun>0);
    enemy.classList.toggle('struck',target.hitAge<.15);
  };
}
