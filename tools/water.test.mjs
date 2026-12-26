import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {Opponent} from '../src/combat.js';
import {blastoiseScore,compileScore,PatternClock} from '../src/boss-patterns.js';
import {returnDamage} from '../src/water-cannon.js';

const empty=new Set();
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
function setup(gap=7){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position);
  boss.position.set(0,0,-gap);
  p.combat.targets.push(boss);
  p.lockTarget=boss;
  const advance=(secs,keys=empty)=>{
    while(secs>1e-8){const delta=Math.min(secs,1/60);p.advance(delta,keys,0);secs-=delta;}
  };
  return {p,boss,water:boss.water,advance};
}

test('정박 두 번과 엇박 한 번의 순서 및 타격 시점은 시간 간격과 무관하다',()=>{
  for(const hz of [10,24,30,60,144]){
    const clock=new PatternClock(compileScore(blastoiseScore));
    const events=[];
    for(let i=0;i<24*hz;i++)clock.advance(1/hz,(event,move)=>{
      if(event==='impact')events.push([move.id,(i+1)/hz]);
    });
    assert.deepEqual(events.map(([id])=>id),['twin','twin','drawback','twin','twin','drawback']);
    for(const [i,t] of [3,7,11.25,15,19,23.25].entries()){
      assert.ok(events[i][1]>=t-1e-8&&events[i][1]<t+1/hz+1e-8);
    }
  }
});

test('준비 자세 재탕, 같은 자세 늘이기, 잘못된 박과 없는 분기를 거부한다',()=>{
  for(const edit of [
    s=>s.moves.twin.tell=s.moves.drawback.tell,
    s=>s.moves.drawback.poses=[[0,1],[.1,1],[1,2],[1.33,3],[2,4]],
    s=>s.moves.twin.signal=3,
    s=>s.moves.twin.impact=4.2,
    s=>s.moves.twin.recover=4,
    s=>s.order.push('missing')
  ]){
    const s=structuredClone(blastoiseScore);
    edit(s);
    assert.throws(()=>compileScore(s));
  }
});

test('발사 이전에는 무해하고 명중은 양쪽을 합쳐 한 번, 다음 공격 전 회복 보장',()=>{
  const {p,water,advance}=setup();
  advance(2.35);
  assert.equal(water.clock.phase,'signal');
  assert.equal(water.pose,4);
  advance(.2);
  assert.equal(water.clock.phase,'flight');
  assert.equal(water.pose,5);
  advance(.44);
  assert.ok(!p.hit);
  advance(.01);
  assert.equal(water.outcome,'hit');
  assert.ok(p.hit);
  advance(.65);
  assert.ok(!p.hit&&water.clock.phase==='recover');
  advance(.65);
  assert.ok(!p.hit&&water.clock.phase==='rest');
});

test('구르기·이동은 이미 발사된 물줄기의 지점을 바꾸지 않는다',()=>{
  for(const key of ['KeyA','KeyD','KeyW','KeyS']){
    const {p,water,advance}=setup();
    advance(2.55);
    const aim=water.aim.clone();
    p.dodge(new Set([key]),0);
    near(p.stamina,80);
    advance(.52);
    assert.ok(!p.hit&&!p.parrying&&water.outcome==='miss');
    assert.ok(water.aim.equals(aim));
  }
  const {p,water,advance}=setup(1.5);
  advance(2.7);
  p.dodge(empty,0);
  advance(.31);
  assert.equal(water.outcome,'evade');
});

test('0.22초 경계에서 방향과 거리에 무관하게 꼬리 패링 우선, 근접 중복 피해 없음',()=>{
  for(const gap of [1.5,7,8.99])for(const direction of ['KeyA','KeyD','KeyW','KeyS']){
    const {p,boss,water,advance}=setup(gap);
    advance(2.779);
    assert.ok(!water.incoming(p));
    advance(.001);
    assert.ok(water.incoming(p));
    p.yaw={KeyA:-1.57,KeyD:1.57,KeyW:3.14,KeyS:0}[direction];
    p.attemptParry();
    assert.ok(p.parrying&&!p.roll&&!water.incoming(p));
    assert.equal(p.combat.energy,10);
    advance(1);
    assert.equal(water.outcome,'parry');
    assert.equal(boss.hits,1);
    assert.equal(boss.totalDamage,returnDamage);
    assert.equal(p.combat.energy,10);
  }
});

