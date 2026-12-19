// Rebuild the GLB's unlit UV texture and the 24 mesh registrations from
// approved artwork. Does not change the source PNGs, skin or animation keys.
import {readFile,writeFile} from 'node:fs/promises';
import {PNG} from 'pngjs';
import {AnimationMixer,Texture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {deform,originX,originY,referenceSkin} from '../src/model-views.js';
import {fit,index,raster,surfaceDepth} from './field-registration.mjs';

const file='models/pikachu.glb';
const raw=await readFile(file);
const model=JSON.parse(raw.toString('utf8',20,20+raw.readUInt32LE(12)));
const loader=new GLTFLoader().register(()=>({name:'geometry-only',loadTexture:async()=>new Texture()}));
const {scene,animations}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
const mesh=scene.getObjectByName('Pikachu'),geom=mesh.geometry,faces=geom.index.array;
const {position,uv,skinIndex}=geom.attributes;
const marks=geom.attributes._field??geom.attributes.color;
const mixer=new AnimationMixer(scene);
mixer.clipAction(animations.find(c=>c.name==='Idle')).play();
mixer.update(0);
const reference=referenceSkin(scene);
const clips=JSON.parse(await readFile('sprites/autosprite/clips.json','utf8'));
const bytes=a=>Buffer.from(a).toString('base64');
const views=[],profiles=[];
for(const pitch of [0,30,60]){
  const name=pitch?'direct/idle_p'+pitch:'idle';
  const png=PNG.sync.read(await readFile('sprites/autosprite/'+name+'.png'));
  const colors=new Uint32Array(png.data.buffer,png.data.byteOffset,png.data.length/4);
  for(let dir=0;dir<8;dir++){
    const frame=dir*clips.idle.count;
    const ox=frame%clips.idle.cols*144+originX,oy=Math.floor(frame/clips.idle.cols)*104+originY;
    const pixel=(x,y)=>colors[Math.floor(oy-y)*png.width+Math.floor(ox+x)];
    const xyz=reference(dir,pitch);
    const {frame:bounds,grid,initial,best}=fit(xyz,faces,pixel);
    const points=deform(xyz,Float32Array.from(grid,x=>x/12),bounds);
    const depth=surfaceDepth(points,faces);
    const visible=Buffer.alloc(Math.ceil(position.count/8));
    for(let i=0;i<position.count;i++){
      const x=points[i*3],y=points[i*3+1],z=points[i*3+2];
      if(z>=depth[index(x,y)]-1.7)visible[i>>3]|=1<<(i&7);
    }
    console.log(pitch,dir,initial.toFixed(3),best.toFixed(3));
    profiles.push({frame:bounds,offsets:bytes(grid),visible:bytes(visible)});
    views.push({points,depth,pixel});
  }
}

// Choose a clear source view for each triangle, then transfer pigment
// through its real UV coordinates. The asset works without the game shader.
const size=1024,texture=new PNG({width:size,height:size});
const texels=new Uint32Array(texture.data.buffer,texture.data.byteOffset,size*size);
const flat=new Float32Array(position.count*3);
for(let i=0;i<position.count;i++){
  flat[3*i]=uv.getX(i)*size;flat[3*i+1]=uv.getY(i)*size;
}
const chosen=new Int8Array(faces.length/3).fill(-1);
const scores=new Float32Array(chosen.length);
for(let v=0;v<views.length;v++){
  const {points:p,depth,pixel}=views[v];
  for(let j=0;j<faces.length;j+=3){
    const a=3*faces[j],b=3*faces[j+1],c=3*faces[j+2];
    const x=(p[a]+p[b]+p[c])/3,y=(p[a+1]+p[b+1]+p[c+1])/3,z=(p[a+2]+p[b+2]+p[c+2])/3;
    if(z<depth[index(x,y)]-1.1 || !pixel(x,y))continue;
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const area=ux*vy-uy*vx;
    if(area<=0)continue;
    const score=area/Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,area);
    if(score>scores[j/3]){chosen[j/3]=v;scores[j/3]=score;}
  }
}
const pigment=(r,g,b)=>(0xff000000 | b<<16 | g<<8 | r)>>>0;
const yellow=pigment(255,211,44),ink=pigment(26,17,15),white=pigment(255,253,242);
const red=pigment(224,46,32),brown=pigment(106,50,18);
const cheek=new Set([red,pigment(166,26,22),pigment(250,96,72)]);
const light=pigment(255,232,92),sun=pigment(255,245,162),shade=pigment(246,180,32);
const fur=new Set([yellow,light,sun,shade,pigment(228,138,24)]);
const sample=(p,k,j,a,b,c)=>a*p[3*faces[j]+k]+b*p[3*faces[j+1]+k]+c*p[3*faces[j+2]+k];
raster(flat,faces,(x,y,j,a,b,c)=>{
  const vertex=faces[j],view=views[chosen[j/3]];
  const r=marks.getX(vertex);
  let color=yellow;
  const joint=mesh.skeleton.bones[skinIndex.getX(vertex)].name;
  if(view){
    const u=sample(view.points,0,j,a,b,c),v=sample(view.points,1,j,a,b,c);
    const source=view.pixel(u,v);
    // A single patch of occlusion or a cast shadow must not become a
    // permanent spot on the skin as the joint changes orientation.
    if(fur.has(source) && source!==yellow){
      let count=0;
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)
        if(view.pixel(u+dx,v+dy)===source)count++;
      if(count>=6 && (source===sun || source===light || joint.startsWith('Tail')))color=source;
    }
  }
  // Use one consistent source for the entire face. Transfer its pupils,
  // mouth and cheek pixels through the triangles into the unwrapped UVs.
  const front=views[0],px=sample(front.points,0,j,a,b,c),py=sample(front.points,1,j,a,b,c);
  const face=joint==='Head' && position.getZ(vertex)>.065 && py>25 && py<39 && Math.abs(px)<10.8;
  if(face){
    const dot=front.pixel(px,py);
    const eye=py>=32 && Math.abs(px)>3 && Math.abs(px)<9.45;
    const muzzle=Math.abs(px)<3.8 && py>=28 && py<34;
    if(cheek.has(dot))color=dot;
    else if((eye || muzzle) && dot)color=dot;
    else if(r>.6 && r<.9)color=red;
    else if(fur.has(dot))color=dot;
  }else if(marks.getZ(vertex)>.8)color=white;
  else if(r<.04)color=ink;
  else if(r<.6 || (joint==='Tail' && position.getY(vertex)<.26))color=brown;
  else if(r<.9)color=red;
  else if(joint.startsWith('Foot'))color=yellow;
  texels[Math.floor(y)*size+Math.floor(x)]=color;
});
// Pad UV island boundaries to keep nearest filtering stable along seams.
for(let pass=0;pass<4;pass++){
  const prev=texels.slice();
  for(let i=0;i<prev.length;i++)if(!prev[i])
    texels[i]=prev[i-1]||prev[i+1]||prev[i+size]||prev[i-size]||0;
}
for(let i=0;i<texels.length;i++)if(!texels[i])texels[i]=yellow;
const image=PNG.sync.write(texture);
const attrs=model.meshes[0].primitives[0].attributes;
attrs._FIELD??=attrs.COLOR_0;
delete attrs.COLOR_0;
const start=28+raw.readUInt32LE(12);
const oldImage=model.images?.[0]?.bufferView;
const imageView=oldImage??model.bufferViews.length;
const offset=oldImage===undefined?model.buffers[0].byteLength:model.bufferViews[oldImage].byteOffset;
if(oldImage!==undefined && model.images[0].name!=='Field UV')throw Error('알 수 없는 텍스처');
const bin=Buffer.concat([raw.subarray(start,start+offset),image,Buffer.alloc((-image.length)&3)]);
model.meshes[0].extras={...model.meshes[0].extras,fieldViews:profiles};
model.bufferViews[imageView]={buffer:0,byteOffset:offset,byteLength:image.length};
model.buffers[0].byteLength=bin.length;
model.images=[{name:'Field UV',bufferView:imageView,mimeType:'image/png'}];
model.samplers=[{magFilter:9728,minFilter:9728,wrapS:33071,wrapT:33071}];
model.textures=[{source:0,sampler:0}];
model.extensionsUsed=[...new Set([...(model.extensionsUsed??[]),'KHR_materials_unlit'])];
model.materials[0]={name:'Field artwork',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:1},
  extensions:{KHR_materials_unlit:{}},doubleSided:true};
const json=Buffer.from(JSON.stringify(model));
const padded=Buffer.concat([json,Buffer.alloc((-json.length)&3,32)]);
const header=Buffer.from(raw.subarray(0,20));
header.writeUInt32LE(28+padded.length+bin.length,8);
header.writeUInt32LE(padded.length,12);
const chunk=Buffer.alloc(8);
chunk.writeUInt32LE(bin.length,0);chunk.write('BIN',4);
if(process.argv.includes('--write'))await writeFile(file,Buffer.concat([header,padded,chunk,bin]));
