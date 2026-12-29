import test from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {battleEvents} from '../src/battle-events.js';
import {timeHold} from '../src/time-hold.js';
import {returnTime,returnDamage} from '../src/water-cannon.js';

const empty=new Set();
function play({index=0,hz=60,lead=.15,mode='reflect'}={}){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water,c=w.clock;
  boss.position.set(0,0,-6.25);
  p.combat.targets.push(boss);
  p.lockTarget=boss;
  c.time=-.2;c.index=index;
  const listen=battleEvents(),pace=timeHold(),dt=1/hz,log=[];
  const hp=boss.hp;
  listen(p,boss);
  let attempted=false;
  for(let n=0;n<hz*3.65;n++){
    if(!attempted&&w.remaining<=lead+1e-9&&c.time>1.4){
      attempted=true;
      if(mode==='evade')p.dodge(empty,0);
      else if(mode==='miss')p.position.x+=2;
      else if(mode!=='hit')assert.equal(p.attemptParry(),mode!=='whiff');
    }
    if(mode==='interrupt'&&w.outcome==='parry')boss.stun=2;
    p.advance(pace.advance(dt),empty,0);
    const ev=listen(p,boss);
    p.atkEvent=null;
    pace.react(ev);
    for(const e of ev)if(['tailCharge','parry','strike','whiff','hurt'].includes(e.type))
      log.push({...e,time:c.time,held:pace.holding,damage:hp-boss.hp});
  }
  return {log,p,w,boss};
}
for(const [index,id,at] of [[0,'정박',2],[2,'엇박',2.25]]){
  test(id+' 물대포는 입력·충돌·반사 피해를 한 번씩 내고 충돌 시점에만 패링 정지를 건다',()=>{
    for(const hz of [24,30,60,144]){
      const {log,p,w,boss}=play({index,hz});
      assert.deepEqual(log.map(e=>e.type),['tailCharge','parry','strike']);
      const [prime,bounce,hit]=log;
      assert.ok(prime.time<at&&!prime.held&&prime.damage===0);
      assert.ok(bounce.reflection&&bounce.held&&bounce.damage===0);
      assert.ok(Math.abs(bounce.time-at)<1/hz+1e-7);
      assert.ok(Math.abs(hit.time-at-returnTime)<1/hz+1e-7);
      assert.ok(hit.waterReturn&&hit.point===boss.hitPoint&&hit.point===w.returnPoint);
      assert.equal(hit.damage,returnDamage);
      assert.equal(p.hp,100);
    }
  });
}
test('같은 장에 접촉하면 준비음을 겹치지 않고 중단된 반사에는 명중 피드백이 없다',()=>{
  assert.deepEqual(play({lead:1/60}).log.map(e=>e.type),['parry','strike']);
  assert.deepEqual(play({mode:'interrupt'}).log.map(e=>e.type),['tailCharge','parry']);
});
test('피격·회피·빗나감·헛패링은 물대포 반사음을 만들지 않는다',()=>{
  for(const mode of ['hit','miss','evade','whiff']){
    const {log,w}=play({mode,lead:mode==='whiff'?.34:.15});
    assert.ok(!log.some(e=>e.reflection||e.waterReturn||e.type==='tailCharge'));
    assert.equal(w.outcome,mode==='whiff'?'hit':mode);
  }
});
