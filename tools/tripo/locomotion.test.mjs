import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {AnimationMixer,DataTexture,LoopOnce,Quaternion,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {step} from './locomotion.mjs';
import {tripoInertia,decay} from '../../src/tripo-inertia.js';
import {liveFlex} from '../../src/tripo-flex.js';
import {pawTravel} from '../../src/paw-travel.js';
import {movementPose,motionDemo,pawClearance,combatPose,poseSequence,diveHistory} from '../../src/tripo-motion.js';
import {shapeControls} from '../../src/tripo-cage.js';
import {Player} from '../../src/movement.js';
import {pilot} from '../../src/attacks.js';
import {takes} from './strike.mjs';

const glb=await readFile(new URL('../../models/pikachu-tripo-v2-motion.glb',import.meta.url));
const loader=new GLTFLoader().register(()=>({name:'geometry-test',loadTexture:async()=>new DataTexture()}));
const {scene,animations,parser}=await loader.parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.length),'');
const mesh=scene.getObjectByProperty('isSkinnedMesh',true),point=new Vector3();
const bones=mesh.skeleton.bones;
const {skinIndex,position,skinWeight}=mesh.geometry.attributes;
const feet=['PawFL','PawFR','PawHL','PawHR'];
const ids=bones.map(b=>feet.indexOf(b.name)+1);
const group=new Uint8Array(position.count);
for(let j=0;j<group.length;j++){
  const w=skinWeight.getY(j);
  group[j]=ids[w>.5?skinIndex.getY(j):skinIndex.getX(j)];
  assert.ok(Math.abs(w+skinWeight.getX(j)-1)<1e-5);
}
test('새 리깅의 팔과 발이 독립적이고 이동과 전투의 모든 채널이 연결된다',()=>{
  assert.equal(bones.length,38);
  const rump=scene.getObjectByName('Rump');
  assert.equal(rump.parent.name,'Belly');
  assert.ok(skinIndex.array.some((x,i)=>x===bones.indexOf(rump)&&skinWeight.array[i]>100));
  for(const name of ['Neck','Nape','ArmBendL','ArmBendR','ForeArcL','ForeArcR','ForeBendL','ForeBendR','ThighBendL','ThighBendR']){
    const id=bones.indexOf(scene.getObjectByName(name));
    assert.ok(id>=0&&skinIndex.array.some((x,i)=>x===id&&skinWeight.array[i]>100),name);
  }
  assert.deepEqual(animations.map(c=>c.name),['Idle','Down','Walk','Run','Roll','RollLow',
    'atk1','atk2','atk3','atk4','atk5','heavy1','heavy2','heavy3','heavy4','heavy5','charge']);
  for(const name of feet)assert.ok(group.includes(feet.indexOf(name)+1));
  for(const c of animations){
    assert.ok(c.validate());
    for(const t of c.tracks)assert.ok(scene.getObjectByName(t.name.split('.')[0]));
  }
});
test('대기 중 접힘은 0이고 몸통, 발바닥과 손끝에는 접힘 보정이 없다',()=>{
  const names=mesh.morphTargetDictionary,attrs=mesh.geometry.morphAttributes;
  assert.equal(Object.keys(names).length,8);
  for(const [name,k] of Object.entries(names)){
    const knee=name.startsWith('Knee');
    const delta=attrs.position[k],normal=attrs.normal[k];
    assert.ok(delta.array.every(Number.isFinite)&&normal.array.every(Number.isFinite));
    let peak=0;
    for(let i=0;i<position.count;i++){
      const d=point.fromBufferAttribute(delta,i).length()*parser.json.extras.units;
      if(!d)continue;
      const bone=bones[skinIndex.getX(i)].name;
      assert.ok(bone.endsWith(name.at(-1)));
      assert.ok(knee?bone.startsWith('Thigh'):/^(Arm|Fore)/.test(bone));
      assert.ok(position.getY(i)*parser.json.extras.units>(knee?11:29));
      peak=Math.max(peak,d);
    }
    assert.ok(peak>.3&&peak<2,name+' '+peak);
  }
  for(const clip of animations){
    const track=clip.tracks.find(t=>t.name.endsWith('.morphTargetInfluences'));
    const n=track.getValueSize(),w=track.values;
    assert.equal(n,8);
    assert.ok(w.every(v=>v>=0&&v<=1));
    if(clip.name==='Idle')assert.ok(w.every(v=>v===0));
    if(['Walk','Run','Roll','RollLow'].includes(clip.name)){
      assert.deepEqual(w.slice(0,n),w.slice(-n));
      for(const k of ['Elbow','Knee','Wrist'])for(const side of ['L','R']){
        const channel=w.filter((_,i)=>i%n===names[k+side]);
        assert.ok(Math.max(...channel)-Math.min(...channel)>.2,k+side);
        assert.ok(channel.every((v,i)=>!i||Math.abs(v-channel[i-1])<.35));
      }
    }
  }
});
test('달리기에서 팔꿈치 바깥과 손목 안쪽의 급한 꺾임을 완화한다',()=>{
  const clip=animations.find(c=>c.name==='Run'),mixer=new AnimationMixer(scene);
  const action=mixer.clipAction(clip).play(),units=parser.json.extras.units;
  action.paused=true;
  try{
    for(const sign of [-1,1]){
      // Find the rear-facing meridian on each arm by its bind coordinates.
      const rows=[49,45,41,32,30,28.5],indices=rows.map(()=>-1);
      for(let i=0;i<position.count;i++){
        if(!/^(Arm|Fore)/.test(bones[skinIndex.getX(i)].name)||position.getX(i)*sign<0)continue;
        const j=rows.findIndex(y=>Math.abs(y-position.getY(i)*units)<.01);
        if(j>=0&&(indices[j]<0||position.getZ(i)<position.getZ(indices[j])))indices[j]=i;
      }
      assert.ok(indices.every(i=>i>=0));
      for(const [phase,start] of [[.17,0],[.72,3]]){
        action.time=phase*clip.duration;mixer.update(0);scene.updateMatrixWorld(true);
        const turn=()=>{
          const [a,b,c]=indices.slice(start,start+3).map(i=>mesh.getVertexPosition(i,new Vector3()));
          return c.sub(b).angleTo(b.sub(a));
        };
        const w=mesh.morphTargetInfluences.slice(),bent=turn();
        mesh.morphTargetInfluences.fill(0);
        const rigid=turn();
        mesh.morphTargetInfluences.splice(0,w.length,...w);
        assert.ok(bent+.1<rigid,[sign,phase,bent,rigid].join(' '));
      }
    }
  }finally{mixer.stopAllAction()}
});
test('실시간 관절 보정은 움직인 팔만 따르고 다음 프레임에 남지 않는다',()=>{
  const flex=liveFlex(mesh,parser.json.extras.units),w=mesh.morphTargetInfluences;
  const fore=scene.getObjectByName('ForeR'),arc=scene.getObjectByName('ForeArcR');
  const a=fore.quaternion.clone(),b=arc.quaternion.clone(),start=w.slice();
  try{
    flex.capture();flex.apply();
    assert.deepEqual(w,start);
    fore.quaternion.setFromAxisAngle(new Vector3(1,0,0),-Math.PI/2);
    arc.quaternion.setFromAxisAngle(new Vector3(1,0,0),Math.PI/4);
    flex.apply();
    assert.ok(w[mesh.morphTargetDictionary.ElbowR]>.9);
    for(const [k,i] of Object.entries(mesh.morphTargetDictionary))if(k!=='ElbowR')assert.equal(w[i],start[i]);
  }finally{fore.quaternion.copy(a);arc.quaternion.copy(b);flex.restore()}
  assert.deepEqual(w,start);
});
test('옆으로 뛸 때 손목이 대기 각도를 지나도 접힘이 갑자기 풀리지 않는다',()=>{
  const {units,strides}=parser.json.extras;
  const flex=liveFlex(mesh,units),paws=pawTravel(scene,true);
  const mixer=new AnimationMixer(scene),clip=animations.find(c=>c.name==='Run');
  const action=mixer.clipAction(clip).play();
  action.paused=true;
  try{
    for(const key of ['KeyA','KeyD']){
      const player=new Player({...strides,sheetClock:true,sideWalk:.72},{strafe:true});
      player.advance(.01,new Set([key,'ShiftLeft']),0);
      let prev;
      for(let i=0;i<=128;i++){
        const u=i/128;
        action.time=clip.duration*u;mixer.update(0);
        const w=mesh.morphTargetInfluences,start=w.slice();
        flex.capture();paws.apply(player,[['Run',u,1]]);flex.apply();
        assert.ok(w.every((x,k)=>x>=0&&x<=1&&(!prev||Math.abs(x-prev[k])<.25)),key+' '+i);
        prev=w.slice();
        flex.restore();paws.restore();
        assert.deepEqual(w,start);
      }
    }
  }finally{flex.restore();paws.restore();mixer.stopAllAction()}
});
test('목 관절은 뒷머리 아래만 받치고 얼굴과 귀는 머리를 따라간다',()=>{
  const neck=scene.getObjectByName('Neck'),idx=bones.indexOf(neck);
  assert.equal(neck.parent.name,'Spine');
  let anchored=0;
  for(let j=0;j<position.count;j++){
    if(skinIndex.getY(j)!==idx||!skinWeight.getY(j))continue;
    assert.equal(bones[skinIndex.getX(j)].name,'Head');
    const {y,z}=point.fromBufferAttribute(position,j).multiplyScalar(parser.json.extras.units);
    assert.ok(y<130&&z<9);
    if(skinWeight.getY(j)>.5)anchored++;
  }
  assert.ok(anchored>0);
});
test('목덜미와 뒷발의 연결 면이 두 관절을 따라가고 발바닥은 발에 고정된다',()=>{
  const spans=new Map(['Nape/Head','PawHL/HockL','PawHR/HockR','HockL/ShinL','HockR/ShinR']
    .map(id=>[id,new Set()]));
  const names=bones.map(b=>b.name);
  const soles=new Set();
  for(let i=0;i<position.count;i++){
    const from=names[skinIndex.getX(i)],to=names[skinIndex.getY(i)];
    const y=position.getY(i)*parser.json.extras.units,w=skinWeight.getY(i);
    const band=spans.get(from+'/'+to);
    if(band&&w>0&&w<1)band.add(Math.round(y*10));
    if(from.startsWith('PawH')&&y<5.45){
      assert.equal(w,0);
      soles.add(from);
    }
  }
  assert.equal(soles.size,2);
  for(const [id,levels] of spans)assert.ok(levels.size>=3,id);
});
test('모든 동작에서 양쪽 팔 마디의 길이와 축이 대기 자세와 같다',()=>{
  const {units}=parser.json.extras;
  for(const side of ['L','R'])for(const [child,length] of [['Fore',16.8],['PawF',15.15]]){
    const bind=new Vector3(0,-length/units,0);
    for(const clip of animations){
      const track=clip.tracks.find(t=>t.name===child+side+'.position');
      for(let i=0;i<track.values.length;i+=3){
        const error=point.fromArray(track.values,i).distanceTo(bind);
        assert.ok(error<1e-6,clip.name+' '+child+side+' '+i/3);
      }
    }
  }
});
test('주먹을 올리거나 회수할 때 팔꿈치와 손목이 한 키에서 뒤집히지 않는다',()=>{
  const prev=new Quaternion(),next=new Quaternion();
  for(const clip of animations)if(takes.has(clip.name)){
    for(const track of clip.tracks)if(/^(Arm|Fore|PawF)[LR]\.quaternion$/.test(track.name)){
      prev.fromArray(track.values).normalize();
      for(let i=1;i<track.times.length;i++){
        next.fromArray(track.values,i*4).normalize();
        const deg=prev.angleTo(next)*180/Math.PI;
        assert.ok(deg<25,clip.name+' '+track.name+' '+i+' '+deg);
        prev.copy(next);
      }
    }
  }
});

