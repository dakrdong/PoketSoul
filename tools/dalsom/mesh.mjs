// Polygonise the rig's signed-distance shells into one skinned surface.
import {shells,skinNeighbours,bones,mirrorName,mirrorPart,decalList,palette,TONE,vec} from '../../src/dalsom/rig.js';

const {flip}=vec;
const boneIndex=new Map(bones.map((b,i)=>[b.name,i]));
const toneNames=Object.keys(TONE);

function axesOf(prim){
  if(prim.basis)return prim.basis;
  if(!prim.rot)return [[1,0,0],[0,1,0],[0,0,1]];
  const [x,y,z]=prim.rot.map(d=>d*Math.PI/180);
  const cx=Math.cos(x),sx=Math.sin(x),cy=Math.cos(y),sy=Math.sin(y),cz=Math.cos(z),sz=Math.sin(z);
  // Columns of Rz·Ry·Rx are the rotated local axes.
  return [
    [cy*cz,cy*sz,-sy],
    [sx*sy*cz-cx*sz,sx*sy*sz+cx*cz,sx*cy],
    [cx*sy*cz+sx*sz,cx*sy*sz-sx*cz,cx*cy]
  ];
}
const ready=prim=>prim.type==='ell'?{...prim,axes:axesOf(prim)}:prim;
function mirrored(prim){
  const copy={...prim,bone:prim.bone&&mirrorName(prim.bone),part:mirrorPart(prim.part)};
  if(prim.type==='ell'){copy.c=flip(prim.c);copy.axes=prim.axes.map(flip);}
  else{copy.a=flip(prim.a);copy.b=flip(prim.b);}
  return copy;
}

function ellipsoid(x,y,z,p){
  const dx=x-p.c[0],dy=y-p.c[1],dz=z-p.c[2],[u,v,w]=p.axes,r=p.r;
  const qx=(dx*u[0]+dy*u[1]+dz*u[2])/r[0],qy=(dx*v[0]+dy*v[1]+dz*v[2])/r[1],qz=(dx*w[0]+dy*w[1]+dz*w[2])/r[2];
  const k0=Math.hypot(qx,qy,qz);
  if(k0<1e-9)return -Math.min(r[0],r[1],r[2]);
  return k0*(k0-1)/Math.hypot(qx/r[0],qy/r[1],qz/r[2]);
}
function roundCone(x,y,z,p){
  const {a,b,r1,r2}=p;
  const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2];
  const l2=bx*bx+by*by+bz*bz,rr=r1-r2,a2=l2-rr*rr,il2=1/l2;
  const px=x-a[0],py=y-a[1],pz=z-a[2];
  const t=px*bx+py*by+pz*bz,s=t-l2;
  const ex=px*l2-bx*t,ey=py*l2-by*t,ez=pz*l2-bz*t;
  const x2=ex*ex+ey*ey+ez*ez,y2=t*t*l2,z2=s*s*l2;
  const k=Math.sign(rr)*rr*rr*x2;
  if(Math.sign(s)*a2*z2>k)return Math.sqrt(x2+z2)*il2-r2;
  if(Math.sign(t)*a2*y2<k)return Math.sqrt(x2+y2)*il2-r1;
  return (Math.sqrt(x2*a2*il2)+t*rr)*il2-r1;
}
const distance=(x,y,z,p)=>p.type==='ell'?ellipsoid(x,y,z,p):roundCone(x,y,z,p);
function field(prims,x,y,z){
  let d=Infinity;
  for(const p of prims){
    const e=distance(x,y,z,p);
    if(p.k>0&&d<Infinity){
      const h=Math.max(p.k-Math.abs(d-e),0)/p.k;
      d=Math.min(d,e)-h*h*p.k*.25;
    }else d=Math.min(d,e);
  }
  return d;
}
function bounds(prims,cell){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(const p of prims){
    const points=p.type==='ell'?[p.c]:[p.a,p.b];
    const reach=(p.type==='ell'?Math.max(...p.r):Math.max(p.r1,p.r2))+3*cell+(p.k||0);
    for(const q of points)for(let i=0;i<3;i++){
      lo[i]=Math.min(lo[i],q[i]-reach);hi[i]=Math.max(hi[i],q[i]+reach);
    }
  }
  return {lo,hi};
}

