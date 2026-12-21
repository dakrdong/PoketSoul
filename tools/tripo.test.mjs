import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {AnimationMixer,DataTexture,LoopOnce,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {movementPose,motionDemo} from '../src/tripo-motion.js';
import {Player} from '../src/movement.js';

const file=await readFile('models/pikachu-tripo-rigged.glb');
// Geometry checks do not require a browser JPEG decoder. Check the actual
// bytes against the Tripo master separately from the skin and tracks.
const loader=new GLTFLoader().register(()=>({name:'test-texture',async loadTexture(){return new DataTexture()}}));
const {scene,animations,parser}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'');
const {strides}=parser.json.extras;
const mesh=scene.getObjectByProperty('isSkinnedMesh',true),point=new Vector3();
function jpeg(glb){
  const n=glb.readUInt32LE(12),json=JSON.parse(glb.subarray(20,20+n));
  const {byteOffset=0,byteLength}=json.bufferViews[json.images[0].bufferView];
  const start=28+n+byteOffset;
  return glb.subarray(start,start+byteLength);
}
function clipAt(name){
  const mixer=new AnimationMixer(scene),clip=animations.find(a=>a.name===name);
  const action=mixer.clipAction(clip).setLoop(LoopOnce,1).play();
  action.paused=true;
  action.clampWhenFinished=true;
  return u=>{
    action.enabled=true;
    action.time=u*clip.duration;
    mixer.update(0);
    scene.updateMatrixWorld(true);
  };
}
test('트리포 원본 색상과 네 발, 귀, 꼬리까지 연결된 GLB를 다시 불러온다',async()=>{
  assert.ok(jpeg(file).equals(jpeg(await readFile('models/pikachu-tripo-smooth.glb'))));
  assert.equal(mesh.skeleton.bones.length,27);
  assert.deepEqual(animations.map(a=>a.name),['Idle','Down','Walk','Run','Roll','RollLow']);
  for(const bone of mesh.skeleton.bones)assert.equal(scene.getObjectByName('Root').getObjectByName(bone.name),bone);
  for(const clip of animations)for(const track of clip.tracks)assert.ok(scene.getObjectByName(track.name.split('.')[0]));
  const {skinIndex,skinWeight}=mesh.geometry.attributes;
  for(let i=0;i<skinIndex.count;i++){
    assert.ok(skinIndex.getX(i)<27&&skinIndex.getY(i)<27);
    assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6);
  }
});
test('트리포는 선 자세의 크기를 유지하고 네발 자세와 구르기 진입에서 같은 비율을 쓴다',()=>{
  const size=node=>scene.getObjectByName(node).getWorldScale(new Vector3());
  const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' / '+b);
  const idle=clipAt('Idle');
  idle(0);
  near(size('Head').x,1);
  near(size('Belly').z,1);
  const down=clipAt('Down');
  let previous=1;
  for(let i=0;i<=16;i++){
    down(i/16);
    const head=size('Head');
    assert.ok(head.x<=previous+.0001&&head.x>=.8999);
    near(head.x,head.y);
    previous=head.x;
  }
  for(const name of ['Walk','Run','RollLow']){
    const play=clipAt(name);
    for(const t of name==='RollLow'?[0,1]:[0,.25,.5,.75,1]){
      play(t);
      near(size('Head').x,.90);
      near(size('Ribcage').x,.95);
      near(size('Belly').z,.89);
      near(size('EarL').x,size('EarR').x);
    }
  }
});
test('트리포 네 발의 지지 구간에서 발이 실제 이동 거리만큼 뒤로 움직인다',()=>{
  for(const name of ['Walk','Run']){
    const at=clipAt(name),run=name==='Run',stride=run?strides.run:strides.walk;
    const duration=animations.find(a=>a.name===name).duration;
    assert.ok(Math.abs(duration*(run?4.75:2.55)-stride)<1e-6);
    for(const [joint,phase] of Object.entries(run?{HL:.005,HR:.07,FL:.465,FR:.53}:{FL:0,FR:.5,HL:.76,HR:.26})){
      const paw=scene.getObjectByName('Paw'+joint);
      const before=phase+.04,after=phase+(run?.15:.43);
      at(before%1);
      const start=paw.getWorldPosition(new Vector3());
      at(after%1);
      const end=paw.getWorldPosition(point);
      assert.ok(Math.abs(end.z-start.z+(after-before)*stride)<.003,name+joint);
      assert.ok(Math.abs(end.y-start.y)<.006);
      assert.ok(Math.sign(end.x)===(joint[1]==='L'?1:-1));
    }
  }
});
test('트리포 걷기는 접지하고 달리기는 공중에서 뻗으며 두 종류의 구르기는 한 바퀴 돌고 착지한다',()=>{
  for(const name of ['Down','Walk','Run','Roll','RollLow']){
    const at=clipAt(name),roll=name.startsWith('Roll'),steps=roll?56:24;
    let apex=0;
    for(let i=0;i<=steps;i++){
      at(i/steps);
      let bottom=Infinity;
      for(let j=0;j<mesh.geometry.attributes.position.count;j++){
        bottom=Math.min(bottom,mesh.getVertexPosition(j,point).y);
      }
      assert.ok(bottom>-.005,name+' '+i+' floor '+bottom);
      if(name==='Walk'||name==='Down'||i===0||i===steps)assert.ok(bottom<.008,name+' '+i+' contact '+bottom);
      if(roll&&i===steps/2)assert.ok(Math.abs(scene.getObjectByName('Pivot').quaternion.x)>.97);
      apex=Math.max(apex,bottom);
    }
    if(name==='Run')assert.ok(apex>.035);
    if(roll)assert.ok(apex>.2);
  }
});
test('트리포 스페이스 입력과 반복 시연이 같은 구르기 높이와 시작 자세를 쓴다',()=>{
  const p=new Player(strides,{strafe:true}),keys=new Set(['KeyW','ShiftLeft']);
  for(let i=0;i<16;i++)p.advance(1/60,keys,0);
  assert.equal(movementPose(p,0,true)[0][0],'Run');
  p.dodge(keys,0);
  assert.equal(movementPose(p,0,true)[0][0],'Down');
  for(let i=0;i<16;i++)p.advance(1/60,keys,0);
  const demo=motionDemo('roll',.21+.465*p.roll,strides);
  assert.equal(demo.motion,'roll');
  assert.equal(demo.height,0);
  assert.equal(p.height,0);
  assert.ok(Math.abs(demo.pose.roll-p.roll)<1e-6);
  assert.deepEqual(movementPose(p,0,false),demo.layers);
  for(let i=0;i<14;i++)p.advance(1/60,new Set(),0);
  assert.equal(movementPose(p,0,false)[0][0],'Idle');
  const motions=new Set();
  for(let i=0;i<384;i++){
    const sample=motionDemo('gaits',i/60,strides);
    motions.add(sample.motion);
    assert.ok(Math.abs(sample.layers.reduce((n,a)=>n+a[2],0)-1)<1e-6);
  }
  assert.deepEqual([...motions],['idle','walk','run','roll']);
});