test('5타 강공격은 원본 2타 강공격의 상승 동작과 시점별 보정을 공유한다',async()=>{
  const [a,b]=['heavy2','heavy5'].map(name=>animations.find(clip=>clip.name===name));
  assert.equal(a.tracks.length,b.tracks.length);
  for(const [i,track] of a.tracks.entries())assert.deepEqual(track.values,b.tracks[i].values);
  const uniforms={},fit=await shapeControls(parser,mesh,uniforms,{});
  for(const u of [.25,.51,.70])for(const pitch of [-30,0,30,60])for(let dir=0;dir<8;dir++){
    const row=fit(dir,pitch,[['heavy2',u,1]]);
    const same=uniforms.shape.value.slice();
    assert.equal(fit(dir,pitch,[['heavy5',u,1]]),row);
    assert.deepEqual(uniforms.shape.value,same);
  }
});
test('양손은 손목보다 통통하고 손바닥 가장자리로 갈수록 둥글게 좁아진다',()=>{
  for(const side of ['L','R']){
    const paw=bones.findIndex(b=>b.name==='PawF'+side);
    const radii=new Map();
    for(let i=0;i<position.count;i++){
      if(skinIndex.getY(i)!==paw)continue;
      const {x,y}=point.fromBufferAttribute(position,i).multiplyScalar(parser.json.extras.units);
      const level=Math.round(y*10)/10;
      radii.set(level,Math.max(radii.get(level)??0,Math.abs(Math.abs(x)-22)));
    }
    const wrist=radii.get(34),palm=radii.get(27),rim=radii.get(24),pad=radii.get(21.6);
    assert.ok(palm>wrist+1&&palm>rim&&rim>pad&&pad>=6,side+' '+[wrist,palm,rim,pad]);
  }
});
test('턱 아래 면이 목 쪽으로 퍼지지 않고 꼬리 조각이 머리에 붙지 않는다',()=>{
  const head=bones.findIndex(b=>b.name==='Head');
  let rim=0,base=0;
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)!==head)continue;
    const {x,y,z}=point.fromBufferAttribute(position,i).multiplyScalar(parser.json.extras.units);
    assert.ok(y>=74.49);
    if(y<92)assert.ok(z>=-36.5);
    if(y<78)base=Math.max(base,Math.abs(x));
    if(Math.abs(y-84)<.01)rim=Math.max(rim,Math.abs(x));
  }
  assert.ok(base>0&&rim>29&&base<.8*rim);
});
test('꼬리를 분리한 자리에 등 바깥으로 솟은 연결부가 남지 않는다',()=>{
  const belly=bones.findIndex(b=>b.name==='Belly');
  let samples=0;
  for(let i=0;i<position.count;i++){
    if(skinIndex.getX(i)!==belly)continue;
    const {x,y,z}=point.fromBufferAttribute(position,i).multiplyScalar(parser.json.extras.units);
    if(x< -18||x>2||y<20||y>28||z> -30)continue;
    // At the underside of the old socket the opposite flank grows from
    // 35 to 40 units deep. Allow one unit of sculpted surface variation.
    assert.ok(-z<=36+.625*(y-20),'tail socket '+[x,y,z]);
    samples++;
  }
  assert.ok(samples>0);
});
for(const clip of animations){
  test(clip.name+' 전체 키의 표면 높이, 접지와 연결 검사',()=>{
    const mixer=new AnimationMixer(scene),action=mixer.clipAction(clip).setLoop(LoopOnce,1).play();
    action.paused=action.clampWhenFinished=true;
    const gait=clip.name==='Walk'||clip.name==='Run',run=clip.name==='Run';
    const stride=parser.json.extras.strides[clip.name.toLowerCase()];
    const count=clip.tracks[0].times.length-1;
    const pinned=feet.map(()=>null),contacts=feet.map(()=>0);
    let high=0,maxSlip=0,low=Infinity,air=0;
    const start=[];
    const limits=run?{Thigh:6,Arm:10}:gait?{Arm:9}:clip.name.startsWith('Roll')?{Head:8}:{};
    const units=parser.json.extras.units;
    const [skull,left,right]=['Head','ArmL','ArmR'].map(n=>scene.getObjectByName(n));
    const rearPart=bones.map(({name})=>name==='Belly'?1:name.startsWith('Thigh')?2:0);
    const tail=bones.map(({name})=>name.startsWith('Tail'));
    const socket=scene.getObjectByName('Tail');
    assert.equal(socket.parent.name,'Hips');
    const paws=feet.map(n=>scene.getObjectByName(n));
    const prev=new Map();
    for(let frame=0;frame<=count;frame++){
      const phase=frame/count;
      action.enabled=true;action.time=phase*clip.duration;mixer.update(0);scene.updateMatrixWorld(true);
      assert.ok(Math.abs(socket.position.x*units)<1e-5,frame+' tail centred on pelvis');
      const lowered=gait||clip.name==='Down'&&frame===count;
      if(clip.name==='Idle'){
        assert.ok(Math.abs(skull.getWorldScale(point).x-.9)<1e-5);
        assert.ok(Math.abs(skull.getWorldPosition(point).z*units)<2.5,frame+' upright head');
      }
      if(lowered){
        const shoulders=(left.getWorldPosition(point).z+right.getWorldPosition(point).z)/2;
        const reach=(skull.getWorldPosition(point).z-shoulders)*units;
        assert.ok(reach>14&&reach<26.5,frame+' head reach '+reach);
        const scale=skull.getWorldScale(point);
        assert.ok(scale.toArray().every(v=>Math.abs(v-.885*.9)<1e-5),frame+' head scale');
        for(const i of [0,2]){
          const span=(paws[i].getWorldPosition(point).x-paws[i+1].getWorldPosition(point).x)*units;
          assert.ok(span>22&&span<(run?28:26),frame+' paw spacing '+span);
        }
      }
      const floor=[Infinity,Infinity,Infinity,Infinity,Infinity];
      const back=[0,0,0],width=[0,0,0];
      let rumpY=0,tailTop=0,pawGap=Infinity;
      const pads=[1,2].map(()=>({left:Infinity,right:-Infinity,front:-Infinity,back:Infinity}));
      for(let j=0;j<position.count;j++){
        const h=mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld).y;
        floor[group[j]]=Math.min(floor[group[j]],h);
        if(lowered&&group[j])pawGap=Math.min(pawGap,(group[j]%2?1:-1)*point.x);
        if(lowered&&point.z< -11/units||clip.name==='Idle'){
          const part=rearPart[skinIndex.getX(j)];
          if(part===1&&-point.z>back[1])rumpY=h;
          if(tail[skinIndex.getX(j)])tailTop=Math.max(tailTop,h);
          back[part]=Math.max(back[part],-point.z);
          width[part]=Math.max(width[part],Math.abs(point.x));
        }
        const pad=pads[group[j]-1];
        if(gait&&pad&&Math.abs(h)<1e-5){
          pad.left=Math.min(pad.left,point.x);pad.right=Math.max(pad.right,point.x);
          pad.back=Math.min(pad.back,point.z);pad.front=Math.max(pad.front,point.z);
        }
      }
      if(clip.name==='Idle')assert.ok(width[2]*units<40,frame+' upright thigh');
      if(lowered){
        // The rump stays behind the folding thigh, even during the gather.
        const shoulders=(left.getWorldPosition(point).z+right.getWorldPosition(point).z)/2;
        assert.ok((shoulders+back[1])*units>=(run?67:73),frame+' shoulder to rump');
        assert.ok((back[1]-back[2])*units>=2,frame+' rear contour');
        assert.ok((width[2]-width[1])*units<=2,frame+' side contour');
        assert.ok(width[1]*units<35&&width[2]*units<33,frame+' pelvis and thigh width');
        assert.ok(pawGap*units>2,frame+' paw clearance');
        assert.ok(rumpY*units>39,frame+' low rump');
        assert.ok(tailTop*units<(run?135:125),frame+' high tail');
      }
      const height=Math.min(...floor);
      for(const [base,limit] of Object.entries(limits))for(const side of base==='Head'?['']:['L','R']){
        const name=base+side,q=scene.getObjectByName(name).getWorldQuaternion(new Quaternion());
        if(base==='Head')q.premultiply(scene.getObjectByName('Pivot').getWorldQuaternion(new Quaternion()).invert());
        if(frame)assert.ok(q.angleTo(prev.get(name))<limit*Math.PI/180,name+' '+frame);
        prev.set(name,q);
      }
      low=Math.min(height,low);high=Math.max(height,high);
      if(height>.005)air++;
      if(!run&&!clip.name.startsWith('Roll'))assert.ok(Math.abs(height)<.0001);
      if(gait){
        for(const [i,id] of feet.entries()){
          if(!step(run,i<2,i%2===0,phase).planted){pinned[i]=null;continue}
          const z=scene.getObjectByName(id).getWorldPosition(point).z+stride*phase;
          pinned[i]??=z;
          maxSlip=Math.max(maxSlip,Math.abs(pinned[i]-z));
          assert.ok(Math.abs(floor[i+1])<.001,frame+' '+id+' '+floor[i+1]);
          if(i<2){
            const pad=pads[i];
            assert.ok((pad.right-pad.left)*units>=12&&(pad.front-pad.back)*units>=15,
              frame+' '+id+' palm contact');
          }
          if(frame<count)contacts[i]++;
        }
      }
      if(!frame)for(const b of bones)start.push(b.matrixWorld.clone());
      if(frame===count&&clip.name!=='Down'&&!takes.has(clip.name))for(const [i,b] of bones.entries()){
        assert.ok(b.matrixWorld.elements.every((v,k)=>Math.abs(start[i].elements[k]-v)<.0001),b.name);
      }
    }
    mixer.stopAllAction();
    assert.ok(low>-.0001&&maxSlip<.0001);
    if(gait)assert.ok(contacts.every(n=>n>0));
    if(clip.name==='Walk')assert.equal(air,0);
    if(run)assert.ok(high>.08&&air<count);
    if(clip.name.startsWith('Roll'))assert.ok(high<.06);
    console.log(clip.name,{count,low,high,air,contacts,maxSlip});
  });
}

