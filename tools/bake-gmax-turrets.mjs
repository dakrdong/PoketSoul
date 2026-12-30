// Generate angle-indexed 2D pixel-art turret sprite atlases (3 tiers x 16 yaw x 7 tilt = 336 cells)
// and strip baked-in fixed cannons from Gigantamax body sheets so 16 independent 2D turrets
// can rotate, telescope, recoil, and track Pikachu in real time with zero double-cannon ghosting.
import {copyFileSync,existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';

const BACKUP='/Users/t8g-2410-pn-005/.gemini/antigravity/brain/8b2d9dc5-e6b3-4167-b1ad-58a0b4271e14/scratch/gmax_orig/';
mkdirSync(BACKUP,{recursive:true});

const ANGLES=[-30,0,30,60];
const gmaxMeta=JSON.parse(readFileSync('sprites/companion/gmax/gmax.json','utf8'));

// Exact unified Blastoise/Gigantamax steel & carapace palette matching normalized gmax_*.png!
const C={
  outline: [0x14,0x20,0x30,255], // canonical #142030 matching Blastoise look_0 & gmax
  boreDeep:[0x1d,0x14,0x28,255], // shader detects bore interior for heat glow!
  boreWall:[0x2e,0x22,0x3c,255],
  steel0:  [0x53,0x5c,0x65,255], // deepest steel shadow
  steel1:  [0x84,0x90,0x96,255], // dark steel
  steel2:  [0xab,0xb8,0xba,255], // mid steel
  steel3:  [0xd6,0xdf,0xd9,255], // bright steel highlight
  // Unified carapace-matched brown armored mount sockets matching normalized gmax_*.png 1:1!
  collar0: [0x50,0x36,0x26,255], // deep carapace shadow
  collar1: [0x7a,0x52,0x37,255], // mid carapace brown
  collar2: [0xa0,0x6d,0x49,255], // lit carapace highlight
};

function setPx(png,x,y,rgba){
  if(x<0||x>=png.width||y<0||y>=png.height)return;
  const i=(y*png.width+x)*4;
  png.data[i]=rgba[0];png.data[i+1]=rgba[1];png.data[i+2]=rgba[2];png.data[i+3]=rgba[3];
}
function getPx(png,x,y){
  if(x<0||x>=png.width||y<0||y>=png.height)return [0,0,0,0];
  const i=(y*png.width+x)*4;
  return [png.data[i],png.data[i+1],png.data[i+2],png.data[i+3]];
}

// ============================================================================
// PART 1: RENDER 336 ANGLE-INDEXED 2D PIXEL-ART TURRET SPRITES
// 3 classes (main / medium / small) x 16 screen azimuths x 7 depth tilts!
// Pivot (hinge socket center) is locked at exact (cellW/2, cellH/2).
// Light is fixed at top-left-front so shading stays consistent with the meadow!
// ============================================================================
const YAW_STEPS=16;
const TILT_DEGS=[75,50,25,0,-25,-50,-75]; // +75 = aiming straight at camera (muzzle facing viewer!)
const LIGHT=(()=>{
  const lx=-0.42,ly=0.78,lz=0.46,len=Math.hypot(lx,ly,lz);
  return [lx/len,ly/len,lz/len];
})();

function dot3(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function norm3(v){const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l];}
function cross3(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}

// Raycast a single orthographic pixel-art turret cell at exact (roll, tilt).
// Camera looks along -Z, +X right, +Y up, +Z toward viewer.
function renderTurretCell(spec,rollRad,tiltRad){
  const {size,R,L,isMain}=spec;
  const png=new PNG({width:size,height:size});
  const cx=size/2,cy=size/2;

  // Barrel axis D in camera space (pivot at 0,0,0 -> muzzle at L*D):
  // roll=0 -> straight UP (+Y); roll=pi/2 -> RIGHT (+X)
  const ct=Math.cos(tiltRad),st=Math.sin(tiltRad);
  const D=[Math.sin(rollRad)*ct, Math.cos(rollRad)*ct, st];
  // Orthonormal basis (U, V, D)
  const ref=Math.abs(D[1])<0.9?[0,1,0]:[1,0,0];
  const U=norm3(cross3(ref,D));
  const V=cross3(D,U);

  // Segment specs along axis s in [s0, s1]: outer radius rOut, inner bore rIn, kind
  const boreR=isMain?R*0.64:R*0.60;
  const segs=isMain?[
    // Carapace-colored armored base mount dome so cannon emerges naturally from the brown shell!
    {kind:'ball', center:-0.08*L, rOut:R*1.16},
    // Rear reinforced breech cylinder (capped solid behind bore)
    {kind:'cyl',  s0:0.04*L,  s1:0.44*L, rOut:R*1.04, rIn:0, shade:-0.12},
    // Mid barrel shaft (hollow front cap so +75° front view shows deep bore!)
    {kind:'cyl',  s0:0.42*L,  s1:0.84*L, rOut:R*0.95, rIn:boreR, shade:0.02},
    // Mid reinforcement collar band
    {kind:'cyl',  s0:0.56*L,  s1:0.68*L, rOut:R*1.06, rIn:boreR, shade:-0.08},
    // Heavy muzzle lip ring with hollow bore!
    {kind:'lip',  s0:0.82*L,  s1:1.00*L, rOut:R*1.11, rIn:boreR},
    // Hollow dark bore cavity inside barrel (bottom at 0.47L sits in front of breech cap 0.44L!)
    {kind:'bore', s0:0.47*L,  s1:1.00*L, rOut:boreR},
  ]:[
    {kind:'ball', center:-0.08*L, rOut:R*1.14},
    {kind:'cyl',  s0:0.04*L,  s1:0.44*L, rOut:R*0.94, rIn:0, shade:-0.06},
    {kind:'cyl',  s0:0.42*L,  s1:0.84*L, rOut:R*0.94, rIn:boreR, shade:0.0},
    {kind:'lip',  s0:0.80*L,  s1:1.00*L, rOut:R*1.11, rIn:boreR},
    {kind:'bore', s0:0.47*L,  s1:1.00*L, rOut:boreR},
  ];

  // Pixel grid raycast: ray origin (px, py, +100), direction (0, 0, -1) -> maximize hit z!
  // Oversample 1x at pixel center for razor-sharp 1px pixel art.
  const hitKind=new Uint8Array(size*size); // 0=empty, 1=steel, 2=collar, 3=bore
  const hitColor=new Array(size*size);

  for(let py=0;py<size;py++){
    const wy=cy-0.5-py; // +Y up
    for(let px=0;px<size;px++){
      const wx=px+0.5-cx; // +X right
      let bestZ=-1e9, bestCol=null, bestKind=0;

      // Helper: test intersection of vertical z-line (wx, wy, z) with sphere at c*D of radius r
      const testBall=(sc,r)=>{
        const bx=D[0]*sc,by=D[1]*sc,bz=D[2]*sc;
        const dx=wx-bx,dy=wy-by,d2=dx*dx+dy*dy;
        if(d2>r*r)return;
        const dz=Math.sqrt(r*r-d2);
        const hz=bz+dz;
        if(hz>bestZ){
          bestZ=hz;
          const n=[dx/r,dy/r,dz/r];
          const ndl=dot3(n,LIGHT);
          bestCol=ndl>0.46?C.collar2:ndl>-0.08?C.collar1:C.collar0;
          bestKind=2;
        }
      };

      // Helper: test cylinder/ring along D from s0..s1 with outer radius rOut, inner hole rIn
      // Point P(z) = (wx, wy, z). Project onto (U, V, D):
      // u(z) = u0 + Uz*z, v(z) = v0 + Vz*z, s(z) = s0_ + Dz*z
      const u0=wx*U[0]+wy*U[1], uz=U[2];
      const v0=wx*V[0]+wy*V[1], vz=V[2];
      const sBase=wx*D[0]+wy*D[1], dzD=D[2];

      const testCyl=(seg)=>{
        const {s0,s1,rOut,rIn=0,kind,shade=0}=seg;
        // 1) Lateral curved surface: u(z)^2 + v(z)^2 = rOut^2
        const a=uz*uz+vz*vz;
        const b=2*(u0*uz+v0*vz);
        const c=u0*u0+v0*v0-rOut*rOut;
        if(a>1e-8){
          const disc=b*b-4*a*c;
          if(disc>=0){
            const sq=Math.sqrt(disc);
            const zFront=(-b+sq)/(2*a); // larger z = closer to camera
            const zBack=(-b-sq)/(2*a);
            if(kind==='bore'){
              // Inside wall of bore -> take the BACK surface of the inner cylinder!
              const s=sBase+dzD*zBack;
              if(s>=s0&&s<=s1&&zBack>bestZ){
                bestZ=zBack;
                // Deeper inside bore -> darker!
                const depth=(s1-s)/(s1-s0);
                bestCol=depth>0.45?C.boreDeep:C.boreWall;
                bestKind=3;
              }
            }else{
              const s=sBase+dzD*zFront;
              if(s>=s0&&s<=s1&&zFront>bestZ){
                bestZ=zFront;
                const pu=u0+uz*zFront,pv=v0+vz*zFront;
                const n=norm3([
                  (pu*U[0]+pv*V[0])/rOut,
                  (pu*U[1]+pv*V[1])/rOut,
                  (pu*U[2]+pv*V[2])/rOut
                ]);
                const ndl=dot3(n,LIGHT)+shade+(kind==='lip'?0.08:0);
                bestCol=ndl>0.52?C.steel3:ndl>0.12?C.steel2:ndl>-0.28?C.steel1:C.steel0;
                bestKind=1;
              }
            }
          }
        }
        // 2) End caps at s=s0 (rear) and s=s1 (front) if |dzD| > 1e-6
        if(Math.abs(dzD)>1e-6){
          for(const [capS,sign] of [[s1,1],[s0,-1]]){
            // Only test front-facing cap! (normal = sign*D; front-facing when sign*dzD > 0)
            if(kind==='bore'&&sign>0)continue; // open front of bore!
            if(kind==='bore'&&sign<0){
              // Deep flat bottom of bore cavity
              const z=(capS-sBase)/dzD;
              const pu=u0+uz*z,pv=v0+vz*z;
              if(pu*pu+pv*pv<=rOut*rOut&&z>bestZ){
                bestZ=z;bestCol=C.boreDeep;bestKind=3;
              }
              continue;
            }
            if(sign*dzD<=0)continue;
            const z=(capS-sBase)/dzD;
            const pu=u0+uz*z,pv=v0+vz*z,rr=pu*pu+pv*pv;
            if(rr<=rOut*rOut&&rr>=rIn*rIn&&z>bestZ){
              bestZ=z;
              const n=[D[0]*sign,D[1]*sign,D[2]*sign];
              const ndl=dot3(n,LIGHT)+(kind==='lip'&&sign>0?0.16:shade);
              bestCol=ndl>0.48?C.steel3:ndl>0.10?C.steel2:ndl>-0.25?C.steel1:C.steel0;
              bestKind=1;
            }
          }
        }
      };

      for(const seg of segs){
        if(seg.kind==='ball')testBall(seg.center??0,seg.rOut);
        else testCyl(seg);
      }
      if(bestCol){
        const idx=py*size+px;
        hitKind[idx]=bestKind;
        hitColor[idx]=bestCol;
      }
    }
  }

  // Write shaded pixels + crisp 1px dark outline (#172031) matching Gigantamax pixel style!
  for(let y=0;y<size;y++){
    for(let x=0;x<size;x++){
      const idx=y*size+x;
      if(hitKind[idx]){
        // Add crisp 1px inner rim around bore lip transition for sharp comic/pixel readability
        let col=hitColor[idx];
        if(hitKind[idx]===1){
          const adjBore=
            (x>0&&hitKind[idx-1]===3)||(x<size-1&&hitKind[idx+1]===3)||
            (y>0&&hitKind[idx-size]===3)||(y<size-1&&hitKind[idx+size]===3);
          if(adjBore&&col===C.steel1)col=C.steel0;
        }
        setPx(png,x,y,col);
      }else{
        const adj=
          (x>0&&hitKind[idx-1]>0)||(x<size-1&&hitKind[idx+1]>0)||
          (y>0&&hitKind[idx-size]>0)||(y<size-1&&hitKind[idx+size]>0);
        if(adj)setPx(png,x,y,C.outline);
      }
    }
  }
  return png;
}

console.log('=== STEP 1: GENERATING 336 ANGLE-INDEXED 2D TURRET SPRITES ===');
const TIERS=[
  {name:'main',   size:72, R:10.5, L:26.0, isMain:true},
  {name:'medium', size:48, R:6.2,  L:16.5, isMain:false},
  {name:'small',  size:36, R:3.9,  L:11.5, isMain:false},
];
const turretMeta={
  yawSteps:YAW_STEPS,
  tiltDegs:TILT_DEGS,
  tiers:{},
};
for(const spec of TIERS){
  const W=spec.size*YAW_STEPS, H=spec.size*TILT_DEGS.length;
  const sheet=new PNG({width:W,height:H});
  for(let ti=0;ti<TILT_DEGS.length;ti++){
    const tiltRad=TILT_DEGS[ti]*Math.PI/180;
    for(let yi=0;yi<YAW_STEPS;yi++){
      const rollRad=yi*Math.PI*2/YAW_STEPS;
      const cell=renderTurretCell(spec,rollRad,tiltRad);
      PNG.bitblt(cell,sheet,0,0,spec.size,spec.size,yi*spec.size,ti*spec.size);
    }
  }
  writeFileSync(`sprites/companion/gmax/turret_${spec.name}.png`,PNG.sync.write(sheet));
  turretMeta.tiers[spec.name]={w:spec.size,h:spec.size,cols:YAW_STEPS,rows:TILT_DEGS.length,R:spec.R,L:spec.L};
  console.log(`  turret_${spec.name}.png: ${W}x${H} (${YAW_STEPS}x${TILT_DEGS.length} = ${YAW_STEPS*TILT_DEGS.length} angles)`);
}
writeFileSync('sprites/companion/gmax/turrets.json',JSON.stringify(turretMeta,null,2)+'\n');

// ============================================================================
// PART 2: SMART STRIPPING OF BAKED-IN FIXED CANNONS FROM GMAX BODY ATLASES
// Preserves claws, white carapace rim, blue skin, cream belly, red veins 100%!
// ============================================================================
console.log('=== STEP 2: STRIPPING FIXED CANNONS FROM GMAX BODY ATLASES ===');

const hexKey=(r,g,b)=>((r<<16)|(g<<8)|b);
const STEEL_MID_DARK=new Set([0x535c65,0x849096,0xabb8ba]);
const STEEL_ALL =new Set([0x535c65,0x849096,0xabb8ba,0xd6dfd9,0xfff8df]);
const SHELL_SET =new Set([0x60412f,0x815538,0x412d25,0xa5734e,0xcc2238,0x8a1426,0xff4055]);
const BELLY_SET =new Set([0xefd59d,0xd4b888,0xc99965,0xad8e64,0xffe6af]);
// Pure purple-blue Gigantamax skin (excludes cool steel reflection greys 4d6a96/6489bb!)
const PURE_SKIN =new Set([0x4a528f,0x616cb3,0x828fd4,0x353b6e,0xa6b2e8]);
const BLUE_TINT =new Set([0x6489bb,0x4d6a96,0x37507a,0x7aa2ce,0xa5c6e0]);
const DARK_OUTLINE=new Set([0x172031,0x293653]);

function stripCannonsFromCell(png,x0,y0,w,h,poseName){
  // Copy cell pixels into flat arrays for fast connected-component analysis
  const n=w*h;
  const rgba=new Uint8Array(n*4);
  const key=new Int32Array(n);
  let minY=h,maxY=0;
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const si=((y0+y)*png.width+(x0+x))*4;
      const di=(y*w+x)*4;
      const a=png.data[si+3];
      rgba[di]=png.data[si];rgba[di+1]=png.data[si+1];rgba[di+2]=png.data[si+2];rgba[di+3]=a;
      if(a>=128){
        key[y*w+x]=hexKey(rgba[di],rgba[di+1],rgba[di+2]);
        if(y<minY)minY=y;
        if(y>maxY)maxY=y;
      }else{
        key[y*w+x]=-1;
      }
    }
  }
  const bh=Math.max(1,maxY-minY);
  // Claws sit at the bottom ~22% of standing poses (and edge of fell/stun).
  const clawCutY=poseName==='salvo_seat'||poseName==='radial_spin'?maxY-bh*0.08:maxY-bh*0.24;

  // Step A: Find connected components of PURE mid/dark steel (STEEL_MID_DARK) ONLY!
  // Because the white carapace rim is dominated by d6dfd9, seeding components on STEEL_MID_DARK
  // prevents embedded shell cannons from ever merging into the white rim!
  const visited=new Uint8Array(n);
  const removeMask=new Uint8Array(n);
  const queue=new Int32Array(n);

  for(let i=0;i<n;i++){
    if(visited[i]||!STEEL_MID_DARK.has(key[i]))continue;
    let head=0,tail=0;
    queue[tail++]=i;
    visited[i]=1;
    let count=0,darkSteel=0,sumY=0,compMinY=h;
    let touchTrans=0,touchShell=0,touchBody=0,touchBelly=0;
    const members=[];

    while(head<tail){
      const cur=queue[head++];
      members.push(cur);
      count++;
      const cx=cur%w,cy=(cur/w)|0;
      sumY+=cy;
      if(cy<compMinY)compMinY=cy;
      if(key[cur]===0x535c65||key[cur]===0x849096)darkSteel++;

      const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
      for(const [dx,dy] of dirs){
        const nx=cx+dx,ny=cy+dy;
        if(nx<0||nx>=w||ny<0||ny>=h){touchTrans++;continue;}
        const nb=ny*w+nx,nk=key[nb];
        if(STEEL_MID_DARK.has(nk)){
          if(!visited[nb]){visited[nb]=1;queue[tail++]=nb;}
        }else if(nk<0){
          touchTrans++;
        }else if(SHELL_SET.has(nk)){
          touchShell++;
        }else if(BELLY_SET.has(nk)){
          touchBelly++;
        }else if(PURE_SKIN.has(nk)){
          touchBody++;
        }else if(DARK_OUTLINE.has(nk)||BLUE_TINT.has(nk)||nk===0xd6dfd9||nk===0xfff8df){
          for(let step=2;step<=6;step++){
            const x2=cx+dx*step,y2=cy+dy*step;
            if(x2<0||x2>=w||y2<0||y2>=h){touchTrans++;break;}
            const k2=key[y2*w+x2];
            if(DARK_OUTLINE.has(k2)||BLUE_TINT.has(k2)||k2===0xd6dfd9||k2===0xfff8df)continue;
            if(k2<0){touchTrans++;break;}
            if(SHELL_SET.has(k2)){touchShell++;break;}
            if(BELLY_SET.has(k2)){touchBelly++;break;}
            if(PURE_SKIN.has(k2)){touchBody++;break;}
            if(STEEL_MID_DARK.has(k2))break;
          }
        }
      }
    }

    const avgY=sumY/count;
    // White carapace rim ALWAYS wraps the lower/outer border between brown shell AND purple legs/arms/tail!
    // Never remove any component touching BOTH brown shell & purple skin unless it's the top central cannon above the head!
    // Strict white carapace rim protection: NEVER remove rim touching purple limbs!
    const isTopMainCannon=compMinY<minY+bh*0.26&&touchShell>=8&&darkSteel>=40&&avgY<minY+bh*0.48;
    const isBellyRim=touchBelly>=3||(!isTopMainCannon&&touchBody>=8&&touchShell>=2);
    const isClaw=(avgY>maxY-18&&poseName!=='salvo_seat'&&poseName!=='radial_spin')||(avgY>clawCutY&&touchBody>0&&touchShell<=2);
    const isFaceDetail=count<24&&touchBody>0&&touchShell===0&&touchTrans<4;
    const isCannon=!isBellyRim&&!isClaw&&!isFaceDetail&&(
      isTopMainCannon||
      (touchTrans>=6&&touchTrans>touchBody*1.5&&count>=6)||
      (touchShell>=4&&touchBelly===0&&touchBody<=6&&count>=6)||
      (compMinY<minY+bh*0.42&&touchShell>=2&&touchTrans>=2&&touchBody<=4&&count>=4)
    );
    if(isCannon){
      for(const m of members)removeMask[m]=1;
    }
  }

  // Absorb bright steel highlights (d6dfd9 / fff8df) & cool steel reflections (BLUE_TINT)
  // that belong strictly to removed cannons (never touching belly or white rim on purple skin!).
  for(let pass=0;pass<6;pass++){
    let changed=false;
    for(let i=0;i<n;i++){
      if(removeMask[i])continue;
      const k=key[i];
      if(!BLUE_TINT.has(k)&&k!==0xd6dfd9&&k!==0xfff8df)continue;
      const cx=i%w,cy=(i/w)|0;
      let remAdj=0,skinAdj=0,bellyAdj=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const nx=cx+dx,ny=cy+dy;
        if(nx>=0&&nx<w&&ny>=0&&ny<h){
          const nb=ny*w+nx;
          if(removeMask[nb])remAdj++;
          else if(PURE_SKIN.has(key[nb]))skinAdj++;
          else if(BELLY_SET.has(key[nb]))bellyAdj++;
        }
      }
      if(remAdj>=3&&skinAdj===0&&bellyAdj===0){removeMask[i]=1;changed=true;}
    }
    if(!changed)break;
  }

  // Step B: Also mark dark muzzle cavities & outlines that ONLY touch removed cannons or transparent sky!
  const keptNonDark=new Uint8Array(n);
  for(let i=0;i<n;i++){
    if(key[i]>=0&&!removeMask[i]&&!DARK_OUTLINE.has(key[i]))keptNonDark[i]=1;
  }
  const distKept=new Uint8Array(n).fill(99);
  {
    let head=0,tail=0;
    for(let i=0;i<n;i++)if(keptNonDark[i]){distKept[i]=0;queue[tail++]=i;}
    while(head<tail){
      const cur=queue[head++],d=distKept[cur];
      if(d>=6)continue;
      const cx=cur%w,cy=(cur/w)|0;
      for(const nb of [cx>0?cur-1:-1,cx<w-1?cur+1:-1,cy>0?cur-w:-1,cy<h-1?cur+w:-1]){
        if(nb>=0&&distKept[nb]>d+1){distKept[nb]=d+1;queue[tail++]=nb;}
      }
    }
  }
  for(let i=0;i<n;i++){
    if(DARK_OUTLINE.has(key[i])&&distKept[i]>1){
      const cx=i%w,cy=(i/w)|0;
      let nearRem=false;
      for(let dy=-3;dy<=3&&!nearRem;dy++)for(let dx=-3;dx<=3;dx++){
        const nx=cx+dx,ny=cy+dy;
        if(nx>=0&&nx<w&&ny>=0&&ny<h&&removeMask[ny*w+nx]){nearRem=true;break;}
      }
      if(nearRem)removeMask[i]=1;
    }
  }
  // Flood-remove any remaining dark bore cavities / outlines connected to removed cannons with distKept > 1
  for(let pass=0;pass<14;pass++){
    let changed=false;
    for(let i=0;i<n;i++){
      if(removeMask[i]||!DARK_OUTLINE.has(key[i])||distKept[i]<=1)continue;
      const cx=i%w,cy=(i/w)|0;
      for(const nb of [cx>0?i-1:-1,cx<w-1?i+1:-1,cy>0?i-w:-1,cy<h-1?i+w:-1]){
        if(nb>=0&&removeMask[nb]){removeMask[i]=1;changed=true;break;}
      }
    }
    if(!changed)break;
  }

  // Step C: Decide for each removed pixel whether to erase to transparent (protruding cannon)
  // or inpaint with surrounding brown carapace shell (cannon socket embedded on shell!).
  // Flood-fill from transparent background through removeMask: anything reachable from sky -> transparent!
  // Anything NOT reachable from sky (enclosed inside shell) -> inpaint with nearest brown shell color!
  const skyReach=new Uint8Array(n);
  {
    let head=0,tail=0;
    for(let i=0;i<n;i++){
      if(key[i]<0){skyReach[i]=1;queue[tail++]=i;}
    }
    while(head<tail){
      const cur=queue[head++];
      const cx=cur%w,cy=(cur/w)|0;
      for(const nb of [cx>0?cur-1:-1,cx<w-1?cur+1:-1,cy>0?cur-w:-1,cy<h-1?cur+w:-1]){
        if(nb>=0&&!skyReach[nb]&&removeMask[nb]){
          skyReach[nb]=1;queue[tail++]=nb;
        }
      }
    }
  }

  // Erase sky-reachable removed pixels to transparent
  for(let i=0;i<n;i++){
    if(removeMask[i]&&skyReach[i]){
      rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=rgba[i*4+3]=0;
      key[i]=-1;
    }
  }

  // Inpaint enclosed cannon sockets inside the brown carapace using iterative nearest-shell diffusion
  const fillTodo=[];
  for(let i=0;i<n;i++)if(removeMask[i]&&!skyReach[i])fillTodo.push(i);
  if(fillTodo.length){
    const filled=new Uint8Array(n);
    for(let i=0;i<n;i++)if(!removeMask[i]&&key[i]>=0&&!DARK_OUTLINE.has(key[i]))filled[i]=1;
    for(let iter=0;iter<24;iter++){
      const newly=[];
      for(const i of fillTodo){
        if(filled[i])continue;
        const cx=i%w,cy=(i/w)|0;
        let pick=-1;
        for(const nb of [cx>0?i-1:-1,cx<w-1?i+1:-1,cy>0?i-w:-1,cy<h-1?i+w:-1]){
          if(nb>=0&&filled[nb]&&SHELL_SET.has(key[nb])){pick=nb;break;}
        }
        if(pick<0){
          for(const nb of [cx>0?i-1:-1,cx<w-1?i+1:-1,cy>0?i-w:-1,cy<h-1?i+w:-1]){
            if(nb>=0&&filled[nb]){pick=nb;break;}
          }
        }
        if(pick>=0)newly.push([i,pick]);
      }
      if(!newly.length)break;
      for(const [i,pick] of newly){
        rgba[i*4]=rgba[pick*4];rgba[i*4+1]=rgba[pick*4+1];rgba[i*4+2]=rgba[pick*4+2];rgba[i*4+3]=255;
        key[i]=key[pick];filled[i]=1;
      }
    }
    // Any remaining enclosed pixel -> dark carapace brown #412d25
    for(const i of fillTodo){
      if(!filled[i]){
        rgba[i*4]=0x41;rgba[i*4+1]=0x2d;rgba[i*4+2]=0x25;rgba[i*4+3]=255;
        key[i]=0x412d25;
      }
    }
  }

  // Step C2: Carapace Dome Smoothness Pass (eliminates jagged cutout spikes & concave notches!)
  // 1) Trim thin 1-3px jagged brown shell spikes left behind around stripped cannon sockets.
  const nearRemoved=new Uint8Array(n);
  for(let i=0;i<n;i++){
    if(!removeMask[i])continue;
    const cx=i%w,cy=(i/w)|0;
    for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){
      const nx=cx+dx,ny=cy+dy;
      if(nx>=0&&nx<w&&ny>=0&&ny<h)nearRemoved[ny*w+nx]=1;
    }
  }
  for(let pass=0;pass<4;pass++){
    const trim=[];
    for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
      if(y>maxY-12)continue;
      const i=y*w+x;
      if(!nearRemoved[i]||key[i]<0)continue;
      if(!SHELL_SET.has(key[i])&&!DARK_OUTLINE.has(key[i]))continue;
      // Count solid neighbors in 5x5 window; thin spikes sticking into sky have <= 9 solid pixels!
      let solid=0,sky=0;
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const k=key[(y+dy)*w+(x+dx)];
        if(k>=0)solid++;else sky++;
      }
      if(solid<=10&&sky>=12)trim.push(i);
    }
    if(!trim.length)break;
    for(const i of trim){rgba[i*4]=rgba[i*4+1]=rgba[i*4+2]=rgba[i*4+3]=0;key[i]=-1;}
  }
  // 2) Close concave notches cut into the brown carapace dome (bridge up to 14px across shell rims!)
  for(let pass=0;pass<4;pass++){
    const fill=[];
    for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){
      const i=y*w+x;
      if(key[i]>=0||!nearRemoved[i])continue;
      // Check if bracketed by SHELL_SET on opposite sides (horizontal, vertical, or diagonals)
      let hits=0,sample=-1;
      for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
        let posHit=-1,negHit=-1;
        for(let s=1;s<=9;s++){
          const nx=x+dx*s,ny=y+dy*s;
          if(nx>=0&&nx<w&&ny>=0&&ny<h&&SHELL_SET.has(key[ny*w+nx])){posHit=ny*w+nx;break;}
        }
        for(let s=1;s<=9;s++){
          const nx=x-dx*s,ny=y-dy*s;
          if(nx>=0&&nx<w&&ny>=0&&ny<h&&SHELL_SET.has(key[ny*w+nx])){negHit=ny*w+nx;break;}
        }
        if(posHit>=0&&negHit>=0){hits++;sample=posHit;}
      }
      if(hits>=2){
        fill.push([i,sample]);
      }
    }
    if(!fill.length)break;
    for(const [i,s] of fill){
      // Use clean mid/dark carapace brown (avoid cloning bright red vein into fills)
      const sk=key[s];
      const useDark=sk===0x412d25||sk===0xcc2238||sk===0x8a1426||sk===0xff4055;
      rgba[i*4]=useDark?0x60:rgba[s*4];
      rgba[i*4+1]=useDark?0x41:rgba[s*4+1];
      rgba[i*4+2]=useDark?0x2f:rgba[s*4+2];
      rgba[i*4+3]=255;
      key[i]=useDark?0x60412f:sk;
    }
  }
  // 3) Clean remaining dark-outline-only dents inside shell (replace dark pixels surrounded by shell with dark brown)
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x;
    if(!nearRemoved[i]||!DARK_OUTLINE.has(key[i]))continue;
    let sh=0,sk=0,bd=0;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const k=key[(y+dy)*w+(x+dx)];
      if(SHELL_SET.has(k))sh++;else if(k<0)sk++;else if(PURE_SKIN.has(k)||BELLY_SET.has(k))bd++;
    }
    if(sh>=14&&sk===0&&bd===0){
      rgba[i*4]=0x41;rgba[i*4+1]=0x2d;rgba[i*4+2]=0x25;rgba[i*4+3]=255;
      key[i]=0x412d25;
    }
  }

  // Step D: Restore crisp 1px #172031 outline wherever a non-dark kept pixel now touches transparent sky!
  const addOutline=[];
  for(let y=1;y<h-1;y++){
    for(let x=1;x<w-1;x++){
      const i=y*w+x;
      if(key[i]>=0)continue;
      let adjKept=false;
      for(const nb of [i-1,i+1,i-w,i+w]){
        if(key[nb]>=0&&!DARK_OUTLINE.has(key[nb])){adjKept=true;break;}
      }
      if(adjKept)addOutline.push(i);
    }
  }
  for(const i of addOutline){
    rgba[i*4]=0x17;rgba[i*4+1]=0x20;rgba[i*4+2]=0x31;rgba[i*4+3]=255;
    key[i]=0x172031;
  }

  // Step E: Keep ONLY the main connected body component (and any huge body limb > 500px);
  // removes 100% of floating detached muzzle rings & dust left in the sky!
  const seen=new Uint8Array(n);
  const islands=[];
  for(let i=0;i<n;i++){
    if(seen[i]||key[i]<0)continue;
    let head=0,tail=0;
    queue[tail++]=i;seen[i]=1;
    const island=[];
    while(head<tail){
      const cur=queue[head++];
      island.push(cur);
      const cx=cur%w,cy=(cur/w)|0;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(!dx&&!dy)continue;
        const nx=cx+dx,ny=cy+dy;
        if(nx>=0&&nx<w&&ny>=0&&ny<h){
          const nb=ny*w+nx;
          if(!seen[nb]&&key[nb]>=0){seen[nb]=1;queue[tail++]=nb;}
        }
      }
    }
    islands.push(island);
  }
  islands.sort((a,b)=>b.length-a.length);
  for(let idx=1;idx<islands.length;idx++){
    if(islands[idx].length<500){
      // Never erase detached foot/claw tips near the ground baseline!
      let imaxY=0;
      for(const p of islands[idx]){const py=(p/w)|0;if(py>imaxY)imaxY=py;}
      if(imaxY<maxY-bh*0.30){
        for(const p of islands[idx]){rgba[p*4]=rgba[p*4+1]=rgba[p*4+2]=rgba[p*4+3]=0;key[p]=-1;}
      }
    }
  }

  // Write back cleaned cell
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const si=(y*w+x)*4;
      const di=((y0+y)*png.width+(x0+x))*4;
      png.data[di]=rgba[si];png.data[di+1]=rgba[si+1];png.data[di+2]=rgba[si+2];png.data[di+3]=rgba[si+3];
    }
  }
}

