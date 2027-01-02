import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {seatShell} from './seat-shell.mjs';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {pixelStage} from '../src/pixel-stage.js';
import {crown,parkedPose} from '../src/shell-battery.js';
import {fortressEffects} from '../src/fortress-fx.js';
import {artilleryCue} from '../src/gmax-fire-fx.js';
import {createGiantFX} from '../src/gmax-fx.js';
import {rim,edge,amethyst} from '../src/strike-fx.js';
import {Blastoise} from '../src/boss.js';
import {Player} from '../src/movement.js';
import {arsenal} from '../src/gmax-fire.js';
import {fortressMoves} from '../src/fortress.js';
import {rushHalfWidth,rushContact} from '../src/gmax.js';

const gmaxMeta=JSON.parse(readFileSync('sprites/companion/gmax/gmax.json','utf8'));
const turretMeta=JSON.parse(readFileSync('sprites/companion/gmax/turrets.json','utf8'));
const clipsMeta=JSON.parse(readFileSync('sprites/autosprite/combat/clips.json','utf8'));

function cellStats(png,x0,y0,w,h){
  let pixels=0,top=h,bottom=-1,left=w,right=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const a=png.data[((y0+y)*png.width+(x0+x))*4+3];
    if(a>=128){
      pixels++;
      if(y<top)top=y;
      if(y>bottom)bottom=y;
      if(x<left)left=x;
      if(x>right)right=x;
    }
  }
  return {pixels,top,bottom,left,right};
}

test('거다이맥스 2D 정본 아틀라스 4고도 × 17포즈 × 8방향 전체 크기·여백·접지 무결성',()=>{
  const poseNames=Object.keys(gmaxMeta.poses);
  assert.equal(poseNames.length,17);
  assert.equal(gmaxMeta.portOffsets.length,16);
  for(let p=0;p<4;p++){
    const angle=gmaxMeta.angles[p];
    const png=PNG.sync.read(readFileSync(`sprites/companion/gmax/gmax_${angle}.png`));
    assert.equal(png.width,gmaxMeta.cols*gmaxMeta.w);
    assert.equal(png.height,gmaxMeta.rows*gmaxMeta.h);
    const expectedBottom=gmaxMeta.pivots[p];
    for(const name of poseNames){
      const pi=gmaxMeta.poses[name];
      for(let dir=0;dir<8;dir++){
        const cell=pi*8+dir;
        const cx=(cell%gmaxMeta.cols)*gmaxMeta.w;
        const cy=Math.floor(cell/gmaxMeta.cols)*gmaxMeta.h;
        const s=cellStats(png,cx,cy,gmaxMeta.w,gmaxMeta.h);
        if(parkedPose(name,dir,'rest')){
          const cel=new PNG({width:gmaxMeta.w,height:gmaxMeta.h});
          PNG.bitblt(png,cel,cx,cy,cel.width,cel.height,0,0);
          const mount=crown(cel.data,cel.width,cel.height,dir);
          assert.ok(mount,`gmax_${angle} ${name} dir=${dir} 포좌 누락`);
          assert.equal(mount.view,Math.min(dir,8-dir));
          if(name==='roar'&&angle===0&&dir===1){
            assert.equal(mount.sign,1,'기싸움 주포는 얼굴 반대쪽으로 기울어야 한다');
            assert.ok(mount.y>52,'상단 포구 여백');
          }
        }
        assert.ok(s.pixels>6000,`gmax_${angle} ${name} dir=${dir} pixels=${s.pixels}`);
        assert.ok(s.left>=1&&s.right<gmaxMeta.w-1&&s.top>=1&&s.bottom<gmaxMeta.h-1,
          `gmax_${angle} ${name} dir=${dir} clipped (${s.left},${s.top},${s.right},${s.bottom})`);
        assert.ok(Math.abs(s.bottom-expectedBottom)<=2,
          `gmax_${angle} ${name} dir=${dir} bottom=${s.bottom} expected=${expectedBottom}`);
      }
    }
  }
});

