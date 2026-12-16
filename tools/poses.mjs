import {Cel,edge,line,umber,ochre,honey,gold,sun,light,gleam,ink,soot,pupil,white,rouge,red,pink,brown,cocoa,lip,tongue} from './draw.mjs';

// 각도 순서가 정면, 앞 대각, 측면, 뒤 대각, 등이다. 반대편은 좌우 반전한다.
function eye(c,x,y,closed,narrow=false) {
  if(closed){
    c.path(ink,x-2,y+1,x-1,y,x+1,y,x+2,y+1);
    return;
  }
  const key={a:ink,b:soot,c:pupil,w:white};
  if(narrow) c.stamp(x-2,y-3,key,'.aaa.','aawwa','aawwa','aaaaa','aaaaa','abbba','.ccc.');
  else c.stamp(x-3,y-3,key,'.aaaa.','aawwaa','aawwaa','aaaaaa','aaaaaa','abbcba','.bcca.');
}
function cheek(c,x,y,narrow=false){
  const key={a:rouge,b:red,c:pink};
  if(narrow)c.stamp(x-2,y-3,key,'.aaa.','abbbb','abcbb','abbbb','abbbb','abbbb','abbbb','.aab.');
  else c.stamp(x-4,y-3,key,'..aaaa..','.acbbba.','acbbbbbb','abbbbbbb','abbbbbbb','abbbbbba','.bbbbba.','..baaa..');
}
function mouth(c,x,y,happy,profile=false) {
  c.with(x,y,()=>{
    if(profile){
      c.path(line,0,0,1,1,3,1,4,0);
      c.path(ink,4,-4,5,-4);
    } else {
      c.path(ink,-1,-4,0,-4);
      if(happy) {
        c.shape(lip,-5,0,-3,1,0,0,3,1,5,0,3,4,1,5,-1,5,-3,4);
        c.flat(tongue,-3,3,0,2,3,3,1,4,-1,4);
      } else c.path(umber,-5,0,-4,1,-2,1,-1,0,0,0,1,1,3,1,4,0);
    }
  });
}
function ear(c,x,y,sign,tilt,far=false) {
  c.with(x,y,()=>{
    if(tilt>=5){
      const t=tilt-5;
      c.shape(far?gold:sun,0,1,3,-4,8,-7,14,-9+t,22,-9+t,20,-5+t,14,-1+t,8,1,3,2);
      c.flat(gold,2,0,14,-4+t,15,-2+t,10,0,4,1);
      c.flat(ink,14,-9+t,22,-9+t,19,-5+t,16,-3+t);
      c.path(soot,16,-8+t,20,-8+t,17,-5+t);
      c.path(light,4,-4,9,-6,13,-7+t);
      return;
    }
    const a=tilt;
    c.shape(far?gold:sun,0,0,1,-3,4,-8+a,9,-13+a,15+a,-16+a,17+a,-16+a,16+a,-11+a,13+a,-5+a,9+a,-1+a,5,2);
    c.flat(far?honey:gold,1,0,3,0,7,-1,11+a,-4+a,9+a,-2+a,5,1);
    c.path(ochre,4,2,7,1,10+a,-2+a);
    c.flat(ink,9,-13+a,15+a,-16+a,17+a,-16+a,16+a,-11+a,14+a,-7+a,12+a,-11+a);
    c.flat(soot,11,-13+a,16+a,-15+a,14+a,-10+a);
    if(!far)c.path(light,2,-3,5,-7+a,9,-11+a);
  },sign);
}
function ears(c,v,sway,run,up){
  if(v===0||v===4) {
    for(const s of [-1,1])ear(c,10*s,17,s,(run?6+Math.round(sway/3):sway)+(up&&s<0?-1:0));
  } else if(v===2){
    ear(c,7,16,-1,1+(run?4:0),true);
    ear(c,-7,17,-1,run?7+Math.round(sway/2):sway);
  } else {
    if(v===1)ear(c,10,17,1,run?6:sway+1,true);
    else ear(c,9,17,-1,run?5:sway+1,true);
    ear(c,-9,17,-1,run?7+Math.round(sway/3):sway+1);
  }
}

