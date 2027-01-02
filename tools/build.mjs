import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {basename,dirname,relative,resolve} from 'node:path';
import {packModel} from './pack-model.mjs';
import {build} from 'esbuild';
import {seatShell} from './seat-shell.mjs';
import {PNG} from 'pngjs';

// `--web <new folder>` writes the same game as separate files for static hosting.
// A visitor then downloads only the views in use instead of one huge page.
const web=process.argv.includes('--web')&&process.argv[process.argv.indexOf('--web')+1];
const only2d=process.argv.includes('--2d');
const image=web?'file':'dataurl',binary=web?'file':'binary';
const combatRigs=['pikachu-actionmesh-game.glb','blastoise-actionmesh-game.glb','blastoise-gmax-game.glb'];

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
// Both entry points share artwork. Preserve the four original PNG atlas
// slices offline for exact frame comparisons. Other images use lossless WebP.
const gameImages={
  name:'game-images',
  setup(builder){
    if(only2d){
      // Pure 2D edition build omits 3D GLB rigs (~10MB) so web loading stays fast and lightweight.
      builder.onResolve({filter:/(actionmesh|blastoise)-field\.js$/},({path})=>({
        path,namespace:'stub-3d'
      }));
      builder.onLoad({filter:/.*/,namespace:'stub-3d'},({path})=>({
        contents:path.includes('actionmesh')
          ?'export const ACTIONMESH_MOTIONS=[];export async function actionmeshField(){return null;}'
          :'export const BLASTOISE_MOTIONS=[];export async function blastoiseField(){return null;}',
        loader:'js'
      }));
    }
    builder.onResolve({filter:/-game\.glb$/},({path,resolveDir})=>({
      path:resolve(resolveDir,path)+'.pack',namespace:'packed-rig'
    }));
    builder.onLoad({filter:/\.pack$/,namespace:'packed-rig'},async({path})=>({
      contents:await packModel(path.slice(0,-5)),loader:binary
    }));
    builder.onResolve({filter:/\.png(\?view=[0-3])?$/},({path,resolveDir})=>{
      const [name,view]=path.split('?view=');
      const file=relative('',resolve(resolveDir,name)).replaceAll('\\','/');
      const pathInBundle=!web&&view!==undefined?file:file.replace(/png$/,'webp');
      return {path:pathInBundle,namespace:'art',suffix:view!==undefined?'?view='+view:''};
    });
    builder.onLoad({filter:/.*/,namespace:'art'},async({path,suffix})=>{
      const file=path.replace(/webp$/,'png');
      let png=suffix?await atlasView(file,suffix.at(-1)):await readFile(file);
      const shell=/^sprites\/companion\/gmax\/gmax_(-?\d+)\.png$/.exec(file);
      if(shell)png=PNG.sync.write(seatShell(PNG.sync.read(png),Number(shell[1])),{filterType:0,deflateStrategy:1});
      return {contents:path.endsWith('.webp')?await webp(png):png,loader:image};
    });
  }
};
const bundle=await build({plugins:[gameImages],entryPoints:['src/main.js'],bundle:true,loader:{'.png':image,'.glb':binary,'.mp3':binary},write:false,target:'es2020',minify:true,
  ...web?{format:'esm',splitting:true,outdir:web,entryNames:'app-[hash]',chunkNames:'[name]-[hash]',assetNames:'assets/[name]-[hash]',legalComments:'none'}:{format:'iife',legalComments:'inline'}});
const license=await readFile('node_modules/three/LICENSE','utf8')+
  '\nPixelFX\n'+await readFile('vendor/pixelfx/LICENSE','utf8')+'\n'+await readFile('vendor/pixelfx/NOTICE.md','utf8');
