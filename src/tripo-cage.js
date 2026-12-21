import {InterleavedBuffer,InterleavedBufferAttribute,MathUtils,Matrix3,Vector3} from 'three';

// Three strides in 26 exposures. Keep the view's mean shape and the
// motion repeated once and twice per stride. The circular, symmetric
// kernel has no delay, including across the last/first exposure.
const exposures=26,runStart=6;
function strideSurface({controls,frames,stride,sites,pelvis,chest,along},clip,begin,run){
  // The gallop needs the full lift and a stronger second harmonic for
  // the quick compression between flight and the first forepaw contact.
  const cycleKernel=Float32Array.from({length:exposures},(_,i)=>{
    const a=2*Math.PI*3*i/exposures;
    return (1+(run?2:1.8)*Math.cos(a)+(run?1:.7)*Math.cos(2*a))/exposures;
  });
  const cache=[],width=sites.length*3;
  return (tier,dir)=>{
    const view=tier*8+dir;
    if(cache[view])return cache[view];
    const first=((tier*frames+clip.offset)*8+dir*clip.count+begin)*stride;
    const delta=new Float32Array(exposures*width);
    const mean=new Float32Array(width);
    for(let k=0;k<width;k++){
      const src=first+3*sites[Math.floor(k/3)]+k%3;
      for(let i=0;i<exposures;i++){
        let value=0;
        for(let j=0;j<exposures;j++)value+=cycleKernel[(i-j+exposures)%exposures]*controls[src+j*stride];
        delta[i*width+k]=value;
        mean[k]+=controls[src+i*stride]/exposures;
      }
    }
    // Retain each point's mean contour. Let the spine carry most of the
    // movement between the hip and shoulder, leaving some local flexion.
    function motion(group,index,axis){
      let v=0;
      for(const site of group){
        const k=site*3+axis;
        v+=delta[index+k]-mean[k];
      }
      return v/group.length;
    }
    for(let i=0;i<exposures;i++)for(let axis=0;axis<3;axis++){
      const index=i*width;
      const hip=motion(pelvis,index,axis),rib=motion(chest,index,axis);
      for(let j=0;j<sites.length;j++){
        const k=3*j+axis,base=controls[first+i*stride+sites[j]*3+axis];
        const shared=mean[k]+MathUtils.lerp(hip,rib,along[j]);
        delta[index+k]=MathUtils.lerp(delta[index+k],shared,run?.58:.62)-base;
      }
    }
    return cache[view]=delta;
  };
}

