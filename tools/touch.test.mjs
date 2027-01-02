import test from 'node:test';
import assert from 'node:assert/strict';
import {viewport,localDelta} from '../src/game-view.js';
import {DriveKeys,axes} from '../src/drive.js';
import {Player} from '../src/movement.js';

test('mobile portrait uses landscape coordinates while desktop keeps its viewport',()=>{
  assert.deepEqual(viewport(390,844,true),{width:844,height:390,turned:true});
  assert.deepEqual(viewport(844,390,true),{width:844,height:390,turned:false});
  assert.deepEqual(viewport(390,844,false),{width:390,height:844,turned:false});
  assert.deepEqual(localDelta(14,26,true),{x:26,y:-14});
  assert.deepEqual(localDelta(26,-14,false),{x:26,y:-14});
});

test('thumb jitters neither move the hero nor alternate walk/run near the rim',()=>{
  const keys=new DriveKeys();
  keys.steer(.08,.08);
  assert.equal(keys.stick,null);
  for(const [r,sprint] of [[.3,false],[.68,false],[.75,true],[.66,true],[.56,false]]){
    keys.steer(.035,-r);
    assert.equal(keys.has('ShiftLeft'),sprint);
    assert.equal(axes(keys).x,0);
    assert.equal(axes(keys).y,-1);
  }
});

test('walk, sprint, steer between octants, then dodge along the same heading',()=>{
  const p=new Player(undefined,{strafe:true,faceSprint:true,lockStrafe:true});
  const keys=new DriveKeys();
  p.mortal=true;
  keys.steer(.2,-.48);
  const tick=()=>p.advance(1/60,keys,0);
  for(let i=0;i<10;i++)tick();
  const pace=p.velocity.length();
  assert.ok(pace>0);
  assert.equal(p.stamina,100);
  assert.ok(Math.abs(p.position.x/p.position.z+.2/.48)<1e-6);
  keys.steer(.4,-.96);
  for(let i=0;i<12;i++)tick();
  assert.ok(p.stamina<100&&p.velocity.length()>pace);
  p.dodge(keys,0);
  assert.ok(p.roll>0);
  assert.ok(Math.abs(p.rollYaw-Math.atan2(.4,-.96))<1e-6);
  keys.clear();
  for(let i=0;i<50;i++)tick();
  assert.equal(p.speed,0);
  assert.equal(p.roll,0);
});

test('side rolls, sprint rolls and backsteps keep their combat semantics',()=>{
  for(const [x,y,side,back] of [[.4,0,1,false],[-.45,0,-1,false],[1,0,0,false],[.01,.5,0,true],[0,0,0,true]]){
    const p=new Player(undefined,{strafe:true,faceSprint:true});
    p.mortal=true;
    const k=new DriveKeys();
    k.steer(x,y);
    p.dodge(k,0);
    assert.equal(p.rollSide,side);
    assert.equal(p.backstep,back);
  }
});

test('touch release preserves keyboard state and clearing input stops charge and sprint',()=>{
  const keys=new DriveKeys(['KeyD','KeyY']);
  keys.charging=true;
  keys.steer(-1,0);
  keys.steer(0,0);
  keys.charging=false;
  assert.equal(keys.has('KeyY'),true);
  assert.deepEqual(axes(keys),{x:1,y:0});
  keys.charging=true;
  keys.steer(0,-1);
  keys.clear();
  assert.equal(keys.has('KeyY'),false);
  assert.equal(keys.has('ShiftLeft'),false);
  assert.deepEqual(axes(keys),{x:0,y:0});
});
