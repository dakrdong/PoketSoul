import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {bones,legs,springs,mirrorName,frame} from '../src/dalsom/rig.js';
import {solve,bake,celStart,celIndex,corrected} from '../src/dalsom/pose.js';
import {clips,strides} from '../src/dalsom/clips.js';
import {pilot} from '../src/attacks.js';
import {airWindows} from '../src/animation.js';
import {tint,strikeLabel} from '../src/hero-theme.js';

const byName=new Map(clips.map(c=>[c.name,c]));
const px=frame.scale;
// Where a paw's ankle sits on the field for one pose.
const ankle=(solved,leg)=>solved.world.get(leg.paw).p.clone().multiply(solved.rootScale)
  .applyQuaternion(solved.rootQuat).add(solved.rootPos);
const samples=480;

test('달솜 리그: 관절 이름과 부모, 좌우 대칭',()=>{
  const names=bones.map(b=>b.name);
  assert.equal(new Set(names).size,names.length);
  assert.equal(names.length,28);
  for(const [i,b] of bones.entries()){
    if(b.parent)assert.ok(names.indexOf(b.parent)<i,b.name+'의 부모가 먼저 와야 한다');
    const twin=mirrorName(b.name);
    if(twin===b.name)continue;
    const other=bones.find(o=>o.name===twin);
    assert.ok(other,twin);
    assert.deepEqual(other.head,[-b.head[0],b.head[1],b.head[2]]);
  }
  for(const leg of Object.values(legs))for(const key of ['parent','upper','lower','paw'])assert.ok(names.includes(leg[key]),leg[key]);
  for(const spring of springs)assert.ok(names.includes(spring.bone),spring.bone);
});

test('달솜 동작: 게임의 모든 상태에 클립이 있고 공격 박자가 판정표와 같다',()=>{
  assert.deepEqual(clips.map(c=>c.name),['Idle','Walk','Run','Roll','atk1','atk2','atk3','atk4','Hover','atk5',
    'heavy1','heavy2','heavy3','heavy4','heavy5','Charge']);
  for(const clip of clips){
    const total=clip.ms.reduce((a,b)=>a+b,0);
    assert.ok(Math.abs(total-clip.duration*1000)<1.5,clip.name+' 셀 합계 '+total);
    assert.equal(celIndex(clip,0),0);
    assert.equal(celIndex(clip,.999999),clip.ms.length-1);
    assert.equal(celStart(clip,0),0);
  }
  for(let n=1;n<=5;n++){
    const light=byName.get('atk'+n),heavy=byName.get('heavy'+n);
    assert.equal(light.duration*1000,pilot['atk'+n].duration);
    assert.deepEqual(light.ms,pilot['atk'+n].ms);
    assert.equal(heavy.duration*1000,pilot.atk_heavy.duration);
    assert.deepEqual(heavy.ms,pilot.atk_heavy.ms);
  }
  assert.equal(byName.get('Roll').duration,.465);
  // Four drawings to gather, ten that repeat, four to release: the charge state's frame index.
  assert.equal(byName.get('Charge').ms.length,18);
});

test('달솜 반복 동작은 이음매 없이 이어진다',()=>{
  for(const clip of clips.filter(c=>c.loop)){
    const first=solve(clip.pose(0)),last=solve(clip.pose(1-1e-7));
    assert.ok(first.rootPos.distanceTo(last.rootPos)<1e-4,clip.name);
    // A paw snaps flat when it lands, so its own turn is checked by where the ankle is.
    const paws=new Set(Object.values(legs).map(leg=>leg.paw));
    for(const [name,q] of first.local)if(!paws.has(name))assert.ok(Math.abs(q.dot(last.local.get(name)))>.99999,clip.name+' '+name);
    for(const leg of Object.values(legs))assert.ok(ankle(first,leg).distanceTo(ankle(last,leg))*px<.25,clip.name+' '+leg.paw);
  }
  assert.deepEqual(clips.filter(c=>c.loop).map(c=>c.name),['Idle','Walk','Run','Hover']);
});

test('달솜 걷기와 달리기: 디딘 발은 지면 속도로 물러나 미끄러지지 않는다',()=>{
  for(const [gait,stride] of [['Walk',strides.walk],['Run',strides.run]]){
    const clip=byName.get(gait);
    let worst=0,stance=0;
    for(const [key,leg] of Object.entries(legs)){
      let reference=null;
      for(let i=0;i<=samples;i++){
        const u=i/samples,pose=clip.pose(u%1),at=ankle(solve(pose),leg);
        if(pose[key].pin!==1||at.y-leg.ankle[1]>.004){reference=null;continue;}
        // The body advances one stride per cycle, so a planted paw stays at one field position.
        const z=at.z+stride*u;
        reference??=z;
        worst=Math.max(worst,Math.abs(z-reference));
        stance++;
      }
    }
    assert.ok(stance>samples*.5,gait+' 디딤 구간');
    assert.ok(worst*px<.5,gait+' 미끄러짐 '+(worst*px).toFixed(2)+'px');
  }
  assert.ok(strides.walk>0&&strides.run>strides.walk);
});

test('달솜 지상 동작: 발이 땅을 뚫지 않는다',()=>{
  const grounded=['Idle','Walk','Run','atk1','atk2','heavy1','heavy2','heavy5','Charge'];
  const lowest=(clip,inRange=()=>true)=>{
    let low=Infinity;
    for(let i=0;i<samples;i++){
      const u=i/samples;
      if(!inRange(u))continue;
      const solved=solve(clip.pose(clip.loop?u:u*clip.duration));
      for(const leg of Object.values(legs))low=Math.min(low,ankle(solved,leg).y-leg.ankle[1]);
    }
    return low*px;
  };
  for(const name of grounded)assert.ok(lowest(byName.get(name))>-1,name+' '+lowest(byName.get(name)).toFixed(2)+'px');
  // The game lifts the body only inside the roll's air window.
  const [start,end]=airWindows.roll;
  assert.ok(lowest(byName.get('Roll'),u=>u<start||u>end)>-1);
});

