import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DataTexture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Player} from '../src/movement.js';
import {Blastoise,bossCamera,lockOffset} from '../src/boss.js';
import {arsenal,salvoLimit,salvoReady,sightLine,sweepReach,radialFront} from '../src/gmax-fire.js';
import {cueSheet} from '../src/cue-sheet.js';
import {arenaRadius,coverStones,between,runway,expanded} from '../src/giant-arena.js';
import {growth,stampede,giantPose} from '../src/gmax.js';
import {bindGiant,crownSpan,poseGiant,swapTime} from '../src/gmax-rig.js';
import {createPosePlayer} from '../src/actionmesh-playback.js';
import {bossScale} from '../src/turtle-aim.js';
import {fortressMoves,phaseHealth,footprint} from '../src/fortress.js';
const dt=1/60,keys=new Set();
function encounter(){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  p.mortal=true;
  p.position.set(0,0,4);
  const b=new Blastoise(p.position),w=b.water;
  b.position.set(0,0,0);
  w.think(()=>.49);
  p.combat.targets.push(b);
  b.hp=.2*b.maxHp;
  return {p,b,w,step:()=>p.advance(dt,keys,0)};
}
test('20% 진입은 한 번만, 진행 중인 포탄을 거두되 문장 충전을 보존하고 무피해로 밀어낸다',()=>{
  const {p,b,w,step}=encounter();
  b.hp++;
  step();
  assert.ok(!w.giant);
  w.shells.push({});w.field.seals[0].charge=9;
  b.hp--;
  step();
  assert.equal(w.clock.move,growth);
  assert.equal(w.shells.length,0);
  assert.equal(w.field.seals.length,3);
  assert.equal(w.field.seals[0].charge,9);
  for(let i=0;i<60;i++)step();
  assert.equal(p.hp,100);
  assert.ok(p.position.z>7);
  b.receive(10,0,0);
  assert.equal(b.hp,640);
  for(let i=0;i<270;i++)step();
  assert.equal(w.scale,2);
  assert.equal(b.hp,phaseHealth);assert.equal(b.maxHp,1600);
  assert.equal(w.clock.move,stampede);
  for(let i=0;i<100;i++){
    w.mind.random=()=>i*.01;
    assert.ok(['stampede','boxing','iron','salvo','radial','laser',...Object.keys(fortressMoves)].includes(w.mind.choose(i%15)));
  }
  w.think();assert.equal(w.giant,false);
});
test('벽에 몰려도 실제 직선 돌진은 세 번, 세 번째 제동 뒤 3초간 무릎 회복',()=>{
  const {p,b,w,step}=encounter();
  let lane=null,n=0,kneeling=0;
  for(let i=0;i<962;i++){
    step();
    if(w.lane){
      if(w.lane!==lane){
        lane=w.lane;n++;
        assert.ok(lane.length>4.9,'거리 '+lane.length);
      }
      const d=b.position.clone().sub(lane.origin);
      assert.ok(d.cross(lane.n).length()<1e-6);
    }
    if(w.clock.phase==='kneel')kneeling++;
    assert.ok(Number.isFinite(p.position.z+b.yaw));
  }
  assert.equal(n,3);assert.equal(kneeling,180);
  assert.equal(w.contacts.length,3);
  assert.ok(p.hp>0);
});
test('돌진을 패링하면 해당 돌진에만 한 번 반격하며 다음 출발 전에 다시 조준한다',()=>{
  const {p,b,w,step}=encounter();
  let parried=false,first;
  for(let i=0;i<590;i++){
    step();
    if(w.incoming(p)&&!parried){
      first=w.lane.n.clone();
      assert.ok(w.deflect(p));parried=true;
      assert.ok(!w.deflect(p));
    }
    if(w.contacts.length===1&&w.clock.phase==='brake')p.position.set(3,0,-3);
    if(w.lane?.i===1)break;
  }
  assert.equal(w.contacts[0],'parry');
  assert.equal(b.hits,1);
  assert.equal(p.hp,100);
  assert.ok(first.dot(w.lane.n)<0);
});

