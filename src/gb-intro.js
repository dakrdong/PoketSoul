import glyphs from './gb-type.json';

// Keep the opaque bounds of a sprite cell.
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

export function makeButton(button){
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
