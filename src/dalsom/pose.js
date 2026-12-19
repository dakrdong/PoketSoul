// Turn an authored pose into bone rotations: forward kinematics for the body,
// two-bone IK for the legs, then spring lag on the antennae, wing tips and rump.
import {Quaternion,Vector3,Euler,AnimationClip,QuaternionKeyframeTrack,VectorKeyframeTrack} from 'three';
import {bones,legs,springs,pivot} from './rig.js';

const rad=Math.PI/180;
const byName=new Map(bones.map(b=>[b.name,b]));
const offset=new Map(bones.map(b=>{
  const parent=b.parent?byName.get(b.parent).head:[0,0,0];
  return [b.name,new Vector3(b.head[0]-parent[0],b.head[1]-parent[1],b.head[2]-parent[2])];
}));
const posed={Hips:p=>p.hips,Chest:p=>p.chest,Head:p=>p.head,Rump:p=>p.rump,Pom:p=>p.pom,
  WingL:p=>p.wingL,WingL2:p=>p.wingL2,WingR:p=>p.wingR,WingR2:p=>p.wingR2,
  AntL1:p=>p.antL[0],AntL2:p=>p.antL[1],AntL3:p=>p.antL[2],
  AntR1:p=>p.antR[0],AntR2:p=>p.antR[1],AntR3:p=>p.antR[2]};

const foot=()=>({g:[0,0,0],b:[0,0,0],pin:1,toe:0});
// g: ankle offset from its standing spot on the ground. b: offset carried by
// the body. pin blends from the body-carried spot (0) to the ground spot (1).
export const REST={
  root:{p:[0,0,0],r:[0,0,0],s:[1,1,1]},
  hips:[0,0,0],chest:[0,0,0],head:[0,0,0],rump:[0,0,0],pom:[0,0,0],
  wingL:[0,0,0],wingL2:[0,0,0],wingR:[0,0,0],wingR2:[0,0,0],
  antL:[[0,0,0],[0,0,0],[0,0,0]],antR:[[0,0,0],[0,0,0],[0,0,0]],
  FL:foot(),FR:foot(),HL:foot(),HR:foot()
};

// Deep copy of `base` with the leaves named in `change` replaced.
export function pose(base,change={}){
  if(Array.isArray(base))return Array.isArray(change)?change.map((v,i)=>typeof v==='object'?pose(base[i],v):v):base.map(v=>typeof v==='object'?pose(v):v);
  const out={};
  for(const key of Object.keys(base)){
    const v=base[key],c=change[key];
    out[key]=typeof v==='object'?pose(v,c??(Array.isArray(v)?undefined:{})):(c??v);
  }
  return out;
}
export function blend(a,b,t){
  if(typeof a==='number')return a+(b-a)*t;
  if(Array.isArray(a))return a.map((v,i)=>blend(v,b[i],t));
  const out={};
  for(const key of Object.keys(a))out[key]=blend(a[key],b[key],t);
  return out;
}
const turned=([x,y,z])=>[x,-y,-z];
// The same pose seen in a mirror across the creature's centre plane.
export function mirror(p){
  const side=f=>({g:[-f.g[0],f.g[1],f.g[2]],b:[-f.b[0],f.b[1],f.b[2]],pin:f.pin,toe:f.toe});
  return {
    root:{p:[-p.root.p[0],p.root.p[1],p.root.p[2]],r:turned(p.root.r),s:[...p.root.s]},
    hips:turned(p.hips),chest:turned(p.chest),head:turned(p.head),rump:turned(p.rump),pom:turned(p.pom),
    wingL:turned(p.wingR),wingL2:turned(p.wingR2),wingR:turned(p.wingL),wingR2:turned(p.wingL2),
    antL:p.antR.map(turned),antR:p.antL.map(turned),
    FL:side(p.FR),FR:side(p.FL),HL:side(p.HR),HR:side(p.HL)
  };
}

export const ease={
  lin:t=>t,
  in:t=>t*t,
  out:t=>1-(1-t)*(1-t),
  io:t=>t*t*(3-2*t),
  // Leave slowly, arrive at speed: the last drawings before a contact.
  whip:t=>t*t*t,
  // Arrive early and settle: weight caught after a contact.
  snap:t=>1-(1-t)**3,
  back:t=>1+2.2*(t-1)**3+1.2*(t-1)**2,
  hold:()=>0
};
// keys: [time, pose, ease into this key]. Time uses the clip's own unit.
export function keyed(keys){
  return t=>{
    if(t<=keys[0][0])return keys[0][1];
    for(let i=1;i<keys.length;i++){
      if(t>keys[i][0])continue;
      const [t0,a]=keys[i-1],[t1,b,curve='io']=keys[i];
      const f=typeof curve==='function'?curve:ease[curve];
      return blend(a,b,f((t-t0)/(t1-t0)));
    }
    return keys.at(-1)[1];
  };
}

