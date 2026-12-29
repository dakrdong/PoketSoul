import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {fortressEffects} from '../src/fortress-fx.js';
import {echoes,groupOf,fortressMoves,rallyBlast} from '../src/fortress.js';
import {shieldPose} from '../src/guard.js';
import {parryRecovery,missPoseTime} from '../src/movement.js';

test('메아리포 세 박자 모두 첫 섬광부터 발사 직전까지 각 포신의 발광 유지',()=>{
  const seen=new Set(),ports=Array.from({length:16},(_,i)=>({tip:new Vector3(i,5,0),direction:new Vector3(0,0,1)}));
  const stage={calm:true,emit(tip,kind,strength){if(strength>0)seen.add(tip)},project:p=>({depth:.05,world:p})};
  for(const move of echoes)for(const beat of move.beats)for(let n=0;n/60<3-.32;n++){
    seen.clear();
    const time=beat.at-3+n/60;
    fortressEffects(stage,{fort:{shots:[],down:0},ports,clock:{move,time}});
    for(const [j,p] of ports.entries())if(groupOf(j)===beat.i)assert.ok(seen.has(p.tip));
  }
});

test('포격전은 기존 충전 시간이 지나고 남은 140ms에 빔이 지나간다',()=>{
  const m=fortressMoves.rally;
  for(const {i,at} of m.beats){
    assert.ok(m.markers.find(x=>x.i===i&&x.event==='launch').at<rallyBlast(at));
    assert.ok(Math.abs(at-rallyBlast(at)-.14)<1e-7);
  }
});
test('헛패링은 준비 자세에만 배리어가 생기며 성공한 순간에만 번쩍인다',()=>{
  assert.equal(shieldPose({parryMiss:parryRecovery}).flash,false);
  assert.equal(shieldPose({parryMiss:parryRecovery-missPoseTime-.001}),null);
  assert.equal(shieldPose({parrying:true,atkT:.1,parryLatch:0}).flash,true);
});
