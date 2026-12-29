import {meleeWake} from './strike-fx.js';
import {ice,earth,gold,star,ripple,clamp} from './pixel-stage.js';
import {boxingArt,boxingFrame,boxingSocket,jabHeight,lowAngle} from './boxing.js';
import {lowReach} from './turtle-contact.js';

function line(stage,a,b,width,color,alpha=1){
  if(a.depth<.4||b.depth<.4||alpha<=0)return;
  const p=stage.world?stage.stream.along(a,b):stage.over(a.depth);
  p.beam(a.x,a.y,b.x,b.y,Math.max(1,width),color,alpha);
}

// Two open arcs around the moving glove leave the knuckles visible.
// Build the wake in the punch plane so it foreshortens head-on.
function jabWake(stage,w,claw,age){
  const power=clamp((age+.15)/.105)*clamp(1-age/.068);
  if(!power||stage.project(claw).depth<.4)return;
  const {yaw}=w.boss,s=w.scale;
  const hub={position:claw,yaw};
  const point=(x,y,z)=>stage.local(hub,x*s,claw.y+y*s,z*s);
  const r=.29+.084*power,px=stage.project(claw).scale*s;
  for(const sign of [-1,1]){
    const edge=stage.stream.tube();
    const tip=u=>point(sign*r*Math.sin(1.24*u),sign*r*Math.cos(1.24*u),.19-.21*u*u);
    const arc=Array.from({length:11},(_,i)=>tip(i/5-1));
    // Ink the whole rim first. No later segment cap can punch a dark
    // hole through the continuous white line at this resolution.
    for(const core of [false,true]){
      for(let j=0;j<10;j++){
        const a=arc[j],b=arc[j+1],u=(j-4.5)/5;
        if(a.depth<.4||b.depth<.4)continue;
        const width=px*(core?.042:.095)*power*(1-u*u);
        if(width<.42)continue;
        edge.along(a,b).beam(a.x,a.y,b.x,b.y,Math.max(1,width),ice[core?7:3]);
      }
    }
    for(const side of [-1,1]){
      const b=point(.23*side,sign*.27,.05),a=point(.31*side,sign*.32,-power*(side===sign?1.15:.67));
      line(stage,a,b,px*.05*power,ice[4],power);
      line(stage,point(.27*side,sign*.29,-power*.46),b,px*.025,ice[7],power);
    }
  }
}

function lowPoint(stage,w,time,r,y){
  const a=lowAngle(w.boxing.low,time);
  return stage.local(w.boss,r*Math.sin(a)*w.scale,y,r*Math.cos(a)*w.scale);
}

// Only the bright spoke is live. Both the floor cut and its short fading
// wake terminate at the same reach and azimuth as the collision test.
function lowWake(stage,w){
  const {start,end}=w.boxing.low,t=w.clock.time;
  const life=stage.calm?.09:.145;
  if(t<start||t>end+life)return;
  const point=(time,r,y)=>lowPoint(stage,w,time,r,y);
  for(let j=20;j>0;j--){
    const a=Math.min(end,t-(j-1)*life/20),b=Math.max(start,t-j*life/20);
    if(a<=b)continue;
    const k=1-(j-1)/20,tip=point(a,lowReach,.39),back=point(b,lowReach,.39);
    const px=tip.scale*w.scale;
    if(stage.world){
      const inner=point(a,lowReach-.72*k*k,.29),prev=point(b,lowReach-.72*(k-.05)**2,.29);
      if(Math.min(tip.depth,back.depth,inner.depth,prev.depth)>.4)
        stage.over(tip.depth).panel(tip,back,prev,inner,ice[3],k*.77);
    }
    line(stage,tip,back,px*.115*k,ice[4],k);
    line(stage,tip,back,px*.052*k,ice[7],k);
    line(stage,point(a,2.1,.31),point(b,2.1,.31),px*.046*k,ice[5],k*k);
    const floor=point(a,lowReach-.03,.045),last=point(b,lowReach-.03,.045);
    if(Math.min(floor.depth,last.depth)>.4)
      stage.ground.beam(floor.x,floor.y,last.x,last.y,Math.max(1,px*.047*k),earth[5],k);
  }
  const front=Math.min(t,end),fade=clamp(1-(t-end)/.045);
  const outer=point(front,lowReach,.39),inner=point(front,.86,.32);
  line(stage,inner,outer,outer.scale*.16,ice[4],fade);
  line(stage,inner,outer,outer.scale*.069,ice[7],fade);
}

