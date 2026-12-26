import {gold,fever,star,streak,tau,clamp} from './pixel-stage.js';

// Local origins move with the rig. The fever discharge stays at the point
// where it started. No silhouette readback or facing-index offsets here.
export function worldAura(stage){
  let oldCombat,release;
  const {sin,cos}=Math;
  function glint(at,r,c){
    if(at.depth>.35)star(stage.over(at.depth),at.x,at.y,Math.max(1,r*at.scale),c);
  }
  function line(a,b,r,c){
    if(a.depth>.35&&b.depth>.35)streak(stage.over(a.depth),a,b,r*(a.scale+b.scale)*.5,c);
  }
  function rays(at,u,size,c){
    if(u<0||u>=1)return;
    const origin=stage.project(at);
    if(u<.44)glint(origin,(.44-u)*size,c[7]);
    for(let i=0;i<13;i++){
      const a=i*2.4,r=(.55+.42*sin(31*i)**2)*size;
      const point=k=>stage.project({x:at.x+cos(a)*k*r,z:at.z+sin(a)*k*r},
        Math.max(.04,at.y+k*r*sin(9*i+.32)));
      line(point(u),point(.44+.56*u),.067*(1-u),c);
    }
  }
  return (player,state,dt,enabled)=>{
    const c=player.combat,t=c.time,h=player.height;
    if(c!==oldCombat||!enabled){oldCombat=c;release=null;}
    if(!enabled)return;
    const local=(x,y,z)=>stage.local(player,x,h+y,z);
    if(c.charging){
      const core=local(0,.43,.39),k=c.energy/100;
      if(core.depth>.4){
        const p=stage.over(core.depth),r=core.scale*(.069+.072*k+.012*sin(18*t));
        p.glow(core.x,core.y,r*2.2,gold[5],.6);
        p.circle(core.x,core.y,r,gold[4]);
        p.circle(core.x,core.y,.64*r,gold[7]);
      }
      for(let i=0;i<12;i++){
        const u=(t*(1.35+k)+i*.382)%1,a=i*2.4+u+t*2;
        const point=r=>local(cos(a)*r,.43+sin(a)*r*.46,.39+r*.51*cos(a*2));
        line(point(.11+.68*u),point(.16+.76*u),.028,gold);
      }
    }
    if(!c.powered)release=null;
    else if(!release)release={at:player.position.clone().setY(h+.56),time:t};
    if(release)rays(release.at,(t-release.time)/.43,1.68,fever);
    if(player.dashSide||player.dashFwd){
      const axis={position:player.position,yaw:player.yaw+(player.dashSide?player.sideDir*Math.PI/2:0)};
      for(let i=0;i<4;i++){
        const x=.19*(i%2?1:-1),y=.15+i*.129+h;
        const point=k=>stage.local(axis,x+.04*sin(k*24+i),y+.045*sin(k*14+t*32),-k);
        for(let j=1;j<=6;j++)line(point((j-1)*.16),point(j*.16),.046-j*.004,c.powered?fever:gold);
      }
    }
    if(state.action==='cheer')for(let i=0;i<4;i++){
      const a=t*4+i*tau/4,u=(t+.31*i)%1;
      glint(local(.54*cos(a),.42+u,.54*sin(a)),.07*sin(u*Math.PI),gold[7]);
    }
    const target=c.targets[0],hit=c.strike;
    if(player.hit&&!player.mortal)rays(player.position.clone().setY(h+.52),clamp(player.hit),.87,gold);
    if(!target||player.mortal&&target.isBoss)return;
    if(hit&&!hit.point&&hit.hits.includes(target)&&t-hit.time<.24)
      rays(target.position.clone().setY(.81),(t-hit.time)/.24,1.08,hit.boost?fever:gold);
    if(target.stun)for(let i=0;i<4;i++){
      const a=t*6+i*tau/4;
      glint(stage.local(target,.4*sin(a),1.69+.08*sin(2*a),.4*cos(a)),.079,gold[6]);
    }
  };
}