async function model(id){
  const bytes=await readFile('models/blastoise-'+id+'-game.glb');
  const loader=new GLTFLoader().register(()=>({name:'texture-stub',async loadTexture(){return new DataTexture();}}));
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
}
const normal=await model('actionmesh'),native=await model('gmax');
const body=normal.scene.getObjectByProperty('isSkinnedMesh',true);
const giant=bindGiant(native.scene.getObjectByProperty('isMesh',true).geometry,body,body.material);
const play=createPosePlayer(normal.scene,body,normal.animations,{animFps:60});
const v=new Vector3();
function span(mesh){
  const a=mesh.geometry.attributes.position;
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<a.count;i++){
    const x=Math.abs(a.getX(i)),z=a.getZ(i);
    mesh.getVertexPosition(i,v);
    if(x>.1&&z>0)lo=Math.min(lo,v.y);
    if(x>.085&&x<.18&&z>.14&&(mesh!==giant||a.getY(i)<.76))hi=Math.max(hi,v.y);
  }
  return hi-lo;
}
test('포구 제외 발바닥~머리 높이가 교체 순간에 일치하고 성장 완료 시 두 배다',()=>{
  const {w,step}=encounter();
  step();
  const ratio=giant.userData.ratio;
  for(const t of [swapTime,2.62]){
    w.clock.time=t;
    const pose=giantPose(w);
    play.applyPose(pose,t);
    poseGiant(giant,w,pose,t);
    const a=span(body)*bossScale*w.scale,c=span(giant)*bossScale*w.scale*ratio;
    console.log(t,'일반형',a.toFixed(5),'거대형',c.toFixed(5),'보정 배율',ratio.toFixed(6));
    assert.ok(Math.abs(a-c)<.001);
    assert.ok(Math.abs(c-crownSpan(body.geometry,false)*bossScale*w.scale)<.001);
  }
});
function rigidGroup(test){
  const p=giant.geometry.attributes.position,ids=[];
  for(let i=0;i<p.count;i++)if(test(p.getX(i),p.getY(i),p.getZ(i)))ids.push(i);
  assert.ok(ids.length>15);
  const anchor=ids[0],a=new Vector3().fromBufferAttribute(p,anchor);
  const pairs=ids.filter((_,i)=>i%7===0).map(i=>[i,a.distanceTo(v.fromBufferAttribute(p,i))]);
  return ()=>{
    giant.getVertexPosition(anchor,a);
    for(const [i,len] of pairs)assert.ok(Math.abs(giant.getVertexPosition(i,v).distanceTo(a)-len)<.00001);
  };
}
test('포효·돌진·무릎 짚기와 근접 연계 중 턱·포탑·등판의 내부 길이가 고정된다',()=>{
  const {w,step}=encounter();
  step();
  const checks=[rigidGroup((x,y,z)=>y>.78||y>.35&&z<-.23),
    rigidGroup((x,y,z)=>Math.abs(x)<.12&&z>.34&&y>.515)];
  for(const m of [growth,stampede,w.mind.moves.boxing,w.mind.moves.iron,w.mind.moves.iron.counter]){
    w.clock.selected=m;
    for(let t=m===growth?swapTime:0;t<m.recover;t+=1/24){
      w.clock.time=t;
      poseGiant(giant,w,m===growth||m===stampede?giantPose(w):{clip:m.id},t);
      for(const check of checks)check();
    }
  }
});
test('타격한 쪽만 떨리고 0.245초 뒤 복귀, 조준 반대쪽은 그대로다',()=>{
  const {w,step}=encounter();step();w.clock.selected=stampede;w.clock.time=1.51;
  for(const [m,sample] of [[giant,pose=>poseGiant(giant,w,pose,1.5)],[body,pose=>play.applyPose(pose,2)]]){
    const p=m.geometry.attributes.position;
    const hand=(side)=>{
      let best=-Infinity,id;
      for(let i=0;i<p.count;i++){
        const d=p.getX(i)*side+p.getZ(i);
        if(p.getY(i)<.55&&d>best){id=i;best=d;}
      }
      return m.getVertexPosition(id,new Vector3());
    };
    const pose={clip:'idle',u:0};
    sample(pose);const left=hand(-1),right=hand(1);
    const hit={point:left,direction:new Vector3(0,0,-1),age:.015,force:1};
    sample({...pose,hit});
    const shift=hand(-1).distanceTo(left),far=hand(1).distanceTo(right);
    console.log(m===giant?'거대형':'일반형','근거리',shift,'반대쪽',far);
    assert.ok(shift>.003&&far<.001);
    sample(pose);assert.ok(hand(-1).distanceTo(left)<.0001);
  }
});

