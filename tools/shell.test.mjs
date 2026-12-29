import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {Player} from '../src/movement.js';
import {Blastoise,shellFraming} from '../src/boss.js';
import {connects} from '../src/combat.js';
import {blastoiseScore,compileScore,PatternClock} from '../src/boss-patterns.js';
import {returnDamage,slideLength} from '../src/water-cannon.js';
import {punchOffset,shellAnchor,shellArt,shellFrame} from '../src/shell-motion.js';
import {frames} from './autosprite/shell-action.mjs';
import {shellPose} from './autosprite/companion-shell.mjs';

const none=new Set();
const score=compileScore(blastoiseScore);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const pivot=w=>shellAnchor(w.boss.position.clone(),w);
function setup(gap=2.5){
  const p=new Player(undefined,{strafe:true,faceSprint:true});
  const boss=new Blastoise(p.position);
  boss.position.set(0,0,-gap);
  p.combat.targets.push(boss);
  p.lockTarget=boss;
  const w=boss.water;
  w.clock.openWithShell=true;
  let t=0;
  function until(end){
    while(end-t>1e-9){
      const step=Math.min(1/60,end-t);
      p.advance(step,none,0);
      t+=step;
    }
  }
  return {p,boss,w,until};
}

test('일반 물대포 후 3.2m 이내면 잽과 회전을 교대로 넣고 다음 물대포 박자를 보존한다',()=>{
  for(const gap of [1.5,3.2,3.201,9]){
    const c=new PatternClock(score),events=[];
    const emit=(event,m)=>{if(event==='tell')events.push(m.id);};
    c.advance(1,emit,6);
    c.advance(4,emit,gap);
    const id=gap<=3.2?'boxing':gap>=9?'barrage':'twin';
    assert.deepEqual(events,['twin',id]);
    if(id==='boxing'){
      c.advance(c.move.next,emit,1.5);
      assert.equal(c.move.id,'twin');
      assert.equal(c.index,1);
      c.advance(4,emit,1.5);
      assert.equal(c.move.id,'shell');
      c.advance(c.move.next,emit,1.5);
      assert.equal(c.move.id,'drawback');
      assert.equal(c.index,2);
    }
  }
});

test('프레임 길이에 관계없이 오른손 한 번, 회전당 한 번, 착지 한 번만 판정',()=>{
  for(const hz of [1,10,30,60,144]){
    const c=new PatternClock(score),marks=[];
    c.openWithShell=true;
    for(let i=0;i<10*hz;i++)c.advance(1/hz,(e,m,i)=>{
      if(i!=null)marks.push([e,c.time,i]);
    },2);
    assert.deepEqual(marks,[['impact',1,0],['whirl',2.25,1],['whirl',3,2],['crash',8.5,3]]);
  }
  for(const change of [{turn:1},{contact:1.5},{apex:8},{lock:10},{lock:11.5},{crash:14}]){
    const edit=structuredClone(blastoiseScore);
    Object.assign(edit.moves.shell.shell,change);
    assert.throws(()=>compileScore(edit));
  }
});

test('손을 따라 왼쪽으로 미끄러져 감속하고 그 자리에서 두 바퀴 돈 뒤 수직으로 이륙한다',()=>{
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/4])for(const hz of [1,24,60,144]){
    const {p,boss,w}=setup();
    const s=Math.sin(yaw),c=Math.cos(yaw);
    boss.position.set(-2.5*s,0,-2.5*c);
    const start=boss.position.clone();
    w.advance(p,2);
    assert.ok(start.equals(boss.position));
    const span=w.shell.settle-w.clock.move.impact;
    w.advance(p,span/2);
    assert.ok(w.slide>slideLength*.5&&w.slide<slideLength);
    for(let i=0;i<2*hz;i++)w.advance(p,1/hz);
    near(w.slide,slideLength);
    near(boss.position.x,start.x+c*slideLength);
    near(boss.position.z,start.z-s*slideLength);
    while(w.clock.time<w.shell.crash-1e-9)w.advance(p,Math.min(1/hz,w.shell.crash-w.clock.time));
    near(w.origin.x,start.x+c*slideLength);
    near(w.origin.z,start.z-s*slideLength);
    near(pivot(w).distanceTo(p.position),0);
    assert.ok(boss.position.equals(w.end));
    assert.equal(w.contacts.length,4);
  }
});

