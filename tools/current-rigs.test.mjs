import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {packModel} from './pack-model.mjs';
import {bindGiant} from '../src/gmax-rig.js';
import {DataTexture} from 'three';

const models=['blastoise-actionmesh-game.glb','pikachu-actionmesh-game.glb'];
const giant='blastoise-gmax-game.glb';
const shipped=[...models,giant].sort();
test('게임용 모델 세 개를 무손실 압축해 단일 HTML에 한 번씩 포함한다',async()=>{
  assert.deepEqual((await readdir('models')).filter(f=>f.endsWith('-game.glb')).sort(),shipped);
  const page=await readFile('index.html','utf8');
  assert.ok(Buffer.byteLength(page)<100*1024*1024);
  for(const file of shipped){
    const key=(await packModel('models/'+file)).subarray(0,384).toString('base64');
    const offset=page.indexOf(key);
    assert.ok(offset>=0,file);
    assert.equal(page.indexOf(key,offset+1),-1,file);
  }
  const sprite=await readFile('sprite.html','utf8');
  assert.match(sprite,/index\.html\?sprite=1/);
  assert.match(sprite,/searchParams\.set\('sprite','1'\)/);
});

let normal;
for(const file of [...models,giant]){
  const bytes=await readFile('models/'+file);
  const loader=new GLTFLoader().register(()=>({name:'geometry-only',async loadTexture(){return new DataTexture();}}));
  const {scene,animations,parser}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const mesh=file===giant?bindGiant(scene.getObjectByProperty('isMesh',true).geometry,normal,normal.material)
    :scene.getObjectByProperty('isSkinnedMesh',true);
  if(file===models[0])normal=mesh;
  if(file===giant)assert.ok(mesh.geometry.index.count/3<=38000);
  const {skinIndex,skinWeight,position,uv}=mesh.geometry.attributes;
  const joints=mesh.skeleton.bones.slice(1);
  test(file+' 모든 스킨 정점이 유효한 관절과 텍스처 좌표에 연결된다',()=>{
    assert.equal(uv.count,position.count);
    assert.equal(skinWeight.count,position.count);
    assert.equal(skinIndex.count,position.count);
    assert.ok(uv.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
      let total=0;
      for(let j=0;j<4;j++){
        const idx=skinIndex.getComponent(i,j),weight=skinWeight.getComponent(i,j);
        assert.ok(Number.isInteger(idx)&&idx>=0&&idx<mesh.skeleton.bones.length);
        assert.ok(weight>=0&&weight<=1);
        total+=weight;
      }
      assert.ok(Math.abs(total-1)<.001,'정점 '+i+' 가중치 '+total);
    }
  });
  for(const {name,tracks,duration} of animations){
    test(file+' '+name+' 전 프레임의 관절 채널과 시간축',()=>{
      const meta=parser.json.extras.clips[name];
      assert.ok(Math.abs(duration-meta.duration)<.001);
      const names=new Set(tracks.map(t=>t.name));
      assert.equal(tracks.length,2*joints.length);
      for(const joint of joints){
        assert.ok(names.has(joint.name+'.position'),joint.name);
        assert.ok(names.has(joint.name+'.quaternion'),joint.name);
      }
      for(const track of tracks){
        const {times,values}=track;
        assert.equal(times.length,meta.frames);
        assert.equal(times[0],0);
        assert.ok(Math.abs(times.at(-1)-duration)<.001);
        assert.ok(times.every((t,i)=>Number.isFinite(t)&&(!i||t>times[i-1])));
        assert.ok(values.every(Number.isFinite));
        if(!track.name.endsWith('.quaternion'))continue;
        for(let i=0;i<values.length;i+=4){
          const len=Math.hypot(values[i],values[i+1],values[i+2],values[i+3]);
          assert.ok(Math.abs(len-1)<.001,track.name+' rotation '+i/4);
        }
      }
    });
  }
}
