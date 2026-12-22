import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {Scene,PerspectiveCamera,Vector3,Vector4} from 'three';
import {PNG} from 'pngjs';
import {nightMeadow,shadowDirection} from '../src/night.js';
import {overheadPixels} from '../src/overhead.js';

test('빛이 달라져도 그림자 방향은 하나이고 가로등 반대편으로 뻗는다',()=>{
  const hero=new Vector3(),lamp=new Vector3(0,2.38,0),slope=new Vector3();
  for(let d=0;d<8;d++){
    const a=d*Math.PI/4;
    hero.set(Math.sin(a)*2,0,Math.cos(a)*2);
    shadowDirection(slope,hero,lamp,[]);
    assert.ok(Math.abs(slope.x*lamp.y-hero.x)<1e-6);
    assert.ok(Math.abs(slope.y*lamp.y-hero.z)<1e-6);
    assert.ok(Math.abs(slope.z*lamp.y-1)<1e-6);
  }
  hero.set(6,0,0);
  const moon=shadowDirection(slope,hero,lamp,[]).clone();
  assert.equal(moon.z,0);
  shadowDirection(slope,hero,lamp,[new Vector4(6.6,.65,0,.9)]);
  assert.ok(slope.x<moon.x);
  shadowDirection(slope,hero,lamp,[new Vector4(5.4,.65,0,.9)]);
  assert.ok(slope.x>moon.x);
  assert.deepEqual(shadowDirection(slope,hero,lamp,[new Vector4(1,.6,0,1)]),moon);
});

test('반딧불과 조명이 같은 위치에서 움직이고 정지 중 시점만 바꾸면 그림자를 유지한다',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera(),hero=new Vector3(-1.36,0,1.32);
  const {uniforms,update}=nightMeadow(scene);
  const lamps=uniforms.flies.value;
  const glows=scene.children.filter(m=>m.geometry.isInstancedBufferGeometry);
  const swarm=glows.find(m=>m.geometry.instanceCount===lamps.length),dots=swarm.geometry;
  assert.equal(glows.length,2);
  // Fireflies belong to the scenery, beneath the boss (3.5) and the player (4).
  assert.ok(!swarm.material.transparent&&swarm.renderOrder<3.5);
  camera.position.set(-1,3,6);
  update(0,null,hero,camera);
  const initial=lamps.map(l=>l.clone());
  update(1.7,null,hero,camera);
  for(let i=0;i<lamps.length;i++){
    const l=lamps[i];
    assert.ok(l.y>0&&l.w>0&&l.w<=1&&!l.equals(initial[i]));
    const glow=new Vector4().fromBufferAttribute(dots.attributes.source,i);
    assert.ok(glow.sub(l).length()<1e-5);
  }
  const shadow=uniforms.shadowSlope.value.clone();
  camera.position.set(4,4,-4);
  update(1.7,null,hero,camera);
  assert.deepEqual(shadow,uniforms.shadowSlope.value);
  assert.ok(scene.getObjectByName('가로등').material.uniforms.opacity.value<.4);
});

test('+60도 8방향 대기와 이동의 원화, 발 기준선, 눈동자 반사점 보존',()=>{
  const root='sprites/autosprite/';
  const clips=JSON.parse(readFileSync(root+'clips.json'));
  const w=144,h=104,ground=81;
  for(const clip of ['idle','run']){
    const {data,width}=PNG.sync.read(readFileSync(root+'direct/'+clip+'_p60.png'));
    const {cols,count}=clips[clip];
    for(let i=0;i<8*count;i++){
      const bytes=Buffer.alloc(w*h*4);
      for(let y=0;y<h;y++){
        const offset=((Math.floor(i/cols)*h+y)*width+i%cols*w)*4;
        data.copy(bytes,y*w*4,offset,offset+4*w);
      }
      const src=new Uint32Array(bytes.buffer,bytes.byteOffset,w*h);
      const before=src.slice();
      const dst=overheadPixels(bytes,w,h,ground);
      assert.deepEqual(src,before);
      assert.deepEqual(dst.subarray((ground-4)*w),src.subarray((ground-4)*w));
      if(clip==='idle'){
        assert.ok(dst.filter(c=>c).length<src.filter(c=>c).length);
      }
      const white=0xfff2fdff;
      if(src.includes(white))assert.ok(dst.includes(white),clip+' '+i);
    }
  }
});

test('정면과 후면의 넓은 공격 자세만 폭을 줄이고 접지 높이를 보존한다',async()=>{
  const {bodySpan,attackPixels}=await import('../src/attack-fit.js');
  const {width,data}=PNG.sync.read(readFileSync('sprites/autosprite/combat/p30/atk2.png'));
  const w=144,h=104;
  for(const dir of [0,4]){
    let count=0;
    for(let n=0;n<18;n++){
      const slot=dir*18+n,src=new Uint32Array(w*h);
      for(let y=0;y<h;y++){
        const offset=((Math.floor(slot/16)*h+y)*width+slot%16*w)*4;
        for(let x=0;x<w;x++)src[y*w+x]=data.readUInt32LE(offset+x*4);
      }
      const dst=attackPixels(src,w,h,2,dir);
      assert.equal(attackPixels(src,w,h,2,2),src);
      if(src===dst)continue;
      assert.ok(bodySpan(dst,w,h)[0]<bodySpan(src,w,h)[0]);
      assert.equal(Math.floor(src.findLastIndex(Boolean)/w),Math.floor(dst.findLastIndex(Boolean)/w));
      count++;
    }
    assert.ok(count);
  }
});

import {bakeNormals,bossRadii,heroRadii} from '../src/sprite-normal.js';
test('144×104 도트 노멀맵은 외곽과 프레임 끝에서도 광원 방향을 유지한다',()=>{
  const w=144,h=104;
  const pixels=new Uint8Array(w*h*4),out=new Uint8Array(pixels.length);
  const at=(x,y)=>(y*w+x)*4;
  for(let y=63;y<h;y++)for(let x=96;x<w;x++)pixels[at(x,y)+3]=255;
  bakeNormals(pixels,out,w,h);
  assert.ok(out[at(96,80)]<64&&out[at(143,80)]>192);
  assert.ok(out[at(120,63)+1]>192&&out[at(120,103)+1]<64);
  assert.equal(out[at(119,83)+2],255);
  assert.deepEqual([...out.slice(0,4)],[128,128,255,255]);
});
test('노멀맵은 피카츄와 거북왕의 몸 한가운데까지 둥글게 채운다',()=>{
  // Solid bodies as wide as the drawn ones: 48 and 180 dots.
  for(const [w,h,rx,ry,radii] of [[144,104,24,27,heroRadii],[256,264,90,88,bossRadii]]){
    const pixels=new Uint8Array(w*h*4),out=new Uint8Array(pixels.length);
    const inside=i=>((i%w-w/2)/rx)**2+((Math.floor(i/w)-h/2)/ry)**2<1;
    for(let i=0;i<w*h;i++)if(inside(i))pixels[i*4+3]=255;
    bakeNormals(pixels,out,w,h,radii);
    let body=0,flat=0;
    for(let i=0;i<w*h;i++)if(inside(i)){
      body++;
      if(Math.hypot(out[i*4]-128,out[i*4+1]-128)<13)flat++;
    }
    assert.ok(flat/body<.1,w+' 평평한 비율 '+(flat/body).toFixed(2));
  }
});
