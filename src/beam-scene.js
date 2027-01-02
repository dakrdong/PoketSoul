import {width as innerWidth,height as innerHeight,handheld} from './game-view.js';
import {cutSeconds,pushSeconds} from './beam-clash.js';

const {cos,sin,PI,min,max,round}=Math;
const ink='#0c1022',cream='#fffbe2',gold='#ffda43',blue='#48e3ff';
const unit=x=>max(0,min(1,x));
function line(g,x,y,X,Y,size,c){
  g.strokeStyle=c;g.lineWidth=size;
  g.beginPath();g.moveTo(round(x),round(y));g.lineTo(round(X),round(Y));g.stroke();
}
function box(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(round(x),round(y),round(w),round(h));
}
function words(g,s,x,y,size,c=cream,align='center'){
  g.font='900 '+size+'px system-ui, sans-serif';
  g.textAlign=align;g.textBaseline='middle';
  g.lineJoin='round';g.lineWidth=3;g.strokeStyle=ink;g.fillStyle=c;
  g.strokeText(s,round(x),round(y));g.fillText(s,round(x),round(y));
}
function contest(g,c,w,h){
  const q=c.share,span=round(min(.77*w,1.39*h)),x=round((w-span)/2);
  const y=round(min(40,h*.108)),p=round(span*q);
  const v=q<.5?min(49,round(100*q)):round(100*q),small=w<375;
  const pulse=unit(1-(c.age-c.lastTap)*7);
  box(g,x-4,y-3,span+8,17,ink);box(g,x-1,y-1,span+2,12,'#cbb28a');
  box(g,x,y,span,10,'#1361bd');box(g,x,y,p,10,'#e87723');
  box(g,x,y+1,span,6,blue);box(g,x,y+1,p,6,gold);
  for(let i=1;i<20;i++)box(g,x+span*i/20,y+7,1,3,ink);
  box(g,x+p-2,y-2,4,14,ink);box(g,x+p-1,y-2,2,14,cream);
  const cx=w*.5;
  for(let j=0;j<5;j++)box(g,cx-4+j,y+14+j,9-j*2,1,cream);
  words(g,(small?'피카츄 ':'피카츄  ')+v+'%',x,y-13,small?11:14,gold,'left');
  words(g,(100-v)+'%'+(small?' 거북왕':'  거북왕'),x+span,y-13,small?11:14,blue,'right');
  const remain=Math.ceil((pushSeconds-c.time)*10)/10;
  words(g,remain.toFixed(1),cx,y-14,17,remain<=1?'#ff9567':cream);
  if(c.phase==='burst')return;
  const cy=h*.91,px=cx-51;
  box(g,cx-71,cy-17,142,34,'#090c1ee6');
  box(g,cx-66,cy+15,132,2,pulse>.1?cream:gold);
  box(g,px-8,cy-11,16,22,cream);box(g,px-6,cy-9,12,18,ink);
  box(g,px-8,cy-11,7,10,pulse>.25?cream:gold);
  box(g,px+1,cy-2,6,1,cream);
  words(g,handheld?'화면 연타':'왼쪽 버튼 연타',cx+12,cy,15,pulse>.1?gold:cream);
}


// Only the interface and a few edge accents use screen space.
export function beamScene(canvas,art,calm){
  const g=canvas.getContext('2d');
  return {
    preload:art.prepareClash,
    draw(c,shot){
      const on=c.active;
      if(canvas.hidden===on){
        canvas.hidden=!on;
        document.body.classList.toggle('clashing',on);
      }
      if(!on)return;
      const h=max(360,round(300*innerHeight/innerWidth)),w=round(h*innerWidth/innerHeight);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      g.clearRect(0,0,w,h);
      const t=c.age,release=t-cutSeconds;
      const impact=x=>unit(1-Math.abs(x)*7);
      const strike=max(impact(release-.15),impact(release-pushSeconds-.29));
      if(shot.split){
        const m=1-shot.split.peel;
        const bar=round(m*h*.068);
        box(g,0,0,w,bar,ink);box(g,0,h-bar,w,bar,ink);
        const width=round(w*unit(t*2.1)*m);
        box(g,w-width,bar-2,width,2,blue);box(g,0,h-bar,width,2,gold);
        const large=w>440?21:15;
        if(t>.12&&m>.1)words(g,'100만볼트',w*.057-(1-m)*w,h-bar-22,large,gold,'left');
        if(t>.49&&m>.1)words(g,'하이드로펌프',w*.943+(1-m)*w,bar+22,large,blue,'right');
      }
      if(!calm){
        const beat=max(impact(t-.18),impact(t-.62),strike,.5*impact(t-c.lastTap));
        if(beat>0){
          g.save();
          g.globalAlpha=strike*.29;
          box(g,0,0,w,h,cream);
          g.globalAlpha=beat*.56;
          for(let j=0;j<54;j++){
            const a=2*PI*j/54,dx=cos(a)*w,dy=sin(a)*h;
            const r=.5/max(Math.abs(cos(a)),Math.abs(sin(a)));
            const k=r-beat*(.033+.122*((j*17)%47)/47);
            line(g,w*.5+dx*k,h*.5+dy*k,w*.5+dx*r,h*.5+dy*r,j%4?1:2,j%3?cream:dx<0?gold:blue);
          }
          g.restore();
        }
      }
      if(c.phase==='push'||(c.phase==='burst'&&release<pushSeconds+.19))contest(g,c,w,h);
    }
  };
}
