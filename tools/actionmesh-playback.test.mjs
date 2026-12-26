import {worldPixelStage} from '../src/world-pixels.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DataTexture,Vector3,Scene,PerspectiveCamera} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createPosePlayer,groundGait} from '../src/actionmesh-playback.js';
import {comboPhase,warpImpact,powerPhase,heroPhase,dashLanding,shellRetraction,forwardRollPhase,bossStraight} from '../src/actionmesh-timing.js';
import {ATK_SPEC,Player,rollDuration} from '../src/movement.js';
import {airWindows} from '../src/animation.js';
import {pilot} from '../src/attacks.js';
import {prepareSockets} from '../src/shell-sockets.js';
import {powers} from '../src/power.js';
import {BlastoiseHero,BLASTOISE_MOVES} from '../src/blastoise-play.js';
import {PNG} from 'pngjs';
import {spriteColors} from '../src/sprite-ink.js';
import {blastoiseColors} from '../src/blastoise-ink.js';
import {blastoiseScore,compileScore} from '../src/boss-patterns.js';
import {trackPunch} from '../src/boxing-hand.js';
import {Opponent} from '../src/combat.js';
import {battleEvents} from '../src/battle-events.js';
import {impactEffects} from '../src/impact-fx.js';

async function rig(name){
  const data=await readFile('models/'+name+'-actionmesh-game.glb');
  const loader=new GLTFLoader().register(()=>({
    name:'test-texture',async loadTexture(){return new DataTexture(new Uint8Array(4),1,1);}
  }));
  const {scene,animations,parser}=await loader.parseAsync(
    data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  return {mesh,scene,animations,clips:parser.json.extras.clips};
}
const pikachu=await rig('pikachu');
const blastoise=await rig('blastoise');

test('게임 스킨의 실제 발톱과 포구가 근접 판정과 낙하지점에 맞는다',async()=>{
  const {scene,mesh,animations,clips}=await rig('blastoise');
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const hand=trackPunch(mesh,scene);
  let t=0;
  function sample(clip,phase='impactPhase',nearTarget){
    const pose={clip,u:clips[clip][phase],nearTarget,blend:0};
    applyPose(pose,++t);
    hand.update(pose,t);
  }
  const scaled=p=>p.clone().multiplyScalar(3.986);
  sample('hammer_slam','slam');
  const hammer=scaled(hand.palm);
  assert.ok(Math.hypot(hammer.x+.92,hammer.z-1.72)<.12&&hammer.y<.4);
  sample('shell_04_dive_slam','slam');
  const dive=scaled(hand.palm);
  assert.ok(Math.hypot(dive.x+.80,dive.z-1.29)<.18&&dive.y<.6);
  sample('iron_bash_slap','slap');
  const slap=scaled(hand.palm);
  assert.ok(slap.z>2.05&&slap.y<1.14&&slap.y>.65);
  for(const clip of ['boxing_cross','boxing_jab']){
    sample(clip,'impactPhase',2.15);
    const close=scaled(hand.tip);
    assert.ok(close.y>.62&&close.y<1&&Math.abs(close.z-2.15)<.15);
  }
  for(const name of ['water_twin','water_drawback','hydro_pump']){
    sample(name);
    const [a,b]=hand.ports.map(scaled);
    assert.ok(a.x<-.9&&b.x>.9&&a.y>2.3&&b.y>2.3);
    assert.ok(scaled(hand.mouth).z>1);
  }
});

test('실제 거북왕 메시에서 잽·크로스의 최대 전진과 훅의 가로지르기가 판정에 맞는다',async()=>{
  const {scene,mesh,animations,clips}=await rig('blastoise');
  const world=new Scene();
  const camera=new PerspectiveCamera(35,1.6,.08,155);
  camera.position.set(0,1,6);
  camera.updateMatrixWorld();
  const stage=worldPixelStage(world,{width:576,height:360},camera,{dots:true,density:0});
  stage.begin(new Vector3(),new Vector3());
  const hand=trackPunch(mesh,scene,stage);
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  let t=0;
  function sample(clip,u){
    const pose={clip,u,blend:0};
    applyPose(pose,t+=1/60);
    hand.update(pose,t);
    return hand.tip.clone().multiplyScalar(3.986);
  }
  for(const move of ['jab','cross']){
    const {clip,hits}=BLASTOISE_MOVES[move],impact=hits[0].at;
    const at=u=>sample(clip,heroPhase({clip,u,impact},clips[clip]));
    const guard=at(impact*.5),hit=at(impact),back=at(.94);
    assert.ok(hit.z-guard.z>.9&&hit.z-back.z>.9,move+' insufficient punch travel');
    assert.ok(Math.abs(hit.x)<.5&&hit.y>.85&&hit.y<1.34,move+' fist outside lane');
    assert.ok(hit.z>2.38&&hit.z<2.86,move+' reach');
    assert.ok(at(impact+.04).distanceTo(hit)<.001);
    for(let i=0;i<=100;i++)assert.ok(at(i/100).z<=hit.z+.015,move+' peaks off beat');
  }
  const hook=clips.boxing_spin_combo.hook;
  const arc=[-1,0,1].map(i=>sample('boxing_spin_combo',hook+i/45));
  assert.ok(arc[0].x>.5&&arc[2].x<-.2&&arc[1].z>2.38);
  hand.streak();
  hand.fx.spark(hand.tip,0,.1);
  stage.end();
  const surface=world.children[0];
  assert.ok(surface.visible&&surface.material.depthTest&&surface.material.depthWrite);
  const depths=surface.material.uniforms.rangeMap.value.image.data.filter(Number.isFinite);
  assert.ok(depths.length>24&&Math.max(...depths)-Math.min(...depths)>.1);
  stage.begin(new Vector3(),new Vector3());
  sample('idle',0);
  stage.end();
  assert.equal(surface.visible,false);
});

test('권투 명중은 주먹에만 한 번 표시하고 빗나가면 불꽃과 흔들림을 생략한다',()=>{
  for(const move of ['jab','cross'])for(const connects of [true,false]){
    const p=new Player(),hero=new BlastoiseHero(p),observe=battleEvents();
    p.combat.targets.push(new Opponent(0,connects?-2.9:-7,0));
    observe(p,null);
    hero.startMove(move,new Set(),0);
    for(let i=0;i<22;i++)hero.advance(1/60,new Set(),0);
    const events=observe(p,null);
    assert.equal(hero.shake>0,connects);
    assert.deepEqual(hero.bursts.map(b=>b.punch),connects?[move]:[]);
    assert.deepEqual(events.filter(e=>e.type==='strike').map(e=>e.punch),connects?[move]:[]);
    const effects=impactEffects({project(){assert.fail('duplicate screen-space hit');}});
    effects.react(events,p,null);
    effects.draw(1/60,null,0);
  }
});

test('보스 잽 두 번 사이에 가드 복귀 중 유령 펀치가 없고 크로스도 한 번만 뻗는다',()=>{
  const {boxing}=compileScore(blastoiseScore).catalog.get('boxing').roll;
  const clips=blastoise.clips;
  const beats=boxing.strikes.slice(0,3).map(s=>s.at);
  let previous=false;
  const contacts=[];
  for(let i=0;i<=Math.round((beats[2]+.18)*240);i++){
    const {clip,u}=bossStraight(i/240,boxing,clips);
    const hit=Math.abs(u-clips[clip].impactPhase)<1e-6;
    if(hit&&!previous)contacts.push(i/240);
    previous=hit;
  }
  assert.deepEqual(contacts,beats);
});

test('3D 도트 렌더러는 대기와 달리기 원화의 17색을 사용한다',async()=>{
  const colors=new Set();
  for(const file of ['idle','direct/run_00']){
    const {data}=PNG.sync.read(await readFile('sprites/autosprite/'+file+'.png'));
    for(let i=0;i<data.length;i+=4)if(data[i+3])colors.add(data.readUIntBE(i,3));
  }
  assert.equal(colors.size,17);
  assert.deepEqual(new Set(Object.values(spriteColors).map(rgb=>parseInt(rgb,16))),colors);
});

test('거북왕 도트 색은 정본 대기와 보행 및 고각 시트의 21가지 불투명 색과 일치한다',async()=>{
  const palette=new Set(Object.values(blastoiseColors).map(hex=>parseInt(hex,16)));
  assert.equal(palette.size,21);
  for(const name of ['tripo/idle','tripo/atlas','tripo/look_0','tripo/look_60']){
    const {data}=PNG.sync.read(await readFile('sprites/companion/'+name+'.png'));
    const colors=new Set();
    for(let i=0;i<data.length;i+=4)if(data[i+3]===255)colors.add(data.readUIntBE(i,3));
    assert.deepEqual(palette,colors,name);
  }
});

test('정면 대기·달리기·방어·충전 중 양 눈의 중심과 높이는 보간 구간에서도 유지된다',()=>{
  const {mesh,scene,animations,clips}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const attr=mesh.geometry.attributes.position;
  const v=new Vector3();
  // Measure the actual surface, independent of joint ordering and tail position.
  const eyes=[-1,1].map(side=>{
    const patch=[];
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i);
      if(v.z>.05 && Math.hypot(v.x-side*.104,v.y-.606)<.028)patch.push(i);
    }
    assert.ok(patch.length>3);
    return patch;
  });
  let time=0;
  for(const clip of ['idle','run','guardLoop','chargeLoop']){
    const steps=2*(clips[clip].frames-1);
    for(let i=0;i<=steps;i++){
      applyPose({clip,u:i/steps,blend:0},time+=.03);
      const [left,right]=eyes.map(indices=>{
        const center=new Vector3();
        for(const id of indices)center.add(mesh.applyBoneTransform(id,v.fromBufferAttribute(attr,id)));
        return center.divideScalar(indices.length);
      });
      const tilt=Math.abs(Math.atan2(right.y-left.y,right.x-left.x))*180/Math.PI;
      const shift=Math.abs((left.x+right.x)*.5);
      assert.ok(tilt<1.25 && shift<.01,clip+' '+i+' tilt='+tilt+' shift='+shift);
    }
  }
});

