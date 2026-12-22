import test from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {Opponent} from '../src/combat.js';
import {seedRandom} from '../src/meadow.js';
import {menu,wakeRange,duelHealth} from '../src/boss-mind.js';
import {maxHealth,flaskCount,flaskHeal,drinkTime,swallowAt} from '../src/vitals.js';
import {battleEvents} from '../src/battle-events.js';
import {cueSheet} from '../src/cue-sheet.js';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {timeHold} from '../src/time-hold.js';
import {Duel,respawnAt,encoreAt} from '../src/duel.js';

const dt=1/60,none=new Set();
function meet(seed=1,distance=3){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  p.mortal=true;
  p.position.set(0,0,5);
  const b=new Blastoise(p.position);
  b.position.set(0,0,5-distance);
  b.water.think(seedRandom(seed));
  p.combat.targets.push(b);
  return {p,b,w:b.water};
}
const stand=(p,seconds,each)=>{for(let t=0;t<seconds-1e-9;t+=dt){p.advance(dt,none,0);each?.(t);}};

test('거북왕은 다가오기 전까지 움직이지 않고, 다가오면 공격한다',()=>{
  const {p,b,w}=meet(1,wakeRange+1);
  const start=b.position.clone();
  stand(p,6);
  assert.equal(w.mind.awake,false);
  assert.ok(w.clock.time<0);
  assert.equal(b.position.distanceTo(start),0);
  p.position.z-=1.5;
  let told=false;
  stand(p,6,()=>{told||=w.clock.time>=0;});
  assert.ok(w.mind.awake&&told);
});

test('여러 기술을 섞고 같은 기술에 갇히지 않으며 경기장 안에 머문다',()=>{
  for(let seed=1;seed<=4;seed++){
    const {p,b,w}=meet(seed),order=[];
    let last=null;
    stand(p,100,t=>{
      // An untouchable partner who keeps changing distance.
      p.hp=maxHealth;p.dead=0;
      if(!p.busy())p.position.set(5.5*Math.sin(t*.31),0,5.5*Math.cos(t*.23));
      const move=w.clock.time>=0?w.clock.move:null;
      if(move&&move!==last)order.push(move.boxing?'boxing':move.id);
      last=move;
      assert.ok(Number.isFinite(b.position.x+b.position.z+b.yaw));
    });
    assert.ok(order.length>=9,'공격 횟수 '+order.length);
    assert.ok(new Set(order).size>=4,'기술 종류 '+[...new Set(order)]);
    const same=order.filter((id,i)=>i&&id===order[i-1]).length;
    assert.ok(same<=order.length*.25,'연속 반복 '+same+'/'+order.length);
    assert.ok(order.every(id=>menu[id]));
    assert.ok(b.position.length()<11.8);
  }
});

test('체력이 절반이 되면 파도타기로 2페이즈를 연다',()=>{
  const {p,b,w}=meet(3);
  stand(p,1.2);
  p.hp=maxHealth;
  b.hp=duelHealth*.5;
  let first=null,armed=false;
  stand(p,16,()=>{
    p.hp=maxHealth;p.dead=0;
    if(w.mind.enraged)armed=true;
    if(armed&&w.clock.time>=0)first??=w.clock.move.id;
  });
  assert.equal(w.mind.phase,2);
  assert.equal(first,'surf');
});

test('연습 패턴에는 AI·사망·스태미나 추가 소모가 적용되지 않는다',()=>{
  const p=new Player(undefined,{strafe:true});
  const b=new Blastoise(p.position);
  assert.equal(b.water.mind,undefined);
  assert.equal(b.maxHp,2000);
  p.combat.targets.push(new Opponent(0,1.4,0));
  p.lightAttack(none,0);
  assert.equal(p.stamina,100);
  for(let i=0;i<20;i++){p.hit=0;p.startHit(false,36);}
  assert.equal(p.hp,1);
  assert.equal(p.dead,0);
});

test('물약은 삼키는 순간에만 줄고, 맞으면 취소된다',()=>{
  const {p}=meet(1,9);
  assert.equal(p.drinkFlask(),false);
  p.hp=30;
  assert.equal(p.drinkFlask(),true);
  stand(p,drinkTime*swallowAt-.05);
  assert.deepEqual([p.hp,p.flasks],[30,flaskCount]);
  p.startHit(false,10);
  assert.deepEqual([p.hp,p.flasks,p.drink],[20,flaskCount,0]);
  stand(p,1);
  assert.equal(p.drinkFlask(),true);
  stand(p,drinkTime+.05);
  assert.deepEqual([p.hp,p.flasks,p.drink],[20+flaskHeal,flaskCount-1,0]);
});