test('새 자세의 지면 높이, 첫 두 걸음 및 접촉 순간의 손·박치기 위치를 실제 스킨으로 대조한다',()=>{
  const parent=giant.parent,old=parent.scale.clone(),q=new Vector3();
  parent.scale.setScalar(2*bossScale*giant.userData.ratio);
  try{
    for(const id of Object.keys(fortressMoves)){
      const {w,p}=encounter();
      w.mind.giant=w.mind.awake=true;
      p.position.z=id==='gauntlet'?3.2:id==='march'?4.25:7;
      w.mind.take(id);w.clock.time=-.01;w.advance(p,.02);
      const {arms,head,legs}=giant.userData.joints;
      const sample=t=>{w.clock.time=t;poseGiant(giant,w,{clip:'idle',u:0},t);};
      if(id==='march'){
        for(const [t,leg] of [[1.27,1],[1.77,0],[2.27,1],[3.18,0]]){
          sample(t);assert.ok(legs[leg].position.y-legs[1-leg].position.y>.08);
        }
      }
      for(const {i,at} of w.clock.move.beats){
        sample(at);
        let low=Infinity;
        for(let j=0;j<giant.geometry.attributes.position.count;j++)
          low=Math.min(low,giant.getVertexPosition(j,q).y);
        assert.ok(Math.abs(low)<.00001,id+' '+i+' '+low);
        if(id==='gauntlet'&&i<2||id==='march'&&i>=4){
          const {position}=footprint(w,i);
          const face=id==='march'&&i===5;
          if(face)q.set(0,-.038,.123).applyMatrix4(head.matrixWorld);
          else q.set(i===1?-.159:.159,-.156,.187).applyMatrix4(arms[i===1?0:1].matrixWorld);
          assert.ok(q.y<(face?2:.4));
          assert.ok(q.setY(0).distanceTo(position)<(face?.4:.08));
        }
      }
    }
  }finally{parent.scale.copy(old);}
});

