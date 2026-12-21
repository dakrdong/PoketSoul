// Local-only QA harness. Refuse to overwrite evidence from an earlier run.
import {createServer} from 'node:http';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
const dir='artifacts/pikachu-smooth/motion-match';
const port=Number(process.env.PORT??4396);
const origin='http://127.0.0.1:'+port;
const runs=new Set();
const app=createServer(async(req,res)=>{
 try{
   const u=new URL(req.url,origin);
   if(req.method==='GET'&&u.pathname==='/'){
     const run=u.searchParams.get('run');
     if(!/^[a-z0-9-]+$/.test(run)||!run)return res.writeHead(400).end();
     await mkdir(dir+'/'+run,{recursive:true});
     runs.add(run);
     const {outputFiles}=await build({entryPoints:['tools/tripo/record.js'],bundle:true,write:false,minify:true,
       loader:{'.glb':'binary','.png':'empty'},plugins:[{name:'capture',setup(builder){
         if(process.env.ACTOR)builder.onLoad({filter:/pikachu-tripo-v2-motion\.glb$/},
           async()=>({contents:await readFile(process.env.ACTOR),loader:'binary'}));
         builder.onLoad({filter:/tripo-field\.js$/},async({path})=>({contents:(await readFile(path,'utf8')).replace(
           'renderer.render(scene,camera);\n    renderer.setRenderTarget(target);',
           'renderer.render(scene,camera);globalThis.collect(mesh,scene,uniforms,layersForTrace);\n    renderer.setRenderTarget(target);'
         ).replace('function draw(slot,dir,pitch)','function draw(slot,dir,pitch,layersForTrace)')
           .replace('draw(slot,d,pitch);','draw(slot,d,pitch,layers);')
           .replace('const trail=history(', 'globalThis.paint=globalThis.captureLayers(layers);const trail=history(')
           .replace('renderer.setRenderTarget(surface);','if(!globalThis.paint)return;renderer.setRenderTarget(surface);')
           .replace('renderer.setRenderTarget(shadow);','renderer.setRenderTarget(shadow);if(globalThis.paint)')}));
       }}]});
     res.writeHead(200,{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store'});
     return res.end('<title>준비</title><script>'+outputFiles[0].text+'</script>');
   }
   const k=u.pathname.match(/^\/save\/([0-3])\/([0-7])\/(pixels|idle|walk|run|charge|roll|combo|land|heavy[1-5])$/);
   const run=u.searchParams.get('run');
   if(k&&runs.has(run)&&req.method==='POST'&&req.headers.origin===origin&&+req.headers['content-length']<80e6){
     const chunks=[];for await(const c of req)chunks.push(c);
     const data=Buffer.concat(chunks);
     const file=dir+'/'+run+'/'+k.slice(1).join('-')+'.gz';
     await writeFile(file,gzipSync(data,{level:1}),{flag:'wx'});
     if(k[3]==='pixels')console.log(file,data.length);
     return res.writeHead(204).end();
   }
   res.writeHead(404).end();
 }catch(e){console.error(e.message);res.writeHead(500).end()}
});
app.listen(port,'127.0.0.1',()=>console.log('준비',process.pid));
