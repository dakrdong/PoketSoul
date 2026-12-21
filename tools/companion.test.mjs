import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Opponent} from '../src/combat.js';
import {createHash} from 'node:crypto';
import {ink} from './autosprite/companion-camera.mjs';
import {lookStep} from '../src/companion-look.js';

test('거북왕은 대기할 때만 대상의 상대 방향을 따라보고 경계에서 떨리지 않는다',()=>{
  const player=new Player(),target=new Opponent(0,0,0);
  player.position.set(1,0,-2);
  const direction=(degrees,previous=0)=>{
    const a=player.yaw+degrees*Math.PI/180;
    target.position.copy(player.position);
    target.position.x+=Math.sin(a)*2;
    target.position.z+=Math.cos(a)*2;
    return lookStep(player,target,previous);
  };
  for(let d=0;d<8;d++){
    player.yaw=d*Math.PI/4;
    for(const side of [-1,1]){
      assert.equal(direction(45*side),side);
      assert.equal(direction(22*side),0);
      assert.equal(direction(22*side,side),side);
      assert.equal(direction(15*side,side),0);
      assert.equal(direction(90*side),side);
      assert.equal(direction(135*side,side),0);
    }
  }
  player.velocity.x=1;
  assert.equal(direction(45,1),0);
  player.velocity.x=0;
  assert.equal(direction(45),1);
  target.hp=0;
  assert.equal(direction(45,1),0);
  assert.equal(lookStep(player,null,1),0);
});

const dir='sprites/companion/tripo/';
const meta=JSON.parse(readFileSync(dir+'atlas.json'));
const {w,h,pitch,directionsPerPitch:views,rows,columns,ground,walkCount,shoulderRow,lookLeftRow,lookRightRow}=meta;
function cell(sheet,x,y){
  const dst=new PNG({width:w,height:h});
  PNG.bitblt(sheet,dst,x*w,y*h,w,h,0,0);
  return dst.data;
}

test('거북왕 32시점의 원본 촬영, 기본 자세, 992칸 색·경계와 실제 게임 시트를 대조한다',()=>{
  const atlas=PNG.sync.read(readFileSync(dir+meta.image));
  const idle=PNG.sync.read(readFileSync(dir+'idle.png'));
  const raw=PNG.sync.read(readFileSync('raw/companion/tripo-views.png'));
  assert.deepEqual([columns,rows,views,walkCount],[32,31,8,16]);
  assert.deepEqual(pitch,[-30,0,30,60]);
  assert.deepEqual([atlas.width,atlas.height],[columns*w,rows*h]);
  assert.deepEqual([idle.width,idle.height],[views*w,pitch.length*h]);
  assert.deepEqual([raw.width,raw.height],[2*idle.width,2*idle.height]);
  const palette=new Set(ink),html=readFileSync('index.html','utf8');
  for(const [tier,angle] of pitch.entries()){
    const game=new PNG({width:views*w,height:(walkCount+3)*h});
    for(let d=0;d<views;d++){
      const col=tier*views+d,walk=new Set(),ref=cell(idle,d,tier);
      const shot=new PNG({width:2*w,height:2*h});
      PNG.bitblt(raw,shot,d*2*w,tier*2*h,2*w,2*h,0,0);
      assert.ok(shot.data.some((n,i)=>i%4===3&&n));
      let shellAtRest=0;
      for(let row=0;row<rows;row++){
        const key=[angle,d,row].join('/'),data=cell(atlas,col,row);
        const pixels=new Uint32Array(data.buffer,data.byteOffset,w*h);
        let area=0,top=h,bottom=0,shell=0;
        for(let i=0;i<pixels.length;i++){
          const value=pixels[i];
          if(!value)continue;
          if(!palette.has(value))assert.fail('팔레트 '+key);
          if(i%w===0||i%w===w-1)assert.fail('좌우 잘림 '+key);
          if(value===ink[10]||value===ink[11]||value===ink[12])shell++;
          const y=Math.floor(i/w);
          top=Math.min(top,y);bottom=Math.max(bottom,y);
          area++;
        }
        assert.ok(area>11000&&area<30000&&top>0&&bottom<h-1,key);
        if(row===0){
          assert.ok(data.equals(ref),key);
          shellAtRest=shell;
          if(angle===0&&d===0)assert.deepEqual([bottom-top+1,bottom+1],[180,ground]);
          if(angle===60&&d===4)assert.ok(shell>area*.30,key);
        }
        if(row<shoulderRow)walk.add(createHash('sha256').update(data).digest('hex'));
        if(row===lookLeftRow||row===lookRightRow){
          assert.ok(Math.abs(shell-shellAtRest)<120,'시선 전환 시 등껍질 변화 '+key);
          if(d===0)assert.ok(!data.equals(ref),'정면 시선 '+key);
          if(angle===0)assert.ok(data.subarray(140*w*4).equals(ref.subarray(140*w*4)),'발 이동 '+key);
        }
        if(row<shoulderRow||row>=lookLeftRow){
          const target=row<shoulderRow?row:walkCount+1+(row-lookLeftRow);
          PNG.bitblt(atlas,game,col*w,row*h,w,h,d*w,target*h);
        }
      }
      assert.equal(walk.size,walkCount+1,'보행 중복 '+col);
    }
    const packed=PNG.sync.write(game,{filterType:0,deflateStrategy:0});
    assert.ok(html.includes(packed.toString('base64')),'실행 파일에서 빠진 고도 '+angle);
  }
});

test('거북왕 어깨치기는 짧게 한 걸음을 내딛고 착지와 동시에 충돌한다',()=>{
  const {frames,contactFrame,root,totalMs}=meta.shoulder;
  assert.equal(frames.length,meta.shoulderCount);
  let time=0,advance=0;
  for(const [i,f] of frames.entries()){
    assert.deepEqual([f.startMs,f.row,f.advanceStart],[time,shoulderRow+i,advance]);
    assert.ok(f.advanceEnd>=advance);
    time+=f.ms;advance=f.advanceEnd;
  }
  for(const event of ['footfall','impact']){
    assert.deepEqual(frames.filter(f=>f.events?.includes(event)),[frames[contactFrame]]);
  }
  assert.deepEqual([time,advance],[totalMs,root.distance]);
  assert.ok(advance>1&&advance<2);
});
