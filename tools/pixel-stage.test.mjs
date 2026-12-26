import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,NearestFilter,Vector3} from 'three';
import {pixelStage,echoTexture} from '../src/pixel-stage.js';
import {electricFX} from '../src/electric.js';
import {particles,attackTrails} from '../src/fx.js';
import {orbEffects} from '../src/orb-fx.js';
import {barrierEffect} from '../src/guard.js';
import {Player} from '../src/movement.js';
import {pilot} from '../src/attacks.js';
import {shellEffects} from '../src/shell-fx.js';
import {hydroEffects} from '../src/hydro-fx.js';
import {Blastoise} from '../src/boss.js';

function setup(){
  const scene=new Scene(),camera=new PerspectiveCamera(35,1.6,.08,155);
  camera.position.set(0,2.5,7);
  camera.lookAt(0,.75,0);
  camera.updateMatrixWorld();
  const canvas={width:576,height:360},stage=pixelStage(scene,canvas,camera);
  const player=new Player(undefined,{strafe:true});
  const draw=(fn,...actors)=>{
    stage.begin(...actors);
    fn();
    stage.end();
    // Everything on screen, the floor pass beneath the pass over the boss.
    const [floor,above]=scene.children.filter(m=>m.renderOrder===2||m.renderOrder===3.75)
      .map(m=>m.visible?m.material.uniforms.ink.value.image.data:null);
    return Uint8Array.from({length:4*stage.width*stage.height},(_,i)=>{
      const a=i|3;
      return above?.[a]?above[i]:floor?.[i]??0;
    });
  };
  return {player,scene,stage,camera,canvas,draw};
}
const lit=buf=>buf.filter((v,i)=>i%4===3&&v>0).length;

test('하이드로펌프는 깨진 배리어 위치를 남기고 맞은 몸 아래층에만 물살을 그린다',()=>{
  const {player,stage,draw,scene}=setup();
  const boss=new Blastoise(player.position),w=boss.water;
  boss.position.set(0,0,-6.25);
  w.clock.openWithHydro=true;
  player.combat.targets.push(boss);
  player.combat.energy=20;
  const render=()=>draw(()=>{
    const foot=stage.project(boss.position,0);
    hydroEffects(stage,w,foot,1,0,1,player,false,{sockets:()=>Array(6).fill(stage.project(boss.position,1.5))});
  });
  w.advance(player,5.45);
  player.startGuard(0);
  w.advance(player,.55);
  assert.equal(w.outcome,'hit');
  assert.ok(!player.guarding&&w.pumpHit.shield);
  const origin=player.position.clone();
  player.position.z+=.65;
  assert.deepEqual(w.pumpHit.shield.position,origin);
  w.advance(player,.34);
  assert.ok(lit(render())>0);
  // The player is drawn at order 4, on top of both effect passes.
  for(const pass of scene.children)assert.ok(pass.renderOrder<4&&!pass.material.transparent);
  w.reset();
  assert.equal(w.pumpHit,null);
});

test('거북왕 착지 때 균열·파편·물보라·섬광은 캐릭터 뒤에만 그려지고 다음 프레임에 사라진다',()=>{
  const {scene,stage,player,draw,canvas}=setup();
  const boss=new Blastoise(player.position),w=boss.water;
  boss.position.set(0,0,-2);
  w.clock.openWithShell=true;
  w.advance(player,9.55);
  const [floor,above]=scene.children;
  const ink=()=>floor.material.uniforms.ink.value.image;
  const drawImpact=()=>shellEffects(stage,w,0,1,origin=>Array(5).fill(origin));
  draw(drawImpact);
  assert.ok(floor.visible&&!above.visible&&floor.renderOrder<3.5);
  assert.ok(lit(ink().data)>0);
  canvas.height=156;
  draw(drawImpact);
  assert.ok(!above.visible);
  assert.equal(ink().height,156);
  assert.ok(lit(ink().data)>0);
  draw(()=>{});
  assert.ok(!floor.visible);
  draw(()=>stage.ground.dot(1,1,0xffffffff));
  assert.equal(lit(ink().data),1);
});

