import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DataTexture,Vector3,Vector4,Group} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bindGiant,poseGiant} from '../src/gmax-rig.js';
import {createPosePlayer} from '../src/actionmesh-playback.js';
import {fitJaw,fitMuzzle} from '../src/jaw-rig.js';
import {express} from '../src/expression.js';
import {prepareSockets} from '../src/shell-sockets.js';
import {trackPunch} from '../src/boxing-hand.js';
import {phrase,landHero} from '../src/pose-weight.js';

async function load(name){
  const bytes=await readFile('models/'+name+'-game.glb');
  const loader=new GLTFLoader().register(()=>({name:'geometry-only',async loadTexture(){return new DataTexture();}}));
  const {scene,animations,parser}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const mesh=scene.getObjectByProperty('isMesh',true);
  mesh.material.userData.extra={uFace:{value:new Vector4()},uStream:{value:0}};
  return {scene,mesh,animations,clips:parser.json.extras?.clips};
}
function prepare({scene,mesh,animations}){
  createPosePlayer(scene,mesh,animations,{}).applyPose({clip:'shell_02_belly_spin',u:0},0);
  prepareSockets(mesh);
  mesh.skeleton.pose();
}
for(const big of [false,true])test((big?'거다이맥스':'일반')+'의 턱과 입 안쪽이 연결되고 물줄기가 발사 중 입을 따라감',async()=>{
  const rig=await load('blastoise-actionmesh');
  prepare(rig);
  const src=big&&await load('blastoise-gmax');
  const m=big?bindGiant(src.mesh.geometry,rig.mesh,src.mesh.material):rig.mesh;
  const group=new Group();group.add(rig.scene);
  const hand=trackPunch(rig.mesh,group,null);
  const g=m.geometry,n=g.attributes.position.count,fold=g.morphAttributes.position[0].array.slice();
  m.userData.lip=fitJaw(m,big);
  assert.deepEqual(g.morphAttributes.position[0].array.slice(0,n*3),fold);
  const {position,skinIndex,skinWeight,throat}=g.attributes;
  let hi=-1,lo=-1,d=1;
  for(let i=n;i<position.count;i++){
    let sum=0;
    for(let j=0;j<4;j++){
      assert.ok(skinIndex.getComponent(i,j)<m.skeleton.bones.length);
      sum+=skinWeight.getComponent(i,j);
    }
    assert.ok(Math.abs(sum-1)<1e-5);
    const dist=Math.abs(position.getX(i));
    if(throat.getX(i)===0&&position.getZ(i)>(big?.362:.408)&&dist<d){
      d=dist;hi=i;lo=i+1;
    }
  }
  assert.ok(hi>=n&&throat.getX(lo)===-1);
  const gap=()=>m.getVertexPosition(hi,new Vector3()).distanceTo(m.getVertexPosition(lo,new Vector3()));
  group.updateMatrixWorld(true);assert.ok(gap()<1e-5);
  const pose={clip:'hydro_pump',u:.53};
  const w={clock:{time:5,move:{id:'deluge',impact:5,deluge:{stop:8}}},flood:{}};
  phrase(pose,rig.clips.hydro_pump,w);
  const playback=createPosePlayer(rig.scene,rig.mesh,rig.animations,{});
  let prev;
  for(const t of [5,5.8,7.96]){
    w.clock.time=t;pose.u=.53+.025*Math.sin(t*13);
    if(big)poseGiant(m,w,pose,t);else playback.applyPose(pose,t);
    express(m,pose,t,w);
    group.rotation.y=t-5;group.position.set(1,.1,-4);
    hand.update(pose,t,big?m:null);
    assert.ok(gap()>.045);
    const local=m.worldToLocal(hand.mouth.clone());
    assert.ok(local.y<m.getVertexPosition(hi,new Vector3()).y);
    assert.ok(local.y>m.getVertexPosition(lo,new Vector3()).y);
    if(prev)assert.ok(hand.mouth.distanceTo(prev)>.11);
    prev=hand.mouth.clone();
  }
  m.morphTargetInfluences[0]=1;
  express(m,pose,7.96,w);
  assert.deepEqual(m.morphTargetInfluences,[1,0,0]);
  assert.ok(gap()<1e-6);
});
for(const boss of [false,true])test((boss?'거북왕':'피카츄')+' 모든 원본 클립에 연기 보정을 더해도 유효한 자세 유지',async ctx=>{
  const {scene,mesh,animations,clips}=await load(boss?'blastoise-actionmesh':'pikachu-actionmesh');
  if(boss){
    prepare({scene,mesh,animations});
    mesh.userData.lip=fitJaw(mesh);
  }else fitMuzzle(mesh);
  const root=new Group();root.add(scene);
  const actor=createPosePlayer(scene,mesh,animations,{});
  const v=new Vector3();
  let t=0;
  for(const {name} of animations)for(let i=0;i<=24;i++){
    const pose={clip:name,u:i/24,blend:0};
    phrase(pose,clips[name]);
    t+=.05;
    actor.applyPose(pose,t);
    express(mesh,pose,t);
    assert.ok(mesh.morphTargetInfluences.every(a=>a>=0&&a<=1),name);
    for(const b of mesh.skeleton.bones){
      assert.ok(b.position.length()<2&&Math.abs(b.quaternion.length()-1)<.002,name);
    }
    root.position.setScalar(0);root.rotation.set(0,0,0);
    if(name==='down'||name==='hitHard')landHero(root,mesh,0,pose);
    root.updateMatrixWorld(true);
    let low=Infinity,trunk=Infinity;
    const p=mesh.geometry.attributes.position;
    for(let j=0;j<p.count;j+=9){
      mesh.getVertexPosition(j,v).applyMatrix4(mesh.matrixWorld);
      low=Math.min(low,v.y);
      if(p.getZ(j)>-.30&&p.getY(j)<.7)trunk=Math.min(trunk,v.y);
      assert.ok(v.length()<2,name+' '+i);
    }
    if(name==='down'&&i>=17)assert.ok(trunk-low<.065,'꼬리로 버티는 자세 '+i+' '+(trunk-low));
    if(name==='down'||name==='hitHard')assert.ok(low>=-.026&&low<.09,name+' '+i+' '+low);
  }
  ctx.diagnostic(animations.length+'개 동작 × 25개 시점');
});

test('쓰러진 동안 눈을 감고 땅을 짚고 다시 설 때 눈을 뜬다',()=>{
  const face=new Vector4(),mesh={
    material:{userData:{extra:{uFace:{value:face},uStream:{value:0}}}},
    userData:{},morphTargetInfluences:[0,0]
  };
  for(const k of [.52,.68,.73]){
    express(mesh,{clip:'down',u:1,fallTime:k},1);
    assert.equal(face.y,0);
  }
  express(mesh,{clip:'down',u:.08,fallTime:.96},1.6);
  assert.equal(face.y,1);
  express(mesh,{clip:'idle',u:0},2,null,.015);
  assert.equal(face.y,0);
  assert.ok(mesh.morphTargetInfluences[0]>.5&&face.z>.9);
});