function drill(id,gap=6){
  const s=encounter(),{p,w,b}=s;
  w.mind.giant=w.mind.enraged=true;
  w.mind.phase=2;
  p.position.z=gap;
  b.yaw=0;
  w.mind.practice=[id];
  for(let i=0;i<120&&!w.artillery;i++)s.step();
  assert.equal(w.clock.move,arsenal[id]);
  return s;
}
test('사격은 거대형에서만 선택하고 일반형의 물 공격과 섞지 않는다',()=>{
  const {w}=encounter();
  for(const giant of [false,true]){
    w.mind.giant=giant;
    const seen=new Set();
    for(let i=0;i<300;i++){
      w.mind.random=()=>i/300;
      seen.add(w.mind.choose(2.1));
    }
    for(const id in arsenal)assert.equal(seen.has(id),giant);
    if(giant)for(const id of seen)assert.ok(arsenal[id]||fortressMoves[id]||['stampede','boxing','iron'].includes(id));
  }
});
test('전방위 파문은 세 번 모두 실제 거리에서 판정과 만나고 피격 후에는 플레이어를 따라가지 않는다',()=>{
  for(const gap of [3,5,7,15,18]){
    const {w,p,b,step}=drill('radial');
    p.position.set(gap*Math.sin(.28),0,gap*Math.cos(.28));
    assert.equal(between(b.position,p.position),null);
    for(const {at,i} of arsenal.radial.markers){
      while(w.clock.time<at-.09)step();
      assert.equal(w.contacts.length,i);
      // Earlier bursts can push the player away from the initial spawn.
      const actual=p.position.distanceTo(b.position);
      assert.ok(radialFront(w).radius<actual);
      while(w.contacts.length===i&&w.clock.time<at+.05)step();
      assert.equal(w.contacts[i],'hit');
      const atBeat=radialFront({boss:b,fire:w.fire,clock:{move:w.clock.move,time:at}});
      assert.ok(Math.abs(atBeat.radius-actual)<1e-6);
      const after=radialFront(w);
      assert.equal(after.i,i);
      assert.ok(after.radius>=actual-1e-6);
      p.position.x+=1;
      sightLine(w,p);
      assert.deepEqual(radialFront(w),after);
      p.position.x-=1;
    }
  }
});
for(const id of ['salvo','radial']){
  test(id+' 연사 3초, 초당 1타, 3회만 피해를 주고 각 타를 따로 패링한다',()=>{
    const {w,p,step}=drill(id);
    const m=w.clock.move,loss=id==='salvo'?15:9;
    assert.ok(Math.abs(m.stop-m.release-3)<1e-9);
    const hits=[];
    let hp=p.hp;
    while(w.clock.time<m.stop+.1){
      step();
      if(p.hp!==hp){hits.push(w.clock.time);assert.equal(hp-p.hp,loss);hp=p.hp;}
    }
    assert.equal(hits.length,3);
    hits.forEach((t,i)=>assert.ok(Math.abs(t-m.release-.5-i)<dt+.001));
    assert.deepEqual(w.contacts,['hit','hit','hit']);
    const c=drill(id);
    while(c.w.clock.time<m.stop){
      if(c.w.incoming(c.p)){
        assert.ok(c.w.deflect(c.p));
        assert.ok(!c.w.deflect(c.p));
      }
      c.step();
    }
    assert.deepEqual(c.w.contacts,['parry','parry','parry']);
    assert.equal(c.p.hp,100);
    const sounds=cueSheet(m).filter(([,name])=>name==='salvoA'||name==='salvoB');
    assert.equal(sounds.length,30);
    assert.ok(sounds.every(([at])=>at>=m.release&&at<m.stop));
    sounds.forEach(([at,name],i)=>{
      assert.equal(name,i%2?'salvoB':'salvoA');
      assert.ok(Math.abs(at-m.release-i*.1)<1e-8);
    });
    assert.ok(!cueSheet(m).some(([,name])=>['jab','burst','crush'].includes(name)));
  });
}
test('일제 사격의 조준을 벗어나면 빗나가며 전방위는 뒤에서도 맞는다',()=>{
  for(const id of ['salvo','radial']){
    const {w,p,step}=drill(id);
    while(w.clock.time<w.clock.move.release+.29)step();
    p.position.set(0,0,-6);
    while(!w.contacts.length)step();
    assert.equal(w.contacts[0],id==='salvo'?'miss':'hit');
  }
});
test('주포는 마지막 반 초에 옆으로 구른 자리를 추적하지 않는다',()=>{
  for(const gap of [2.6,6,12,17])for(const key of ['KeyA','KeyD']){
    const {w,p,step}=drill('laser',gap);
    while(w.clock.time<2.5-1e-9)step();
    const ray=w.fire.n.clone();
    p.dodge(new Set([key]),0);
    while(w.clock.time<w.clock.move.stop)step();
    assert.ok(w.fire.n.equals(ray));
    assert.deepEqual(w.contacts,['miss']);
    assert.equal(p.hp,100);
  }
});
test('너무 일찍 굴렀거나 탈진해서 구르지 못하면 주포는 계속 추적한다',()=>{
  for(const tired of [true,false]){
    const {w,p,step}=drill('laser',6);
    while(w.clock.time<(tired?2.6:2.4))step();
    if(tired)p.exhausted=1;
    p.dodge(new Set(['KeyD']),0);
    assert.equal(!!p.roll,!tired);
    assert.equal(w.fire.locked,false);
    while(w.clock.time<w.clock.move.stop)step();
    assert.deepEqual(w.contacts,['hit']);
  }
});
test('회피하지 않으면 주포는 정확히 3초 뒤에 조준을 고정하고 바닥을 한 번 휩쓴다',()=>{
  for(const choice of ['hit','parry','evade','miss']){
    const {w,p,step,b}=drill('laser');
    const m=w.clock.move;
    assert.equal(m.breaker.release-m.breaker.start,3);
    p.position.set(5,0,5);
    while(w.clock.time<2.94)step();
    assert.ok(Math.abs(b.yaw-Math.PI/4)<1e-6);
    p.position.set(8,0,0);
    while(w.clock.time<m.release)step();
    assert.ok(w.fire.locked&&w.fire.n.x>.999);
    if(choice==='miss')p.position.z=3;
    let last=0;
    while(w.clock.time<m.stop){
      if(!w.contacts.length&&w.incoming(p)){
        assert.equal(w.deflect(p,true),false);
        assert.equal(w.parryLead(p),null);
        if(choice==='parry'){
          assert.equal(w.deflect(p,false,.1),false);
          if(p.parryReady)assert.equal(p.attemptParry(),false);
        }
        if(choice==='evade'&&!p.roll)p.dodge(new Set(['KeyW']),Math.PI*.5);
      }
      step();
      assert.ok(Math.abs(b.yaw-Math.PI*.5)<1e-6);
      assert.ok(sweepReach(w)>=last);
      last=sweepReach(w);
    }
    const result=choice==='parry'?'hit':choice;
    assert.deepEqual(w.contacts,[result]);
    assert.equal(p.hp,result==='hit'?60:100);
    assert.equal(p.combat.energy,0);
  }
});
test('16개 포구의 사격 방향은 포신 축과 일치하며 회전 중에는 360도로 퍼진다',()=>{
  const parent=giant.parent,old=parent.scale.clone();
  parent.scale.setScalar(2*bossScale*giant.userData.ratio);
  try{
    for(const m of Object.values(arsenal)){
      const {w,p}=drill(m.id);
      w.clock.time=m.release+.28;
      sightLine(w,p);
      poseGiant(giant,w,{clip:'idle'},w.clock.time);
      const {ports}=giant.userData;
      assert.equal(ports.length,16);
      const angles=[];
      for(const port of ports){
        const axis=port.tip.clone().sub(port.joint).normalize();
        if(m===arsenal.radial){
          angles.push(Math.atan2(axis.x,axis.z));
          assert.ok(axis.y<0);
        }else{
          const aim=m===arsenal.salvo?p.position.clone().setY(.62):new Vector3(0,.06,sweepReach(w));
          assert.ok(axis.dot(aim.sub(port.tip).normalize())>.9999);
          if(m===arsenal.laser)break;
        }
      }
      if(m===arsenal.radial){
        assert.equal(giant.morphTargetInfluences[0],1);
        angles.sort((a,b)=>a-b);
        for(let j=1;j<angles.length;j++)assert.ok(Math.abs(angles[j]-angles[j-1]-Math.PI/8)<.001);
      }else assert.equal(giant.morphTargetInfluences[0],0);
    }
  }finally{parent.scale.copy(old);}
});
test('밀착 시 카메라가 서서히 올라가고 양쪽 화면비에서 발 위치를 화면 안에 둔다',()=>{
  const {p,b}=drill('salvo',2.48);
  for(const aspect of [16/9,9/16]){
    const camera=bossCamera(),tan=Math.tan(35*Math.PI/360);
    let first,last;
    for(let j=0;j<90;j++){
      const f=camera.sample(0,p,b,true,dt,aspect);
      first??=f;last=f;
    }
    assert.ok(last.pitch>first.pitch+.14);
    const feet=.5+.97*Math.cos(last.pitch)/(2*tan*(last.distance+.97*Math.sin(last.pitch)))-lockOffset(last,tan);
    assert.ok(feet>.58&&feet<.94,String(feet));
  }
});