// Naive surface nets: one vertex per cell the surface crosses.
function surfaceNets(prims,cell,symmetric){
  const {lo,hi}=bounds(prims,cell);
  if(symmetric){
    // Keep a grid plane on x = 0 so both halves polygonise identically.
    const half=Math.ceil(Math.max(-lo[0],hi[0])/cell);
    lo[0]=-half*cell;hi[0]=half*cell;
  }
  const n=lo.map((v,i)=>Math.ceil((hi[i]-v)/cell)+1);
  const [nx,ny,nz]=n,values=new Float32Array(nx*ny*nz);
  for(let k=0,o=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    values[o++]=field(prims,lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell);
  }
  const cells=new Int32Array((nx-1)*(ny-1)*(nz-1)).fill(-1);
  const positions=[],quads=[];
  const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const corner=new Float32Array(8);
  const step=[1,nx-1,(nx-1)*(ny-1)];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    let mask=0;
    for(let c=0;c<8;c++){
      const v=values[(i+(c&1))+nx*((j+(c>>1&1))+ny*(k+(c>>2&1)))];
      corner[c]=v;
      if(v<0)mask|=1<<c;
    }
    if(mask===0||mask===255)continue;
    let sx=0,sy=0,sz=0,count=0;
    for(const [a,b] of edges){
      if((corner[a]<0)===(corner[b]<0))continue;
      const t=corner[a]/(corner[a]-corner[b]);
      sx+=(a&1)+((b&1)-(a&1))*t;
      sy+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;
      sz+=(a>>2&1)+((b>>2&1)-(a>>2&1))*t;
      count++;
    }
    const id=i+(nx-1)*(j+(ny-1)*k);
    cells[id]=positions.length/3;
    positions.push(lo[0]+(i+sx/count)*cell,lo[1]+(j+sy/count)*cell,lo[2]+(k+sz/count)*cell);
    const at=[i,j,k];
    for(let d=0;d<3;d++){
      const u=(d+1)%3,v=(d+2)%3;
      if(!at[u]||!at[v])continue;
      if((corner[0]<0)===(corner[1<<d]<0))continue;
      quads.push(id,id-step[u],id-step[u]-step[v],id-step[v]);
    }
  }
  return {positions,quads:quads.map(id=>cells[id])};
}