test('걷기와 옆걸음은 뒷발로 번갈아 지탱하고 배와 무릎은 바닥에서 떨어진다',()=>{
  const {mesh,scene,animations,clips}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const hind=[[33,190,30,87,94],[15,117,147,47,184]];
  const fore=new Set([14,191,133,144,49,139,51,118,70,119,9,75]);
  const samples=[],v=new Vector3();
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i);
    let channel=0;
    for(let k=1;k<4;k++)if(skinWeight.getComponent(i,k)>skinWeight.getComponent(i,channel))channel=k;
    const patch=skinIndex.getComponent(i,channel)-1;
    const foot=hind.findIndex(ids=>ids.includes(patch));
    if(foot>=0||(!fore.has(patch)&&v.z>-.177&&v.y>.061&&v.y<.32))
      samples.push({i,foot,belly:Math.abs(v.x)<.122});
  }
  let time=0;
  for(const clip of ['walk','reverse','sideLeft','sideRight']){
    const side=clip.startsWith('side');
    const steps=2*(clips[clip].frames-1);
    const lifted=[0,0],first=[];
    for(let frame=0;frame<=steps;frame++){
      applyPose({clip,u:frame/steps,blend:0},time+=.03);
      const low=[Infinity,Infinity];
      let knee=Infinity,abdomen=Infinity;
      for(const {i,foot,belly} of samples){
        mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i));
        if(foot>=0)low[foot]=Math.min(low[foot],v.y);
        else if(belly)abdomen=Math.min(abdomen,v.y);
        else knee=Math.min(knee,v.y);
        if(frame===0)first[i]=v.clone();
        if(frame===steps)assert.ok(first[i].distanceTo(v)<1e-5,clip+' seam');
      }
      const key=clip+' '+frame;
      assert.ok(abdomen>(side?.055:.068),key+' abdomen='+abdomen);
      assert.ok(knee>.05,key+' knee='+knee);
      assert.ok(Math.abs(Math.min(...low))<.002,key+' support='+low);
      for(let k=0;k<2;k++){
        lifted[k]=Math.max(lifted[k],low[k]);
        const toe=mesh.skeleton.bones[1+hind[k][0]];
        // The lateral clip never rolls onto the toes. Forward pitch is
        // checked directly against both visible pads in the video below.
        if(side)assert.ok(v.set(0,1,0).applyQuaternion(toe.quaternion).y>Math.SQRT1_2,key+' rolled sole');
      }
    }
    assert.ok(lifted.every(h=>side?h>.04:Math.abs(h*520-20)<1),clip+' alternating lift '+lifted);
  }
});

