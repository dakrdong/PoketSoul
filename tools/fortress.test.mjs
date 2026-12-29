import test from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {battleEvents} from '../src/battle-events.js';
import {cueSheet} from '../src/cue-sheet.js';
import {phaseHealth,fortressMoves,echoes,faultZone,bands,bandIndex,gapAngle,safeHalf,orbEnd} from '../src/fortress.js';
import {hitTime} from '../src/vitals.js';
import {parryWindow} from '../src/practice-orbs.js';
import {duelHealth} from '../src/boss-mind.js';

const empty=new Set();
const gap={gauntlet:3.2,echo:7,march:4.25,fault:7,rally:9};
function fight(id,{variant=0,cover=false,hz=60}={}){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water,c=w.clock;
  boss.position.z=cover?0:-gap[id];boss.position.x=0;
  if(cover)p.position.z=13.45;
  p.combat.targets.push(boss);p.lockTarget=boss;p.mortal=true;
  w.think(()=>.62);
  const mind=w.mind;
  mind.giant=mind.enraged=mind.awake=true;mind.phase=2;
  mind.echoVariant=variant;
  boss.hp=boss.maxHp=phaseHealth;
  mind.take(id);
  c.time=-.2;
  const dt=1/hz,observe=battleEvents(),events=[];
  function step(){
    p.advance(dt,empty,0);
    for(const e of observe(p,boss,dt))if(e.type!=='beat')events.push({...e,time:c.time});
    p.atkEvent=null;
  }
  function until(t,action=()=>{}){
    for(let i=0;i<hz*14&&c.time<t-1e-8;i++){
      action(w.parryLead(p));step();
    }
    assert.ok(c.time>=t-1e-8&&c.move.id===id,[id,c.time,c.move.id,t].join(' '));
  }
  until(.1);
  return {p,boss,w,c,events,step,until};
}
const has=(log,type)=>log.filter(e=>e.type===type);

for(const id of Object.keys(gap)){
  test(id+' · 무대응, 회피, 빗나감은 반격과 추가 피해를 만들지 않는다',()=>{
    for(const mode of ['hit','evade','miss']){
      const {p,w,c,boss,until,events}=fight(id);
      const i=id==='fault'?2:0,t=c.move.beats[i].at;
      until(t-.05);
      if(mode==='evade')p.dodge(empty,0);
      if(mode==='miss')p.position.x=8;
      until(t+.02);
      assert.equal(w.contacts[i],mode,id+' '+mode);
      assert.equal(p.hp<100,mode==='hit');
      assert.equal(boss.hp,phaseHealth);
      assert.equal(p.combat.energy,0);
      assert.equal(has(events,'hurt').length,mode==='hit'?1:0);
      for(const type of ['parry','recoil','backfire'])assert.equal(has(events,type).length,0);
    }
  });
}

