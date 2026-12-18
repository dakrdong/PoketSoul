// Original straw target. Draw at native resolution, pivot at the stake in the soil.
import {writeFileSync} from 'node:fs';
import {createFrame,painterFor,hex} from '../vendor/pixelfx/src/core/index.js';
import {encodePNG} from '../vendor/pixelfx/tools/lib/png.mjs';
const W=144,H=104,N=24;
const [ink,wood,bark,straw,hay,sun,linen,cream,red,scarlet,coral,navy,sea,mint,leaf,green,white]=
  '321e28 693733 9d5734 c38039 e6a747 ffd465 e9bb7b ffe1a4 902d32 cc4234 ff7852 20333c 26716a 54b092 668235 abc44a fff5cb'.split(' ').map(hex);
const recoil=[.06,.42,.8,1,.91,.68,.4,.08,-.22,-.34,-.22,-.04,.09,.12,.06,0];
function draw(p,d,tier,f){
  const yaw=d*Math.PI/4,S=Math.sin(yaw),C=Math.cos(yaw);
  const pitch=[-.39,0,.45,.86][tier],scale=[.98,1,.94,.78][tier];
  const phase=f*Math.PI/4,hit=f>=8,k=hit?recoil[f-8]:0;
  const lag=hit?(recoil[f-10]||0):0,wind=hit?0:Math.sin(phase);
  function pos(x,h,z=0,delay=0){
    const bend=(h/64)**1.65*(20*(k*(1-delay)+lag*delay));
    const depth=(z-bend)*C-x*S;
    return [Math.round(x*C+(z-bend)*S+wind*h*.019),
      Math.round(-h*scale+depth*pitch*.69+Math.abs(bend)*.18)];
  }
  const beam=(a,b,w,c)=>p.beam(...a,...b,w,c);
  const line=(a,b,c)=>p.line(...a,...b,c);
  function oval([x,y],rx,ry,base,shade,shine){
    p.ellipse(x,y,rx+1,ry+1,ink);
    p.ellipse(x,y,rx,ry,(r,a)=>{
      const v=r*(Math.cos(a)*.6+Math.sin(a));
      return v>.42?shade:v<-.79?shine:base;
    });
  }
  const post=pos(0,43);
  beam([0,-3],post,8,ink);beam([0,-3],post,6,wood);
  beam([-1,-3],[post[0]-1,post[1]],3,bark);
  for(let i=0;i<3;i++)beam(pos(-3,10+i*2),pos(3,10+i*2),1.5,i===1?hay:straw);
  for(const s of [-1,1]){
    line([0,-1],[s*8,-6],leaf);line([s*2,-1],[s*6,-8],green);
  }
  function arm(s){
    const lift=(hit?8*(k-lag):wind*1.6)*s-Math.abs(S)**8*4;
    const a=pos(s*7,39),b=pos(s*22,38+lift,0,.32),tip=pos(s*27,38+lift,0,.6);
    beam(a,tip,6,ink);beam(a,tip,4,bark);
    for(let i=-3;i<=3;i++){
      const end=pos(s*(30+(i*i+3)%5),38+i*1.5+lift+wind,0,.7);
      beam(b,end,2.6,wood);line(b,end,i%2?sun:hay);
    }
    beam(a,b,11,ink);beam(a,b,9,sea);beam([a[0],a[1]-2],[b[0],b[1]-2],3,mint);
    p.circle(...b,4.7,red);p.circle(...b,3.2,scarlet);line([b[0]-1,b[1]-3],[b[0]-1,b[1]+2],sun);
    if(Math.abs(S)>.95 && s===near){
      oval(b,4,4,hay,straw,sun);
      for(const [x,y] of [[2,1],[-1,2],[0,-2],[-3,-1]])p.px(b[0]+x,b[1]+y,wood);
    }
  }
  const near=S>0?-1:1;
  arm(-near);
  if(Math.abs(S)<.45)arm(near);
  for(let i=-4;i<=4;i++){
    const a=pos(i*2,25),b=pos(i*3,14+i*i%5+wind*i*.4,0,.5);
    beam(a,b,4,wood);beam(a,b,2,i%2?hay:sun);
  }
  const body=pos(0,32);
  oval(body,12,14*scale,sea,navy,mint);
  if(C>.25){
    const center=pos(0,31,9),rx=8*Math.abs(C);
    oval(center,rx,8,cream,linen,white);
    p.ellipse(...center,rx*.8,6.5,scarlet);p.ellipse(...center,rx*.51,4,cream);
    p.ellipse(...center,rx*.27,2.3,red);
  }else if(C<-.25){
    for(const s of [-1,1]){
      beam(pos(8*s,40,-8),pos(-8*s,24,-8),3,wood);
      line(pos(8*s,40,-8),pos(-8*s,24,-8),hay);
    }
  }
  if(Math.abs(S)>=.45)arm(near);
  const knot=pos(-7,43,3);
  for(let i=0;i<2;i++){
    const end=pos(-13-i*4,35+wind*3+i*6,-6-lag*14,.7);
    beam(knot,end,5,red);beam(knot,end,3,i?scarlet:coral);
  }
  oval(pos(0,43,0),11,4,scarlet,red,coral);
  const head=pos(0,52,0,.14);
  oval(head,11,10,linen,straw,cream);
  for(let i=-1;i<=1;i+=2){
    if(C*.9-S*i*.5<.03)continue;
    const [x,y]=pos(4*i,52,9,.14);
    if(k>.48){
      line([x-2,y-1],[x+1,y+1],ink);line([x-2,y+1],[x+1,y-1],ink);
    }else{
      p.circle(x,y,2.15,ink);p.px(x-1,y-1,white);
    }
    p.line(x-2,y+3,x+1,y+3,coral);
  }
  if(C>0.2){
    const [x,y]=pos(0,48,9,.14);
    p.line(x-3,y,x+3,y,wood);
    for(let i=-2;i<=2;i+=2)p.line(x+i,y-1,x+i,y+1,wood);
  }else if(C<-.2){
    line(pos(0,58,-10,.14),pos(0,46,-10,.14),bark);
    for(let h=48;h<58;h+=3)line(pos(-2,h,-10,.14),pos(2,h+1,-10,.14),wood);
  }
  const brim=pos(0,59+lag*5,0,.52),tilt=(lag-k)*.57+(wind*.06-.065)*C;
  p.place(72+brim[0],81+brim[1],false,tilt);
  const ry=3+Math.abs(pitch)*6;
  oval([0,0],18,ry,pitch<0?straw:hay,bark,sun);
  for(let i=-15;i<17;i+=4)p.line(i,1,i+1,ry*Math.sqrt(1-(i/18)**2)-1,straw);
  oval([0,-4],11,7,hay,straw,sun);
  p.ellipse(0,-5,9,4,sun);
  p.beam(-9,-3,9,-3,3.8,red);p.line(-9,-4,8,-4,coral);
  p.line(-12,-1,12,-1,straw);
  const x=-7*C+6*S;
  if(C+S*.65>-.15){
    p.line(x,-3,x+5,-13,wood);p.ellipse(x+3,-9,2.5,3.5,leaf);
    p.line(x,-5,x+4,-12,green);p.circle(x,-4,2,white);
  }
}
for(const [pitch,name] of ['m30','00','p30','p60'].entries()){
  const grid=new Uint32Array(W*N*H*8);
  for(let d=0;d<8;d++)for(let f=0;f<N;f++){
    const frame=createFrame(W,H),p=painterFor(frame);
    p.place(72,81);
    draw(p,d,pitch,f);
    for(let y=0;y<H;y++){
      const row=frame.color.subarray(y*W,(y+1)*W);
      if(row[0]||row[W-1]||((y===0||y===H-1)&&row.some(Boolean)))throw Error([pitch,d,f,y]);
      grid.set(row,(d*H+y)*N*W+f*W);
    }
  }
  writeFileSync('sprites/scarecrow_'+name+'.png',encodePNG(W*N,8*H,grid));
}
console.log('Scarecrow: 4 elevations x 8 directions x (8 idle + 16 hit)');
