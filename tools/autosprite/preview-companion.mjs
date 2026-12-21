import {mkdirSync,readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {PNG} from 'pngjs';
import {dirname,resolve} from 'node:path';
const root='sprites/companion/tripo/';
const info=JSON.parse(readFileSync(root+'atlas.json'));
const {width,data:rgba}=PNG.sync.read(readFileSync(root+'atlas.png'));
const {w,h,walkRow,walkCount,shoulderRow,shoulderCount}=info;
const source=new Uint32Array(rgba.buffer,rgba.byteOffset,rgba.byteLength/4);
const ms=info.shoulder.frames.map(f=>f.ms);
const positions=info.shoulder.frames.map(f=>f.advanceEnd);
if(ms.length!==shoulderCount)throw Error('어깨치기 박자');
const total=ms.reduce((a,b)=>a+b,0),ww=2560,hh=1344,fps=30;
const output=resolve(process.argv[2]||'artifacts/companion/Motion.mp4');
mkdirSync(dirname(output),{recursive:true});
const movie=spawn('ffmpeg',['-loglevel','error','-n','-f','rawvideo','-pix_fmt','rgba','-s',ww+'x'+hh,'-framerate',String(fps),'-i','pipe:0','-an','-vcodec','libx264','-threads','4','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',output],{stdio:['pipe','inherit','inherit']});
const finish=once(movie,'exit');
const bg=new Uint32Array(ww*hh);
const frame=new Uint32Array(ww*hh);
const bytes=Buffer.from(frame.buffer);
function background(big){
  for(let y=0;y<hh;y++){
    const shade=big?Math.floor((y/hh)**2*11)+(y>987?10:0):6*(Math.floor(y/336)%2);
    bg.fill(0xff36241a+0x010101*shade,y*ww,(y+1)*ww);
  }
}
function draw(col,row,center,base,scale=1){
  const x=Math.round(center-w/2*scale),y=Math.round(base-info.ground*scale);
  for(let v=0;v<h;v++){
    let idx=(row*h+v)*width+col*w;
    for(let u=0;u<w;u++){
      const color=source[idx+u];
      if((color>>>24)===0)continue;
      for(let sy=0;sy<scale;sy++){
        if(x+u*scale<0||x+(u+1)*scale>ww||y+v*scale+sy<0||y+v*scale+sy>=hh)throw Error('미리보기 영역 초과');
        const line=(y+v*scale+sy)*ww+x+u*scale;
        for(let sx=0;sx<scale;sx++)frame[line+sx]=color;
      }
    }
  }
}
function pose(t){
  if(t<1900)return [[0,info.lookLeftRow,0,info.lookRightRow,0][Math.floor(t/380)],0,0];
  t-=1900;
  if(t<400)return [0,0,0];
  t-=400;
  if(t<2000)return [walkRow+Math.floor(t*info.walk.fps/1000)%walkCount,0,t*.1044];
  t-=2000;
  if(t<210)return [0,0,208.8];
  t-=210;
  for(let i=0;i<ms.length;i++){
    if(t<ms[i]){
      const start=i?positions[i-1]:0;
      return [shoulderRow+i,(start+(positions[i]-start)*t/ms[i])*45,208.8];
    }
    t-=ms[i];
  }
  return [0,positions.at(-1)*45,208.8];
}
for(const zoom of [true,false]){
  background(zoom);
  const speed=zoom?1:.68;
  for(let i=0;i<Math.ceil((5250+total)/1000*fps/speed);i++){
    const [row,advance,walk]=pose(i*speed*1000/fps);
    frame.set(bg);
    if(zoom&&i*1000/fps<1900) draw(8,row,ww/2,988,4);
    else if(zoom) draw(8+2,row,715+advance*4+walk*4,988,4);
    else for(let j=0;j<4;j++)for(let d=0;d<8;d++){
      const a=d*Math.PI/4,delta=advance-positions.at(-1)*22.5;
      draw(j*8+d,row,d*320+160+delta*Math.sin(a),j*336+266+delta*Math.cos(a)*Math.sin(info.pitch[j]*Math.PI/180));
    }
    await new Promise((resolve,reject)=>movie.stdin.write(bytes,e=>e?reject(e):resolve()));
  }
}
movie.stdin.end();
const [status]=await finish;
if(status)throw Error('동영상 저장 오류 '+status);
console.log(output);
