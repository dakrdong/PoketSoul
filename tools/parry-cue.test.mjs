import test from 'node:test';
import assert from 'node:assert/strict';
import {Player,maxRadius,parryRecovery} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {returnDamage} from '../src/water-cannon.js';
import {bearing} from '../src/boss-mind.js';

const empty=new Set();
function setup(gap,kind){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water;
  boss.position.set(0,0,-gap);
  if(kind)w.clock['openWith'+kind]=true;
  p.lockTarget=boss;
  p.combat.targets.push(boss);
  let t=0;
  function until(to){
    while(to-t>1e-9){
      const dt=Math.min(to-t,1/60);
      p.advance(dt,empty,0);
      t+=dt;
    }
  }
  return {p,boss,w,until};
}
test('철벽 반격은 2초, 나머지 위험기는 이동을 빼고 최소 3초 충전하며 정점에서 강하한다',()=>{
  const {catalog}=compileScore(blastoiseScore);
  for(const name of ['hydro','surf','iron','shell']){
    const m=catalog.get(name),b=(m.counter??m).breaker;
    if(name==='iron')assert.equal(b.release-b.start,2);
    else assert.ok(b.release-b.start>=3);
    if(m.shell){
      assert.equal(b.start,m.shell.kick);
      assert.equal(b.release,m.shell.launch);
      assert.equal(m.shell.lock,m.shell.apex);
    }
    const s=structuredClone(blastoiseScore),move=s.moves[name];
    if(name==='shell')move.shell.launch-=.01;
    if(name==='hydro')move.hydro.close+=.01;
    if(name==='surf')move.surf.gather+=.01;
    if(name==='iron')move.signal+=.01;
    assert.throws(()=>compileScore(s),name==='iron'?/2초/:/3초/);
  }
});
test('헛패링 재입력은 타이머를 초기화하거나 패링을 예약하지 않는다',()=>{
  const {p,w,until}=setup(6.25,'Hydro');
  until(5.6);
  assert.equal(p.attemptParry(),false);
  assert.equal(p.parryMiss,parryRecovery);
  until(5.9);
  assert.ok(w.incoming(p));
  assert.equal(w.parryLead(p),null);
  assert.equal(p.attemptParry(),false);
  assert.ok(p.parryMiss<.26);
  until(6);
  assert.equal(w.outcome,'hit');
  assert.equal(p.combat.energy,0);
  until(6.5);
  assert.ok(p.parryReady);
});
test('중앙 펌프는 금빛 없이 회피만 허용하고 실패한 패링은 전기를 주지 않는다',()=>{
  for(const evade of [true,false]){
    const {p,w,until}=setup(6.25,'Hydro');
    until(5.779);
    assert.equal(w.parryLead(p),null);
    until(5.78);
    assert.ok(w.incoming(p));assert.equal(w.parryLead(p),null);
    if(evade)p.dodge(new Set(['KeyW']),0);
    else assert.ok(!p.attemptParry());
    assert.equal(w.parryLead(p),null);
    assert.equal(p.stamina,evade?80:100);
    until(6.1);
    assert.equal(w.outcome,evade?'evade':'hit');
    assert.equal(p.combat.energy,0);
  }
});
test('좌우 봉쇄는 패링할 수 있지만 중앙 펌프는 관통한다',()=>{
  for(const side of [-1,1]){
    const {p,w,until}=setup(6.25,'Hydro');
    until(1.05);
    p.position.x=side*3;
    until(2.21);
    assert.ok(w.parryLead(p)>0&&w.parryLead(p)<=.22);
    assert.ok(p.attemptParry());
    assert.ok(w.cutStreams.has(side));
    assert.equal(w.parryLead(p),null);
    until(3.2);
    assert.equal(w.curtainResult,'parry');
    p.position.x=0;
    until(5.9);
    assert.equal(w.parryLead(p),null);
    assert.ok(!p.attemptParry());
    until(6.2);
    assert.equal(w.outcome,'hit');
    assert.equal(p.combat.energy,10);
  }
});
test('어깨·낙탄 네 발·망치까지 한 타당 한 번씩 연속 패링한다',()=>{
  const {p,w,boss,until}=setup(10);
  for(const at of [4,4.5,4.875,5.25,5.625,6.125]){
    until(at-.1);
    assert.ok(Math.abs(w.parryLead(p)-.1)<1e-8,at);
    assert.ok(p.attemptParry());
    assert.equal(w.parryLead(p),null);
    assert.equal(p.parryMiss,0);
  }
  until(6.4);
  assert.equal(w.outcome,'parry');
  assert.deepEqual(w.shells.map(s=>s.result),Array(4).fill('parry'));
  assert.equal(w.slamResult,'parry');
  assert.equal(p.hp,100);
  assert.equal(p.combat.energy,60);
  assert.equal(boss.totalDamage,3*returnDamage);
});
test('철벽을 기다리면 회오리가 나오며 패링·회피·범위 이탈이 가능하다',()=>{
  for(const result of ['parry','evade','miss']){
    const {p,w,until}=setup(1.55,'Iron');
    until(3.65);
    if(result==='parry')assert.ok(p.attemptParry());
    if(result==='evade')p.dodge(new Set(['KeyD']),0);
    if(result==='miss')p.position.z=3;
    assert.equal(w.parryLead(p),null);
    until(4.2);
    assert.deepEqual(w.contacts,[result]);
    assert.equal(p.hp,100);
  }
});
test('등 뒤로 돌면 제자리에서 발을 옮겨 정면을 되찾고 그 전에는 공격하지 않는다',()=>{
  const {p,w,boss}=setup(4);
  const start=boss.position.clone();
  w.think(()=>.5);
  boss.yaw=Math.PI;
  p.advance(.1,empty,0);
  assert.ok(w.mind.walking&&w.mind.pivoting&&w.mind.stride>0);
  assert.ok(!w.mind.ready(4,bearing(boss,p)));
  for(let i=0;i<25;i++)p.advance(1/60,empty,0);
  assert.ok(start.distanceTo(boss.position)<1e-6);
  assert.ok(Math.abs(bearing(boss,p))<.25);
});
test('경계에 닿아도 접선 방향으로는 이동하고 보스와 벽 사이에 끼지 않는다',()=>{
  const {p,boss}=setup(2);
  p.position.set(0,0,maxRadius);
  p._clampStep(.12,.12);
  assert.ok(p.wallContact>0&&p.position.x>.1&&p.position.length()<=maxRadius+1e-8);
  boss.position.set(0,0,maxRadius-.05);
  p._clearBoss();
  assert.ok(p.position.distanceTo(boss.position)>=boss.clearance-1e-8);
  assert.ok(p.position.length()<=maxRadius+1e-8);
});
