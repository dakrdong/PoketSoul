import test from 'node:test';
import assert from 'node:assert/strict';
import {Player,parryRecovery} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {battleEvents} from '../src/battle-events.js';
import {timeHold} from '../src/time-hold.js';
import {beatPath,arrivalAt,travelAt,minSpacing,parryRearm,parrySpin,checkCadence} from '../src/boss-rhythm.js';
import {parryWindow} from '../src/practice-orbs.js';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';

const keys=new Set(),close=(a,b,eps=1e-7)=>assert.ok(Math.abs(a-b)<eps,a+' ≠ '+b);
const chains={
 gauntlet:[3.2,1,1.5,2.75,3.25],echo:[7,3.5,3.875,4.625,5.125],
 march:[4.25,1.5,2,2.5,3.5,4,4.5],fault:[7,2.5,4],rally:[9,3,4.5,5.5,6.25,6.75],
 spin:[2.15,.75,1.25,1.75,2.25,2.625],roll:[2.15,.75,1.25,2.5,3.25,5],
 shell:[1.7,1,2.25,3,8.5],barrage:[10,3,3.5,3.875,4.25,4.625,5.125],
 surf:[4,1.75,3.75,7.25],iron:[1.55,4.25,5.25],
 salvo:[7,3.5,4.5,5.5],radial:[7,3.5,4.5,5.5],stampede:[7,1.75,4.25,6.75]
};
function setup(name,giant){
  const [gap,...times]=chains[name],box=name==='roll'||name==='spin';
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const b=new Blastoise(p.position),w=b.water,c=w.clock;
  b.position.set(0,0,-(giant&&gap<3?2.5:gap));
  p.lockTarget=b;// The normal bash launches a mortal player out of slap range. Measure
  // the entire window in a stationary drill. parry-feedback tests the sprint back.
  p.mortal=giant||name!=='iron';p.combat.targets.push(b);
  if(giant){
    w.think(()=>name==='roll'?.25:.75);
    const m=w.mind;
    m.giant=m.enraged=m.awake=true;m.phase=2;
    m.practice=[box?'boxing':name];m.take(m.practice.shift());
    b.hp=.2*b.maxHp;
  }else if(box)c.openWithBox=name;
  else if(name!=='barrage')c['openWith'+name[0].toUpperCase()+name.slice(1)]=true;
  return {p,b,w,c,times};
}
test('붉은 단발 공격은 마지막 반 초의 회피만 인정하고 앞뒤 일반 타격에는 적용하지 않는다',()=>{
  for(const [id,giant,i] of [['surf',false,2],['iron',false,0],['iron',true,0],['fault',true,3]]){
    for(const hz of [24,60,144])for(const lead of [.51,.5,.35,.01]){
      const {p,w,c,times}=setup(id,giant);
      p.mortal=true;
      const hit=id==='iron'?times[0]:times.at(-1);
      let triggered=false;
      function until(t){
        while(c.time<t-1e-9){
          if(id==='iron'&&!triggered&&c.time>=.84){
            p.lightAttack(keys,0);
            triggered=true;
          }
          if(w.parryLead(p)!=null)p.attemptParry();
          p.advance(Math.min(1/hz,t-c.time),keys,0);
        }
      }
      until(hit-lead);
      assert.equal(c.move.breaker.hit,hit);
      const hp=p.hp;
      // Stay inside the footprint even when the backstep has ended.
      p.dodge(new Set([id==='fault'?'KeyS':'KeyW']),0);
      assert.ok(p.roll);
      until(hit+.02);
      assert.equal(w.contacts[i],lead>.5?'hit':'evade',[id,giant,hz,lead].join('/'));
      assert.equal(p.hp===hp,lead<=.5);
      if(id==='iron'&&lead===.5){
        until(times[1]+.02);
        assert.notEqual(w.contacts[1],'evade');
      }
    }
  }
});
test('최단 간격은 회전과 성공 잠금보다 길고, 다음 금빛의 첫 프레임도 열려 있다',()=>{
  assert.ok(minSpacing>Math.max(parryWindow+parryRearm,parrySpin));
  assert.equal(parryRecovery,.55);
  for(const [id,[gap,...times]] of Object.entries(chains))checkCadence(id,times);
  const score=structuredClone(blastoiseScore);
  score.moves.boxing.boxing.spin[2]=4.9;
  assert.throws(()=>compileScore(score),/패링 간격/);
});
test('거리별 이동 곡선, 접촉 역산과 경계 일치',()=>{
  for(const x of [.0001,.13,.49,.71,.9999])for(const a of [.2,.5,.75]){
    const path=beatPath(x,a);
    close(travelAt(path,a),x);
    let prev=-1;
    for(let i=0;i<=100;i++){
      const d=travelAt(path,i/100);
      assert.ok(d>prev);prev=d;
      close(arrivalAt(path,d),i/100);
    }
  }
});
for(const giant of [false,true])for(const name of giant?['spin','roll','iron','salvo','radial','stampede','gauntlet','echo','march','fault','rally']:['roll','spin','shell','barrage','surf','iron']){
  test((giant?'거다이맥스 ':'일반 ')+name+' 일반타 연속 패링과 가드 불능 피해 · 뒷박 입력 직후 다음 타 첫 금빛과 실제 시간',()=>{
    for(const hz of [24,30,60,144])for(const late of [true,false]){
      const {p,b,w,c,times}=setup(name,giant);
      const dt=1/hz,pace=timeHold(),observe=battleEvents();
      let i=0,trigger=false,started=false;
      const marks=[],red=({iron:0,shell:3,surf:2,fault:1})[name];
      const outcomes=times.map((_,j)=>j===red?'hit':'parry');
      let paid=0;
      for(let frame=0;frame<hz*13;frame++){
        if(c.time>=0)started=true;
        if(started&&c.time<0)break;
        if(name==='iron'&&!trigger&&c.time>=.84){
          p.lightAttack(keys,0);trigger=true;
        }
        const lead=w.parryLead(p);
        if(i===red&&w.cannotParry&&w.incoming(p)){
          assert.equal(lead,null);
          assert.equal(w.deflect(p),false);
          assert.equal(w.deflect(p,true),false);
          marks.push(frame);
          i++;
        }
        if(lead!=null){
          const target=times[i];
          close(c.time+lead,target,1e-5);
          if(marks[i]==null){
            assert.ok(lead>=parryWindow-dt-1e-6,'좁아진 신호 '+[i,lead,c.time,hz]);
            marks.push(frame);
          }
          if(((i%2===0)===late)?lead<=dt+1e-7:true){
            assert.ok(p.attemptParry());
            assert.ok(!p.attemptParry());
            assert.equal(p.parryMiss,0);
            i++;
            assert.equal(p.combat.energy,10*++paid);
          }
        }
        const delta=pace.advance(dt);
        if(i&&i<=times.length)close(delta,dt);
        p.advance(delta,keys,0);
        pace.react(observe(p,b));p.atkEvent=null;
        if(c.time>times.at(-1)+.065)break;
      }
      assert.equal(i,times.length,JSON.stringify([hz,late,w.contacts,c.time,marks,p.hp]));
      if(red==null)assert.equal(p.hp,100);
      else assert.ok(p.hp<100);
      assert.equal(p.parryMiss,0);
      assert.equal(p.combat.energy,10*paid);
      for(let j=1;j<i;j++)close((marks[j]-marks[j-1])*dt,times[j]-times[j-1],dt+1e-6);
      if(name==='barrage')assert.deepEqual([w.outcome,...w.shells.map(s=>s.result),w.slamResult],outcomes);
      else if(name==='fault')assert.deepEqual(w.contacts,['miss','miss',...outcomes]);
      else assert.deepEqual(w.contacts,outcomes);
    }
  });
}
