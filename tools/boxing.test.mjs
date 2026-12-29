import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {PatternClock,blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {boxingArt,boxingFrame,jabHeight,lowAngle,lowArrival} from '../src/boxing.js';
import {returnDamage} from '../src/water-cannon.js';
import {frames,split,shoulderStart} from './autosprite/boxing-action.mjs';

const empty=new Set(),kinds=['roll','spin'];
function setup(kind,hz=60,gap=2.15){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water;
  boss.position.set(0,0,-gap);
  w.clock.openWithBox=kind;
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
  until(1);
  return {p,boss,w,until};
}
test('하단 꼬리의 밝은 선은 도는 방향과 무관하게 각 방위의 타격 시각을 지난다',()=>{
  const {w,p,boss}=setup('roll');
  for(const yaw of [-2.3,0,1.7]){
    boss.yaw=yaw;
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      p.position.copy(boss.position);
      p.position.x+=2*Math.sin(a);
      p.position.z+=2*Math.cos(a);
      const angle=yaw+lowAngle(w.boxing.low,lowArrival(w,p));
      assert.ok(Math.cos(angle-a)>1-1e-9);
    }
  }
});
test('근접 진입 시 한 번만 분기를 뽑고 이동하거나 거리가 달라져도 박자를 유지한다',()=>{
  for(const kind of kinds){
    let calls=0;
    const c=new PatternClock(compileScore(blastoiseScore),()=>{calls++;return kind==='roll'?.23:.77;});
    const strikes=[],emit=(e,m,i)=>{if(m.boxing&&i!=null&&e!=='low')strikes.push([e,c.time]);};
    c.advance(5,emit,2);
    assert.equal(c.move.boxing.kind,kind);
    c.advance(4.95,emit,7);
    if(kind==='roll'){
      assert.deepEqual(c.move.boxing.low,{start:4.72,end:5.28});
      assert.equal(c.move.boxing.strikes[4].at,5);
    }
    assert.equal(calls,1);
    const start=[['jab',.75],['jab',1.25]];
    assert.deepEqual(strikes,kind==='roll'?[...start,['cross',2.5],['tumble',3.25]]:
      [...start,['shoulder',1.75],['hook',2.25],['tail',2.625]]);
  }
  for(const edit of [{split:2.5},{pivot:5},{roll:[5,4]},{spin:[4,4,5]},{low:{start:6,end:7,recover:12,next:13}}]){
    const s=structuredClone(blastoiseScore);
    Object.assign(s.moves.boxing.boxing,edit);
    assert.throws(()=>compileScore(s));
  }
});
test('두 잽과 회수 자세는 매 프레임 같은 그림과 위치를 쓰고 같은 순간에 갈라진다',()=>{
  const a=setup('roll'),b=setup('spin');
  for(let i=0;i<87;i++){
    for(const s of [a,b])s.until(1+i/60);
    assert.equal(boxingFrame(a.w),boxingFrame(b.w));
    assert.deepEqual(a.boss.position,b.boss.position);
    assert.equal(a.w.incoming(a.p),b.w.incoming(b.p));
  }
  a.until(2.45);b.until(2.45);
  assert.equal(boxingFrame(a.w),split);
  assert.equal(boxingFrame(b.w),shoulderStart);
  assert.equal(a.w.clock.phase,'windup');
  assert.equal(b.w.clock.phase,'shoulder');
  for(const s of [a,b])assert.deepEqual(s.w.contacts,['hit','hit']);
});
test('잽은 사거리가 짧고 모두 정면 방어 가능하다. 무릎을 짚을 때 후속 판정이 없다',()=>{
  for(const kind of kinds){
    const far=setup(kind,60,3.2);
    far.until(2.4);assert.deepEqual(far.w.contacts,['miss','miss']);
    for(const hz of [10,30,60,144]){
      const {p,w,until}=setup(kind,hz);
      p.combat.energy=40;p.startGuard(0);
      until(2.25);assert.equal(p.stamina,80);
      until(4.5);assert.equal(p.stamina,kind==='roll'?36:22);
      until(5.95);assert.deepEqual(w.contacts,Array(kind==='roll'?4:5).fill('block'));
      assert.ok(p.guarding);
      if(kind==='spin')assert.equal(w.clock.phase,'kneel');
      else{
        until(6.3);assert.deepEqual(w.contacts,Array(5).fill('block'));
        assert.equal(p.stamina,12);
      }
      until(kind==='roll'?7.5:6.25);assert.ok(!w.boxing&&!w.contacts.length&&!w.boxTurn);
    }
  }
});
test('잽부터 꼬리까지 0.22초 동안만 꼬리 또는 배리어로 연속 패링하며 중복 피해가 없다',()=>{
  for(const kind of kinds)for(const guard of [true,false]){
    const {p,w,boss,until}=setup(kind);
    if(guard)p.combat.energy=40;
    const strikes=w.boxing.strikes;
    for(const {at} of strikes){
      until(1+at-.221);assert.ok(!w.incoming(p));
      until(1+at-.22);assert.ok(w.incoming(p));
      if(guard)p.startGuard(0);else p.attemptParry();
      assert.ok(!w.incoming(p));
      until(1+at+.07);p.endGuard();
    }
    until(6.2);
    assert.deepEqual(w.contacts,Array(strikes.length).fill('parry'));
    assert.equal(boss.totalDamage,returnDamage*strikes.length);
    if(!guard)assert.equal(p.combat.energy,10*strikes.length);
  }
});
test('이른 횡회피는 어깨를 피하고 구르기에 잡힌다. 늦게 구르면 오른손과 구르기가 모두 빗나간다',()=>{
  for(const key of ['KeyA','KeyD'])for(const kind of kinds){
    for(const time of kind==='roll'?[2.5,3.25]:[2.5]){
      const {p,w,boss,until}=setup(kind);
      p.combat.energy=40;p.startGuard(0);
      until(2.4);p.endGuard();
      until(time);p.dodge(new Set([key]),0);
      until(3.26);const fixed=boss.yaw;
      until(5.1);assert.equal(boss.yaw,fixed);
      const late=time>3;
      assert.equal(Math.abs(fixed)>.5,kind==='roll'&&!late);
      assert.deepEqual(w.contacts.slice(2),kind==='spin'?['miss','miss','miss']:['miss',late?'miss':'hit']);
      if(kind==='roll'){
        until(6.35);
        assert.equal(w.contacts[4],'hit');
      }
    }
  }
});
test('무릎을 짚었을 때 실제로 공격할 수 있고 마비가 남은 권투를 중단한다',()=>{
  const {p,w,boss,until}=setup('spin');
  p.combat.energy=40;p.startGuard(0);
  until(4);p.endGuard();until(4.55);
  assert.equal(w.clock.phase,'kneel');
  p.lightAttack(empty,0);until(4.8);
  assert.equal(boss.hp,1990);
  const a=setup('roll');a.until(3.25);
  a.boss.stun=4;a.until(4.4);
  assert.ok(!a.w.boxing&&!a.w.contacts.length&&!a.w.boxTurn&&!a.p.hit);
});
test('일어서고 쉬었다가 뒤에서 시작한 하단 꼬리가 양옆과 앞을 한 번씩 지나며 바깥은 안전하다',()=>{
  for(const hz of [10,60,144])for(const [yaw,arrival] of [[Math.PI,5.72],[-Math.PI/2,5.86],[0,6],[Math.PI/2,6.14]]){
    const {boss,p,w,until}=setup('roll',hz);
    until(5.4);assert.equal(w.clock.phase,'rise');
    p.position.set(boss.position.x+2.7*Math.sin(yaw),0,boss.position.z+2.7*Math.cos(yaw));
    const start=p.position.clone();
    until(arrival-.221);assert.ok(!w.incoming(p));
    until(arrival-.22);assert.ok(w.incoming(p));
    until(arrival-.001);assert.equal(w.contacts.length,4);
    until(arrival+.017);assert.equal(w.contacts[4],'hit');
    until(6.8);assert.equal(w.contacts.length,5);
    assert.ok(p.position.distanceTo(boss.position)>start.distanceTo(boss.position)+.6);
  }
  const {p,boss,w,until}=setup('roll');
  until(5.4);p.position.copy(boss.position).z+=2.851;
  until(5.88);assert.ok(!w.incoming(p));
  until(6.4);assert.equal(w.contacts[4],'miss');
});
test('앞구르기 후 다시 구르면 꼬리의 회전이 남아 있어도 두 번 맞지 않는다',()=>{
  const {p,w,until}=setup('roll');
  until(5.66);p.dodge(new Set(['KeyW']),0);
  until(6.5);assert.deepEqual(w.contacts,['hit','hit','hit','hit','evade']);
});
test('양 잽 모두 피카츄의 머리 높이로 수평 전진하고 0.12초 안에 낮은 가드로 복귀한다',()=>{
  const {at,tips}=boxingArt;
  for(const t of [750,1250]){
    const span=tips.slice(at.indexOf(t-105),at.indexOf(t+120)+1);
    const heights=span.map(s=>s[5][1]),depths=span.map(s=>s[5][2]);
    assert.ok(Math.min(...heights)>=30&&Math.max(...heights)<=36);
    assert.ok(Math.max(...heights)-Math.min(...heights)<2);
    assert.ok(jabHeight(t/1000)>.65&&jabHeight(t/1000)<.8);
    assert.ok(span.every(s=>Math.abs(s[4][1]-61)<1&&Math.abs(s[4][0]+42)<1));
    assert.ok(depths[3]-depths[0]>40);
    for(let i=1;i<depths.length;i++)assert.ok(i<=3?depths[i]>depths[i-1]:depths[i]<depths[i-1]);
    assert.deepEqual(span.at(-1)[5],span[0][5]);
  }
});
test('발을 고정한 채 두 잽을 치며 주먹 위로 뛰면 피하고 착지하면 다시 맞는다',()=>{
  for(const kind of kinds){
    const {p,boss,w,until}=setup(kind);
    const start=boss.position.clone();
    until(1.47);p.startJump();
    until(1.74);assert.ok(p.height>1&&!w.incoming(p));
    until(1.75);assert.equal(w.contacts[0],'miss');
    assert.deepEqual(boss.position,start);
    until(2.20);assert.ok(p.height===0&&w.incoming(p));
    until(2.25);assert.deepEqual(w.contacts,['miss','hit']);
    assert.deepEqual(boss.position,start);
  }
});
test('훅과 꼬리의 진행 방향, 무릎 접지 및 8방향 4고도 2880칸을 확인한다',()=>{
  const {cols,rows,angles,at,tips}=boxingArt;
  assert.deepEqual(at,frames.map(f=>f.at));
  assert.deepEqual([boxingArt.split,boxingArt.shoulderStart],[split,shoulderStart]);
  assert.equal(at.length*8,cols*rows*3);
  const cell=(ms,spin=false)=>at.indexOf(ms,spin?shoulderStart:0);
  assert.ok(tips[cell(750)][5][2]>80&&tips[cell(1250)][5][2]>80);
  assert.ok(tips[cell(1590)][4][1]>tips[cell(1560,true)][4][1]+45);
  assert.ok(tips[cell(1750,true)][5][2]<0);
  assert.ok(tips[cell(2080,true)][5][0]>65&&tips[cell(2250,true)][5][0]<0);
  assert.ok(tips[cell(2625,true)][7][2]>70);
  for(let i=cell(2210,true);i<=cell(3040,true);i++)assert.ok(frames[i].yaw<frames[i-1].yaw);
  assert.ok(tips[cell(3040,true)][4][1]<12&&frames[cell(3040,true)].knee===1);
  const sweep=frames.slice(cell(4720),cell(5280)+1);
  assert.equal(sweep.at(-1).yaw-sweep[0].yaw,360);
  assert.ok(sweep.every((f,i)=>tips[cell(f.at)][7][1]<25&&(!i||sweep[i-1].yaw<f.yaw)));
  for(const angle of angles)for(const page of [0,1,2]){
    const {width,height,data}=PNG.sync.read(readFileSync('sprites/companion/tripo/boxing'+page+'_'+angle+'.png'));
    assert.deepEqual([width,height],[256*cols,264*rows]);
    for(let i=0;i<cols*rows;i++){
      const origin=i%cols*256+Math.floor(i/cols)*264*width;
      let area=0;
      for(let y=0;y<264;y++)for(let x=0;x<256;x++){
        if(!data[(origin+y*width+x)*4+3])continue;
        if(!x||x===255||!y||y===263)assert.fail('잘림 '+[angle,page,i]);
        area++;
      }
      assert.ok(area>7000,'빈 칸 '+[angle,page,i]);
    }
  }
});
