import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Opponent} from '../src/combat.js';
import {powers,quickStart,powerFrame} from '../src/power.js';

const keys=new Set();
const near=(v,w)=>assert.ok(Math.abs(v-w)<1e-7,v+' != '+w);
function setup(...targets){
  const p=new Player();
  p.combat.targets.push(...targets);
  const press=()=>p.heavyAttack(keys,0),tick=dt=>p.advance(dt,keys,0);
  press();
  return {p,press,tick};
}
test('회복 중 구르기 금지, 늦은 연계와 단독 회복',()=>{
  const {p,press,tick}=setup();
  tick(1.4);
  p.dodge(keys,0);
  assert.equal(p.atk,'power1');
  press();tick(.1);
  near(p.atkT,.05);
  tick(1.89);
  assert.equal(p.atk,'power2');
  tick(.01);
  assert.equal(p.atk,null);
  press();tick(1.5);
  assert.equal(p.atk,null);
  near(p.combat.energy,0);
});
test('양손 타격, 75도 경계, 5m 관통, 타수별 1회 충전',()=>{
  const edge=a=>new Opponent(2*Math.sin(a*Math.PI/180),.45+2*Math.cos(a*Math.PI/180),0);
  const targets=[new Opponent(0,1.65,0),edge(37.5),edge(-37.51),new Opponent(0,4,0)];
  const {p,press,tick}=setup(...targets);
  press();tick(.799);
  near(targets[0].hits,0);
  tick(.001);
  near(targets[0].hits,1);
  tick(.3);
  near(targets[0].hits,2);
  near(p.combat.energy,5);
  assert.equal(p.atk,'power2');
  press();tick(1.3);
  assert.equal(p.atk,'power3');
  near(p.combat.energy,15);
  assert.deepEqual(targets.map(o=>o.hits),[3,1,0,0]);
  tick(quickStart);
  near(p.position.z,.45);
  tick(.9-quickStart);
  assert.ok(p.position.z>1.45&&p.height>0);
  assert.equal(targets[0].hits,4);
  tick(.2);
  near(p.position.z,5.45);
  assert.deepEqual(targets.map(o=>o.hits),[4,1,0,1]);
  near(p.combat.energy,30);
  assert.equal(p.atk,null);
});
test('피버 중 1.5배 피해, 3초 연장, 연속 프레임 중복 없음',()=>{
  const target=new Opponent(0,1.65,0);
  const {p,press,tick}=setup(target);
  p.combat.gain(100);
  for(let i=0;i<210;i++){
    if(i===10||i===80)press();
    tick(1/60);
  }
  near(p.combat.remaining,9.5);
  near(target.totalDamage,180);
  near(target.hits,4);
});
test('8방향과 네 고도의 모든 강공격 셀에 그림과 여백이 있다',()=>{
  for(const [name,spec] of Object.entries(powers))for(const angle of [-30,0,30,60]){
    const a=PNG.sync.read(readFileSync('sprites/autosprite/power/'+name+'_'+angle+'.png'));
    assert.equal(a.width,8*144);
    assert.equal(a.height,spec.frames*104);
    for(let y=0;y<a.height;y+=104)for(let x=0;x<a.width;x+=144){
      let pixels=0;
      for(let j=0;j<104;j++)for(let i=0;i<144;i++){
        if(a.data[((y+j)*a.width+x+i)*4+3]){
          assert.ok(i>0&&i<143&&j>0&&j<103);
          pixels++;
        }
      }
      assert.ok(pixels>400);
    }
  }
});
test('같은 방향 대기 원화 대비 강공격의 실루엣 크기와 바닥선',()=>{
  const load=name=>PNG.sync.read(readFileSync('sprites/autosprite/'+name+'.png'));
  function measure(sheet,slot){
    const ox=slot*144%sheet.width,oy=Math.floor(slot*144/sheet.width)*104;
    let area=0,bottom=-1;
    for(let y=0;y<104;y++)for(let x=0;x<144;x++){
      if(sheet.data[((oy+y)*sheet.width+ox+x)*4+3]>=128){area++;bottom=y;}
    }
    return {area,bottom};
  }
  for(const [j,angle] of [-30,0,30,60].entries()){
    const idle=load(['direct/idle_m30','idle','direct/idle_p30','direct/idle_p60'][j]);
    const refs=Array.from({length:8},(_,d)=>measure(idle,56*d));
    for(const [name,spec] of Object.entries(powers)){
      const atlas=load('power/'+name+'_'+angle);
      for(let i=0;i<spec.frames;i++)for(let dir=0;dir<8;dir++){
        const offset=spec.cels[i][2]??0;
        const ref=refs[(8+dir+offset)%8],cel=measure(atlas,i*8+dir);
        const size=Math.sqrt(cel.area/ref.area);
        assert.ok(Math.abs(size-1)<.03,[name,angle,i,dir,size].join(' '));
        assert.ok(Math.abs(cel.bottom-ref.bottom)<=1);
      }
    }
  }
});