test('오른손과 포신이 휘두르기부터 뒤집혀 몸을 접을 때까지 방향을 되돌리지 않는다',()=>{
  let hand,body,total=0;
  const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
  for(const [i,t] of shellArt.at.entries()){
    if(t<800||t>2040)continue;
    const [l,r,,,fist]=shellArt.tips[i];
    const a=Math.atan2(fist[0],fist[2]),b=Math.atan2(l[2]-r[2],r[0]-l[0]);
    if(hand!=null&&t<=1620)assert.ok(delta(hand,a)>0,'오른손 '+t);
    if(body!=null){
      const step=delta(body,b);
      assert.ok(step>0&&step<Math.PI/4,'포신 '+t);
      if(t<=2000)total+=step;
    }
    hand=a;
    body=b;
  }
  assert.ok(total>2*Math.PI);
});

test('넘어지는 경로에 피카츄가 들어오면 밀지 않고 멈추며, 마비로 취소해도 출발점으로 튀지 않는다',()=>{
  const {p,boss,w,until}=setup();
  p.combat.energy=40;
  until(1.4);p.startGuard(0);
  until(2);
  p.position.copy(boss.position).x+=2;
  const at=p.position.clone();
  until(2.9);
  near(w.slide,.5);
  near(boss.position.distanceTo(p.position),boss.clearance);
  assert.ok(p.position.equals(at));
  const cancel=setup();
  cancel.until(2.25);
  const during=cancel.boss.position.clone();
  assert.ok(cancel.w.slide>0);
  cancel.boss.stun=2;
  cancel.until(3);
  assert.ok(during.equals(cancel.boss.position));
  near(cancel.w.slide,0);
});

test('회전은 24개 각도를 두 번 순서대로 지나고 발차기 전에 원래 방향으로 돌아온다',()=>{
  const {w,until}=setup();
  until(3);
  const {spin,turn}=w.shell;
  for(let d=0;d<8;d++){
    for(let k=0;k<=48;k++){
      w.clock.time=spin+turn*k/24;
      const {index,dir}=shellFrame(w,d);
      const angle=dir*3+index-shellArt.at.indexOf(spin*1000);
      assert.equal(angle,(d*3+k)%24);
    }
  }
});

test('첫 세 타만 패링 가능하고 마지막 내려찍기는 배리어와 패링을 모두 무시한다',()=>{
  for(const mode of ['guard','tail','block']){
    const {p,w,boss,until}=setup(1.5);
    if(mode!=='tail')p.combat.energy=50;
    if(mode==='block'){until(1.2);p.startGuard(0);}
    for(const [i,t] of [2,3.25,4,9.5].entries()){
      if(mode!=='block'){
        until(t-.221);
        assert.equal(w.incoming(p),false);
        until(t-.21);
        assert.ok(w.incoming(p));
        if(i===3)assert.equal(w.parryLead(p),null);
        if(mode==='tail')assert.equal(p.attemptParry(),i!==3);
        else p.startGuard(0);
        assert.equal(w.incoming(p),i===3);
      }
      until(t+.04);
      assert.equal(w.contacts[i],i===3?'hit':mode==='block'?'block':'parry');
      if(mode==='block'&&i===3){
        assert.ok(!p.guarding&&p.hit);
        near(p.stamina,40.4);
      }
      if(mode==='guard')p.endGuard();
    }
    until(10.25);
    assert.equal(boss.totalDamage,mode==='block'?0:returnDamage*3);
    if(mode==='tail')near(p.combat.energy,30);
  }
});

test('휘두르기 뒤쪽은 안전하고 회전은 전방위다. 일찍 구르거나 범위 밖으로 나가면 피할 수 있다',()=>{
  const {p,w,until}=setup();
  until(1.73);
  p.position.z=-4.5;
  until(2);
  assert.equal(w.outcome,'miss');
  until(3.25);
  assert.equal(w.outcome,'hit');
  p.position.z=-8;
  until(9);
  assert.ok(w.aim.equals(p.position));
  p.position.z=-2;
  until(9.5);
  assert.deepEqual(w.contacts,['miss','hit','miss','miss']);
  const back=setup(1.5);
  back.until(1.7);
  back.p.dodge(new Set(['KeyD']),0);
  back.until(2);
  assert.equal(back.w.outcome,'evade');
});

