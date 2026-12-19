// Which hero is on the field, and the words and effect colours that belong to it.
const query=new URLSearchParams(globalThis.location?.search||'');
export const dalsom=query.get('hero')==='dalsom';
// The original value for the electric heroes, the moon-dust one for 달솜.
export const tint=(base,moon)=>dalsom?moon:base;

// Moon dust: warm white core, lilac body, violet edge.
export const moon={core:'vec3(1.,.97,.92)',body:'vec3(.78,.66,1.)',edge:'vec3(.5,.36,.93)'};
export const moonRamp=['#1f1538','#432b84','#6645bd','#8f6de8','#b99dff','#d9c8ff','#f4ecff','#ffffff'];

const lights=['','1타 · 왼 날개 베기','2타 · 오른 날개 내려치기','3타 · 날개 회오리','4타 · 뒤공중 올려치기','5타 · 급강하 착지'];
const finishers=['','달가루 찌르기','달가루 부채','달가루 회오리','달빛 강하','달무리 파동'];
// The toast for the attack that just started.
export function strikeLabel(player){
  if(player.atk==='atk_heavy'){
    const from=player._atkChainFrom||1;
    return from+'타 → '+finishers[from];
  }
  return lights[Number(player.atk?.at(-1))]||'';
}
