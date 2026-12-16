import * as T from 'three';
import {seedRandom} from './meadow.js';

export function particles(scene) {
  const rand=seedRandom(741),box=new T.BoxGeometry(1,1,1);
  // 맵 전체의 꽃가루, 발먼지, 전기 불꽃을 인스턴스 한 묶음으로 그린다.
  const mat=new T.ShaderMaterial({
    vertexShader:`varying vec3 c;
      void main(){
        c=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 c; void main(){gl_FragColor=vec4(c,1.);}`
  });
  const cubes=new T.InstancedMesh(box,mat,256);
  cubes.frustumCulled=false;
  const dummy=new T.Object3D(), col=new T.Color(),up=new T.Vector3(0,1,0);
  const yellow=col.setHex(0xffd21d).convertLinearToSRGB().clone(), white=new T.Color(1,1,.88);
  const dust=new T.Color(.97,.884,.552);
  const motes=Array.from({length:86},()=>({x:rand()*27-13.5,y:rand()*2.2,z:rand()*27-13.5,phase:rand()*6.28}));
  const puffs=[];
  let lastStep=-1;
  function speck(p,r,color,end=null) {
    const i=cubes.count++;
    if(end) {
      const diff=end.clone().sub(p);
      dummy.scale.set(r,diff.length()+r*.6,r);
      dummy.position.copy(p).lerp(end,.5);
      dummy.quaternion.setFromUnitVectors(up,diff.normalize());
    } else {
      dummy.rotation.set(.1,.3,r*19);
      dummy.scale.setScalar(r);
      dummy.position.copy(p);
    }
    dummy.updateMatrix();
    cubes.setMatrixAt(i,dummy.matrix);
    cubes.setColorAt(i,color);
  }
  scene.add(cubes);
  const v=new T.Vector3(),projected=new T.Vector3();
  return function(t,dt,player,camera){
    cubes.count=0;
    for(const m of motes){
      const r=.019*Math.max(0,Math.sin(m.phase+t*1.4));
      if(r<=.007) continue;
      v.set(m.x+.44*Math.sin(.55*t+m.phase),m.y+.17*Math.sin(t+m.phase),m.z);
      projected.copy(v).project(camera);
      if(Math.abs(projected.x)>.53/camera.aspect && projected.z<1) speck(v,r,white);
    }
    const cur=player.roll?Math.floor(10*player.roll)+500:Math.floor(player.step/Math.PI);
    if((player.speed>.45||player.roll) && cur!==lastStep){
      for(let j=0;j<3;j++) puffs.push({p:player.position.clone().add(v.set(rand()*.46-.23,.076,rand()*.4-.2)),vy:.34+rand()*.52,r:.052+.053*rand(),age:0});
      lastStep=cur;
    }
    for(let i=puffs.length-1;i>=0;i--){
      const f=puffs[i];
      f.age+=dt;
      if(f.age>.34) {puffs.splice(i,1);continue;}
      f.p.y+=(f.vy-f.age*1.7)*dt;
      speck(f.p,f.r*(1-f.age/.34),dust);
    }
    const s=player.spark;
    cubes.instanceMatrix.needsUpdate=true;
    cubes.instanceColor.needsUpdate=true;
    if(!s) return;
    const power=Math.sin(Math.PI*s);
    const noise=seedRandom(Math.floor(s*17)*109);
    // 번개는 얼굴 바깥쪽에서 갈라져 시점이 달라져도 눈을 가리지 않는다.
    const at=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(camera.quaternion)
      .add(player.position).add(new T.Vector3(0,1.085,0));
    for(let j=0;j<7;j++){
      const angle=j*2*Math.PI/7+.16+.25*s+.22*noise();
      const x=Math.cos(angle),y=Math.sin(angle);
      const spread=(.76+.62*noise())*power;
      const distance=.50+.27*Math.abs(y);
      let start=at(x*distance,y*distance,-.31);
      for(let k=1;k<=6;k++){
        const r=distance+spread*k/6;
        const side=(k%2?1:-1)*(.027+noise()*.125);
        const end=at(x*r-y*side,y*r+x*side,-.27+.33*noise());
        speck(start,(.071-k*.008)*power,yellow,end);
        const a=start.clone().addScaledVector(camera.getWorldDirection(v),-.035);
        const b=end.clone().addScaledVector(v,-.035);
        speck(a,(.035-k*.004)*power,white,b);
        if(k===3 || k===4) {
          const branch=at(x*(r+.12)-y*side*3,y*(r+.12)+x*side*3,-.2);
          speck(end,.019*power,white,branch);
        }
        start=end;
      }
      for(let k=0;k<3;k++){
        const p=at(x*(distance+spread+.36*noise()),y*(distance+spread+.36*noise()),-.2);
        speck(p,.043*power,white);
      }
    }
  };
}
