import {calling,canChannel,circleRadius,insideCircle,liveSeal,sealCost} from './beam-clash.js';
import {chargeSeconds} from './deluge.js';
import {groundArc,gold,tau} from './pixel-stage.js';

const mid={x:0,y:0,z:0};
const {sin,cos,round,max,min}=Math;

// Short bars sit at the near edge of the plates. The E key carries the
// same graduation over the player when the character covers a plate.
export function plateMeter(stage,w,s,near){
  if(s.wall||near)return;
  const {width,height,unit:k}=stage;
  const q=stage.project(s.position,.09);
  if(q.depth<.5||q.x<0||q.x>width||q.y<0||q.y>height)return;
  const g=stage.stream.at?.(q.depth-.75)??stage.stream,r=round(min(15*k,max(9*k,q.scale*.65)));
  const x=round(q.x)-r,y=round(q.y+min(q.scale*.41,11*k));
  const cut=round(2*r*sealCost(w.giant)/chargeSeconds);
  const live=liveSeal(s,w.giant),len=round(2*r*s.charge/chargeSeconds);
  const h=max(2,round(2*k));
  g.rect(x-1,y-1,2*r+2,h+2,gold[0]);
  g.rect(x,y,r*2,h,gold[1]);
  if(len)g.rect(x,y,len,h,gold[live?5:3]);
  g.rect(x+cut-1,y-2,3,h+4,gold[0]);
  g.rect(x+cut,y-2,1,h+4,gold[live?7:5]);
  if(live){
    const a=round(w.field.time*33*k)%len;
    for(let j=-7;j<=1;j++){
      const at=(a+j+len)%len;
      g.rect(x+at,y+round(h*.5+sin(j*1.8)*k),1,1,gold[7]);
    }
    g.rect(x+a,y-1,1,h+2,gold[7]);
    groundArc(stage,s.position,1.37,gold[5],1.5,w.field.time*3,1.08);
  }
}
export function guideLink(stage,w,player,key){
  const on=calling(w)&&!player.dead;
  key.hidden=!on||!canChannel(w,player);
  if(!on)return;
  const {width,height,unit:k}=stage,t=w.field.time;
  const r=circleRadius;
  groundArc(stage,mid,r,gold[1],5*k);
  groundArc(stage,mid,r,gold[6],2*k);
  groundArc(stage,mid,r*.77,gold[4],1.5*k);
  for(let i=0;i<3;i++){
    groundArc(stage,mid,r+.23,gold[7],2*k,t*2+i*tau/3,.51);
    const {x,z}=w.field.seals[i].position;
    for(let j=0;j<2;j++){
      const u=(t*1.32+j*.5)%1;
      let a;
      for(let b=0;b<=9;b++){
        const v=1-u*.86+.042*(9-b);
        if(v>1)continue;
        const wiggle=sin(b*11+i+Math.floor(t*18)*37)*.037;
        const p=stage.project({x:x*v+z*wiggle,z:z*v-x*wiggle},.17+.15*sin(u*3.14));
        if(a&&min(a.depth,p.depth)>.45){
          const brush=stage.stream.along?.(a,p)??stage.stream;
          brush.beam(a.x,a.y,p.x,p.y,2*k,gold[4]);
          brush.line(a.x,a.y,p.x,p.y,gold[b>5?7:6]);
        }
        a=p;
      }
    }
  }
  stage.emit?.(mid,'lightning',.84,3);
  if(insideCircle(player))return;
  const d=stage.project(mid,.12),p=stage.project(player.position,.22);
  // Point into the ring from the far side of the player. When the ring
  // leaves the frame, use the bearing rather than the reflected projection.
  const visible=d.depth>.4&&d.x>0&&d.x<width&&d.y>0&&d.y<height;
  const toward=visible?(p.y<d.y-7*k?-Math.PI/2:Math.PI/2)
    :d.depth>.4?Math.atan2(d.y-p.y,d.x-p.x):Math.atan2(height*.5,width*.5-d.x);
  const x=max(width*.1,min(width*.9,d.x));
  const y=max(height*.23,min(height*.77,d.y-6*k*sin(toward)));
  const g=stage.hud??stage.stream;
  for(let j=0;j<2;j++){
    const gap=(j*8+sin(t*9)*2)*k;
    const ax=d.depth>.4?x-gap*cos(toward):width*.5+(35*k-gap)*cos(toward);
    const ay=d.depth>.4?y-gap*sin(toward):height*.58+(35*k-gap)*sin(toward);
    for(const size of [5,2.5])for(const s of [-.76,.76])
      g.beam(ax,ay,ax-9*k*cos(toward+s),ay-9*k*sin(toward+s),size*k,gold[size===5?0:j?5:7]);
  }
}
