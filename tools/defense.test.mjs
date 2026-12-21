import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Player} from '../src/movement.js';
import {Opponent} from '../src/combat.js';

const empty=new Set();
function practice(distance=1.65){
  const p=new Player(undefined,{strafe:true});
  p.combat.targets.push(new Opponent(0,-distance,0));
  return p;
}
function advance(p,seconds){
  while(seconds>1e-9){
    const dt=Math.min(.025,seconds);
    p.advance(dt,empty,0);
    seconds-=dt;
  }
}
test('좌우 구르기는 입력을 놓아도 방향 유지, 백스텝은 정면을 유지하고 짧게 후퇴',()=>{
  for(const [key,x,z] of [['KeyA',-2.6,0],['ArrowRight',2.6,0],['KeyS',0,1.6],['ArrowUp',0,-2.6],['',0,-2.6]]){
    const p=practice();
    p.dodge(new Set([key]),0);
    advance(p,.12);
    if(!p.backstep)assert.equal(p.height,0);
    else assert.ok(p.height>0);
    assert.equal(p.backstep,key==='KeyS');
    advance(p,key==='KeyS'?.13:.35);
    assert.equal(p.roll,0);
    assert.ok(Math.hypot(p.position.x-x,p.position.z-z)<.006);
    assert.equal(p.yaw,Math.PI);
  }
});
test('5초 간격 발사, 무대응 피격, 해제 시 구체 소멸',()=>{
  const p=practice();
  advance(p,4.975);
  assert.equal(p.orbs.shots.length,0);
  advance(p,.025);
  assert.equal(p.orbs.shots.length,1);
  advance(p,.525);
  assert.ok(p.hit);
  advance(p,4.475);
  assert.equal(p.orbs.shots.length,1);
  p.combat.targets.length=0;
  advance(p,.025);
  assert.equal(p.orbs.shots.length,0);
});
test('모든 방향에서 패링 우선, 제자리 1회 타격, 콤보 초기화',()=>{
  for(const key of ['KeyA','KeyD','KeyW','KeyS','']){
    const p=practice();
    advance(p,5.35);
    p.dodge(new Set([key]),0);
    assert.ok(p.parrying&&!p.roll&&p.atk==='atk3');
    p.lightAttack(empty,0);
    advance(p,.75);
    assert.equal(p.combat.targets[0].hits,1);
    assert.equal(p.position.length(),0);
    assert.ok(!p.busy()&&!p.comboStep&&!p.comboWindow);
  }
});
test('먼 거리 반사, 판정 전 회피, 빗나가는 구체는 패링 불가',()=>{
  const p=practice(4);
  advance(p,6.35);
  p.dodge(empty,0);
  assert.ok(p.orbs.shots[0].returning);
  advance(p,.8);
  assert.equal(p.combat.targets[0].hits,1);
  for(const side of [0,1]){
    const q=practice();
    advance(q,side?5.375:5.1);
    q.position.x=side;
    q.dodge(new Set(['ArrowDown']),0);
    assert.ok(q.backstep&&!q.parrying);
  }
});

test('옆구르기 도중 시점만 돌리면 정면은 카메라를 따르고 이동 경로는 유지된다',()=>{
  for(const side of [-1,1]){
    const p=practice(),az=.71;
    p.dodge(new Set([side<0?'KeyA':'KeyD']),az);
    assert.equal(p.rollSide,side);
    for(let i=0;i<19;i++){
      const camera=az+.035*i;
      p.advance(.025,empty,camera);
      assert.equal(p.yaw,camera+Math.PI);
    }
    assert.ok(Math.abs(p.position.x-side*2.6*Math.cos(az))<.001);
    assert.ok(Math.abs(p.position.z+side*2.6*Math.sin(az))<.001);
    assert.equal(p.rollSide,0);
  }
});

