import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {blastoiseScore,compileScore,PatternClock} from '../src/boss-patterns.js';
import {returnDamage} from '../src/water-cannon.js';

const empty=new Set(),right=new Set(['KeyD']);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
function setup(gap=10){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position);
  boss.position.set(0,0,-gap);
  p.combat.targets.push(boss);
  p.lockTarget=boss;
  const run=(secs,keys=empty)=>{
    while(secs>1e-8){
      const dt=Math.min(secs,1/60);
      p.advance(dt,keys,0);
      secs-=dt;
    }
  };
  return {p,boss,w:boss.water,run,results:()=>boss.water.shells.map(s=>s.result)};
}
function block(stamina){
  const s=setup();
  s.run(3.35);
  s.p.combat.energy=30;
  s.p.stamina=stamina;
  s.p.startGuard(0);
  s.run(.65);
  return s;
}

test('9m부터 원거리 선택, 이미 준비 중인 공격 유지, 다음 근거리 순서 복귀',()=>{
  for(const gap of [8.999,9,12]){
    const {p,w,run}=setup(gap);
    run(1);
    assert.equal(w.far,gap>=9);
    p.position.z=gap<9?3:-3;
    run(.81);
    assert.equal(w.far,gap>=9);
  }
  const {w,boss,p,run}=setup();
  run(3.1);
  near(boss.position.z,-7.84);
  near(w.origin.z,boss.position.z);
  run(.5);
  assert.ok(boss.position.z>w.origin.z&&boss.position.z<-1.5);
  run(.4);
  near(boss.position.z,-boss.clearance);
  assert.equal(w.outcome,'hit');
  run(3.5);
  assert.equal(w.clock.move.id,'twin');
  assert.equal(w.shells.length,0);
  assert.ok(!p.hit);
});

test('네 발 모두 전진하면서 발사하고, 걷기를 마친 자리에서 어깨치기로 이어진다',()=>{
  for(const rate of [1,10,24,60,144]){
    const {p,w,boss}=setup();
    for(let i=0;i<3*rate;i++)w.advance(p,1/rate);
    assert.equal(w.shells.length,4);
    let previous=-10;
    for(const shot of w.shells){
      assert.ok(shot.marching&&shot.origin.z>previous&&shot.origin.z<boss.position.z);
      near(shot.yaw,0);
      previous=shot.origin.z;
    }
    near(boss.position.z,-7.84);
    assert.ok(!w.marching);
    w.advance(p,.1);
    near(w.origin.z,-7.84);
    near(boss.position.z,w.origin.z);
    w.advance(p,.9);
    near(boss.position.z,-boss.clearance);
  }
});

test('가까이 파고들면 밀지 않고 발을 멈춘다. 근거리 물대포와 기절 중에는 걷지 않는다',()=>{
  const {p,w,boss,run}=setup();
  run(1.6);
  assert.ok(w.marching&&boss.position.z>-10);
  p.position.z=boss.position.z+boss.clearance+.05;
  const hold=p.position.z;
  run(1.2);
  assert.ok(!w.marching&&w.shells.length===4&&w.shells.every(s=>!s.marching));
  near(p.position.z,hold);
  near(boss.position.z,hold-boss.clearance);
  const nearShot=setup(8);
  nearShot.run(2.8);
  near(nearShot.boss.position.z,-8);
  const interrupted=setup();
  interrupted.run(1.95);
  const at=interrupted.boss.position.clone();
  interrupted.boss.stun=2;
  interrupted.run(1);
  assert.ok(interrupted.boss.position.equals(at)&&!interrupted.w.marching);
  near(interrupted.w.walked,0);
});

test('프레임 길이에 관계없이 네 발과 어깨 한 번, 발사 0.3초, 낙하 0.375초 간격',()=>{
  for(const rate of [1,10,24,60,144]){
    const clock=new PatternClock(compileScore(blastoiseScore));
    const out=[];
    for(let i=0;i<rate*7;i++)clock.advance(1/rate,event=>out.push([event,Math.round(clock.time*1000)]),10);
    assert.deepEqual(out,[['tell',0],['lob',800],['lob',1100],['lob',1400],['lob',1700],['release',2100],['impact',3000],
      ['fall',3500],['fall',3875],['fall',4250],['fall',4625],['slam',5125]]);
  }
  for(const edit of [{count:0},{fallBeats:.5},{first:3},{fall:6},{intervalSeconds:0},{fall:10},{slamDelay:0},{stride:0},{recoil:.15}]){
    const copy=structuredClone(blastoiseScore);
    Object.assign(copy.moves.barrage.volley,edit);
    assert.throws(()=>compileScore(copy));
  }
});