const poseEntries=Object.entries(gmaxMeta.poses);
for(const angle of ANGLES){
  const dest=`sprites/companion/gmax/gmax_${angle}.png`;
  const bak=`${BACKUP}gmax_${angle}.png`;
  if(!existsSync(bak))copyFileSync(dest,bak);
  const png=PNG.sync.read(readFileSync(bak));
  for(const [poseName,pi] of poseEntries){
    for(let dir=0;dir<8;dir++){
      const cell=pi*8+dir;
      const cx=(cell%gmaxMeta.cols)*gmaxMeta.w;
      const cy=Math.floor(cell/gmaxMeta.cols)*gmaxMeta.h;
      stripCannonsFromCell(png,cx,cy,gmaxMeta.w,gmaxMeta.h,poseName);
    }
  }
  writeFileSync(dest,PNG.sync.write(png));
  console.log(`  Stripped fixed cannons from gmax_${angle}.png (17 poses x 8 dirs)`);
}

// Save a quick preview strip of cleaned key poses (idle, roar, salvo_seat, laser_fire, gauntlet_raise) for visual QA!
{
  const src=PNG.sync.read(readFileSync('sprites/companion/gmax/gmax_0.png'));
  const previewPoses=['idle','roar','salvo_seat','laser_fire','gauntlet_raise','radial_spin'];
  const pw=gmaxMeta.w*4,ph=gmaxMeta.h*previewPoses.length;
  const pv=new PNG({width:pw,height:ph});
  previewPoses.forEach((name,row)=>{
    const pi=gmaxMeta.poses[name];
    [0,2,4,6].forEach((dir,col)=>{
      const cell=pi*8+dir;
      PNG.bitblt(src,pv,(cell%gmaxMeta.cols)*gmaxMeta.w,Math.floor(cell/gmaxMeta.cols)*gmaxMeta.h,
        gmaxMeta.w,gmaxMeta.h,col*gmaxMeta.w,row*gmaxMeta.h);
    });
  });
  writeFileSync(BACKUP+'preview_stripped_body.png',PNG.sync.write(pv));
}
console.log('DONE! Turrets + stripped Gigantamax bodies ready.');
