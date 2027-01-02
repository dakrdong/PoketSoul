import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {BeamClash,cutSeconds,pushSeconds,burstSeconds} from '../src/beam-clash.js';
import {pumpKey,contestKey,getUp,pumpKeys,strikeAt,dropAt,skipAt} from '../src/pump-motion.js';
import {pumpRig} from '../src/pump-rig.js';
import ink from '../sprites/companion/hydro-ink.json' with {type:'json'};

test('입으로 모으고 쏘는 장면만 전용 자세를 사용한다',()=>{
  const w={active:true,hydro:{close:2,stop:5.8},clock:{move:{impact:5,recover:7.6}}};
  const at=t=>{w.clock.time=t;return pumpKey(w);};
  assert.equal(at(1.99),undefined);
  assert.equal(at(2),'ready');
  assert.equal(at(4.99),'breath');
  assert.equal(at(5),'snap');
  assert.equal(at(5.12),'recoil');
  assert.equal(at(7.6),undefined);
  w.hydro=null;
  assert.equal(at(3),undefined);
  w.flood={stop:8};w.clock.move.recover=10.5;
  assert.equal(at(0),'ready');
  assert.equal(at(4.99),'breath');
  assert.equal(at(5),'snap');
  assert.ok(new Set(Array.from({length:36},(_,i)=>at(5+i/12))).size>=6);
  assert.equal(at(10.5),undefined);
  w.active=false;
  assert.equal(at(1),undefined);
});
test('여덟 방향 네 높이의 양쪽 입 좌표와 새 그림의 좌표를 확인한다',()=>{
  for(const polygons of Object.values(ink))for(const [color,...xy] of polygons){
    assert.match(color,/^[idbmlhwgctvrp]$/);
    assert.ok(xy.length>=6&&xy.length%2===0&&xy.every(Number.isFinite));
  }
  for(const giant of [false,true])for(let t=0;t<4;t++)for(let d=0;d<8;d++){
    for(const key of Object.keys(pumpKeys)){
      const r=pumpRig(key,giant,t,d),s=pumpRig(key,giant,t,(8-d)%8);
      assert.ok(r.mouthX===-s.mouthX);
      assert.equal(r.mouthHeight,s.mouthHeight);
      assert.ok(Math.abs(r.mouthX)<r.cx&&r.mouthHeight>0&&r.mouthHeight<r.ground);
    }
  }
});

for(const giant of [false,true])test((giant?'거대형':'일반형')+' 전격 직격과 포물선, 착지, 재도약, 다운 복귀',()=>{
  const c=new BeamClash();
  const boss={position:new Vector3(0,0,-(giant?17.05:8.4)),hits:0,receive(n){this.hits++;assert.equal(n,80);}};
  const w={boss,reset(){}},p={position:new Vector3()};
  const end=boss.position.clone();
  c.active=true;c.giant=giant;c.mark=end;c.taps=c.target;
  function at(t){
    c.advance(cutSeconds+pushSeconds+t-c.age,w,p);
    return contestKey(c);
  }
  assert.equal(at(strikeAt),'collapse');
  const z=boss.position.z;
  assert.ok(z>end.z+1.5);
  assert.equal(at(strikeAt+.06),'struck');
  assert.equal(boss.position.y,0);
  assert.equal(at(.7),'topple');
  assert.ok(boss.position.y>1.4&&boss.position.z<z);
  assert.equal(at(dropAt),'land');
  assert.ok(boss.position.distanceTo(end)<1e-7);
  assert.equal(at(dropAt+.15),'bounce');
  assert.ok(boss.position.y>.2);
  assert.equal(at(skipAt),'flat');
  assert.ok(boss.position.distanceTo(end)<1e-7);
  assert.equal(at(1.6),'rest');
  at(burstSeconds);
  assert.deepEqual(boss.position,end);
  assert.equal(c.downed,boss);
  assert.equal(boss.hits,1);
  assert.equal(boss.stun,5);
  assert.equal(getUp(.55),'sit');
  assert.equal(getUp(.38),'pushUp');
  assert.equal(getUp(.02),'ready');
  c.reset();
  assert.equal(c.downed,null);
});
