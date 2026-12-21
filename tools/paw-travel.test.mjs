import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {AnimationMixer,Vector3,DataTexture} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {Player,modelStrides} from '../src/movement.js';
import {pawTravel} from '../src/paw-travel.js';
import {support} from '../src/tripo-gait.js';

for(const [tripo,sheetClock] of [[false,false],[true,false],[true,true]])
test((sheetClock?'트리포 원화 보폭':tripo?'트리포':'기본')+' 옆걸음과 후진 접지',async t=>{
  const bytes=await readFile('models/pikachu-'+(tripo?'tripo-v2-motion':'field')+'.glb');
  const {scene,animations,parser}=await new GLTFLoader().register(()=>({
    name:'test-texture',async loadTexture(){return new DataTexture()}
  })).parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  const mixer=new AnimationMixer(scene),paws=pawTravel(scene,tripo);
  const strides=tripo?{...parser.json.extras.strides,sheetClock,sideWalk:sheetClock?.72:.27}:modelStrides;
  const pixelRatio=(tripo?.316*143:56)*2*6.32*Math.tan(35*Math.PI/360)/180;
  let after=0;
  for(const run of [false,true]){
    const name=run?'Run':'Walk',clip=animations.find(c=>c.name===name);
    const action=mixer.clipAction(clip).play();
    action.paused=true;
    const cases=[['KeyA'],['KeyD'],['KeyS'],['KeyA','KeyS'],['KeyD','KeyW']];
    if(sheetClock)cases.push(['KeyW'],['KeyA','KeyW'],['KeyD','KeyS']);
    for(const codes of cases){
      const keys=new Set(codes);
      if(run)keys.add('ShiftLeft');
      const p=new Player(strides,{strafe:true});
      p.advance(.01,keys,0);
      for(const left of [true,false])for(const front of [true,false]){
        const id=(tripo?(front?'PawF':'PawH'):(front?'Paw':'Foot'))+(left?'L':'R');
        const paw=scene.getObjectByName(id);
        const start=sheetClock?support(run,front,left)[0]:tripo?(run?(front?.706:.023)+(left?0:.033):(front?.205:0)+(left?0:.5)):
          (run?(front?(left?.46:.53):(left?0:.05)):(front?(left?0:.5):(left?.54:.04)));
        const reverse=keys.has('KeyS');
        const span=sheetClock?support(run,front,left)[1]-.08:run?.12:tripo?.42:.18;
        p.step=(start+.04+(reverse?span:0))*2*Math.PI;
        const dt=span*p.gaitStride/p.velocity.length()/6;
        let initial;
        const world=()=>paw.getWorldPosition(new Vector3()).setY(0).multiplyScalar(-pixelRatio).add(p.position);
        for(let i=0;i<=6;i++){
          if(i)p.advance(dt,keys,0);
          const u=p.step/(2*Math.PI)%1;
          action.time=clip.duration*u;
          mixer.update(0);
          paws.apply(p,[[name,u,1]]);
          if(sheetClock&&front){
            for(const [joint,length] of [[paw,15.15],[paw.parent,16.8]]){
              const a=joint.getWorldPosition(new Vector3()),b=joint.parent.getWorldPosition(new Vector3());
              assert.ok(Math.abs(a.distanceTo(b)*143-length)<.001,joint.name+' length');
            }
          }
          const pos=world();
          initial??=pos;
          after=Math.max(after,pos.distanceTo(initial));
          paws.restore();
          assert.ok(pos.distanceTo(initial)<.001,id+' '+codes+' '+name+' '+pos.distanceTo(initial));
        }
      }
    }
    action.stop();
  }
  t.diagnostic('발 관절 최대 수평 변위 '+after.toFixed(5));
});
