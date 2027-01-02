import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ballPath,dissolve} from '../src/capture-trajectory.js';
import {Duel,encoreAt} from '../src/duel.js';
import {fps,landing,catchHeight,cues,shakes,wobble,snap,success,rematch,rockFrames} from '../src/capture-time.js';

test('세 번 흔들린 뒤 한 번 잠기고 성공 문구, 재대결 순서로 진행',()=>{
  assert.equal(catchHeight(landing),0);
  assert.equal(catchHeight(landing+.24),0);
  assert.equal(shakes.length,3);
  assert.equal(cues.filter(c=>c[1]==='ballShake').length,3);
  assert.deepEqual(cues.filter(c=>c[1]==='ballLock').map(c=>c[0]),[snap]);
  assert.ok(landing<shakes[0]&&shakes[2]<snap&&snap<success&&success<rematch);
  for(const hz of [12,24,60,120]){
    const duel=new Duel(rematch);
    duel.react([{type:'kill'}]);
    let groups=0,moving=false;
    while(!duel.encore){
      const t=duel.age,lean=wobble(t);
      if(t>=snap||t<=landing)assert.equal(lean,0);
      if(lean&&!moving)groups++;
      moving=!!lean;
      duel.advance(1/hz);
    }
    assert.equal(groups,3);
    duel.reset();assert.equal(duel.state,'fight');
    duel.react([{type:'death'},{type:'kill'}]);
    assert.equal(duel.state,'lost');
  }
});
test('포획의 세 정지 구간이 점점 길어지고 잠금 전에는 재대결할 수 없다',()=>{
  const duel=new Duel(rematch),normal=new Duel();
  for(const d of [duel,normal]){
    d.react([{type:'kill'}]);
    d.advance(encoreAt);
  }
  assert.equal(normal.encore,true);
  assert.equal(duel.encore,false);
  const rocks=cues.filter(([,name])=>name==='ballShake').map(([t])=>t);
  const stops=[...shakes,snap].map(t=>Math.round(t*fps));
  for(let i=0;i<3;i++){
    const first=stops[i],end=first+rockFrames;
    assert.ok(Math.abs(rocks[i]*fps-first-1)<1e-6);
    assert.ok(Math.abs(wobble(rocks[i]))>.3);
    assert.equal(stops[i+1]-end,16+i*3);
    for(let j=end;j<=stops[i+1];j++)assert.equal(wobble(j/fps),0);
  }
  assert.ok(success-snap>=.3);
  duel.advance(success-encoreAt);
  assert.equal(duel.encore,false);
  duel.advance(rematch-success+.001);
  assert.equal(duel.encore,true);
});

test('공의 두 장과 성공 글자가 게임의 도트 격자에 들어간다',()=>{
  const json=f=>JSON.parse(readFileSync('src/'+f+'.json','utf8'));
  const art=json('gb-ball'),font=json('gb-type');
  for(const cel of [art.closed,art.open]){
    assert.equal(cel.length,22);
    assert.ok(cel.every(line=>/^[.KRDWSYH]{18}$/.test(line)));
  }
  for(const letter of '포획성공!재대결'){
    assert.equal(font[letter].length,10);
    assert.ok(font[letter].every(line=>/^[.#]+$/.test(line)));
  }
});
test('포획은 전장 좌표에 착지하고 겹칠 때에만 피카츄의 옆으로 비켜 선다',()=>{
  const stage={width:428,height:240,
    project:({x,z},y)=>({x,y:180-y*20,scale:20,depth:z})};
  const site={x:220,z:9},hero={x:128,y:0,z:6};
  for(const giant of [true,false]){
    const start=ballPath(stage,hero,site,.46,giant);
    assert.equal(start.x,hero.x);
    const end=ballPath(stage,hero,site,landing,giant);
    assert.equal(end.x,site.x);
    assert.equal(end.y+end.radius,end.foot.y);
    assert.equal(end.floorY,180);
    const beside=ballPath(stage,{...hero,x:221},site,snap,giant);
    assert.ok(beside.x+beside.radius<site.x);
    for(let i=0;i<=144;i++){
      const t=i/24;
      const a=ballPath(stage,hero,site,t,giant);
      assert.ok(a.depth>0&&a.y+a.radius<=a.floorY);
      if(t>=shakes[0])assert.deepEqual(a,end);
    }
  }
  assert.equal(dissolve(0),0);
  assert.equal(dissolve(1.53),1);
  assert.ok(dissolve(1.2)>dissolve(.9));
});
