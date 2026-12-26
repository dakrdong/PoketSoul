// Anchored at the original contact, not the player if the combo moves on.
// All projected segments use their own depth at both ends.
import {streak,clamp,tau} from './pixel-stage.js';

const {sin,cos,PI}=Math;

export function spatialImpact(stage,e,u){
  const {c,at,yaw,size,angle}=e;
  const sa=sin(yaw),ca=cos(yaw);
  const point=(x,y,z)=>stage.project({x:at.x+ca*x+sa*z,y:at.y+y,z:at.z+ca*z-sa*x});
  const line=(a,b,w)=>streak(stage.over(a.depth),a,b,(a.scale+b.scale)*.5*w,c);
  if(e.type==='slash'){
    // Cut through a shallow curved surface, narrow at entry and exit.
    const head=clamp(u/.22),tail=clamp((u-.18)/.82)**1.45;
    for(let j=0;j<2;j++){
      let prev;
      for(let i=0;i<=22;i++){
        const f=tail+(head-tail)*i/22;
        const x=(f*2-1)*size,y=(.21*sin(f*PI)*e.bend-j*.085)*size;
        const q=point(x*cos(angle)-y*sin(angle),-x*sin(angle)-y*cos(angle),-.14-.18*sin(f*PI));
        if(prev)line(prev,q,(j?.026:.116)*size*(1-u)*Math.sqrt(sin(f*PI)));
        prev=q;
      }
    }
  }else if(e.type==='flare'){
    // Sharp contact splinters fan back toward the attacker with a short
    // white core. Longer shards fall under gravity after the flash ends.
    const reach=size*(.18+1.14*(1-(1-u)**3));
    for(let i=0;i<e.rays;i++){
      const a=angle+tau*i/e.rays+.22*sin(e.seed*3+i*5);
      const len=reach*(.77+.22*cos(i*37));
      const q=f=>point(cos(a)*len*f,sin(a)*len*f-.14*u*u,-len*f*(.28+.4*sin(i*4)**2)-.045);
      line(q(u**.75),q(1),(.045+.05*(i%2))*size*(1-u));
    }
    if(u<.26){
      const a=point(0,0,-.11);
      if(a.depth>.4)stage.over(a.depth).circle(a.x,a.y,Math.max(1,a.scale*size*.17*(1-u/.26)),c[7]);
    }
  }else if(e.type==='ring'){
    const r=size*(.19+.95*(1-(1-u)**3));
    let prev;
    for(let i=0;i<=64;i++){
      const a=tau*i/64,x=cos(a)*r,y=sin(a)*r;
      const q=point(x,y*.88,-.12+y*.46);
      if(prev&&sin(a*5+e.seed)>.98*u-1)line(prev,q,.046*(1-u)*size);
      prev=q;
    }
  }else return false;
  return true;
}

// The leading edge follows strokePoint exactly. The inner sheet stretches
// back towards the wrist and tapers at both ends, including in overhead views.
export function strokeRibbon(stage,actor,tip,previous,f,fade,c){
  const span=Math.pow(Math.max(0,sin(PI*f)),.64)*(1-fade);
  const point=k=>stage.local(actor,tip.x*(1-k),actor.height+tip.y*(1-k)+.49*k,tip.z*(1-k));
  const edge=point(0),mid=point(.14*span),root=point(.36*span);
  if(previous&&Math.min(previous.root.depth,previous.edge.depth,root.depth,edge.depth)>.45){
    const p=stage.over(edge.depth);
    p.panel(previous.mid,mid,root,previous.root,c[3],span*.51);
    p.panel(previous.edge,edge,mid,previous.mid,c[5],.94*span);
    streak(p,previous.edge,edge,(.016+.049*span)*edge.scale*(1-fade),c);
    if(f>.25&&f<.85)p.along(previous.root,root).line(previous.root.x,previous.root.y,root.x,root.y,c[4],span*.69);
  }
  return {edge,mid,root};
}
