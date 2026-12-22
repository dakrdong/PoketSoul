import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {PNG} from 'pngjs';

// Split the packed sheet at build time. A phone only has to sample
// one pitch at a time, with no 8192-wide live texture.
const companionViews={
  name:'companion-views',
  setup(builder){
    let atlas;
    builder.onLoad({filter:/atlas\.png$/},async({path,suffix})=>{
      if(!/^\?view=[0-3]$/.test(suffix))return;
      const meta=path.replace(/png$/,'json');
      const {w,h,directionsPerPitch,shoulderRow,lookLeftRow,lookRightRow}=JSON.parse(await readFile(meta));
      atlas??=readFile(path).then(data=>PNG.sync.read(data));
      const src=await atlas;
      const width=directionsPerPitch*w,x=Number(suffix.at(-1))*width;
      const dst=new PNG({width,height:h*(shoulderRow+2)});
      PNG.bitblt(src,dst,x,0,width,h*shoulderRow,0,0);
      PNG.bitblt(src,dst,x,lookLeftRow*h,width,h,0,shoulderRow*h);
      PNG.bitblt(src,dst,x,lookRightRow*h,width,h,0,(shoulderRow+1)*h);
      return {contents:PNG.sync.write(dst,{filterType:0,deflateStrategy:0}),loader:'dataurl',watchFiles:[meta]};
    });
  }
};
const bundle=await build({plugins:[companionViews],entryPoints:['src/main.js'],bundle:true,loader:{'.png':'dataurl','.glb':'binary','.mp3':'binary'},write:false,format:'iife',target:'es2020',minify:true,legalComments:'inline'});
const license=await readFile('node_modules/three/LICENSE','utf8')+
  '\nPixelFX\n'+await readFile('vendor/pixelfx/LICENSE','utf8')+'\n'+await readFile('vendor/pixelfx/NOTICE.md','utf8');
const code=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
// Keep the built page byte-identical across Git and npm line-ending settings.
const html=(await readFile('src/page.html','utf8'))
  .replace('/* APP */',()=>`/* Three.js\n${license} */\n${code}`)
  .replaceAll('\r\n','\n');
await writeFile('index.html',html);
console.log('단일 HTML',Buffer.byteLength(html),'바이트');
