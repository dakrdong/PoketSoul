import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {basename,relative,resolve} from 'node:path';
import {build} from 'esbuild';
import {PNG} from 'pngjs';

// `--web <new folder>` writes the same game as separate files for static hosting.
// A visitor then downloads only the views in use instead of one huge page.
const web=process.argv.includes('--web')&&process.argv[process.argv.indexOf('--web')+1];
const image=web?'file':'dataurl',binary=web?'file':'binary';
// Comparison drawings and the 3D heroes belong to review screens the web page never opens.
const reviewOnly=/raw\/pikachu\/agy-frames\/|companion\/turnaround\.png|\.glb$/;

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
art=Image.open(sys.stdin.buffer).convert('RGBA')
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
      const child=execFile('python3',['-c',encoder],{encoding:'buffer',maxBuffer:1<<28},
        (error,out,log)=>error?fail(new Error('WebP 변환 실패 (python3와 Pillow 필요)\n'+log)):done(out));
      child.stdin.on('error',()=>{});
      child.stdin.end(png);
    });
  }finally{const next=queue.shift();if(next)next();else free++;}
}
const webImages={
  name:'web-images',
  setup(builder){
    builder.onLoad({filter:reviewOnly},()=>({contents:'export default ""',loader:'js'}));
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
  ...web?{format:'esm',splitting:true,outdir:web,entryNames:'app',chunkNames:'[name]-[hash]',assetNames:'assets/[name]-[hash]',legalComments:'none',metafile:true}:{format:'iife',legalComments:'inline'}});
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
  // Which drawing became which file, by its path in the repository.
  const made=Object.entries(bundle.metafile.outputs).filter(([path])=>path.includes('/assets/'))
    .map(([path,{inputs}])=>({url:path.slice(path.indexOf('/assets/')+1),from:Object.keys(inputs)[0]??'',size:bundle.metafile.outputs[path].bytes}));
  const pick=test=>made.filter(({from})=>test.test(from)).map(({url})=>url);
  // The fight opens at eye level. Its other camera heights arrive during play.
  const first=pick(/sprites\/(hud|autosprite)\/.*(?<!_(m30|p30|p60|-30|30|60))\.webp$|companion\/tripo\/(atlas\.webp\?view=1|\w+_0\.webp)|sounds\/bgm-field/);
  const later=pick(/companion\/tripo\/|sprites\/autosprite\/|sounds\//).filter(url=>!first.includes(url));
  const rank=url=>/_30-|p30/.test(url)?0:/_60-|p60/.test(url)?1:2;
  later.sort((a,b)=>rank(a)-rank(b));
  const loader=`
    // Only the sprite game is published. Old links to review screens open it too.
    const asked=new URLSearchParams(location.search);
    for(const key of ['review','tripo','art','idle','compare'])asked.delete(key);
    if(asked.get('hero')!=='blastoise')asked.set('sprite','1');
    history.replaceState(null,'','?'+asked);
    const get=url=>fetch(url).then(r=>r.ok?r.blob():Promise.reject(new Error(r.status+' '+url)));
    // An image the document already holds opens at once when the game asks for it.
    const held=[];
    const open=url=>{
      if(!url.endsWith('.webp'))return get(url);
      const image=new Image();
      image.crossOrigin='anonymous';
      held.push(image);
      return new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error(url));image.src=url;});
    };
    const fight=new URLSearchParams(location.search).get('sprite')==='1';
    const first=${JSON.stringify(first)},later=${JSON.stringify(later)};
    const bar=document.querySelector('#loading');
    let done=0;
    try{
      if(fight)await Promise.all(first.map(url=>open(url).then(()=>{bar.value=++done/first.length;})));
      await import('./app.js');
    }catch(error){
      document.querySelector('#retry').hidden=false;
      throw error;
    }finally{bar.remove();}
    // Fill the browser cache one file at a time, behind the game.
    if(fight)for(const url of later)await get(url).catch(()=>{});`;
  // Cloudflare Web Analytics counts visits to the public page. The token is public by design.
  // It comes after the loader, so a slow or blocked counter never delays the game.
  const visits=`<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"1db122e033374eee9e8dbdf1634540df"}'></script>`;
  const html=page.replace('<a id="reviewLink"','<a id="reviewLink" hidden').replace('<title>','<link rel="icon" href="data:,">\n<title>').replace('<script>/* APP */</script>',()=>`<progress id="loading" value="0" aria-label="불러오는 중" style="position:fixed;left:50%;top:50%;width:min(280px,60vw);transform:translate(-50%,-50%);accent-color:#ffcf70"></progress>
<button id="retry" type="button" hidden onclick="location.reload()" style="position:fixed;left:50%;top:50%;transform:translate(-50%,-50%)">다시 불러오기</button>
<script type="module">${loader}</script>
${visits}`);
  await writeFile(web+'/index.html',html);
  await writeFile(web+'/licenses.txt',license);
  await writeFile(web+'/.nojekyll','');
  for(const {path,contents} of bundle.outputFiles)
    await writeFile(web+(path.includes('/assets/')?'/assets/':'/')+basename(path),contents);
  const mb=urls=>(made.filter(({url})=>urls.includes(url)).reduce((sum,{size})=>sum+size,0)/1e6).toFixed(1)+'MB';
  console.log('웹',web,'시작',first.length+'개',mb(first),'이후',later.length+'개',mb(later),'전체',mb(made.map(({url})=>url)));
}