function head(c,v,blink,sway,run,happy) {
  ears(c,v,sway,run,happy);
  // 볼이 가장 넓고 귀 사이의 이마는 거의 수평인 윤곽.
  if(v===2) {
    c.shape(sun,-16,31,-16,26,-14,22,-10,18,-5,16,4,15,10,16,15,19,18,23,19,29,21,33,22,34,22,38,20,42,16,46,12,48,7,49,-4,49,-11,46,-14,41,-15,35);
    c.flat(gold,-15,34,-13,37,-12,41,-7,44,4,47,13,46,18,43,15,46,10,48,2,48,-7,47,-12,44,-14,40);
    c.flat(honey,4,47,12,47,17,44,14,47,9,48);
    c.flat(sun,-12,18,-7,16,-4,17,-9,21);
    c.path(light,3,16,8,17,13,20,16,24);
    cheek(c,7,38);
    eye(c,13,31,blink,true);
    mouth(c,16,38,happy,true);
    return;
  }
  const side=v===1||v===3;
  c.shape(sun,-17,28,-16,23,-14,20,-10,17,-6,15,5,15,10,16,14,19,16,23,17,28,18,33,19,36,19,40,17,44,13,47,8,49,-8,49,-13,47,-17,44,-19,40,-19,36,-18,32);
  c.flat(gold,-18,37,-16,41,-12,44,-6,46,6,46,12,44,17,41,18,38,18,40,16,44,12,46,7,48,-7,48,-13,46,-17,43,-18,40);
  c.flat(sun,-14,22,-11,17,-9,17,-7,20);
  if(!side||v===1)c.flat(sun,9,19,11,17,14,18,15,21,13,24);
  c.flat(gleam,-11,22,-9,20,-6,19,-3,20,-6,22,-8,23);
  c.path(light,-13,24,-12,23);
  c.path(light,-4,16,5,16);
  if(v===0) {
    for(const s of [-1,1]){
      cheek(c,15*s,38);
      eye(c,s*9+(s===1?1:0),31,blink);
    }
    mouth(c,0,38,happy);
  } else if(v===1) {
    cheek(c,-7,38);
    cheek(c,17,38,true);
    eye(c,-1,31,blink);eye(c,14,31,blink,true);
    mouth(c,7,38,happy);
  } else if(v===3){
    c.flat(red,17,35,18,36,18,40,17,41,16,39,16,36);
  }
}
function tail(c,x,y,sign,wave=0) {
  c.with(x,y,()=>{
    const d=wave;
    c.shape(sun,0,0,-6,-3,-5,-8,-11,-11,-7,-19,-22,-25,-20+d,-40-d,3,-23,-4,-13,1,-9,-1,-4,3,-3);
    c.flat(gold,-20,-26,-8,-22,-4,-26,2,-23,-5,-13,0,-9,-3,-7,-10,-11,-6,-19);
    c.flat(honey,-6,-19,-5,-21,1,-23,-5,-13,-9,-11);
    c.path(gleam,-21,-27,-19+d,-38-d,0,-24);
    c.path(light,-18+d,-36-d,-5,-27);
    c.flat(cocoa,-5,-8,-4,-6,-2,-8,-2,-4,2,-3,0,-1,-5,-3);
    c.path(line,0,0,-6,-3,-5,-8);
  },sign);
}
function foot(c,x,y,sign=1,far=false) {
  c.with(x,y,()=>{
    c.shape(far?honey:gold,-6,-1,-3,-3,0,-4,4,-3,6,-1,5,1,1,1,-4,0);
    c.flat(far?gold:sun,-4,-1,0,-3,4,-2,5,0,1,0);
    c.point(2,0,ochre);c.point(4,-1,ochre);
  },sign);
}
function arm(c,x,y,sign,side=false) {
  c.with(x,y,()=>{
    if(side){
      c.flat(sun,-1,-2,3,-1,6,2,11,13,10,15,7,16,1,12,-2,7);
      c.path(ochre,-2,6,-1,10,4,15,7,16,10,15,11,13,9,7,6,2);
      c.path(line,1,13,5,16,8,16,10,14);
      c.path(gold,-1,7,0,10,4,14,8,15);
      c.path(gleam,5,3,8,9,9,13);
    }else{
      c.flat(sun,1,-1,5,-3,8,3,8,9,5,13,1,16,-2,15,-4,13,-2,5);
      c.path(honey,8,7,6,11,1,16,-2,15);
      c.path(ochre,-1,1,-3,7,-4,13,-1,16,1,16,6,11,8,7);
      c.path(line,-3,14,-1,16,1,16,5,12);
      c.path(gleam,0,3,-2,10);
    }
  },sign);
}
function body(c,v,happy){
  const front=v===0,back=v===4,side=v===2;
  if(side||v===1||v===3)foot(c,side?14:10,82,1,true);
  if(!side){
    foot(c,-13,86,-1);foot(c,13,86,1);
    c.shape(sun,-14,42,-17,50,-18,60,-20,69,-20,75,-18,79,-14,82,-9,83,-5,81,5,81,9,83,14,82,18,79,20,75,20,69,18,60,17,52,14,43,0,41);
    c.flat(gold,-19,72,-16,75,-13,76,-6,75,0,76,7,75,12,76,17,74,19,71,19,75,17,78,13,81,9,82,4,80,-4,80,-9,82,-14,81,-18,78);
    c.path(honey,-15,80,-10,81,-4,79,5,79,11,81,15,80);
  } else {
    foot(c,-1,86);
    c.shape(sun,-10,40,-14,47,-16,54,-18,62,-19,69,-18,74,-15,79,-11,82,-6,84,4,83,11,80,15,76,17,71,17,63,14,54,13,46,8,43);
    c.flat(gold,-17,60,-15,66,-12,72,-8,75,-2,77,6,76,13,73,16,70,14,75,10,79,4,82,-6,83,-12,80,-16,76,-18,70);
    c.path(honey,-6,83,-2,82,3,81,7,78,9,75);
    c.path(ochre,1,84,5,81,8,77);
    c.shape(gold,13,51,16,54,18,58,19,64,17,65,15,63);
  }
  if(back||v===3) {
    const dx=back?0:-6;
    for(const k of [0,10]){
      c.flat(brown,-14+dx/2,56+k,-9+dx,53+k,4+dx,53+k,11+dx,55+k,13+dx,57+k,-14+dx/2,57+k);
      c.path(cocoa,-13+dx/2,57+k,11+dx,57+k);
    }
    if(back)for(const s of [-1,1]) c.path(ochre,s*16,52,s*15,56,s*15,63,s*18,60);
  }else if(!front) {
    c.flat(brown,-15,52,-9,56,-15,56);
    c.flat(brown,-17,62,-11,66,-17,66);
  }
  if(!happy && !back){
    if(front){for(const s of [-1,1])arm(c,s*9,52,s);}
    if(side)arm(c,0,51,1,true);
    if(v===1){arm(c,14,52,1);arm(c,0,52,-1);}
    if(v===3) c.path(ochre,16,52,14,58,15,63,18,61);
  }
}
function celebrate(c,s) {
  c.with(0,0,()=>{
    c.shape(sun,14,53,16,48,24,41,25,42,27,40,29,41,31,41,31,43,33,45,29,51,18,61);
    c.flat(gold,17,56,28,48,32,45,29,50,17,60);
    c.path(light,18,49,24,43);
  },s);
}
function idle(c,v,f,happy){
  const dy=[0,1,0,0][f],blink=f===3;
  if(v<3)tail(c,v===2?-20:-16,v===2?66:67,1,[0,1,0,-1][f]);
  body(c,v,happy);
  if(happy)for(const s of [-1,1])celebrate(c,s);
  c.with(v===2?2:v===1?1:0,dy,()=>{
    head(c,v,blink,[0,1,0,-1][f],false,happy);
    if(v===2){
      c.flat(sun,-14,43,-7,45,2,48,9,48,9,50,-14,49);
      c.path(gold,2,48,9,49,10,49);
    }else{
      c.flat(sun,-14,45,-6,46,6,46,14,45,13,49,7,50,-7,50,-13,49);
      if(v<3)c.flat(gold,-5,49,6,49,3,51,-2,51);
    }
  });
  if(v===3)tail(c,-6,73,1,[0,1,0,-1][f]);
  if(v===4)tail(c,5,75,-1,[0,1,0,-1][f]);
}