const page=await readFile('src/page.template','utf8');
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
  const [hero,boss]=only2d?['','']:combatRigs.map(file=>{
    const output=assets.find(f=>basename(f.path).startsWith(file+'-')&&f.path.endsWith('.pack'));
    if(!output||output.contents[0]!==31||output.contents[1]!==139)throw new Error('게임 모델 누락: '+file);
    return './assets/'+basename(output.path);
  });
  // Fetch the opening pair and their audio before the attack atlases occupy
  // the connection. Resolve names from this build so content hashes can change.
  const first=only2d?assets.filter(f=>/^(?:idle|look_0|ashen-court-edit|courtyard-embers)-[A-Z0-9]+\.(?:webp|mp3)$/.test(basename(f.path)))
    .map(f=>'./assets/'+basename(f.path)):[];
  if(only2d&&first.length!==4)throw Error('전투 시작 리소스 누락');
  const loader=`
    // Keep the explicit sprite edition. Ignore retired test and rig selectors.
    const asked=new URLSearchParams(location.search);
    for(const key of ['review','tripo','art','idle','compare','model','bossSprite'])asked.delete(key);
    const search=asked.size?'?'+asked:'';
    if(location.search!==search)history.replaceState(null,'',location.pathname+search+location.hash);
    const sprite=${only2d?'true':"asked.get('sprite')==='1'"};
    const rigs=sprite?[]:asked.get('hero')==='blastoise'?['${boss}']:asked.has('demo')?['${hero}']:['${hero}','${boss}'];
    for(const url of rigs){
      const link=document.createElement('link');
      link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';link.href=url;
      document.head.appendChild(link);
    }
    if(!asked.has('pattern')&&!asked.has('demo')&&!asked.has('dir')){
      for(const url of ${JSON.stringify(first)}){
        const link=document.createElement('link');
        link.rel='preload';link.as=url.endsWith('.webp')?'image':'fetch';
        link.crossOrigin='anonymous';link.fetchPriority='high';link.href=url;
        document.head.appendChild(link);
      }
    }
    const bar=document.querySelector('#loading');
    const canvas=document.querySelector('canvas');
    const error=document.querySelector('#error');
    const retry=document.querySelector('#retry');
    const gate=document.querySelector('#faceoff');
    if(sprite){
      bar.style.setProperty('visibility','visible','important');
      bar.style.zIndex='52';
      bar.style.top='88%';
    }
    // The module is ready before the skeletons and textures. Wait for the first frame.
    const observer=new MutationObserver(()=>{
      if(sprite&&error.hidden&&document.body.classList.contains('faceoff')&&gate.hidden)return;
      if(canvas.dataset.world==='3d'||(sprite&&canvas.dataset.source==='sprite')||!error.hidden){
        observer.disconnect();
        bar.remove();
        retry.hidden=error.hidden;
      }
    });
    observer.observe(canvas,{attributes:true,attributeFilter:['data-world','data-source']});
    if(sprite)observer.observe(gate,{attributes:true,attributeFilter:['hidden']});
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
  const html=page.replace('<title>','<link rel="icon" href="data:,">\n<title>').replace('<script>/* APP */</script>',()=>`<progress id="loading" aria-label="전투 준비 중" style="position:fixed;left:50%;top:50%;width:min(280px,60vw);transform:translate(-50%,-50%);accent-color:#ffcf70"></progress>
<button id="retry" type="button" hidden onclick="location.reload()" style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%)">다시 불러오기</button>
<script type="module">${loader}</script>
${visits}`);
  await writeFile(web+'/index.html',html);
  await writeFile(web+'/sprite.html',await readFile('sprite.html'));
  await writeFile(web+'/licenses.txt',license);
  await writeFile(web+'/.nojekyll','');
  for(const {path,contents} of bundle.outputFiles){
    const dest=relative(resolve(web),path);
    if(dest.startsWith('..'))throw new Error('웹 빌드 경로 오류: '+dest);
    await writeFile(resolve(web,dest),contents);
  }
  const mb=files=>(files.reduce((sum,f)=>sum+f.contents.length,0)/1e6).toFixed(1)+'MB';
  console.log('웹',web,entry,'게임 모델',mb(assets.filter(f=>f.path.endsWith('.pack'))),'전체',mb(bundle.outputFiles));
}