test('옆구르기는 앞축으로 한 바퀴 돌며 렌더 뒤 원래 자세를 복원한다',async()=>{
  const {Group,Vector3}=await import('three');
  const {groundRoll}=await import('../src/evasion-pose.js');
  const scene=new Group(),root=new Group();
  root.name='Root';
  scene.add(root);
  const turn=groundRoll(scene);
  for(const rollSide of [-1,1]){
    let total=0,previous=0;
    for(let i=1;i<=60;i++){
      turn.apply({rollSide,roll:i/60});
      const up=new Vector3(0,1,0).applyQuaternion(root.quaternion);
      const a=Math.atan2(-up.x,up.y);
      total+=Math.atan2(Math.sin(a-previous),Math.cos(a-previous));
      previous=a;
      assert.ok(Math.abs(up.z)<1e-9);
      turn.restore();
      assert.equal(root.position.length(),0);
      assert.equal(root.quaternion.w,1);
    }
    assert.ok(Math.abs(total-rollSide*2*Math.PI)<1e-8);
  }
});

test('백스텝은 발을 밀고 가속한 뒤 착지 전에 감속한다',()=>{
  const p=practice();
  p.dodge(new Set(['KeyS']),0);
  const distances=[];
  for(let i=0;i<5;i++){
    const start=p.position.z;
    advance(p,.049);
    distances.push(p.position.z-start);
  }
  assert.ok(distances[0]<distances[1]&&distances[1]>distances[2]);
  assert.ok(distances[2]>distances[3]&&distances[3]>distances[4]);
  assert.equal(p.height,0);
  assert.equal(p.busy(),false);
});

test('두 실사용 모델에서 앞구르기와 옆구르기의 어깨·등·착지 접촉을 검사한다',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {AnimationMixer,DataTexture,Vector3}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {groundRoll,evasionCrouch}=await import('../src/evasion-pose.js');
  for(const name of ['field','tripo-v2-motion']){
    const tri=name!=='field';
    const bytes=await readFile('models/pikachu-'+name+'.glb');
    const loader=new GLTFLoader().register(()=>({name:'test-texture',async loadTexture(){return new DataTexture()}}));
    const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    const mixer=new AnimationMixer(scene),turn=groundRoll(scene),v=new Vector3();
    const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
    const {skinIndex}=mesh.geometry.attributes;
    const bones=mesh.skeleton.bones.map(b=>b.name);
    function pose(id,u,weight=1){
      const clip=animations.find(c=>c.name===id),a=mixer.clipAction(clip).play();
      a.paused=true;
      a.time=u*clip.duration;
      a.setEffectiveWeight(weight);
    }
    for(const rollSide of [-1,0,1]){
      const lead=rollSide===1?'R':'L',trail=rollSide===1?'L':'R';
      const checks=rollSide?
        [[.32,'Arm'+lead],[.5,tri?'Ribcage':'Spine'],[.68,'Arm'+trail]]:
        [[.32,'ArmR'],[.5,tri?'Ribcage':'Spine'],[.66,tri?'Belly':'Hips'],[.85,tri?'PawH':'Foot']];
      for(const [roll,part] of checks){
        const player={strafe:true,rollSide,roll,rollStartSpeed:0};
        const tuck=evasionCrouch(player,false);
        if(tri)pose('Down',tuck);
        else{pose('Idle',0,1-tuck);pose('Walk',.68-.2*roll,tuck);}
        mixer.update(0);
        turn.apply(player);
        scene.updateMatrixWorld(true);
        let floor=Infinity,contact=Infinity;
        for(let i=0;i<skinIndex.count;i++){
          const y=mesh.getVertexPosition(i,v).y;
          floor=Math.min(floor,y);
          if(bones[skinIndex.getX(i)].startsWith(part))contact=Math.min(contact,y);
        }
        assert.ok(floor>=-.025&&contact<.022,name+' '+part+' '+floor+' '+contact);
        turn.restore();
      }
    }
  }
});

test('전기 방어막은 전기 0에서 차단, 초당 3 소모, 걷기 절반, 달리기와 충전 차단',()=>{
  const p=practice();
  p.startGuard(0);
  assert.equal(p.guarding,false);
  p.combat.gain(6);
  p.startGuard(0);
  p.advance(1,new Set(['KeyA','ShiftLeft']),0);
  assert.equal(p.velocity.length(),1.275);
  assert.equal(p.runBlend,0);
  assert.equal(p.stamina,100);
  assert.equal(p.combat.energy,3);
  p.advance(1,new Set(['KeyY']),0);
  assert.equal(p.combat.energy,0);
  assert.equal(p.guarding,false);
  p.combat.gain(99);
  p.startGuard(0);
  p.advance(.1,empty,0);
  p.endGuard();
  p.advance(.15,new Set(['KeyY']),0);
  assert.equal(p.combat.powered,true);
});

