import {ice,earth,gold,star,ripple} from './pixel-stage.js';
import {boxingArt,boxingFrame,boxingSocket,jabHeight} from './boxing.js';

// A low wake follows the physical tip. The far half stays behind the
// shell, and only the short leading edge reaches the collision radius.
function lowWake(stage,w,foot,dot){
  const {start,end}=w.boxing.low,t=w.clock.time;
  if(t<start||t>end+.14)return;
  const ground=stage.ground;
  for(let j=0;j<16;j++){
    const a=t-j*.009,b=a-.009;
    if(a>end||b<start)continue;
    const angle=time=>Math.PI*(2*(time-start)/(end-start)-1);
    const point=(time,r,y)=>stage.local(w.boss,r*Math.sin(angle(time)),y,r*Math.cos(angle(time)));
    const u=1-j/16;
    const tip=point(a,2.58,.39),back=point(b,2.58,.39);
    if(tip.depth<.4||back.depth<.4)continue;
    const p=stage.over(tip.depth);
    p.beam(tip.x,tip.y,back.x,back.y,Math.max(1,dot*6*u),ice[j<4?7:5],u*.9);
    const scrape=point(a,2.83,.06),last=point(b,2.83,.06);
    ground.beam(scrape.x,scrape.y,last.x,last.y,Math.max(1,dot*3*u),earth[6],u);
    if(j%3===1)ground.circle(last.x,last.y-5*(1-u),dot*(2+u*3),earth[4],u);
  }
}

// Short, dry accents for ordinary strikes. The reflective cue only appears
// at a dangerous joint when the player can actually answer the hit.
export function boxingEffects(stage,w,foot,dot,dir,pitch,player,sockets,fist){
  const k=boxingFrame(w);
  if(k<0)return;
  const {ground}=stage,{time:t}=w.clock;
  const {at,shoulderStart,split}=boxingArt;
  const tips=i=>sockets(foot,dot,i,dir,pitch,boxingArt);
  const current=tips(k);
  if(w.boxing.low)lowWake(stage,w,foot,dot);
  const next=w.clock.move.markers[w.clock.cursor];
  if(w.incoming(player)){
    const a=fist?.event===next.event?stage.project(fist.tip):current[boxingSocket(next.event)];
    stage.stream.ring(a.x,a.y,dot*18,1.5,gold[5]);
    star(stage.stream,a.x,a.y,dot*12,gold[7]);
  }
  for(const {at:beat,event,i} of w.boxing.strikes){
    const age=t-(event==='low'?(w.lowHitAt??Infinity):beat);
    const sweep=event==='tail'||event==='hook',jab=event==='jab';
    if(age<-.16||age>.25)continue;
    const hand=boxingSocket(event);
    if(fist?.event===event){
      if(age<.055)fist.streak();
    }else if(event!=='low'&&age<=(jab?.045:.18)){
      // Join sockets through the split without sampling the other ending.
      for(let f=k;f>0&&at[f]>=1000*(beat-.15);){
        const u=(t-at[f]/1000)/(sweep?.17:.105);
        if(u>=1)break;
        const prev=f===shoulderStart?split-1:f-1;
        const a=tips(prev)[hand],b=tips(f)[hand],p=stage.skin(b);
        for(let j=-1;j<=1;j++){
          const y=j*dot*(sweep?8:5);
          p.beam(a.x,a.y+y,b.x,b.y+y,Math.max(1,dot*(j?2:5)*(1-u)),ice[j?5:7],(1-u)*.86);
        }
        f=prev;
      }
    }
    const result=w.contacts[i];
    if(age<0||!result||result==='miss'||result==='evade')continue;
    const u=age/(jab?.13:.2);
    if(u>=1)continue;
    const q=stage.project(w.aim,result==='block'?.64:jab?fist?.tip.y??jabHeight(beat):event==='low'?.52:.80);
    if(q.depth<.5)continue;
    const p=stage.over(q.depth),c=result==='hit'?earth:gold,r=(jab?20:51)*dot;
    for(let j=0;j<10;j++){
      const a=2.4*j,d=r*(.4+.73*u)*(.9+.25*Math.sin(j*6.99));
      const x=d*Math.cos(a),y=d*Math.sin(a);
      p.beam(q.x+x,q.y+y,q.x+x*(.24+.76*u),q.y+y*(.24+.76*u),Math.max(1,4*dot*(1-u)),c[j%4+4]);
    }
    star(p,q.x,q.y,r*(1-u)*.5,c[7]);
  }
  const rolling=w.boxing.kind==='roll';
  const age=t-(rolling?3.35:3.04);
  if(rolling&&t>2.72&&age<0){
    for(let j=0;j<12;j++){
      const u=(t*3+j/12)%1;
      const q=stage.local(w.boss,(j%2?1:-1)*(.62+.75*u),.38*u*(1-u)*4,-1.7*u);
      if(q.depth>.5)ground.circle(q.x,q.y,dot*(7-5*u),earth[3+j%3],1-u);
    }
  }
  if(age>=0&&age<.39){
    const u=age/.39;
    ripple(ground,foot.x,foot.y,dot*(47+75*u),.26,earth[5],2,t,u+1);
    for(let j=0;j<16;j++){
      const d=(.36+.78*u)*(1+Math.sin(9*j)*.25);
      const q=stage.local(w.boss,Math.sin(j*2.4)*d,.32*u*(1-u)*4,.26+Math.cos(j*2.4)*d);
      if(q.depth>.5)ground.circle(q.x,q.y,dot*(7-6*u),earth[3+j%3],1-u);
    }
  }
}
