import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DataTexture,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Player} from '../src/movement.js';
import {Blastoise,bossCamera,lockOffset} from '../src/boss.js';
import {arsenal,sightLine,sweepReach} from '../src/gmax-fire.js';
import {cueSheet} from '../src/cue-sheet.js';
import {growth,stampede,giantPose} from '../src/gmax.js';
import {bindGiant,crownSpan,poseGiant,swapTime} from '../src/gmax-rig.js';
import {createPosePlayer} from '../src/actionmesh-playback.js';
import {bossScale} from '../src/turtle-aim.js';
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
test('20% 진입은 한 번만, 진행 중인 포탄과 문장을 거두고 무피해로 밀어낸다',()=>{
  const {p,b,w,step}=encounter();
  b.hp++;
  step();
  assert.ok(!w.giant);
  w.shells.push({});w.field.seals[0].charge=9;
  b.hp--;
  step();
  assert.equal(w.clock.move,growth);
  assert.equal(w.field.seals.length+w.shells.length,0);
  for(let i=0;i<60;i++)step();
  assert.equal(p.hp,100);
  assert.ok(p.position.z>7);
  b.receive(10,0,0);
  assert.equal(b.hp,640);
  for(let i=0;i<270;i++)step();
  assert.equal(w.scale,2);
  assert.equal(w.clock.move,stampede);
  for(let i=0;i<100;i++){
    w.mind.random=()=>i*.01;
    assert.ok(['stampede','boxing','iron','salvo','radial','laser'].includes(w.mind.choose(i%15)));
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
    if(giant)for(const id of seen)assert.ok(arsenal[id]||['stampede','boxing','iron'].includes(id));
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
test('주포는 정확히 3초 뒤에 조준을 고정하고 바닥을 한 번 휩쓴다',()=>{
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
        if(choice==='parry')assert.ok(w.deflect(p));
        if(choice==='evade'&&!p.roll)p.dodge(new Set(['KeyW']),Math.PI*.5);
      }
      step();
      assert.ok(Math.abs(b.yaw-Math.PI*.5)<1e-6);
      assert.ok(sweepReach(w)>=last);
      last=sweepReach(w);
    }
    assert.deepEqual(w.contacts,[choice]);
    assert.equal(p.hp,choice==='hit'?60:100);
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
