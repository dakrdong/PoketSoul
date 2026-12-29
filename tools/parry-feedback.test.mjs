import test from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {Blastoise} from '../src/boss.js';
import {menu} from '../src/boss-mind.js';
import {battleEvents} from '../src/battle-events.js';
import {timeHold} from '../src/time-hold.js';

const fortress=['gauntlet','echo','march','fault','rally'];
const fixtures={
  gauntlet:[3.2,'heavy heavy heavy wave'],echo:[7,'bullet bullet bullet beam'],
  march:[4.25,'heavy heavy heavy heavy heavy heavy'],fault:[7,'wave'],rally:[9,'orb orb orb orb orb'],
  spin:[2.15,'jab jab heavy sweep sweep'],roll:[2.15,'jab jab heavy heavy sweep'],
  iron:[1.55,'sweep'],cyclone:[2.1,'sweep'],barrage:[10,'heavy drop drop drop drop heavy'],
  hydro:[6.25,'drop'],surf:[4,'wave wave'],shell:[1.7,'sweep sweep sweep'],
  stampede:[7,'heavy heavy heavy'],salvo:[7,'bullet bullet bullet'],radial:[7,'bullet bullet bullet'],laser:[7,'']
};
const shared=['roll','spin','iron','cyclone'];
const normalMoves=[...shared,'shell','hydro','surf','barrage'];
const giantMoves=[...shared,...fortress,'stampede','salvo','radial','laser'];
const moveId=name=>['spin','roll'].includes(name)?'boxing':name==='cyclone'?'iron':name;

test('보스가 선택하는 공격은 형태별 패링 검사 또는 전용 검사에 포함된다',()=>{
  const w=new Blastoise(new Player().position).water;
  w.think(()=>.25);
  const m=w.mind;
  assert.deepEqual(new Set(Object.keys(m.moves)),new Set(Object.keys(menu)),'공격 등록과 선택 목록 불일치');
  assert.deepEqual(new Set([...normalMoves,...giantMoves]),new Set(Object.keys(fixtures)),'검사 장면 누락');
  // deluge.test.mjs checks shelter. water-feedback.test.mjs checks the return trip.
  assert.deepEqual(Object.keys(menu).filter(id=>menu[id].scripted),['deluge'],'강제 발동 기술의 전용 검사를 추가하세요');
  for(const giant of [false,true]){
    m.giant=giant;
    const playable=Object.keys(menu).filter(id=>m.choose(2,false,entry=>entry===menu[id])===id);
    const covered=giant?giantMoves:[...normalMoves,'twin','drawback'];
    assert.deepEqual(new Set(covered.map(moveId)),new Set(playable),
      (giant?'거다이맥스':'일반')+' 공격의 패링 장면 또는 전용 검사를 등록하세요');
  }
});

const recover=new Set(['KeyW','ShiftLeft']);
const empty=new Set();
function play(name,giant,hz,mode='success'){
  const [gap,line]=fixtures[name],expected=line.split(' ').filter(Boolean);
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position),w=boss.water,c=w.clock;
  boss.position.set(0,0,-(giant&&gap<3?2.53:gap));
  p.lockTarget=boss;p.combat.targets.push(boss);p.mortal=true;
  w.think(()=>name==='roll'?.25:.75);
  const m=w.mind;
  if(giant){m.giant=m.enraged=true;m.phase=2;boss.hp=640;}
  const hp=boss.hp;
  m.awake=true;
  m.take(moveId(name));
  c.time=-.2;
  const pace=timeHold(),observe=battleEvents(),dt=1/hz,log=[];
  let trigger=false,answered=0,resetAt=null;
  for(let frame=0;frame<hz*10;frame++){
    if(name==='iron'&&!trigger&&c.time>=.84){p.lightAttack(empty,0);trigger=true;}
    if(name==='hydro'&&c.time>=0&&c.time<3)
      p.position.x=3*Math.min(1,c.time/.74,Math.max(0,(2.95-c.time)/.78));
    const lead=w.parryLead(p);
    if(lead!=null&&lead<=(mode==='late'?dt:.15)+1e-8&&mode!=='pass'){
      assert.ok(p.attemptParry());
      answered++;
    }
    p.advance(pace.advance(dt),name==='iron'&&p.hp<100?recover:empty,0);
    const events=observe(p,boss,dt);
    pace.react(events);p.atkEvent=null;
    for(const e of events){
      if(['tailCharge','parry','recoil','strike'].includes(e.type))log.push({...e,frame,hits:boss.hits});
    }
    if(mode==='reset'&&resetAt==null&&log.at(-1)?.type==='parry'){w.reset();resetAt=frame;}
    if(mode==='pass'&&c.time>1.52||resetAt!=null&&frame-resetAt>hz*.3)break;
    if(name==='laser'&&p.hp<100)break;
    if(answered===expected.length&&log.at(-1)?.type==='recoil'&&frame-log.at(-1).frame>=hz*.18)break;
  }
  return {log,expected,p,boss,damage:hp-boss.hp};
}
for(const giant of [false,true]){
  const moves=giant?giantMoves:normalMoves;
  for(const move of moves)test((giant?'거대 ':'일반 ')+move+' · 패링 가능한 타에만 준비, 접촉, 반동 재생',()=>{
    for(const hz of [24,30,60,144]){
      const {log,expected,p,boss,damage}=play(move,giant,hz);
      if(move==='iron'||move==='laser')assert.ok(p.hp<100);
      else assert.equal(p.hp,100);
      const rally=move==='rally';
      assert.equal(boss.hits,rally?1:expected.length);
      assert.equal(damage,rally?120:expected.reduce((n,k)=>n+(['bullet','drop'].includes(k)?8:32),0));
      assert.deepEqual(log.map(e=>e.type),expected.flatMap(()=>['tailCharge','parry','recoil']));
      for(const [i,kind] of expected.entries()){
        const [a,b,c]=log.slice(i*3);
        assert.ok(a.frame<b.frame&&b.frame<c.frame);
        assert.equal(b.profile.kind,kind);
        assert.equal(a.profile,b.profile);assert.equal(b.profile,c.profile);
        assert.equal(b.hits,rally?0:i+1);
        assert.equal(c.hits,rally?Number(i===expected.length-1):b.hits);
        assert.ok(Math.abs((c.frame-b.frame)/hz-b.profile.delay)<1/hz+1e-8);
        assert.ok(Number.isFinite(c.point.length())&&c.point.y>0);
      }
    }
  });
}
test('접촉 프레임 입력은 꼬리 준비를 겹치지 않고, 피격에는 전용 효과가 없다',()=>{
  const late=play('spin',false,60,'late');
  assert.deepEqual(late.log.map(e=>e.type),late.expected.flatMap(()=>['parry','recoil']));
  assert.deepEqual(play('spin',false,60,'pass').log,[]);
  assert.deepEqual(play('spin',false,60,'reset').log.map(e=>e.type),['tailCharge','parry']);
});