test('원본 타격 시각과 GLB 재생이 일치하고 4타의 공중 대기와 착지는 역행하지 않는다',()=>{
  for(const [name,take] of takes){
    const clip=animations.find(c=>c.name===name);
    assert.ok(Math.abs(clip.duration-take.duration)<1e-6);
    if(name==='charge')continue;
    const track=pilot[name]??pilot.atk_heavy;
    const [[id,u]]=combatPose({atk:name,atkT:track.impact},{motion:{clip:name}});
    assert.equal(id,name);
    assert.ok(Math.abs(take.at(u)-track.hit)<1e-6);
    assert.ok(Math.abs(u*clip.duration*1000-track.ends[track.hit-1])<.001);
  }
  const pose=player=>combatPose(player,{motion:{clip:'atk4'}})[0][1];
  let last=pose({atk:'atk4',atkT:.8});
  for(let t=380;t>=0;t--){
    const u=pose({comboWindow:t/1000});
    assert.ok(u>=last-1e-8&&u<=1);
    last=u;
  }
  assert.equal(last,1);
});
test('원본 앞구르기와 어깨 회피는 시연과 입력에서 같은 높이와 자세를 사용한다',()=>{
  for(const sheetRoll of [true,false])for(const code of ['KeyW','KeyA','KeyD','KeyS']){
    const strides={...parser.json.extras.strides,sheetClock:true,sheetRoll};
    const p=new Player(strides,{strafe:true});
    p.dodge(new Set([code]),0);
    p.advance(.19,new Set(),0);
    const layers=movementPose(p,.19,false);
    if(code==='KeyW'){
      const demo=motionDemo('roll',.21+.465*p.roll,strides);
      assert.ok(Math.abs(demo.height-p.height)<1e-6);
      assert.equal(p.height>0,sheetRoll);
      assert.equal(layers[0][0],sheetRoll?'Roll':'Down');
      assert.equal(layers[0][0],demo.layers[0][0]);
      assert.ok(Math.abs(layers[0][1]-demo.layers[0][1])<1e-6);
    }else{
      assert.equal(layers[0][0],'Down');
      assert.equal(p.backstep,code==='KeyS');
    }
  }
});
test('보행 주기를 쪼개지 않고 실제 이동 거리와 시연 시간에 맞춰 재생한다',()=>{
  const {walk,run}=parser.json.extras.strides;
  const walkTime=animations.find(c=>c.name==='Walk').duration;
  const runTime=animations.find(c=>c.name==='Run').duration;
  const strides={walk,run,pace:{walk:walk/walkTime,run:run/runTime}};
  assert.ok(Math.abs(walkTime-1.16/2.55)<1e-6);
  assert.ok(Math.abs(runTime-1.16/4.75)<1e-6);
  assert.ok(Math.abs(strides.pace.walk-2.55)<1e-6);
  assert.ok(Math.abs(strides.pace.run-4.75)<1e-6);
  for(const sprint of [false,true]){
    const p=new Player(strides),keys=new Set(['KeyD']);
    if(sprint)keys.add('ShiftLeft');
    const tag=sprint?'run':'walk';
    for(let i=1;i<=60;i++){
      p.advance(1/60,keys,0);
      if(i<10)continue;
      const phase=movementPose(p,i/60,true)[0][1];
      const demo=motionDemo(tag,i/60,strides);
      assert.ok(Math.abs(phase-demo.layers[0][1])<1e-6);
      assert.ok(Math.abs(p.position.length()/strides[tag]-i/60/(sprint?runTime:walkTime))<1e-6);
    }
    p.dodge();
    for(let i=0;i<27;i++){
      const layers=movementPose(p,1+i/60,i<14);
      assert.ok(Math.abs(layers.reduce((a,l)=>a+l[2],0)-1)<1e-6);
      p.advance(1/60,keys,0);
    }
  }
});

