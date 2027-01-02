import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {dotHeight} from '../src/handheld.js';
import {worldPixelStage,span,facet,floorRay} from '../src/world-pixels.js';
import {gold,water} from '../src/pixel-stage.js';
import {worldAura} from '../src/world-aura.js';
import {Player} from '../src/movement.js';

function setup(){
  const scene=new Scene(),camera=new PerspectiveCamera(35,1.5,.08,155);
  camera.position.set(2,3,6);
  camera.lookAt(0,.75,0);
  camera.updateMatrixWorld();
  const stage=worldPixelStage(scene,{width:900,height:600},camera,{dots:true,density:0});
  stage.begin(new Vector3(),new Vector3(0,0,-3));
  const surface=scene.children[0];
  return {camera,stage,surface,depth:surface.material.uniforms.rangeMap.value.image.data};
}

test('물줄기와 파도 면의 깊이를 원근에 맞춰 보간한다',()=>{
  const a={x:0,y:0,depth:3},b={x:10,y:0,depth:6},c={x:0,y:10,depth:6};
  assert.equal(span(a,b)(5,0),4);
  assert.equal(facet(a,b,c)(2,3),4);
  assert.equal(span(a,b)(-5,0),3);
  assert.equal(span(a,b)(15,0),6);
});

test('회전과 시점 이동 후에도 지면 도트가 월드 평면에 놓인다',()=>{
  const {camera,stage}=setup();
  const w=stage.width,h=stage.height;
  camera.setViewOffset(w,h,7,-5,w,h);
  camera.rotateZ(.082);
  camera.updateMatrixWorld();
  const at=floorRay(camera,w,h);
  for(const [x,y] of [[17,90],[80,146],[201,82]]){
    const d=at(x,y);
    const ray=new Vector3((x+.5)*2/w-1,1-(y+.5)*2/h,.5).applyMatrix4(camera.projectionMatrixInverse);
    const q=ray.multiplyScalar(-d/ray.z).applyMatrix4(camera.matrixWorld);
    assert.ok(Math.abs(q.y-.036)<1e-6);
  }
});

test('그리기 순서와 관계없이 앞의 도트만 남고 빈 점과 다음 장에는 깊이가 남지 않는다',()=>{
  const {stage,depth,surface}=setup(),i=3*stage.width+2;
  for(const order of [[3,6],[6,3]]){
    stage.begin(new Vector3(),new Vector3());
    for(const d of order)stage.over(d).dot(2,3,d===3?gold[7]:water[3]);
    stage.over(1).dot(2,3,water[7],.001);
    stage.end();
    assert.equal(depth[i],3);
    assert.equal(stage.stream.C[i],gold[7]>>>0);
    assert.ok(surface.material.depthTest&&surface.material.depthWrite);
  }
  stage.begin(new Vector3(),new Vector3());
  stage.over(2).dot(1,3,gold[6]);
  assert.equal(depth[i],Infinity);
  assert.equal(stage.stream.C[i],0);
});

test('한 줄기 안의 겹친 마디는 같은 표면을 칠하며 다른 투사체는 가린다',()=>{
  const {stage,depth}=setup(),p=stage.stream.tube();
  p.at(5).dot(2,0,water[0]);p.at(3).dot(2,0,water[0]);
  p.at(5).dot(2,0,water[6]);stage.over(4).dot(2,0,gold[7]);
  assert.equal(depth[2],3);
  assert.equal(p.C[2],water[6]>>>0);
});

test('충전과 대시는 실제 높이와 깊이가 있는 도트를 남긴다',()=>{
  const {stage,depth}=setup(),draw=worldAura(stage);
  const p=new Player(undefined,{strafe:true});
  p.combat.charging=true;p.dashFwd=.25;
  draw(p,{},.016,true);
  stage.end();
  const visible=depth.filter(Number.isFinite);
  assert.ok(visible.length>30&&Math.max(...visible)-Math.min(...visible)>.6);
});

