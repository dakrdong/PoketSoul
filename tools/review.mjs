// 개발용으로 직접 렌더링한 장면만 루프백으로 저장한다. 배포본에는 포함하지 않는다.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import {randomUUID} from 'node:crypto';
const key=randomUUID();
const destination='artifacts';
await mkdir(destination,{recursive:true});
const port=4318;
const url='http://127.0.0.1:'+port;
const audit=`
  if(!window.reviewReady) {
    window.reviewReady=true;
    const note=document.createElement('output'); document.body.append(note);
    note.hidden=true;
    let recording=null;
    addEventListener('keydown',event=>{
      if(event.repeat)return;
      if(event.code==='KeyM'){
        if(recording){recording.stop();recording=null;return;}
        const source=canvas.captureStream(60);
        const data=[];
        const capture=new MediaRecorder(source,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000});
        capture.ondataavailable=e=>data.push(e.data);
        capture.onstop=async()=>{
          source.getTracks().forEach(t=>t.stop());
          const res=await fetch('/${key}/preview',{method:'POST',body:new Blob(data,{type:'video/webm'})});
          note.textContent=res.ok?'영상 저장':'영상 오류';note.hidden=false;
        };
        capture.start();
        recording=capture;
        note.textContent='녹화';note.hidden=false;
        return;
      }
      const tag={KeyQ:'front',KeyY:'back',KeyU:'side',KeyI:'cheer',KeyO:'spark',KeyL:'views',ArrowRight:'walk',ArrowDown:'toward'}[event.code];
      if(!tag) return;
      const first=performance.now();
      requestAnimationFrame(function take(){
        if((tag==='walk'||tag==='toward') && performance.now()-first<350){requestAnimationFrame(take);return;}
        const shot=document.createElement('canvas');
        const scale=Math.max(1,Math.round(720/canvas.height));shot.width=canvas.width*scale;shot.height=canvas.height*scale;
        const ctx=shot.getContext('2d');ctx.imageSmoothingEnabled=false;
        ctx.drawImage(canvas,0,0,shot.width,shot.height);
        const report={width:canvas.width,height:canvas.height,draws:output.stats.calls,triangles:output.stats.triangles,angle:player.yaw,stance:player.speed,phase:player.step};
        shot.toBlob(async data=>{
          const res=await fetch('/${key}/'+tag,{method:'POST',body:data,headers:{'X-Render':JSON.stringify(report)}});
          note.textContent=res.ok?'저장 완료':'저장 오류';note.hidden=false;
          setTimeout(()=>note.hidden=true,700);
        });
      });
    });
  }
`;
const server=createServer(async(req,res)=>{
  if(req.url==='/' && req.method==='GET'){
    const main=await readFile('src/main.js','utf8');
    const source=main.replace('output.render(scene,camera);','output.render(scene,camera);'+audit);
    const bundle=await build({stdin:{contents:source,resolveDir:process.cwd()+'/src'},bundle:true,loader:{'.png':'dataurl'},write:false,format:'iife'});
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
    res.end((await readFile('src/page.template','utf8')).replace('/* APP */',()=>bundle.outputFiles[0].text));
    return;
  }
  if(req.url==='/'+key+'/preview' && req.method==='POST' && req.headers.origin===url && req.headers['content-type']==='video/webm' && Number(req.headers['content-length'])<16000000) {
    const encode=spawn('ffmpeg',['-loglevel','error','-y','-i','pipe:0','-vf','scale=iw*4:ih*4:flags=neighbor','-c:v','libx264','-crf','14','-pix_fmt','yuv420p','-movflags','+faststart',destination+'/preview.mp4'],{stdio:['pipe','inherit','inherit']});
    req.pipe(encode.stdin);
    encode.on('close',code=>res.writeHead(code===0?204:500).end());
    return;
  }
  const tag=['walk','toward','front','back','side','cheer','spark','views'].find(id=>req.url==='/'+key+'/'+id);
  if(!tag || req.method!=='POST' || req.headers.origin!==url || req.headers['content-type']!=='image/png'||Number(req.headers['content-length'])>1000000){
    res.writeHead(404).end();return;
  }
  const buffers=[];
  for await (const chunk of req)buffers.push(chunk);
  const buf=Buffer.concat(buffers);
  if(buf.readUInt32BE()!==0x89504e47){res.writeHead(400).end();return;}
  await writeFile(destination+'/'+tag+'.png',buf);
  console.log(tag,req.headers['x-render']);
  res.writeHead(204).end();
});
server.listen(port,'127.0.0.1',()=>console.log(url));
