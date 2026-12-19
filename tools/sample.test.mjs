import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {Box3,AnimationMixer,Texture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Player,maxRadius} from '../src/movement.js';
import {elevationTier,elevations} from '../src/animation.js';
import {pikachu,pose} from '../src/pikachu.js';

const directions=['S','SD','D','DW','W','WA','A','AS'].map(s=>new Set([...s].map(c=>'Key'+c)));
const dt=1/60;
test('8방향의 모든 전환과 카메라 상대각, 즉시 정지',()=>{
  for(const camera of [0,-1.237,Math.PI,.24]) for(const from of directions) for(const [i,to] of directions.entries()){
    const p=new Player();
    p.advance(dt,from,camera);
    const at=p.position.clone();
    p.advance(dt,to,camera);
    const delta=p.position.clone().sub(at);
    assert.ok(Math.abs(delta.length()-2.55*dt)<1e-8);
    const expected=camera+i*Math.PI/4;
    assert.ok(Math.cos(p.yaw-expected)>.9999999);
    assert.ok(Math.cos(Math.atan2(delta.x,delta.z)-expected)>.9999999);
    const last=p.position.clone(), angle=p.yaw;
    p.advance(dt,new Set(),camera);
    assert.equal(p.yaw,angle);
    assert.ok(p.position.equals(last));
  }
});
test('느린 프레임을 포함해 네 발 이동, 두 발 정지, 필드 경계와 복귀',()=>{
  for(const hz of [20,30,60,120]){
    const p=new Player();
    for(let i=0;i<Math.ceil(hz*.14);i++)p.advance(1/hz,directions[3],0);
    assert.equal(p.speed,1);
    for(let i=0;i<Math.ceil(hz*.19);i++)p.advance(1/hz,new Set(),0);
    assert.equal(p.speed,0);
    for(let i=0;i<hz*3;i++)p.advance(1/hz,new Set(['KeyD','ShiftLeft']),0);
    assert.ok(Math.abs(p.position.length()-maxRadius)<1e-7);
    p.advance(1/hz,directions[6],0);
    assert.ok(p.position.x<maxRadius);
    p.dodge();
    for(let i=0;i<hz;i++)p.advance(1/hz,new Set(),0);
    assert.ok(p.position.length()<maxRadius && p.roll===0);
  }
});
test('네 발 보행 중 대각선 접지와 일어설 때 지면 관통 검사',()=>{
  const {root,joints}=pikachu();
  const low=n=>new Box3().setFromObject(joints[n],true).min.y;
  for(let k=0;k<=10;k++) for(let i=0;i<32;i++){
    pose(joints,1.5,k/10,2*Math.PI*i/32);
    root.updateMatrixWorld();
    assert.ok(low('Roll')>-.003);
    if(k===10){
      const support=i<16?['ArmL','FootR']:['ArmR','FootL'];
      for(const leg of support)assert.ok(low(leg)<.018,leg+' '+i+' '+low(leg));
    } else if(k===0) {
      assert.ok(low('FootL')<.001&&low('FootR')<.001&&low('ArmL')>.45&&low('ArmR')>.45);
    }
  }
});
test('단일 실행 파일과 내보낸 GLB를 다시 불러와 동작 확인',async()=>{
  const html=await readFile('index.html','utf8');
  assert.ok(!/<script[^>]+src=|<link[^>]+href=|<img[^>]+src=/.test(html));
  const {bin}=await import('./model.mjs');
  const {scene,animations}=await new GLTFLoader().parseAsync(bin,'');
  const mixer=new AnimationMixer(scene);
  assert.deepEqual(animations.map(a=>a.name),['Idle','Cheer','Run','Dodge','Spark']);
  for(const clip of animations) {
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration*.5);
    scene.updateMatrixWorld();
    const arm=scene.getObjectByName('ArmL');
    const height=new Box3().setFromObject(arm,true).min.y;
    if(clip.name==='Idle')assert.ok(height>.45);
    if(clip.name==='Run')assert.ok(height<.18);
    if(clip.name==='Cheer')assert.ok(scene.getObjectByName('Laugh').scale.x>.99);
  }
});
test('기본 피카츄 GLB의 보폭과 제자리 구르기가 플레이어 이동에 맞는다',async()=>{
  const data=await readFile('models/pikachu.glb');
  const html=await readFile('index.html','utf8');
  assert.ok(html.includes(data.toString('base64')),'단일 HTML에 최신 모델을 포함해야 합니다');
  // Node has no image decoder. Exercise the same skinned mesh and tracks as the browser.
  const loader=new GLTFLoader().register(()=>({name:'test-texture',loadTexture:async()=>new Texture()}));
  const {scene,animations}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  const body=scene.getObjectByName('Pikachu');
  assert.equal(body.skeleton.bones.length,19);
  assert.deepEqual(animations.map(a=>a.name),['Idle','Walk','Run','Roll','Roll_InPlace']);
  const clips=Object.fromEntries(animations.map(a=>[a.name,a]));
  const player=new Player();
  for(let i=0;i<30;i++)player.advance(clips.Run.duration/30,directions[0],0);
  assert.ok(Math.abs(player.position.z-1.16)<1e-6 && Math.cos(player.step)>.99999);
  player.dodge();
  assert.equal(player.rollStartSpeed,1);
  player.reset();
  player.dodge();
  assert.equal(player.rollStartSpeed,0);
  const mixer=new AnimationMixer(scene),root=scene.getObjectByName('Root');
  const point=new Vector3(),indices=body.geometry.attributes.skinIndex;
  const joints=body.skeleton.bones.map(bone=>bone.name.replace('.',''));
  mixer.clipAction(clips.Run).play();
  for(const [phase,front,rear] of [[0,'PawR','FootL'],[.5,'PawL','FootR']]){
    mixer.setTime(clips.Run.duration*phase);
    scene.updateMatrixWorld(true);
    const floor=new Map();
    for(let i=0;i<indices.count;i++){
      const joint=joints[indices.getX(i)];
      if(!/^(Paw|Foot)/.test(joint))continue;
      const y=body.getVertexPosition(i,point).y;
      floor.set(joint,Math.min(y,floor.get(joint)??Infinity));
    }
    assert.equal(floor.size,4);
    for(const [joint,y] of floor){
      const planted=joint===front||joint===rear;
      assert.ok(planted?Math.abs(y)<.004:y>.04,`${phase}주기 ${joint} 접지 높이 ${y}`);
    }
  }
  mixer.stopAllAction();
  const roll=clips.Roll_InPlace;
  assert.ok(Math.abs(roll.duration-.465)<1e-6);
  mixer.clipAction(roll).play();
  for(let i=0;i<30;i++){
    player.advance(roll.duration/30,new Set(),0);
    mixer.setTime(player.roll*roll.duration);
    assert.ok(Math.abs(root.position.z)<1e-6,'클립이 게임의 전진 거리를 중복 적용함');
    if(i===14){
      assert.ok(root.position.y>.2);
      assert.ok(scene.getObjectByName('Pivot').quaternion.x>.98);
    }
  }
  assert.equal(player.roll,0);
  assert.ok(Math.abs(player.position.z-2.6)<.001);
  assert.ok(Math.abs(root.position.y)<1e-6);
});
test('4단계 고도(-30°, 0°, +30°, +60°) 전환 및 경계 히스테리시스',()=>{
  const rad=d=>d*Math.PI/180;
  assert.deepEqual(elevations,[-30,0,30,60]);
  assert.equal(elevationTier(rad(-30),1),0);
  assert.equal(elevationTier(rad(0),1),1);
  assert.equal(elevationTier(rad(30),1),2);
  assert.equal(elevationTier(rad(60),1),3);
  // 경계값(15°) ±2.5° 이내 미세 흔들림에서는 기존 단계가 유지되어야 한다.
  assert.equal(elevationTier(rad(16.5),1),1);
  assert.equal(elevationTier(rad(18),1),2);
  assert.equal(elevationTier(rad(13.5),2),2);
  assert.equal(elevationTier(rad(12),2),1);
  assert.equal(elevationTier(rad(-16.5),1),1);
  assert.equal(elevationTier(rad(-18),1),0);
  assert.equal(elevationTier(rad(-13.5),0),0);
  assert.equal(elevationTier(rad(-12),0),1);
});