// Apply offsets to actual 3D vertices after skinning, before shadows and
// camera projection. Only the sparse graph and bone tracks ship at runtime.
export async function shapeControls(parser,mesh,uniforms,defines){
  const {fit,units}=parser.json.extras;
  if(!fit)return ()=>70;
  const {count,clips,frames}=fit;
  const data=async i=>parser.getDependency('bufferView',i);
  const controls=new Int8Array(await data(fit.controls));
  const turns=fit.heading!=null?new Float32Array(await data(fit.heading)):null;
  const heading=new Vector3(),basis=new Matrix3();
  let row;
  uniforms.basis={value:basis};
  uniforms.heightOffset={value:0};
  const weights=new InterleavedBuffer(new Uint8Array(await data(fit.cage)),8);
  mesh.geometry.setAttribute('nodes',new InterleavedBufferAttribute(weights,4,0));
  mesh.geometry.setAttribute('influence',new InterleavedBufferAttribute(weights,4,4,true));
  const result=new Float32Array(count*3);
  uniforms.shape={value:result};
  defines.TAIL_BONE=mesh.skeleton.bones.findIndex(b=>b.name==='Tail');
  uniforms.tailFollow={value:0};
  const face=new Vector3(),temp=new Vector3();
  uniforms.faceShift={value:face};
  const facial=new Set(),back=new Set(),position=mesh.geometry.getAttribute('position');
  const joints=mesh.geometry.getAttribute('skinIndex');
  const torso=mesh.skeleton.bones.map(b=>/^(Belly|Ribcage|Nape)$/.test(b.name));
  const thigh=mesh.skeleton.bones.map(b=>b.name.startsWith('Thigh'));
  const arm=mesh.skeleton.bones.map(b=>/^(Arm|Fore|PawF)/.test(b.name));
  const armNodes=new Set();
  const body=new Set(),hind=new Set();
  const height=new Float32Array(count),samples=new Uint32Array(count);
  for(let i=0;i<position.count;i++){
    const y=position.getY(i)*units;
    const joint=joints.getX(i);
    if(torso[joint]){
      const node=weights.array[i*8];
      height[node]+=y;
      samples[node]++;
      if(y<35)body.add(node);
    }
    if(thigh[joint])for(let j=0;j<4;j++)hind.add(weights.array[i*8+j]);
    if(arm[joint])for(let j=0;j<4;j++)if(weights.array[i*8+4+j])armNodes.add(weights.array[i*8+j]);
    if(y>=94&&y<=120&&position.getZ(i)*units>24)facial.add(weights.array[i*8]);
    if(torso[joint]&&position.getZ(i)*units< -10){
      for(let j=0;j<4;j++)if(weights.array[i*8+4+j])back.add(weights.array[i*8+j]);
    }
  }
  // One fitted shape per idle view. The skeleton already drives breathing,
  // the ear flick and the two tail joints. Re-fitting their silhouettes on
  // every exposure also stretches the skull and the corners of the tail.
  const stride=count*3,rest=new Float32Array(32*stride),idle=clips.idle;
  for(const node of back)body.add(node);
  // Some thigh controls are shared with the soles. Supply a separate
  // delta to the upper thigh; keep the original ankle and pad data.
  const firstHind=Math.min(...hind);
  const hipDelta=new Float32Array((Math.max(...hind)-firstHind+1)*3);
  defines.HIND_START=firstHind;
  defines.HIND_COUNT=hipDelta.length/3;
  uniforms.hipDelta={value:hipDelta};
  const sites=[...body,...hind],pelvis=[],chest=[];
  const along=sites.map((node,i)=>{
    if(hind.has(node))return 0;
    const y=height[node]/Math.max(1,samples[node]);
    if(y<30)pelvis.push(i);
    if(y>=55&&y<=80)chest.push(i);
    return MathUtils.smoothstep(y,26,68);
  });
  const profile={controls,frames,stride,sites,pelvis,chest,along};
  const walkSurface=clips.walk&&strideSurface(profile,clips.walk,0,false);
  const runSurface=strideSurface(profile,clips.run,runStart,true);
  for(let view=0;view<32;view++){
    const first=(Math.floor(view/8)*frames*8+idle.offset*8+view%8*idle.count)*stride;
    for(let k=0;k<stride;k++){
      let sum=0;
      for(let i=0;i<idle.count;i++)sum+=controls[first+i*stride+k];
      rest[view*stride+k]=sum/idle.count;
    }
    // From behind, both arms sit in front of the chest. Keep their
    // spacing from the rig, halfway between the rig and fitted sternum.
    if(view%8===4&&chest.length){
      let center=0;
      for(const j of chest){
        const node=sites[j];
        center+=rest[view*stride+3*node]/(fit.scale?.[node]??8);
      }
      center=.5*center/chest.length;
      for(const node of armNodes)rest[view*stride+3*node]=center*(fit.scale?.[node]??8);
    }
  }
  defines.CAGE=count;
  const factor=Float32Array.from(result,(_,i)=>1/((fit.scale?.[Math.floor(i/3)]??8)*units*.316));
  const diveFactor=Float32Array.from(factor,(s,i)=>fit.scale?.[Math.floor(i/3)]===3?s*2:s);
  function add(tier,dir,clip,i,w,settle,cycle){
    if(!w)return;
    const j=((tier*frames+clip.offset)*8+dir*clip.count+i)*count*3;
    if(turns){
      const k=4*j/(count*3);
      heading.addScaledVector(temp.fromArray(turns,k),w);
      row+=(turns[k+3]-70)*w;
    }
    const weight=clip.bladeRange===2?diveFactor:factor;
    if(settle){
      const start=(tier*8+dir)*stride;
      for(let k=0;k<stride;k++)result[k]+=w*weight[k]*MathUtils.lerp(controls[j+k],rest[start+k],settle);
    }else for(let k=0;k<stride;k++)result[k]+=w*weight[k]*controls[j+k];
    if(cycle){
      const walk=clip===clips.walk;
      const data=(walk?walkSurface:runSurface)(tier,dir);
      let index=(i-(walk?0:runStart))*sites.length*3;
      for(const node of body)for(let k=node*3;k<node*3+3;k++)result[k]+=w*weight[k]*data[index++];
      for(const node of hind)for(let k=node*3;k<node*3+3;k++)hipDelta[k-3*firstHind]+=w*weight[k]*data[index++];
    }
  }
  function push(dir,pitch,clip,f,w,begin=0,end=clip.count,loop=false,settle=clip===idle?1:0){
    const u=loop?begin+MathUtils.euclideanModulo(f-begin,end-begin):MathUtils.clamp(f,begin,end-1);
    const a=Math.floor(u),b=a+1<end?a+1:loop?begin:a,v=u-a;
    const tier=pitch<0?3:pitch/30,h=Math.floor(tier),t=tier-h;
    add(h,dir,clip,a,w*(1-t)*(1-v),settle,loop);
    add(h,dir,clip,b,w*(1-t)*v,settle,loop);
    add(h+1,dir,clip,a,w*t*(1-v),settle,loop);
    add(h+1,dir,clip,b,w*t*v,settle,loop);
  }
  return (dir,pitch,layers)=>{
    result.fill(0);
    hipDelta.fill(0);
    uniforms.tailFollow.value=0;
    heading.set(0,0,0);
    row=70;
    for(const [id,u,w,cel] of layers){
      if(!w)continue;
      const name=id==='heavy5'?'heavy2':id;
      if(name==='Idle'){
        uniforms.tailFollow.value+=w;
        // Keep the crop on one row too. Odd row changes shift the 1.5x
        // grid by half a pixel. The mixer still samples the full cycle.
        push(dir,pitch,idle,0,w);
      }else if(name==='Roll'||name==='RollLow'){
        push(dir,pitch,clips.roll,u*25,w*(name==='RollLow'?.42:1));
      }else if(name==='Walk'||name==='Run'){
        const phase=(u+.89)%1;
        const walking=name==='Walk'&&clips.walk;
        const clip=walking||clips.run,entry=walking?0:runStart;
        const amount=w*(name==='Walk'&&!walking?.35:1);
        if(cel!=null)push(dir,pitch,clip,entry+cel-runStart,amount,entry,entry+exposures,true);
        else for(let j=0;j<3;j++)push(dir,pitch,clip,entry+(phase+j)*exposures/3,amount/3,entry,entry+exposures,true);
      }else if(name==='Down'){
        // Enter and leave the upright stance on the same idle shape.
        const settle=1-MathUtils.smoothstep(u,0,.65);
        uniforms.tailFollow.value+=w*settle;
        push(dir,pitch,clips.run,cel??u*5,w,0,clips.run.count,false,settle);
      }else if(clips[name]){
        const {phase}=clips[name];
        const i=phase.findIndex(a=>a[1]>u);
        const f=i<=0?phase.length-1:i-1+(u-phase[i-1][1])/(phase[i][1]-phase[i-1][1]);
        push(dir,pitch,clips[name],f,w);
      }
    }
    face.set(0,0,0);
    const yaw=heading.x*Math.PI/180,tilt=heading.y*Math.PI/180;
    const c=Math.cos(yaw),s=Math.sin(yaw),h=Math.cos(tilt),v=Math.sin(tilt);
    basis.set(c,s*v,s*h,0,h,-v,-s,c*v,c*h);
    uniforms.heightOffset.value=heading.z/(units*.316);
    for(const id of facial)face.add(temp.fromArray(result,id*3));
    face.multiplyScalar(1/Math.max(1,facial.size));
    return Math.round(row);
  };
}