function shellMesh(shell,name){
  const symmetric=!shell.mirror;
  const prims=shell.prims.map(ready).flatMap(p=>p.mirror?[p,mirrored(p)]:[p]);
  const {positions,quads}=surfaceNets(prims,shell.cell,symmetric);
  const count=positions.length/3,eps=shell.cell*.5;
  const position=new Float32Array(positions),normal=new Float32Array(count*3);
  const gradient=(x,y,z)=>[
    field(prims,x+eps,y,z)-field(prims,x-eps,y,z),
    field(prims,x,y+eps,z)-field(prims,x,y-eps,z),
    field(prims,x,y,z+eps)-field(prims,x,y,z-eps)
  ];
  for(let i=0;i<count;i++){
    let x=position[3*i],y=position[3*i+1],z=position[3*i+2],g;
    // Pull each vertex onto the zero level along the local gradient.
    for(let pass=0;pass<3;pass++){
      g=gradient(x,y,z);
      const length=Math.hypot(...g)||1e-9,d=field(prims,x,y,z)*2*eps/length;
      x-=d*g[0]/length;y-=d*g[1]/length;z-=d*g[2]/length;
    }
    if(symmetric&&Math.abs(x)<1e-5)x=0;
    g=gradient(x,y,z);
    const length=Math.hypot(...g)||1e-9;
    position.set([x,y,z],3*i);
    normal.set([g[0]/length,g[1]/length,g[2]/length],3*i);
  }
  // Split quads on the shorter diagonal and face them along the gradient.
  const index=[];
  const point=i=>[position[3*i],position[3*i+1],position[3*i+2]];
  const span=(a,b)=>Math.hypot(...vec.sub(point(a),point(b)));
  function triangle(a,b,c){
    const pa=point(a),face=vec.cross(vec.sub(point(b),pa),vec.sub(point(c),pa));
    const out=[normal[3*a]+normal[3*b]+normal[3*c],normal[3*a+1]+normal[3*b+1]+normal[3*c+1],normal[3*a+2]+normal[3*b+2]+normal[3*c+2]];
    if(vec.dot(face,out)<0)index.push(a,c,b);else index.push(a,b,c);
  }
  for(let q=0;q<quads.length;q+=4){
    const [a,b,c,d]=quads.slice(q,q+4);
    if(span(a,c)<=span(b,d)){triangle(a,b,c);triangle(a,c,d);}
    else{triangle(a,b,d);triangle(b,c,d);}
  }

  const tone=new Float32Array(count),part=new Float32Array(count);
  const weights=Array.from({length:count},()=>new Map());
  const chain=shell.chain;
  for(let i=0;i<count;i++){
    const [x,y,z]=point(i);
    const d=prims.map(p=>distance(x,y,z,p));
    let lead=0;
    for(let j=1;j<prims.length;j++)if(d[j]<d[lead])lead=j;
    tone[i]=prims[lead].tone;part[i]=prims[lead].part;
    const w=weights[i];
    if(chain){
      // Blend along the bone chain by distance travelled from its root.
      let best=Infinity,travelled=0,from=0;
      const joints=[0];
      for(let s=0;s<chain.points.length-1;s++){
        const a=chain.points[s],ab=vec.sub(chain.points[s+1],a),length=Math.hypot(...ab);
        const t=Math.max(0,Math.min(1,vec.dot(vec.sub([x,y,z],a),ab)/(length*length)));
        const gap=Math.hypot(...vec.sub([x,y,z],vec.add(a,vec.mul(ab,t))));
        if(gap<best){best=gap;travelled=from+t*length;}
        from+=length;joints.push(from);
      }
      for(let s=0;s<chain.bones.length;s++){
        const rise=s?smooth((travelled-joints[s])/chain.blend+.5):1;
        const fall=s<chain.bones.length-1?1-smooth((travelled-joints[s+1])/chain.blend+.5):1;
        if(rise*fall>1e-4)w.set(chain.bones[s],rise*fall);
      }
    }else{
      const group=prims[lead].g,near=skinNeighbours[group]||[];
      for(let j=0;j<prims.length;j++){
        const p=prims[j];
        if(p.g!==group&&!near.includes(p.g))continue;
        const share=Math.exp(-((Math.max(0,d[j]-d[lead])/p.sigma)**2));
        if(share>1e-3)w.set(p.bone,(w.get(p.bone)||0)+share);
      }
    }
  }
  // Relax weights across the surface so joints bend over several rings.
  const ringOf=Array.from({length:count},()=>new Set());
  for(let t=0;t<index.length;t+=3)for(let e=0;e<3;e++){
    ringOf[index[t+e]].add(index[t+(e+1)%3]);ringOf[index[t+e]].add(index[t+(e+2)%3]);
  }
  let current=weights.map(normalise);
  for(let pass=0;pass<(chain?2:5);pass++){
    current=current.map((own,i)=>{
      const next=new Map();
      for(const [bone,v] of own)next.set(bone,v*.5);
      const share=.5/ringOf[i].size;
      for(const j of ringOf[i])for(const [bone,v] of current[j])next.set(bone,(next.get(bone)||0)+v*share);
      return normalise(next);
    });
  }
  const skinIndex=new Uint16Array(count*4),skinWeight=new Float32Array(count*4);
  current.forEach((own,i)=>{
    const top=[...own].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const sum=top.reduce((n,[,v])=>n+v,0);
    top.forEach(([bone,v],k)=>{skinIndex[4*i+k]=boneIndex.get(bone);skinWeight[4*i+k]=v/sum;});
  });
  return {name,position,normal,tone,part,skinIndex,skinWeight,index:Uint32Array.from(index)};
}
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function normalise(map){
  let sum=0;
  for(const v of map.values())sum+=v;
  const out=new Map();
  for(const [bone,v] of map)if(v/sum>.004)out.set(bone,v/sum);
  return out;
}

