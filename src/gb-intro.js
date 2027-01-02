import glyphs from './gb-type.json';

// The title uses the same two sheets as the fighters. Keep only their opaque
// bounds so that the feet, not the atlas margins, line up with the ground.
export function cut(sheet,cell){
  const [col,row,cols,rows]=cell,w=sheet.width/cols,h=sheet.height/rows;
  const tile=document.createElement('canvas');
  tile.width=w;tile.height=h;
  const g=tile.getContext('2d',{willReadFrequently:true});
  g.drawImage(sheet,col*w,row*h,w,h,0,0,w,h);
  const data=g.getImageData(0,0,w,h).data;
  let l=w,r=0,t=h,b=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(y*w+x)+3]>127){
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  return {tile,l,t,w:r-l+1,h:b-t+1};
}
const ink='#202338',paper='#fffbed';
const round=Math.round;
export function label(g,text,x,y){
  g.fillStyle=ink;
  for(const ch of text){
    if(ch===' '){x+=5;continue;}
    glyphs[ch].forEach((bits,i)=>{
      for(let j=0;j<bits.length;j++)if(bits[j]==='#')g.fillRect(x+j,y+i,1,1);
    });
    x+=13;
  }
}

function makeButton(button){
  const plate=document.createElement('canvas');
  plate.width=106;plate.height=32;
  button.replaceChildren(plate);
  button.setAttribute('aria-label','배틀 스타트');
  const g=plate.getContext('2d');
  function bevel(c,d,off){
    g.fillStyle=c;
    for(let y=d;y<29-d;y++){
      const inset=d+Math.max(0,5-Math.min(y,28-y));
      g.fillRect(inset,y+off,106-inset*2,1);
    }
  }
  bevel(ink,0,3);bevel(ink,0,0);bevel(paper,2,0);bevel('#cd7826',3,0);
  bevel('#ffce44',3,-2);
  g.fillStyle='#fff5a6';g.fillRect(6,3,94,2);
  g.fillStyle=ink;
  for(let i=0;i<6;i++)g.fillRect(10+i,8+i,1,11-2*i);
  label(g,'배틀 스타트',25,9);
}

function status(g,x,y,name,ally){
  const rect=(a,b,w,h,c=ink)=>{g.fillStyle=c;g.fillRect(a+x,b+y,w,h);};
  label(g,name,x+(ally?48:10),y);
  // Small HP lettering and the mirrored L bracket of a handheld battle HUD.
  rect(0,27,96,2);rect(ally?94:0,12,2,16);
  rect(ally?1:89,25,6,2);rect(ally?3:91,24,4,1);
  rect(8,15,80,8);rect(24,16,63,6,paper);
  rect(25,17,61,4,'#229766');rect(25,17,61,1,'#66de88');
  ['100101110','100101001','111101110','100101000','100101000'].forEach((row,i)=>{
    for(let j=0;j<row.length;j++)if(row[j]==='1')rect(j+11,i+16,1,1,'#ffdf69');
  });
}
function ground(g,x,y,w){
  const rx=round(w*.73),ry=round(rx*.17);
  // Flat bands follow the same integer grid as the cels, including on resize.
  for(let j=-ry;j<=ry;j++){
    const span=round(rx*Math.sqrt(1-(j/ry)**2));
    g.fillStyle=j>=ry-1?'#acba91':j>=ry-3?'#bdcda1':'#dae3ba';
    g.fillRect(x-span,y+j,span*2,1);
    if(j>-ry+1&&j<ry-3){
      g.fillStyle='#e9edca';g.fillRect(x-span+3,y+j,span*2-6,1);
    }
    if(Math.abs(j)<ry*.48){
      const shadow=round(w*.47*Math.sqrt(1-(j/(ry*.48))**2));
      g.fillStyle='#99a887';g.fillRect(x-shadow,y+j,2*shadow,1);
    }
  }
}

function fighter(g,s,x,y,size,bob){
  const h=round(size),w=round(size*s.w/s.h);
  ground(g,x,y,w);
  const ox=x-round(w/2),oy=y-h-bob;
  g.drawImage(s.tile,s.l,s.t,s.w,s.h,ox,oy,w,h);
  if(h<s.h){
    // Restore only lost silhouette pixels after minification. No lines on the
    // inner face. Strokes are on the same integer grid as the ground and text.
    const image=g.getImageData(ox,oy,w,h);
    const data=image.data;
    if(!s.mask)s.mask=s.tile.getContext('2d').getImageData(s.l,s.t,s.w,s.h).data;
    const opaque=(a,b)=>a>=0&&b>=0&&a<w&&b<h&&
      s.mask[4*(Math.floor((b+.5)*s.h/h)*s.w+Math.floor((a+.5)*s.w/w))+3]>127;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      if(!opaque(i,j)||opaque(i-1,j)&&opaque(i+1,j)&&opaque(i,j-1)&&opaque(i,j+1))continue;
      const k=4*(j*w+i);
      data[k]=35;data[k+1]=34;data[k+2]=51;
    }
    g.putImageData(image,ox,oy);
  }
}

export function gbIntro(layer,button,art,calm){
  layer.classList.add('retro');
  const screen=document.createElement('canvas');
  screen.setAttribute('aria-hidden','true');
  layer.prepend(screen);
  const g=screen.getContext('2d',{willReadFrequently:true});
  makeButton(button);
  let hero,boss,width,height,unit,lastBeat=-1,speaking;
  return function draw(seconds,age=-1){
    if(!hero){
      if(!art.hero.image?.width||!art.boss.image?.width)return false;
      hero=cut(art.hero.image,art.rear);boss=cut(art.boss.image,art.front);
    }
    const beat=calm?0:Math.floor(seconds*2.4)%4;
    const call=age<0?0:calm?1:Math.min(1,Math.floor(age*48+1)/8);
    if(speaking===call&&width===innerWidth&&height===innerHeight&&beat===lastBeat)return true;
    speaking=call;
    width=innerWidth;height=innerHeight;lastBeat=beat;
    unit=Math.max(1,Math.floor(Math.min(width/184,height/153)));
    const w=screen.width=Math.ceil(width/unit),h=screen.height=Math.ceil(height/unit);
    screen.style.width=w*unit+'px';screen.style.height=h*unit+'px';
    const scale=Math.max(1,Math.min(unit,Math.floor(width/176),Math.floor(height/118)));
    button.style.width=106*scale+'px';
    g.imageSmoothingEnabled=false;
    g.fillStyle=paper;g.fillRect(0,0,w,h);
    const compact=w/h<1.26;
    const span=Math.min(w,h*1.94);
    const dx=round((w-span)/2);
    const bx=round(w/2+span*(compact?.194:.289));
    const by=round(h*(compact?.361:.387));
    const px=w-bx;
    const rest=compact?.797:.864;
    const py=round(h*(rest-(rest-.712)*call*(2-call)));
    const upper=Math.min(h*(compact?.227:.33),span*.352);
    const lower=Math.min(h*(compact?.211:.30),span*.364);
    fighter(g,boss,bx,by,upper,beat===2?1:0);
    fighter(g,hero,px,py,lower,beat===1?1:0);
    status(g,dx+round(span*.077),round(compact?h*.048:h*.161),'거북왕',false);
    if(!call)status(g,w-dx-round(span*.077)-96,round(compact?h*.834:h*.714),'피카츄',true);
    return true;
  };
}