test('메아리포 · 세 악보를 정확히 3초 뒤 재현하고, 전부 받아야 무릎을 꿇는다',()=>{
  for(const [variant,score] of echoes.entries())for(const hz of [24,30,60,144])for(const skip of [1,-1]){
    const {w,p,c,boss,events,until}=fight('echo',{variant,hz});
    const hits=score.beats.map(b=>b.at);
    assert.deepEqual(cueSheet(c.move).filter(a=>a[1]==='boreBreath').map(a=>a[0]+3),hits);
    assert.deepEqual(cueSheet(c.move).filter(a=>a[1]==='ramJet').map(a=>a[0]+.32),hits);
    until(hits[3]+.4,lead=>{
      if(lead==null||c.move.markers[c.cursor].i===skip)return;
      const i=c.move.markers[c.cursor].i;
      // A swallowed round also spends the player's existing hurt recovery.
      const window=skip>=0&&i===skip+1?Math.min(parryWindow,hits[i]-hits[skip]-hitTime):parryWindow;
      assert.ok(lead>=window-1/hz-1e-8);
      assert.ok(p.attemptParry());assert.ok(!p.attemptParry());
    });
    assert.equal(w.fort.wins,skip===-1?4:3);
    assert.equal(boss.hp,phaseHealth-(skip===-1?56:48));
    assert.equal(!!w.fort.down,skip===-1);
    assert.equal(has(events,'backfire').length,Number(skip===-1));
    if(skip===-1)assert.ok(c.move.recover-w.fort.down>=2.5);
  }
});
test('벽의 앞면에서 메아리포가 사라지고, 차단된 탄에는 F 기회가 없다',()=>{
  const {w,p,until}=fight('echo',{cover:true});
  until(5.4,x=>assert.equal(x,null));
  assert.equal(w.fort.shots.length,4);
  for(const s of w.fort.shots)assert.ok(s.block&&s.end.z<s.target.z);
  assert.deepEqual(w.contacts,Array(4).fill('miss'));assert.equal(p.hp,100);
});
test('포격전 · 반사 실패 즉시 중단, 다음 연습의 발사표는 온전하다',()=>{
  for(let n=0;n<5;n++){
    const {p,c,w,events,boss,until}=fight('rally');
    const loss=c.move.beats[n].at;
    until(loss+.9,x=>{if(x!=null&&w.fort.wins<n)p.attemptParry();});
    assert.equal(w.fort.shots.length,n+1);assert.equal(w.fort.failAt,loss);
    assert.equal(w.fort.down,0);assert.equal(boss.hp,phaseHealth);
    assert.equal(has(events,'recoil').length,n);assert.equal(has(events,'backfire').length,0);
    assert.equal(c.move.markers.length,c.cursor);assert.equal(fortressMoves.rally.markers.length,11);
    w.reset();assert.equal(w.fort,null);assert.equal(w.answer,null);
  }
});
test('포격전 · 반사탄의 도착 순간에만 주포 폭발과 피해 한 번, 이후 3초 이상 노출',()=>{
  for(const hz of [24,30,60,144]){
    const {p,c,w,boss,events,until}=fight('rally',{hz});
    until(orbEnd-.05,x=>{if(x!=null)assert.ok(p.attemptParry());});
    assert.equal(boss.hp,phaseHealth);assert.equal(w.fort.wins,5);
    until(orbEnd+3);
    assert.equal(boss.hits,1);assert.equal(boss.hp,phaseHealth-120);
    assert.equal(w.fort.down,orbEnd);assert.equal(p.hp,100);
    const blasts=has(events,'backfire');
    assert.equal(blasts.length,1);assert.equal(blasts[0].time,has(events,'recoil').at(-1).time);
    assert.ok(c.move.recover-.62-w.fort.down>=3);
  }
});
test('성채 붕괴 · 세 띠 안팎의 판정, 회전 통로, 마지막 중앙의 3초 경고와 가드 불가',()=>{
  for(let i=0;i<6;i++){
    const b=bandIndex(i),a=gapAngle(i),inZone=(r,d)=>faultZone({x:r*Math.sin(d),z:r*Math.cos(d)},i);
    assert.equal(inZone(bands[b]+.5,a),i===3);
    assert.ok(inZone(bands[b]+.5,a+safeHalf+.01));
    assert.ok(!inZone(bands[b+1]+.01,a+.5));
    if(b)assert.ok(!inZone(bands[b]-.01,a+.5));
  }
  const {c,w,p,until}=fight('fault');
  assert.equal(c.move.breaker.hit-c.move.breaker.start,3);
  until(3.9,x=>{if(x!=null&&c.time<2.5)p.attemptParry();});
  p.yaw=Math.PI;
  assert.ok(w.incoming(p));assert.equal(w.parryLead(p),null);
  assert.ok(!w.deflect(p,true)&&!w.deflect(p,false,.1));assert.ok(!p.attemptParry());
  until(4.05);
  assert.equal(w.contacts[3],'hit');assert.equal(w.fort.wins,1);
});
test('거대형의 거리 선택, 가려진 주포 전환과 재시작',()=>{
  const {boss,w,p}=fight('echo');
  const m=w.mind;
  const seen=new Set();
  for(let i=0;i<200;i++){
    m.random=()=>i/200;
    seen.add(m.choose(6));
  }
  for(const id in gap)assert.ok(seen.has(id),id);
  m.take('rally');assert.equal(m.ready(3,0),null);assert.equal(m.plan.id,'gauntlet');
  m.obstructed=true;m.take('rally');assert.equal(m.ready(9,0),null);assert.equal(m.plan.id,'echo');
  w.think();assert.equal(boss.maxHp,duelHealth);assert.equal(boss.hp,duelHealth);
  assert.ok(!w.giant&&!w.fort&&!w.fire&&!w.ports);assert.equal(w.parryLead(p),null);
});
