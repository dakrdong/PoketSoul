// Presentation only. Snapshot on the simulation step which resolved contact,
// before knockback or another target sample can move the impact on screen.
export function markStrike(w,player,result,y=.61,source=w.boss.position){
  if(result!=='hit'&&result!=='block'&&result!=='parry')return;
  const p=player.position,dx=source.x-p.x,dz=source.z-p.z;
  const f=.23/Math.max(.23,Math.hypot(dx,dz));
  w.strike={at:w.clock.time,result,x:p.x+f*dx,y:y+(player.height||0),z:p.z+f*dz};
  if(result==='parry'&&w.answer)w.strike.answer=w.answer;
}
