import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {PatternClock,blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {ironFrame,ironArt,bellyYaw} from '../src/iron.js';
import {returnDamage} from '../src/water-cannon.js';
import {frames} from './autosprite/iron-action.mjs';

const empty=new Set();
function setup(hz=60){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water;
  boss.position.set(0,0,-1.55);
  w.clock.openWithIron=true;
  p.lockTarget=boss;
  p.combat.targets.push(boss);
  let time=0;
  function until(t){
    while(time<t-1e-9){
      const dt=Math.min(t-time,1/hz);
      p.advance(dt,empty,0);
      time+=dt;
    }
  }
  return {boss,p,w,until,trigger:()=>{until(1.85);p.lightAttack(empty,0);until(1.96);}};
}
test('근거리 보복은 회전과 철벽을 번갈아 넣고 원래 물대포 순서를 지킨다',()=>{
  const clock=new PatternClock(compileScore(blastoiseScore)),log=[];
  clock.advance(56,(e,m)=>{if(e==='tell')log.push(m.id);},2);
  assert.deepEqual(log,['twin','boxing','twin','shell','drawback','boxing',
    'twin','iron','twin','boxing','drawback','shell']);
  for(const iron of [{open:5},{slap:5.4},{unwind:0}]){
    const s=structuredClone(blastoiseScore);
    Object.assign(s.moves.iron.iron,iron);
    assert.throws(()=>compileScore(s));
  }
});
test('철벽 1.5초 동안 공격을 참거나 헛치면 두 타격 모두 나오지 않는다',()=>{
  for(const whiff of [false,true]){
    const {p,w,until}=setup();
    until(1.49);assert.equal(w.clock.phase,'turn');
    until(1.5);assert.equal(w.clock.phase,'brace');
    if(whiff){p.position.x=2;p.lightAttack(empty,0);}
    until(2.999);assert.equal(w.clock.phase,'brace');
    until(3);assert.equal(w.clock.phase,'unwind');
    until(3.54);assert.ok(ironFrame(w)>=0&&!w.incoming(p)&&!w.contacts.length);
    until(3.55);assert.equal(w.clock.move.id,'twin');
  }
});
test('철벽이 닫히는 순간부터 풀리기 직전까지만 실제로 맞은 공격을 받아낸다',()=>{
  for(const at of [1.499,1.5,2.999,3]){
    const {p,w,boss,until}=setup(30);
    until(at-.11);p.lightAttack(empty,0);until(at);
    const blocked=at>=1.5&&at<3;
    assert.equal(boss.hits,blocked?0:1);
    assert.equal(p.combat.energy,blocked?0:5);
    assert.equal(w.clock.phase==='coil',blocked);
  }
});
test('철벽이 돌아선 동안 배 양쪽은 피해와 전기를 주고 갑각 양쪽은 반격한다',()=>{
  for(const turned of [0,1.3])for(const offset of [-90,-55,0,55,90]){
    const {p,w,boss,until}=setup();
    boss.position.set(-1.55*Math.sin(turned),0,-1.55*Math.cos(turned));
    until(1.6);
    const yaw=bellyYaw(w)+offset*Math.PI/180;
    p.position.set(boss.position.x+1.55*Math.sin(yaw),0,boss.position.z+1.55*Math.cos(yaw));
    p.yaw=yaw+Math.PI;
    p.lightAttack(empty,0);until(1.8);
    const exposed=Math.abs(offset)<70;
    assert.equal(boss.hp,exposed?1990:2000);
    assert.equal(p.combat.energy,exposed?5:0);
    assert.equal(w.clock.phase,exposed?'brace':'coil');
  }
});
test('철벽의 배 쪽에서 강공격하면 할퀴기 양손이 맞고 전기는 한 번만 충전된다',()=>{
  const {p,w,boss,until}=setup();
  until(1.56);
  const yaw=bellyYaw(w);
  p.position.set(boss.position.x+1.55*Math.sin(yaw),0,boss.position.z+1.55*Math.cos(yaw));
  p.yaw=yaw+Math.PI;
  p.heavyAttack(empty,0);until(2.65);
  assert.equal(w.clock.phase,'brace');
  assert.equal(boss.hp,1970);
  assert.equal(boss.shock,20);
  assert.equal(p.combat.energy,5);
});
test('반격 시작은 손이 닿은 순간이다. 첫 타 가드 관통, 1초 뒤 손은 스태미나 20으로 막는다',()=>{
  for(const hz of [10,30,60,144]){
    const {p,boss,w,until,trigger}=setup(hz);
    trigger();
    assert.equal(w.clock.phase,'coil');
    assert.equal(p.combat.energy,0);
    assert.equal(boss.hits,0);
    p.combat.energy=22;
    until(2.35);p.startGuard(0);
    until(2.489);assert.ok(!w.incoming(p));
    until(2.49);assert.ok(w.incoming(p));
    until(2.709);assert.equal(w.contacts.length,0);
    until(2.71);assert.deepEqual(w.contacts,['hit']);
    assert.ok(!p.guarding&&w.ironShield&&p.hit);
    assert.equal(p.stamina,100);
    until(3.2);p.startGuard(0);
    until(3.71);assert.deepEqual(w.contacts,['hit','block']);
    assert.ok(p.guarding&&p.blockDelay>0);
    assert.equal(p.stamina,80);
    until(5.45);assert.equal(w.contacts.length,2);
    until(5.46);assert.equal(w.clock.move.id,'twin');
    assert.ok(!w.ironShield&&!w.ironCaught&&!w.contacts.length);
  }
});
test('두 타 모두 꼬리 또는 정면 배리어로 한 번씩 패링할 수 있다',()=>{
  for(const guard of [true,false]){
    const {p,w,boss,trigger,until}=setup();
    trigger();
    if(guard)p.combat.energy=25;
    for(const at of [2.55,3.55]){
      until(at);assert.ok(w.incoming(p));
      if(guard)p.startGuard(0);else p.dodge(empty,0);
      assert.ok(!w.incoming(p));
      until(at+.25);p.endGuard();
    }
    until(4.35);assert.deepEqual(w.contacts,['parry','parry']);
    assert.equal(boss.hits,2);
    assert.equal(boss.totalDamage,2*returnDamage);
    if(!guard)assert.equal(p.combat.energy,20);
    assert.ok(!w.ironShield);
  }
});
test('연속 할퀴기를 막아도 반격이 두 번 예약되거나 전력과 마비가 쌓이지 않는다',()=>{
  const {boss,p,w,until}=setup();
  until(1.05);p.heavyAttack(empty,0);
  until(2.06);assert.equal(w.clock.phase,'coil');
  assert.equal(boss.hits+boss.shock+p.combat.energy,0);
  until(2.61);assert.deepEqual(w.contacts,['hit']);
  boss.stun=2;
  until(3.9);assert.ok(!w.iron&&!w.contacts.length);
});
test('고정된 방향에서 옆으로 구르면 두 공격이 모두 빗나간다',()=>{
  for(const side of ['KeyA','KeyD']){
    const {p,w,boss,until,trigger}=setup();
    trigger();until(2.4);p.dodge(new Set([side]),0);
    until(4);assert.deepEqual(w.contacts,['miss','miss']);
    assert.ok(Math.abs(boss.position.x)<1e-6&&!p.hit);
  }
});
test('등껍질과 오른손 기준점 및 8방향 네 고도 960칸에서 잘림과 빈 칸이 없다',()=>{
  const {cols,rows,at,angles,tips}=ironArt;
  assert.deepEqual(at,frames.map(f=>f.at));
  assert.equal(at.length*8,cols*rows);
  assert.ok(tips[at.indexOf(2750)][5][2]>tips[at.indexOf(2480)][5][2]+30);
  assert.ok(tips[at.indexOf(3750)][4][0]>tips[at.indexOf(3650)][4][0]+75);
  for(const angle of angles){
    const {width,height,data}=PNG.sync.read(readFileSync('sprites/companion/tripo/iron_'+angle+'.png'));
    assert.deepEqual([width,height],[256*cols,264*rows]);
    for(let i=0;i<cols*rows;i++){
      const origin=i%cols*256+Math.floor(i/cols)*264*width;
      let area=0;
      for(let y=0;y<264;y++)for(let x=0;x<256;x++){
        if(!data[(origin+y*width+x)*4+3])continue;
        if(!x||x===255||!y||y===263)assert.fail('잘림 '+[angle,i]);
        area++;
      }
      assert.ok(area>8000,'빈 칸 '+[angle,i]);
    }
  }
});