// A clip is shown as held drawings. clip.ms lists how long each one stays up.
export function celStart(clip,index){
  let sum=0,before=0;
  clip.ms.forEach((ms,i)=>{sum+=ms;if(i<index)before+=ms;});
  return before/sum;
}
export function celIndex(clip,progress){
  const total=clip.ms.reduce((n,ms)=>n+ms,0);
  let sum=0;
  for(let i=0;i<clip.ms.length;i++){
    sum+=clip.ms[i];
    if(progress*total<sum-1e-6)return i;
  }
  return clip.ms.length-1;
}

// Controls the studio can offset on one drawing. `move` channels are positions.
export const channels=[
  {key:'root.p',label:'몸 위치',move:true},{key:'root.r',label:'몸 회전'},
  {key:'chest',label:'가슴'},{key:'hips',label:'허리'},{key:'head',label:'머리'},
  {key:'rump',label:'꼬리'},{key:'pom',label:'꼬리 끝'},
  {key:'wingL',label:'왼 날개'},{key:'wingL2',label:'왼 날개 끝'},
  {key:'wingR',label:'오른 날개'},{key:'wingR2',label:'오른 날개 끝'},
  {key:'antL',label:'왼 더듬이'},{key:'antR',label:'오른 더듬이'},
  {key:'FL',label:'왼 앞발',move:true},{key:'FR',label:'오른 앞발',move:true},
  {key:'HL',label:'왼 뒷발',move:true},{key:'HR',label:'오른 뒷발',move:true}
];
const sum3=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
function offsetPose(p,fix){
  const out=pose(p);
  for(const [key,v] of Object.entries(fix)){
    if(key==='root.p')out.root.p=sum3(out.root.p,v);
    else if(key==='root.r')out.root.r=sum3(out.root.r,v);
    else if(key==='antL'||key==='antR')out[key]=out[key].map(joint=>sum3(joint,v));
    else if(legs[key]){out[key].g=sum3(out[key].g,v);out[key].b=sum3(out[key].b,v);}
    else if(out[key])out[key]=sum3(out[key],v);
  }
  return out;
}
// The clip with per-drawing offsets applied. An offset is exact on its own
// drawing and fades toward the offsets of the drawings on either side.
export function corrected(clip,fixes){
  if(!fixes||!Object.keys(fixes).length)return clip;
  const count=clip.ms.length,starts=clip.ms.map((_,i)=>celStart(clip,i));
  return {...clip,pose(t){
    const u=clip.loop?t-Math.floor(t):Math.min(1,t/clip.duration);
    const i=celIndex(clip,u),last=i===count-1;
    const j=last?(clip.loop?0:i):i+1;
    const end=last?1:starts[i+1];
    const w=j===i?0:(u-starts[i])/(end-starts[i]);
    const a=fixes[i]||{},b=fixes[j]||{},fix={};
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
      const from=a[key]||[0,0,0],to=b[key]||[0,0,0];
      fix[key]=from.map((v,k)=>v+(to[k]-v)*w);
    }
    return offsetPose(clip.pose(t),fix);
  }};
}

const quat=([x,y,z])=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad,'YXZ'));
const unitTo=(from,to)=>new Quaternion().setFromUnitVectors(from,to);
const up=new Vector3(0,1,0),centre=new Vector3(...pivot),tmp=new Vector3();