test('전환 관성은 목표를 지나치지 않고 멈추며 접지 관절과 원본 자세를 보존한다',()=>{
  for(const rate of [-120,-32,-1,0,30]){
    let last=1;
    for(let i=0;i<=120;i++){
      const value=decay(i/1000,.12,rate);
      assert.ok(value>=0&&value<=last+1e-10);
      last=value;
    }
    assert.equal(last,0);
  }
  const model=scene.clone(),head=model.getObjectByName('Head'),foot=model.getObjectByName('PawHL');
  const follow=tripoInertia(model,143),p=foot.position.clone(),r=foot.quaternion.clone();
  head.quaternion.identity();
  follow.apply(0,[['Walk',0,1]]);
  follow.restore();
  head.rotateX(.15);
  const goal=head.quaternion.clone();
  for(let i=1;i<=9;i++){
    follow.apply(i/60,[['Run',i/24,1]]);
    const distance=head.quaternion.angleTo(goal);
    if(i===1)assert.ok(distance>0&&distance<.15);
    if(i>=5)assert.ok(distance<1e-6);
    assert.ok(foot.position.equals(p)&&foot.quaternion.equals(r));
    follow.restore();
    assert.ok(head.quaternion.equals(goal));
  }
});

test('세 보폭과 역방향에서 위상이 이어지고 다음 타격 전에 동작 전환을 마친다',()=>{
  const sample=poseSequence();
  let t=0;
  const next=u=>sample([['Run',u,1]],t+=.01)[0][3];
  const a=next(.95),b=next(.05),c=next(.15);
  assert.ok(a<b&&b<c);
  assert.ok(Math.abs(next(.05)-b)<1e-6);
  const start=sample([['atk1',0,1]],t+=.01);
  assert.equal(start.length,2);
  assert.equal(start[1][0],'Run');
  assert.ok(Math.abs(start[0][2]+start[1][2]-1)<1e-8);
  assert.deepEqual(sample([['atk1',pilot.atk1.impact,1]],t+=.10),[['atk1',pilot.atk1.impact,1]]);
  const step=sample([['atk2',0,1]],t+=.01);
  assert.equal(step[1][0],'atk1');
  assert.equal(sample([['atk2',0,1]],t)[0][2],step[0][2]);
});