test('변신과 함께 석판이 안쪽부터 닫히고 이동 지름은 19에서 38로 늘어난다',()=>{
  const {w,p,step}=encounter();
  assert.equal(arenaRadius(w),9.5);
  p._clampStep(0,24);
  assert.equal(p.position.z,9.5);
  let last=arenaRadius(w);
  for(let i=0;i<240;i++){
    step();
    const radius=arenaRadius(w);
    assert.ok(radius>=last&&radius<=19);
    if(w.clock.time<1.25)assert.equal(radius,9.5);
    if(w.clock.time>expanded)assert.equal(radius,19);
    last=radius;
  }
  assert.equal(last,19);
  p.position.set(0,0,0);
  const a=Math.PI/16;
  p._clampStep(Math.sin(a)*24,Math.cos(a)*24);
  assert.ok(Math.abs(p.position.length()-19)<1e-6);
  w.think();
  assert.equal(arenaRadius(w),9.5);
});
test('모든 방벽과 석주에서 전후 사선, 고속 이동, 어깨 돌진과 옆 미끄러짐을 같은 위치로 제한한다',()=>{
  const {p,b}=drill('salvo');
  for(const wall of coverStones){
    const n=new Vector3(wall.s,0,wall.c);
    const foot=new Vector3(wall.x,0,wall.z);
    const out=foot.clone().addScaledVector(n,2);
    assert.equal(between(b.position,out)?.wall,wall);
    assert.equal(between(out,b.position)?.wall,wall);
    assert.ok(runway(b.position,n)<foot.length()-wall.depth);
    p.position.set(0,0,0);
    p._clampStep(out.x,out.z);
    assert.ok(Math.abs(p.position.length()-foot.length()+wall.depth+.38)<.001);
    assert.equal(between(b.position,p.position),null);
    const x=p.position.x,z=p.position.z;
    p._clampStep(n.x+n.z*.35,n.z-n.x*.35);
    assert.ok(Math.abs(Math.hypot(p.position.x-x,p.position.z-z)-.35)<.001);
  }
});
for(const id of ['salvo','radial']){
  test(id+' 준비 3초, 발사 3초, 방벽과 석주 뒤에서는 세 타격과 패링 신호가 모두 차단된다',()=>{
    for(const stone of [coverStones[0],coverStones[9]]){
      const {w,p,b,step}=drill(id);
      p.position.set(stone.x+stone.s*2,0,stone.z+stone.c*2);
      const m=w.clock.move;
      assert.equal(m.release,3);
      assert.equal(m.stop,6);
      const hp=p.hp;
      for(let i=0;i<450&&w.clock.time<m.stop;i++){
        assert.equal(w.incoming(p),false);
        assert.equal(w.parryLead(p),null);
        assert.equal(w.deflect(p),false);
        step();
      }
      assert.deepEqual(w.contacts,['cover','cover','cover']);
      assert.equal(p.hp,hp);
      assert.equal(b.hits,0);
    }
  });
  test(id+' 매 타격에 엄폐를 다시 확인하고 바깥에서는 맞거나 패링할 수 있다',()=>{
    const {w,p,b,step}=drill(id,13.5);
    const hp=p.hp;
    for(let i=0;i<450&&w.clock.time<6;i++){
      if(w.contacts.length===1)p.position.x=3.9;
      if(w.contacts.length===2&&w.incoming(p))assert.ok(w.deflect(p));
      step();
    }
    assert.deepEqual(w.contacts,['cover','hit','parry']);
    assert.equal(p.hp,hp-(id==='salvo'?15:9));
    assert.equal(b.hits,1);
  });
}
test('주포 레이저는 확장 영역까지 닿고 방벽으로 막히지 않는다',()=>{
  const {w,step}=drill('laser',18.6);
  for(let i=0;i<320&&!w.contacts.length;i++)step();
  assert.deepEqual(w.contacts,['hit']);
});
for(const id of ['salvo','radial']){
  test(id+' 락온 근접전에서 0.4초 뒤 달리기 시작해 발사 전에 벽을 돌아 숨을 수 있다',()=>{
    const {w,p,b,step}=drill(id,2.6);
    p.lockTarget=b;
    p.strides={walk:.56,run:1.44,sideWalk:.56,pace:{walk:2.35,run:4.75}};
    for(let i=0;i<24;i++)step();
    const sprint=(frames,...directions)=>{
      const buttons=new Set(['ShiftLeft',...directions]);
      for(let i=0;i<frames;i++){
        const yaw=Math.atan2(p.position.x-b.position.x,p.position.z-b.position.z);
        p.advance(dt,buttons,yaw);
      }
    };
    sprint(11,'KeyS','KeyD');
    sprint(121,'KeyS');
    sprint(21,'KeyA');
    assert.ok(w.clock.time<3);
    assert.equal(between(b.position,p.position)?.wall,coverStones[0],p.position.toArray().join(','));
    for(let i=0;i<200;i++)step();
    assert.deepEqual(w.contacts,['cover','cover','cover']);
  });
}