test('전방 지속 방어, 적시 반사, 후방 피격을 구분한다',()=>{
  for(const [at,az,reflect,hit] of [[4,0,false,false],[5.35,0,true,false],[5.35,Math.PI,false,true]]){
    const p=practice();
    p.combat.gain(20);
    advance(p,at);
    p.startGuard(az);
    for(let i=0;i<16;i++)p.advance(.025,empty,az);
    assert.equal(p.combat.targets[0].hits,Number(reflect));
    assert.equal(!!p.hit,hit);
    assert.equal(p.guarding,!hit);
    assert.equal(p.orbs.shots.length,0);
  }
});

test('근거리와 원거리 스페이스 패링 모두 전기 10만 얻고 스태미나는 유지한다',()=>{
  for(const distance of [1.65,4]){
    const p=practice(distance);
    advance(p,distance===4?6.35:5.35);
    p.dodge(empty,0);
    assert.equal(p.combat.energy,10);
    assert.equal(p.stamina,100);
    advance(p,.9);
    assert.equal(p.combat.energy,10);
    assert.equal(p.combat.targets[0].hits,1);
  }
});

test('달리기와 회피 소모, 3초 지침 중 걷기 전용, 회복 속도 전환과 상한',()=>{
  const p=new Player(undefined,{strafe:true});
  const sprint=new Set(['KeyW','ShiftLeft']);
  p.advance(1,sprint,0);
  assert.equal(p.stamina,85);
  p.dodge(empty,0);
  assert.equal(p.stamina,65);
  advance(p,1.475);
  assert.ok(Math.abs(p.stamina-75)<1e-6);
  p.combat.gain(30);
  p.stamina=15;
  p.position.set(0,0,0);
  p.advance(1,sprint,0);
  assert.equal(p.exhausted,3);
  assert.equal(p.stamina,0);
  p.dodge(empty,0);
  p.lightAttack(empty,0);
  p.startGuard(0);
  p.startJump();
  assert.ok(!p.busy()&&!p.guarding&&!p.jump);
  p.advance(1,sprint,0);
  assert.equal(p.velocity.length(),2.55);
  assert.equal(p.stamina,5);
  p.advance(2.5,empty,0);
  assert.equal(p.exhausted,0);
  assert.equal(p.stamina,20);
  p.dodge(empty,0);
  assert.ok(p.roll&&p.exhausted===3);
  advance(p,12);
  assert.equal(p.stamina,100);
});