test('Flow 걷기 21장과 뒷발·허벅지·정수리의 투영 위치가 일치한다',async()=>{
  const csv=await readFile('tools/actionmesh/flow_walk.csv','utf8');
  const rows=csv.trim().split(/\r?\n/).slice(1).map(s=>s.split(',').map(Number));
  const {mesh,scene,animations,clips}=pikachu;
  assert.equal(rows.length,21);
  assert.equal(clips.walk.frames,rows.length);
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const toe=[],heel=[],eye=[],thigh=[],crown=[],paw=[];
  const point=new Vector3();
  for(let i=0;i<position.count;i++){
    const {x,y,z}=point.fromBufferAttribute(position,i);
    let k=0;
    for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
    const patch=skinIndex.getComponent(i,k)-1;
    if([33,190,30,87,94].includes(patch)){
      paw.push(i);
      if(z>-.05&&y<.045)toe.push(i);
      if(z<-.157&&y<.053)heel.push(i);
    }
    if([17,114,176,154,138,56,185].includes(patch))thigh.push(i);
    if(z>.05&&Math.hypot(x-.104,y-.606)<.018)eye.push(i);
    if(y>.73&&Math.abs(x)<.08&&z>-.3)crown.push(i);
  }
  const yaw=51*Math.PI/180,pitch=6*Math.PI/180;
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
  const pose=i=>mesh.applyBoneTransform(i,point.fromBufferAttribute(position,i));
  function project(i){
    const {x,y,z}=pose(i);
    return [520*(cy*x-sy*z),520*(sp*(sy*x+cy*z)-cp*y)];
  }
  function center(indices){
    const pts=indices.map(project);
    return [0,1].map(k=>pts.reduce((s,v)=>s+v[k],0)/pts.length);
  }
  function angle(tx,ty,hx,hy){
    const depth=(hx-tx)/sy;
    return Math.atan2((ty-hy-depth*cy*sp)/cp,depth)*180/Math.PI;
  }
  let total=0,time=0;
  for(const clip of ['walk','reverse']){
    for(const [i,[frame,ex,ey,top,tx,ty,hx,hy,rx,,bx,by,lift]] of rows.entries()){
      assert.equal(frame,30+i);
      applyPose({clip,u:clip==='walk'?i/20:1-i/20,blend:0},time+=1/24);
      const [ox,oy]=center(eye),[x,y]=center(toe);
      const label=clip+' F'+frame;
      const error=Math.hypot(x-ox+ex-tx,y-oy+ey-ty);
      total+=error;
      // F30 and F50 have different eye heights but share one loop pose.
      assert.ok(error<(i===0||i===20?15:10),label+' toe='+error);
      assert.ok(Math.abs(angle(x,y,...center(heel))-angle(tx,ty,hx,hy))<8,label+' heel');
      assert.ok(Math.abs(Math.min(...paw.map(j=>pose(j).y))*520-lift)<1,label+' lift');
      assert.ok(Math.abs(Math.min(...crown.map(j=>project(j)[1]))-oy+ey-top)<6,label+' crown');
      const rim=thigh.map(project),bottom=Math.max(...rim.map(p=>p[1]));
      const low=rim.filter(p=>p[1]>bottom-6);
      assert.ok(Math.abs(Math.max(...rim.map(p=>p[0]))-ox+ex-rx)<12,label+' rump');
      assert.ok(Math.abs(bottom-oy+ey-by)<15,label+' thigh height');
      assert.ok(Math.abs(low.reduce((s,p)=>s+p[0],0)/low.length-ox+ex-bx)<23,label+' thigh position');
    }
  }
  assert.ok(total/(2*rows.length)<5);
});