// 공중에서 뻗기, 앞발 착지, 웅크리기, 뒷발 추진을 잇는 8장의 달리기 작화.
// 각 행은 머리 높이, 등 높이, 꼬리 높이, 앞발 끝 x/y, 뒷발 끝 x/y.
const gallop=[
  [22,52,0, 39,70,-37,68],
  [25,54,0, 35,78,-32,72],
  [31,57,2, 28,86,-23,73],
  [34,59,4, 17,86,-10,78],
  [34,60,3,  8,79, -3,86],
  [31,59,2, 12,73,-16,86],
  [26,56,0, 23,67,-27,84],
  [22,53,-2,34,66,-35,76]
];
function paw(c,x,y,tx,ty,far,hind) {
  // 팔꿈치와 무릎에서 굽힌 두 단면, 끝에 작은 발.
  const mx=Math.round((x+tx)/2)+(hind?3:-2);
  const my=Math.round((y+ty)/2)+(hind?-1:3);
  const fill=far?gold:sun;
  function tube(u,v,a,b,r,d){
    const length=Math.hypot(a-u,b-v)||1;
    const nx=(b-v)/length,ny=(u-a)/length;
    c.flat(fill,u+nx*r,v+ny*r,a+nx*d,b+ny*d,a-nx*d,b-ny*d,u-nx*r,v-ny*r);
  }
  const size=hind?6:5;
  c.flat(fill,x-size,y,x-size+1,y-4,x-2,y-size,x+2,y-size,x+size-1,y-4,x+size,y,
    x+size-1,y+4,x+3,y+size,x-3,y+size,x-size+1,y+4);
  tube(x,y,mx,my,size,5);
  tube(mx,my,tx,ty,5,3);
  c.flat(fill,mx-5,my,mx-3,my-4,mx+3,my-4,mx+5,my,mx+3,my+4,mx-3,my+4);
  c.flat(fill,tx-4,ty,tx-3,ty-3,tx+2,ty-3,tx+4,ty,tx+2,ty+2,tx-2,ty+2);
  c.path(far?ochre:honey,tx-3,ty+1,tx-2,ty+2,tx+2,ty+2,tx+3,ty+1);
  c.path(far?sun:light,tx,ty-2,tx+2,ty-2);
}
function outlined(c,fn) {
  const layer=new Cel();
  fn(layer);
  for(let i=0;i<layer.data.length;i++){
    if(layer.data[i]===0)continue;
    const x=i%144-72,y=Math.floor(i/144)-9;
    c.point(x+1,y,line);c.point(x-1,y,line);c.point(x,y-1,line);c.point(x,y+1,line);
  }
  for(let i=0;i<layer.data.length;i++) if(layer.data[i])c.point(i%144-72,Math.floor(i/144)-9,layer.data[i]);
}
function run(c,v,f){
  const [headY,backY,wag,fx,fy,hx,hy]=gallop[f];
  const other=gallop[(f+7)%8];
  const front=v===0,back=v===4,side=v===2,away=v>=3,diagonal=v===1||v===3;
  const reach=side?1:diagonal?.66:0;
  const hip=Math.round(-13*reach),chest=Math.round(12*reach);
  const step=v===0||v===4?10:diagonal?6:3;
  const hy0=backY+5;
  const earY=headY-12-(away?6:0);
  if(!away) {
    if(front) tail(c,-9,backY+3,1,wag);
    else c.with(hip-5,backY+5,()=>{
      c.shape(sun,1,-1,-5,-4,-15,-2,-11,-12,-23,-10,-22,-16,-43,-17-wag,
        -38,-33-wag,-12,-19,-13,-14,-3,-16,-6,-7,4,-8);
      c.flat(gold,-42,-18-wag,-26,-20,-18,-20,-13,-19,-14,-13,-4,-15,-7,-6,-14,-3,-10,-13,-22,-11,-21,-17);
      c.flat(cocoa,-11,-4,-8,-8,-6,-5,-3,-7,3,-7,1,-2,-6,-5);
      c.path(gleam,-41,-19-wag,-37,-31-wag,-15,-20);
    });
  }
  function legs(far,hind) {
    const q=(far?!hind:hind)?other:gallop[f];
    const sign=far?1:-1;
    const x=(hind?hip:chest)+sign*step;
    const y=hy0+(hind?0:4);
    const tipX=hind?q[5]:q[3];
    const endX=reach===0?sign*(10+Math.round(Math.abs(tipX)/10)):Math.round(tipX*reach)+sign*step;
    let endY=(hind?q[6]:q[4])-2;
    if(!side)endY-=((away?!hind:hind)?(diagonal?5:9):0);
    outlined(c,layer=>paw(layer,x,y,endX,endY,far,hind));
    if(!far&&side){
      c.flat(sun,x-5,y-7,x+4,y-7,x+6,y-2,x+3,y+1,x-4,y,x-6,y-2);
      c.path(gold,x-5,y+2,x-4,y+5,x-2,y+6);
    }
  }
  if(away)c.with(Math.round(19*reach),earY,()=>head(c,v,false,wag,true,false));
  legs(true,true);legs(true,false);
  const width=side?29:diagonal?25:19;
  c.with(0,backY,()=>{
    const w=width;
    c.shape(sun,-w,4,-w+2,-4,-w+6,-9,-w+13,-12,4,-11,w-7,-7,w,-1,w,8,w-5,14,w-10,17,-w+11,18,-w+5,15,-w,9);
    c.flat(gold,-w+1,5,-w+1,9,-w+6,15,-w+12,17,w-11,16,w-6,13,w-4,9,w-11,12,-w+12,12,-w+5,10);
    if(side||diagonal) {
      c.flat(cocoa,-w+10,-10,-w+16,-12,-w+18,-6,-w+17,0,-w+13,-6);
      c.flat(brown,-w+21,-11,-w+26,-10,-w+29,-5,-w+28,0,-w+24,-6);
    }
    if(back){
      c.flat(brown,-13,-5,-7,-9,7,-9,13,-5);
      c.flat(cocoa,-13,2,-8,-1,8,-1,13,2);
    }
  });
  legs(false,!away);
  legs(false,away);
  if(!away)c.with(Math.round(25*reach),earY,()=>head(c,v,false,wag,true,false));
  if(away)tail(c,back?8:hip-6,backY+12,back?-1:1,wag);
}
export function frame(action,dir,f){
  const c=new Cel(), v=dir>4?8-dir:dir;
  c.with(0,0,()=>{
    if(action==='run')run(c,v,f);
    else idle(c,v,f,action==='cheer');
  },dir>4?-1:1);
  // 서로 겹친 부분만 선을 생략하고 외곽에 노란 점이 새지 않게 한다.
  for(let i=0;i<c.data.length;i++){
    const p=c.data[i];
    if(p>=honey && p<=gleam && (!c.data[i-1]||!c.data[i+1]||!c.data[i-144]||!c.data[i+144])) c.data[i]=line;
  }
  return c.data;
}