test('이펙트는 거북왕 몸과의 앞뒤에 따라 층이 갈리고 어느 쪽도 플레이어 위로 올라오지 않는다',()=>{
  const {stage,scene,draw}=setup();
  const hero=new Vector3(0,0,3),boss=new Vector3(0,0,0);
  const [floor,above]=scene.children;
  const put=z=>draw(()=>stage.over(stage.project(new Vector3(0,.5,z)).depth).dot(9,9,0xffffffff),hero,boss);
  put(2);assert.ok(above.visible&&!floor.visible);
  put(5);assert.ok(above.visible&&!floor.visible);
  put(-1);assert.ok(floor.visible&&!above.visible);
  draw(()=>{},hero,boss);assert.ok(!stage.heroBehind);
  draw(()=>{},new Vector3(0,0,-2),boss);assert.ok(stage.heroBehind);
  assert.ok(floor.renderOrder<3&&above.renderOrder>3.5&&above.renderOrder<4);
});

test('PixelFX 화면은 정수 격자와 최근접 샘플링을 쓰며 크기 변경과 빈 프레임 뒤에 잔여물이 없다',()=>{
  const {stage,canvas,scene,draw}=setup();
  const ink=draw(()=>stage.stream.dot(12,12,0xffffffff));
  assert.equal(lit(ink),1);
  const surface=scene.children[1].material.uniforms.ink;
  assert.equal(surface.value.magFilter,NearestFilter);
  assert.equal(surface.value.image.height,240);
  canvas.height=144;canvas.width=286;
  assert.equal(lit(draw(()=>stage.stream.dot(1,1,0xffffffff))),1);
  assert.equal(surface.value.image.width,286);
  assert.equal(surface.value.image.height,144);
  const mask=echoTexture();
  assert.ok(lit(mask.image.data)>0);
  for(const row of [0,4]){
    const n=Array.from({length:4},(_,i)=>lit(mask.image.data.subarray((row+i)*128,(row+i+1)*128)));
    assert.deepEqual(n,[32,24,16,8]);
  }
});

test('배리어, 구체, 전기, 먼지와 타격 궤적이 픽셀을 남기고 비활성화하면 사라진다',()=>{
  const {player:p,scene,stage,camera,draw}=setup();
  const barrier=barrierEffect(scene,true),orbs=orbEffects(stage);
  p.combat.energy=25;
  p.startGuard(0);barrier(p,1);
  assert.ok(lit(scene.children.at(-1).material.map.image.data)>50);
  p.endGuard();barrier(p,2);
  assert.ok(!scene.children.at(-1).visible);
  p.orbs.shots.push({position:new Vector3(0,0,-2),velocity:new Vector3(0,0,2.45),returning:false});
  assert.ok(lit(draw(()=>orbs(p.orbs,p,1)))>10);
  const discharge=electricFX(stage);
  p.combat.charging=true;
  const bolts=draw(()=>discharge(p,true));
  assert.ok(lit(bolts)>12);
  assert.deepEqual(draw(()=>discharge(p,true)),bolts);
  assert.equal(lit(draw(()=>discharge(p,false))),0);
  p.combat.charging=false;
  p.speed=2;
  const dust=particles(stage,[],false);
  assert.ok(lit(draw(()=>dust(0,.016,p,camera)))>0);
  const slash=attackTrails(stage);
  p.atk='atk3';
  const track=pilot[p.atk],frame=track.stroke[1]-1;
  p.atkT=(track.ends[frame]-1)/track.duration;
  assert.ok(lit(draw(()=>slash({action:p.atk,frame},p,true)))>10);
  assert.equal(lit(draw(()=>slash({action:p.atk,frame},p,false))),0);
});
