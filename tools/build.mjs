import {readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/main.js'],bundle:true,loader:{'.png':'dataurl'},write:false,format:'iife',target:'es2020',minify:true,legalComments:'inline'});
const license=await readFile('node_modules/three/LICENSE','utf8');
const code=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
const html=(await readFile('src/page.html','utf8')).replace('/* APP */',()=>`/* Three.js\n${license} */\n${code}`);
await writeFile('index.html',html);
console.log('단일 HTML',Buffer.byteLength(html),'바이트');
