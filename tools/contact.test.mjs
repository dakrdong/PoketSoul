import test from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {Opponent,connects} from '../src/combat.js';
import {BlastoiseHero,BLASTOISE_MOVES} from '../src/blastoise-play.js';
import {boxingContains,surfRadius,jetProgress,jetPoint} from '../src/turtle-contact.js';
import {worldPoint,localOffset,strokePhase} from '../src/contact.js';
import {pilot} from '../src/attacks.js';
import {powers} from '../src/power.js';
import {battleEvents} from '../src/battle-events.js';

const keys=new Set();
// Use one target per run so each damage step must emit exactly one world contact.
for(const [actor,moves] of [['피카츄',{...pilot,...powers}],['거북왕',BLASTOISE_MOVES]]){
  for(const [id,spec] of Object.entries(moves)){
    const count=spec.hits?.length??spec.contacts?.length??1;
    if(!count)continue;
    test(actor+' '+id+' · 피해가 생긴 장에만 타격 신호와 접촉점이 한 번 나온다',()=>{
      for(const hit of [true,false]){
        const p=new Player(),hero=moves===BLASTOISE_MOVES?new BlastoiseHero(p):null;
        const target=new Opponent(0,hit?(hero?2.5:1):30,0);
        p.combat.targets=[target];p.yaw=0;
        const observe=battleEvents(),dt=1/60;
        observe(p,null,0);
        if(hero)hero.startMove(id,keys,Math.PI);
        else p._launchAtk(id,keys,0);
        for(let i=0;i<360&&(hero?hero.move:p.atk);i++){
          const before=target.hits;
          if(hero)hero.advance(dt,keys,Math.PI);
          else p.advance(dt,keys,0);
          const strikes=observe(p,null,dt).filter(e=>e.type==='strike');
          assert.equal(strikes.length,target.hits-before);
          for(const e of strikes){
            assert.equal(e.action,id);
            assert.equal(e.target,target);
            assert.ok(e.point&&Number.isFinite(e.point.length()));
          }
        }
        assert.ok(!(hero?hero.move:p.atk),'공격 회수 시간 초과');
        assert.equal(target.hits,hit?count:0);
      }
    });
  }
}

function heroScenario(move,coords,hz=240){
  const p=new Player(),hero=new BlastoiseHero(p);
  const targets=p.combat.targets=coords.map(([x,z])=>new Opponent(x,z,0));
  hero.startMove(move,keys,Math.PI);
  const records=targets.map(()=>[]);
  for(let i=0;i<6*hz&&hero.move;i++){
    hero.advance(1/hz,keys,Math.PI);
    targets.forEach(({hits},k)=>{
      if(hits>records[k].length)records[k].push({time:hero.age,point:p.combat.strike.point,front:hero.fronts[0]});
    });
  }
  assert.equal(hero.move,null);
  return records;
}
test('월드 타격 좌표는 8방향에서 같은 거리와 좌우 부호를 유지한다',()=>{
  for(let i=0;i<8;i++){
    const p=new Player();
    p.position.set(3,0,-2);
    p.yaw=i*Math.PI/4;
    const target=new Opponent(0,0,0);
    const check=(atk,x,z)=>{
      p.atk=atk;
      target.position.copy(worldPoint(p,x,0,z));
      const local=localOffset(p,target.position);
      assert.ok(Math.abs(local.x-x)<1e-8&&Math.abs(local.z-z)<1e-8);
      return connects(p,target);
    };
    assert.ok(check('atk4',.12,1.15));
    assert.ok(!check('atk4',.83,.85));
    assert.ok(!check('atk1',0,-1));
    assert.ok(check('atk3',0,-1.7));
    assert.ok(!check('atk5',0,1.83));
    target.isBoss=true;
    assert.ok(check('atk1',0,1.95));
    target.water={height:1.05};
    assert.ok(!check('atk1',0,1.95));
  }
});

test('각 참격이 양옆과 정면에 도착하는 순서와 중복 타격 방지',()=>{
  for(const atk of ['atk1','atk2','atk3','power1']){
    const p=new Player();
    p.yaw=0;
    const targets=p.combat.targets=[-.66,0,.66].map(x=>new Opponent(x,1.05,0));
    p._launchAtk(atk);
    const times=targets.map(()=>[]);
    for(let i=0;i<500&&p.atk;i++){
      p.advance(1/240,keys,0);
      targets.forEach((t,k)=>{if(t.hits>times[k].length)times[k].push(p.atkT);});
    }
    const [left,mid,right]=times;
    for(const hits of times)assert.equal(hits.length,atk==='power1'?2:1,atk);
    if(atk==='atk1')assert.ok(left[0]>mid[0]&&mid[0]>right[0]);
    else assert.ok(left[0]<mid[0]&&mid[0]<right[0],atk);
    if(atk==='power1')assert.ok(left[1]>mid[1]&&mid[1]>right[1]);
    else assert.ok(Math.abs(strokePhase(pilot[atk],pilot[atk].impact)-.5)<1e-9);
  }
});

