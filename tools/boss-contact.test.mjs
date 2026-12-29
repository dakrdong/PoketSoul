import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {markStrike} from '../src/boss-contact.js';
import {salvoFront} from '../src/gmax-fire-fx.js';
import {focus} from '../src/gmax-fire.js';
import {meleeWake,strikeFlash} from '../src/strike-fx.js';
import {lanes} from '../src/turtle-contact.js';

function scene(){
  const w={clock:{time:3.5-focus/2,cursor:0,move:{markers:[{at:3.5,event:'burst'}]}},
    boss:{position:new Vector3(),yaw:0},fire:{locked:true,n:new Vector3(0,0,1),target:new Vector3(0,0,9)}};
  const p={position:new Vector3(0,0,6),height:.1};
  return [w,p];
}
test('타격점은 피격 시점에 고정되고 회피·엄폐·빗나감에는 표시하지 않는다',()=>{
  for(const r of ['evade','miss','cover',null,'shelter']){
    const [w,p]=scene();
    markStrike(w,p,r);
    assert.equal(w.strike,undefined);
  }
  for(const r of ['parry','block','hit']){
    const [w,p]=scene();
    markStrike(w,p,r,.4);
    const t=w.clock.time;
    p.position.z+=4;
    assert.deepEqual(w.strike,{at:t,result:r,x:0,y:.5,z:5.77});
    w.clock.time+=.16;
    strikeFlash({world:true,project(){assert.fail('지난 타격을 다시 표시함')}},w);
  }
});
test('일제 사격 선두는 고정한 조준축을 따라 현재 거리에서 도착하며 엄폐물 앞면에서 끊긴다',()=>{
  const [w,p]=scene();
  p.position.x=.52;
  const a=salvoFront(w,p);
  assert.ok(Math.abs(a.u-.5)<1e-7);
  assert.deepEqual(a.target.toArray(),[0,0,6]);
  w.clock.time=3.5;
  p.position.z=13.45;
  const b=salvoFront(w,p);
  assert.equal(b.u,1);
  assert.ok(Math.abs(b.target.z-10.8)<1e-6);
  assert.ok(b.limit);
  w.fire.locked=false;
  assert.equal(salvoFront(w,p),null);
  w.fire.locked=true;
  w.clock.cursor++;
  assert.equal(salvoFront(w,p),null);
});
test('직선 공격의 끝과 너비는 일반·거다이맥스 양쪽에서 동일한 피격 범위를 사용한다',()=>{
  for(const scale of [1,2])for(const event of ['cross','shoulder','bash','tumble']){
    const [w]=scene(),dots=[];
    w.scale=scale;
    const line={beam(){},tube(){return this},along(a,b){dots.push(a.world,b.world);return this}};
    const stage={world:true,stream:line,local:({position:p},x,y,z)=>({depth:5,scale:100,world:{x:p.x+x,y,z:p.z+z}})};
    meleeWake(stage,w,event,-.21);
    assert.equal(dots.length,0);
    meleeWake(stage,w,event,0);
    const [x,z,r]=lanes[event];
    assert.ok(Math.abs(Math.max(...dots.map(v=>v.z))-(z+r)*scale)<1e-6);
    assert.ok(Math.abs(Math.min(...dots.map(v=>v.x))-(x-r)*scale)<1e-6);
    assert.ok(Math.abs(Math.max(...dots.map(v=>v.x))-(x+r)*scale)<1e-6);
  }
});
