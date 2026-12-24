import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {DataTexture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';

const expectedClips=[
  'idle','crouchDown','tired','walk','reverse','run','sideLeft','sideRight',
  'roll','screwLeft','screwRight','backstep','guard','guardLoop','guardwalk',
  'charge','chargeLoop','parry','reflect',
  'atk1','atk2','atk3','atk4','atk5',
  'heavy1','heavy2','heavy3','heavy4','heavy5',
  'power1','power2','power3','hit','hitHard','down','drink'
];

test('ActionMeshV2 게임용 GLB가 33종(+전환 3종) 모션, 192본 스켈레톤, 타이밍 메타를 포함하고 index.html에 번들된다',async()=>{
  const data=await readFile('models/pikachu-actionmesh-game.glb');
  assert.ok(data.byteLength<10_000_000,`게임용 GLB가 너무 큼: ${data.byteLength}`);
  const loader=new GLTFLoader().register(()=>({
    name:'noop-jpeg',
    async loadTexture(){return new DataTexture(new Uint8Array([255,255,0,255]),1,1);}
  }));
  const {scene,animations,parser}=await loader.parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.length),''
  );
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  assert.ok(mesh && mesh.isSkinnedMesh);
  assert.equal(mesh.skeleton.bones.length,193); // 1 root + 192 ARAP joints
  assert.equal(mesh.geometry.index.count/3,24000);
  const names=animations.map(a=>a.name);
  assert.deepEqual(names,expectedClips);
  const extras=parser.json.extras;
  assert.ok(extras?.clips && extras?.bounds);
  assert.ok(Math.abs(extras.bounds.min[1])<0.01,'발바닥 기준 y=0 정렬 필요');
  for(const cname of expectedClips){
    const m=extras.clips[cname];
    assert.ok(m && m.frames>=6 && m.duration>0,`${cname} 메타 누락`);
    if(/^(atk|heavy|power)[1-5]$/.test(cname)){
      assert.ok(m.impactPhase>0.05 && m.impactPhase<0.95,`${cname} impactPhase 범위 오류`);
    }
  }
  const html=await readFile('index.html','utf8');
  assert.ok(!/<script[^>]+src=|<link[^>]+href=|<img[^>]+src=/.test(html),'단일 HTML 무결성');
  assert.ok(html.includes(data.subarray(0,256).toString('base64').slice(0,120)),'index.html에 ActionMesh 게임 GLB 포함 필요');
});

test('lockStrafe 모드에서는 락온 시에만 걷기가 대상을 바라보고, 미락온 걷기는 이동 방향을 바라본다',()=>{
  const p=new Player(undefined,{strafe:true,faceSprint:true,lockStrafe:true});
  const boss=new Blastoise(p.position);
  p.combat.targets.push(boss);

  // 1. Unlocked walk faces travel direction in all 4 cardinal directions
  for(const [code,expectedYaw] of [['KeyW',Math.PI],['KeyD',Math.PI/2],['KeyA',-Math.PI/2],['KeyS',0]]){
    p.advance(1/30,new Set([code]),0);
    assert.ok(Math.cos(p.yaw-expectedYaw)>.9999,`unlocked ${code} yaw mismatch: ${p.yaw}`);
    assert.equal(p.gaitSide,0);
    assert.equal(p.gaitForward,1);
  }

  // 2. Locked-on walk faces boss/camera forward (az + PI) and strafes/backpedals
  p.lockTarget=boss;
  p.advance(1/30,new Set(['KeyD']),0);
  assert.ok(Math.cos(p.yaw-Math.PI)>.9999,'locked KeyD should face forward');
  assert.equal(p.gaitSide,-1);
  p.advance(1/30,new Set(['KeyA']),0);
  assert.ok(Math.cos(p.yaw-Math.PI)>.9999,'locked KeyA should face forward');
  assert.equal(p.gaitSide,1);
  p.advance(1/30,new Set(['KeyS']),0);
  assert.ok(Math.cos(p.yaw-Math.PI)>.9999,'locked KeyS should face forward');
  assert.equal(p.gaitForward,-1);

  // 3. Locked-on sprint still faces travel direction
  p.advance(1/30,new Set(['KeyD','ShiftLeft']),0);
  assert.equal(p.runningForward,true);
  assert.ok(Math.cos(p.yaw-Math.PI/2)>.9999,'locked sprint KeyD should face right');

  // 4. Unlocking returns walk immediately to travel direction
  p.lockTarget=null;
  p.advance(1/30,new Set(['KeyA']),0);
  assert.ok(Math.cos(p.yaw+Math.PI/2)>.9999,'after unlock KeyA should face left');
  assert.equal(p.gaitSide,0);
});
