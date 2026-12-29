// Each drop travels on its own world-space path. Keep the rim, fill and
// highlight in a single depth stroke, including on a rotated camera.
import {clamp,water,tau} from './pixel-stage.js';

const {sin,cos,max,min}=Math;
function bead(p,q,r,c){
  if(q.depth<.48||r<.55)return;
  const pen=p.at(q.depth);
  pen.circle(q.x,q.y,r+.82,c[0]);
  pen.circle(q.x,q.y,r,c[3]);
  if(r>1.2)pen.circle(q.x,q.y-r*.19,r*.74,c[4]);
  if(r>2.35)pen.circle(q.x-r*.19,q.y-r*.42,r*.28,c[7]);
  else pen.dot(q.x,q.y-.43*r,c[6]);
}

// Short tapered, round-ended streaks instead of a cone glued to the emitter.
function crest(p,samples,c){
  if(samples.length<2)return;
  const ink=p.tube();
  for(const [scale,offset,band] of [[1.06,0,0],[.94,0,2],[.76,-.09,4],[.34,-.26,6]]){
    for(let j=1;j<samples.length;j++){
      const a=samples[j-1],b=samples[j];
      if(min(a.depth,b.depth)<.49)continue;
      ink.along(a,b).beam(a.x,a.y+a.r*offset,b.x,b.y+b.r*offset,
        max(1,(a.r+b.r)*scale+(band?0:1)),c[band]);
    }
  }
}

export function waterVolley(p,point,u,tail,r,side,c=water,cue){
  if(tail>=1||u<0)return;
  const front=clamp(u);
  // Separate, faster drops follow the leading mass. None pass the contact.
  const length=min(front,.27+.09*sin(front*3.14),front-tail);
  const samples=[];
  for(let i=0;i<=11;i++){
    const v=i/11,q=point(front-length*(1-v));
    q.r=r*q.scale*(.08+.82*v**1.4+.12*sin(13*v-u*22)*v*(1-v));
    samples.push(q);
  }
  const head=samples.at(-1);
  if(u<1){
    crest(p,samples,c);
    bead(p,head,head.r*1.09,c);
    if(cue)cue(head,.75);
  }
  for(let j=0;j<7;j++){
    const f=u-(.065+j*.055)*(1+.38*u);
    if(f<=0||f<=tail||f>=1)continue;
    const q=point(f),spread=(1+j*.16)*r*q.scale;
    q.x+=spread*(j%2?1:-1)*side*.66;
    q.y+=spread*(.54*cos(3.92*j)+.68*f);
    bead(p,q,r*q.scale*(.44-.047*j)*clamp((1-f)*7),c);
  }
}

// The reflected jet bursts out along the chest. Its two lips curl back
// toward the incoming shot, then break into drops under gravity.
export function returnSpray(stage,at,angle,u){
  const p=stage.stream,dx=sin(angle),dz=cos(angle);
  const count=stage.calm?6:10;
  for(let j=0;j<count;j++){
    const side=j%2?1:-1,a=(j>>1)*.42-.54+side*.07;
    const f=clamp((u-.015*(j%3))/(.76+.2*sin(j*4)**2));
    if(f>=1)continue;
    const reach=(1.35+.61*cos(3.7*j)**2)*(stage.calm?.65:1);
    const arc=t=>{
      const r=reach*t*(1.8-.8*t),x=side*cos(a)*r,z=.055+r*(.23+.22*t);
      return stage.project({x:at.x+dz*x+dx*z,y:at.y+sin(a)*r-.97*t*t,z:at.z-dx*x+dz*z});
    };
    const tip=arc(f),k=clamp(f/.49);
    if(k<1){
      const sheet=[];
      for(let i=0;i<=5;i++){
        const b=i/5,q=arc(f*(k+b*(1-k)));
        q.r=q.scale*(.117-.08*b)*(1-k*k);
        sheet.push(q);
      }
      crest(p,sheet,water);
    }
    bead(p,tip,tip.scale*(.06+.038*sin(7*j)**2)*(1-f*f),water);
  }
}

// A low crown spreads across the floor. The sheet breaks into individual
// droplets, which decelerate at their apex and hit the floor a second time.
export function floorWash(p,at,r,u,c){
  if(u<0||u>=1)return;
  const base=at.world,reach=r/at.scale;
  const wave=reach*(.17+1.04*(1-(1-u)**2));
  const place=(a,d,h)=>p.project({x:base.x+cos(a)*d,y:base.y+h,z:base.z+sin(a)*d});
  p.emit?.({x:base.x,y:base.y+.22,z:base.z},c===water?'water':'parry',
    .64*(1-u)**3,2.25);
  let last;
  for(let j=0;j<=36;j++){
    const q=place(j*tau/36,wave,.023);
    if(j&&j%9!==2&&min(q.depth,last.depth)>.48&&u<.82){
      p.along(last,q).beam(last.x,last.y,q.x,q.y,max(1,at.scale*.075*(1-u)),c[5]);
    }
    last=q;
  }
  const k=clamp(u/.47);
  for(let j=0;j<9;j++){
    const a=j*tau/9+.2,h=reach*(.25+.42*sin(j*7)**2);
    const d=reach*(.55+.62*cos(j*11)**2);
    const v=clamp((u-.014*(j%3))/(.69+.25*sin(j*2.7)**2));
    const drop=f=>place(a,reach*.08+d*f,h*4*f*(1-f));
    if(k<1){
      const sheet=[];
      for(let i=0;i<=6;i++){
        const b=i/6,q=drop(v*(k+(1-k)*b));
        q.r=q.scale*reach*(.16-.11*b)*(1-k*k);
        sheet.push(q);
      }
      crest(p,sheet,c);
    }
    const tip=drop(v);
    bead(p,tip,tip.scale*reach*(.099+.036*cos(j*5))*(1-v**3),c);
    if(v>.34&&v<.86){
      const bead2=place(a+.13,d*(v+.24),h*2.6*(v-.3)*(.86-v));
      bead(p,bead2,.053*bead2.scale*reach,c);
    }
  }
}

// Deflect a continuous jet across the face of the wall. Fast lobes skim the
// stone, clear its edges, then curl towards the ground under gravity.
export function breakOnWall(stage,wall,point,age,power){
  const p=stage.stream,n=wall.normal,right=wall.right;
  for(let j=0;j<(stage.calm?6:12);j++){
    const side=j%2?1:-1,angle=.12+(j%6)*.245;
    const v=(age*(1.47+.28*cos(5*j))+.381966*j)%1;
    const shoot=t=>{
      const d=(.19+2.47*t)*power;
      const along=side*d*cos(angle),away=wall.side*(.08+.59*t-.93*t*t);
      return stage.project({x:point.x+along*right.x-away*n.x,
        y:max(.04,point.y+d*sin(angle)+3.21*t-4.83*t*t),
        z:point.z+along*right.z-away*n.z});
    };
    const tip=shoot(v);
    if(v<.66){
      const samples=[];
      for(let i=0;i<=5;i++){
        const f=i/5,q=shoot(v*(f+(1-f)*v));
        q.r=q.scale*power*(.22-.138*f)*(1-v/.71);
        samples.push(q);
      }
      crest(p,samples,water);
    }
    bead(p,tip,tip.scale*power*(.132-.085*v),water);
  }
}