test('걷기와 뒷걸음의 측면에서 목선이 파이거나 뒷발 끝이 꺾이지 않는다',()=>{
  const {mesh,scene,animations,clips}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const {position}=mesh.geometry.attributes;
  const v=new Vector3(),eye=[],neck=[];
  for(let i=0;i<position.count;i++){
    const {x,y,z}=v.fromBufferAttribute(position,i);
    if(z>.05&&Math.hypot(x-.104,y-.606)<.018)eye.push(i);
    if(z<-.16&&z>-.32&&Math.abs(x)<.125&&y>.395&&y<.73)neck.push(i);
  }
  const point=i=>mesh.applyBoneTransform(i,v.fromBufferAttribute(position,i));
  let time=0;
  for(const clip of ['walk','reverse']){
    const steps=2*(clips[clip].frames-1);
    for(let k=0;k<=steps;k++){
      applyPose({clip,u:k/steps,blend:0},time+=.03);
      const eyeY=eye.reduce((s,i)=>s+point(i).y,0)/eye.length;
      // Project from the side, scanning down from behind the eyes. A
      // narrow notch can survive an average normal-angle check.
      const rim=new Float64Array(33).fill(-Infinity);
      for(const i of neck){
        const {y,z}=point(i),row=40-520*(y-eyeY);
        for(let j=Math.max(0,Math.ceil((row-3.5)/2));j<rim.length&&2*j<row+3.5;j++)
          rim[j]=Math.max(rim[j],-520*z);
      }
      let outer=-Infinity;
      for(const d of rim){
        assert.ok(Number.isFinite(d)&&outer-d<4,clip+' '+k+' nape recess '+(outer-d));
        outer=Math.max(outer,d);
      }
      // The whole foot can rotate through vertical. Only local bending
      // between the toes and the adjoining pad is restricted.
      const bones=mesh.skeleton.bones;
      for(const [toe,mid] of [[33,190],[15,117],[147,117]]){
        const turn=bones[toe+1].quaternion.angleTo(bones[mid+1].quaternion);
        assert.ok(turn<20*Math.PI/180,clip+' '+k+' toe bend '+toe);
      }
    }
  }
});

test('Flow 걷기 원본 30~50프레임의 앞발 순서와 뻗는 시점을 따른다',()=>{
  const {mesh,scene,animations}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  for(const [frame,reach,plant] of [[34,51,14],[46,14,51]]){
    applyPose({clip:'walk',u:(frame-30)/20,blend:0},frame/24);
    const a=mesh.skeleton.bones[reach+1].position,b=mesh.skeleton.bones[plant+1].position;
    assert.ok(a.z>b.z+.08,'F'+frame+' forward reach');
    assert.ok(a.y>b.y+.015,'F'+frame+' raised forepaw');
  }
});

test('걷기 중 뒷목의 이웃 삼각형이 날카롭게 접히지 않는다',()=>{
  const {mesh,scene,animations,clips}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const {index,attributes:{position}}=mesh.geometry;
  const pts=new Map(),edges=new Map(),pairs=[];
  const ab=new Vector3(),ac=new Vector3();
  function normal([i,j,k]){
    return ab.subVectors(pts.get(j),pts.get(i)).cross(ac.subVectors(pts.get(k),pts.get(i))).normalize().clone();
  }
  for(let i=0;i<index.count;i+=3){
    const face=[index.getX(i),index.getX(i+1),index.getX(i+2)];
    if(!face.every(j=>Math.abs(position.getX(j))<.14&&position.getZ(j)<-.20&&position.getZ(j)>-.34&&
      position.getY(j)>.315&&position.getY(j)<.53))continue;
    for(const j of face)pts.set(j,new Vector3().fromBufferAttribute(position,j));
    for(let k=0;k<3;k++){
      const key=[face[k],face[(k+1)%3]].sort().join();
      const other=edges.get(key);
      if(other)pairs.push([face,other,normal(face).angleTo(normal(other))]);
      else edges.set(key,face);
    }
  }
  assert.ok(pairs.length>100);
  let time=0;
  for(const clip of ['walk','reverse','sideLeft','sideRight']){
    const steps=2*(clips[clip].frames-1);
    for(let i=0;i<=steps;i++){
      applyPose({clip,u:i/steps,blend:0},time+=.03);
      for(const [j,v] of pts)mesh.applyBoneTransform(j,v.fromBufferAttribute(position,j));
      let sum=0;
      for(const [a,b,rest] of pairs)sum+=Math.abs(normal(a).angleTo(normal(b))-rest);
      const bend=sum/pairs.length*180/Math.PI;
      assert.ok(bend<(clip.startsWith('side')?2:7.5),clip+' '+i+' nape='+bend);
    }
  }
});