test('일제사격은 양쪽 한계 직전까지 발을 고정한 채 16개 포신으로 좌우와 높이를 조준한다',()=>{
  const {w,p,b}=drill('salvo',7),parent=giant.parent;
  const saved=parent.scale.clone();
  parent.scale.setScalar(2*bossScale*giant.userData.ratio);
  try{
    w.clock.time=2;
    sightLine(w,p);
    poseGiant(giant,w,{clip:'idle'},w.clock.time);
    const {ports}=giant.userData;
    assert.equal(new Set(ports.map(port=>port.bone)).size,16);
    const rest=ports.map(({bone})=>({base:bone.position.clone(),angle:bone.quaternion.clone()}));
    const edge=7*Math.tan(salvoLimit-.001);
    for(const x of [1.55,edge,-1.55,-edge]){
      w.clock.time+=.27;
      p.position.x=x;p.height=.47;
      sightLine(w,p);
      poseGiant(giant,w,{clip:'idle'},w.clock.time);
      assert.equal(b.yaw,0);
      assert.ok(!w.fire.step);
      for(const [i,{bone,tip,direction}] of ports.entries()){
        assert.ok(bone.isBone&&bone.position.distanceTo(rest[i].base)<1e-7);
        assert.ok(bone.quaternion.angleTo(rest[i].angle)>.05);
        const target=p.position.clone().setY(.62+p.height);
        assert.ok(direction.dot(target.sub(tip).normalize())>.99999);
      }
    }
  }finally{parent.scale.copy(saved);}
});