// Rotations of every bone for one pose, with positions relative to the root.
export function solve(p){
  const local=new Map(),world=new Map();
  const rootQuat=quat(p.root.r),rootScale=new Vector3(...p.root.s);
  const rootPos=new Vector3(...pivot).applyQuaternion(rootQuat).negate().add(centre).add(tmp.set(...p.root.p));
  local.set('Root',rootQuat);
  world.set('Root',{p:new Vector3(),q:new Quaternion()});
  function place(name,q){
    const parent=world.get(byName.get(name).parent);
    local.set(name,q);
    world.set(name,{p:offset.get(name).clone().applyQuaternion(parent.q).add(parent.p),q:parent.q.clone().multiply(q)});
  }
  for(const b of bones)if(posed[b.name])place(b.name,quat(posed[b.name](p)));
  const unscale=new Vector3(1/rootScale.x,1/rootScale.y,1/rootScale.z),inverseRoot=rootQuat.clone().invert();
  for(const [key,leg] of Object.entries(legs)){
    const f=p[key],parent=world.get(leg.parent),head=byName.get(leg.parent).head;
    const carried=new Vector3(leg.ankle[0]-head[0]+f.b[0],leg.ankle[1]-head[1]+f.b[1],leg.ankle[2]-head[2]+f.b[2])
      .applyQuaternion(parent.q).add(parent.p);
    const planted=new Vector3(leg.ankle[0]+f.g[0],leg.ankle[1]+f.g[1],leg.ankle[2]+f.g[2])
      .sub(rootPos).applyQuaternion(inverseRoot).multiply(unscale);
    const target=carried.lerp(planted,f.pin);
    const u0=new Vector3(leg.knee[0]-leg.hip[0],leg.knee[1]-leg.hip[1],leg.knee[2]-leg.hip[2]);
    const v0=new Vector3(leg.ankle[0]-leg.knee[0],leg.ankle[1]-leg.knee[1],leg.ankle[2]-leg.knee[2]);
    const a=u0.length(),b=v0.length();
    const hip=new Vector3(leg.hip[0]-head[0],leg.hip[1]-head[1],leg.hip[2]-head[2]).applyQuaternion(parent.q).add(parent.p);
    const reach=target.clone().sub(hip);
    const d=Math.min(a+b-1e-4,Math.max(Math.abs(a-b)+1e-4,reach.length()));
    const dir=reach.lengthSq()>1e-12?reach.normalize():new Vector3(0,-1,0);
    const cosA=(a*a+d*d-b*b)/(2*a*d),sinA=Math.sqrt(Math.max(0,1-cosA*cosA));
    const bend=new Vector3(...leg.pole).applyQuaternion(parent.q);
    bend.addScaledVector(dir,-bend.dot(dir));
    if(bend.lengthSq()<1e-8){
      bend.copy(up).applyQuaternion(parent.q);
      bend.addScaledVector(dir,-bend.dot(dir));
    }
    bend.normalize();
    const knee=hip.clone().addScaledVector(dir,a*cosA).addScaledVector(bend,a*sinA);
    const ankle=hip.clone().addScaledVector(dir,d);
    const upper=unitTo(u0.clone().normalize().applyQuaternion(parent.q),knee.clone().sub(hip).normalize()).multiply(parent.q);
    const lower=unitTo(v0.clone().normalize().applyQuaternion(upper),ankle.clone().sub(knee).normalize()).multiply(upper);
    local.set(leg.upper,parent.q.clone().invert().multiply(upper));
    local.set(leg.lower,upper.clone().invert().multiply(lower));
    world.set(leg.upper,{p:hip,q:upper});
    world.set(leg.lower,{p:knee,q:lower});
    // A planted paw lies flat on the field and keeps the body's heading.
    const forward=new Vector3(0,0,1).applyQuaternion(rootQuat.clone().multiply(parent.q));
    const flat=new Quaternion().setFromAxisAngle(up,Math.atan2(forward.x,forward.z))
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),-f.toe*rad));
    const worldLower=rootQuat.clone().multiply(lower);
    const follow=new Quaternion().setFromAxisAngle(new Vector3(1,0,0),(24-f.toe)*rad);
    const paw=follow.slerp(worldLower.invert().multiply(flat),f.pin);
    local.set(leg.paw,paw);
    world.set(leg.paw,{p:ankle,q:lower.clone().multiply(paw)});
  }
  return {local,world,rootPos,rootQuat,rootScale};
}

