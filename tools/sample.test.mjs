import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import {Box3,AnimationMixer,Matrix4,Vector3,DataTexture} from 'three';
import {PNG} from 'pngjs';
import {projectView,referenceSkin,middleProfile} from '../src/model-views.js';
import {surfaceDepth,index} from './field-registration.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ATK_SPEC,Player,maxRadius,modelStrides} from '../src/movement.js';
import {pilot,electric} from '../src/attacks.js';
import {clips,celStart} from '../src/field-clips.js';
const {roots,contacts}=JSON.parse(await readFile(new URL('./pikachu-root.json',import.meta.url)));
import {Opponent} from '../src/combat.js';
import {animation,cameraFloor,elevationTier,elevations,facing,gaitHeadYaw,modelElevations,modelPitchDegrees,orbitPitch} from '../src/animation.js';
import {pikachu,pose} from '../src/pikachu.js';

const directions=['S','SD','D','DW','W','WA','A','AS'].map(s=>new Set([...s].map(c=>'Key'+c)));
const dt=1/60;
test('8방향의 모든 전환과 카메라 상대각, 즉시 정지',()=>{
  for(const camera of [0,-1.237,Math.PI,.24]) for(const from of directions) for(const [i,to] of directions.entries()){
    const p=new Player();
    p.advance(dt,from,camera);
    const at=p.position.clone();
    p.advance(dt,to,camera);
    const delta=p.position.clone().sub(at);
    assert.ok(Math.abs(delta.length()-2.55*dt)<1e-8);
    const expected=camera+i*Math.PI/4;
    assert.ok(Math.cos(p.yaw-expected)>.9999999);
    assert.ok(Math.cos(Math.atan2(delta.x,delta.z)-expected)>.9999999);
    const last=p.position.clone(), angle=p.yaw;
    p.advance(dt,new Set(),camera);
    assert.equal(p.yaw,angle);
    assert.ok(p.position.equals(last));
  }
});
test('느린 프레임을 포함해 이동, 정지, 필드 경계와 복귀',()=>{
  for(const hz of [20,30,60,120]){
    const p=new Player();
    for(let i=0;i<Math.ceil(hz*.14);i++)p.advance(1/hz,directions[3],0);
    assert.equal(p.speed,1);
    for(let i=0;i<Math.ceil(hz*.19);i++)p.advance(1/hz,new Set(),0);
    assert.equal(p.speed,0);
    for(let i=0;i<hz*3;i++)p.advance(1/hz,new Set(['KeyD','ShiftLeft']),0);
    assert.ok(Math.abs(p.position.length()-maxRadius)<1e-7);
    p.advance(1/hz,directions[6],0);
    assert.ok(p.position.x<maxRadius);
    p.dodge();
    for(let i=0;i<hz;i++)p.advance(1/hz,new Set(),0);
    assert.ok(p.position.length()<maxRadius && p.roll===0);
  }
});
test('걷기에서 가속과 감속을 거쳐 구를 때 시작 보행을 유지한다',()=>{
  const p=new Player(modelStrides),walk=new Set(['KeyD']),run=new Set(['KeyD','ShiftLeft']);
  for(let i=0;i<15;i++)p.advance(dt,walk,0);
  assert.equal(p.runBlend,0);
  assert.equal(p.speed,1);
  p.advance(dt,run,0);
  assert.ok(p.runBlend>0 && p.runBlend<1);
  for(let i=0;i<10;i++)p.advance(dt,run,0);
  assert.equal(p.runBlend,1);
  for(let i=0;i<10;i++)p.advance(dt,walk,0);
  assert.equal(p.runBlend,0);
  p.dodge();
  p.advance(dt,run,0);
  assert.equal(p.runBlend,0);
  assert.equal(p.rollStartSpeed,1);
});
test('네 발 보행 중 대각선 접지와 일어설 때 지면 관통 검사',()=>{
  const {root,joints}=pikachu();
  const low=n=>new Box3().setFromObject(joints[n],true).min.y;
  for(let k=0;k<=10;k++) for(let i=0;i<32;i++){
    pose(joints,1.5,k/10,2*Math.PI*i/32);
    root.updateMatrixWorld();
    assert.ok(low('Roll')>-.003);
    if(k===10){
      const support=i<16?['ArmL','FootR']:['ArmR','FootL'];
      for(const leg of support)assert.ok(low(leg)<.018,leg+' '+i+' '+low(leg));
    } else if(k===0) {
      assert.ok(low('FootL')<.001&&low('FootR')<.001&&low('ArmL')>.45&&low('ArmR')>.45);
    }
  }
});
test('단일 실행 파일과 내보낸 GLB를 다시 불러와 동작 확인',async()=>{
  const html=await readFile('index.html','utf8');
  assert.ok(!/<script[^>]+src=|<link[^>]+href=|<img[^>]+src=/.test(html));
  const {bin}=await import('./model.mjs');
  const {scene,animations}=await new GLTFLoader().parseAsync(bin,'');
  const mixer=new AnimationMixer(scene);
  assert.deepEqual(animations.map(a=>a.name),['Idle','Cheer','Run','Dodge','Spark']);
  for(const clip of animations) {
    mixer.stopAllAction();
    mixer.clipAction(clip).play();
    mixer.setTime(clip.duration*.5);
    scene.updateMatrixWorld();
    const arm=scene.getObjectByName('ArmL');
    const height=new Box3().setFromObject(arm,true).min.y;
    if(clip.name==='Idle')assert.ok(height>.45);
    if(clip.name==='Run')assert.ok(height<.18);
    if(clip.name==='Cheer')assert.ok(scene.getObjectByName('Laugh').scale.x>.99);
  }
});
async function loadFieldModel(file='models/pikachu-soft-tail.glb'){
  const data=await readFile(file);
  // Node has no browser ImageBitmap loader. Decode the actual embedded PNG.
  const loader=new GLTFLoader().register(parser=>({
    name:'field-png',
    async loadTexture(i){
      const {images,textures}=parser.json;
      const image=images[textures[i].source];
      assert.equal(image.mimeType,'image/png');
      const buffer=await parser.getDependency('bufferView',image.bufferView);
      const png=PNG.sync.read(Buffer.from(buffer));
      return new DataTexture(png.data,png.width,png.height);
    }
  }));
  const {scene,animations}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'');
  return {scene,animations,data};
}
const fieldModel='models/pikachu-field.glb';
test('피카츄는 기존 16개 동작과 표시 시간을 쓰고 날개와 더듬이는 가져오지 않는다',async()=>{
  const {scene,animations,data}=await loadFieldModel(fieldModel);
  const html=await readFile('index.html','utf8');
  assert.ok(html.includes(data.toString('base64')),'단일 HTML에 최신 모델을 포함해야 합니다');
  const mesh=scene.getObjectByName('Pikachu');
  const base=(await loadFieldModel()).scene.getObjectByName('Pikachu');
  const bones=mesh.skeleton.bones.map(b=>b.name);
  assert.deepEqual(bones,base.skeleton.bones.map(b=>b.name));
  for(const attr of ['position','color','skinWeight','skinIndex']){
    assert.deepEqual(mesh.geometry.attributes[attr].array,base.geometry.attributes[attr].array);
  }
  assert.deepEqual(animations.map(c=>c.name),clips.map(c=>c.name));
  const player=new Player(modelStrides);
  for(const [i,clip] of animations.entries()){
    const ref=clips[i];
    assert.ok(Math.abs(clip.duration-ref.duration)<1e-6);
    assert.ok(!clip.tracks.some(t=>/^(Ant|Wing)/.test(t.name)));
    const pivot=clip.tracks.find(t=>t.name==='Pivot.quaternion');
    // The upright skeleton adds a fixed 70 degree bind angle at the pivot.
    const q=scene.getObjectByName('Pivot').quaternion.clone();
    const bind=q.clone().setFromAxisAngle(new Vector3(1,0,0),70*Math.PI/180);
    for(let j=0;j<ref.ms.length;j++){
      const time=celStart(ref,j)*clip.duration;
      assert.ok(Math.abs(pivot.times[j]-time)<1e-6);
      const expected=q.fromArray(roots[i][j]).multiply(bind);
      const actual=q.clone().fromArray(pivot.values,j*4);
      assert.ok(Math.abs(expected.dot(actual))>.99999,clip.name+' '+j);
    }
    if(!['Walk','Run'].includes(clip.name))continue;
    const keys=clip.name==='Walk'?directions[0]:new Set(['KeyS','ShiftLeft']);
    player.reset();
    for(let j=0;j<30;j++)player.advance(clip.duration/30,keys,0);
    assert.ok(Math.abs(player.position.z-modelStrides[clip.name.toLowerCase()])<1e-6);
    assert.ok(Math.cos(player.step)>.99999);
  }
});
test('피카츄의 뒷발은 골반 아래에서 좌우로 교차하지 않고 원래 박자에 닿는다',async()=>{
  const {scene,animations}=await loadFieldModel(fieldModel);
  const mesh=scene.getObjectByName('Pikachu'),mixer=new AnimationMixer(scene);
  const indices=mesh.geometry.attributes.skinIndex,p=new Vector3();
  const anchors=['FootL','FootR','PawL','PawR'].map(n=>scene.getObjectByName(n));
  const pads=anchors.map(bone=>{
    const result=[],id=mesh.skeleton.bones.indexOf(bone);
    for(let j=0;j<indices.count;j++)if(indices.getX(j)===id)result.push(j);
    return result;
  });
  for(const name of ['Walk','Run']){
    const clip=animations.find(c=>c.name===name);
    const action=mixer.clipAction(clip).play();
    for(let i=0;i<8;i++){
      const phase=i/8;
      mixer.setTime(clip.duration*phase);
      scene.updateMatrixWorld(true);
      const left=anchors[0].getWorldPosition(p).x,right=anchors[1].getWorldPosition(p).x;
      assert.ok(left>0 && right<0 && (left-right)*56<10.5,name+' 뒷발 간격 '+i);
      for(const [j,key] of ['HL','HR','FL','FR'].entries()){
        const floor=Math.min(...pads[j].map(k=>mesh.getVertexPosition(k,p).y));
        assert.ok(floor>-.002,name+' '+key+' 바닥 관통 '+i);
        if(contacts[name][i][j]===0)assert.ok(floor<.005,name+' '+key+' 접지 '+i);
        if(contacts[name][i][j]>.055)assert.ok(floor>.025,name+' '+key+' 회수 '+i);
      }
    }
    action.stop();
  }
});
test('이식 원본 SoftTail의 보폭과 제자리 구르기가 기존 이동에 맞는다',async()=>{
  const {scene,animations}=await loadFieldModel();
  const originalStrides={walk:.80,run:1.27};
  const body=scene.getObjectByName('Pikachu');
  assert.equal(body.skeleton.bones.length,19);
  assert.deepEqual(animations.map(a=>a.name),['Idle','Walk','Run','Roll','Roll_InPlace',
    'atk1','atk2','atk3','atk4','atk5','heavy1','heavy2','heavy3','heavy4','heavy5']);
  const clips=Object.fromEntries(animations.map(a=>[a.name,a]));
  const player=new Player(originalStrides);
  assert.ok(clips.Run.duration<clips.Walk.duration && originalStrides.run>originalStrides.walk);
  for(const [clip,keys,length] of [
    [clips.Walk,directions[0],originalStrides.walk],
    [clips.Run,new Set(['KeyS','ShiftLeft']),originalStrides.run]
  ]){
    player.reset();
    for(let i=0;i<30;i++)player.advance(clip.duration/30,keys,0);
    assert.ok(Math.abs(player.position.z-length)<1e-6 && Math.cos(player.step)>.99999);
  }
  player.dodge();
  assert.equal(player.rollStartSpeed,1);
  player.reset();
  player.dodge();
  assert.equal(player.rollStartSpeed,0);
  const mixer=new AnimationMixer(scene),root=scene.getObjectByName('Root');
  const point=new Vector3(),indices=body.geometry.attributes.skinIndex;
  const joints=body.skeleton.bones.map(bone=>bone.name.replace('.',''));
  function contactHeights(clip,phase){
    mixer.setTime(clip.duration*phase);
    scene.updateMatrixWorld(true);
    const floor=new Map();
    for(let i=0;i<indices.count;i++){
      const joint=joints[indices.getX(i)];
      if(!/^(Paw|Foot)/.test(joint))continue;
      const y=body.getVertexPosition(i,point).y;
      floor.set(joint,Math.min(y,floor.get(joint)??Infinity));
    }
    assert.equal(floor.size,4);
    return floor;
  }
  // Walking has four independent liftoffs. Running launches from both hind
  // feet, extends in the air and lands on both front paws.
  mixer.clipAction(clips.Walk).play();
  const raised=[];
  for(let i=0;i<40;i++){
    const floor=contactHeights(clips.Walk,i/40);
    const heights=[...floor.values()];
    assert.ok(Math.min(...heights)>-.001 && heights.filter(y=>y<.002).length>=2);
    const highest=[...floor].find(([,y])=>y===Math.max(...heights))[0];
    if(highest!==raised.at(-1))raised.push(highest);
  }
  assert.deepEqual(raised,['FootR','PawR','FootL','PawL','FootR']);
  mixer.stopAllAction();
  for(const clip of [clips.atk5,clips.heavy4,clips.heavy5]){
    mixer.clipAction(clip).play();
    const frame=(pilot[clip.name]??pilot.atk_heavy).impact;
    for(const [joint,y] of contactHeights(clip,frame)){
      assert.ok(Math.abs(y)<.002,`${clip.name} 착지 중 ${joint} 접지 높이 ${y}`);
    }
    mixer.stopAllAction();
  }
  mixer.clipAction(clips.Run).play();
  for(const [phase,support] of [[0,'Foot'],[.21,null],[.43,'Paw'],[.72,null]]){
    for(const [joint,y] of contactHeights(clips.Run,phase)){
      const planted=support && joint.startsWith(support);
      assert.ok(planted?Math.abs(y)<.002:y>.025,`달리기 ${phase}주기 ${joint} 접지 높이 ${y}`);
    }
  }
  // In the extended side cel the heels trail the haunch at belly height.
  for(const [joint,y] of contactHeights(clips.Run,3/9)){
    if(joint.startsWith('Foot'))assert.ok(y*56>8 && y*56<14,`${joint} 뒷발 높이 ${y*56}도트`);
  }
  mixer.stopAllAction();
  const roll=clips.Roll_InPlace;
  assert.ok(Math.abs(roll.duration-.465)<1e-6);
  mixer.clipAction(roll).play();
  for(let i=0;i<30;i++){
    player.advance(roll.duration/30,new Set(),0);
    mixer.setTime(player.roll*roll.duration);
    assert.ok(Math.abs(root.position.z)<1e-6,'클립이 게임의 전진 거리를 중복 적용함');
    if(i===14){
      assert.ok(root.position.y>.2);
      assert.ok(scene.getObjectByName('Pivot').quaternion.x>.98);
    }
  }
  assert.equal(player.roll,0);
  assert.ok(Math.abs(player.position.z-2.6)<.001);
  assert.ok(Math.abs(root.position.y)<1e-6);
});
test('뒷발로 밀거나 발을 접을 때 허벅지 바깥쪽이 발목과 등 사이에서 둥글게 나온다',async()=>{
  const {scene,animations}=await loadFieldModel();
  const mesh=scene.getObjectByName('Pikachu'),mixer=new AnimationMixer(scene),p=new Vector3();
  const {position,color,_part}=mesh.geometry.attributes;
  for(const [name,phase] of [['Walk',.22],['Walk',.72],['Run',6/9],['Run',7/9]]){
    const clip=animations.find(c=>c.name===name);
    mixer.clipAction(clip).play();
    mixer.setTime(phase*clip.duration);
    scene.updateMatrixWorld(true);
    // Sample the rear profile in field dots, excluding the tail and stripes.
    const heights=[6,14,20],back=heights.map(()=>Infinity);
    for(let i=0;i<position.count;i++){
      if(_part.getX(i)!==0||color.getX(i)<.99)continue;
      mesh.getVertexPosition(i,p).multiplyScalar(56);
      heights.forEach((h,j)=>{if(Math.abs(p.y-h)<1)back[j]=Math.min(back[j],p.z);});
    }
    const [ankle,hip,backTop]=back;
    assert.ok(back.every(Number.isFinite)&&hip<Math.min(ankle,backTop)-1.2,`${name} ${phase} 뒷선 ${back}`);
    mixer.stopAllAction();
  }
});
test('1·2타는 명중할 때만 멈추고 그동안 받은 연속 입력을 한 번만 처리한다',()=>{
  const keys=new Set();
  for(const distance of [1.65,6]){
    const player=new Player(modelStrides),target=new Opponent(0,distance,Math.PI);
    player.combat.targets.push(target);
    player.lightAttack(keys,0);
    for(const [name,stop,next] of [['atk1',.024,'atk2'],['atk2',.032,'atk3']]){
      const track=pilot[name],duration=track.duration/1000;
      player.advance((track.impact-player.atkT)*duration+.001,keys,0);
      const pause=distance===6?0:stop-.001;
      assert.ok(Math.abs(player.hitStop-pause)<1e-6);
      if(pause)assert.equal(player.atkT,track.impact);
      player.lightAttack(keys,0);
      const link=ATK_SPEC[name].cancelAt;
      player.advance((link-player.atkT)*duration+pause+.001,keys,0);
      assert.equal(player.atk,next);
      assert.ok(Math.abs(player.atkT*pilot[next].duration-1)<1e-6);
    }
    assert.equal(target.hits,distance===6?0:2);
    assert.equal(target.totalDamage,distance===6?0:22);
  }
});
test('5타와 각 강공격의 연결 자세, 길이, 공중회전과 실제 타격 시점',async()=>{
  const {scene,animations}=await loadFieldModel();
  const mesh=scene.getObjectByName('Pikachu'),mixer=new AnimationMixer(scene);
  function pose(name,phase){
    const clip=animations.find(c=>c.name===name);
    const spec=pilot[name]||pilot.atk_heavy;
    assert.ok(Math.abs(clip.duration*1000-spec.duration)<.001);
    assert.ok(clip.tracks[0].times.some(t=>Math.abs(t-spec.impact*clip.duration)<1e-6));
    const action=mixer.clipAction(clip).play();
    mixer.setTime(clip.duration*phase);
    scene.updateMatrixWorld(true);
    const result=mesh.skeleton.bones.flatMap(b=>b.matrixWorld.toArray());
    action.stop();
    return result;
  }
  for(let i=1;i<=5;i++){
    const name='atk'+i;
    const from=pose(name,ATK_SPEC[name].cancelAt);
    const next=['heavy'+i];
    if(i<5)next.push('atk'+(i+1));
    for(const dest of next){
      const to=pose(dest,0);
      assert.ok(from.every((v,k)=>Math.abs(v-to[k])<.0001),name+' → '+dest);
      const hit=pose(dest,(pilot[dest]||pilot.atk_heavy).impact);
      assert.ok(hit.some((v,k)=>Math.abs(v-to[k])>.2));
    }
  }
  const player=new Player(modelStrides),keys=new Set();
  player.lightAttack(keys,0);
  for(let i=0;i<300&&player.atk;i++){
    if(player.comboStep<5)player.lightAttack(keys,0);
    player.advance(.01,keys,0);
  }
  assert.equal(player.comboStep,5);
  assert.ok(player.comboWindow>0);
  player.heavyAttack(keys,0);
  assert.equal(player._atkChainFrom,5);
  assert.equal(player.atk,'atk_heavy');
  assert.equal(electric[5].lunge,0);
});
for(const file of ['models/pikachu-soft-tail.glb',fieldModel])test(file+' 목과 허벅지 표면이 급하게 접히지 않는다',async()=>{
  const {scene,animations}=await loadFieldModel(file);
  const mesh=scene.getObjectByName('Pikachu'),head=scene.getObjectByName('Head');
  const {index,attributes:{position,color,_part}}=mesh.geometry;
  // Compare adjacent triangles on the yellow skin only, excluding markings.
  const edges=new Map(),pairs=[],triangles=[],points=new Map();
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
    const y=position.getY(a);
    if(_part.getX(a)!==0 || color.getX(a)<.99)continue;
    if(!(y>.35 && y<.525 || y>.053 && y<.22))continue;
    const normal=new Vector3();
    for(const [u,v] of [[a,b],[b,c],[c,a]]){
      if(!points.has(u))points.set(u,new Vector3());
      const edge=Math.min(u,v)*position.count+Math.max(u,v);
      if(edges.has(edge))pairs.push([edges.get(edge),normal]);
      else edges.set(edge,normal);
    }
    triangles.push([points.get(a),points.get(b),points.get(c),normal]);
  }
  assert.ok(pairs.length>1000);
  const mixer=new AnimationMixer(scene),side=new Vector3();
  for(const clip of animations.filter(c=>c.name==='Walk'||c.name==='Run')){
    const action=mixer.clipAction(clip).play();
    for(const [dir,shape] of [[2,'CollarRight'],[6,'CollarLeft']]){
      const collar=mesh.morphTargetDictionary[shape];
      for(const t of file===fieldModel?[0,.125,.25,.375,.5,.625,.75,.875]:[.125,.33,.5,.58,.75]){
        mixer.setTime(clip.duration*t);
        const forward=head.quaternion.clone();
        head.rotateY(gaitHeadYaw(dir,0,1));
        mesh.morphTargetInfluences[collar]=1;
        scene.updateMatrixWorld(true);
        for(const [i,p] of points)mesh.getVertexPosition(i,p);
        for(const [a,b,c,n] of triangles)n.subVectors(b,a).cross(side.subVectors(c,a));
        assert.ok(pairs.every(([a,b])=>a.dot(b)>=0),`${clip.name} 방향 ${dir} 주기 ${t}에서 90도 이상 접힘`);
        head.quaternion.copy(forward);
        mesh.morphTargetInfluences[collar]=0;
      }
    }
    action.stop();
    assert.ok(mesh.morphTargetInfluences.every(w=>w===0));
  }
});
test('걷기 양쪽 디딤과 달리기에서 볼이 이동 원화 아홉 장의 높이와 좌우 위치를 따라간다',async()=>{
  const {scene,animations}=await loadFieldModel();
  const sheet=PNG.sync.read(await readFile('sprites/autosprite/direct/run_00.png'));
  const {run}=JSON.parse(await readFile('sprites/autosprite/clips.json','utf8'));
  const mesh=scene.getObjectByName('Pikachu'),head=scene.getObjectByName('Head');
  const {position,color}=mesh.geometry.attributes,cheek=[];
  for(let i=0;i<position.count;i++){
    if(position.getX(i)<0 && color.getX(i)>.7 && color.getX(i)<.8)cheek.push(i);
  }
  assert.ok(cheek.length>0);
  const mixer=new AnimationMixer(scene);
  const point=new Vector3(),center=new Vector3();
  const yaw=gaitHeadYaw(2,0,1);
  assert.equal(gaitHeadYaw(6,0,1),-yaw);
  assert.equal(Math.abs(gaitHeadYaw(2,0,0)),0);
  assert.ok(Math.abs(gaitHeadYaw(2,60,1))<Math.abs(yaw));
  // Right-facing cels 9–17, zero based. Measure the red cheek around the
  // field anchor (72, 81) and project the matching 3D vertices at 56 dots/unit.
  const samples=[];
  for(let i=0;i<9;i++){
    const cell=2*run.count+9+i,ox=cell%run.cols*144,oy=Math.floor(cell/run.cols)*104;
    let sumX=0,sumY=0,n=0;
    for(let y=0;y<104;y++)for(let x=0;x<144;x++){
      const j=((oy+y)*sheet.width+ox+x)*4;
      if(sheet.data[j+3]>128 && sheet.data[j]>180 && sheet.data[j+1]<88){
        sumX+=x-72;sumY+=80-y;n++;
      }
    }
    samples.push([sumX/n,sumY/n]);
  }
  function check(clip,phase,x,y,i){
    mixer.setTime(clip.duration*phase);
    const forward=head.quaternion.clone();
    head.rotateY(yaw);
    scene.updateMatrixWorld(true);
    center.set(0,0,0);
    for(const j of cheek)center.add(mesh.getVertexPosition(j,point));
    center.multiplyScalar(56/cheek.length);
    head.quaternion.copy(forward);
    const error=Math.hypot(center.z-x,center.y-y);
    assert.ok(error<1,`${clip.name} 원화 ${9+i}번 칸의 볼 중심과 ${error.toFixed(2)}도트 차이`);
  }
  for(const clip of animations.filter(c=>c.name==='Run'||c.name==='Walk')){
    mixer.clipAction(clip).play();
    samples.forEach(([x,y],i)=>{
      if(clip.name==='Run')return check(clip,i/9,x,y,i);
      // Each grounded step follows the same nine cels with a smaller arc.
      for(const foot of [0,1]){
        check(clip,(foot+i/9+.055)/2,10.35+.5*(x-9.5),17.55+.38*(y-16.8),i);
      }
    });
    mixer.stopAllAction();
  }
});
test('꼬리 뿌리와 회전축이 골반 중앙에 있고 구르기 중 지면을 관통하지 않는다',async()=>{
  const {scene,animations}=await loadFieldModel();
  const mesh=scene.getObjectByName('Pikachu'),hip=scene.getObjectByName('Hips'),tail=scene.getObjectByName('Tail');
  const {position,skinIndex}=mesh.geometry.attributes;
  const base=[],vertices=[];
  const socket=tail.getWorldPosition(new Vector3());
  for(let i=0;i<position.count;i++){
    if(!mesh.skeleton.bones[skinIndex.getX(i)].name.startsWith('Tail'))continue;
    vertices.push(i);
    // Cross-section immediately outside the rump, before the first bend.
    const z=position.getZ(i);
    if(Math.abs(position.getY(i)-socket.y)<.04 && z<socket.z && z>socket.z-.015)base.push(i);
  }
  assert.ok(base.length>20);
  const mixer=new AnimationMixer(scene),point=new Vector3(),local=new Matrix4();
  for(const clip of animations){
    const action=mixer.clipAction(clip).play();
    for(let step=0;step<48;step++){
      mixer.setTime(clip.duration*step/48);
      scene.updateMatrixWorld(true);
      local.copy(hip.matrixWorld).invert();
      assert.equal(tail.parent,hip);
      assert.ok(Math.abs(tail.position.x)<1e-6);
      let left=Infinity,right=-Infinity;
      for(const i of base){
        const {x}=mesh.getVertexPosition(i,point).applyMatrix4(local);
        left=Math.min(left,x);
        right=Math.max(right,x);
      }
      assert.ok(Math.abs((left+right)*.5)*56<1,clip.name+' 꼬리 중심 오차 1도트 이상');
      if(clip.name.startsWith('Roll')){
        for(const i of vertices)assert.ok(mesh.getVertexPosition(i,point).y>-.001,'구르기 중 꼬리 관통');
      }
    }
    action.stop();
  }
});
test('게임용 모델은 원화 투영 없이 양쪽 볼과 눈, 노란 발과 둥근 꼬리 밑동을 유지한다',async()=>{
  const {scene,animations}=await loadFieldModel();
  const mesh=scene.getObjectByName('Pikachu');
  assert.ok(mesh.isSkinnedMesh && mesh.material.vertexColors);
  assert.equal(mesh.userData.sculpt,'SoftTail');
  assert.equal(mesh.userData.fieldViews,undefined);
  const {position,color,_part:part,skinIndex}=mesh.geometry.attributes;
  assert.equal(color.count,position.count);
  assert.equal(part.count,position.count);
  assert.ok(mesh.geometry.index.count/3<60000);
  const mixer=new AnimationMixer(scene),point=new Vector3();
  mixer.clipAction(animations.find(c=>c.name==='Idle')).play();
  mixer.update(0);
  scene.updateMatrixWorld(true);
  const eyes=[new Box3(),new Box3()],cheeks=[new Box3(),new Box3()];
  const tail=new Box3(),soles=[0,0];
  let nose=-Infinity,mouth=-Infinity,bridge=-Infinity,brow=-Infinity;
  const xyz=[];
  for(let i=0;i<position.count;i++){
    mesh.getVertexPosition(i,point).multiplyScalar(56);
    xyz.push(point.x,point.y,point.z);
    const side=point.x>0?1:0,id=part.getX(i);
    const y=position.getY(i),z=56*position.getZ(i);
    if(id===3 && y>.58)nose=Math.max(nose,z);
    if(id===3 && y<.58)mouth=Math.max(mouth,z);
    if(id===0 && Math.abs(position.getX(i))<.04){
      if(y>.626 && y<.642)bridge=Math.max(bridge,z);
      if(y>.674 && y<.71)brow=Math.max(brow,z);
    }
    if(id===2)tail.expandByPoint(point);
    if(point.y<.1){
      assert.ok(color.getX(i)>.99 && color.getY(i)>.6 && color.getZ(i)<.05);
      soles[side]++;
    }
    const marks=id===4?eyes:color.getX(i)>.7&&color.getX(i)<.8?cheeks:null;
    if(!marks)continue;
    assert.equal(mesh.skeleton.bones[skinIndex.getX(i)].name,'Head');
    marks[side].expandByPoint(point);
  }
  assert.ok([nose,mouth,bridge,brow].every(Number.isFinite));
  assert.ok(nose-mouth>1.15 && nose-bridge>2 && brow>bridge,'이마에서 콧등으로 들어갔다가 코끝이 입보다 앞으로 나와야 함');
  for(const side of [0,1]){
    assert.ok(soles[side]>0);
    const eye=eyes[side].getCenter(new Vector3()),cheek=cheeks[side].getCenter(new Vector3());
    assert.ok(Math.abs(Math.abs(eye.x)-6.2)<1 && Math.abs(eye.y-35.5)<1);
    assert.ok(Math.abs(Math.abs(cheek.x)-9.6)<1 && Math.abs(cheek.y-31)<1);
  }
  assert.ok(Math.abs(tail.min.x+24.5)<1 && Math.abs(tail.max.y-39.3)<1);
  // At each stepped view the two soles stay on the world plane. Leave
  // the projected footprint intact, including the tail at high elevation.
  for(const pitch of modelElevations)for(let dir=0;dir<8;dir++){
    const a=dir*Math.PI/4,b=pitch*Math.PI/180;
    const c=Math.cos(a),s=Math.sin(a),up=Math.cos(b),down=Math.sin(b);
    let low=Infinity,high=-Infinity,width=0,floor=Infinity;
    for(let i=0;i<xyz.length;i+=3){
      const x=xyz[i],y=xyz[i+1],z=xyz[i+2],d=z*c-x*s;
      const py=y*up-d*down;
      low=Math.min(low,py);high=Math.max(high,py);
      width=Math.max(width,Math.abs(x*c+z*s));
      floor=Math.min(floor,y);
    }
    assert.ok(Math.abs(floor)<.01 && width<71 && low>-33 && high<69,`${dir} 방향 ${pitch}도`);
  }
});
test('기존 원화 투영용 GLB의 얼굴과 노란 발이 동일한 스킨 메시로 들어 있다',async()=>{
  const {scene,animations}=await loadFieldModel('models/pikachu.glb');
  const mesh=scene.getObjectByName('Pikachu');
  assert.ok(mesh.isSkinnedMesh && mesh.material.isMeshBasicMaterial);
  const {width,height,data}=mesh.material.map.image;
  assert.equal(width,1024);
  assert.equal(height,1024);
  const {_field:color,position,uv,skinIndex}=mesh.geometry.attributes;
  assert.equal(uv.count,position.count);
  assert.equal(color.count,position.count);
  const eyes=[new Box3(),new Box3()],cheeks=[new Box3(),new Box3()];
  const point=new Vector3(),mixer=new AnimationMixer(scene);
  mixer.clipAction(animations.find(c=>c.name==='Idle')).play();
  mixer.update(0);
  scene.updateMatrixWorld(true);
  let toes=0,yellow=0;
  const nose=[],lip=[],chin=[];
  for(let i=0;i<position.count;i++){
    const side=position.getX(i)>0?1:0,red=color.getX(i);
    if(Math.abs(position.getX(i))<.055 && position.getZ(i)>.09){
      const y=position.getY(i);
      if(red<.015 && y>.59 && y<.63)nose.push(i);
      if(red<.015 && y>.54 && y<.58)lip.push(i);
      if(y>.43 && y<.455)chin.push(i);
    }
    if(position.getY(i)<.05){
      assert.ok(red>.99 && color.getY(i)>.6 && color.getZ(i)<.05);
      const x=Math.min(width-1,Math.floor(uv.getX(i)*width));
      const y=Math.min(height-1,Math.floor(uv.getY(i)*height));
      const j=(y*width+x)*4;
      if(data[j]>240 && data[j+1]>160 && data[j+2]<95)yellow++;
      toes++;
    }
    const marks=red>.017 && red<.04?eyes:red>.65 && red<.85?cheeks:null;
    if(!marks)continue;
    assert.equal(mesh.skeleton.bones[skinIndex.getX(i)].name,'Head');
    marks[side].expandByPoint(mesh.getVertexPosition(i,point));
  }
  assert.ok(toes>0);
  assert.ok(yellow/toes>.98,'실제 발 텍스처가 노란색을 유지해야 합니다');
  // Compare projected landmarks with the 45-pixel crown of the field reference.
  for(const side of [0,1]){
    const eye=eyes[side].getCenter(new Vector3()).multiplyScalar(53);
    const cheek=cheeks[side].getCenter(new Vector3()).multiplyScalar(53);
    assert.ok(Math.abs(Math.abs(eye.x)-6.4)<1 && Math.abs(eye.y-34)<1);
    assert.ok(Math.abs(Math.abs(cheek.x)-9)<1 && Math.abs(cheek.y-29)<1);
    assert.ok(eyes[side].getSize(point).y*53>4);
  }
  const depth=ids=>Math.max(...ids.map(i=>mesh.getVertexPosition(i,point).z))*53;
  assert.ok(nose.length && lip.length && chin.length);
  for(let step=0;step<8;step++){
    mixer.setTime(animations.find(c=>c.name==='Idle').duration*step/8);
    scene.updateMatrixWorld(true);
    assert.ok(depth(nose)>depth(lip)+.8 && depth(lip)>depth(chin)+3,'코 아래 턱선 돌출');
  }
});
test('기존 원화 투영용 GLB의 24개 원화 투영과 40개 시점에서 관절 복원 및 접지',async()=>{
  const {scene,animations}=await loadFieldModel('models/pikachu.glb');
  const mesh=scene.getObjectByName('Pikachu'),profiles=mesh.userData.fieldViews;
  assert.equal(profiles.length,24);
  const mixer=new AnimationMixer(scene);
  mixer.clipAction(animations.find(c=>c.name==='Idle')).play();
  mixer.update(0);
  const joints=mesh.skeleton.bones.map(b=>b.quaternion.clone());
  const pose=referenceSkin(scene),views=[];
  const artFiles=['idle','direct/idle_p30','direct/idle_p60'];
  const {idle}=JSON.parse(await readFile('sprites/autosprite/clips.json','utf8'));
  for(let tier=0;tier<3;tier++){
    const png=PNG.sync.read(await readFile('sprites/autosprite/'+artFiles[tier]+'.png'));
    for(let dir=0;dir<8;dir++){
      const slot=tier*8+dir;
      const xyz=pose(dir,tier*30);
      const {art,delta}=projectView(xyz,profiles[slot]);
      views.push(delta);
      const frame=dir*idle.count;
      const ox=frame%idle.cols*144+72,oy=Math.floor(frame/idle.cols)*104+80;
      const inside=(x,y)=>png.data[((oy-y)*png.width+ox+x)*4+3]>0;
      const z=surfaceDepth(art,mesh.geometry.index.array);
      let intersection=0,union=0;
      for(let y=-10;y<68;y++)for(let x=-41;x<41;x++){
        const skin=z[index(x,y)]>-100;
        const ink=inside(x,y)&&inside(x+1,y)&&inside(x-1,y)&&inside(x,y+1)&&inside(x,y-1);
        if(skin && ink)intersection++;
        if(skin || ink)union++;
      }
      assert.ok(intersection/union>(tier===0 && dir===0 ? .97 : .86),slot+' 투영 윤곽 불일치');
    }
  }
  for(const pitch of modelElevations)for(let dir=0;dir<8;dir++){
    const xyz=pose(dir,pitch);
    const a=views[Math.floor(pitch/30)*8+dir],b=views[Math.ceil(pitch/30)*8+dir];
    const delta=a===b?a:middleProfile(xyz,a,b);
    let bottom=Infinity;
    for(let j=0;j<xyz.length/3;j++)
      bottom=Math.min(bottom,xyz[3*j+1]+delta[2*j+1]);
    assert.ok(Math.abs(bottom)<1,dir+'방향 '+pitch+'도 접지 오차 '+bottom);
    mesh.skeleton.bones.forEach((bone,i)=>assert.ok(bone.quaternion.equals(joints[i])));
  }
});
test('카메라 상대 8방향과 15도 고도는 경계에서 흔들리지 않는다',()=>{
  const rad=d=>d*Math.PI/180;
  const player=new Player();
  const seen=new Set();
  for(let d=-720;d<=720;d++){
    const az=.39;
    player.yaw=az+rad(d);
    const dir=animation(player,0,az,false).dir;
    assert.ok(Math.cos(rad(d-dir*45))>=Math.cos(rad(22.5))-1e-10);
    seen.add(dir);
  }
  assert.deepEqual([...seen].sort(),[0,1,2,3,4,5,6,7]);
  for(const [deg,prev,want] of [[23,0,0],[24,0,1],[22,1,1],[21,1,0],[-24,0,7],[-22,7,7],[-21,7,0]]){
    assert.equal(facing(rad(deg),0,prev),want);
  }
  assert.deepEqual(modelElevations,[0,15,30,45,60]);
  for(let deg=-30;deg<=90;deg++){
    assert.equal(modelPitchDegrees(rad(deg)),Math.max(0,Math.min(60,Math.round(deg/15)*15)));
  }
  for(const [deg,prev,want] of [[8,0,0],[9,0,15],[7,15,15],[6,15,0],[60,0,60],[-15,60,0]]){
    assert.equal(modelPitchDegrees(rad(deg),prev),want);
  }
});
test('지면 시점에서 확대하거나 달려도 발 기준이 수평으로 유지된다',()=>{
  for(const eyeY of [.97,.834,.374])for(const distance of [3.65,6.32,12.5,24]){
    let lastY=eyeY;
    for(let deg=0;deg>=-30;deg--){
      const angle=orbitPitch(deg*Math.PI/180,eyeY,distance);
      const cameraY=eyeY+distance*Math.sin(angle);
      assert.ok(cameraY>=cameraFloor-1e-9 && cameraY<=lastY+1e-9);
      if(deg<=-15)assert.ok(Math.abs(cameraY-cameraFloor)<1e-9);
      assert.equal(modelPitchDegrees(angle),0);
      lastY=cameraY;
    }
    assert.equal(orbitPitch(Math.PI/4,eyeY,distance),Math.PI/4);
  }
});
test('4단계 고도(-30°, 0°, +30°, +60°) 전환 및 경계 히스테리시스',()=>{
  const rad=d=>d*Math.PI/180;
  assert.deepEqual(elevations,[-30,0,30,60]);
  assert.equal(elevationTier(rad(-30),1),0);
  assert.equal(elevationTier(rad(0),1),1);
  assert.equal(elevationTier(rad(30),1),2);
  assert.equal(elevationTier(rad(60),1),3);
  // 경계값(15°) ±2.5° 이내 미세 흔들림에서는 기존 단계가 유지되어야 한다.
  assert.equal(elevationTier(rad(16.5),1),1);
  assert.equal(elevationTier(rad(18),1),2);
  assert.equal(elevationTier(rad(13.5),2),2);
  assert.equal(elevationTier(rad(12),2),1);
  assert.equal(elevationTier(rad(-16.5),1),1);
  assert.equal(elevationTier(rad(-18),1),0);
  assert.equal(elevationTier(rad(-13.5),0),0);
  assert.equal(elevationTier(rad(-12),0),1);
});