test('공중 강하의 잔상은 현재 렌더 대상과 겹치지 않고 착지 때 사라진다',()=>{
  const targets=[{}],history=diveHistory(targets);
  const player={position:new Vector3(),height:1.15};
  for(let i=0;i<5;i++){
    player.atkT=pilot.atk5.push[0]+i*25/pilot.atk5.duration;
    player.position.x=i;
    const trail=history(player,true);
    targets[0]??={};
    assert.equal(trail.length,Math.min(i,3));
    assert.equal(new Set([targets[0],...trail.map(x=>x.frame)]).size,trail.length+1);
    if(i)assert.equal(trail[0].pos.x,i-1);
  }
  player.atkT=pilot.atk5.impact;
  assert.equal(history(player,true).length,0);
});

test('대기 중 등과 머리, 꼬리의 기준 형태와 렌더 위치가 일정하고 엎드리면 보정이 풀린다',async()=>{
  const uniforms={},defines={},correct=await shapeControls(parser,mesh,uniforms,defines);
  const {fit,units}=parser.json.extras,shape=uniforms.shape.value;
  const {nodes,influence}=mesh.geometry.attributes,back=new Set();
  for(let i=0;i<position.count;i++){
    if(position.getZ(i)*units>=-18||!/^(Belly|Ribcage|Nape)$/.test(bones[skinIndex.getX(i)].name))continue;
    for(let j=0;j<4;j++)if(influence.getComponent(i,j))back.add(nodes.getComponent(i,j));
  }
  assert.ok(back.size>5);
  assert.equal(bones[defines.TAIL_BONE].name,'Tail');
  let release=0;
  for(let dir=0;dir<8;dir++)for(const pitch of [-30,0,15,30,45,60]){
    const row=correct(dir,pitch,[['Idle',0,1]]);
    const rest=shape.slice();
    for(let i=1;i<=fit.clips.idle.count;i++){
      assert.equal(correct(dir,pitch,[['Idle',i/fit.clips.idle.count,1]]),row);
      assert.deepEqual(shape,rest);
      assert.equal(uniforms.tailFollow.value,1);
    }
    for(const cel of [0,fit.clips.run.count-1]){
      correct(dir,pitch,[['Down',0,1,cel]]);
      assert.deepEqual(shape,rest);
      assert.equal(uniforms.tailFollow.value,1);
    }
    correct(dir,pitch,[['Down',.325,1]]);
    assert.ok(Math.abs(uniforms.tailFollow.value-.5)<1e-6);
    correct(dir,pitch,[['Down',1,1]]);
    assert.equal(uniforms.tailFollow.value,0);
    for(const node of back)for(let k=3*node;k<3*node+3;k++)release=Math.max(release,Math.abs(rest[k]-shape[k]));
  }
  assert.ok(release>.001);
});

