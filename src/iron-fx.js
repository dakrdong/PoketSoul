import {clamp,earth,gold,ice,star,ripple,streak} from './pixel-stage.js';
import {guardBreak,danger,brokenRim} from './guard-break.js';
import {ironArt,ironFrame,bellyYaw} from './iron.js';

function shards(p,at,r,u,c){
  if(u<0||u>=1)return;
  for(let i=0;i<15;i++){
    const a=i*2.4,d=r*(.26+.74*u)*(1+.29*Math.sin(i*9));
    const dx=d*Math.cos(a),dy=d*Math.sin(a)*.76;
    p.beam(at.x+dx,at.y+dy,at.x+dx*(.56+.44*u),at.y+dy*(.56+.44*u),
      Math.max(1,(1-u)*r*.086),c[4+i%4]);
  }
  if(u<.4)star(p,at.x,at.y,r*.44*(1-u*2.5),c[7]);
}

export function ironEffects(stage,w,foot,dot,dir,pitch,player,sockets,fist){
  const k=ironFrame(w);
  if(k<0)return;
  const {time:t,move:m}=w.clock;
  const tip=i=>sockets(foot,dot,i,dir,pitch,ironArt);
  const ports=tip(k),back=ports[5],hand=fist?stage.project(fist.palm):ports[4],shell=stage.skin(back);
  if(m.counter){
    if(w.clock.phase==='brace'&&Math.cos(bellyYaw(w)-w.boss.yaw+dir*Math.PI/4)<.2){
      const age=t-m.iron.open;
      shards(shell,back,55*dot,age/.26,ice);
      for(const s of [-1,1]){
        const u=(age*1.45+(s+1)*.25)%1;
        const dx=s*(37+6*Math.sin(6*u))*dot;
        star(shell,back.x+dx,back.y+(23-50*u)*dot,Math.sin(Math.PI*u)*dot*6,ice[7]);
      }
    }
    return;
  }
  const first=t-m.impact,second=t-m.iron.slap,ground=stage.ground;
  if(first<0){
    shards(shell,back,65*dot,(t-m.signal)/.25,ice);
    guardBreak(stage,foot,dot,back,-first,w.incoming(player));
    const axis={position:w.end,yaw:w.boss.yaw};
    for(const side of [-1,1]){
      const a=stage.local(axis,side*1.02,.04,0),b=stage.local(axis,side*1.02,.04,2.35);
      if(a.depth>0&&b.depth>0)streak(ground,a,b,2.6,danger);
    }
  }
  if(t>=m.release&&first<.35){
    const u=clamp((t-m.release)/.6);
    for(let i=0;i<22;i++){
      const f=(i*.38+u)%1;
      const q=stage.local(w.boss,(i%2?1:-1)*(.81+f*.71),.05+.88*f*(1-f),-.2-1.7*f);
      if(q.depth>.5)ground.circle(q.x,q.y,dot*(6-4*f),earth[i%3+2],1-u*.85);
    }
  }
  if(first>=0&&first<.32){
    const u=first/.32;
    brokenRim(stage,w.ironShield,first);
    const a=stage.project(w.aim,.56);
    ripple(ground,foot.x,foot.y,dot*(44+95*u),.24,ice[5],2,t*9,u+.4);
    if(w.contacts[0]!=='miss'&&w.contacts[0]!=='evade'&&a.depth>0)
      shards(stage.over(a.depth),a,71*dot,u,w.contacts[0]==='parry'?gold:ice);
  }
  if(first>=0&&second<0&&w.incoming(player)){
    stage.stream.ring(hand.x,hand.y,dot*23,2,gold[5]);
    star(stage.stream,hand.x,hand.y,dot*15,gold[7]);
  }
  // Join consecutive palm sockets, so the slash follows the original hand
  // in all eight views and never runs ahead of its contact pose.
  if(fist&&second>=-.17&&second<.08)fist.streak();
  else if(!fist&&second>=-.17&&second<.23){
    for(let i=k;i>0&&ironArt.at[i]>=3650;i--){
      const age=(t-ironArt.at[i]/1000)/.16;
      if(age>=1)break;
      const a=tip(i-1)[4],b=tip(i)[4],p=stage.skin(b);
      for(let n=-1;n<=1;n++){
        const y=n*8*dot;
        p.beam(a.x,a.y+y,b.x,b.y+y,Math.max(1,(n?2:5)*dot*(1-age)),ice[n?5:7],1-age);
      }
    }
  }
  if(second>=0&&['block','parry','hit'].includes(w.contacts[1]))
    shards(stage.skin(hand),hand,54*dot,second/.2,w.contacts[1]==='hit'?ice:gold);
}
