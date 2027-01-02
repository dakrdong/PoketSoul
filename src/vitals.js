// Health, flasks and the fall. The simulation owns these clocks, so pausing,
// slow motion and the boss's own beat all agree with what is on screen.
export const maxHealth=100;
export const flaskCount=5,flaskHeal=48;
// Swallow late enough that a boss who reads the bottle can still punish it.
export const drinkTime=1.15,swallowAt=.58;
export const hitTime=.38,heavyHitTime=.62;
export const heavyBlow=28;

// The slice of a heavy hit during which the hero cannot be struck again.
export function shielded(player){
  return player.dead||player.hitForce&&player.hit>0&&player.hit<.72;
}

// Existing cels only. A light hit recoils on the backstep drawings, a heavy
// one plays the tumble backwards, and a fall ends on its low, folded cel.
const recoil=[1,2,3,3,4,5,6,7];
const tumbleBack=[24,22,20,18,17,16,15,14,13,11,10,9,8,7,6,5,4,3,2,1];
const down=[24,22,20,18,16,14,12,10,9,8,7,7,7,7,7,6,5,4,2,1];
const collapse=[24,22,20,18,16,14,12,10,9,8,7,7,6,7];
const pick=(cels,u)=>cels[Math.max(0,Math.min(cels.length-1,Math.floor(u*cels.length)))];
export function vitalMotion(player){
  if(player.dead)return {clip:'roll',index:pick(collapse,player.dead/.72)};
  if(player.knockdown)return {clip:'roll',index:pick(down,player.knockdown)};
  if(player.hit)return player.hitForce
    ?{clip:'roll',index:pick(tumbleBack,player.hit)}
    :{clip:'backstep',index:pick(recoil,player.hit)};
  if(player.drink){
    const u=player.drink;
    return {clip:'charge',index:u<.16?Math.floor(u/.04):u>.88?14+Math.min(3,Math.floor((u-.88)/.03)):4+Math.floor(u*22)%10};
  }
  return null;
}
