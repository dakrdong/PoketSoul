import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {Box3,AnimationMixer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ATK_SPEC,Player,maxRadius,modelStrides} from '../src/movement.js';
import {pilot} from '../src/attacks.js';
import {Opponent} from '../src/combat.js';
import {animation,cameraFloor,elevationTier,elevations,facing,modelElevations,modelPitchDegrees,orbitPitch} from '../src/animation.js';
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
test('느린 프레임을 포함해 이동, 정지, 필드 경계와 복귀',()=>{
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
test('걷기에서 가속과 감속을 거쳐 구를 때 시작 보행을 유지한다',()=>{
  const p=new Player(modelStrides),walk=new Set(['KeyD']),run=new Set(['KeyD','ShiftLeft']);
  for(let i=0;i<15;i++)p.advance(dt,walk,0);
  assert.equal(p.runBlend,0);
  assert.equal(p.speed,1);
  p.advance(dt,run,0);
  assert.ok(p.runBlend>0 && p.runBlend<1);
  for(let i=0;i<10;i++)p.advance(dt,run,0);
  assert.equal(p.runBlend,1);
  for(let i=0;i<10;i++)p.advance(dt,walk,0);
  assert.equal(p.runBlend,0);
  p.dodge();
  p.advance(dt,run,0);
  assert.equal(p.runBlend,0);
  assert.equal(p.rollStartSpeed,1);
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
test('1·2타는 명중할 때만 멈추고 그동안 받은 연속 입력을 한 번만 처리한다',()=>{
  const keys=new Set();
  for(const distance of [1.65,6]){
    const player=new Player(modelStrides),target=new Opponent(0,distance,Math.PI);
    player.combat.targets.push(target);
    player.lightAttack(keys,0);
    for(const [name,stop,next] of [['atk1',.024,'atk2'],['atk2',.032,'atk3']]){
      const track=pilot[name],duration=track.duration/1000;
      player.advance((track.impact-player.atkT)*duration+.001,keys,0);
      const pause=distance===6?0:stop-.001;
      assert.ok(Math.abs(player.hitStop-pause)<1e-6);
      if(pause)assert.equal(player.atkT,track.impact);
      player.lightAttack(keys,0);
      const link=ATK_SPEC[name].cancelAt;
      player.advance((link-player.atkT)*duration+pause+.001,keys,0);
      assert.equal(player.atk,next);
      assert.ok(Math.abs(player.atkT*pilot[next].duration-1)<1e-6);
    }
    assert.equal(target.hits,distance===6?0:2);
    assert.equal(target.totalDamage,distance===6?0:22);
  }
});
test('카메라 상대 8방향과 15도 고도는 경계에서 흔들리지 않는다',()=>{
  const rad=d=>d*Math.PI/180;
  const player=new Player();
  const seen=new Set();
  for(let d=-720;d<=720;d++){
    const az=.39;
    player.yaw=az+rad(d);
    const dir=animation(player,0,az,false).dir;
    assert.ok(Math.cos(rad(d-dir*45))>=Math.cos(rad(22.5))-1e-10);
    seen.add(dir);
  }
  assert.deepEqual([...seen].sort(),[0,1,2,3,4,5,6,7]);
  for(const [deg,prev,want] of [[23,0,0],[24,0,1],[22,1,1],[21,1,0],[-24,0,7],[-22,7,7],[-21,7,0]]){
    assert.equal(facing(rad(deg),0,prev),want);
  }
  assert.deepEqual(modelElevations,[0,15,30,45,60]);
  for(let deg=-30;deg<=90;deg++){
    assert.equal(modelPitchDegrees(rad(deg)),Math.max(0,Math.min(60,Math.round(deg/15)*15)));
  }
  for(const [deg,prev,want] of [[8,0,0],[9,0,15],[7,15,15],[6,15,0],[60,0,60],[-15,60,0]]){
    assert.equal(modelPitchDegrees(rad(deg),prev),want);
  }
});
test('지면 시점에서 확대하거나 달려도 발 기준이 수평으로 유지된다',()=>{
  for(const eyeY of [.97,.834,.374])for(const distance of [3.65,6.32,12.5,24]){
    let lastY=eyeY;
    for(let deg=0;deg>=-30;deg--){
      const angle=orbitPitch(deg*Math.PI/180,eyeY,distance);
      const cameraY=eyeY+distance*Math.sin(angle);
      assert.ok(cameraY>=cameraFloor-1e-9 && cameraY<=lastY+1e-9);
      if(deg<=-15)assert.ok(Math.abs(cameraY-cameraFloor)<1e-9);
      assert.equal(modelPitchDegrees(angle),0);
      lastY=cameraY;
    }
    assert.equal(orbitPitch(Math.PI/4,eyeY,distance),Math.PI/4);
  }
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