test('연계 준비 중 원화가 계속 바뀌고 회전은 정확히 한 바퀴 돈다',()=>{
  for(const [key,end] of [['power1',700],['power2',1000],['power3',710]]){
    const {cels}=powers[key];
    for(let i=0;cels[i][0]<end;i++){
      const gap=cels[i+1][0]-cels[i][0];
      assert.ok(gap>0&&gap<=160);
      assert.notDeepEqual(cels[i].slice(1),cels[i+1].slice(1));
    }
  }
  const turn=powers.power2.cels.filter(([ms])=>ms>=1000&&ms<=1300);
  assert.deepEqual(turn.map(([,id,dir])=>((dir??0)+8)%8),[0,7,6,5,4,3,2,1,0]);
  for(const key of ['power1','power2']){
    const {cels,next,cancelAt,dur}=powers[key];
    const recovery=cels.find(([ms])=>ms>=Math.round(cancelAt*dur*1000));
    assert.deepEqual(recovery.slice(1),powers[next].cels[0].slice(1));
  }
});

test('할퀴기는 각 손이 닿을 때 체중을 싣고 두 타 사이에 발이 고정된다',()=>{
  const {p,tick}=setup();
  tick(.68);near(p.position.z,0);
  tick(.12);near(p.position.z,.26);
  tick(.09);near(p.position.z,.26);
  tick(.11);near(p.position.z,.45);
  tick(.5);near(p.position.z,.45);
});

test('돌진의 낙하와 지면 충격은 적중과 무관하고 착지 후 바로 움직일 수 있다',()=>{
  for(const rate of [20,60,120]){
    const {p,tick,press}=setup();
    press();tick(1.1);press();tick(1.3);
    const start=p.position.clone();
    for(let i=0;i<rate;i++)tick(1/rate);
    assert.ok(p.height>.4);
    for(let i=0;i<rate/10;i++)tick(1/rate);
    assert.equal(p.atk,null);
    near(p.height,0);
    near(p.position.distanceTo(start),5);
    near(p.landing.time,p.combat.time);
    assert.ok(p.landing.pose);
    assert.equal(p.combat.energy,0);
    assert.equal(p.combat.strike,null);
    const center=p.landing.position.clone();
    p.advance(.06,new Set(['KeyD']),0);
    assert.equal(p.landing.pose,false);
    assert.ok(p.position.distanceTo(center)>.01);
    near(p.landing.position.distanceTo(center),0);
    tick(.4);
    assert.equal(p.landing,null);
  }
});

test('전광석화는 발을 디디고 있다가 도약하는 첫 프레임부터 앞으로 이동한다',()=>{
  for(const fps of [20,30,60,120]){
    const {p,tick,press}=setup();
    press();tick(1.1);press();tick(1.3);
    const start=p.position.clone();
    const dash=powers.power3;
    const launch=dash.cels.find(([,id])=>id===14)[0]/1000;
    tick(launch);
    near(p.height,0);
    near(p.position.distanceTo(start),0);
    for(let t=launch+1/fps;t<dash.dur-1e-9;t+=1/fps){
      const z=p.position.z;
      tick(1/fps);
      assert.ok(p.height>0&&p.position.z>z);
      assert.ok(p.position.z-start.z>p.height*2);
      assert.ok(dash.cels[powerFrame(dash,p.atkT)][0]>=launch*1000);
    }
  }
});
