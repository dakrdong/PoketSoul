// 팔레트 및 한 칸 단위로 찍는 도트 도구. (0,87)이 두 발 사이의 지면이다.
export const width=144, height=104, base=96;
export const palette=[
  '', '2a2029','552e24','8a4926','ac622c','d88a37','f3b743',
  'ffda55','ffe77a','fff3a7','201b25','3c3034','704335','fffefa',
  'bd3a24','ec5035','ff7351','ad6130','874328','422426','f97666'
];
export const clear=0, edge=1, line=2, umber=3, ochre=4, honey=5,
  gold=6, sun=7, light=8, gleam=9, ink=10, soot=11, pupil=12,
  white=13, rouge=14, red=15, pink=16, brown=17, cocoa=18, lip=19, tongue=20;

export class Cel {
  data=new Uint8Array(width*height);
  ox=width/2;
  oy=base-87;
  sign=1;
  with(x,y,draw,sign=1) {
    const {ox,oy,sign:old}=this;
    this.ox+=Math.round(x)*old;
    this.oy+=Math.round(y);
    this.sign*=sign;
    draw();
    this.ox=ox;this.oy=oy;this.sign=old;
  }
  point(x,y,c){
    x=this.ox+Math.round(x)*this.sign;
    y=this.oy+Math.round(y);
    if(x<0||y<0||x>=width||y>=height)throw Error('셀 경계 초과 '+[x,y]);
    this.data[y*width+x]=c;
  }
  path(c,...coords) {
    for(let i=2;i<coords.length;i+=2) {
      let x=Math.round(coords[i-2]),y=Math.round(coords[i-1]);
      const u=Math.round(coords[i]),v=Math.round(coords[i+1]);
      const dx=Math.abs(u-x),dy=-Math.abs(v-y);
      let error=dx+dy;
      for(;;){
        this.point(x,y,c);
        if(x===u&&y===v)break;
        const twice=error*2;
        if(twice>=dy){error+=dy;x+=x<u?1:-1;}
        if(twice<=dx){error+=dx;y+=y<v?1:-1;}
      }
    }
  }
  flat(c,...coords) {
    const n=coords.length, ys=coords.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
      const hit=[];
      for(let k=0;k<n;k+=2) {
        const j=(k+2)%n,x0=coords[k],y0=coords[k+1],x1=coords[j],y1=coords[j+1];
        if((y0<=y&&y<y1)||(y1<=y&&y<y0))hit.push(x0+(y-y0)*(x1-x0)/(y1-y0));
      }
      hit.sort((a,b)=>a-b);
      for(let i=0;i+1<hit.length;i+=2) for(let x=Math.round(hit[i]);x<=Math.round(hit[i+1]);x++)this.point(x,y,c);
    }
    this.path(c,...coords,coords[0],coords[1]);
  }
  shape(c,...p) {this.flat(c,...p);this.path(line,...p,p[0],p[1]);}
  stamp(x,y,key,...rows){
    rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){
      const col=key[row[i]];
      if(col!==undefined)this.point(x+i,y+j,col);
    }});
  }
}