const sprung=springs.slice().sort((a,b)=>bones.indexOf(byName.get(a.bone))-bones.indexOf(byName.get(b.bone)));
const children=new Map(bones.map(b=>[b.name,bones.filter(c=>c.parent===b.name).map(c=>c.name)]));
function lag(solved,state,dt){
  const {local,world,rootPos,rootQuat}=solved;
  for(const spring of sprung){
    const bone=byName.get(spring.bone),parent=world.get(bone.parent);
    const head=offset.get(bone.name).clone().applyQuaternion(parent.q).add(parent.p);
    const authored=parent.q.clone().multiply(local.get(bone.name));
    const reach=new Vector3(bone.tail[0]-bone.head[0],bone.tail[1]-bone.head[1],bone.tail[2]-bone.head[2]);
    const length=reach.length();
    // Simulate the tip in field space, so root travel and turns drag it too.
    const anchor=head.clone().applyQuaternion(rootQuat).add(rootPos);
    const goal=reach.clone().applyQuaternion(authored).applyQuaternion(rootQuat).add(anchor);
    let s=state.get(bone.name);
    if(!s)state.set(bone.name,s={x:goal.clone(),v:new Vector3()});
    if(dt>0){
      const pull=goal.clone().sub(s.x).multiplyScalar(spring.stiffness).addScaledVector(s.v,-spring.damping);
      pull.y-=spring.gravity;
      s.v.addScaledVector(pull,dt);
      s.x.addScaledVector(s.v,dt);
      const out=s.x.clone().sub(anchor).normalize();
      // Keep the tip inside a cone around the keyed direction.
      const aim=goal.clone().sub(anchor).normalize(),stray=out.angleTo(aim),most=(spring.limit??180)*rad;
      if(stray>most){
        const axis=aim.clone().cross(out).normalize();
        out.copy(aim).applyAxisAngle(axis,most);
      }
      s.x.copy(anchor).addScaledVector(out,length);
      s.v.addScaledVector(out,-s.v.dot(out));
    }
    const wanted=goal.clone().sub(anchor).normalize(),actual=s.x.clone().sub(anchor).normalize();
    const inverseRoot=rootQuat.clone().invert();
    const swing=unitTo(wanted.applyQuaternion(inverseRoot),actual.applyQuaternion(inverseRoot));
    const settled=swing.multiply(authored);
    local.set(bone.name,parent.q.clone().invert().multiply(settled));
    world.set(bone.name,{p:head,q:settled});
    // Carry the change down to keyed children that have no spring of their own.
    const queue=[...children.get(bone.name)];
    while(queue.length){
      const name=queue.shift(),above=world.get(byName.get(name).parent);
      world.set(name,{p:offset.get(name).clone().applyQuaternion(above.q).add(above.p),q:above.q.clone().multiply(local.get(name))});
      queue.push(...children.get(name));
    }
  }
}

// Sample a clip at a fixed rate. clip.pose takes seconds for one-shot clips
// and the phase 0..1 for loops.
export function bake(clip,{fps=clip.fps||60,substeps=4}={}){
  const frames=Math.max(1,Math.round(clip.duration*fps));
  const at=i=>clip.loop?(i/frames)%1:i*clip.duration/frames;
  const times=Float32Array.from({length:frames+1},(_,i)=>i*clip.duration/frames);
  const quats=new Map(bones.map(b=>[b.name,new Float32Array(4*(frames+1))]));
  const rootPos=new Float32Array(3*(frames+1)),rootScale=new Float32Array(3*(frames+1));
  const state=new Map(),dt=clip.duration/frames/substeps;
  const passes=clip.loop?3:1;
  for(let pass=0;pass<passes;pass++)for(let i=0;i<=frames;i++){
    if(pass&&!i)continue;
    let solved;
    if(i||pass)for(let s=1;s<=substeps;s++){
      const t=clip.loop?((i-1+s/substeps)/frames)%1:(i-1+s/substeps)*clip.duration/frames;
      solved=solve(clip.pose(t));
      if(clip.springs!==false)lag(solved,state,dt);
    }else{
      solved=solve(clip.pose(at(0)));
      if(clip.springs!==false)lag(solved,state,0);
    }
    if(pass<passes-1)continue;
    for(const [name,track] of quats){
      const q=solved.local.get(name);
      // Keep neighbouring samples on the same side of the double cover.
      if(i&&track[4*i-4]*q.x+track[4*i-3]*q.y+track[4*i-2]*q.z+track[4*i-1]*q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);
      q.toArray(track,4*i);
    }
    solved.rootPos.toArray(rootPos,3*i);
    solved.rootScale.toArray(rootScale,3*i);
  }
  if(clip.loop){
    // The spring settles into a cycle. Start from the state that ends it.
    for(const track of quats.values())track.copyWithin(0,4*frames,4*frames+4);
    rootPos.copyWithin(0,3*frames,3*frames+3);rootScale.copyWithin(0,3*frames,3*frames+3);
  }
  return {name:clip.name,duration:clip.duration,loop:!!clip.loop,times,quats,rootPos,rootScale};
}

export function toClip(baked){
  const tracks=[...baked.quats].map(([name,values])=>new QuaternionKeyframeTrack(name+'.quaternion',baked.times,values));
  tracks.push(new VectorKeyframeTrack('Root.position',baked.times,baked.rootPos));
  tracks.push(new VectorKeyframeTrack('Root.scale',baked.times,baked.rootScale));
  return new AnimationClip(baked.name,baked.duration,tracks);
}