// A compact contact accent stays on the struck position during recoil.
// Use the visible surface of the victim, with the scene depth test intact.
function contactFlash(stage,w,jab,beat,result,age){
  const u=age/(jab?.119:.15);
  if(u>=1)return;
  const {boss,aim}=w;
  // The jab comes down the lane, the low swing across its tangent.
  const heading=jab?boss.yaw:Math.atan2(aim.x-boss.position.x,aim.z-boss.position.z)+Math.PI/2;
  const q=stage.local({position:aim,yaw:heading},0,jab?jabHeight(beat):.38,-.25);
  if(q.depth<.5)return;
  const p=stage.over(q.depth-.32),c=result==='hit'?earth:gold;
  const size=q.scale*(jab?.52:.68)*(stage.calm?.68:1),core=size*(1-u)**2;
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3+(jab?-.38:.12),r=size*(i%3?.7:1.22);
    const dx=Math.cos(a)*r,dy=Math.sin(a)*r;
    p.beam(q.x+dx*u,q.y+dy*u,q.x+dx*(.64+.45*u),q.y+dy*(.64+.45*u),
      Math.max(1,size*.105*(1-u)),c[i%2?4:6],1-u*u);
  }
  if(core>1){
    const {x,y}=q;
    for(const [r,ink] of [[core,c[2]],[core*.72,c[7]]]){
      const h=r*.23;
      p.poly([[x-r,y],[x-h,y-h],[x,y-r],[x+h,y-h],[x+r,y],[x+h,y+h],[x,y+r],[x-h,y+h]],ink);
    }
  }
}

// Short, dry accents for ordinary strikes. The reflective cue only appears
// at a dangerous joint when the player can actually answer the hit.
export function boxingEffects(stage,w,foot,dot,dir,pitch,cue,sockets,fist){
  const k=boxingFrame(w);
  if(k<0)return;
  const {ground}=stage,{time:t}=w.clock;
  const {at,shoulderStart,split}=boxingArt;
  const tips=i=>sockets(foot,dot,i,dir,pitch,boxingArt);
  const current=tips(k);
  if(w.boxing.low)lowWake(stage,w);
  const next=w.clock.move.markers[w.clock.cursor];
  if(cue){
    const socket=boxingSocket(next.event);
    const at=fist?[fist.palm,fist.claw,fist.shoulder,fist.tail,fist.back][socket-4]:null;
    cue(at?stage.project(at):current[socket],next.event==='jab'?.8:1);
  }
  for(const {at:beat,event,i} of w.boxing.strikes){
    const age=t-(event==='low'?(w.lowHitAt??Infinity):beat);
    const sweep=event==='tail'||event==='hook',jab=event==='jab';
    if(stage.world&&!jab&&event!=='low'){
      if(event==='cross'&&fist)jabWake(stage,w,fist.palm,age);
      meleeWake(stage,w,event,age);
      continue;
    }
    if(age<-.16||age>.25)continue;
    const hand=boxingSocket(event);
    if(jab&&stage.world&&fist){
      jabWake(stage,w,fist.claw,age);
    }else if(fist?.event===event){
      if(age<.055)fist.streak();
    }else if(!w.giant&&event!=='low'&&age<=(jab?.045:.18)){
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
    if(age<0||!result||result==='miss'||result==='evade'||result==='parry'&&w.strike?.answer)continue;
    if(jab||event==='low'){
      contactFlash(stage,w,jab,beat,result,age);
      continue;
    }
    const u=age/.2;
    if(u>=1)continue;
    const q=stage.project(w.aim,result==='block'?.64:.80);
    if(q.depth<.5)continue;
    const p=stage.over(q.depth),c=result==='hit'?earth:gold,r=51*dot;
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