test('잽과 크로스는 해당 팔의 좁은 경로에만 닿고 지면과 공중 대상을 구분한다',()=>{
  for(const [move,side] of [['jab',1],['cross',-1]]){
    assert.ok(boxingContains(move,side*.39,2.5));
    assert.ok(!boxingContains(move,-side*.79,2.5));
    assert.ok(!boxingContains(move,0,-.1));
    assert.ok(!boxingContains(move,0,2,1.5));
    const [front,flank,back]=heroScenario(move,[[0,2.8],[1.8,1.7],[0,-1]]);
    assert.equal(front.length,1);
    assert.equal(flank.length+back.length,0);
    assert.ok(front[0].point.z<2.8&&front[0].point.y>1);
  }
});
test('두 물대포는 발사 후 사거리를 따라 진행하고 한 표적은 한 번만 맞는다',()=>{
  for(const move of ['waterTwin','waterDrawback'])for(const hz of [240,60,20]){
    const h=BLASTOISE_MOVES[move],release=h.hits[0].at*h.dur;
    const [near,far,away,behind]=heroScenario(move,[[0,3],[0,7],[1.45,6],[0,-1]],hz);
    assert.equal(near.length,1);
    assert.equal(far.length,1);
    assert.equal(away.length+behind.length,0);
    assert.ok(near[0].time>release&&far[0].time>near[0].time+.09);
    for(const [hit,d] of [[near[0],3],[far[0],7]]){
      const jet=jetPoint(hit.front,1,jetProgress(hit.time-release));
      assert.ok(Math.abs(jet.z-d)<.19);
    }
  }
});
test('발사 뒤 옆으로 굴러도 이미 출발한 물대포의 경로와 단일 타격이 유지된다',()=>{
  const p=new Player(),hero=new BlastoiseHero(p);
  const front=new Opponent(0,8.6,0),side=new Opponent(8.6,0,0);
  p.combat.targets=[front,side];
  hero.startMove('waterTwin',keys,Math.PI);
  hero.advance(.51,keys,0);
  assert.equal(front.hits,0);
  assert.ok(hero.roll(new Set(['KeyD']),0));
  hero.advance(.15,keys,0);
  assert.equal(front.hits,1);
  assert.equal(side.hits,0);
  assert.equal(p.combat.strike.action,'waterTwin');
  assert.ok(Math.abs(p.combat.strike.point.x)<.001);
});
test('파도타기는 먼 표적부터 돌아오며 충격파 바깥에 폭발 피해가 없다',()=>{
  const spec=BLASTOISE_MOVES.surf;
  for(const hz of [240,60,20]){
    const [near,far,out]=heroScenario('surf',[[0,3],[0,6],[0,7.8]],hz);
    assert.deepEqual([near.length,far.length,out.length],[3,2,0]);
    assert.ok(near[0].time<far[0].time&&near[1].time>far[1].time);
    for(const [hits,d] of [[near,3],[far,6]])for(const hit of hits.slice(0,2)){
      const radius=surfRadius(spec,hit.time/spec.dur);
      assert.ok(Math.abs(radius-(d-hit.front.position.z))<.13);
    }
  }
});
test('오른주먹의 바닥 충격은 전방 오른쪽에만 있고 등 뒤나 반대쪽까지 퍼지지 않는다',()=>{
  const hits=heroScenario('hammer',[[-.92,2.5],[1.1,2.5],[0,-1]]);
  assert.deepEqual(hits.map(a=>a.length),[1,0,0]);
});
test('거북왕 연계와 회전 공격은 느린 렌더 프레임에서도 명중 횟수를 보존한다',()=>{
  for(const hz of [240,60,20]){
    for(const [id,z,n] of [['lowTail',2.4,1],['spinCombo',2.5,3],['roll',3.9,1],
      ['shoulder',4,1],['shell',2.8,4],['ironCounter',2.48,2],['hydro',8,4]]){
      const [hits]=heroScenario(id,[[0,z]],hz);
      assert.equal(hits.length,n,id+' at '+hz);
    }
  }
});