test('일제사격은 급격한 방향 전환에도 포신 전개와 실제 선회가 끝나야 잰걸음을 시작한다',()=>{
  for(const sign of [-1,1]){
    const {w,b,p}=drill('salvo',7);
    b.yaw=sign*(Math.PI-.1);
    const initial=b.yaw;
    const move=angle=>p.position.set(7*Math.sin(angle),0,7*Math.cos(angle));
    move(initial+sign*1.3);
    w.clock.time=salvoReady-.04;
    sightLine(w,p);
    assert.ok(!w.fire.step);
    move(initial);
    w.clock.time=2.1;
    sightLine(w,p);
    move(initial+sign*1.3);
    for(let i=1;i<=11;i++){
      w.clock.time=2.1+i*dt;
      sightLine(w,p);
      const reached=i===11;
      assert.equal(b.yaw,initial);
      assert.equal(!!w.fire.step,reached);
      assert.equal(w.fire.traverse===sign*salvoLimit,reached);
      const az=Math.atan2(w.fire.n.x,w.fire.n.z)-initial;
      const expected=sign*Math.min(salvoLimit,i*dt*200*Math.PI/180);
      assert.ok(Math.abs(Math.atan2(Math.sin(az),Math.cos(az))-expected)<1e-7);
    }
    w.clock.time+=.1;
    sightLine(w,p);
    assert.ok(sign*(b.yaw-initial)>0);
    assert.ok(Math.abs(w.fire.traverse)<=salvoLimit);
  }
});

