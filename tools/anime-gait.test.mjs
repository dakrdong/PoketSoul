import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {cycleLength,spriteClock} from '../src/anime-gait.js';
import {pixelPalette,bwColors} from '../src/bw-palette.js';

for(const clip of ['walk','run']){
  test(clip+' 이동 거리와 재생 위상, 일시정지, 정지 복귀',()=>{
    for(const fps of [30,60,120])for(let dir=0;dir<8;dir++){
      const p=new Player(),clock=spriteClock(),keys=new Set(['KeyW']);
      if(clip==='run')keys.add('ShiftLeft');
      const motion={clip:'run'};
      const seen=new Set();
      let origin;
      for(let i=0;i<fps*1.5;i++){
        p.advance(1/fps,keys,dir*Math.PI/4);
        origin??=p.position.clone();
        const frame=clock(p,motion,i/fps);
        assert.equal(frame.clip,clip);
        const cycles=p.position.distanceTo(origin)/cycleLength[clip];
        assert.ok(Math.abs((cycles-frame.phase)-Math.round(cycles-frame.phase))<1e-7);
        assert.deepEqual(clock(p,motion,i/fps),frame);
        seen.add(frame.index);
      }
      assert.equal(seen.size,8);
      p.advance(.01,new Set(),0);
      assert.equal(clock(p,motion,2).clip,'idle');
    }
  });
}
test('도트의 불투명 색은 캐릭터 13색만 사용',()=>{
  const data=new Uint8ClampedArray(64*64*4);
  for(let i=0;i<data.length;i++)data[i]=(i*113+Math.floor(i/70))%256;
  pixelPalette(data,64);
  for(let i=0;i<data.length;i+=4)if(data[i+3]){
    assert.equal(data[i+3],255);
    assert.ok(bwColors.includes(data[i]*65536+data[i+1]*256+data[i+2]));
  }
});
// Check the exact approved sheets sampled by motionCell, including the
// last frame of each facing, not the discarded five-row study drawings.
const spriteBase='sprites/autosprite/';
const clips=JSON.parse(readFileSync(spriteBase+'clips.json'));
for(const name of ['idle','run','roll'])for(const pitch of ['m30','00','p30','p60']){
  test(name+' '+pitch+' 정본 시트의 8방향 전 프레임이 비어 있거나 잘리지 않는다',()=>{
    const file=name==='idle'&&pitch==='00'?'idle':'direct/'+name+'_'+pitch;
    const image=PNG.sync.read(readFileSync(spriteBase+file+'.png'));
    const {count,cols,rows}=clips[name];
    assert.deepEqual([image.width,image.height],[cols*144,rows*104]);
    for(let dir=0;dir<8;dir++){
      const unique=new Set();
      for(let frame=0;frame<count;frame++){
        const slot=dir*count+frame,ox=slot%cols*144,oy=Math.floor(slot/cols)*104;
        let opaque=0,edge=0,hash=0;
        for(let y=0;y<104;y++)for(let x=0;x<144;x++){
          const i=((y+oy)*image.width+ox+x)*4;
          if(image.data[i+3]<128)continue;
          opaque++;
          hash=(Math.imul(hash,31)+y*144+x+image.data[i+1])|0;
          if(x===0||x===143||y===0||y===103)edge++;
        }
        assert.ok(opaque>100&&opaque<8000,dir+' '+frame+' area '+opaque);
        assert.equal(edge,0,dir+' '+frame+' border');
        unique.add(hash);
      }
      assert.ok(unique.size>1,'frozen direction '+dir);
    }
  });
}

import {spriteLook} from '../src/sprite-look.js';
import {Opponent} from '../src/combat.js';
test('락온 머리는 몸과 별개로 목표를 추적하고 후퇴 시 목은 90도 이내',()=>{
  const p=new Player(),look=spriteLook();
  const enemy=new Opponent(0,2,0);
  assert.equal(look.toggle(enemy),true);
  for(let dir=0;dir<8;dir++)for(let i=0;i<8;i++){
    const theta=i*Math.PI/4;
    enemy.position.set(Math.sin(theta),0,Math.cos(theta));
    const pose=look.sample(p,enemy,0,dir);
    assert.equal(pose.head,i);
    assert.ok(Math.abs((pose.head-pose.body+12)%8-4)<=2);
    assert.equal(p.yaw,0);
  }
  enemy.hp=0;
  assert.equal(look.sample(p,enemy,0,0),null);
  enemy.hp=10;
  assert.equal(look.sample(p,enemy,0,0),null);
  assert.ok(look.toggle(enemy));
  assert.equal(look.sample(p,null,0,0),null);
});

import {bakeNormals} from '../src/sprite-normal.js';
test('도트 노멀맵의 좌우·상하와 평면 중심, 내부 색상 독립성',()=>{
  const a=new Uint8Array(64*64*4),out=new Uint8Array(a.length);
  const offset=(x,y)=>4*(64*y+x);
  for(let y=8;y<57;y++)for(let x=8;x<57;x++)a[offset(x,y)+3]=255;
  bakeNormals(a,out);
  assert.ok(out[offset(8,32)]<64&&out[offset(56,32)]>192);
  assert.ok(out[offset(32,8)+1]>192&&out[offset(32,56)+1]<64);
  assert.equal(out[offset(32,32)+2],255);
  a[offset(32,32)]=255;
  const b=new Uint8Array(a.length);
  bakeNormals(a,b);
  assert.deepEqual(b,out);
});

test('카메라 기준 좌우 옆걸음과 백스텝은 후면 방향을 유지한다',()=>{
  for(const key of ['KeyA','KeyD']){
    const p=new Player(undefined,{strafe:true}),clock=spriteClock();
    const keys=new Set([key]),seen=new Set();
    for(let i=0;i<40;i++){
      p.advance(1/60,keys,0);
      const frame=clock(p,{clip:'run'},i/60);
      assert.equal(frame.clip,'sidestep');
      seen.add(frame.index);
      assert.equal(p.yaw,Math.PI);
    }
    assert.equal(seen.size,8);
    assert.equal(Math.sign(p.position.x),key==='KeyD'?1:-1);
    const down=new Set(['KeyS']);
    p.dodge(down,0);
    const start=p.position.z;
    const frames=new Set();
    while(p.backstep){
      const cel=clock(p,{clip:'roll'},0);
      assert.equal(cel.clip,'backstep');
      frames.add(cel.index);
      p.advance(1/60,down,0);
    }
    assert.equal(frames.size,8);
    assert.ok(Math.abs(p.position.z-start-1.6)<.02);
  }
});
test('배리어 전개·유지·걷기·해제와 에너지 제한',()=>{
  const p=new Player(undefined,{strafe:true}),clock=spriteClock();
  p.startGuard(0);
  assert.ok(!p.guarding);
  p.combat.energy=10;
  p.startGuard(0);
  const tick=(keys=new Set())=>{
    p.advance(1/60,keys,0);
    return clock(p,{clip:keys.size?'run':'idle'},0);
  };
  assert.equal(tick().index,0);
  for(let i=1;i<30;i++)assert.equal(tick().clip,'barrier');
  const keys=new Set(['KeyD','ShiftLeft']);
  for(let i=0;i<30;i++)assert.equal(tick(keys).clip,'guardwalk');
  assert.ok(Math.abs(p.combat.energy-7)<1e-6);
  assert.ok(Math.abs(p.position.x-.6375)<1e-5);
  p.endGuard();
  assert.equal(tick().clip,'barrier');
  for(let i=0;i<16;i++)tick();
  assert.equal(tick().clip,'idle');
});