test('대기 중 머리와 귀, 꼬리 양쪽 관절은 회전하면서 크기를 유지하고 주기 끝에서 이어진다',()=>{
  const model=scene.clone(),mixer=new AnimationMixer(model);
  const idle=animations.find(clip=>clip.name==='Idle');
  const action=mixer.clipAction(idle).setLoop(LoopOnce,1).play();
  action.paused=action.clampWhenFinished=true;
  const joints=['Head','EarL','EarR','Tail','TailTip'].map(name=>model.getObjectByName(name));
  mixer.update(0);
  const start=joints.map(b=>({q:b.quaternion.clone(),s:b.scale.clone(),angle:0}));
  const count=parser.json.extras.fit.clips.idle.count;
  for(let i=1;i<=count;i++){
    action.time=idle.duration*i/count;
    mixer.update(0);
    for(const [j,bone] of joints.entries()){
      const ref=start[j],angle=ref.q.angleTo(bone.quaternion);
      ref.angle=Math.max(ref.angle,angle);
      assert.ok(bone.scale.distanceTo(ref.s)<1e-6,bone.name);
      if(i===count)assert.ok(angle<.001,bone.name);
    }
  }
  for(const {angle} of start)assert.ok(angle>.005);
});

test('대기 중 팔다리는 몸통과 함께 안정되고 뒤에서 양팔 간격이 벌어지지 않는다',async()=>{
  const uniforms={},correct=await shapeControls(parser,mesh,uniforms,{});
  const {nodes,influence}=mesh.geometry.attributes,shape=uniforms.shape.value;
  const arms=new Set(),legs=new Set();
  for(let i=0;i<position.count;i++){
    const name=bones[skinIndex.getX(i)].name;
    const group=/^(Arm|Fore|PawF)/.test(name)?arms:/^(Thigh|Shin|Hock|PawH)/.test(name)?legs:null;
    if(group)for(let j=0;j<4;j++)if(influence.getComponent(i,j))group.add(nodes.getComponent(i,j));
  }
  assert.ok(arms.size&&legs.size);
  const axes=[...arms,...legs].flatMap(n=>[3*n,3*n+1,3*n+2]);
  const count=parser.json.extras.fit.clips.idle.count;
  for(let dir=0;dir<8;dir++)for(const pitch of [-30,0,15,30,45,60]){
    correct(dir,pitch,[['Idle',0,1]]);
    const rest=shape.slice();
    if(dir===4){
      const x=[...arms].map(n=>rest[3*n]);
      assert.ok(Math.max(...x)-Math.min(...x)<1e-6);
    }
    for(let i=0;i<count;i++){
      correct(dir,pitch,[['Idle',(i+.5)/count,1]]);
      for(const k of axes)assert.ok(Math.abs(shape[k]-rest[k])<1e-6);
    }
    correct(dir,pitch,[['Down',0,1]]);
    for(const k of axes)assert.ok(Math.abs(shape[k]-rest[k])<1e-6);
    correct(dir,pitch,[['Walk',.35,1]]);
    assert.equal(uniforms.tailFollow.value,0);
    const stride=shape.slice();
    correct(dir,pitch,[['Idle',.33,.6],['Walk',.35,.4]]);
    assert.equal(uniforms.tailFollow.value,.6);
    for(const k of axes)assert.ok(Math.abs(shape[k]-.6*rest[k]-.4*stride[k])<1e-6);
  }
});