test('달솜 대기와 공격: 뒷발로 서고 앞발은 든다',()=>{
  // Standing drawings: the whole idle loop, and the first and last moment of every strike from the field.
  const moments=[];
  for(let i=0;i<16;i++)moments.push(['Idle',byName.get('Idle').pose(i/16)]);
  for(const name of ['atk1','atk2','atk3','heavy1','heavy2','heavy3','heavy5','Charge']){
    const clip=byName.get(name);
    moments.push([name+' 시작',clip.pose(0)],[name+' 끝',clip.pose(clip.duration)]);
  }
  for(const name of ['atk4','atk5','heavy4'])moments.push([name+' 끝',byName.get(name).pose(byName.get(name).duration)]);
  for(const [label,pose] of moments){
    const solved=solve(pose);
    for(const key of ['HL','HR']){
      assert.equal(pose[key].pin,1,label);
      assert.ok(Math.abs(ankle(solved,legs[key]).y-legs[key].ankle[1])*px<1,label+' '+key);
    }
    for(const key of ['FL','FR'])assert.ok((ankle(solved,legs[key]).y-legs[key].ankle[1])*px>8,label+' '+key);
    const head=solved.world.get('Head').p.clone().multiply(solved.rootScale).applyQuaternion(solved.rootQuat).add(solved.rootPos);
    const hips=solved.world.get('Hips').p.clone().multiply(solved.rootScale).applyQuaternion(solved.rootQuat).add(solved.rootPos);
    // The neck stands well above the hips instead of ahead of them.
    assert.ok(head.y-hips.y>.2&&Math.abs(head.z-hips.z)<.14,label+' 몸통');
  }
});

test('달솜 포즈 보정: 지정한 셀에만 더해지고 원본은 그대로다',()=>{
  const clip=byName.get('atk1'),at=celStart(clip,6)+1e-6;
  const fixed=corrected(clip,{6:{head:[20,0,0],'root.p':[0,.05,0]}});
  const before=clip.pose(at*clip.duration),after=fixed.pose(at*clip.duration);
  // The offset is whole at the start of its drawing and fades toward the next one.
  assert.ok(Math.abs(after.head[0]-before.head[0]-20)<1e-2);
  assert.ok(Math.abs(after.root.p[1]-before.root.p[1]-.05)<1e-4);
  const next=fixed.pose((celStart(clip,7)+1e-6)*clip.duration),plain=clip.pose((celStart(clip,7)+1e-6)*clip.duration);
  assert.ok(Math.abs(next.head[0]-plain.head[0])<1e-2);
  assert.deepEqual(corrected(clip,undefined).pose(.1),clip.pose(.1));
  assert.deepEqual(clip.pose(at*clip.duration),before);
});

test('달솜 모델 파일: 현재 소스로 구운 16개 동작과 28개 관절',async()=>{
  const file=await readFile(new URL('../models/dalsom.glb',import.meta.url));
  const data=file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength);
  const {scene,animations}=await new GLTFLoader().parseAsync(data,'');
  let mesh;
  scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
  assert.ok(mesh);
  assert.equal(mesh.skeleton.bones.length,28);
  assert.deepEqual(mesh.skeleton.bones.map(b=>b.name).sort(),bones.map(b=>b.name).sort());
  for(const name of ['position','normal','skinIndex','skinWeight','_tone','_part'])assert.ok(mesh.geometry.getAttribute(name),name);
  assert.ok(mesh.geometry.index.count/3>20000);
  assert.deepEqual(animations.map(a=>a.name),clips.map(c=>c.name));
  const fixes=(await import('../src/dalsom/fixes.js')).default;
  for(const clip of clips){
    const stored=animations.find(a=>a.name===clip.name);
    assert.ok(Math.abs(stored.duration-clip.duration)<1e-4,clip.name);
    // A stale file would not match the clip as it is written now.
    const fresh=bake(corrected(clip,fixes[clip.name]));
    const track=stored.tracks.find(t=>t.name==='Root.position');
    assert.equal(track.values.length,fresh.rootPos.length,clip.name);
    for(let i=0;i<fresh.rootPos.length;i++)assert.ok(Math.abs(track.values[i]-fresh.rootPos[i])<1e-4,clip.name+' Root.position '+i);
    const head=stored.tracks.find(t=>t.name==='Head.quaternion'),expected=fresh.quats.get('Head');
    for(let i=0;i<expected.length;i++)assert.ok(Math.abs(head.values[i]-expected[i])<1e-4,clip.name+' Head '+i);
  }
});

test('달솜 연출: 다른 영웅의 색과 문구는 바뀌지 않는다',()=>{
  // Outside ?hero=dalsom every tinted value keeps its original.
  assert.equal(tint('전력','달빛'),'전력');
  assert.equal(tint(0xffd21d,0xb99dff),0xffd21d);
  assert.equal(strikeLabel({atk:'atk3'}),'3타 · 날개 회오리');
  assert.equal(strikeLabel({atk:'atk_heavy',_atkChainFrom:4}),'4타 → 달빛 강하');
  assert.equal(strikeLabel({atk:'atk_heavy'}),'1타 → 달가루 찌르기');
});
