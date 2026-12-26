import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Blastoise} from '../src/boss.js';
import {Player,maxRadius} from '../src/movement.js';
import {SealField,sealPosition,sealRadius} from '../src/deluge.js';
import {battleEvents} from '../src/battle-events.js';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {cueSheet} from '../src/cue-sheet.js';

const empty=new Set(),hold=new Set(['KeyY']);
function trial(prep=8,hz=60){
  const p=new Player(undefined,{strafe:true}),b=new Blastoise(p.position),w=b.water;
  p.lockTarget=b;p.combat.targets.push(b);
  p.position.copy(sealPosition(0));
  b.position.copy(p.position).z-=5.5;
  w.clock.openWithDeluge=true;
  w.clock.time=-prep;
  let time=0;
  function until(t,keys=empty){
    while(t-time>1e-9){
      const dt=Math.min(t-time,1/hz);
      p.advance(dt,keys,0);
      time+=dt;
    }
  }
  return {p,b,w,until,sites:w.field.seals};
}
test('세 문장은 중앙에서 등거리로 120도씩 떨어지며 보스 위치와 무관하다',()=>{
  const {seals}=new SealField();
  assert.equal(seals.length,3);
  seals.forEach(({position:a},i)=>{
    assert.ok(Math.abs(a.length()-sealRadius)<1e-8);
    assert.ok(Math.abs(a.angleTo(seals[(i+1)%3].position)-Math.PI*2/3)<1e-8);
  });
});
test('이동, 피격, 마비, 다른 패턴 사이에 각 문장 충전량이 남고 재도전 때 비워진다',()=>{
  const {p,b,w,until,sites}=trial(30);
  until(2,hold);
  until(2.2,new Set(['KeyW','KeyY']));
  assert.ok(Math.abs(sites[0].charge-2)<1e-8);
  p.position.copy(sites[1].position);
  until(5.2,hold);
  p.startHit(false,1);
  until(5.45,hold);
  assert.ok(Math.abs(sites[1].charge-3)<1e-8);
  b.stun=.5;
  until(6.5);
  w.clearVolley();
  assert.ok(Math.abs(sites[0].charge-2)<1e-8);
  assert.ok(Math.abs(sites[1].charge-3)<1e-8);
  assert.equal(sites[2].charge,0);
  assert.equal(trial().sites[0].charge,0);
});
test('공격만 하거나 문장 밖에서 E를 눌러도 장벽을 만들 수 없다',()=>{
  const {p,sites,until}=trial(30);
  p.lightAttack(empty,0);until(.7);p.heavyAttack(empty,0);until(3);
  p.position.set(0,0,0);
  until(14,hold);
  assert.ok(sites.every(s=>!s.charge&&!s.wall));
});
test('개인 전력 해방 중에도 10초를 누적하면 장벽이 7초 유지되고 한 번만 울린다',()=>{
  for(const hz of [10,60,144]){
    const {p,b,until,sites}=trial(30,hz);
    const read=battleEvents();
    read(p,b);
    p.combat.energy=40;
    until(6.2,hold);
    assert.ok(p.combat.powered&&p.combat.charging);
    until(7.2);
    until(10.999,hold);
    assert.equal(sites[0].wall,null);
    until(11,hold);
    assert.ok(Math.abs(sites[0].wall.left-7)<1e-7);
    assert.equal(read(p,b).filter(e=>e.type==='rampart').length,1);
    until(17.999);assert.ok(sites[0].wall);
    until(18);assert.equal(sites[0].wall,null);
    assert.equal(sites[0].charge,0);
    assert.equal(read(p,b).filter(e=>e.type==='rampart').length,0);
  }
});
test('5초 충전 후 3초간 추적한다. 발동 후부터 모으면 늦고 회피·패링으로 피할 수 없다',()=>{
  for(const input of ['hold','roll','parry','jump']){
    const {p,w,until,sites}=trial(1);
    until(1);assert.equal(w.clock.phase,'deluge');
    until(5.88,input==='hold'?hold:empty);
    assert.equal(w.parryLead(p),null);
    if(input==='roll')p.dodge(new Set(['KeyD']),0);
    if(input==='parry')assert.equal(p.attemptParry(),false);
    if(input==='jump')p.startJump();
    until(5.999);assert.equal(w.outcome,'');
    until(6);
    assert.equal(w.clock.phase,'torrent');
    assert.equal(w.outcome,'hit');assert.equal(p.hp,25);
    assert.ok(!sites[0].wall);
    until(8.999);assert.equal(w.clock.phase,'torrent');
    until(9);assert.equal(w.clock.phase,'recover');assert.equal(p.hp,25);
  }
});
test('사전 충전 후 끝까지 엄폐하면 무피해, 중도 이탈·앞면·측면은 한 번만 피격',()=>{
  for(const side of ['cover','leave','front','edge','after']){
    const {p,w,until,sites,b}=trial();
    const read=battleEvents();read(p,b);
    until(6.1,hold);until(8.4);until(12.3,hold);
    const a=sites[0].wall;
    assert.ok(a);
    if(side==='front')p.position.copy(a.position).addScaledVector(a.normal,-1.25);
    if(side==='edge')p.position.addScaledVector(a.right,2.5);
    until(13);
    const safe=!['front','edge'].includes(side);
    assert.equal(read(p,b).some(e=>e.type==='shelter'),safe);
    assert.equal(p.hp,safe?100:25);
    until(side==='after'?16:14);
    if(side==='leave'||side==='after')p.position.addScaledVector(a.right,2.5);
    until(16.5);
    assert.equal(p.hp,side==='cover'||side==='after'?100:25);
    assert.equal(w.outcome,p.hp===100?'cover':'hit');
  }
});
test('일찍 세운 돌벽이 분사 중 꺼지면 즉시 피격되며 정확히 끝에 꺼진 벽은 안전하다',()=>{
  for(const prep of [9,10]){
    const {w,p,until}=trial(prep);
    until(10,hold);until(16.999);
    assert.equal(w.outcome,'cover');assert.equal(p.hp,100);
    until(17.01);assert.equal(p.hp,prep===9?100:25);
  }
});
test('체력 70%와 30%에서 한 번씩만 예약하고 격노 전환 및 전역기 음향 박자를 보존한다',()=>{
  const {b,w}=trial();
  w.think(()=>.5);
  const {mind}=w;
  function next(percent){
    b.hp=b.maxHp*percent;
    mind.watch(b,{position:new Vector3()},.1);
    mind.rest(4,false);
    return mind.ready(2,0).id;
  }
  assert.notEqual(next(.71),'deluge');
  assert.equal(next(.70),'deluge');
  mind.deluges++;
  assert.notEqual(next(.69),'deluge');
  assert.equal(next(.49),'surf');
  assert.equal(next(.30),'deluge');
  mind.deluges++;
  assert.notEqual(next(.2),'deluge');
  assert.notEqual(next(.05),'deluge');
  const m=compileScore(blastoiseScore).catalog.get('deluge');
  assert.ok(cueSheet(m).some(([t,key])=>t===5&&key==='torrent'));
});