test('거대형 배포 그림 544칸은 몸통이 하나로 연결되고 포효와 보행의 방향이 일치한다',()=>{
  const {w,h,poses,cols,angles}=gmaxMeta;
  const mask=new Uint8Array(w*h),queue=new Uint32Array(w*h);
  for(const angle of angles){
    const src=PNG.sync.read(readFileSync('sprites/companion/gmax/gmax_'+angle+'.png'));
    const {data,width}=seatShell(src,angle);
    for(const [name,id] of Object.entries(poses))for(let d=0;d<8;d++){
      const cell=id*8+d,x=cell%cols*w,y=Math.floor(cell/cols)*h;
      const key=[name,angle,d].join(' ');
      let area=0,blue=0,seed;
      for(let i=0;i<mask.length;i++){
        const k=4*((y+Math.floor(i/w))*width+x+i%w);
        mask[i]=data[k+3]>=128?1:0;
        if(!mask[i])continue;
        area++;seed=i;
        if(i<136*w&&data[k+2]>data[k]+30)blue+=i%w-w/2;
      }
      if(['idle','walk','walk_m','roar'].includes(name)&&d%4!==0)
        assert.ok(blue*(d<4?1:-1)>0,key);
      assert.ok(area>6000,key);
      // Two flood fills. Opaque pixels have a single body, transparent
      // pixels a single exterior. The two materials cannot bridge a gap.
      for(const [at,value,expected] of [[seed,1,area],[0,0,w*h-area]]){
        let n=1;queue[0]=at;mask[at]=2;
        for(let j=0;j<n;j++){
          const p=queue[j];
          for(const k of [p-1,p+1,p+w,p-w])if(mask[k]===value){
            mask[k]=2;queue[n++]=k;
          }
        }
        assert.equal(n,expected,key+' alpha='+value);
      }
    }
  }
});

test('포구가 조준·충전하는 자세와 정면에는 수납 상태의 등포를 겹쳐 그리지 않는다',()=>{
  assert.equal(parkedPose('roar',0,'deluge'),false);
  assert.equal(parkedPose('roar',1,'deluge'),true);
  for(const d of [1,2,3,4,5,6,7]){
    for(const pose of ['salvo_seat','radial_spin','laser_fire','fell']){
      assert.equal(parkedPose(pose,d,'salvo'),false);
    }
    for(const move of ['gauntlet','fault'])assert.equal(parkedPose('idle',d,move),false);
  }
});

test('신규 피카츄 2D 시트(heavy5, parry, reflect) 4고도 × 8방향 전 프레임 무결성',()=>{
  for(const clip of ['heavy5','parry','reflect']){
    const meta=clipsMeta[clip];
    assert.ok(meta&&meta.count>=14,`${clip} clips.json 누락`);
    for(const dirName of ['m30','00','p30','p60']){
      const png=PNG.sync.read(readFileSync(`sprites/autosprite/combat/${dirName}/${clip}.png`));
      assert.equal(png.width,meta.cols*144);
      assert.equal(png.height,meta.rows*104);
      for(let d=0;d<8;d++)for(let f=0;f<meta.count;f++){
        const slot=d*meta.count+f;
        const s=cellStats(png,(slot%meta.cols)*144,Math.floor(slot/meta.cols)*104,144,104);
        assert.ok(s.pixels>150&&s.pixels<8000,`${dirName}/${clip} d=${d} f=${f} px=${s.pixels}`);
        assert.ok(s.left>=1&&s.right<143&&s.top>=1&&s.bottom<103,
          `${dirName}/${clip} d=${d} f=${f} clipped`);
      }
    }
  }
});