test('체력이 다하면 쓰러지고 모든 입력이 막힌다',()=>{
  const {p}=meet(1,9);
  p.startHit(false,maxHealth);
  assert.equal(p.hp,0);
  for(const act of ['lightAttack','heavyAttack','dodge'])p[act](new Set(['KeyW']),0);
  p.startGuard(0);
  assert.equal(p.drinkFlask(),false);
  assert.ok(p.dead&&!p.atk&&!p.roll&&!p.guarding);
  stand(p,3);
  assert.equal(p.dead,1);
  p.reset();
  assert.deepEqual([p.hp,p.dead,p.flasks],[maxHealth,0,flaskCount]);
});

test('방향 없는 회피는 대결에서 뒤로 물러난다',()=>{
  const {p}=meet(1,9),z=p.position.z;
  p.dodge(none,0);
  assert.equal(p.backstep,true);
  stand(p,.4);
  assert.ok(p.position.z>z+1);
});

test('같은 일을 한 번씩만 알리고, 초기화는 알리지 않는다',()=>{
  const {p,b}=meet(1,1.6),observe=battleEvents(),seen=[];
  p.lockTarget=b;
  observe(p,b);
  p.lightAttack(none,0);
  for(let i=0;i<40;i++){p.advance(dt,none,0);for(const e of observe(p,b))seen.push(e.type);p.atkEvent=null;}
  assert.equal(seen.filter(v=>v==='swing').length,1);
  assert.equal(seen.filter(v=>v==='strike').length,1);
  p.hit=0;p.startHit(false,20);
  assert.equal(observe(p,b).filter(e=>e.type==='hurt').length,1);
  assert.equal(observe(p,b).filter(e=>e.type==='hurt').length,0);
  b.receive(duelHealth,0,0);
  assert.equal(observe(p,b).filter(e=>e.type==='kill').length,1);
  p.reset();
  assert.deepEqual(observe(p,b),[]);
});

test('모든 공격에 소리 신호가 있고 가드 불능은 먼저 경고한다',()=>{
  const {catalog}=compileScore(blastoiseScore);
  const moves=[...catalog].flatMap(([id,m])=>id==='boxing'?[m.roll,m.spin]:id==='iron'?[m,m.counter]:[m]);
  for(const m of moves){
    const list=cueSheet(m);
    assert.ok(list.length,m.id);
    assert.ok(list.every(([t,name,gain,rate=1])=>t>=0&&t<=m.next&&name&&gain>0&&rate>0),m.id);
    const warned=list.find(c=>c[1]==='warn');
    const breaker=m.hydro||m.surf||m.iron&&!m.counter||m.shell;
    assert.equal(!!warned,!!breaker,m.id);
    if(m.shell)assert.ok(Math.abs(warned[0]-(m.shell.crash-.75))<1e-9);
    else if(breaker)assert.ok(Math.abs(warned[0]-(m.impact-.75))<1e-9);
  }
});

test('타격 정지는 시간을 늦출 뿐 되돌리거나 잃지 않는다',()=>{
  const hold=timeHold();
  assert.equal(hold.advance(dt),dt);
  hold.react([{type:'kill'}]);
  assert.equal(hold.advance(dt),0);
  let scene=0,real=0;
  while(real<2){const v=hold.advance(dt);assert.ok(v>=0&&v<=dt+1e-12);scene+=v;real+=dt;}
  assert.ok(scene<real-.9);
  assert.equal(hold.advance(dt),dt);
  for(let i=0;i<60;i++)hold.react([{type:'hurt',heavy:true}]);
  assert.ok(Math.abs(hold.shake().x)<9);
  // Drills keep the written beat and still shake.
  const drill=timeHold({steady:true});
  drill.react([{type:'kill'},{type:'parry'},{type:'stagger'}]);
  assert.equal(drill.advance(dt),dt);
  assert.ok(Math.hypot(drill.shake().x,drill.shake().y)>0);
});

test('쓰러지면 한 번만 다시 시작하고, 이기면 재대결을 기다린다',()=>{
  const d=new Duel();
  d.react([{type:'death'}]);
  let restarts=0;
  for(let t=0;t<respawnAt+2;t+=dt)restarts+=d.advance(dt);
  assert.equal(restarts,1);
  d.reset();
  d.react([{type:'kill'},{type:'death'}]);
  assert.equal(d.state,'won');
  for(let t=0;t<encoreAt+.1;t+=dt)assert.equal(d.advance(dt),false);
  assert.deepEqual([d.remains,d.encore,d.veil],[0,true,0]);
});
