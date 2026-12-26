import {gold,ice,ramp,star,ripple,tau} from './pixel-stage.js';
const fire=ramp('431743 781e3e b02a39 ed4526 ff7825 ffce57 fff5ad ffffff');

export function orbEffects(stage){
  return (orbs,player,time)=>{
    const {project}=stage;
    if(orbs.burst>0){
      const at=project(orbs.flash,.5),u=1-orbs.burst/.34;
      if(at.depth>.25)ripple(stage.over(at.depth),at.x,at.y,(.18+u*.76)*at.scale,.75,gold[6],2,3*u,u);
    }
    function draw(pos,size,shot){
      const {x,y,depth,scale,world}=project(pos,.79);
      stage.emit?.(world,shot?.returning?'guard':'lightning',.68*size/.15,2.0);
      if(depth<.45)return;
      const r=Math.max(2,size*scale*1.3),p=stage.over(depth);
      const c=shot?.returning?ice:shot&&player.parryReady&&orbs.incoming(player)===shot?gold:fire;
      if(shot)for(let i=5;i>0;i--){
        const b=project(pos.clone().addScaledVector(shot.velocity,-.038*i),.79);
        if(b.depth>.35)(p.at?.(b.depth)??p).circle(b.x,b.y,r*(1-.15*i),c[6-i]);
      }
      p.glow(x,y,2*r,c[3],.62);
      p.circle(x,y,r,v=>c[v>.83?1:v>.66?3:v>.42?5:7]);
      for(let j=0;j<3;j++){
        const a=time*7+j*tau/3;
        p.arc(x,y,r*1.35,k=>1+2*k,a,a+1.42,c[5]);
      }
      star(p,x-r*.35,y-r*.35,r*.38,c[7]);
    }
    if(orbs.target?.hp&&!orbs.target.stun&&orbs.next<.8)draw(orbs.target.position,.05+.14*(1-orbs.next/.8));
    for(const s of orbs.shots)draw(s.position,.14+.012*Math.sin(time*22),s);
  };
}
