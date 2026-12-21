import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {classicMotion} from '../src/classic-motion.js';
const pose=p=>classicMotion(p,{clip:'run',index:0});
for(const sprint of [false,true])for(const side of [-1,1]){
  test((sprint?'달리기 앞구르기':'걷기 옆구르기')+(side<0?' 왼쪽':' 오른쪽'),()=>{
    const p=new Player(undefined,{strafe:true,faceSprint:true}),keys=new Set([side<0?'KeyA':'KeyD']);
    if(sprint)keys.add('ShiftLeft');
    const az=.32;
    p.advance(.15,keys,az);
    assert.equal(pose(p).clip,sprint?'run':'sidestep');
    const start=p.position.clone();
    p.dodge(keys,az);
    assert.equal(p.rollSide,sprint?0:side);
    keys.clear();
    const indices=[];
    while(p.roll){
      const f=pose(p);
      assert.equal(f.clip,sprint?'roll':'sideRoll');
      assert.equal(p.yaw,sprint?az+side*Math.PI/2:az+Math.PI);
      indices.push(f.index);
      p.advance(1/120,keys,az);
    }
    const delta=p.position.clone().sub(start);
    assert.ok(Math.abs(delta.length()-2.6)<.001);
    assert.ok(Math.abs(delta.x-side*2.6*Math.cos(az))<.001);
    assert.deepEqual(indices,[...indices].sort((a,b)=>a-b));
    assert.equal(new Set(indices).size,sprint?23:12);
  });
}
test('배리어 전개와 보행 및 백스텝',()=>{
  const p=new Player(undefined,{strafe:true});
  p.combat.energy=10;p.startGuard(0);
  assert.deepEqual(pose(p),{clip:'barrier',index:0});
  p.advance(.3,new Set(),0);
  assert.ok(pose(p).index>=4);
  p.advance(.1,new Set(['KeyD']),0);
  assert.equal(pose(p).clip,'guardwalk');
  p.endGuard();p.advance(.25,new Set(),0);
  p.dodge(new Set(['KeyS','ShiftLeft']),0);
  assert.equal(pose(p).clip,'backstep');
});

import {screwLift,screwOffset} from '../src/classic-motion.js';
test('스크류 회전 도약·착지와 몸통 축 보정',()=>{
  assert.equal(screwLift(0),0);
  assert.equal(screwLift(1),0);
  assert.equal(screwLift(11.5/24),.34);
  for(const start of [0,12]){
    const axis=Array(24).fill(60);
    for(let f=2;f<=9;f++){
      axis[start+f]=56+f%8;
      assert.equal(axis[start+f]-screwOffset(axis,start+f),60);
      assert.ok(screwLift(f/12)>0);
    }
    assert.equal(screwOffset(axis,start),0);
    assert.equal(screwOffset(axis,start+11),0);
  }
});

test('기존 도트 달리기 8방향과 Shift 전환',()=>{
  for(const az of [0,.73,-2.7])for(const [i,input] of ['S','SD','D','WD','W','WA','A','SA'].entries()){
    const p=new Player(undefined,{strafe:true,faceSprint:true});
    const keys=new Set([...input].map(k=>'Key'+k));
    p.advance(.1,keys,az);
    keys.add('ShiftRight');
    const start=p.step;
    p.advance(1/60,keys,az);
    assert.ok(Math.cos(p.yaw-az-i*Math.PI/4)>.99999);
    assert.equal(pose(p).clip,'run');
    assert.equal(p.gaitForward,1);
    assert.ok((p.step-start+2*Math.PI)%(2*Math.PI)<.5);
    keys.delete('ShiftRight');
    p.advance(1/60,keys,az);
    assert.equal(p.yaw,az+Math.PI);
    if(/[AD]/.test(input))assert.equal(pose(p).clip,'sidestep');
  }
});

test('+30도 후면 보행은 같은 한 주기를 앞뒤로 재생하고 다른 시점과 달리기는 유지한다',()=>{
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const base={clip:'run',index:6};
  const cycle=key=>{
    const result=[];
    p.reset();
    for(let i=0;i<80;i++){
      p.advance(1/120,new Set([key]),0);
      for(const pitch of [0,1,3])assert.equal(classicMotion(p,base,pitch,4),base);
      assert.equal(classicMotion(p,base,2,3),base);
      const f=classicMotion(p,base,2,4);
      if(result.at(-1)!==f.rearFrame)result.push(f.rearFrame);
    }
    return result.slice(0,8);
  };
  const forward=cycle('KeyW');
  for(let i=0;i<24;i++){
    const frame=classicMotion(p,{...base,travel:i/8},2,4);
    assert.equal(frame.rearFrame,i%8);
    assert.equal(frame.index,base.index);
  }
  assert.equal(new Set(forward).size,8);
  assert.deepEqual(cycle('KeyS'),forward.reverse());
  p.advance(1/60,new Set(['KeyW','ShiftLeft']),0);
  assert.equal(classicMotion(p,base,2,4),base);
});

import {sideHopClock} from '../src/classic-motion.js';
for(const key of ['KeyA','KeyD']){
  test(key+' 옆뛰기 양발 도약과 입력 해제 착지',()=>{
    const p=new Player(undefined,{strafe:true,faceSprint:true});
    const clock=sideHopClock(),dt=1/120;
    const tick=keys=>{
      p.advance(dt,new Set(keys),0);
      return clock(p,pose(p),dt);
    };
    const frames=Array.from({length:57},()=>tick([key]));
    assert.deepEqual([...new Set(frames.map(f=>f.index))],key==='KeyA'?[4,5,6,7]:[0,1,2,3]);
    assert.ok(Math.abs(Math.max(...frames.map(f=>f.lift))-.115)<.001);
    assert.ok(Math.abs(p.position.length()-2.55*.70*57*dt)<1e-6);
    assert.ok(frames.filter(f=>f.lift===0).length>=19);
    for(let i=0;i<15;i++)tick([key]);
    let height=tick([key]).lift;
    assert.ok(height>0);
    for(let i=0;i<24;i++){
      const h=tick([]).lift??0;
      assert.ok(h<=height);
      height=h;
    }
    assert.equal(height,0);
    assert.equal(p.height,0);
  });
}