test('3D 피카츄는 카메라 정면을 유지하며 옆걸음과 뒷걸음을 한다',()=>{
  for(const az of [0,.73,-2.8]){
    const forward=new Vector3(-Math.sin(az),0,-Math.cos(az));
    const right=new Vector3(Math.cos(az),0,-Math.sin(az));
    for(const [keys,x,z] of [[['KeyA'],-1,0],[['ArrowRight'],1,0],[['KeyS'],0,-1],
      [['ArrowUp'],0,1],[['KeyD','ArrowDown'],1,-1]]){
      const p=new Player(strides,{strafe:true});
      p.advance(.01,new Set(),az);
      assert.equal(p.yaw,0);
      p.advance(.01,new Set(keys),az);
      assert.equal(p.yaw,az+Math.PI);
      const expected=right.clone().multiplyScalar(x).addScaledVector(forward,z).normalize();
      assert.ok(p.velocity.clone().normalize().distanceTo(expected)<1e-8);
      assert.ok(Math.abs(p.velocity.length()-(strides.pace?.walk??2.55))<1e-8);
      assert.equal(p.step>Math.PI,z<0);
      p.advance(.01,new Set(),az+.4);
      assert.equal(p.yaw,az+.4+Math.PI);
      assert.equal(p.velocity.length(),0);
    }
  }
  const other=new Player();
  other.advance(.01,new Set(['KeyD']),0);
  assert.equal(other.yaw,Math.PI/2);
});
