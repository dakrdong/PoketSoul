import {WebGLRenderer,Vector2} from 'three';
import {tripoField} from '../../src/tripo-field.js';
import {replay,trials} from './replay.mjs';
const query=new URLSearchParams(location.search);
const width=144,height=104;
const signals=m=>[m.p.position.x,m.p.position.z,m.p.height,m.p.step/(2*Math.PI),m.p.stance,m.p.atkT,m.p.roll,m.t];
async function record(){
  document.title='모델 로드';
  const render=new WebGLRenderer({alpha:true});
  const field=await tripoField(render,{ink:{},inkGround:{},inkGrid:{value:new Vector2()}},{toon:true,dots:true,density:0});
  // Queue several full resolution readbacks in order. A single blocking
  // download per batch avoids stalling the GPU on every animation frame.
  const gl=render.getContext(),pbo=gl.createBuffer(),size=width*height;
  const capacity=query.has('single')?1:24;
  const bytes=new Uint8Array(size*4*capacity),words=new Uint32Array(bytes.buffer);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);
  gl.bufferData(gl.PIXEL_PACK_BUFFER,bytes.length,gl.STREAM_READ);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
  document.title='첫 장면';
  const list=(key,defaultList)=>query.has(key)?query.get(key).split(','):defaultList;
  const save='?run='+query.get('run');
  const affected=new Set(list('layers',[]));
  // Always evaluate the controller and the complete joint history. For
  // a partial recheck only read frames using one of the changed layers.
  let exposed=true;
  globalThis.captureLayers=layers=>exposed&&(!affected.size||layers.some(([name])=>affected.has(name)));
  let total=0;
  let jointData;
  globalThis.collect=(mesh,scene,uniforms,layers)=>{
    if(!jointData)return;
    const joints=mesh.skeleton.bones;
    const sample=joints.map(b=>[
      ...b.matrixWorld.elements.slice(12,15),...b.quaternion.toArray()
    ].map(v=>Math.round(v*100000)/100000));
    jointData.names??=joints.map(b=>b.name);
    jointData.trace.push([layers,sample]);
  };
  for(const a of list('views',[1,2,3,0]))for(const b of list('dirs',[2,0,4,1,3,5,6,7])){
    const view=+a,d=+b,pitch=[0,0,30,60][view];
    const rows=[],buffers=[];
    const pending=[];
    function flush(){
      if(!pending.length)return;
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,bytes,0,pending.length*size*4);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
      if(gl.getError()!==gl.NO_ERROR)throw Error('화면 읽기 오류');
      for(const [k,row] of pending.entries()){
        const packed=[];
        for(let j=0;j<size;j++){
          const rgba=words[k*size+j];
          if(rgba>>>24)packed.push(j,rgba);
        }
        if(!packed.length)throw Error('빈 렌더');
        buffers.push(new Uint32Array(packed));
        row[8]=packed.length;
        rows.push(row);
      }
      pending.length=0;
    }
    for(const trial of list('trials',trials)){
      jointData=query.has('joints')||query.has('sideJoints')&&view===1&&d===2?{trace:[]}:null;
      let started=false;
      for(const {i,block,include,clip,index,ref,actor} of replay(trial,field.strides,+query.get('fps')||60)){
        const {state,p,t}=actor;
        state.lowView=view===0;
        const motion=state.motion;
        exposed=include;
        // Each trial starts a new player. Backward time already resets
        // inertia. An artificial gap would shift only the 3D idle phase.
        field(p,t,d,pitch,false,(target,contact)=>{
          if(!include||!globalThis.paint)return;
          const prev=render.getRenderTarget();
          render.setRenderTarget(target);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pbo);
          gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pending.length*size*4);
          gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
          render.setRenderTarget(prev);
          pending.push([trial,i,block,clip,index,motion.clip,motion.index,contact,0,signals(ref),signals(actor)]);
          if(pending.length===capacity)flush();
          started=true;
        },motion.clip,state,null,false);
        if(++total%100===0){document.title='기록 '+total;await new Promise(r=>setTimeout(r,0))}
      }
      if(!started&&!affected.size)throw Error(trial);
      if(jointData){
        const res=await fetch('/save/'+view+'/'+d+'/'+trial+save,{method:'POST',body:JSON.stringify(jointData)});
        if(!res.ok)throw Error('관절 저장');
      }
    }
    flush();
    const header=new TextEncoder().encode(JSON.stringify(rows));
    const result=await fetch('/save/'+view+'/'+d+'/pixels'+save,{method:'POST',body:new Blob([new Uint32Array([header.length]),header,...buffers])});
    if(!result.ok)throw Error('화면 저장 '+result.status);
  }
  gl.deleteBuffer(pbo);
  document.title='완료 '+total;
}
record().catch(e=>{document.title='오류 '+e;console.error(e)});