test('세 보폭의 등과 엉덩이 보정은 반복 경계까지 부드럽고 발과 꼬리의 보정은 유지된다',async()=>{
  const {fit,units}=parser.json.extras,uniforms={},defines={};
  const correct=await shapeControls(parser,mesh,uniforms,defines);
  const raw=new Int8Array(await parser.getDependency('bufferView',fit.controls));
  const {nodes,influence}=mesh.geometry.attributes;
  const back=new Set(),rump=new Set(),fixed=new Set(),upper=new Set();
  for(let i=0;i<position.count;i++){
    const name=bones[skinIndex.getX(i)].name,y=position.getY(i)*units;
    const region=/^(Belly|Ribcage|Nape)$/.test(name)&&position.getZ(i)*units< -18?
      (y<33?rump:back):name.startsWith('Thigh')&&y>31?upper:
      y<10||/^(Tail|Head|PawF)/.test(name)?fixed:null;
    if(region)for(let k=0;k<4;k++)if(influence.getComponent(i,k))region.add(nodes.getComponent(i,k));
  }
  const start=defines.HIND_START;
  assert.ok([back,rump,upper,fixed].every(s=>s.size));
  for(const node of upper)assert.ok(node>=start&&node<start+defines.HIND_COUNT);
  for(const name of ['Walk','Run']){
    const clip=fit.clips[name.toLowerCase()],entry=name==='Walk'?0:6;
    const before=[0,0,0],after=[0,0,0];
    for(const [tier,pitch] of [0,30,60,-30].entries())for(let dir=0;dir<8;dir++){
      const first=((tier*fit.frames+clip.offset)*8+dir*clip.count+entry)*fit.count*3;
      const rows=Array.from({length:27},(_,i)=>{
        correct(dir,pitch,[[name,0,1,6+i]]);
        const shape=uniforms.shape.value.slice(),hip=uniforms.hipDelta.value;
        const ref=shape.map((_,k)=>raw[first+(i%26)*fit.count*3+k]/(fit.scale[Math.floor(k/3)]*units*.316));
        for(const node of fixed)for(let k=node*3;k<node*3+3;k++)assert.ok(Math.abs(ref[k]-shape[k])<1e-6);
        for(const node of upper)for(let k=node*3;k<node*3+3;k++)shape[k]+=hip[k-3*start];
        return {shape,ref};
      });
      assert.deepEqual(rows[0].shape,rows[26].shape);
      for(const [part,group] of [back,rump,upper].entries())for(const node of group){
        for(let i=0;i<26;i++)for(let k=node*3;k<node*3+3;k++){
          const a=rows[(i+25)%26],b=rows[i],c=rows[i+1];
          before[part]+=Math.abs(a.ref[k]+c.ref[k]-2*b.ref[k]);
          after[part]+=Math.abs(a.shape[k]+c.shape[k]-2*b.shape[k]);
        }
      }
    }
    for(let part=0;part<3;part++)assert.ok(after[part]>0&&after[part]<.65*before[part],name+' '+part);
  }
  correct(4,30,[['Idle',.5,1]]);
  assert.ok(uniforms.hipDelta.value.every(v=>v===0));
});

