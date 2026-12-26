import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Blastoise} from '../src/boss.js';
import {Player,maxRadius} from '../src/movement.js';
import {Deluge} from '../src/deluge.js';
import {battleEvents} from '../src/battle-events.js';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {cueSheet} from '../src/cue-sheet.js';

const empty=new Set();
function trial(){
  const p=new Player(undefined,{strafe:true}),b=new Blastoise(p.position),w=b.water;
  p.lockTarget=b;p.combat.targets.push(b);
  b.position.set(0,0,-5.5);
  w.clock.openWithDeluge=true;
  let time=0;
  function until(t,keys=empty){
    while(t-time>1e-9){
      const dt=Math.min(1/60,t-time);
      p.advance(dt,keys,0);
      time+=dt;
    }
  }
  until(1);
  return {p,b,w,until,f:w.flood};
}

test('전역기는 10초 동안 추적하고 구르기·패링·공중 이동을 무시해 한 번만 맞힌다',()=>{
  for(const input of ['roll','parry','jump']){
    const {p,w,until}=trial();
    until(10.88);
    assert.equal(w.parryLead(p),null);
    if(input==='roll')p.dodge(new Set(['KeyD']),0);
    if(input==='parry')assert.equal(p.attemptParry(),false);
    if(input==='jump')p.startJump();
    until(10.999);
    assert.equal(w.outcome,'');
    until(11);
    assert.equal(w.outcome,'hit');
    assert.equal(p.hp,25);
    until(12.8);
    assert.equal(p.hp,25);
  }
});
test('두 문양 중 한 곳을 전기 없이 타격하고 실제로 벽 뒤에 숨었을 때만 보호된다',()=>{
  for(const index of [0,1])for(const side of ['front','back','edge']){
    const {p,w,until,f,b}=trial(),site=f.seals[index];
    const read=battleEvents();
    read(p,b);
    p.position.copy(site.position);
    p.lightAttack(empty,0);
    until(2);
    assert.equal(f.wall,site);
    assert.equal(f.height,1);
    assert.equal(read(p,b).filter(e=>e.type==='rampart').length,1);
    assert.equal(p.combat.energy,0);
    p.position.copy(side==='front'?site.position.clone().addScaledVector(site.normal,-1.2):site.hide);
    if(side==='edge')p.position.addScaledVector(site.right,2.5);
    until(10.95);
    assert.equal(f.covered,side==='back');
    until(11.03);
    assert.equal(read(p,b).some(e=>e.type==='shelter'),side==='back');
    assert.equal(p.hp,side==='back'?100:25);
    assert.equal(w.outcome,side==='back'?'cover':'hit');
    until(15);
    assert.equal(w.flood,null);
  }
});
test('문양 밖의 헛손질과 발사 직전 미완성 벽은 방패가 되지 않는다',()=>{
  const {p,f,until,w}=trial();
  p.lightAttack(empty,0);until(2);
  assert.equal(f.wall,null);
  until(10.86);
  f.ignite(f.seals[0].position,w.clock.time);
  p.position.copy(f.wall.hide);
  until(11.2);
  assert.equal(w.outcome,'hit');
  assert.equal(f.covered,false);
});
test('맵 가장자리까지 두 후보와 엄폐 위치를 확보하고, 중앙 기둥을 피한다',()=>{
  for(let i=0;i<=1000;i++){
    const b=new Vector3(Math.sin(i),0,Math.cos(i)).multiplyScalar(i/100);
    const p=new Vector3(Math.sin(13*i),0,Math.cos(13*i)).multiplyScalar(9);
    const f=new Deluge(b,p,10);
    assert.equal(f.seals.length,2);
    for(const s of f.seals){
      assert.ok(s.position.length()>1.4&&s.hide.length()<maxRadius&&s.hide.length()>1);
    }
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
  assert.ok(cueSheet(m).some(([t,key])=>t===10&&key==='torrent'));
});