test('좌우 교대 발사마다 당시 좌표를 저장하고 돌진 시작 뒤에는 조준하지 않는다',()=>{
  const {w,p,run,results}=setup();
  run(1.8);
  for(let i=1;i<=3;i++){p.position.x=i*1.5;run(.3);}
  assert.deepEqual(w.shells.map(s=>s.side),[0,1,0,1]);
  assert.deepEqual(w.shells.map(s=>s.aim.x),[0,1.5,3,4.5]);
  assert.ok(w.shells.every((s,i,a)=>!i||s.origin.x>a[i-1].origin.x));
  for(const s of w.shells)near(s.yaw,Math.atan2(s.aim.x-s.origin.x,s.aim.z-s.origin.z));
  run(.4);
  p.position.x=0;
  run(2.525);
  near(w.aim.x,4.5);
  assert.equal(w.outcome,'miss');
  assert.deepEqual(results(),['hit','miss','miss','miss']);
});

test('100으로 어깨와 낙탄 및 내려찍기 전부 방어, 매 타격 뒤 이동과 회피 봉쇄, 마지막에 지침',()=>{
  const {p,w,run,results}=block(100);
  const at=p.position.clone();
  near(p.blockDelay,.62);
  assert.equal(w.outcome,'block');
  for(let i=0;i<4;i++){
    near(p.stamina,80-15*i);
    p.dodge(right,0);
    run(i?.375:.50,right);
    assert.ok(!p.roll&&!p.hit&&p.position.equals(at));
    near(p.blockDelay,.4);
  }
  assert.deepEqual(results(),Array(4).fill('block'));
  near(p.stamina,20);
  run(.499);
  assert.equal(w.slamResult,'');
  run(.001);
  assert.equal(w.slamResult,'block');
  near(p.stamina,0);
  near(p.exhausted,3);
  assert.equal(p.guarding,false);
});

test('여섯 타의 방어 비용과 잔량 부족 시 방어 해제',()=>{
  for(const start of [99,80,79,65,56,35,20,19]){
    const {p,w,results,run}=block(start);
    run(2.125);
    const expected=[20,35,50,65,80,100].map(n=>start>=n?'block':'hit');
    assert.deepEqual([w.outcome,...results(),w.slamResult],expected);
    assert.ok(!p.guarding&&p.hit&&p.exhausted);
  }
});

test('내려찍기는 마지막 낙탄 0.5초 뒤 한 번, 앞선 꼬리 패링과 분리하고 구른 곳을 추적하지 않는다',()=>{
  for(const key of ['KeyA','KeyD',null]){
    const {p,w,boss,run}=setup();
    run(3.85);
    p.attemptParry();
    run(.25);
    const aim=w.slamAim.clone();
    if(key)p.dodge(new Set([key]),0);
    run(1.525);
    near(w.slamTime,-.5);
    assert.equal(w.clock.phase,'slam');
    run(.499);
    assert.equal(w.slamResult,'');
    run(.001);
    assert.equal(w.slamResult,key?'miss':'hit');
    assert.ok(aim.equals(w.slamAim));
    assert.equal(boss.hits,1);
    run(.46);
    assert.ok(!p.hit);
  }
});

test('내려찍기만 별도로 패링해도 반격 한 번, 시전 중 취소하면 후속타 없음',()=>{
  for(const skill of ['tail','guard','cancel']){
    const {p,w,boss,run}=setup();
    run(6.055);
    assert.ok(w.incoming(p));
    if(skill==='cancel')boss.stun=1;
    else if(skill==='guard'){p.combat.energy=20;p.startGuard(0);}
    else p.attemptParry();
    run(.54);
    assert.equal(w.slamResult,skill==='cancel'?'':'parry');
    assert.equal(boss.totalDamage,skill==='cancel'?0:returnDamage);
    if(skill==='tail')near(p.combat.energy,10);
  }
});

