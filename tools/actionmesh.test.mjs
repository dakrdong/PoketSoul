import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {DataTexture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Player} from '../src/movement.js';
import {Opponent} from '../src/combat.js';
import {Blastoise} from '../src/boss.js';
import {BlastoiseHero} from '../src/blastoise-play.js';
import {WORLD_SUN_DIR,snapCameraAngle,createPoseTicker} from '../src/world3d.js';
import {createScarecrow3D} from '../src/scarecrow3d.js';
import {Scene} from 'three';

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

const expectedBlastoiseClips=[
  'idle','walk','barrage_march','barrage_shoulder','hammer_slam',
  'water_twin','water_drawback','hydro_pump','surf_slam_burst',
  'iron_guard','iron_bash_slap',
  'boxing_jab','boxing_cross','boxing_roll','boxing_low_tail','boxing_spin_combo',
  'stun',
  'shell_01_sweep_retract','shell_02_belly_spin','shell_03_inverted_ascent','shell_04_dive_slam'
];

test('거북왕 ActionMeshV2 게임용 GLB가 21종 모션, 192본 스켈레톤, 타이밍 메타를 포함하고 index.html에 번들된다',async()=>{
  const data=await readFile('models/blastoise-actionmesh-game.glb');
  assert.ok(data.byteLength<10_000_000,`거북왕 게임용 GLB가 너무 큼: ${data.byteLength}`);
  const loader=new GLTFLoader().register(()=>({
    name:'noop-jpeg',
    async loadTexture(){return new DataTexture(new Uint8Array([100,150,210,255]),1,1);}
  }));
  const {scene,animations,parser}=await loader.parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.length),''
  );
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  assert.ok(mesh && mesh.isSkinnedMesh);
  assert.equal(mesh.skeleton.bones.length,193); // 1 root + 192 ARAP joints
  assert.ok(mesh.geometry.index.count/3>=20000 && mesh.geometry.index.count/3<=25000);
  const names=animations.map(a=>a.name);
  assert.deepEqual(names,expectedBlastoiseClips);
  const extras=parser.json.extras;
  assert.ok(extras?.clips && extras?.bounds);
  assert.ok(Math.abs(extras.bounds.min[1])<0.01,'거북왕 발바닥 y=0 정렬 필요');
  assert.ok(extras.bounds.max[1]>0.95 && extras.bounds.max[1]<1.05,'거북왕 정규화 신장 1.0 확인');
  for(const cname of expectedBlastoiseClips){
    const m=extras.clips[cname];
    assert.ok(m && m.frames>=10 && m.duration>0,`${cname} 메타 누락`);
  }
  const html=await readFile('index.html','utf8');
  assert.ok(!/<script[^>]+src=|<link[^>]+href=|<img[^>]+src=/.test(html),'단일 HTML 무결성');
  assert.ok(html.includes(data.subarray(0,256).toString('base64').slice(0,120)),'index.html에 거북왕 ActionMesh 게임 GLB 포함 필요');
});