test('4족 달리기는 루프 이음새에서 끊기지 않고 앞발 접지, 뒷발 추진, 체공을 분리한다',()=>{
  const {mesh,scene,animations,clips}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const vertex=new Vector3(),attr=mesh.geometry.attributes.position;
  const lastY=new Float32Array(attr.count).fill(1),lastZ=new Float32Array(attr.count);
  let slip=0,contacts=0;
  const support=[];
  const intervals=120;
  assert.ok(clips.run.frames>=25);
  for(let frame=0;frame<=intervals;frame++){
    const u=frame/intervals;
    applyPose({clip:'run',u},u);
    let minY=Infinity,z=0;
    for(let i=0;i<attr.count;i++){
      mesh.applyBoneTransform(i,vertex.fromBufferAttribute(attr,i));
      if(vertex.y<minY){minY=vertex.y;z=vertex.z;}
      // Mean absolute sagittal slip of surface samples in the contact band,
      // divided by root travel for the same time interval.
      if(vertex.y<.012&&lastY[i]<.012){
        slip+=Math.abs(1+(vertex.z-lastZ[i])*1.284*intervals/1.44);
        contacts++;
      }
      lastY[i]=vertex.y;
      lastZ[i]=vertex.z;
    }
    assert.ok(minY>-.002);
    support.push(minY>.06?'air':minY<.002?(z>.04?'front':z<-.10?'hind':null):null);
  }
  assert.ok(support[0]==='air'&&support[35]==='front'&&support[85]==='hind');
  assert.ok(contacts>0&&slip/contacts<.32,'planted paws slide along the ground');
  for(const track of animations.find(a=>a.name==='run').tracks){
    const n=track.getValueSize();
    for(let i=0;i<n;i++)assert.ok(Math.abs(track.values[i]-track.values.at(i-n))<1e-5,track.name);
  }
});

test('두 캐릭터 모두 낮은 FPS와 연속 캔슬에서 화면에 보이던 자세를 이어받는다',()=>{
  for(const {scene,mesh,animations} of [pikachu,blastoise]){
    for(const fps of [12,60]){
      const {applyPose}=createPosePlayer(scene,mesh,animations,{animFps:fps});
      const bones=mesh.skeleton.bones;
      const snapshot=()=>bones.map(b=>b.position.clone());
      const distance=pose=>bones.reduce((sum,b,i)=>sum+b.position.distanceTo(pose[i]),0);
      applyPose({clip:'idle',u:0},0);
      const idle=snapshot();
      applyPose({clip:'walk',u:.35,blend:.1},.03);
      const mid=snapshot();
      assert.ok(distance(idle)>0);
      applyPose({clip:mesh===pikachu.mesh?'hit':'stun',u:.5},.03);
      assert.ok(distance(mid)<1e-6);
      applyPose({clip:'walk',u:.35,blend:0},.2);
      assert.ok(distance(mid)>0);
    }
    const {applyPose}=createPosePlayer(scene,mesh,animations,{});
    for(const [i,clip] of animations.entries()){
      applyPose({clip:clip.name,u:.41,blend:0},i);
      for(const b of mesh.skeleton.bones){
        assert.ok(Number.isFinite(b.position.length())&&Math.abs(b.quaternion.length()-1)<.001,clip.name);
      }
    }
  }
});

test('달리기와 걷기가 같은 보폭 위상으로 섞이고 정지할 때 일어선다',()=>{
  const p=new Player({walk:.56,run:1.44,pace:{walk:2.35,run:4.75}},{strafe:true,faceSprint:true});
  const advance=(n,...keys)=>{for(let i=0;i<n;i++)p.advance(1/60,new Set(keys),0);};
  advance(15,'KeyW');
  assert.equal(groundGait(p).clip,'walk');
  advance(4,'KeyW','ShiftLeft');
  const mix=groundGait(p);
  assert.equal(mix.layers[0].clip,'run');
  assert.equal(mix.layers[0].u,mix.u);
  assert.ok(mix.layers[0].weight>0&&mix.layers[0].weight<1);
  advance(9,'KeyW','ShiftLeft');
  assert.equal(groundGait(p).clip,'run');
  advance(7);
  assert.equal(groundGait(p).clip,'crouchDown');
  advance(6);
  assert.equal(p.stance,0);
});

test('3~5타는 타격 시점을 지키고 4타 공중 대기에서 재생 위치를 되감지 않는다',()=>{
  const {clips}=pikachu;
  for(const atk of ['atk3','atk4','atk5']){
    const phase=atkT=>comboPhase(atk,{atk,atkT,atkStartHeight:1},clips[atk]);
    assert.ok(Math.abs(phase(pilot[atk].impact)-clips[atk].impactPhase)<1e-6);
    if(atk==='atk5')assert.ok(phase(0)>.3);
    let prev=0;
    for(let i=0;i<=100;i++){
      const t=phase(i/100);
      assert.ok(t>=prev&&t<=1);
      prev=t;
    }
    if(atk==='atk4'){
      assert.ok(phase(ATK_SPEC.atk4.cancelAt)>=clips.atk4.hoverEnd);
      for(let i=38;i>=0;i--){
        const t=comboPhase(atk,{comboWindow:i/100},clips[atk]);
        assert.ok(t>=prev&&t-prev<.04);
        prev=t;
      }
      assert.equal(prev,1);
    }
  }
});

test('거북왕의 차지 해제는 이미 숙인 프레임에서 시작하며 잽과 물대포가 판정에 맞는다',()=>{
  const hero=new BlastoiseHero(new Player());
  hero.startWater();
  hero.advance(.28,new Set(),0);
  const held=hero.pose(0).u;
  hero.releaseWater(new Set(),0);
  const phase=({clip,u,impact,entry})=>warpImpact(u,impact,blastoise.clips[clip].impactPhase,entry);
  assert.equal(phase(hero.pose(0)),held);
  for(const id of ['waterDrawback','jab']){
    if(id==='jab')hero.startMove(id,new Set(),0);
    const pose=hero.pose(0);
    assert.ok(Math.abs(phase({...pose,u:pose.impact})-blastoise.clips[pose.clip].impactPhase)<1e-6);
  }
});

