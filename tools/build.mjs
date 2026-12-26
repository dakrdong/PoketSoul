import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {basename,dirname,relative,resolve} from 'node:path';
import {build} from 'esbuild';
import {PNG} from 'pngjs';

// `--web <new folder>` writes the same game as separate files for static hosting.
// A visitor then downloads only the views in use instead of one huge page.
const web=process.argv.includes('--web')&&process.argv[process.argv.indexOf('--web')+1];
const image=web?'file':'dataurl',binary=web?'file':'binary';
// Publish the actual combat rigs, leaving comparison art and legacy rigs local.
const reviewOnly=/raw\/pikachu\/agy-frames\/|companion\/turnaround\.png/;
const combatRigs=['pikachu-actionmesh-game.glb','blastoise-actionmesh-game.glb'];

// Split the packed sheet at build time. A phone only has to sample
// one pitch at a time, with no 8192-wide live texture.
let atlas;
async function atlasView(path,view){
  const meta=path.replace(/png$/,'json');
  const {w,h,directionsPerPitch,shoulderRow,lookLeftRow,lookRightRow}=JSON.parse(await readFile(meta));
  atlas??=readFile(path).then(data=>PNG.sync.read(data));
  const src=await atlas;
  const width=directionsPerPitch*w,x=Number(view)*width;
  const dst=new PNG({width,height:h*(shoulderRow+2)});
  PNG.bitblt(src,dst,x,0,width,h*shoulderRow,0,0);
  PNG.bitblt(src,dst,x,lookLeftRow*h,width,h,0,shoulderRow*h);
  PNG.bitblt(src,dst,x,lookRightRow*h,width,h,0,(shoulderRow+1)*h);
  return PNG.sync.write(dst,{filterType:0,deflateStrategy:0});
}
const companionViews={
  name:'companion-views',
  setup(builder){
    builder.onLoad({filter:/atlas\.png$/},async({path,suffix})=>{
      if(!/^\?view=[0-3]$/.test(suffix))return;
      return {contents:await atlasView(path,suffix.at(-1)),loader:image,watchFiles:[path.replace(/png$/,'json')]};
    });
  }
};
// Lossless WebP keeps every dot and roughly halves the download.
// The encoder reads its own output back and stops the build on any difference.
const encoder=`import io,sys
from PIL import Image
art=Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGBA')
out=io.BytesIO()
art.save(out,'WEBP',lossless=True,quality=75,method=4,exact=True)
assert Image.open(io.BytesIO(out.getvalue())).convert('RGBA').tobytes()==art.tobytes()
sys.stdout.buffer.write(out.getvalue())`;
let free=6;
const queue=[];
async function webp(png){
  if(!free)await new Promise(go=>queue.push(go));else free--;
  try{
    return await new Promise((done,fail)=>{
      const python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
      const child=execFile(python,['-c',encoder],{encoding:'buffer',maxBuffer:1<<28},
        (error,out,log)=>error?fail(new Error('WebP 변환 실패 (Python 3와 Pillow 필요)\n'+error.message+'\n'+log)):done(out));
      child.stdin.on('error',()=>{});
      child.stdin.end(png);
    });
  }finally{const next=queue.shift();if(next)next();else free++;}
}
const webImages={
  name:'web-images',
  setup(builder){
    builder.onLoad({filter:/\.glb$/},({path})=>combatRigs.includes(basename(path))?undefined:{contents:'export default ""',loader:'js'});
    builder.onLoad({filter:/\.png$/},({path})=>{
      if(reviewOnly.test(path.replaceAll('\\','/')))return {contents:'export default ""',loader:'js'};
    });
    builder.onResolve({filter:/\.png(\?view=[0-3])?$/},({path,resolveDir})=>{
      const [file,suffix]=path.split('?view='),full=resolve(resolveDir,file);
      if(reviewOnly.test(full.replaceAll('\\','/')))return {path:full};
      return {path:relative('',full).replaceAll('\\','/').replace(/png$/,'webp'),namespace:'webp',suffix:suffix?'?view='+suffix:''};
    });
    builder.onLoad({filter:/.*/,namespace:'webp'},async({path,suffix})=>{
      const file=path.replace(/webp$/,'png');
      return {contents:await webp(suffix?await atlasView(file,suffix.at(-1)):await readFile(file)),loader:'file'};
    });
  }
};
const bundle=await build({plugins:[web?webImages:companionViews],entryPoints:['src/main.js'],bundle:true,loader:{'.png':image,'.glb':binary,'.mp3':binary},write:false,target:'es2020',minify:true,
  ...web?{format:'esm',splitting:true,outdir:web,entryNames:'app-[hash]',chunkNames:'[name]-[hash]',assetNames:'assets/[name]-[hash]',legalComments:'none'}:{format:'iife',legalComments:'inline'}});
