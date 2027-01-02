import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene,Vector3} from 'three';
import {clashCamera} from '../src/clash-camera.js';
import {clashField} from '../src/clash-field.js';
import {BeamClash,cutSeconds,pushSeconds} from '../src/beam-clash.js';
import {soleSpans} from '../src/sole-contact.js';

function duel(giant,aspect=16/9,range=giant?8:6){
  const hero={position:new Vector3(.25,0,.17),yaw:1.94};
  const boss={position:hero.position.clone().addScaledVector(
    new Vector3(Math.sin(hero.yaw),0,Math.cos(hero.yaw)),range),yaw:hero.yaw+Math.PI};
  const cam=new PerspectiveCamera(35,aspect,.08,155);
  const lens=clashCamera(cam);
  const c=new BeamClash();
  c.giant=giant;c.active=true;
  function sample(t){
    c.age=t;
    const s=lens.sample(c,hero,boss,1/24);
    lens.place(cam);
    return s;
  }
  return {sample,lens,cam,hero,boss,c};
}

test('두 실제 근접 카메라에서 전장으로 펼치고 5초 동안 연타와 회전을 함께 받는다',()=>{
  for(const giant of [false,true])for(const aspect of [16/9,390/844]){
    const {sample,lens,cam,hero,boss,c}=duel(giant,aspect);
    const before=[hero.position.clone(),boss.position.clone()];
    const a=sample(.32);
    assert(a.close&&a.split.left!==a.split.right);
    // Portrait framing backs away from the face. Check the actual projection.
    const cheek=hero.position.clone().add(new Vector3(.09,.59,0)).project(a.split.left);
    const mouth=a.b.clone().project(a.split.right);
    assert(cheek.x<0&&cheek.x>-.93&&cheek.y<0&&cheek.y>-.87);
    // The mouth can reach over the vertical halfway line, but must stay
    // above the diagonal split, clear of the letterbox and inside the frame.
    const axis=a.split.axis;
    assert(Math.abs(mouth.x)<.93&&mouth.y+axis.x*mouth.x>.10&&mouth.y<.85);
    const charge=a.a.clone().project(a.split.left);
    assert(Math.abs(charge.x)<.93&&charge.y+axis.x*charge.x<-.10&&charge.y>-.85);
    assert(sample(cutSeconds-.2).split.peel>0);
    const start=sample(cutSeconds);
    assert.equal(start.split,null);
    const yaw=start.az;
    let high=0,low=1;
    for(let i=0;i<120;i++){
      lens.turn(-14,Math.sin(i/19)*7);
      if(i%4===0)assert(c.tap());
      const s=sample(cutSeconds+i/24),p=s.focus.clone().project(cam);
      assert(Math.hypot(p.x,p.y)<1e-5&&Math.abs(p.z)<1);
      high=Math.max(high,s.pitch);low=Math.min(low,s.pitch);
      for(const end of [s.a,s.b]){
        const v=end.clone().project(cam);
        assert(Math.abs(v.x)<1&&Math.abs(v.y)<1);
      }
    }
    assert(start.az-yaw>2*Math.PI&&high-low>.4);
    assert.equal(c.taps,30);
    assert.deepEqual([hero.position,boss.position],before);
  }
});

test('실제 외곽 거리에서도 피카츄는 좌하단, 거북왕은 우상단이고 세로 화면은 바닥 위다',()=>{
  for(const giant of [false,true])for(const aspect of [16/9,4/3,1,390/844]){
    for(const delta of [-1.32,0,1.32]){
      const {sample,cam,hero,boss,c,lens}=duel(giant,aspect,(giant?17.05:8.4)+delta);
      for(let i=0;i<120;i++){
        c.taps=Math.floor(i/4);
        sample(cutSeconds+i/24);
        const p=hero.position.clone().project(cam);
        const b=boss.position.clone().add(new Vector3(0,giant?5.71:2.98,0)).project(cam);
        assert.ok(cam.position.y>.23);
        assert.ok(p.x<0&&p.x>-.94&&p.y<0&&p.y>-.96);
        assert.ok(b.x>0&&b.x<.95&&b.y>0&&b.y<.89);
        if(aspect===16/9){
          const top=hero.position.clone().add(new Vector3(0,1,0)).project(cam);
          assert.ok((top.y-p.y)*.5>.245);
        }
      }
      for(let i=0;i<120;i++){
        lens.turn(-14,-6);sample(cutSeconds+i/24);
        assert.ok(cam.position.y>.23);
      }
    }
  }
});

test('광선과 불꽃은 월드에서 깊이 검사하며 승패가 난 쪽에서 소멸한다',()=>{
  for(const won of [true,false]){
    const {sample,c}=duel(true);
    const scene=new Scene(),effects=clashField(scene,false);
    for(let i=0;i<176;i++){
      const s=sample(i/24);
      if(i%3===0&&won)c.tap();
      effects.update(c,s,{});
      scene.traverse(node=>{
        if(node.material)assert(node.material.depthTest);
        if(node.isInstancedMesh)assert(node.count<=node.instanceMatrix.count);
      });
      if(c.age>cutSeconds+pushSeconds+.4)assert(s.focus.distanceTo(won?s.b:s.a)<.002);
    }
    effects.update(c,null,{});
    assert(scene.children.every(x=>!x.visible));
  }
});

test('두 발의 위치를 따로 잡고 공중에 뜬 그림과 한 점 잡음은 제외한다',()=>{
  const w=32,h=24,data=new Uint8Array(w*h*4);
  for(const x of [1,7,8,9,19,20,21,22])data[4*(w*20+x)+3]=255;
  assert.deepEqual(soleSpans(data,w,h,20),[
    {x:5,width:4,bottom:21},{x:-7.5,width:3,bottom:21}
  ]);
  assert.equal(soleSpans(data,w,h,24).length,0);
});