test('필살기 두 번 할퀴기와 꼬리 회수, 돌진 착지는 연속된 위상을 쓴다',()=>{
  for(const [id,spec] of Object.entries(powers)){
    const meta=pikachu.clips[id];
    const at=u=>powerPhase(id,u,meta);
    assert.equal(at(0),0);
    assert.equal(at(spec.contacts[0]/spec.dur),meta.impactPhase);
    if(id==='power1')assert.equal(at(spec.contacts[1]/spec.dur),16/26);
    if(id==='power2')assert.equal(at(spec.cancelAt),18/25);
    assert.equal(at(1),id==='power3'?dashLanding:1);
    for(let i=1;i<=200;i++)assert.ok(at(i/200)>=at((i-1)/200));
  }
});

test('거북왕 플레이어의 연타와 껍질 착지를 각 타격 판정에 맞춘다',()=>{
  const hero=new BlastoiseHero(new Player());
  for(const [move,landmarks] of Object.entries({
    spinCombo:['shoulder','hook','tail'],ironCounter:['bash','slap'],
    surf:['slam','gather','burst'],hydro:['roar','blast'],shell:['impactPhase',null,null,'slam']
  })){
    const spec=BLASTOISE_MOVES[move];
    hero.startMove(move,new Set(),0);
    for(const [i,name] of landmarks.entries()){
      if(!name)continue;
      hero.age=spec.hits[i].at*spec.dur;
      const pose=hero.pose(0),meta=blastoise.clips[pose.clip];
      assert.ok(Math.abs(heroPhase(pose,meta)-meta[name])<1e-6,move+' '+name);
    }
  }
});

test('거북왕 껍질 수납과 회전, 상승, 급강하 경계에서 모든 관절이 이어진다',()=>{
  const {scene,mesh,animations,clips}=blastoise;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  assert.equal(clips.boxing_roll.src,'boxing_01b_forward_roll');
  const chain=['shell_01_sweep_retract','shell_02_belly_spin','shell_02_belly_spin','shell_03_inverted_ascent','shell_04_dive_slam'];
  let t=0;
  for(let i=1;i<chain.length;i++){
    const a={clip:chain[i-1],u:1,blend:0},b={clip:chain[i],u:0,blend:0};
    assert.equal(shellRetraction(a),shellRetraction(b));
    applyPose(a,t++);
    const prev=mesh.skeleton.bones.map(b=>[b.position.clone(),b.quaternion.clone()]);
    applyPose(b,t++);
    mesh.skeleton.bones.forEach((bone,j)=>{
      assert.ok(bone.position.distanceTo(prev[j][0])<1e-5,a.clip+' '+bone.name);
      assert.ok(Math.abs(bone.quaternion.dot(prev[j][1]))>.99999,a.clip+' '+bone.name);
    });
  }
});

test('반 바퀴 돌아선 자세에서 즉시 취소해도 몸통 폭이 유지된다',()=>{
  for(const [rig,clip,u] of [[blastoise,'iron_guard',.86],[pikachu,'parry',10/21],[pikachu,'atk4',.44]]){
    const {scene,mesh,animations}=rig;
    const {applyPose}=createPosePlayer(scene,mesh,animations,{});
    const joints=mesh.skeleton.bones.slice(1);
    const center=new Vector3();
    function radius(){
      center.setScalar(0);
      for(const j of joints)center.add(j.position);
      center.divideScalar(joints.length);
      return Math.sqrt(joints.reduce((s,j)=>s+j.position.distanceToSquared(center),0)/joints.length);
    }
    applyPose({clip,u},0);
    const start=radius();
    applyPose({clip:'idle',u:0,blend:.20},0);
    for(let i=1;i<=10;i++){
      applyPose({clip:'idle',u:0},i*.02);
      assert.ok(radius()>.80*start,clip+' '+i);
    }
  }
});

test('0.25배속에서도 20 fps의 보간 자세를 유지한다',()=>{
  for(const {scene,mesh,animations} of [pikachu,blastoise]){
    for(const timeScale of [1,.25,.1]){
      const {applyPose}=createPosePlayer(scene,mesh,animations,{animFps:20,timeScale});
      const joint=mesh.skeleton.bones[1];
      let last=null,count=0;
      for(let i=0;i<60;i++){
        const t=i*timeScale/60;
        applyPose({clip:'walk',u:t},t);
        if(!last||last.distanceTo(joint.position)>1e-7)count++;
        last=joint.position.clone();
      }
      assert.equal(count,20);
    }
  }
});