test('원본 367장과 8방향, 중간 시점의 3차원 표면과 회전 보정이 유효하다',async()=>{
  const {fit}=parser.json.extras,uniforms={},defines={};
  const correct=await shapeControls(parser,mesh,uniforms,defines);
  assert.equal(fit.clips.walk.count,26);
  assert.ok(fit.clips.walk.phase.every(([clip])=>clip==='Walk'));
  assert.equal(fit.frames-fit.clips.walk.count,367);
  assert.equal(fit.count,defines.CAGE);
  for(const [i,n] of [[fit.controls,3*fit.count],[fit.heading,16]]){
    assert.equal(parser.json.bufferViews[i].byteLength,fit.frames*32*n);
  }
  const signed=new Int8Array(await parser.getDependency('bufferView',fit.controls));
  for(const name of ['atk5','heavy4']){
    const clip=fit.clips[name];
    assert.equal(clip.bladeRange,2);
    const [id,u]=clip.phase[3];
    const start=((fit.frames+clip.offset)*8+4*clip.count+3)*3*fit.count;
    correct(4,30,[[id,u,1,3]]);
    for(let j=0;j<fit.count*3;j++){
      const s=fit.scale[Math.floor(j/3)];
      const expected=signed[start+j]/(s===3?1.5:s);
      assert.ok(Math.abs(uniforms.shape.value[j]*parser.json.extras.units*.316-expected)<.0001);
    }
  }
  const {nodes,influence}=mesh.geometry.attributes;
  for(let i=0;i<nodes.count;i++){
    let sum=0;
    for(let j=0;j<4;j++){
      assert.ok(nodes.getComponent(i,j)<fit.count);
      sum+=influence.getComponent(i,j);
    }
    assert.ok(Math.abs(sum-1)<1e-6);
  }
  for(const {phase} of Object.values(fit.clips))for(const [i,[name,u]] of phase.entries()){
    for(let d=0;d<8;d++)for(const pitch of [-30,0,15,30,45,60]){
      const row=correct(d,pitch,[[name,u,1,i]]);
      assert.ok(row>=35&&row<=84);
      assert.ok(uniforms.shape.value.every(Number.isFinite));
      assert.ok(Number.isFinite(uniforms.heightOffset.value));
      assert.ok(Math.abs(uniforms.basis.value.determinant()-1)<1e-6);
    }
  }
});

test('서로 다른 보행을 섞을 때 발바닥의 지면 관통만 보정하고 체공을 유지한다',()=>{
  const mixer=new AnimationMixer(scene),clearance=pawClearance(scene,mesh);
  const actions=animations.map(c=>{
    const a=mixer.clipAction(c).setLoop(LoopOnce,1).play();
    a.paused=a.clampWhenFinished=true;
    return a;
  });
  let lifted=false,airborne=false;
  try{
    const probes=new Set([.04,.17,.28,.42,.58,.73,.87,...Array.from({length:80},(_,i)=>i/80)]);
    for(const u of probes){
      const layers=[['Walk',u,.5],['Run',u,.5]];
      for(const action of actions){
        const clip=action.getClip();
        action.time=u*clip.duration;
        action.setEffectiveWeight(layers.find(l=>l[0]===clip.name)?.[2]??0);
      }
      mixer.update(0);
      scene.position.y=0;
      scene.position.y=clearance(layers);
      scene.updateMatrixWorld(true);
      for(const side of ['L','R']){
        const [a,b,c]=['Arm','Fore','PawF'].map(part=>scene.getObjectByName(part+side).getWorldPosition(new Vector3()));
        assert.ok(Math.abs((a.distanceTo(b)+b.distanceTo(c))*parser.json.extras.units-31.95)<1e-4);
      }
      let low=Infinity;
      for(let j=0;j<position.count;j++)low=Math.min(low,mesh.getVertexPosition(j,point).applyMatrix4(mesh.matrixWorld).y);
      assert.ok(low>=-1e-5);
      if(scene.position.y>1e-5){lifted=true;assert.ok(low<1e-5)}
      if(low>.005){airborne=true;assert.equal(Math.abs(scene.position.y),0)}
    }
    assert.ok(lifted&&airborne);
  }finally{
    scene.position.y=0;
    mixer.stopAllAction();
    scene.updateMatrixWorld(true);
  }
});