const license=await readFile('node_modules/three/LICENSE','utf8')+
  '\nPixelFX\n'+await readFile('vendor/pixelfx/LICENSE','utf8')+'\n'+await readFile('vendor/pixelfx/NOTICE.md','utf8');
const page=await readFile('src/page.html','utf8');
if(web)await writeSite();
else{
  const code=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
  // Keep the built page byte-identical across Git and npm line-ending settings.
  const html=page
    .replace('/* APP */',()=>`/* Three.js\n${license} */\n${code}`)
    .replaceAll('\r\n','\n');
  await writeFile('index.html',html);
  console.log('단일 HTML',Buffer.byteLength(html),'바이트');
}

async function writeSite(){
  // Never mix two builds: a leftover file would be published with the new one.
  await mkdir(web);
  await mkdir(web+'/assets');
  const assets=bundle.outputFiles.filter(f=>basename(dirname(f.path))==='assets');
  const entry=basename(bundle.outputFiles.find(f=>/^app-.*\.js$/.test(basename(f.path))).path);
  const [hero,boss]=combatRigs.map(file=>{
    const output=assets.find(f=>basename(f.path).startsWith(file.slice(0,-4)+'-')&&f.path.endsWith('.glb'));
    if(!output||Buffer.from(output.contents.subarray(0,4)).toString()!=='glTF')throw new Error('게임 모델 누락: '+file);
    return './assets/'+basename(output.path);
  });
  const loader=`
    // Previously published URLs may carry the old forced sprite flag.
    const asked=new URLSearchParams(location.search);
    for(const key of ['review','tripo','art','idle','compare','model','sprite','bossSprite'])asked.delete(key);
    const search=asked.size?'?'+asked:'';
    if(location.search!==search)history.replaceState(null,'',location.pathname+search+location.hash);
    const rigs=asked.get('hero')==='blastoise'?['${boss}']:asked.has('demo')?['${hero}']:['${hero}','${boss}'];
    for(const url of rigs){
      const link=document.createElement('link');
      link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';link.href=url;
      document.head.appendChild(link);
    }
    const bar=document.querySelector('#loading');
    const canvas=document.querySelector('canvas');
    const error=document.querySelector('#error');
    const retry=document.querySelector('#retry');
    // The module is ready before the skeletons and textures. Wait for the first frame.
    const observer=new MutationObserver(()=>{
      if(canvas.dataset.world==='3d'||!error.hidden){
        observer.disconnect();
        bar.remove();
        retry.hidden=error.hidden;
      }
    });
    observer.observe(canvas,{attributes:true,attributeFilter:['data-world']});
    observer.observe(error,{attributes:true,attributeFilter:['hidden']});
    try{
      await import('./${entry}');
    }catch(e){
      observer.disconnect();
      bar.remove();
      retry.hidden=false;
      throw e;
    }`;
  // Cloudflare Web Analytics counts visits to the public page. The token is public by design.
  // It comes after the loader, so a slow or blocked counter never delays the game.
  const visits=`<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"1db122e033374eee9e8dbdf1634540df"}'></script>`;
  const html=page.replace('<a id="reviewLink"','<a id="reviewLink" hidden').replace('<title>','<link rel="icon" href="data:,">\n<title>').replace('<script>/* APP */</script>',()=>`<progress id="loading" aria-label="3D 전투 준비 중" style="position:fixed;left:50%;top:50%;width:min(280px,60vw);transform:translate(-50%,-50%);accent-color:#ffcf70"></progress>
<button id="retry" type="button" hidden onclick="location.reload()" style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%)">다시 불러오기</button>
<script type="module">${loader}</script>
${visits}`);
  await writeFile(web+'/index.html',html);
  await writeFile(web+'/licenses.txt',license);
  await writeFile(web+'/.nojekyll','');
  for(const {path,contents} of bundle.outputFiles){
    const dest=relative(resolve(web),path);
    if(dest.startsWith('..'))throw new Error('웹 빌드 경로 오류: '+dest);
    await writeFile(resolve(web,dest),contents);
  }
  const mb=files=>(files.reduce((sum,f)=>sum+f.contents.length,0)/1e6).toFixed(1)+'MB';
  console.log('웹',web,entry,'게임 모델',mb(assets.filter(f=>f.path.endsWith('.glb'))),'전체',mb(bundle.outputFiles));
}
