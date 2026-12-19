// Build 달솜: models/dalsom.glb (surface, skeleton, clips) and the standalone studio page.
//   node tools/dalsom/build.mjs            model and studio
//   node tools/dalsom/build.mjs --studio   studio page only, reusing the current model
import {readFile,writeFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {build} from 'esbuild';
import {buildSurface} from './mesh.mjs';
import {bones} from '../../src/dalsom/rig.js';
import {clips} from '../../src/dalsom/clips.js';
import {bake,toClip,corrected} from '../../src/dalsom/pose.js';
import fixes from '../../src/dalsom/fixes.js';

// GLTFExporter's binary path needs only this part of the browser API.
globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob){
    this.result=await blob.arrayBuffer();
    this.onloadend();
  }
};

async function model(){
  const started=performance.now();
  const surface=buildSurface();
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(surface.position,3));
  geometry.setAttribute('normal',new T.BufferAttribute(surface.normal,3));
  geometry.setAttribute('color',new T.BufferAttribute(surface.color,3));
  geometry.setAttribute('skinIndex',new T.BufferAttribute(surface.skinIndex,4));
  geometry.setAttribute('skinWeight',new T.BufferAttribute(surface.skinWeight,4));
  // Exported as _TONE and _PART, read back as _tone and _part.
  geometry.setAttribute('tone',new T.BufferAttribute(surface.tone,1));
  geometry.setAttribute('part',new T.BufferAttribute(surface.part,1));
  geometry.setIndex(new T.BufferAttribute(surface.index,1));

  const nodes=new Map();
  for(const b of bones){
    const bone=new T.Bone();
    bone.name=b.name;
    const parent=bones.find(p=>p.name===b.parent);
    bone.position.set(...b.head.map((v,i)=>v-(parent?parent.head[i]:0)));
    nodes.set(b.name,bone);
    if(parent)nodes.get(parent.name).add(bone);
  }
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0});
  material.name='Dalsom';
  const mesh=new T.SkinnedMesh(geometry,material);
  mesh.name='Dalsom';
  const rig=new T.Group();
  rig.name='DalsomRig';
  rig.add(nodes.get('Root'),mesh);
  rig.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(bones.map(b=>nodes.get(b.name))));

  const animations=clips.map(clip=>toClip(bake(corrected(clip,fixes[clip.name]))));
  const glb=await new GLTFExporter().parseAsync(rig,{binary:true,animations});
  await writeFile('models/dalsom.glb',Buffer.from(glb));
  const vertices=surface.position.length/3;
  console.log('달솜 GLB',glb.byteLength,'바이트 · 정점',vertices,'· 삼각형',surface.index.length/3,
    '· 관절',bones.length,'· 클립',animations.length,'·',Math.round(performance.now()-started),'ms');
  for(const s of surface.shells)console.log(' ',s.name,s.vertices,'정점',s.triangles,'삼각형');
}

async function studio(){
  const bundle=await build({entryPoints:['src/dalsom/studio.js'],bundle:true,loader:{'.glb':'binary'},
    write:false,format:'iife',target:'es2020',minify:true,legalComments:'inline'});
  const license=await readFile('node_modules/three/LICENSE','utf8');
  const code=bundle.outputFiles[0].text.replaceAll('</script','<\\/script');
  const html=(await readFile('src/dalsom/studio.html','utf8'))
    .replace('/* APP */',()=>`/* Three.js\n${license} */\n${code}`)
    .replaceAll('\r\n','\n');
  await writeFile('studio.html',html);
  console.log('스튜디오 HTML',Buffer.byteLength(html),'바이트');
}

const only=process.argv[2];
if(only!=='--studio')await model();
if(only!=='--model')await studio();