test('일제사격 조준 고정 중 도망가는 목표를 따라 새 걸음을 떼지 않는다',()=>{
  const {w,p,b,step}=drill('salvo',7);
  while(!w.fire.locked)step();
  const yaw=b.yaw;
  p.position.set(7,0,0);
  while(w.fire.locked){
    step();
    assert.equal(b.yaw,yaw);
    assert.ok(!w.fire.step);
  }
  assert.deepEqual(w.contacts,['miss']);
  for(let i=0;i<20;i++)step();
  assert.ok(b.yaw>yaw);
});

test('일제사격 잰걸음은 양쪽 모두 한쪽 발을 딛고 다른 발을 옮기며 발사 직전에는 사선을 지킨다',()=>{
  const parent=giant.parent,scale=parent.scale.clone(),yaw=parent.rotation.y;
  const {position,skinIndex}=giant.geometry.attributes;
  const local=new Vector3(),feet=[];
  parent.scale.setScalar(2*bossScale*giant.userData.ratio);
  try{
    for(const sign of [-1,1]){
      const {w,p,b,step}=drill('salvo',7);
      while(w.clock.time<2.96)step();
      const foot=id=>giant.getVertexPosition(id,new Vector3()).applyMatrix4(giant.matrixWorld);
      poseGiant(giant,w,{clip:'idle'},w.clock.time);
      if(!feet.length)for(const joint of [6,7]){
        let y=Infinity,key;
        for(let i=0;i<position.count;i++)if(skinIndex.getX(i)===joint&&giant.getVertexPosition(i,local).y<y){
          y=local.y;key=i;
        }
        feet.push(key);
      }
      const lead=sign>0?1:0,planted=foot(feet[1-lead]),start=b.yaw;
      let landed,target,lifts=[0,0],plants=0;
      p.position.x=sign*5.8;
      for(let i=0;i<36;i++){
        step();
        if(!w.fire.step)assert.equal(b.yaw,start);
        else if(w.fire.step.u===0)assert.equal(w.fire.traverse,sign*salvoLimit);
        parent.rotation.y=b.yaw;
        poseGiant(giant,w,{clip:'idle'},w.clock.time);
        if(w.fire.locked){
          target??=w.fire.target.clone();
          p.position.x-=sign*.05;
          assert.ok(target.distanceTo(w.fire.target)<1e-8);
          for(const port of giant.userData.ports){
            assert.ok(port.direction.dot(target.clone().sub(port.tip).normalize())>.99999);
          }
        }
        const turn=w.fire.step;
        if(!turn)continue;
        const pair=feet.map(foot);
        for(let k=0;k<2;k++)lifts[k]=Math.max(lifts[k],pair[k].y);
        if(turn.u<.5)assert.ok(pair[1-lead].distanceTo(planted)<.065);
        else{
          landed??=pair[lead];
          assert.ok(pair[lead].distanceTo(landed)<.065);
        }
        assert.ok(Math.min(pair[0].y,pair[1].y)<.025);
        if(turn.u>.94)plants++;
        if(landed&&turn.u>.94)break;
      }
      assert.ok(target&&plants&&lifts.every(height=>height>.29));
      assert.ok((b.yaw-start)*sign>.30);
      assert.ok(b.position.length()<1e-7);
      parent.rotation.y=yaw;
    }
  }finally{parent.scale.copy(scale);parent.rotation.y=yaw;}
});