test('2D pixelStage에서 거다이맥스 화력·요새·돌진 이펙트와 16문 포트가 오류 없이 렌더링된다',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(35,1.6,.08,155);
  camera.position.set(0,8,20);
  camera.lookAt(0,1.5,0);
  camera.updateMatrixWorld();
  const canvas={width:576,height:360};
  const stage=pixelStage(scene,canvas,camera);
  const giantFx=createGiantFX(scene,false,()=>{});
  const player=new Player(undefined,{strafe:true});
  player.position.set(0,0,8);
  const boss=new Blastoise(player.position);
  boss.position.set(0,0,0);
  const w=boss.water;
  w.think(()=>.5,true);
  w.mind.giant=w.mind.enraged=w.mind.awake=true;
  w.mind.phase=2;

  // Exercise salvo, laser, radial, gauntlet, fault, echo, rally on 2D pixelStage
  const cases=[
    {move:arsenal.salvo,at:3.35},
    {move:arsenal.laser,at:3.25},
    {move:arsenal.radial,at:3.5},
    {move:fortressMoves.gauntlet,at:1.05},
    {move:fortressMoves.fault,at:1.55},
    {move:fortressMoves.echo,at:3.4},
    {move:fortressMoves.rally,at:2.95},
  ];
  for(const {move,at} of cases){
    w.clearVolley();
    w.ports=gmaxMeta.portOffsets.map(([lx,ly,lz],i)=>{
      const socket=new Vector3(lx,ly,lz);
      const direction=new Vector3(0,-.15,1).normalize();
      return {socket,joint:socket.clone(),tip:socket.clone().addScaledVector(direction,.7),direction,r:i===0?.08:.04};
    });
    w.clock.selected=move;
    w.clock.time=0;
    w.clock.cursor=0;
    if(move.fortress)w.fort={n:new Vector3(0,0,1),shots:[],wins:0,down:0,failAt:null,step:0,limit:15,target:player.position.clone().setY(.67)};
    if(move.artillery||move.id==='echo'||move.id==='rally'){
      w.fire={n:new Vector3(0,0,1),target:player.position.clone().setY(.67),last:2.48,length:18,locked:true};
    }
    w.clock.time=at;
    stage.begin(player.position,boss.position);
    giantFx(w,at,stage);
    const foot=stage.project(boss.position,0);
    if(move.fortress)fortressEffects(stage,w,player,null,null,foot,1);
    else if(move.id!=='radial')artilleryCue(stage,w,player,null);
    stage.end();
  }
  stage.begin(player.position,boss.position);
  rim(stage,boss,rushContact,.46,Math.asin(rushHalfWidth/rushContact),.22,1,amethyst);
  edge(stage,stage.local(boss,-rushHalfWidth,.12,-.27),stage.local(boss,-rushHalfWidth,.46,2.1),.098,amethyst,1);
  stage.end();
  const proj=stage.project(new Vector3(1,2,3));
  assert.deepEqual(proj.world,{x:1,y:2,z:3});
  assert.equal(typeof stage.emit,'function');
  assert.equal(typeof stage.stream.tube,'function');
  assert.equal(typeof stage.stream.along,'function');
  assert.equal(typeof stage.stream.at,'function');
});

test('거다이맥스 독립 포탑 3종(main/medium/small) × 16방위 × 7경사 = 336개 각도별 2D 시트 무결성',()=>{
  assert.equal(turretMeta.yawSteps,16);
  assert.equal(turretMeta.tiltDegs.length,7);
  for(const [tier,spec] of Object.entries(turretMeta.tiers)){
    const png=PNG.sync.read(readFileSync(`sprites/companion/gmax/turret_${tier}.png`));
    assert.equal(png.width,spec.w*spec.cols);
    assert.equal(png.height,spec.h*spec.rows);
    for(let ti=0;ti<spec.rows;ti++)for(let yi=0;yi<spec.cols;yi++){
      const s=cellStats(png,yi*spec.w,ti*spec.h,spec.w,spec.h);
      assert.ok(s.pixels>=50,`turret_${tier} yaw=${yi} tilt=${ti} px=${s.pixels}`);
      assert.ok(s.left>=1&&s.right<spec.w-1&&s.top>=1&&s.bottom<spec.h-1,
        `turret_${tier} yaw=${yi} tilt=${ti} clipped (${s.left},${s.top},${s.right},${s.bottom})`);
    }
  }
});