test('빗나간 조준, 지침 상태에서는 패링이 발생하지 않는다',()=>{
  const {p,advance}=setup();
  advance(2.84);
  p.position.x=1.5;
  p.dodge(empty,0);
  assert.ok(!p.parrying&&p.roll);
  const tired=setup();
  tired.advance(2.85);
  tired.p.spendStamina(100);
  tired.p.attemptParry();
  tired.advance(.16);
  assert.ok(tired.p.hit&&!tired.p.parrying);
});

test('전방 배리어는 일찍 막으면 흡수, 직전이면 반사, 뒤쪽과 전기 부족은 피격',()=>{
  for(const [t,az,e,result] of [[2,0,20,'block'],[2.85,0,20,'parry'],[2.85,Math.PI,20,'hit'],[2.85,0,0,'hit']]){
    const {p,boss,water}=setup();
    p.lockTarget=null;
    p.combat.energy=e;
    p.advance(t,empty,az);
    p.startGuard(az);
    const held=3.55-t;
    p.advance(held,empty,az);
    assert.equal(water.outcome,result);
    assert.equal(boss.hits,Number(result==='parry'));
    if(result!=='hit')near(p.combat.energy,e-held*3);
  }
});

test('마비, 처치, 허수아비 전환과 리셋에서 진행 중인 공격을 물려받지 않는다',()=>{
  const {p,water,boss,advance}=setup();
  advance(2.8);
  boss.stun=1;
  advance(.3);
  assert.equal(water.clock.phase,'idle');
  assert.ok(!p.hit&&!water.incoming(p));
  boss.stun=0;
  advance(2.82);
  boss.hp=0;
  advance(.22);
  assert.ok(!p.hit);
  p.combat.targets[0]=new Opponent(0,-3,0);
  advance(5.05);
  assert.equal(p.water,undefined);
  assert.equal(p.orbs.shots.length,1);
  p.reset();
  assert.ok(!p.water&&!p.orbs.shots.length);
});

test('물대포 시트의 네 고도, 여섯 자세, 다섯 시선, 여덟 방향에서 잘림 및 접지 검사',()=>{
  const base='sprites/companion/tripo/water';
  const {cols,rows,tips,angles,views}=JSON.parse(readFileSync(base+'.json'));
  assert.equal(views.length*(tips.length-1)*8,cols*rows);
  const {w,h}=JSON.parse(readFileSync('sprites/companion/tripo/atlas.json'));
  for(const angle of angles){
    const {width,height,data}=PNG.sync.read(readFileSync(base+'_'+angle+'.png'));
    assert.deepEqual([width,height],[w*cols,h*rows]);
    for(let cell=0;cell<cols*rows;cell++){
      const left=cell%cols*w,top=Math.floor(cell/cols)*h;
      let area=0,bottom=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(!data[((top+y)*width+left+x)*4+3])continue;
        if(x===0||x===w-1||!y||y===h-1)assert.fail('잘림 '+angle+'/'+cell);
        area++;
        bottom=y;
      }
      assert.ok(area>10000);
      if(angle===0)assert.ok(Math.abs(bottom-220)<=1,'발 위치 '+bottom);
    }
  }
});

test('첫 패링의 타격 정지가 다음 정박과 엇박을 밀지 않는다',()=>{
  const {p,water,advance}=setup();
  advance(2.85);p.attemptParry();advance(.15);
  assert.equal(water.outcome,'parry');
  advance(3.99);
  near(water.remaining,.01);
  advance(.01);assert.equal(water.outcome,'hit');
  advance(4);
  near(water.remaining,.25);
  assert.equal(water.clock.move.id,'drawback');
  advance(.25);
  assert.equal(water.outcome,'hit');
});
