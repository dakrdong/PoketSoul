// Bake the illustrated icons and low-resolution HUD plates into transparent PNGs.
// Only the preview values are painted in. Existing combat indicators remain live.
const fs=require('node:fs'),{PNG}=require('pngjs')
const source=PNG.sync.read(fs.readFileSync('tools/hud/relics.png'))
const ink='17121e',lip='5e422e',brass='bd8d51',light='f8d992',white='fff4cc'
let img
function surface(width,height){img=new PNG({width,height})}
function save(name){fs.writeFileSync('sprites/hud/'+name+'.png',PNG.sync.write(img))}
function dot(x,y,c,a=255){
  if(x<0||y<0||x>=img.width||y>=img.height)return
  const k=(img.width*y+x)*4
  img.data.writeUInt32BE(parseInt(c,16)*256+a,k)
}
function rect(x,y,w,h,c,a){
  for(let v=0;v<h;v++)for(let u=0;u<w;u++)dot(x+u,y+v,c,a)
}
function jewel(x,y,r,gem=white){
  for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
    const d=Math.abs(i)+Math.abs(j)
    if(d<=r)dot(x+i,y+j,d===r?ink:d===r-1?brass:gem)
  }
}
function icon(id,cx,cy,size){
  const ox=id%3*512,oy=Math.floor(id/3)*512
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let r=0,g=0,b=0,a=0
    for(let v=0;v<7;v++)for(let u=0;u<7;u++){
      const i=ox+Math.floor((x+(u+.5)/7)*512/size)
      const j=oy+Math.floor((y+(v+.5)/7)*512/size)
      const k=(j*source.width+i)*4,alpha=source.data[k+3]
      r+=source.data[k]*alpha;g+=source.data[k+1]*alpha;b+=source.data[k+2]*alpha;a+=alpha
    }
    if(a<49*66)continue
    const px=cx+x-Math.floor(size/2),py=cy+y-Math.floor(size/2)
    const rgb=[r,g,b].map(c=>Math.min(255,Math.round(c/a/8)*8))
    img.data.set([...rgb,255],(py*img.width+px)*4)
  }
}
surface(208,48)
function bar(end,y,amount,colors){
  for(let j=-5;j<=5;j++){
    const width=end-21-Math.max(0,Math.abs(j)-1)
    rect(21,y+j,width,1,[ink,brass,lip,ink,ink,ink,ink,ink,ink,lip,ink][j+5])
    if(Math.abs(j)<=2){
      rect(23,y+j,width-5,1,'392c33')
      rect(23,y+j,Math.round((width-5)*amount),1,colors[j+2])
    }
  }
  rect(25,y-4,end-32,1,light)
  for(let i=55;i<end-9;i+=21)rect(i,y-2,1,5,'2e1629',135)
  jewel(end-1,y,4)
}
bar(202,11,.88,['ffad89','ef5750','d93739','c32835','921c30'])
bar(143,23,.73,['adedff','4fbdec','379ce1','3478cb','2b529e'])
bar(174,35,.94,['d2f696','87da72','58bd62','46a65e','277b50'])
icon(0,24,23,50)
save('vitals')

function plate(x,y,w,h,selected=false){
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
    const a=Math.min(u,w-1-u),b=Math.min(v,h-1-v)
    const d=Math.min(a,b,a+b-4)
    if(d<0)continue
    if(d===0)dot(x+u,y+v,ink)
    else if(d===1)dot(x+u,y+v,selected?light:(v<h/2?brass:'997044'))
    else if(d===2)dot(x+u,y+v,selected?'dc942b':'453342')
    else if(d===3)dot(x+u,y+v,selected?'9f5424':'141621')
    else dot(x+u,y+v,selected?'432639':v>h*.62?'242233':'181727',selected?240:210)
  }
  for(const a of [x+3,x+w-4])for(const b of [y+3,y+h-4])dot(a,b,selected?white:light)
}
const glyph={
  0:['01110','10001','10001','10001','10001','10001','01110'],
  1:['00100','01100','00100','00100','00100','00100','01110'],
  2:['01110','10001','00001','00010','00100','01000','11111'],
  4:['00010','00110','01010','10010','11111','00010','00010'],
  5:['11111','10000','10000','11110','00001','10001','01110'],
  8:['01110','10001','10001','01110','10001','10001','01110'],
  ',':['00','00','00','00','00','00','01','01','10']
}
function number(text,x,y){
  for(const ch of text){
    const rows=glyph[ch]
    for(const [dy,row] of rows.entries())for(const [dx,c] of [...row].entries())if(c==='1'){
      dot(x+dx+1,y+dy+1,ink);dot(x+dx,y+dy,white)
    }
    x+=rows[0].length+2
  }
}
surface(108,106)
for(const [cx,cy,id] of [[54,18,4],[18,51,3],[90,51,2],[54,85,1]]){
  const active=id===1,r=active?20:17
  plate(cx-r,cy-r,2*r+1,2*r+1,active)
  icon(id,cx,cy,active?34:30)
}
rect(36,50,37,3,ink);rect(53,35,3,30,ink)
rect(37,51,35,1,brass);rect(54,36,1,28,brass)
jewel(54,51,8,ink);jewel(54,51,4)
number('5',64,94)
save('gear')
surface(95,26)
plate(9,3,85,20)
icon(5,13,13,26)
jewel(31,13,2)
number('12,480',46,9)
save('souls')