test('전기 방어막은 정면의 깊이를 쓰고 투명한 칸은 통과시킨다',async()=>{
  const {barrierEffect,shieldReach}=await import('../src/guard.js');
  const scene=new Scene(),draw=barrierEffect(scene,false);
  const p=new Player(undefined,{strafe:true});
  p.combat.energy=50;
  p.startGuard(0);
  p.guardAge=.15;
  draw(p,.22);
  const shield=scene.children[0],m=shield.material;
  assert.ok(shield.visible&&m.depthTest&&m.depthWrite&&m.alphaTest>0);
  assert.ok(Math.abs(shield.position.z-p.position.z-shieldReach*Math.cos(p.yaw))<1e-6);
  const alpha=m.map.image.data.filter((_,i)=>i%4===3);
  assert.ok(alpha.includes(0)&&alpha.includes(255));
});

test('발광은 월드 좌표의 강한 여섯 점만 남기고 다음 장에 초기화한다',async()=>{
  const {battleLight}=await import('../src/battle-light.js');
  const l=battleLight(),a=l.uniforms.sources.value,c=l.uniforms.radiance.value;
  l.begin(8);
  for(let i=1;i<=8;i++)l.emit(new Vector3(i,.5,2),'water',i/10,2);
  assert.deepEqual(a.map(q=>q.x).sort(),[3,4,5,6,7,8]);
  assert.ok(c.every(q=>q.z>q.x));
  assert.equal(a[0].w,.25);
  l.begin(9);
  assert.ok(c.every(q=>q.length()===0));
  assert.equal(l.uniforms.courtClock.value,9);
  const dim=battleLight(true);
  dim.emit(new Vector3(),'parry',1,3);
  assert.ok(dim.uniforms.radiance.value[0].x<.5);
});

test('타격면은 카메라 회전과 상관없이 접촉점에서 펼쳐지고 시간 경과 후 사라진다',async()=>{
  const {stage,camera,depth}=setup();
  const {impactEffects}=await import('../src/impact-fx.js');
  const hits=impactEffects(stage),point=new Vector3(.1,.68,-.55),lights=[];
  stage.emit=p=>lights.push(p.clone());
  hits.react([{type:'strike',action:'atk1',target:{isBoss:true},point}],{yaw:Math.PI});
  for(const x of [2,-4]){
    camera.position.x=x;camera.lookAt(0,.65,0);camera.updateMatrixWorld();
    stage.begin(new Vector3(),null);
    hits.draw(.034,null,.3);
    stage.end();
    assert.ok(lights.at(-1).equals(point));
    const ink=depth.filter(Number.isFinite);
    assert.ok(ink.length>5&&Math.max(...ink)-Math.min(...ink)>.08);
  }
  stage.begin(new Vector3(),null);
  hits.draw(2,null,.3);stage.end();
  assert.equal(stage.active,false);
});

test('포구에서 물줄기로 그리기 도구를 바꿔도 광원 위치가 유지된다',()=>{
  const {stage}=setup(),seen=[];
  stage.emit=p=>seen.push(p);
  stage.begin(new Vector3(),null);
  const at=stage.project(new Vector3(1,1,1));
  stage.skin(at).tube().emit(at.world);
  assert.deepEqual(seen,[{x:1,y:1,z:1}]);
});

test('가로와 세로에서 필드와 이펙트의 한 도트는 화면상 정사각형이다',()=>{
  for(const [w,h] of [[1280,720],[390,844],[768,1024],[360,800],[240,960]]){
    for(const density of [0,1,2]){
      const camera=new PerspectiveCamera(35,w/h,.08,155);
      camera.position.z=8;
      camera.updateMatrixWorld();
      const style={dots:true,density};
      const stage=worldPixelStage(new Scene(),{width:w,height:h},camera,style);
      stage.begin(new Vector3());
      assert.equal(stage.height,dotHeight(style,w/h));
      assert.ok(Math.abs((w/stage.width)/(h/stage.height)-1)<.005);
      if(w>=h)assert.equal(stage.height,[192,240,320][density]);
    }
  }
});