test('상승 중에는 조준점만 피카츄를 따라가고 착지 0.5초 전부터 같은 직선을 따라 가속한다',()=>{
  for(const hz of [1,10,30,60,144]){
    const {p,boss,w,until}=setup();
    until(7.5);
    const takeoff=boss.position.clone(),start=p.position.clone();
    const right=new Set(['KeyD']);
    // Cross the lock beat without ending a frame on it.
    let previous=0;
    for(let i=0;i<hz;i++){
      p.advance(1/hz,right,0);
      assert.ok(boss.position.equals(takeoff));
      assert.ok(w.height>previous);
      previous=w.height;
    }
    assert.ok(w.height>0&&w.height<4.2);
    assert.ok(w.aim.equals(p.position));
    assert.equal(boss.clearance,0);
    p.advance(.25,none,0);
    assert.ok(w.aim.equals(p.position));
    p.advance(.18,right,0);
    assert.equal(w.clock.phase,'rise');
    assert.ok(boss.position.equals(takeoff));
    assert.ok(w.height>previous&&w.height<4.2);
    p.advance(.18,right,0);
    assert.equal(w.clock.phase,'dive');
    const mark=w.aim.clone();
    near(mark.x,start.x+1.25*2.55*.7);
    near(mark.z,start.z);
    assert.ok(mark.x<p.position.x);
    const bearing=Math.atan2(mark.x-takeoff.x,mark.z-takeoff.z);
    for(const elapsed of [.11,.25,.39]){
      if(elapsed>.11)p.advance(.14,right,0);
      const progress=(elapsed/.5)**2;
      near(w.height,4.2*(1-progress));
      near(pivot(w).x,takeoff.x+(mark.x-takeoff.x)*progress);
      near(pivot(w).z,takeoff.z+(mark.z-takeoff.z)*progress);
      near(boss.position.distanceTo(takeoff),w.end.distanceTo(takeoff)*progress);
      near(boss.yaw,bearing);
      assert.ok(w.aim.equals(mark));
    }
    p.advance(.11,right,0);
    near(w.clock.time,w.shell.crash);
    near(pivot(w).distanceTo(mark),0);
    assert.ok(boss.position.equals(w.end)&&w.aim.equals(mark));
    assert.equal(w.outcome,'hit');
    assert.equal(w.contacts.length,4);
  }
});

test('정점에서 고정한 피카츄 방향으로만 급강하하며 바로 아래에 있어도 방향이 튀지 않는다',()=>{
  for(const [x,z] of [[4,2],[-3,4],[2,-5],[-2,-4],[0,0]]){
    const {p,boss,w,until}=setup();
    until(7.5);
    const pad=boss.position.clone(),yaw=boss.yaw;
    p.position.set(pad.x+x,0,pad.z+z);
    until(9);
    assert.ok(boss.position.equals(pad));
    const mark=p.position.clone();
    near(boss.yaw,x||z?Math.atan2(x,z):yaw);
    p.position.x+=5;
    until(9.25);
    near(w.height,3.15);
    near(pivot(w).x,pad.x+x/4);
    near(pivot(w).z,pad.z+z/4);
    until(9.5);
    near(pivot(w).distanceTo(mark),0);
    assert.equal(w.outcome,'miss');
  }
});

test('착지 0.5초 전 원이 고정되는 순간부터 구르기와 백스텝으로 급강하를 피한다',()=>{
  for(const keys of [['KeyA'],['KeyD'],['KeyW'],['KeyS'],[],['ShiftLeft','KeyD']]){
    for(const delay of [0,1/60,.2,.49]){
      const {p,w,until}=setup();
      p.mortal=true;
      until(9);
      near(w.clock.time,w.shell.lock);
      near(w.shell.crash-w.shell.lock,.5);
      const mark=w.aim.clone(),hp=p.hp;
      until(9+delay);
      p.dodge(new Set(keys),0);
      assert.ok(p.roll);
      until(9.5);
      assert.ok(w.aim.equals(mark));
      assert.equal(w.outcome,'evade',JSON.stringify({keys,delay}));
      assert.equal(p.hp,hp);
      assert.equal(w.contacts.length,4);
    }
  }
});

