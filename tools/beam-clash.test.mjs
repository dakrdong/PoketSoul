import test from 'node:test';
import assert from 'node:assert/strict';
import {Blastoise} from '../src/boss.js';
import {Player} from '../src/movement.js';
import {bossLimit,normalBossLimit,blockRay,coverStones,shellPadding} from '../src/giant-arena.js';
import {BeamClash,farMark,calling,sealCost,linked,cutSeconds,pushSeconds,burstSeconds} from '../src/beam-clash.js';
import {battleEvents} from '../src/battle-events.js';
import {vitalMotion} from '../src/vitals.js';
import {phaseHealth} from '../src/fortress.js';

function match(giant=false){
  const p=new Player(undefined,{strafe:true}),b=new Blastoise(p.position),w=b.water;
  p.position.set(0,0,0);
  b.position.set(0,0,-7);
  p.mortal=true;p.combat.targets.push(b);
  w.think(()=>.5);w.mind.awake=true;
  if(giant){
    w.mind.giant=w.mind.enraged=true;w.mind.phase=2;
    b.hp=b.maxHp=phaseHealth;
  }
  function step(t,charge=false){
    for(const keys=new Set(charge?['KeyY']:[]);t>1e-8;t-=1/60)p.advance(Math.min(t,1/60),keys,0);
  }
  function ready(id='deluge'){
    for(const s of w.field.seals)s.charge=sealCost(giant);
    w.mind.take(id);w.clock.time=-.01;
    step(.05);
  }
  return {p,b,w,step,ready,c:new BeamClash()};
}
test('중앙 원 가장자리에서도 후퇴 지점과 기싸움 광로는 엄폐물을 피한다',()=>{
  const {p,b}=match(true);
  for(let d=0;d<360;d++)for(let h=0;h<9;h++){
    const a=d*Math.PI/180,v=h*Math.PI/4,r=h?1.32:0;
    p.position.set(Math.sin(v)*r,0,Math.cos(v)*r);
    b.position.set(Math.sin(a)*5,0,Math.cos(a)*5);
    const dst=farMark(p.position,b.position,true);
    assert.ok(Math.abs(dst.length()-bossLimit)<1e-6);
    assert.ok(dst.distanceTo(p.position)>=bossLimit-1.321);
    assert.equal(blockRay(p.position.x,p.position.z,dst.x-p.position.x,dst.z-p.position.z,.85),null);
    for(const w of coverStones){
      const x=dst.x-w.x,z=dst.z-w.z;
      assert.ok(Math.abs(x*w.c-z*w.s)>w.half+shellPadding||Math.abs(x*w.s+z*w.c)>w.depth+shellPadding);
    }
  }
});

