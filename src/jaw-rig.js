import {BufferAttribute,MathUtils,Vector3} from 'three';

const {smoothstep:smooth,lerp}=MathUtils;
// Landmarks measured on the two packed bind meshes. Z points out of the snout.
// The cut turns up near the corner of the cheek, then disappears at the hinge.
function lip(x,giant){
  const a=Math.abs(x-(giant?0:.005))/(giant?.082:.14);
  return giant?.575-.005*Math.sin(a*6)**2+.022*smooth(a,1.06,1.48)
    :.789-.016*smooth(a,.39,.82)+.048*smooth(a,.82,1.16);
}

// Insert pairs of seam vertices and a recessed, skinned throat. Keep the
// existing rest mesh everywhere else, including the shell retraction morph.
// The edges of a triangle share interpolation weights at the cut so that
// neither the open mouth nor its contact point depends on a camera angle.
export function fitJaw(mesh,giant=false){
  const g=mesh.geometry,a=g.attributes,base=a.position,n=base.count;
  const hz=giant?.232:.286,hy=giant?.596:.810,half=giant?.129:.176;
  const relative=g.morphTargetsRelative,fold=g.morphAttributes.position[0];
  const attrs={...a,fold},indices=[],cuts=new Map(),anchors=[];
  const extra=Object.fromEntries(Object.keys(attrs).map(k=>[k,[]]));
  const layers=[],jaw=[],brow=[];
  const signed=i=>base.getY(i)-lip(base.getX(i),giant);
  const point=new Vector3();
  function shape(x,y,z,lower,inset=0){
    const dx=Math.abs(x);
    const amount=smooth(z,hz,hz+.072)*(1-smooth(dx,half-.038,half));
    const weight=amount*smooth(y,giant?.475:.635,hy-.058)*(lower?1:1-smooth(y,hy-.01,hy+.056));
    const rad=(lower?.47:-.052)*weight;
    const c=Math.cos(rad),s=Math.sin(rad);
    const dy=(y-hy)*(c-1)-(z-hz)*s;
    const dz=(z-hz)*(c-1)+(y-hy)*s;
    const recess=amount*inset;
    const delta=(dest,X,Y,Z)=>dest.push(X+(relative?0:x),Y+(relative?0:y),Z+(relative?0:z));
    delta(jaw,-x*recess*.135,dy,dz-recess*(giant?.05:.065));
    const band=(y-(giant?.662:.912))/(giant?.035:.052);
    const eyebrow=(1-smooth(Math.abs(band),.32,1))*smooth(dx,.006,.04)*
      (1-smooth(dx,giant?.079:.104,giant?.123:.158))*smooth(z,giant?.19:.235,giant?.265:.302);
    delta(brow,-Math.sign(x)*.005*eyebrow,eyebrow*(dx*.16-.015),.009*eyebrow);
  }
  for(let i=0;i<n;i++)shape(base.getX(i),base.getY(i),base.getZ(i),signed(i)<0);
  function cut(i,j){
    if(i>j)[i,j]=[j,i];
    const key=i*n+j;
    if(cuts.has(key))return cuts.get(key);
    const q=signed(i)/(signed(i)-signed(j));
    const weights=new Map();
    for(const h of [i,j])for(let k=0;k<4;k++){
      const id=a.skinIndex.getComponent(h,k);
      const w=(h===i?1-q:q)*a.skinWeight.getComponent(h,k);
      weights.set(id,(weights.get(id)??0)+w);
    }
    const top=[...weights].sort((u,v)=>v[1]-u[1]).slice(0,4);
    const mass=top.reduce((v,b)=>v+b[1],0);
    const x=lerp(base.getX(i),base.getX(j),q),y=lerp(base.getY(i),base.getY(j),q),z=lerp(base.getZ(i),base.getZ(j),q);
    function vertex(layer){
      const id=n+layers.length;
      layers.push(layer);
      for(const [name,attr] of Object.entries(attrs)){
        for(let k=0;k<attr.itemSize;k++){
          const value=name==='skinIndex'?top[k]?.[0]??0:name==='skinWeight'?(top[k]?.[1]??0)/mass:
            lerp(attr.getComponent(i,k),attr.getComponent(j,k),q);
          extra[name].push(value);
        }
      }
      // Make the middle rings interpolate between the two lip displacements.
      const t=layer<0?1:Math.max(0,layer-1);
      shape(x,y,z,false);
      const hi=jaw.splice(-3);brow.length-=3;
      shape(x,y,z,true);
      const low=jaw.splice(-3);brow.length-=3;
      const depth=Math.sin(Math.PI*t);
      shape(x,y,z,false,depth);
      for(let k=0;k<3;k++)jaw[jaw.length-3+k]+=t*(low[k]-hi[k]);
      return id;
    }
    const edge={x,y,z,hi:vertex(0),lo:vertex(-1),inside:[1,1.23,1.59,1.82,2].map(vertex)};
    cuts.set(key,edge);
    if(z>(giant?.362:.408)&&Math.abs(x)<.046)anchors.push(edge);
    return edge;
  }
  const src=g.index.array;
  for(let k=0;k<src.length;k+=3){
    const i=src[k],j=src[k+1],l=src[k+2];
    if(Math.max(base.getZ(i),base.getZ(j),base.getZ(l))<=hz||
      Math.min(Math.abs(base.getX(i)),Math.abs(base.getX(j)),Math.abs(base.getX(l)))>half||
      (signed(i)<0)===(signed(j)<0)&&(signed(i)<0)===(signed(l)<0)){
      indices.push(i,j,l);continue;
    }
    const upper=[],lower=[],edges=[],tri=[i,j,l];
    for(let h=0;h<3;h++){
      const u=tri[h],v=tri[(h+1)%3],high=signed(u)>=0;
      (high?upper:lower).push(u);
      if(high===(signed(v)>=0))continue;
      const edge=cut(u,v);
      upper.push(edge.hi);lower.push(edge.lo);
      if(high)edges[0]=edge;else edges[1]=edge;
    }
    for(const poly of [upper,lower]){
      indices.push(poly[0],poly[1],poly[2]);
      if(poly.length===4)indices.push(poly[0],poly[2],poly[3]);
    }
    // Opposite winding to the adjacent outer skin on both rims.
    const L=edges[0].inside,R=edges[1].inside;
    for(let h=1;h<L.length;h++)indices.push(L[h-1],L[h],R[h-1],R[h-1],L[h],R[h]);
  }
  for(const [name,attr] of Object.entries(attrs)){
    const C=attr.array.constructor,arr=new C(n*attr.itemSize+extra[name].length);
    arr.set(attr.array);arr.set(extra[name],n*attr.itemSize);
    const extended=new BufferAttribute(arr,attr.itemSize,attr.normalized);
    if(name==='fold')g.morphAttributes.position[0]=extended;
    else g.setAttribute(name,extended);
  }
  const area=new Float32Array(n+layers.length);area.set(layers,n);
  g.setAttribute('throat',new BufferAttribute(area,1));
  g.setIndex(indices);
  g.morphAttributes.position.push(new BufferAttribute(new Float32Array(jaw),3),new BufferAttribute(new Float32Array(brow),3));
  mesh.updateMorphTargets();
  // Symmetric pairs at the front avoid bias from uneven tessellation.
  const sockets=[-.022,0,.022].map(x=>anchors.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b));
  return out=>{
    out.setScalar(0);
    for(const e of sockets){
      out.addScaledVector(mesh.getVertexPosition(e.hi,point),.46);
      out.addScaledVector(mesh.getVertexPosition(e.lo,point),.54);
    }
    return out.multiplyScalar(1/sockets.length).applyMatrix4(mesh.matrixWorld);
  };
}

// The smaller muzzle has no rigid bill. Draw the cheek mass up around the
// eyelids and drop the chin below the smile, with a smooth neck falloff.
export function fitMuzzle(mesh){
  const g=mesh.geometry,p=g.attributes.position;
  const chin=new Float32Array(3*p.count),brow=new Float32Array(3*p.count);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.abs(x);
    const muzzle=smooth(z,.041,.118)*(1-smooth(a,.058,.153))*
      smooth(y,.417,.487)*(1-smooth(y,.508,.56));
    chin[i*3+1]=-.024*muzzle;
    chin[i*3+2]=-.007*muzzle;
    const eye=smooth(z,.013,.064)*smooth(a,.022,.087)*(1-smooth(a,.135,.188))*
      smooth(y,.524,.578)*(1-smooth(y,.642,.720));
    brow[i*3+1]=eye*((a-.105)*.14-.005);
    brow[i*3+2]=eye*.008;
  }
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new BufferAttribute(chin,3),new BufferAttribute(brow,3)];
  mesh.updateMorphTargets();
}
