import assert from 'node:assert/strict';
import {Player} from '../../src/movement.js';
import {Opponent} from '../../src/combat.js';
import {electric,inElectricRange} from '../../src/attacks.js';
import {Vector3} from 'three';

const keys=new Set();
for(const dt of [1/120,1/30,.09]){
  for(let count=1;count<=5;count++){
    const p=new Player(),target=new Opponent(0,1.65,Math.PI);
    p.combat.targets.push(target);
    p.heavyAttack(keys,0);
    assert.equal(p.atk,null);
    p.lightAttack(keys,0);
    const seen=[];
    for(let i=0;i<600&&p.atk;i++){
      if(seen.at(-1)!==p.atk){
        seen.push(p.atk);
        if(p.atk==='atk_heavy')assert.equal(p._atkChainFrom,count);
        if(p.atk==='atk5'||(p.atk==='atk_heavy'&&count===4))assert(p.height>.6);
      }
      if(p.comboStep<count)p.lightAttack(keys,0);
      else p.heavyAttack(keys,0);
      p.advance(dt,keys,0);
    }
    const expected=Array.from({length:count},(_,i)=>'atk'+(i+1));
    if(count<5)expected.push('atk_heavy');
    assert.deepEqual(seen,expected);
    assert.equal(target.hits,expected.length);
    assert.equal(target.shock,count<5?10:0);
    assert.equal(p.combat.energy,count*5+(count<5?10:0));
    assert.equal(p.height,0);
    p.heavyAttack(keys,0);
    assert.equal(p.atk,null);
  }
}
// A held chain must have only one apex across the flip and the plunge.
for(const end of ['dive','heavy','drop']){
  const actor=new Player(),arc=[];
  actor.lightAttack(keys,0);
  for(let n=0;n<750;n++){
    if(actor.comboStep<4&&actor.atk)actor.lightAttack(keys,0);
    if(actor.atk==='atk4'){
      if(end==='dive')actor.lightAttack(keys,0);
      if(end==='heavy')actor.heavyAttack(keys,0);
    }
    if(actor.atk==='atk4'||arc.length)arc.push(actor.height);
    actor.advance(.004,keys,0);
    if(arc.length&&!actor.atk&&actor.height===0)break;
  }
  assert(Math.max(...arc)>1);
  assert.equal(actor.height,0);
  let falling=false;
  for(let i=1;i<arc.length;i++){
    if(arc[i]<arc[i-1]-1e-6)falling=true;
    if(falling)assert(arc[i]<=arc[i-1]+1e-6,end+' rises again after apex');
  }
}
const p=new Player(),held=new Set(['KeyY']);
for(let i=0;i<99;i++)p.advance(.1,held,0);
assert.equal(p.combat.energy,99);
assert(!p.combat.powered);
p.advance(.1,held,0);
assert(p.combat.powered);
assert(Math.abs(p.combat.remaining-10)<1e-6);
const target=new Opponent(0,1,0);
p.combat.targets.push(target);
p.lightAttack(keys,0);
p.advance(.35,keys,0);
assert.equal(target.lastDamage,13);
assert.equal(target.shock,5);
p.atk='atk_heavy';
p._atkChainFrom=1;
p.combat.impact(p);
assert.equal(target.lastDamage,39);
assert.equal(target.shock,20);
target.advance(4.999);
assert.equal(target.shock,20);
target.advance(.001);
assert.equal(target.shock,15);
target.advance(5);
assert.equal(target.shock,10);
for(let i=0;i<6;i++)p.combat.impact(p);
assert.equal(target.stun,5);
target.advance(5);
assert.equal(target.stun,0);
p.combat.advance(9.65,false,true);
assert.equal(p.combat.remaining,0);
assert.equal(p.combat.energy,0);
const origin=new Vector3();
for(let level=1;level<=4;level++){
  const r=electric[level].reach;
  assert(inElectricRange(level,origin,0,new Vector3(0,0,r-.01)));
  assert(!inElectricRange(level,origin,0,new Vector3(0,0,r+.01)));
  if(level>1)assert(r>electric[level-1].reach);
  assert.equal(inElectricRange(level,origin,0,new Vector3(0,0,-1)),level>=3);
}
console.log('5 chains × 3 step sizes, charge, boost, stun, decay and four ranges OK');
