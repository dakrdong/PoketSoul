import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {PatternClock,blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {surfArt,surfFrame,waveRadius} from '../src/surf.js';
import {returnDamage} from '../src/water-cannon.js';
import {frames} from './autosprite/surf-action.mjs';

const empty=new Set();
function setup(hz=60){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water;
  boss.position.set(0,0,-4);
  w.clock.openWithSurf=true;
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
  return {boss,p,w,until};
}
test('중거리 물대포 세 번 뒤 쌍포 봉쇄와 파도타기를 번갈아 쓴다',()=>{
  const clock=new PatternClock(compileScore(blastoiseScore)),log=[];
  clock.advance(42.5,(e,m)=>{if(e==='tell')log.push(m.id);},4);
  assert.deepEqual(log,['twin','twin','drawback','hydro','twin','twin','drawback','surf','twin']);
  for(const params of [{reverse:5.4},{gather:10},{outside:1},{blast:9}]){
    const s=structuredClone(blastoiseScore);
    Object.assign(s.moves.surf.surf,params);
    assert.throws(()=>compileScore(s));
  }
  const {w,until}=setup();
  until(1);
  assert.equal(surfFrame(w),0);
  assert.deepEqual([1.25,2.75,3.25,4.25].map(t=>waveRadius(w,t)),[1,9,9,1]);
});
test('나가는 파도와 역류는 한 번씩 막지만 남은 스태미나와 무관하게 중심 폭발은 관통한다',()=>{
  for(const hz of [10,30,60,144]){
    const {p,w,boss,until}=setup(hz);
    p.combat.energy=50;
    until(2.05);p.startGuard(0);
    until(2.84);assert.deepEqual(w.contacts,['block']);
    assert.equal(p.stamina,80);
    until(4.86);assert.deepEqual(w.contacts,['block','block']);
    assert.equal(p.stamina,60);
    until(8.249);assert.ok(p.guarding&&p.combat.energy>0&&!w.surfShield);
    until(8.25);assert.deepEqual(w.contacts,['block','block','hit']);
    assert.ok(!p.guarding&&p.hit&&w.surfShield);
    assert.equal(boss.hp,2000);
    until(10.2);assert.equal(surfFrame(w),-1);
    until(10.25);assert.ok(!w.surfShield&&!w.surfContact&&!w.contacts.length);
  }
});
test('왕복 파도만 패링 가능하고 중앙 폭발은 관통한다',()=>{
  for(const guard of [false,true]){
    const {p,w,boss,until}=setup();
    if(guard)p.combat.energy=30;
    for(const at of [2.7,4.7,8.1]){
      until(at);assert.ok(w.incoming(p));
      const red=at===8.1;
      if(red)assert.equal(w.parryLead(p),null);
      if(guard)p.startGuard(0);else assert.equal(p.attemptParry(),!red);
      assert.equal(w.incoming(p),red);
      until(at+.32);p.endGuard();
    }
    until(8.95);
    assert.deepEqual(w.contacts,['parry','parry','hit']);
    assert.equal(boss.totalDamage,2*returnDamage);
    if(!guard)assert.equal(p.combat.energy,20);
  }
});
test('폭발의 실제 반경과 마지막 0.22초 위험 범위가 일치한다',()=>{
  for(const r of [4.8,4.801]){
    const {p,w,until}=setup();
    p.combat.energy=50;
    until(2.05);p.startGuard(0);
    until(5.3);p.position.z=w.origin.z+r;
    until(8.029);assert.ok(!w.incoming(p));
    until(8.03);assert.equal(w.incoming(p),r<=4.8);
    until(8.25);assert.equal(w.contacts[2],r<=4.8?'hit':'miss');
  }
});
test('세 타 모두 회피 가능하며 준비 중 마비되면 파도가 취소된다',()=>{
  const {p,w,until}=setup();
  for(const [at,key] of [[2.5,'KeyW'],[4.85,'KeyS'],[7.9,'KeyD']]){
    until(at);p.dodge(new Set([key]),0);
  }
  until(8.35);assert.deepEqual(w.contacts,['evade','evade','evade']);
  const s=setup();
  s.until(3.2);s.boss.stun=4;
  s.until(6.1);assert.ok(!s.w.surf&&!s.w.contacts.length&&!s.w.surfContact);
});
test('양손을 든 뒤 지면을 내리치고 네 고도 8방향 960칸의 외곽이 잘리지 않는다',()=>{
  const {cols,rows,at,angles,tips}=surfArt;
  assert.deepEqual(at,frames.map(f=>f.at));
  assert.equal(at.length*8,cols*rows);
  assert.ok(tips[at.indexOf(1010)][4][1]>140&&tips[at.indexOf(1250)][4][1]<20);
  for(const angle of angles){
    const {width,height,data}=PNG.sync.read(readFileSync('sprites/companion/tripo/surf_'+angle+'.png'));
    assert.deepEqual([width,height],[256*cols,264*rows]);
    for(let i=0;i<cols*rows;i++){
      const origin=i%cols*256+Math.floor(i/cols)*264*width;
      let area=0;
      for(let y=0;y<264;y++)for(let x=0;x<256;x++){
        if(!data[(origin+y*width+x)*4+3])continue;
        if(!x||x===255||!y||y===263)assert.fail('잘림 '+[angle,i]);
        area++;
      }
      assert.ok(area>7000,'빈 칸 '+[angle,i]);
    }
  }
});