test('고정 전 회피나 지쳐서 나가지 않은 회피는 급강하를 무효화하지 않는다',()=>{
  for(const early of [true,false]){
    const {p,w,until}=setup();
    until(early?9-1/60:9);
    if(!early)p.exhausted=1;
    const hp=p.hp;
    p.dodge(new Set(['KeyA']),0);
    assert.equal(!!p.roll,early);
    until(9.5);
    assert.equal(w.outcome,'hit');
    assert.equal(hp-p.hp,36);
  }
});

test('고정된 지점에 서 있으면 맞고, 0.3초 남았을 때 옆구르기로 피하면 착지점이 따라오지 않는다',()=>{
  for(const roll of [false,true]){
    const {p,boss,w,until}=setup();
    until(9);
    const mark=p.position.clone();
    until(9.2);
    if(roll)p.dodge(new Set(['KeyD']),0);
    until(9.5);
    near(pivot(w).distanceTo(mark),0);
    assert.equal(w.outcome,roll?'evade':'hit');
    if(roll)assert.ok(p.roll&&p.position.x>mark.x+1.5);
    until(9.75);
    assert.ok(p.position.distanceTo(boss.position)>=boss.clearance-1e-8);
    if(!roll)near(p.position.distanceTo(mark),0);
  }
});

test('이륙과 착지에서 지면 높이가 이어지며 공중 근접 공격과 취소 뒤 남은 타격을 차단한다',()=>{
  const {p,w,boss,until}=setup(1.5);
  p.combat.energy=50;
  until(1.1);p.startGuard(0);
  until(7.5);near(w.height,0);
  // Measure reach from the boss at each end of its flight.
  const probe={position:boss.position.clone(),yaw:Math.PI,atk:'atk1'};
  probe.position.z+=boss.clearance;
  assert.ok(connects(probe,boss));
  until(9);near(w.height,4.2);
  probe.position.copy(boss.position).z+=1.5;
  assert.ok(!connects(probe,boss));
  until(9.5);near(w.height,0);
  probe.position.copy(boss.position).z+=1.5;
  assert.ok(connects(probe,boss));
  const cancel=setup();
  cancel.until(8.1);
  assert.ok(cancel.w.height>0);
  cancel.boss.stun=5;
  cancel.until(9.8);
  assert.equal(cancel.w.height,0);
  assert.equal(cancel.w.contacts.length,0);
  assert.equal(cancel.w.clock.phase,'idle');
});

test('첫 휘두르기부터 급강하까지 팔과 등껍질의 길이를 유지하고 몸을 돌린다',()=>{
  // Sample the shoulder, elbow, fist and four points across the shell in
  // the actual skinning pass. Isolate rotation from the earlier retraction.
  const xyz=[-49,107,30, -62,94.5,49, -75,82,68,
    -36,119,-18, 36,119,-18, 0,49,-21, 0,144,-20];
  const probe={xyz,n:xyz,st:new Float32Array(14),weights:new Float32Array(28),
    tex:{width:1,height:1,data:new Uint8Array(4)}};
  const distance=(p,i,j)=>Math.hypot(...[0,1,2].map(k=>p[i*3+k]-p[j*3+k]));
  for(const frame of frames.filter(f=>f.stance)){
    const [posed]=shellPose([probe],{...frame,tuck:0},1);
    for(const [i,j] of [[0,1],[1,2],[3,4],[3,5],[3,6],[4,5],[4,6],[5,6]]){
      assert.ok(Math.abs(distance(posed.xyz,i,j)-distance(xyz,i,j))<.001,
        '관절 또는 몸통 길이 변화 '+[frame.at,i,j]);
    }
  }
  // The barrel roots follow the chest independently of the muzzle hinges.
  const tilt=t=>{
    const [,,right,left]=shellArt.tips[shellArt.at.indexOf(t)];
    return [right[1]-left[1],right[2]-left[2]];
  };
  const wind=tilt(5440),hit=tilt(5750);
  assert.ok(wind[0]>50&&wind[1]<-20);
  assert.ok(hit[0]<-50&&hit[1]>15);
});

