import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {PatternClock,compileScore,blastoiseScore} from '../src/boss-patterns.js';
import {returnDamage} from '../src/water-cannon.js';
import {hydroArt,hydroFrame,curtainX,hydroRange,jetRadius,pumpRadius} from '../src/hydro.js';

const empty=new Set(),right=new Set(['KeyD']);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
function setup(hz=60){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position);
  boss.position.set(0,0,-6.25);
  const w=boss.water;
  w.clock.openWithHydro=true;
  p.lockTarget=boss;
  p.combat.targets.push(boss);
  let time=0;
  function until(end){
    while(time<end-1e-9){
      const dt=Math.min(1/hz,end-time);
      p.advance(dt,empty,0);
      time+=dt;
    }
  }
  return {p,w,boss,until};
}

test('중거리는 정박 두 번과 엇박 뒤 봉쇄를 한 번 끼워 넣고 기본 순서로 복귀한다',()=>{
  for(const gap of [3.2,3.201,6,8.999,9]){
    const clock=new PatternClock(compileScore(blastoiseScore)),names=[];
    const start=(e,m)=>{if(e==='tell')names.push(m.id);};
    clock.advance(12.9,start,6);
    clock.advance(.1,start,gap);
    const id=gap<=3.2?'boxing':gap>=9?'barrage':'hydro';
    assert.deepEqual(names,['twin','twin','drawback',id]);
    clock.advance(clock.move.next,start,6);
    assert.equal(clock.move.id,'twin');
  }
  const s=structuredClone(blastoiseScore);
  s.moves.hydro.hydro.close=5.3;
  assert.throws(()=>compileScore(s));
});

test('좁아지는 두 줄기의 안팎과 중앙 공격은 최초 정면을 기준으로 고정된다',()=>{
  const {p,boss,w,until}=setup();
  until(1.8);
  const edge=curtainX(w,6.25);
  assert.ok(edge>4);
  until(2.4);
  assert.ok(curtainX(w,6.25)<edge);
  for(const s of [-1,1]){
    p.position.x=s*(curtainX(w,6.25)+jetRadius+.01);
    assert.ok(!hydroRange(w,p,true));
    p.position.x=s*(curtainX(w,6.25)+jetRadius-.01);
    assert.ok(hydroRange(w,p,true));
  }
  p.position.x=0;
  until(5.6);
  p.position.x=pumpRadius+.02;
  until(5.93);
  assert.ok(!w.incoming(p));
  near(boss.yaw,0);
  until(6.81);
  assert.equal(w.outcome,'miss');
  near(boss.position.z,-6.97);
});

test('양옆에서 봉쇄를 뚫는 구르기와 중앙 구르기, 늦은 진입 피격을 프레임별로 구분한다',()=>{
  for(const hz of [10,30,60,144]){
    for(const dir of [right,new Set(['KeyA'])]){
      const {p,w,until}=setup(hz);
      until(2.55);p.dodge(dir,0);until(6.85);
      assert.equal(w.curtainResult,'evade');
      assert.equal(w.outcome,'miss');
      assert.ok(Math.abs(p.position.x)>2.4);
    }
    const {p,w,until}=setup(hz);
    until(5.69);p.dodge(right,0);until(6.2);
    assert.ok(['miss','evade'].includes(w.outcome)&&!p.parrying);
    p.position.x=0;
    until(6.29);assert.equal(w.outcome,'hit');
    until(6.79);assert.ok(!p.hit);
  }
});

test('양옆 물줄기는 가드 스태미나를 깎고 하이드로펌프는 가득 찬 배리어도 관통한다',()=>{
  const a=setup();
  a.p.combat.energy=30;
  a.until(2.3);a.p.position.x=1.56;
  a.p.startGuard(0);
  a.until(3.01);
  assert.equal(a.w.curtainResult,'block');
  assert.ok(a.p.stamina<=76&&a.p.guarding);
  const {p,w,until}=setup();
  p.combat.energy=50;
  until(5.6);p.startGuard(0);until(6.001);
  assert.equal(w.outcome,'hit');
  assert.ok(!p.guarding&&p.hit);
  near(p.stamina,100);
});

test('발사 직전 0.22초에도 중앙 분사는 꼬리와 배리어를 모두 뚫는다',()=>{
  for(const guard of [true,false]){
    const {p,boss,w,until}=setup();
    if(guard)p.combat.energy=20;
    until(5.779);assert.ok(!w.incoming(p));
    until(5.78);assert.ok(w.incoming(p));
    assert.equal(w.parryLead(p),null);
    if(guard)p.startGuard(0);else assert.ok(!p.attemptParry());
    assert.ok(w.incoming(p));
    until(6.15);
    assert.equal(w.outcome,'hit');
    assert.ok(!w.reflected&&!w.parry);
    if(!guard)near(p.combat.energy,0);
    until(8.79);
    assert.equal(boss.hits,0);
    near(boss.totalDamage,0);
    near(boss.position.z,-6.97);
    assert.ok(!p.hit);
    until(8.8);assert.equal(w.clock.move.id,'twin');
  }
});

test('봉쇄 중 마비가 걸리면 잔여 물줄기와 패링 판정이 남지 않는다',()=>{
  const {p,boss,w,until}=setup();
  until(2.45);
  boss.stun=2;
  until(3.7);
  assert.ok(!w.hydro&&!w.incoming(p)&&!w.outcome&&!w.curtainResult);
});

test('양쪽 포구와 입 위치, 봉쇄·역류·회복 960칸의 잘림과 발 위치',()=>{
  const {cols,rows,tips,angles,insets,at,turn}=hydroArt;
  assert.equal(at.length*8,cols*rows);
  assert.equal(at.length,30);
  for(const seq of [at.slice(0,turn),at.slice(turn)])assert.ok(seq.every((v,i)=>!i||v>seq[i-1]));
  assert.ok(tips[at.indexOf(800)][1][0]>tips[at.indexOf(1940)][1][0]+16);
  assert.ok(tips[at.indexOf(2650)][5][1]>tips[at.indexOf(2750)][5][1]+25);
  for(const [pitch,angle] of angles.entries()){
    const {width,height,data}=PNG.sync.read(readFileSync('sprites/companion/tripo/hydro_'+angle+'.png'));
    assert.deepEqual([width,height],[256*cols,264*rows]);
    for(let i=0;i<cols*rows;i++){
      const origin=i%cols*256+Math.floor(i/cols)*264*width;
      let bottom=0,area=0;
      for(let y=0;y<264;y++)for(let x=0;x<256;x++){
        if(!data[(origin+y*width+x)*4+3])continue;
        if(!x||x===255||!y||y===263)assert.fail('잘림 '+[angle,i]);
        bottom=y;area++;
      }
      assert.ok(area>8500,'빈 칸 '+[angle,i]);
      if(!angle)assert.ok(Math.abs(bottom-insets[pitch][i>>3]-220)<=2);
    }
  }
});