test('앞구르기는 발을 디딘 후 한 번만 뜨고 착지 후에는 지면을 유지한다',()=>{
  const {scene,mesh,animations,clips}=pikachu;
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const position=mesh.geometry.attributes.position,v=new Vector3();
  const end=clips.roll.frames-1;
  const [takeoff,land]=airWindows.roll;
  assert.equal(forwardRollPhase(takeoff)*end,11);
  assert.ok(Math.abs(forwardRollPhase(land)*end-28)<1e-6);
  // Check every skinned vertex (including ear and tail tips) between keys.
  applyPose({clip:'idle',u:0},0);
  const core=mesh.skeleton.bones.slice(1).filter(b=>b.position.y<.78&&b.position.z>-.35);
  let prev,peak=0;
  for(let i=0;i<=end*2;i++){
    applyPose({clip:'roll',u:i/(end*2),blend:0},1+i);
    let low=Infinity;
    for(let j=0;j<position.count;j++)
      low=Math.min(low,mesh.applyBoneTransform(j,v.fromBufferAttribute(position,j)).y);
    const frame=i/2;
    assert.ok(low>-.003,'floor '+frame+' '+low);
    if(frame<=11||frame>=28)assert.ok(low<.007,'floating '+frame+' '+low);
    else assert.ok(low>.002,'second contact '+frame+' '+low);
    // Toe-to-cheek distance separates a tucked flip from a rigid spin.
    if(frame>=18&&frame<=22){
      const bones=mesh.skeleton.bones;
      for(const [toe,cheek] of [[33,34],[15,23]]){
        const gap=bones[toe+1].position.distanceTo(bones[cheek+1].position);
        assert.ok(gap>.22&&gap<.33,'tuck '+frame+' '+gap);
      }
    }
    const center=core.reduce((p,b)=>p.add(b.position),new Vector3()).divideScalar(core.length);
    peak=Math.max(peak,center.y);
    if(frame>11&&frame<=28)assert.ok(Math.abs(center.z-prev.z)<.014,'pivot drift '+frame);
    prev=center;
  }
  assert.ok(peak>.62&&peak<.74);
  for(const speed of [.1,.25,.5,1,2]){
    const p=new Player(undefined,{strafe:true,faceSprint:true,lockStrafe:true});
    p.strides={walk:.56,run:1.44,sheetRoll:true,pace:{walk:2.35,run:4.75}};
    const keys=new Set(['KeyW']),start=p.position.clone();
    p.dodge(keys,0);
    let u=0;
    const dt=speed/60;
    for(let t=0;p.roll&&t<=rollDuration;t+=dt){
      p.advance(dt,keys,0);
      if(!p.roll)break;
      const next=forwardRollPhase(p.roll);
      assert.ok(next>u&&next<=1);
      u=next;
    }
    assert.equal(p.roll,0);
    assert.equal(p.height,0);
    assert.ok(Math.abs(start.distanceTo(p.position)-2.6)<.002);
  }
});

test('전방 구르기와 백덤블링, 꼬리 회전은 같은 방향으로 한 바퀴를 마친다',()=>{
  for(const [rig,clip,x,y,sign] of [
    [pikachu,'roll','y','z',1],[pikachu,'atk4','y','z',-1],
    [pikachu,'heavy3','z','x',-1],[pikachu,'parry','z','x',-1],
    [blastoise,'boxing_roll','y','z',1],[blastoise,'boxing_low_tail','z','x',1],
    [blastoise,'boxing_spin_combo','z','x',1],
  ]){
    const {scene,mesh,animations,clips}=rig;
    const {applyPose}=createPosePlayer(scene,mesh,animations,{});
    const bones=mesh.skeleton.bones.slice(1);
    applyPose({clip:'idle',u:0},0);
    const base=bones.map(b=>b.position.clone());
    const center=base.reduce((a,b)=>a.add(b),new Vector3()).divideScalar(base.length);
    for(const p of base)p.sub(center);
    let prev=0,total=0;
    for(let i=0;i<clips[clip].frames;i++){
      applyPose({clip,u:i/(clips[clip].frames-1),blend:0},1+i);
      let dot=0,cross=0;
      bones.forEach(({position:p},j)=>{
        dot+=base[j][x]*p[x]+base[j][y]*p[y];
        cross+=base[j][x]*p[y]-base[j][y]*p[x];
      });
      const angle=Math.atan2(cross,dot),diff=angle-prev;
      total+=Math.atan2(Math.sin(diff),Math.cos(diff));
      prev=angle;
    }
    assert.ok(Math.abs(sign*total-2*Math.PI)<.55,clip+' '+total);
  }
});

test('껍질 급강하는 착지를 지나가는 마지막 프레임까지 같은 거리를 이동한다',()=>{
  for(const fps of [12,30,60,144]){
    const p=new Player(),hero=new BlastoiseHero(p);
    hero.startMove('shell',new Set(),0);
    const start=p.position.clone();
    for(let i=0;i<fps*3.5;i++)hero.advance(1/fps,new Set(),0);
    assert.equal(p.height,0);
    assert.ok(Math.abs(start.distanceTo(p.position)-2.6)<1e-5);
  }
});

test('껍질 안으로 접힌 부위만 보정하며 포신과 원래 메시를 보존한다',async()=>{
  const {scene,mesh,animations}=await rig('blastoise');
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  applyPose({clip:'shell_02_belly_spin',u:0},0);
  const base=mesh.geometry.attributes.position;
  const original=base.array.slice();
  prepareSockets(mesh);
  const g=mesh.geometry,delta=g.morphAttributes.position[0];
  assert.deepEqual(base.array,original);
  assert.equal(g.attributes.shellDirection.count,base.count);
  let adjusted=0,protectedCount=0;
  const p=new Vector3();
  for(let i=0;i<base.count;i++){
    const d=p.fromBufferAttribute(delta,i).length();
    assert.ok(Number.isFinite(d)&&d<.25);
    if(d>.005)adjusted++;
    if(!p.fromBufferAttribute(g.attributes.shellDirection,i).lengthSq()){
      assert.equal(d,0);
      protectedCount++;
    }
  }
  assert.ok(adjusted>500&&protectedCount>150);
});

