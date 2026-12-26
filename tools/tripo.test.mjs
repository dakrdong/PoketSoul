import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {movementPose,motionDemo} from '../src/tripo-motion.js';
import {Player,modelStrides as strides} from '../src/movement.js';

test('트리포 스페이스 입력과 반복 시연이 같은 구르기 높이와 시작 자세를 쓴다',()=>{
  const p=new Player(strides,{strafe:true}),keys=new Set(['KeyW','ShiftLeft']);
  for(let i=0;i<16;i++)p.advance(1/60,keys,0);
  assert.equal(movementPose(p,0,true)[0][0],'Run');
  p.dodge(keys,0);
  assert.equal(movementPose(p,0,true)[0][0],'Down');
  for(let i=0;i<16;i++)p.advance(1/60,keys,0);
  const demo=motionDemo('roll',.21+.465*p.roll,strides);
  assert.equal(demo.motion,'roll');
  assert.equal(demo.height,0);
  assert.equal(p.height,0);
  assert.ok(Math.abs(demo.pose.roll-p.roll)<1e-6);
  assert.deepEqual(movementPose(p,0,false),demo.layers);
  for(let i=0;i<14;i++)p.advance(1/60,new Set(),0);
  assert.equal(movementPose(p,0,false)[0][0],'Idle');
  const motions=new Set();
  for(let i=0;i<384;i++){
    const sample=motionDemo('gaits',i/60,strides);
    motions.add(sample.motion);
    assert.ok(Math.abs(sample.layers.reduce((n,a)=>n+a[2],0)-1)<1e-6);
  }
  assert.deepEqual([...motions],['idle','walk','run','roll']);
});

test('3D 피카츄는 카메라 정면을 유지하며 옆걸음과 뒷걸음을 한다',()=>{
  for(const az of [0,.73,-2.8]){
    const forward=new Vector3(-Math.sin(az),0,-Math.cos(az));
    const right=new Vector3(Math.cos(az),0,-Math.sin(az));
    for(const [keys,x,z] of [[['KeyA'],-1,0],[['ArrowRight'],1,0],[['KeyS'],0,-1],
      [['ArrowUp'],0,1],[['KeyD','ArrowDown'],1,-1]]){
      const p=new Player(strides,{strafe:true});
      p.advance(.01,new Set(),az);
      assert.equal(p.yaw,0);
      p.advance(.01,new Set(keys),az);
      assert.equal(p.yaw,az+Math.PI);
      const expected=right.clone().multiplyScalar(x).addScaledVector(forward,z).normalize();
      assert.ok(p.velocity.clone().normalize().distanceTo(expected)<1e-8);
      assert.ok(Math.abs(p.velocity.length()-(strides.pace?.walk??2.55))<1e-8);
      assert.equal(p.step>Math.PI,z<0);
      p.advance(.01,new Set(),az+.4);
      assert.equal(p.yaw,az+.4+Math.PI);
      assert.equal(p.velocity.length(),0);
    }
  }
  const other=new Player();
  other.advance(.01,new Set(['KeyD']),0);
  assert.equal(other.yaw,Math.PI/2);
});
