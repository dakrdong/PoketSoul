import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {PerspectiveCamera,Vector3} from 'three';
import {Player} from '../src/movement.js';
import {Blastoise,bossCamera,bossCover,lockOffset} from '../src/boss.js';
import {facing} from '../src/animation.js';
import {headSteps,headDegrees} from '../src/companion-look.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' ≠ '+b);
const dt=1/60;
function setup(){
  const player=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(player.position);
  player.combat.targets.push(boss);
  player.lockTarget=boss;
  return {player,boss};
}

test('보스 시선 416칸은 원래 정면 자세와 발 위치를 유지한다',()=>{
  const dir='sprites/companion/tripo/';
  const {w,h,pitch}=JSON.parse(readFileSync(dir+'atlas.json'));
  const idle=PNG.sync.read(readFileSync(dir+'idle.png'));
  const stride=w*8*4,size=stride*h;
  for(const [tier,angle] of pitch.entries()){
    const {width,height,data}=PNG.sync.read(readFileSync(dir+'look_'+angle+'.png'));
    assert.deepEqual([width,height],[w*8,h*(headSteps*2+1)]);
    const neutral=idle.data.subarray(tier*size,(tier+1)*size);
    for(let row=0;row<=2*headSteps;row++){
      const view=data.subarray(row*size,(row+1)*size);
      assert.equal(view.equals(neutral),row===headSteps);
      const feet=[130,120,145,180][tier]*stride;
      assert.ok(view.subarray(feet).equals(neutral.subarray(feet)));
    }
  }
});

test('목은 좌우 한계에서 멈추고 등 뒤를 지날 때 정면으로 부드럽게 돌아온다',()=>{
  const {player,boss}=setup(),start=boss.position.clone();
  function track(degrees){
    const r=degrees*Math.PI/180;
    player.position.copy(start).add(new Vector3(2*Math.sin(r),0,2*Math.cos(r)));
    return boss.gaze(boss,player,dt);
  }
  let prev=track(0);
  for(const [yaw,expected] of [[90,54],[180,0],[-90,-54],[0,0]]){
    for(let i=0;i<85;i++){
      const next=track(yaw);
      assert.ok(Math.abs(next.step-prev.step)<=1);
      assert.ok(Math.abs(next.degrees)<=54);
      prev=next;
    }
    near(prev.step*headDegrees,expected);
  }
  assert.ok(boss.position.equals(start));
  assert.equal(boss.yaw,0);
});

test('뒤쪽에서도 락온하고 거리에 따라 화면 중앙과 세로 화면 여백을 지킨다',()=>{
  const {player,boss}=setup();
  for(const aspect of [16/9,1,390/810])for(const gap of [1.5,4,7,15]){
    player.position.copy(boss.position).add(new Vector3(.6*gap,0,.8*gap));
    const framing=bossCamera();
    let az=Math.PI,f;
    for(let i=0;i<60;i++){
      f=framing.sample(az,player,boss,true,dt,aspect);
      assert.ok(Math.abs(f.az-az)<=dt*7+1e-8);
      az=f.az;
    }
    const {pitch,distance}=f;
    const eye=new Vector3(f.x,.97,f.z);
    const camera=new PerspectiveCamera(35,aspect,.08,155);
    camera.position.setFromSphericalCoords(distance,Math.PI/2-pitch,az).add(eye);
    camera.lookAt(eye);
    camera.setViewOffset(aspect,1,0,lockOffset(f,Math.tan(35*Math.PI/360)),aspect,1);
    camera.updateMatrixWorld();
    const foot=boss.position.clone().project(camera);
    const depth=-boss.position.clone().setY(.97).applyMatrix4(camera.matrixWorldInverse).z;
    near(foot.x,0);
    near((1-foot.y)/2-3.16/depth,.435);
    assert.ok(111*6.32/180/depth<aspect*.5);
    assert.ok(player.position.clone().project(camera).y>-.94);
    assert.equal(bossCover(player.position,boss.position,az,pitch,distance),0);
    assert.ok(bossCover(player.position,boss.position,az+Math.PI,0,distance)>.8);
    for(let i=0;i<25;i++)f=framing.sample(az,player,boss,false,dt,aspect);
    assert.equal(f,null);
  }
});

test('전광석화가 거북왕을 관통해도 회전 제한을 지키면서 보스를 중앙에 둔다',()=>{
  const {player,boss}=setup(),framing=bossCamera();
  let az=0;
  for(let i=0;i<90;i++){
    const offset=Math.max(-3.5,Math.min(1.5,1.5-(i-25)*.28));
    player.position.copy(boss.position);
    player.position.z+=offset;
    const f=framing.sample(az,player,boss,true,dt,1.5);
    assert.ok(Math.abs(f.az-az)<=7*dt+1e-8);
    az=f.az;
    near(f.x-Math.sin(az)*f.gap,boss.position.x);
    near(f.z-Math.cos(az)*f.gap,boss.position.z);
  }
  near(Math.abs(az),Math.PI);
});

test('락온 옆걸음은 반경을 유지하고 정면에서 얼굴 프레임이 떨리지 않는다',()=>{
  const {player,boss}=setup(),cam=bossCamera();
  boss.water.disabled=true; // Isolate the orbit from intentional hit knockback.
  let dir,az=0;
  const start=player.position.distanceTo(boss.position);
  for(let i=0;i<260;i++){
    const keys=new Set(i<40?[]:['KeyA']);
    const elapsed=i%2?dt:.033;
    player.advance(elapsed,keys,az);
    az=cam.sample(az,player,boss,true,elapsed,1.5).az;
    dir=facing(0,az,dir);
    const gaze=boss.gaze(boss,player,elapsed,az,dir);
    if(i>=40 && dir===0)assert.equal(Math.abs(gaze.step),0);
    near(player.position.distanceTo(boss.position),start);
  }
  assert.equal(player.orbs.target,undefined);
  assert.equal(player.orbs.shots.length,0);
});

test('접촉하면 전진이 멈추고 옆 입력 중 기본 공격이 보스에게 명중한다',()=>{
  const {player,boss}=setup();
  boss.water.disabled=true;
  const az=Math.atan2(-boss.position.x,-boss.position.z);
  for(let i=0;i<200;i++)player.advance(dt,new Set(['KeyW']),az);
  near(player.position.distanceTo(boss.position),boss.clearance);
  near(player.velocity.length(),0);
  player.lightAttack(new Set(['KeyD']),az);
  player.advance(.55,new Set(),az);
  assert.equal(boss.hits,1);
  near(player.position.distanceTo(boss.position),boss.clearance);
});
