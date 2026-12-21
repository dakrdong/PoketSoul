// Split the fused Tripo surface at the collar, soles and tail attachment.
// Keep the original face, painted back, ear tips, toes, tail, UVs and JPEG.
// Units here and in motion.mjs are the sculpt camera's 178 units per figure.
import {MathUtils,Vector3} from 'three';
import {loadSculpt} from '../autosprite/companion-camera.mjs';
import {joints,units} from './motion.mjs';

const smooth=MathUtils.smoothstep,lerp=MathUtils.lerp;
const v=(...xyz)=>new Vector3(...xyz);
const up=v(0,1,0);
export async function skin(source,aligned,rig=joints){
  const jointId=new Map(rig.map(([name],i)=>[name,i]));
  const {xyz,n,st,indices}=aligned??(await loadSculpt(source))[0];
  const pos=[],normal=[],uv=[],ids=[],weights=[],faces=[];
  const parts={};
  const raw=Array.from({length:xyz.length/3},(_,i)=>{
    const p=v().fromArray(xyz,i*3);
    if(aligned)p.multiplyScalar(units);
    else p.sub(v(9,0,11));
    return {p,n:v().fromArray(n,i*3).normalize(),u:st[i*2],v:st[i*2+1]};
  });
  // Use the middle of a plain yellow UV island to close unpainted surfaces.
  const gold=raw.reduce((best,a)=>a.p.distanceToSquared(v(0,52,31))<best.p.distanceToSquared(v(0,52,31))?a:best);
  function vertex(p,n,tex,first,second=first,w=0){
    const id=pos.length/3;
    pos.push(p.x/units,p.y/units,p.z/units);
    normal.push(n.x,n.y,n.z);
    uv.push(tex.u,tex.v);
    ids.push(jointId.get(first),jointId.get(second),0,0);
    const k=Math.round(255*w);
    weights.push(255-k,k,0,0);
    return id;
  }
  // Exact intersections on source triangles, including duplicated UV borders.
  // Each boundary segment is extended into a rounded cap inside its neighbour.
  function section(name,planes,adjust,bind){
    const first=faces.length/3;
    const cache=new Map();
    const put=a=>{
      if(!cache.has(a))cache.set(a,vertex(a.p,a.n,a,...bind(a.p)));
      return cache.get(a);
    };
    const candidates=raw.map(a=>({p:a.p.clone(),n:a.n.clone(),u:a.u,v:a.v}));
    for(const a of candidates)adjust?.(a);
    for(let i=0;i<indices.length;i+=3){
      let poly=[candidates[indices[i]],candidates[indices[i+1]],candidates[indices[i+2]]];
      if(planes.some(([field])=>poly.every(a=>field(a.p)<0)))continue;
      for(const [field,cap] of planes){
        const dist=poly.map(({p})=>field(p));
        if(dist.every(d=>d>=0))continue;
        if(dist.every(d=>d<0)){poly=[];break;}
        const clipped=[];
        let enter,exit;
        for(let j=0;j<poly.length;j++){
          const k=(j+1)%poly.length,a=poly[j],b=poly[k];
          if(dist[j]>=0)clipped.push(a);
          if((dist[j]>=0)===(dist[k]>=0))continue;
          const w=dist[j]/(dist[j]-dist[k]);
          const cross={p:a.p.clone().lerp(b.p,w),n:a.n.clone().lerp(b.n,w).normalize(),
            u:lerp(a.u,b.u,w),v:lerp(a.v,b.v,w)};
          clipped.push(cross);
          if(dist[j]<0)enter=cross;
          else exit=cross;
        }
        poly=clipped;
        if(cap){
          // Do not interpolate across unrelated UV islands on the first
          // cap ring (it would sample eyes and stripes along the cut).
          const rim=e=>aligned&&!cap.paint?vertex(e.p,e.n,gold,...bind(e.p)):put(e);
          let a=rim(enter),b=rim(exit);
          for(let row=1;row<=cap.rows;row++){
            const ring=e=>{
              const {p,n}=cap.fn(e,row/cap.rows);
              return vertex(p,n,cap.paint?e:gold,...bind(p));
            };
            const c=ring(enter),d=ring(exit);
            faces.push(a,b,c);
            if(row<cap.rows)faces.push(b,d,c);
            a=c;b=d;
          }
        }
      }
      for(let j=2;j<poly.length;j++)faces.push(put(poly[0]),put(poly[j-1]),put(poly[j]));
    }
    parts[name]=faces.length/3-first;
  }
  const dome=(sign,target,rows=7)=>({rows,fn:({p,n},t)=>{
    const c=target(p),a=t*Math.PI/2;
    const out=c.clone().lerp(p,Math.cos(a));
    out.y=lerp(p.y,c.y,Math.sin(a));
    const normal=n.clone().lerp(up.clone().multiplyScalar(sign),Math.sin(a)**.8).normalize();
    return {p:out,n:normal};
  }});
  // The base sits only a few units behind the stripe. A curved cutting plane
  // keeps the whole zigzag and leaves both stripes attached to the torso.
  const tail=({x,y,z})=>Math.min(130-y,-z-Math.max(36.5,(aligned?45.3:44.5)-.011*(Math.min(y,58)-41)**2-.009*x*x));
  const body=p=>-tail(p);
  const seal=(z,dir,paint)=>({rows:3,paint,fn:({p,n},t)=>({
    p:p.clone().lerp(v(-10,29,z),t),n:n.clone().lerp(v(0,0,dir),t).normalize()
  })});
  // The fitted sculpt includes a brown stump on the torso side of the cut.
  // Cut around its footprint below the stripe, leaving the moving tail intact.
  const socket=p=>Math.min(body(p),Math.max(p.z+24,-26-p.x,p.x-4,19.65-p.y,p.y-42));
  // Continue the curvature of the clean opposite flank across the old root.
  // Match both depth and lighting at the exact boundary of the patch.
  const depth=(x,h)=>-40.44-.392*h+.0154*h*h+x*x*(.0084+.0000056*x*x);
  const flank={rows:12,fn:({p,n},t)=>{
    const x=lerp(p.x,-11,t),y=lerp(p.y,30,t),h=y-30;
    const blend=smooth(t,0,.45);
    const z=depth(x,h)+(1-blend)*(p.z-depth(p.x,p.y-30));
    const normal=v(x*(.0168+.0000224*x*x),-.392+.0308*h,-1).normalize();
    return {p:v(x,y,z),n:n.clone().lerp(normal,blend).normalize()};
  }};
  // The old standing neck flared out below the cheeks. Finish the head
  // just below the painted cheek islands, with a single rounded underside.
  const collar=aligned?84:74;
  const jaw={rows:16,fn:({p,n},t)=>{
    const u=1-t,depth=9.5;
    const radial=v(p.x,0,p.z+3);
    const radius=radial.length();
    // Cubic profile tangent to the cheek at the rim and horizontal at
    // the centre. A shared radial curve keeps the UV seams coincident.
    const r=u**3+3*u*u*t*.82+3*u*t*t*.34;
    const y=collar-depth*(1-u*u*(1-.1*t));
    const dr=3*(.18*u*u+.96*t*u+.34*t*t);
    const dy=depth*(2*u*(1-.1*t)+.1*u*u);
    const point=radial.clone().multiplyScalar(r).add(v(0,y,-3));
    const normal=radial.normalize().multiplyScalar(dy);
    normal.y=-dr*radius;
    normal.normalize().lerp(n,1-smooth(t,0,.27)).normalize();
    return {p:point,n:normal};
  }};
  const cheek=({p,n})=>{
    // Open up the two painted eyes in their local tangent planes. Keep
    // the lids and highlights together, and fade to zero before the nose.
    if(p.z>20&&p.y>96&&p.y<128){
      const side=Math.sign(p.x),dx=Math.abs(p.x)-20.85,dy=p.y-111.55;
      const t=(1-smooth(Math.hypot(dx,dy),7.6,14.5))*smooth(p.z,20,28);
      const move=v(side*dx*.145,dy*.145-.3,-dx*.08);
      move.addScaledVector(n,-n.dot(move));
      p.addScaledVector(move,t);
    }
    // Keep the rear clipping plane fixed so the nearby tail stays on
    // its original bone when the head turns.
    if(p.y>=93||p.y<78||p.z<=-32)return;
    const taper=(1-smooth(p.y,80,93))*smooth(p.z,-32,3);
    p.x*=1-.105*taper;
    p.z=4+(p.z-4)*(1-.115*taper);
    const curve=v(p.x,-1.85*(102-p.y),p.z+3).normalize();
    n.lerp(curve,1-smooth(p.y,collar,92)).normalize();
  };
  section('head',[[p=>p.y-collar,aligned?jaw:dome(-1,()=>v(0,64,5))],[body]],aligned?cheek:null,p=>{
    const side=p.x>0?'L':'R',x=Math.abs(p.x);
    if(aligned&&p.y<130&&p.z<9){
      const neck=(1-smooth(p.y,86,130))*(1-smooth(p.z,-27,9));
      return ['Head','Neck',.64*neck];
    }
    const base=smooth(p.y+.32*x,143,158)*smooth(x,18,30);
    if(base<1)return ['Head','Ear'+side,base];
    return ['Ear'+side,'EarTip'+side,smooth(p.y+.25*x,158,181)];
  });
  // Carry the cut rim into the skull. The back needs more height than
  // the throat, which must stay clear of the chin on a deep nod.
  const scruff={rows:14,fn:({p,n},t)=>{
    const rear=1-smooth(p.z,-27,12);
    const angle=t*Math.PI*.5,r=Math.cos(angle);
    const rise=19+(11*rear-7)*r, y=p.y+rise*Math.sin(angle);
    const out=v(p.x*r,y,(p.z+5)*r-5);
    const slope=v(p.x/34,0,(p.z+5)/30).normalize();
    slope.multiplyScalar(r*rise);
    slope.y=30*Math.sin(angle);
    return {p:out,n:n.clone().lerp(slope.normalize(),smooth(t,0,.38)).normalize()};
  }};
  section('torso',[
    [p=>p.y-(aligned?19:15),dome(-1,()=>v(0,aligned?11:7,-5),aligned?12:7)],
    [p=>(aligned?76:72)-p.y,aligned?scruff:dome(1,()=>v(0,84,-3))],
    aligned?[socket,flank]:[body,seal(-41,-1,false)]
  ],
    ({p,n})=>{
      // The hands were low relief on the belly. Relax only the yellow front
      // patch under them before fitting the independent forelimbs.
      if(aligned){
        p.x*=.86+.14*smooth(p.y,18,47);
      }
      const x=Math.abs(p.x),a=smooth(p.z,6,18)*smooth(p.y,29,38)*(aligned?1:1-smooth(p.y,61,71));
      const r=(aligned?41:42)-.13*(p.y-39),d=Math.sqrt(Math.max(.03,1-(x/r)**2));
      // In a low stance the front of the standing collar becomes the
      // underside of the throat. Taper the chest into the skull here.
      const throat=aligned?smooth(p.y,51,81):0;
      const z=-5+((aligned?34.7:36)-.0017*(p.y-45)**2-10.5*throat)*d;
      p.z=lerp(p.z,z,a);
      n.lerp(v(p.x/r,.006*(p.y-45)+.41*throat,d).normalize(),a).normalize();
      // Take in the abdomen below the chest. Keep the back, stripes and
      // haunches at their original depth and carry the new slope into lighting.
      if(aligned&&p.z>0){
        const front=smooth(p.z,0,19),lo=smooth(p.y,10,35),hi=1-smooth(p.y,49,74);
        const slope=t=>t>0&&t<1?6*t*(1-t):0;
        const dy=(slope((p.y-10)/25)*hi-lo*slope((p.y-49)/25))/25;
        const dz=slope(p.z/19)/19;
        n.z/=1-.15*lo*hi*(front+p.z*dz);
        n.y+=n.z*p.z*.15*front*dy;
        n.normalize();
        p.z*=1-.15*front*lo*hi;
        // Continue the belly as a shallow arc between the two haunches.
        // Fade before the armpits and leave the striped back alone.
        const arc=(1-smooth(p.y,20,41))*smooth(p.z,1,15);
        const height=(p.y-41)/35;
        const extent=Math.sqrt(Math.max(.025,1-(p.x/44)**2-height*height));
        p.z=lerp(p.z,-5+30*extent,arc);
        n.lerp(v(p.x/(44*44),height/35,extent/30).normalize(),arc).normalize();
      }
    },p=>{
      // Bring the collar down the back, keeping the shoulder sockets
      // broad enough for the upper arms at full extension.
      const collarStart=aligned?51+9*smooth(p.z,-23,0):64;
      if(aligned&&p.y>76)return ['Nape','Head',smooth(p.y,76,98)];
      if(aligned&&p.y>collarStart)return ['Ribcage','Nape',smooth(p.y,collarStart,Math.min(76,collarStart+22))];
      if(aligned&&p.y<26){
        const round=(1-smooth(p.y,12,25))*smooth(p.z,-31,1);
        return ['Belly','Rump',round];
      }
      return ['Belly','Ribcage',smooth(p.y,26,collarStart)];
    });
  section('tail',[[tail,seal(-28,1,true)]],null,p=>['Tail','TailTip',smooth(p.y,36,64)]);
  // Continue the cut edge of each foot up the shin. The painted
  // toes and every point on the support plane stay on the foot joint.
  const instep={rows:16,fn:({p,n},t)=>{
    const side=Math.sign(p.x),y=5.45+24.55*t;
    const a=Math.atan2((p.z-1)/16,(p.x-27*side)/10);
    const c=Math.cos(a),s=Math.sin(a);
    const h=smooth(y,5.45,14),u=Math.max(0,(y-19)/11);
    const radius=(9.3+2.1*smooth(y,12,19))*Math.sqrt(1-u*u);
    const pos=v(lerp(p.x,23*side+c*radius,h),y,lerp(p.z,s*radius,h));
    const axis=v(c*(1-u),u-.18*smooth(y,12,17)*(1-smooth(y,17,20)),s*(1-u));
    return {p:pos,n:n.clone().lerp(axis.normalize(),h).normalize()};
  }};
  section('feet',[[p=>5.45-p.y,aligned?instep:dome(1,p=>v(Math.sign(p.x)*27,11,1),5)]],null,p=>{
    const side=p.x>0?'L':'R';
    if(!aligned||p.y<=5.45)return ['PawH'+side];
    if(p.y<13)return ['PawH'+side,'Hock'+side,smooth(p.y,5.45,13)];
    return ['Hock'+side,'Shin'+side,smooth(p.y,13,19)];
  });

  // Loft closed, tapered limb sections through shoulder/elbow/paw and
  // hip/knee/hock. Each ring follows the two nearest joints, not the belly.
  function limb(side,fore,haunch=false){
    const s=side==='L'?1:-1,axis=fore?22:23;
    const names=(fore?['Arm','Fore','PawF']:['Thigh','Shin','Hock']).map(n=>n+side);
    const [top,mid,end]=fore?[60,45,30]:[32,19,8];
    const arc=[names[0],'ArmBend'+side,'ForeArc'+side,'ForeBend'+side,names[2]];
    // Separate the round haunch from the folding shin. Bending the knee
    // can now never shear a cross-section through the top of the thigh.
    const profile=haunch?Array.from({length:33},(_,i)=>{
      const a=Math.PI*i/32,r=i===32?0:Math.sin(a);
      // Narrow the haunch here so the shin and pad inherit no lateral scale.
      return [32+21.4*Math.cos(a),16.45*r,21.4*r];
    }):aligned?
      [[69,0,0],[68,4.3,4.4],[66,7.3,7.5],[63,9.5,9.8],[60,10.4,10.8],
       [57,10.5,10.9],[53,10.35,10.75],[49,10.05,10.45],[45,9.6,10],
       [41,9.1,9.45],[37,8.4,8.95],[34,8.35,8.8],[32,8.95,9.2,.25],
       // Carry the round palm past the wrist before tapering to the same
       // flat contact ring. The last column is the forward offset.
       [30,9.65,9.9,.85],[28.5,9.91,10.55,1.6],[27,10,11,2.25],
       [25.5,9.82,11.1,3],[24,9.32,10.68,3.7],[22.8,8.18,9.72,4.08],
       [21.95,7,8.52,4.2],[21.6,6.15,7.55,4.2],[21.6,0,0,4.2]]:
      fore?
      [[70,0,0],[69,5,5],[66,9,9],[62,10.7,11],[57,11,11.5],[50,10.7,11.3],
       [45,10,10.5],[40,9.3,9.8],[34,8.7,9.2],[30,8.4,8.9],[26,7.5,8],[23,5,5.5],[21.5,0,0]]:
      [[51,0,0],[49,7,8],[45,12,14],[40,15,17],[34,16.5,18.2],[29,16,17.8],
       [24,14.8,16.4],[19,13,14.5],[15,11,12],[11,9.1,10.5],[8,8,9],[5,6,7],[3.5,0,0]];
    const slices=aligned?64:28;
    let prev;
    for(let j=0;j<profile.length;j++){
      const [y,w,d,center=0]=profile[j],row=[];
      const [,pw,pd,pc=0]=profile[Math.max(j-1,0)],[,nw,nd,nc=0]=profile[Math.min(j+1,profile.length-1)];
      const dy=profile[Math.max(j-1,0)][0]-profile[Math.min(j+1,profile.length-1)][0];
      for(let k=0;k<slices;k++){
        const a=2*Math.PI*k/slices,cos=Math.cos(a),sin=Math.sin(a);
        const point=v(axis*s+cos*w,y,center+sin*d);
        const norm=w===0?v(0,j?-1:1,0):v(cos,(nw-pw+nd-pd)/2/dy,sin*w/d).normalize();
        if(aligned&&fore&&w&&y<=34){
          norm.set(cos,(cos*cos*(nw-pw)+sin*w/d*(sin*(nd-pd)+nc-pc))/dy,sin*w/d).normalize();
          // Two shallow notches separate the three rounded finger tips.
          // Their depth never changes the height of the support plane.
          const x=cos*w,dist=Math.abs(x)-2.7;
          const groove=.55*Math.exp(-((dist/.92)**2))*smooth(point.z,7,13);
          point.z-=groove;
          norm.x-=norm.z*2*groove*Math.sign(x)*dist/(.92**2);
          norm.normalize();
        }
        if(haunch){
          // The top stays round while the lower pole follows the folding knee.
          row.push(vertex(point,norm,gold,names[0],'ThighBend'+side,1-smooth(y,13,36)));
        }else if(aligned&&fore){
          const f=MathUtils.clamp((top-y)/7.5,0,4),i=Math.min(3,Math.floor(f));
          row.push(vertex(point,norm,gold,arc[i],arc[i+1],f-i));
        }else{
          const t=aligned||y<mid?1:0;
          const mix=MathUtils.clamp(t?(mid-y)/(mid-end):(top-y)/(top-mid),0,1);
          row.push(vertex(point,norm,gold,names[t],names[t+1],mix));
        }
      }
      if(prev)for(let k=0;k<slices;k++){
        const i=(k+1)%slices;
        if(j>1)faces.push(prev[k],prev[i],row[k]);
        if(j<profile.length-1)faces.push(prev[i],row[i],row[k]);
      }
      prev=row;
    }
  }
  for(const side of ['L','R']){limb(side,true);limb(side,false,!!aligned);}
  if(ids.some(id=>id==null))throw Error('Unknown joint');
  return {pos:new Float32Array(pos),normal:new Float32Array(normal),uv:new Float32Array(uv),
    ids:new Uint8Array(ids),weights:new Uint8Array(weights),faces:new Uint32Array(faces),parts};
}
