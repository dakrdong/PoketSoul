import {arenaRadius} from './giant-arena.js';
import {earth,clamp} from './pixel-stage.js';

// Only the rim nearest the player rises into view. Fixed world spacing keeps
// the brass posts planted when the camera rotates or the player slides.
export function rimWarning(stage,player,t,calm){
  const d=player.position.length(),maxRadius=arenaRadius(player.water);
  if(d<maxRadius-1.55)return;
  const k=clamp((d-maxRadius+1.55)/1.55),pressure=clamp(player.wallContact*6);
  const step=Math.PI/112,center=Math.atan2(player.position.x,player.position.z);
  const index=Math.round(center/step);
  const at=(a,y)=>stage.project({x:maxRadius*Math.sin(a),z:maxRadius*Math.cos(a)},y);
  let prev;
  for(let j=-12;j<=12;j++){
    const a=(index+j)*step;
    const weight=k*k*clamp(1-Math.abs(center-a)*3.2);
    const high=(.34+.65*pressure)*weight;
    const foot=at(a,.05),top=at(a,.05+high);
    if(foot.depth>.4&&prev?.depth>.4){
      const p=stage.world?stage.stream.along(prev,foot):stage.ground;
      p.beam(prev.x,prev.y,foot.x,foot.y,2*stage.unit,earth[pressure?6:4],weight);
    }
    prev=foot;
    if(top.depth<.4||foot.depth<.4||high<.02)continue;
    const p=stage.world?stage.stream.along(foot,top):stage.stream;
    p.line(foot.x,foot.y,top.x,top.y,earth[pressure?5:4],.74*weight);
    const u=calm?1:(t*1.45+j*.39+12)%1,q=at(a,.05+u*high);
    if(q.depth>.4)(stage.world?stage.over(q.depth):p).circle(q.x,q.y,stage.unit,earth[6],weight);
  }
}