test('어깨를 막고 방어 키를 놓아도 첫 낙탄까지 경직 유지, 배리어를 다시 올려도 무효',()=>{
  const {p,run,results}=block(100);
  p.endGuard();
  const at=p.position.clone();
  p.startGuard(0);
  p.lightAttack(right,0);
  p.heavyAttack(right,0);
  p.startJump();
  p.dodge(right,0);
  run(.49,right);
  assert.ok(!p.guarding&&!p.roll&&!p.atk&&!p.jump&&p.position.equals(at));
  run(1.135,right);
  assert.deepEqual(results(),Array(4).fill('hit'));
  assert.ok(p.position.equals(at));
});

test('어깨 패링은 한 번만 반격하며 낙탄을 지우지 않는다. 꼬리와 배리어 모두 즉시 회피 가능',()=>{
  for(const guard of [false,true])for(const roll of [false,true]){
    const {p,w,boss,results,run}=setup();
    run(3.78);
    assert.ok(w.incoming(p));
    if(guard){p.combat.energy=30;p.startGuard(0);}
    else p.attemptParry();
    run(.22);
    assert.equal(w.outcome,'parry');
    near(p.blockDelay,0);
    near(p.stamina,100);
    if(roll){p.dodge(right,0);assert.ok(p.roll);}
    else p.endGuard();
    run(1.625);
    assert.deepEqual(results(),Array(4).fill(roll?'miss':'hit'));
    assert.equal(boss.totalDamage,returnDamage);
    if(!guard)near(p.combat.energy,10);
  }
});

test('리셋과 보스 기절은 하늘에 남은 물 포를 취소한다',()=>{
  for(const reset of [true,false]){
    const {boss,w,p,run}=setup();
    run(2.75);
    assert.equal(w.shells.length,4);
    if(reset)w.reset();
    else boss.stun=5;
    run(2.7);
    assert.ok(!p.hit&&w.shells.every(s=>s.result===''));
  }
});

for(const stem of ['barrage','march','hammer'])test(stem+' 네 고도와 여덟 방향의 크기, 경계와 기준점 검사',()=>{
  const base='sprites/companion/tripo/';
  const {cols,rows,angles,tips,rush,at,insets}=JSON.parse(readFileSync(base+stem+'.json'));
  const {w,h,shoulderCount}=JSON.parse(readFileSync(base+'atlas.json'));
  const cells=8*(at?at.length:tips.length+shoulderCount+rush.length-2);
  assert.equal(rows,Math.ceil(cells/cols));
  if(stem==='march'){
    const {march,markers}=compileScore(blastoiseScore).range.move;
    near(at[0],march.start);
    assert.ok(at.at(-1)<march.end&&at.every((v,i)=>!i||v>at[i-1]));
    assert.equal(tips.length,at.length);
    for(const {at:t,i} of markers.filter(m=>m.event==='lob')){
      const side=i%2,k=at.indexOf(t),end=at.findIndex(v=>v>=t+march.recoil-1e-9);
      assert.ok(k>0&&end>k);
      assert.ok(tips[k][side][1]<tips[k-1][side][1]-8);
      assert.ok(tips[end][side][1]>tips[end-1][side][1]+8);
    }
  }else if(at){
    const contact=at.indexOf(0);
    assert.ok(contact>0&&at.every((v,i)=>!i||v>at[i-1]));
    assert.ok(tips[contact][0][1]<16&&tips[contact-1][0][1]>24);
    assert.ok(tips.some(([v])=>v[1]>190));
    assert.ok(tips.every(([v])=>v[0]<0));
  }
  for(const a of angles){
    const {data,width,height}=PNG.sync.read(readFileSync(base+stem+'_'+a+'.png'));
    assert.deepEqual([width,height],[w*cols,h*rows]);
    for(let i=0;i<cells;i++){
      const start=i%cols*w+Math.floor(i/cols)*width*h;
      let area=0,bottom=0;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(!data[(start+y*width+x)*4+3])continue;
        if(!x||!y||x===w-1||y===h-1)assert.fail('잘림 '+a+'/'+i);
        area++;bottom=y;
      }
      assert.ok(area>10000);
      if(at&&a===0)assert.ok(Math.abs(bottom-(insets?.[1][i>>3]??0)-220)<=1);
    }
  }
});