test('거북왕 직접 플레이 모드(BlastoiseHero)가 권투 4연타, 강타·어깨, 철벽·반격, 물대포·하이드로·파도·껍질 필살기와 타격을 처리한다',()=>{
  const p=new Player();
  const dummy=new Opponent(0,-3.0,0);
  p.combat.targets.push(dummy);
  const hero=new BlastoiseHero(p);
  const step=(sec,keys=new Set())=>{for(let i=0;i<Math.round(sec*60);i++)hero.advance(1/60,keys,0);};

  // 1. Boxing 1 -> 2 combo chain hits sparring dummy
  hero.lightAttack(new Set(),0);
  assert.equal(hero.pose(0).clip,'boxing_jab');
  step(.35);
  assert.ok(dummy.hp<dummy.maxHp,'1타 잽 명중');
  hero.lightAttack(new Set(),0); // buffer 2nd hit
  step(.35);
  assert.equal(hero.pose(0).clip,'boxing_cross');
  step(.70);

  // 2. Iron guard activates steel glint & counters into iron_bash_slap
  hero.startGuard(0);
  step(.45);
  assert.equal(hero.pose(0).clip,'iron_guard');
  assert.ok(hero.steel>=0,'철벽 방어 시 강철 셰이더 활성화');
  hero.lightAttack(new Set(),0);
  assert.equal(hero.pose(0).clip,'iron_bash_slap');
  step(1.50);

  // 3. Water twin (tap) vs drawback (hold >= 0.22s)
  hero.startWater();
  step(.08);
  hero.releaseWater(new Set(),0);
  assert.equal(hero.pose(0).clip,'water_twin');
  step(1.0);
  hero.startWater();
  step(.28);
  hero.releaseWater(new Set(),0);
  assert.equal(hero.pose(0).clip,'water_drawback');
  step(1.3);

  // 4. Full 4-phase Shell Special lifts Blastoise airborne and slams down
  p.position.set(0,0,0);
  dummy.position.set(0,-2.6,0);
  const hpBefore=dummy.hp;
  hero.triggerSkill('shell',new Set(),0);
  assert.equal(hero.pose(0).clip,'shell_01_sweep_retract');
  step(1.20);
  assert.equal(hero.pose(0).clip,'shell_02_belly_spin');
  step(1.25);
  assert.equal(hero.pose(0).clip,'shell_03_inverted_ascent');
  assert.ok(p.height>1.5,'껍질 상승 구간 공중 체공 확인');
  step(1.20);
  assert.equal(hero.pose(0).clip,'shell_04_dive_slam');
  step(.90);
  assert.equal(p.height,0);
  assert.ok(dummy.hp<hpBefore-100,'껍질 필살기 다단 히트 + 착지 강타 대미지 확인');
});

test('통합 3D 월드 광원 방향과 3D 허수아비 모델이 정상 구성되고 피격·기절 반응을 처리한다',()=>{
  assert.ok(Math.abs(WORLD_SUN_DIR.length()-1)<1e-5,'정규화된 3D 태양 벡터');
  const scene=new Scene();
  const registered=[];
  const mockWorld={sunDir:WORLD_SUN_DIR,registerOutlined:(obj,s)=>registered.push({obj,s})};
  const sc=createScarecrow3D(scene,mockWorld,{toon:true});
  assert.equal(registered.length,1);
  assert.equal(sc.root.visible,false);
  const target=new Opponent(0,-3,Math.PI);
  sc.update(target,.5);
  assert.equal(sc.root.visible,true);
  assert.equal(sc.root.position.z,-3);
  target.receive(30,0,0);
  sc.update(target,.6);
  assert.ok(sc.root.children[0].rotation.x!==0||sc.root.children[0].rotation.z!==0,'3D 허수아비 피격 반동 회전');
  sc.update(null,.7);
  assert.equal(sc.root.visible,false);
});

test('초당 프레임(createPoseTicker)과 5도 간격 각도 끊기(snapCameraAngle) 옵션이 정확히 동작한다',()=>{
  // 1. Angle snapping: 0 deg = continuous, 5/15/45 deg = camera-relative discrete steps
  const az=.3;
  assert.equal(snapCameraAngle(1.234,az,0),1.234);
  const s5=snapCameraAngle(az+7.2*Math.PI/180,az,5);
  assert.ok(Math.abs((s5-az)*180/Math.PI-5)<1e-6,'7.2도 -> 5도 스냅');
  const s45=snapCameraAngle(az+60*Math.PI/180,az,45);
  assert.ok(Math.abs((s45-az)*180/Math.PI-45)<1e-6,'60도 -> 45도(8방향) 스냅');

  // 2. Stepped cel FPS ticker: 12 fps fires once per 1/12s beat, immediately on clip change, and always at 60 fps
  const tick=createPoseTicker();
  assert.equal(tick(0.00,12,'run'),true);
  assert.equal(tick(0.04,12,'run'),false); // same 12fps slot
  assert.equal(tick(0.09,12,'run'),true);  // next 12fps slot
  assert.equal(tick(0.10,12,'atk1'),true); // clip change fires immediately
  assert.equal(tick(0.11,60,'atk1'),true); // 60fps always smooth
  assert.equal(tick(0.115,60,'atk1'),true);
});
