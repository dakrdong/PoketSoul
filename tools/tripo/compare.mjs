// Build a self-contained local comparison. Neither the second GLB nor the
// inspection controls are bundled with the playable field.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import {resolve} from 'node:path';
const before=process.argv.includes('--before');
const root=resolve('artifacts/pikachu-smooth');
const folder=resolve(root,before?'proportions':'comparison');
await mkdir(folder,{recursive:true});
let html=await readFile('tools/tripo/compare.html','utf8');
if(before)html=html.replace('>코덱스<','>수정 후<').replace('>AGY<','>수정 전<');
const bundle=await build({
  entryPoints:['tools/tripo/compare.js'],bundle:true,format:'iife',write:false,
  target:'es2020',minify:true,loader:{'.glb':'binary','.png':'dataurl'},
  alias:{'alternate-model':before?resolve(folder,'before/pikachu-tripo-rigged.glb'):resolve('models/pikachu-tripo-agy.glb')}
});
const code=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
const license=await readFile('node_modules/three/LICENSE','utf8');
const entry=/<script id="comparison-entry">[\s\S]*?<\/script>/;
if(!entry.test(html))throw Error('Missing comparison entry point');
await writeFile(resolve(folder,'index.html'),html.replace(entry,()=>'<script>/* '+license+' */\n'+code+'</script>'));
console.log(folder);