test('실제 거북왕 스킨의 턱은 목표를 따라가고 포구는 고정되며 시선이 누적되지 않는다',async()=>{
  const {scene,mesh,animations}=await rig('blastoise');
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const hand=trackPunch(mesh,scene);
  let time=0;
  function look(lookYaw){
    applyPose({clip:'idle',u:.3,blend:0,lookYaw,lookDown:.15},++time);
    hand.update({clip:'water_twin'},time);
    return {jaw:hand.mouth.clone(),guns:hand.ports.map(v=>v.clone())};
  }
  const base=look(0);
  for(const s of [-1,1]){
    const aim=look(.8*s);
    assert.ok(s*(aim.jaw.x-base.jaw.x)>.08);
    assert.ok(aim.guns.every((v,i)=>v.distanceTo(base.guns[i])<.001));
  }
  assert.ok(look(0).jaw.distanceTo(base.jaw)<1e-6);
});

test('상하 추적은 실제 턱을 움직이고 발과 포신을 건드리지 않는다',async()=>{
  const {scene,mesh,animations}=await rig('blastoise');
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const hand=trackPunch(mesh,scene);
  let t=0;
  for(const clip of ['idle','walk','water_twin','boxing_jab','hammer_slam','hydro_pump']){
    const pose=y=>{
      applyPose({clip,u:.3,blend:0,lookYaw:.15,lookAt:{x:.45,z:3,y}},++t);
      hand.update({clip:'water_twin'},t);
      return {jaw:hand.mouth.clone(),guns:hand.ports.map(p=>p.clone())};
    };
    const low=pose(.69),jump=pose(1.81),up=pose(4);
    assert.ok(jump.jaw.y>low.jaw.y+.018&&up.jaw.y>jump.jaw.y+.018,clip);
    assert.ok(up.guns.every((p,i)=>p.distanceTo(low.guns[i])<1e-6),clip);
    assert.ok(pose(.69).jaw.distanceTo(low.jaw)<1e-6,clip);
  }
});

test('오른손을 들 때 오른쪽 어깨가 뒤로 열리고 타점에서 원래 자세로 돌아온다',async()=>{
  const {hammerPhase}=await import('../src/turtle-aim.js');
  const {scene,mesh,animations,clips}=await rig('blastoise');
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const hand=trackPunch(mesh,scene);
  const clip='hammer_slam';
  let t=0;
  const pose=s=>{
    applyPose({clip,u:hammerPhase(s,clips[clip]),blend:0},++t);
    hand.update({clip},t);
    hand.update({clip:'water_twin'},t);
    return {p:hand.palm.clone(),turn:hand.ports[1].z-hand.ports[0].z};
  };
  const open=pose(-.3),swing=pose(-.12),hit=pose(0);
  assert.ok(open.turn>.34&&swing.turn<open.turn&&Math.abs(hit.turn)<.1);
  assert.ok(open.p.y>1&&open.p.z<.07&&swing.p.z>open.p.z+.19);
  const p=hit.p.multiplyScalar(3.986);
  assert.ok(Math.hypot(p.x+.92,p.z-1.72)<.12&&p.y<.4);
});

test('양쪽 포신은 뿌리·중간·포구의 거리를 보존하며 발사 방향과 함께 회전한다',async()=>{
  const {scene,mesh,animations}=await rig('blastoise');
  const {applyPose}=createPosePlayer(scene,mesh,animations,{});
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
  const {nozzleDirection}=await import('../src/turtle-aim.js');
  let t=0;
  for(const s of [-1,1]){
    const root=new Vector3(.293*s,.759,-.054);
    const bore=new Vector3(.63*s,.46,.62).normalize();
    const ids=[.12,.17,.252].map(at=>{
      let best=1,idx;
      for(let i=0;i<position.count;i++){
        const v=new Vector3().fromBufferAttribute(position,i).sub(root),along=v.dot(bore);
        if(v.addScaledVector(bore,-along).length()>.076)continue;
        if(Math.abs(along-at)<best){best=Math.abs(along-at);idx=i;}
      }
      assert.ok(best<.012);
      return idx;
    });
    const index=skinIndex.getX(ids[0]);
    assert.ok(ids.every(i=>skinWeight.getX(i)===1&&skinIndex.getX(i)===index));
    for(const [kind,clip] of [['direct','water_twin'],['direct','water_drawback'],['lob','barrage_march'],
      ['curtain','hydro_pump'],['surf','surf_slam_burst'],['spin','shell_02_belly_spin'],
      ['lift','shell_03_inverted_ascent'],['lane','water_twin']]){
      const cannons={kind,weight:1,target:{x:1,z:6},x:5};
      applyPose({clip,u:.55,blend:0,cannons},++t);
      const points=ids.map(i=>mesh.getVertexPosition(i,new Vector3()));
      const bind=ids.map(i=>new Vector3().fromBufferAttribute(position,i));
      for(let i=1;i<=2;i++)assert.ok(Math.abs(bind[i].distanceTo(bind[0])-points[i].distanceTo(points[0]))<1e-5,kind);
      const axis=bore.clone().applyQuaternion(mesh.skeleton.bones[index].quaternion);
      const hub=root.clone().addScaledVector(bore,.077).sub(bind[0]).applyQuaternion(mesh.skeleton.bones[index].quaternion).add(points[0]).multiplyScalar(3.986);
      const goal=nozzleDirection(cannons,s,hub,new Vector3());
      assert.ok(axis.angleTo(goal)<.001,kind);
      if(kind==='lob')assert.ok(axis.y>.92);
      if(kind==='direct')assert.ok(axis.x*s<0&&axis.y<0&&axis.z>.65);
    }
  }
});
