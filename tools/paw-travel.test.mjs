import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DataTexture,Vector3} from 'three';
import {createPosePlayer} from '../src/actionmesh-playback.js';
const bytes=await readFile('models/pikachu-actionmesh-game.glb');
const loader=new GLTFLoader().register(()=>({name:'geometry-only',async loadTexture(){return new DataTexture();}}));
const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const mesh=scene.getObjectByProperty('isSkinnedMesh',true),attr=mesh.geometry.attributes.position;
const {applyPose}=createPosePlayer(scene,mesh,animations,{});

// The shipped surface rig has no named ankle bones. Measure the ground under
// the skinned vertices, including the gap between authored frames.
for(const clip of ['walk','sideLeft','sideRight','reverse','guardwalk','guardLoop','guard','screwLeft','screwRight','backstep']){
  test(clip+' 게임 메시의 접지와 좌우 지지 이동',()=>{
    const v=new Vector3();
    const intervals=2*(animations.find(a=>a.name===clip).tracks[0].times.length-1);
    let left=Infinity,right=-Infinity,peak=0;
    for(let i=0;i<=intervals;i++){
      const u=i/intervals;
      applyPose({clip,u,blend:0},u);
      let floor=Infinity,x=0;
      for(let k=0;k<attr.count;k++){
        mesh.applyBoneTransform(k,v.fromBufferAttribute(attr,k));
        if(v.y<floor){floor=v.y;x=v.x;}
      }
      const label=clip+' '+u+' floor '+floor;
      assert.ok(floor>-.004,label);
      // The backstep lifts both feet briefly while pushing away.
      if(clip==='backstep'&&u>.30&&u<.35)assert.ok(floor<.03,label);
      else if(!clip.startsWith('screw')||i===0||i===intervals)assert.ok(floor<.012,label);
      peak=Math.max(peak,floor);
      if(floor<.008){left=Math.min(left,x);right=Math.max(right,x);}
    }
    if(clip.startsWith('screw'))assert.ok(peak>.10&&peak<.26,'옆구르기 체공 '+peak);
    if(['walk','sideLeft','sideRight','reverse','guardwalk'].includes(clip)){
      assert.ok(left<-.08&&right>.08,'양발이 번갈아 지면을 지지해야 한다');
    }
  });
}