test('오른주먹을 위에서 아래로 찍고 팔과 무릎이 굽혀지는 동안 32개 시점에서 접지점을 지킨다',()=>{
  const {w,boss,until}=setup();
  const tips=t=>shellArt.tips[shellArt.at.indexOf(t)];
  let height=Infinity;
  for(const t of [5440,5520,5600,5670,5720,5750]){
    until(1+2.75+t/1000);
    const [right,left,,,hand]=tips(t);
    if(t>=5600)assert.ok(right[1]<left[1]&&right[2]>left[2]);
    // At 5720 the wrist is already extended, but the body is still airborne.
    const worldHeight=hand[1]+w.height*45;
    assert.ok(hand[0]<0&&worldHeight<height,'오른주먹 하강 '+t);
    height=worldHeight;
  }
  const stop=boss.position.clone(),mark=w.aim.clone();
  near(stop.distanceTo(mark),Math.hypot(36,58)/45);
  assert.ok(tips(5440)[4][1]>130&&height<15);
  assert.ok(tips(5750)[4][2]-tips(5970)[4][2]>30);
  for(let frame=0;frame<=37;frame++){
    until(9.5+frame/60);
    near(pivot(w).distanceTo(mark),0);
    near(shellFraming(w,true),1);
    assert.ok(boss.position.equals(stop));
    for(let dir=0;dir<8;dir++){
      const pose=shellFrame(w,dir),a=dir*Math.PI/4;
      const [x,y,z]=shellArt.tips[pose.index][4];
      near(y,tips(5750)[4][1]);
      for(const [pitch,degrees] of shellArt.angles.entries()){
        const offset=punchOffset(w,pose,pitch);
        near(offset.x+x*Math.cos(a)+z*Math.sin(a),0);
        near(offset.y+(z*Math.cos(a)-x*Math.sin(a))*Math.sin(Math.max(0,degrees)*Math.PI/180),0);
      }
    }
  }
  until(10.45);
  assert.ok(shellFraming(w,true)>0&&shellFraming(w,true)<1);
  assert.ok(boss.position.equals(stop));
  near(pivot(w).distanceTo(stop),0);
  assert.deepEqual(punchOffset(w,shellFrame(w,2),1),{x:0,y:0});
  until(10.65);
  near(shellFraming(w,true),0);
});

test('60개 자세의 8방향과 네 고도에서 잘림·빈 칸·포신 및 착지 기준점을 검사한다',()=>{
  const {cols,rows,angles,at,tips,insets}=shellArt;
  assert.equal(at.length,60);
  assert.equal(tips.length,at.length);
  assert.ok(at.every((t,i)=>!i||t>at[i-1]));
  assert.ok(tips[at.indexOf(600)][4][0]<-70);
  assert.ok(tips[at.indexOf(1060)][4][0]>70);
  for(const t of [4250,4380,4780]){
    const [l,r,a,b]=tips[at.indexOf(t)];
    assert.ok(l[1]<a[1]-30&&r[1]<b[1]-30);
  }
  for(const [pitch,angle] of angles.entries())for(const page of [0,1]){
    const src=readFileSync('sprites/companion/tripo/shell'+page+'_'+angle+'.png');
    const {data,width,height}=PNG.sync.read(src);
    assert.deepEqual([width,height],[cols*256,rows*264]);
    assert.ok(width<=4096&&height<=4096);
    for(let k=0;k<cols*rows;k++){
      const i=(page*cols*rows+k)>>3;
      const start=k%cols*256+Math.floor(k/cols)*264*width;
      let bottom=0,area=0,heel=0,knuckle=0;
      const punch=angle===0&&k%4===2&&at[i]>=5720&&at[i]<=6170;
      for(let y=0;y<264;y++)for(let x=0;x<256;x++){
        if(!data[(start+y*width+x)*4+3])continue;
        if(!x||!y||x===255||y===263)assert.fail('잘림 '+[angle,i,k%8]);
        area++;
        bottom=y;
        if(punch){
          const forward=(x-128)*(k%8===2?1:-1);
          if(forward<30)heel=y;
          if(forward>tips[i][4][2]-20)knuckle=y;
        }
      }
      if(punch){
        assert.equal(knuckle,bottom,'주먹부터 접지');
        const gap=bottom-heel;
        const [min,max]=at[i]<=5750?[13,32]:at[i]===5800?[7,10]:at[i]===5870?[4,6]:[0,3];
        assert.ok(gap>=min&&gap<=max,'주먹 접지 후 다리 높이 '+[at[i],k%8,gap]);
      }
      assert.ok(area>8500,'빈 칸 '+[angle,i,k%8,area]);
      if(angle===0)assert.ok(Math.abs(bottom-insets[pitch][i]-220)<=2,'접지 '+[i,k%8,bottom]);
    }
  }
});