for(const giant of [false,true]){
  const name=giant?'거대형':'일반형';
  test(name+' · 세 곳에 실제 충전 키를 누른 시간으로 판정한다',()=>{
    const {p,w,step}=match(giant);
    w.clock.time=-60;w.mind.take('deluge');
    for(const s of w.field.seals){
      p.position.copy(s.position);
      step(sealCost(giant)-.05,true);
      assert.equal(linked(w.field,giant),false);
      step(.05,true);
      assert.ok(Math.abs(s.charge-(giant?7.5:5))<1e-6);
      step(.03);
    }
    assert.equal(linked(w.field,giant),true);
  });
  test(name+' · 중앙과 예고 시점, 소비량, 중복 발동을 검사한다',()=>{
    const {p,w,c,ready}=match(giant);
    ready();
    const a=w.field.seals[0];
    assert.ok(calling(w));p.position.z=1.5;
    assert.equal(c.begin(w,p),false);p.position.z=0;
    a.charge-=.01;
    assert.equal(c.begin(w,p),false);
    a.charge+=.51;
    w.clock.time=w.clock.move.impact;
    assert.equal(c.begin(w,p),false);
    w.clock.time-=.01;
    assert.equal(c.begin(w,p),true);
    assert.equal(a.charge,.5);
    assert.equal(c.begin(w,p),false);
    assert.equal(c.tap(),false);
  });
  for(const win of [true,false])test(name+(win?' · 50% 동점은 피카츄 승리, 다운 5초':' · 한 번 모자라면 피카츄 피격 및 다운'),()=>{
    const {p,b,w,c,ready,step}=match(giant);
    const track=battleEvents();
    ready();track(p,b,.01);
    const hp=b.hp;
    assert.ok(c.begin(w,p));
    const start=b.position.clone();
    c.advance(.38,w,p);
    assert.ok(b.position.y>0&&b.position.distanceTo(start)>.01);
    c.advance(cutSeconds-.38,w,p);
    assert.equal(b.position.y,0);
    const landing=b.position.clone();
    assert.ok(Math.abs(landing.length()-(giant?bossLimit:normalBossLimit))<1e-6);
    const clicks=(giant?30:20)-Number(!win);
    for(let i=0;i<clicks;i++){
      assert.ok(c.tap());
      c.advance(4/clicks,w,p);
    }
    c.advance(.99,w,p);
    assert.equal(c.phase,'push');
    assert.equal(c.tap(.011),false);
    c.advance(.011,w,p);
    assert.equal(pushSeconds,5);
    assert.equal(c.phase,'burst');assert.equal(c.tap(),false);
    assert.equal(c.share>=.5,win);
    c.advance(burstSeconds,w,p);
    assert.equal(c.active,false);
    assert.equal(w.flood,null);
    assert.deepEqual(b.position,landing);
    assert.equal(b.hp,hp-(win?80:0));
    const cues=track(p,b,.01).map(e=>e.type);
    if(win){
      assert.ok(cues.includes('stagger'));assert.equal(p.hp,100);
      assert.equal(b.stun,5);
      step(4.99);assert.ok(b.stun>0);assert.equal(w.active,false);
      step(.02);assert.equal(b.stun,0);assert.equal(w.active,true);
    }else{
      assert.ok(cues.includes('hurt'));assert.ok(p.knockdown>0);
      assert.equal(p.hp,giant?56:65);
      step(.56);assert.deepEqual(vitalMotion(p),{clip:'roll',index:7});
      step(.54);assert.equal(p.knockdown,0);
    }
    c.advance(8,w,p);assert.equal(b.hp,hp-(win?80:0));
  });
}
test('물 장막은 끝난 뒤만, 등 레이저는 발동하지 않는다',()=>{
  const {w,ready}=match();ready('hydro');
  w.clock.time=w.hydro.close-.01;assert.equal(calling(w),false);
  w.clock.time=w.hydro.close;assert.equal(calling(w),true);
  const giant=match(true);giant.ready('laser');assert.equal(calling(giant.w),false);
});
test('거대형은 세 문장이 활성화된 뒤 다음 선택에서만 입 광선을 꺼낸다',()=>{
  const {w,p,b,step}=match(true);
  const m=w.mind;
  m.watch(b,p,.1);m.rest(7,false);
  assert.notEqual(m.plan.id,'deluge');
  w.field.seals.forEach(s=>s.charge=7.5);
  m.watch(b,p,.1);m.rest(7,false);
  assert.equal(m.plan.id,'deluge');
  w.clock.time=-.05;step(.2);
  assert.ok(calling(w));assert.equal(w.clock.move.id,'deluge');
  m.rest(7,false);assert.notEqual(m.plan.id,'deluge');
});
test('보스가 중앙에 서 있어도 원에 들어갈 수 있고 무시하면 원래대로 맞는다',()=>{
  const {b,p,w,step,ready}=match(true);
  ready();b.position.set(0,0,0);
  step(1.2);assert.ok(b.position.length()>b.clearance+1.32);
  step(4);assert.equal(w.outcome,'hit');assert.ok(p.hp<100);
});
test('가동 중인 장벽은 참여 가능하고, 발동 시 남은 전하와 벽 판정이 서로 어긋나지 않는다',()=>{
  const {w,p,b,ready,c}=match();
  ready();const s=w.field.seals[0];
  p.position.copy(s.position);w.field.advance(5,p,b,true);
  assert.ok(s.wall);assert.equal(calling(w),true);
  p.position.set(0,0,0);
  assert.equal(c.begin(w,p),true);
  assert.equal(s.charge,5);assert.equal(s.wall,null);
});
