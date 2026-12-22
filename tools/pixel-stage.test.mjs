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
  const draw=fn=>{
    stage.begin();
    fn();
    stage.end();
    return scene.children[0].material.uniforms.ink.value.image.data.slice();
  };
  return {player,scene,stage,camera,canvas,draw};
}
const lit=buf=>buf.filter((v,i)=>i%4===3&&v>0).length;

test('하이드로펌프는 깨진 배리어 위치를 남기고 맞은 몸 앞에만 물살을 겹친다',()=>{
  const {player,stage,draw}=setup();
  const boss=new Blastoise(player.position),w=boss.water;
  boss.position.set(0,0,-6.25);
  w.clock.openWithHydro=true;
  player.combat.targets.push(boss);
  player.combat.energy=20;
  const render=()=>draw(()=>{
    const foot=stage.project(boss.position,0);
    hydroEffects(stage,w,foot,1,0,1,player,false,{sockets:()=>Array(6).fill(stage.project(boss.position,1.5))});
  });
  w.advance(player,3.2);
  player.startGuard(0);
  w.advance(player,.55);
  assert.equal(w.outcome,'hit');
  assert.ok(!player.guarding&&w.pumpHit.shield);
  const origin=player.position.clone();
  player.position.z+=.65;
  assert.deepEqual(w.pumpHit.shield.position,origin);
  w.advance(player,.34);
  const front=render();
  const alpha=h=>{
    const {x,y}=stage.project(player.position,h);
    return front[4*(y*stage.p.w+x)+3];
  };
  assert.ok(alpha(.1)>80);
  assert.equal(alpha(.98),0);
  player.position.x+=2;
  assert.equal(lit(render()),0);
  w.reset();
  assert.equal(w.pumpHit,null);
});

test('거북왕 착지 때 균열·파편·물보라·섬광은 캐릭터 뒤에만 그려지고 다음 프레임에 사라진다',()=>{
  const {scene,stage,player,draw,canvas}=setup();
  const boss=new Blastoise(player.position),w=boss.water;
  boss.position.set(0,0,-2);
  w.clock.openWithShell=true;
  w.advance(player,6.8);
  const [front,floor]=scene.children;
  const ink=()=>floor.material.uniforms.ink.value.image;
  const drawImpact=()=>shellEffects(stage,w,0,1,origin=>Array(5).fill(origin));
  assert.equal(lit(draw(drawImpact)),0);
  assert.ok(floor.visible&&!floor.material.transparent&&floor.renderOrder<4&&front.renderOrder>4);
  assert.ok(lit(ink().data)>0);
  canvas.height=156;
  assert.equal(lit(draw(drawImpact)),0);
  assert.equal(ink().height,156);
  assert.ok(lit(ink().data)>0);
  draw(()=>{});
  assert.ok(!floor.visible);
  draw(()=>stage.ground.dot(1,1,0xffffffff));
  assert.equal(lit(ink().data),1);
});

test('PixelFX 화면은 정수 격자와 최근접 샘플링을 쓰며 크기 변경과 빈 프레임 뒤에 잔여물이 없다',()=>{
  const {stage,canvas,scene,draw}=setup();
  const ink=draw(()=>stage.p.dot(12,12,0xffffffff));
  assert.equal(lit(ink),1);
  const surface=scene.children[0].material.uniforms.ink;
  assert.equal(surface.value.magFilter,NearestFilter);
  assert.equal(surface.value.image.height,240);
  canvas.height=144;canvas.width=286;
  assert.equal(lit(draw(()=>{})),0);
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
