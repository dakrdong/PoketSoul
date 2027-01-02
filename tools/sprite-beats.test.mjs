import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Vector4} from 'three';

test('거대 철벽은 반격과 회오리 모두 등과 배 사이의 중간 각도를 거친다',()=>{
  for(const counter of [false,true]){
    const m={counter,impact:4.25,iron:{open:.5,slap:5.25,settle:3.1,unwind:.55}};
    let prev=0;
    const seen=new Set();
    for(let i=0;i<360;i++){
      const n=ironStep(m,i/60);
      assert.ok(Math.abs(n-prev)<=1);
      seen.add(n);prev=n;
    }
    assert.equal(prev,0);
    assert.equal(seen.size,5);
  }
});
import {fortressMoves,echoes,rallyBlast} from '../src/fortress.js';
import {arsenal} from '../src/gmax-fire.js';
import {armBeat,armCel,bodyBeat,launchAt,shellSteps,ironStep} from '../src/sprite-beats.js';

const at=(move,time)=>({clock:{move,time},fort:{}});
test('반동포권과 행진의 좌우 주먹, 지각 공격은 실제 강타에서만 지면을 찍는다',()=>{
  for(const [id,contacts] of Object.entries({gauntlet:[[0,1],[1,-1],[2,0]],march:[[4,1]],fault:[[0,0],[3,0]]})){
    const m=fortressMoves[id];
    for(const [i,side] of contacts){
      const t=m.beats[i].at,ready=armBeat(at(m,t-.19)),hit=armBeat(at(m,t));
      assert.equal(hit.side,side);
      assert.equal(hit.drive,1);
      assert.equal(hit.lift,0);
      assert.equal(armCel(hit),'gauntlet_slam');
      assert.ok(ready.lift>.2&&ready.drive<.1);
      assert.notEqual(armCel(ready),armCel(hit));
    }
  }
  assert.equal(armBeat(at(fortressMoves.gauntlet,3.25))?.drive<.6,true);
});
test('정지 중 잔류 변형이 없고 포신과 몸의 회전은 준비와 복귀에서 연결된다',()=>{
  for(const m of [arsenal.salvo,arsenal.radial]){
    const start=m.id==='salvo'?4:0;
    assert.equal(shellSteps(m,0),start);
    assert.equal(shellSteps(m,m.recover)%8,start);
    let prev=start;
    for(let i=0;i<m.recover*30;i++){
      const n=shellSteps(m,i/30);
      assert.ok(Number.isInteger(n)&&Math.abs(prev-n)<=1);
      prev=n;
    }
  }
  const v=new Vector4(1,1,1,1);
  bodyBeat(v,at(fortressMoves.march,-.2),2);
  assert.deepEqual(v.toArray(),[0,0,0,0]);
});
test('메아리포의 모든 박자와 포격전 반동은 발사 시각에 맞춘다',()=>{
  for(const m of [...echoes,fortressMoves.rally]){
    for(const b of m.beats){
      const fire=launchAt(m,b.i);
      assert.equal(fire,m.id==='echo'?b.at-.32:rallyBlast(b.at));
      const v=new Vector4();
      bodyBeat(v,at(m,fire+.045),2);
      assert.ok(v.x<-.06);
    }
  }
});
test('두 잽은 각각 당기고 뻗고 회수하며 옆에서 본 좌우 움직임은 대칭이다',()=>{
  const strikes=[.75,1.25].map(at=>({at,event:'jab'}));
  const pose=(t,dir)=>{
    const v=new Vector4();
    bodyBeat(v,{boxing:{strikes},clock:{time:t,move:{id:'boxing'}}},dir);
    return v;
  };
  for(const {at} of strikes){
    assert.ok(pose(at-.17,2).x<0);
    assert.ok(pose(at,2).x>.1);
    assert.ok(Math.abs(pose(at,6).x+pose(at,2).x)<1e-6);
    assert.ok(pose(at+.18,2).length()<.001);
  }
});
test('AGY 효과 세 줄은 모든 장에 투명 여백과 서로 다른 도트 그림이 있다',()=>{
  const p=PNG.sync.read(readFileSync('sprites/companion/gmax/salvo-cels.png'));
  assert.deepEqual([p.width,p.height],[288,144]);
  const cells=new Set();
  for(let i=0;i<18;i++){
    const cel=new PNG({width:48,height:48});
    PNG.bitblt(p,cel,(i%6)*48,Math.floor(i/6)*48,48,48,0,0);
    const alpha=cel.data.filter((_,j)=>j%4===3);
    assert.ok(alpha.includes(255));
    assert.ok(alpha.every((a,j)=>!a||j>=48&&j<47*48&&j%48>0&&j%48<47));
    cells.add(cel.data.toString('base64'));
  }
  assert.equal(cells.size,18);
});

test('GB 시작 화면의 이름 두 개와 버튼에 필요한 AGY 한글 11자가 10×10 격자에 맞는다',()=>{
  const letters=JSON.parse(readFileSync('src/gb-type.json','utf8'));
  for(const ch of '거북왕피카츄배틀스타트'){
    assert.equal(letters[ch].length,10);
    assert.ok(letters[ch].every(row=>/^[.#]{10}$/.test(row)),ch);
    assert.ok(letters[ch].join('').includes('#'),ch);
  }
});

test('정면 물대포와 이동 사격은 각 높이에서 좌우 포구가 팔로 떨어지지 않는다',()=>{
  const sources=JSON.parse(readFileSync('sprites/companion/tripo/muzzle-cells.json','utf8'));
  for(const [name,count] of Object.entries({water:30,barrage:4,march:26})){
    assert.equal(sources[name].length,4);
    for(const view of sources[name])for(let f=0;f<count;f++){
      const [left,right]=view[f*8];
      assert.ok(left[0]<76&&right[0]>180);
      assert.ok(Math.abs(left[1]-right[1])<=8);
    }
  }
});