test('방어 중 두 손을 앞으로 뻗고 두 발을 교대로 들며 해제하면 원래 자세를 복원한다',async()=>{
  const {readFile}=await import('node:fs/promises');
  const {AnimationMixer,DataTexture,Vector3}=await import('three');
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {guardPose}=await import('../src/guard.js');
  for(const name of ['field','tripo-v2-motion']){
    const bytes=await readFile('models/pikachu-'+name+'.glb');
    const loader=new GLTFLoader().register(()=>({name:'test-texture',async loadTexture(){return new DataTexture()}}));
    const {scene,animations}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
    const mixer=new AnimationMixer(scene);
    mixer.clipAction(animations.find(c=>c.name==='Idle')).play();
    mixer.update(.15);
    const guard=guardPose(scene),tri=name!=='field';
    const point=id=>scene.getObjectByName(id).getWorldPosition(new Vector3());
    const palm=tri?'PawF':'Paw',foot=tri?'PawH':'Foot';
    const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
    const scale=(tri?.316*143:56)*2*6.32*Math.tan(35*Math.PI/360)/180;
    const v=new Vector3(),pads=[[],[]];
    scene.updateMatrixWorld(true);
    for(let i=0;i<mesh.geometry.attributes.position.count;i++){
      mesh.getVertexPosition(i,v);
      if(v.y<.006&&Math.abs(v.x)>.05)pads[v.x>0?0:1].push(i);
    }
    for(const pad of pads)assert.ok(pad.length>0);
    const p=new Player(undefined,{strafe:true});
    p.combat.gain(40);
    p.startGuard(0);
    const planted=[null,null];
    for(const code of ['KeyW','KeyS','KeyA','KeyD','KeyA','']){
      const keys=new Set(code?[code,'ShiftLeft']:[]);
      const lifts=[0,0];
      for(let frame=0;frame<46;frame++){
        p.advance(1/60,keys,0);
        mixer.update(1/60);
        const rest=point(palm+'R');
        guard.apply(p);
        scene.updateMatrixWorld(true);
        for(const [i,id] of ['L','R'].entries()){
          if(p.guardAge>.1){
            const hand=point(palm+id),arm=point('Arm'+id);
            assert.ok(hand.z>arm.z+.09&&hand.y>arm.y-.03);
          }
          const pad=pads[i],center=new Vector3();
          let floor=Infinity;
          for(const j of pad){
            mesh.getVertexPosition(j,v);
            center.add(v);floor=Math.min(floor,v.y);
          }
          lifts[i]=Math.max(lifts[i],floor);
          if(p.guardSteps.feet[i].lift>1e-6){planted[i]=null;continue;}
          assert.ok(Math.abs(floor)<.003,name+' '+code+' '+id+' floor '+floor);
          center.setY(0).multiplyScalar(-scale/pad.length).add(p.position);
          planted[i]??=center;
          assert.ok(center.distanceTo(planted[i])<.001,name+' '+code+' '+id+' slip');
        }
        assert.ok(point(foot+'L').x-point(foot+'R').x>.14);
        guard.restore();
        assert.ok(rest.distanceTo(point(palm+'R'))<1e-7);
      }
      if(code)assert.ok(lifts.every(h=>h>.035));
      else assert.ok(p.guardSteps.feet.every(f=>!f.lift&&!f.x&&!f.z));
    }
  }
});

test('전력 해방 중 방어막으로 쓴 전기도 스페이스 패링으로 10 회복하고 해방은 연장하지 않는다',()=>{
  const p=practice();
  p.combat.gain(100);
  p.startGuard(0);
  advance(p,4);
  p.endGuard();
  advance(p,1.35);
  const before=p.combat.remaining;
  p.dodge(empty,0);
  assert.ok(p.parrying);
  assert.ok(Math.abs(p.combat.energy-98)<1e-7);
  assert.equal(p.combat.remaining,before);
});

test('이동 중 방어 전환은 네 방향 모두 걸음을 이어가며 재입력 시 현재 자세에서 돌아선다',()=>{
  for(const key of ['KeyW','KeyS','KeyA','KeyD']){
    const p=new Player(undefined,{strafe:true}),keys=new Set([key]);
    p.combat.gain(40);
    const tick=()=>p.advance(1/60,keys,0);
    for(let i=0;i<18;i++)tick();
    const stride=p.velocity.clone().multiplyScalar(1/60);
    assert.ok(stride.length()>0);
    p.startGuard(0);
    const feet=p.guardSteps;
    function transition(on,frames){
      const weight=p.guardWeight;
      if(on)p.startGuard(0);
      else p.endGuard();
      assert.equal(p.guardWeight,weight);
      assert.equal(p.guarding,on);
      for(let i=0;i<frames;i++){
        const before=p.guardWeight,expected=p.position.clone().addScaledVector(stride,on ? .5 : 1);
        tick();
        assert.ok(expected.distanceTo(p.position)<1e-7);
        const change=(p.guardWeight-before)*(on?1:-1);
        assert.ok(change>0&&change<.11);
        assert.equal(p.guardSteps,feet);
      }
    }
    transition(true,15);
    assert.equal(p.guardWeight,1);
    transition(false,6);
    transition(true,6);
    assert.equal(p.guardWeight,1);
    transition(false,15);
    assert.equal(p.guardWeight,0);
  }
});
