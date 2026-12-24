// Build the local three-way comparison. Nothing here enters the game.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {build} from 'esbuild';
import {ink} from './ink.mjs';
const folder='artifacts/pikachu-smooth/held';
await mkdir(folder,{recursive:true});
const {outputFiles}=await build({entryPoints:['tools/tripo/held.js'],bundle:true,write:false,format:'esm',minify:true,target:'es2022',
  loader:{'.glb':'binary','.png':'dataurl'},plugins:[ink]});
const license=await readFile('node_modules/three/LICENSE','utf8');
const html=await readFile('tools/tripo/held.html','utf8');
await writeFile(folder+'/index.html',html.replace('/* APP */',()=>'/* '+license+' */\n'+outputFiles[0].text.replaceAll('</script','<\\/script')));
console.log(folder+'/index.html');