function mirrorMesh(mesh){
  const copy={...mesh,name:mesh.name.replace(/L$/,'R'),position:mesh.position.slice(),normal:mesh.normal.slice(),
    part:mesh.part.map(mirrorPart),skinIndex:mesh.skinIndex.slice(),index:mesh.index.slice()};
  for(let i=0;i<copy.position.length;i+=3){copy.position[i]*=-1;copy.normal[i]*=-1;}
  for(let i=0;i<copy.index.length;i+=3){
    const b=copy.index[i+1];copy.index[i+1]=copy.index[i+2];copy.index[i+2]=b;
  }
  for(let i=0;i<copy.skinIndex.length;i++){
    if(mesh.skinWeight[i]>0)copy.skinIndex[i]=boneIndex.get(mirrorName(bones[mesh.skinIndex[i]].name));
  }
  return copy;
}

const linear=hex=>[1,3,5].map(i=>{
  const c=parseInt(hex.slice(i,i+2),16)/255;
  return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
});
// Painted tone of a rest-space point, the same rule the field shader applies per pixel.
export function paintedTone(x,y,z,tone,part,list=decalList()){
  for(const d of list){
    if(d.parts&&!d.parts.includes(part))continue;
    const dx=x-d.c[0],dy=y-d.c[1],dz=z-d.c[2];
    let q=0;
    for(let a=0;a<3;a++)q+=((dx*d.axes[a][0]+dy*d.axes[a][1]+dz*d.axes[a][2])/d.r[a])**2;
    if(q<1)tone=d.tone;
  }
  return tone;
}

export function buildSurface(){
  const meshes=[shellMesh(shells.body,'Body')];
  for(const key of ['wing','antenna']){
    const leftSide=shellMesh(shells[key],key+'L');
    meshes.push(leftSide,mirrorMesh(leftSide));
  }
  const total=meshes.reduce((n,m)=>n+m.position.length/3,0);
  const out={position:new Float32Array(total*3),normal:new Float32Array(total*3),color:new Float32Array(total*3),
    tone:new Float32Array(total),part:new Float32Array(total),skinIndex:new Uint16Array(total*4),
    skinWeight:new Float32Array(total*4),index:new Uint32Array(meshes.reduce((n,m)=>n+m.index.length,0)),shells:[]};
  const list=decalList();
  let v=0,f=0;
  for(const m of meshes){
    const count=m.position.length/3;
    out.position.set(m.position,v*3);out.normal.set(m.normal,v*3);
    out.tone.set(m.tone,v);out.part.set(m.part,v);
    out.skinIndex.set(m.skinIndex,v*4);out.skinWeight.set(m.skinWeight,v*4);
    for(let i=0;i<count;i++){
      const tone=paintedTone(m.position[3*i],m.position[3*i+1],m.position[3*i+2],m.tone[i],m.part[i],list);
      out.color.set(linear(palette[toneNames[tone]][1]),(v+i)*3);
    }
    for(let i=0;i<m.index.length;i++)out.index[f+i]=m.index[i]+v;
    out.shells.push({name:m.name,vertices:count,triangles:m.index.length/3});
    v+=count;f+=m.index.length;
  }
  return out;
}
