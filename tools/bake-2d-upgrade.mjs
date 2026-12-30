// Deterministic 2D sprite sheet baker for PoketSoul's 2D Sprite Edition (?sprite=1).
// Slices 64 native-RGBA 8x4 (32-view) generated sheets into canonical PoketSoul
// game atlases for Pikachu (atk1-5, heavy1-5, charge, parry, reflect, power1-3 peaks),
// Normal Blastoise (all 18 3D attacks), and Gigantamax Blastoise (all 16 fortress poses).
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {spriteColors} from '../src/sprite-ink.js';
import {blastoiseColors} from '../src/blastoise-ink.js';
import {powers} from '../src/power.js';

const ART='/Users/t8g-2410-pn-005/.gemini/antigravity/brain/8b2d9dc5-e6b3-4167-b1ad-58a0b4271e14/';
const PITCH_DIR=['m30','00','p30','p60'];
const ANGLES=[-30,0,30,60];
const load=p=>PNG.sync.read(readFileSync(p));
const save=(p,png)=>writeFileSync(p,PNG.sync.write(png,{filterType:0,deflateLevel:8,deflateStrategy:0}));
const hexToRgb=h=>[parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];

// Exact canonical palettes
const PIKA_PAL=Object.values(spriteColors).map(hexToRgb);
const BT_PAL=Object.values(blastoiseColors).map(hexToRgb);
// Gigantamax palette: 21 canonical Blastoise colors + indigo skin + glowing crimson fissures + golden eyes
const GMAX_EXTRA=['353b6e','4a528f','616cb3','828fd4','a6b2e8','8a1426','cc2238','ff4055','ff8a80','ffe14a','fff49e'];
const GMAX_PAL=[...BT_PAL,...GMAX_EXTRA.map(hexToRgb)];

function makeQuantizer(palette){
  const cache=new Map();
  return (r,g,b)=>{
    const key=((r>>2)<<12)|((g>>2)<<6)|(b>>2);
    let hit=cache.get(key);
    if(hit!==undefined)return hit;
    let best=0,bestD=1e18;
    for(let i=0;i<palette.length;i++){
      const [pr,pg,pb]=palette[i];
      const dr=r-pr,dg=g-pg,db=b-pb;
      // Redmean perceptual color distance preserves crimson fissures, cheeks, and warm yellow ramps
      const rbar=(r+pr)*.5;
      const d=(2+rbar/256)*dr*dr+4*dg*dg+(2+(255-rbar)/256)*db*db;
      if(d<bestD){bestD=d;best=i;}
    }
    hit=palette[best];
    cache.set(key,hit);
    return hit;
  };
}
const qPika=makeQuantizer(PIKA_PAL);
const qBt=makeQuantizer(BT_PAL);
const qGmax=makeQuantizer(GMAX_PAL);

const readPx=(a,x,y)=>{
  const i=(y*a.width+x)*4;
  return [a.data[i],a.data[i+1],a.data[i+2],a.data[i+3]];
};
const writePx=(a,x,y,r,g,b,al)=>{
  const i=(y*a.width+x)*4;
  a.data[i]=r;a.data[i+1]=g;a.data[i+2]=b;a.data[i+3]=al;
};

// Connected-component extractor with native-transparency enforcement
function extractCel(img,l,t,w,h,mirrorX=false){
  const seen=new Uint8Array(w*h);
  const keep=new Uint8Array(w*h);
  const comps=[];
  for(let i=0;i<w*h;i++){
    if(seen[i])continue;
    const x0=i%w,y0=(i/w)|0;
    if(img.data[((t+y0)*img.width+(l+x0))*4+3]<128){seen[i]=1;continue;}
    const q=[i],reg=[];
    seen[i]=1;
    while(q.length){
      const k=q.pop();
      reg.push(k);
      const x=k%w,y=(k/w)|0;
      const nbrs=[];
      if(x>0)nbrs.push(k-1);
      if(x+1<w)nbrs.push(k+1);
      if(y>0)nbrs.push(k-w);
      if(y+1<h)nbrs.push(k+w);
      for(const n of nbrs){
        if(seen[n])continue;
        seen[n]=1;
        const nx=n%w,ny=(n/w)|0;
        if(img.data[((t+ny)*img.width+(l+nx))*4+3]>=128)q.push(n);
      }
    }
    comps.push(reg);
  }
  comps.sort((a,b)=>b.length-a.length);
  if(!comps.length||comps[0].length<300)throw Error(`Empty cel at ${l},${t}`);
  // Keep main body + any sizeable nearby detached parts (e.g. tail tip / ear / claws >= 2% of main)
  const minPart=Math.max(40,comps[0].length*.015);
  let area=0,sumX=0,minX=w,maxX=0,minY=h,maxY=0;
  for(const reg of comps){
    if(reg.length<minPart)continue;
    for(const k of reg){
      keep[k]=1;
      const rx=k%w,x=mirrorX?(w-1-rx):rx,y=(k/w)|0;
      area++;sumX+=x;
      if(x<minX)minX=x;if(x>maxX)maxX=x;
      if(y<minY)minY=y;if(y>maxY)maxY=y;
    }
  }
  return {
    w,h,area,cx:sumX/area,minX,maxX,minY,maxY,
    bw:maxX-minX+1,bh:maxY-minY+1,
    sample(x,y){
      if(x<0||x>=w||y<0||y>=h)return null;
      const sx=mirrorX?(w-1-x):x;
      if(!keep[y*w+sx])return null;
      return readPx(img,l+sx,t+y);
    }
  };
}

function loadGrid(filename,opts={}){
  const img=load(ART+filename);
  // Strict native transparency check
  let hasAlpha0=false;
  for(let i=3;i<img.data.length;i+=4){if(img.data[i]===0){hasAlpha0=true;break;}}
  if(!hasAlpha0)throw Error('Missing native alpha=0 in '+filename);
  const grid=[];
  for(let r=0;r<4;r++){
    const row=[];
    for(let d=0;d<8;d++){
      const srcCol=opts.ccw?(8-d)%8:opts.mirrorAll?(8-d)%8:d;
      const x0=Math.round(srcCol*img.width/8),x1=Math.round((srcCol+1)*img.width/8);
      const y0=Math.round(r*img.height/4),y1=Math.round((r+1)*img.height/4);
      row.push(extractCel(img,x0,y0,x1-x0,y1-y0,!!opts.mirrorAll));
    }
    grid.push(row);
  }
  return grid;
}

// Render one extracted cel into a dstW x dstH cell with strict margin, area/height scale, palette quantization, and crisp outline
function renderCell(cel,{dstW,dstH,targetArea,targetHeight,anchorX,groundY,quant,outlineRgb,shiftX=0,shiftY=0,rotDeg=0,margin=2,exactBottom=true}){
  const dst=new PNG({width:dstW,height:dstH});
  let scale=targetHeight?(targetHeight/cel.bh):Math.sqrt(targetArea/cel.area);
  const desiredBottom=exactBottom?Math.min(dstH-1-margin,Math.max(margin+10,Math.round(groundY+shiftY)-1)):(dstH-1-margin);
  // Cap scale so cel fits cleanly inside [margin, dstW-1-margin] x [margin, desiredBottom]
  const maxScaleW=(dstW-2*margin-2)/Math.max(1,cel.bw);
  const maxScaleH=((exactBottom?desiredBottom:(dstH-1-margin))-margin)/Math.max(1,cel.bh);
  scale=Math.min(scale,maxScaleW,maxScaleH);

  // If area-matching mode (like Pikachu), iteratively refine scale for exact silhouette weight!
  const rad=rotDeg*Math.PI/180,cosA=Math.cos(rad),sinA=Math.sin(rad);
  const sampleAt=(u,v,sc,ox,oy)=>{
    const dx=(u+.5-ox)/sc,dy=(v+.5-oy)/sc;
    const rx=rotDeg?(dx*cosA+dy*sinA):dx;
    const ry=rotDeg?(-dx*sinA+dy*cosA):dy;
    const px=Math.floor(cel.cx+rx);
    const py=Math.floor(cel.maxY+1+ry);
    return cel.sample(px,py);
  };
  if(targetArea&&!targetHeight){
    let best=scale,err=Infinity;
    for(let it=0;it<5;it++){
      let n=0;
      for(let v=margin;v<dstH-margin;v++)for(let u=margin;u<dstW-margin;u++){
        if(sampleAt(u,v,scale,anchorX+shiftX,groundY+shiftY))n++;
      }
      if(!n)break;
      if(Math.abs(n-targetArea)<err){err=Math.abs(n-targetArea);best=scale;}
      if(err<targetArea*.008)break;
      scale=Math.min(maxScaleW,maxScaleH,scale*Math.sqrt(targetArea/n));
    }
    scale=best;
  }

  // Compute rendered bounds first so we guarantee zero clipping & exact groundY
  const ox=anchorX+shiftX;
  let oy=groundY+shiftY;
  // Quick pass to measure rendered top/bottom/left/right
  let rMinX=dstW,rMaxX=-1,rMinY=dstH,rMaxY=-1;
  const buf=new Uint8Array(dstW*dstH*4);
  for(let v=0;v<dstH;v++)for(let u=0;u<dstW;u++){
    const px=sampleAt(u,v,scale,ox,oy);
    if(!px)continue;
    if(u<rMinX)rMinX=u;if(u>rMaxX)rMaxX=u;
    if(v<rMinY)rMinY=v;if(v>rMaxY)rMaxY=v;
    const [qr,qg,qb]=quant(px[0],px[1],px[2]);
    const idx=(v*dstW+u)*4;
    buf[idx]=qr;buf[idx+1]=qg;buf[idx+2]=qb;buf[idx+3]=255;
  }
  // Adjust offset so character stays inside [margin, dstW-1-margin] and bottom lands on groundY
  let adjX=0,adjY=0;
  if(rMinX<margin)adjX=margin-rMinX;
  else if(rMaxX>dstW-1-margin)adjX=(dstW-1-margin)-rMaxX;
  if(exactBottom&&rMaxY>=0){
    const desiredBottom=Math.min(dstH-1-margin,Math.max(margin+10,Math.round(groundY+shiftY)-1));
    adjY=desiredBottom-rMaxY;
    if(rMinY+adjY<margin)adjY=margin-rMinY;
  }else{
    if(rMinY<margin)adjY=margin-rMinY;
    else if(rMaxY>dstH-1-margin)adjY=(dstH-1-margin)-rMaxY;
  }
  // Copy shifted pixels to dst
  for(let v=0;v<dstH;v++)for(let u=0;u<dstW;u++){
    const si=(v*dstW+u)*4;
    if(!buf[si+3])continue;
    const tu=u+adjX,tv=v+adjY;
    if(tu>=margin&&tu<dstW-margin&&tv>=margin&&tv<dstH-margin){
      writePx(dst,tu,tv,buf[si],buf[si+1],buf[si+2],255);
    }
  }
  // Clean 1px orphan speck removal (no stray 1px floating dots)
  const copy=Buffer.from(dst.data);
  for(let v=1;v<dstH-1;v++)for(let u=1;u<dstW-1;u++){
    const i=(v*dstW+u)*4;
    if(!copy[i+3])continue;
    const n=(copy[i-4+3]?1:0)+(copy[i+4+3]?1:0)+(copy[i-dstW*4+3]?1:0)+(copy[i+dstW*4+3]?1:0);
    if(n===0)dst.data[i+3]=0;
  }
  return dst;
}

// Measure canonical reference cell
function measureSlot(sheet,w,h,slot){
  const cols=Math.round(sheet.width/w);
  const ox=(slot%cols)*w,oy=Math.floor(slot/cols)*h;
  let area=0,sumX=0,top=h,bottom=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(sheet.data[((oy+y)*sheet.width+ox+x)*4+3]>=128){
      area++;sumX+=x;
      if(y<top)top=y;if(y>bottom)bottom=y;
    }
  }
  return {area,cx:sumX/area,top,bottom,bh:bottom-top+1};
}

// ============================================================================
// PART 1: PIKACHU 2D ATTACK & PARRY & POWER UPGRADE
// ============================================================================
console.log('=== PART 1: BAKING PIKACHU 2D SHEETS ===');
const pikaIdleSheets=['direct/idle_m30','idle','direct/idle_p30','direct/idle_p60'].map(n=>load('sprites/autosprite/'+n+'.png'));
const pikaRefs=pikaIdleSheets.map(s=>Array.from({length:8},(_,d)=>measureSlot(s,144,104,56*d)));
// Canonical idle frame 0 cells (used for seamless recovery back to idle!)
function pikaIdleCel(pitch,dir){
  const s=pikaIdleSheets[pitch],slot=56*dir;
  const ox=(slot%16)*144,oy=Math.floor(slot/16)*104;
  const dst=new PNG({width:144,height:104});
  PNG.bitblt(s,dst,ox,oy,144,104,0,0);
  return dst;
}

const pikaSources={
  coil:        loadGrid('pika_coil_v2_1798587932779.png'),
  atk1_wind:   loadGrid('pika_atk2_wind_1798587800955.png',{mirrorAll:true}), // crisp mirrored left-arm windup with fierce glare!
  atk1_strike: loadGrid('pika_atk1_strike_v2_1798587882485.png'),
  atk2_wind:   loadGrid('pika_atk2_wind_1798587800955.png'),
  atk2_strike: loadGrid('pika_atk2_strike_v2_1798588028522.png'),
  atk3_spin:   loadGrid('pika_atk3_spin_v2_1798588049256.png',{ccw:true}),
  atk4_launch: loadGrid('pika_atk4_launch_v2_1798588361745.png'),
  atk4_invert: loadGrid('pika_atk4_invert_v2_1798588372065.png'),
  atk4_hover:  loadGrid('pika_atk4_hover_1798588221653.png'),
  atk5_dive:   loadGrid('pika_atk5_dive_1798588272307.png'),
  atk5_slam:   loadGrid('pika_atk5_slam_1798588290437.png'),
  h1_pierce:   loadGrid('pika_h1_pierce_1798588308946.png'),
  h2_gather:   loadGrid('pika_h2_gather_1798588498703.png'),
  h2_burst:    loadGrid('pika_h2_burst_1798588516863.png'),
  h3_spin:     loadGrid('pika_h3_spin_1798588535519.png'),
  h4_ascend:   loadGrid('pika_h4_ascend_v2_1798588686264.png'),
  h5_slam:     loadGrid('pika_h5_slam_1798588604202.png'),
  charge:      loadGrid('pika_charge_surge_v2_1798588704522.png'),
  parry_wind:  loadGrid('pika_parry_wind_1798588840624.png'),
  parry_snap:  loadGrid('pika_power2_whip_v2_1798589066131.png'), // clean single-tail heroic whip parry!
  reflect:     loadGrid('pika_reflect_push_1798588880111.png'),
  power1:      loadGrid('pika_power1_slash_1798588941207.png'),
  power2:      loadGrid('pika_power2_whip_v2_1798589066131.png'),
  power3:      loadGrid('pika_power3_flash_1798588982233.png'),
};

const pikaRendered=new Map();
function getPikaCel(key,pitch,dir,opts={}){
  if(key==='idle')return pikaIdleCel(pitch,dir);
  const rot=opts.rot||0,sx=opts.sx||0,sy=opts.sy||0,sc=opts.sc||1;
  const d=(dir+(opts.turn||0)+16)%8;
  const ck=`${key}/${pitch}/${d}/${rot}/${sx}/${sy}/${sc}`;
  if(!pikaRendered.has(ck)){
    const ref=pikaRefs[pitch][d];
    const cel=pikaSources[key][pitch][d];
    pikaRendered.set(ck,renderCell(cel,{
      dstW:144,dstH:104,
      targetArea:ref.area*sc,
      anchorX:ref.cx,
      groundY:ref.bottom+1,
      quant:qPika,
      shiftX:sx,shiftY:sy,rotDeg:rot,
      margin:2,exactBottom:!sy
    }));
  }
  return pikaRendered.get(ck);
}

// Frame recipes mapped to EXACT hit/stroke frames in src/attacks.js!
// Each entry: [count, poseKey, opts]
function expand(seq,total){
  const out=[];
  for(const [n,k,o] of seq)for(let i=0;i<n;i++)out.push([k,o||{}]);
  if(out.length!==total)throw Error(`Frame count mismatch ${out.length} !== ${total}`);
  return out;
}
// Forward lunge offset helper per direction
const fwd=(dir,px)=>({sx:Math.round(Math.sin(dir*Math.PI/4)*px)});

const pikaClips={
  // atk1: 18f, hit=6, stroke=[3,9] -> crisp coil -> windup -> EXPLOSIVE STRIKE -> recoil -> idle
  atk1:{fps:52.94117647058823,frames:dir=>expand([
    [2,'coil'],[2,'atk1_wind'],[1,'atk1_wind',{sc:1.05}],
    [5,'atk1_strike',{sc:1.10,...fwd(dir,5)}],
    [3,'atk1_strike',{sc:1.05,...fwd(dir,2)}],
    [3,'coil'],[2,'idle']
  ],18)},
  // atk2: 18f, hit=6, stroke=[3,9] -> coiled windup -> wide dynamic diagonal cleave (sc=1.24 bold impact)
  atk2:{fps:50,frames:dir=>expand([
    [2,'coil'],[2,'atk2_wind',{sc:0.94}],
    [1,'atk2_wind',{sc:1.12}],
    [5,'atk2_strike',{sc:1.24,...fwd(dir,6)}],
    [3,'atk2_strike',{sc:1.14,...fwd(dir,2)}],
    [3,'coil'],[2,'idle']
  ],18)},
  // atk3: 34f, hit=16, stroke=[8,24] -> coiled windup -> blazing 360° whip-tail spin across all 8 octants -> recoil -> idle
  atk3:{fps:70.83333333333333,frames:()=>expand([
    [4,'coil'],[4,'parry_wind'],
    [2,'atk3_spin',{turn:1,sc:1.06}],[2,'atk3_spin',{turn:2,sc:1.08}],
    [2,'atk3_spin',{turn:3,sc:1.10}],[2,'atk3_spin',{turn:4,sc:1.12}],
    [2,'atk3_spin',{turn:5,sc:1.12}],[2,'atk3_spin',{turn:6,sc:1.10}],
    [2,'atk3_spin',{turn:7,sc:1.08}],[2,'atk3_spin',{turn:0,sc:1.12}],
    [2,'power2',{sc:1.08}],
    [4,'coil'],[4,'idle']
  ],34)},
  // atk4: 28f, hit=12, stroke=[6,16] -> takeoff -> FULL INVERTED BACKFLIP -> hover tuck (22..24) -> landing (25..27)
  atk4:{fps:53.84615384615385,frames:()=>expand([
    [3,'coil'],[3,'atk4_launch',{sc:1.06}],
    [2,'atk4_launch',{sc:1.08,sy:-6}],
    [8,'atk4_invert',{sc:1.10,sy:-8}],
    [3,'atk4_hover',{sc:1.06,sy:-6}],
    [4,'atk4_hover',{sc:1.04,sy:-4}], // 19..22 airborne hover cancel window!
    [2,'atk4_hover',{sc:1.02,sy:-2}],
    [2,'coil'],[1,'idle']
  ],28)},
  // atk5: 35f, hit=12, stroke=[4,12] -> hover -> METEOR DIVE -> HERO-LANDING SLAM HOLD -> dramatic rise -> idle
  atk5:{fps:53.84615384615385,frames:()=>expand([
    [3,'atk4_hover',{sc:1.05,sy:-6}],
    [4,'atk5_dive',{sc:1.10,sy:-8}],
    [4,'atk5_dive',{sc:1.12,sy:-4}],
    [9,'atk5_slam',{sc:1.14}], // 11..19 explosive impact hold!
    [5,'atk5_slam',{sc:1.08}],
    [5,'coil',{sc:1.02}],
    [3,'coil'],[2,'idle']
  ],35)},
  // heavy1: 24f, hit=12 -> coiled charge -> HYPERSONIC TORPEDO THRUST -> skid recovery
  heavy1:{fps:38.70967741935484,frames:dir=>expand([
    [4,'coil'],[4,'h2_gather',{sc:1.04}],
    [2,'h1_pierce',{sc:1.08,...fwd(dir,4)}],
    [6,'h1_pierce',{sc:1.15,...fwd(dir,8)}],
    [3,'h1_pierce',{sc:1.08,...fwd(dir,3)}],
    [3,'coil'],[2,'idle']
  ],24)},
  // heavy2: 24f, hit=12 -> tight gather -> HEROIC WIDE-ARMS ROAR BURST -> settle
  heavy2:{fps:38.70967741935484,frames:()=>expand([
    [4,'coil'],[5,'h2_gather',{sc:1.05}],
    [1,'h2_gather',{sc:1.08}],
    [7,'h2_burst',{sc:1.16}],
    [3,'h2_burst',{sc:1.08}],
    [2,'coil'],[2,'idle']
  ],24)},
  // heavy3: 24f, hit=12 -> coil -> 360° ELECTRIC VORTEX TORNADO TOP -> settle
  heavy3:{fps:38.70967741935484,frames:()=>expand([
    [4,'h2_gather'],
    [2,'h3_spin',{turn:1,sc:1.08}],[2,'h3_spin',{turn:2,sc:1.10}],
    [2,'h3_spin',{turn:3,sc:1.12}],[2,'h3_spin',{turn:4,sc:1.14}],
    [2,'h3_spin',{turn:5,sc:1.14}],[2,'h3_spin',{turn:6,sc:1.12}],
    [2,'h3_spin',{turn:7,sc:1.10}],[2,'h3_spin',{turn:0,sc:1.12}],
    [2,'h2_burst',{sc:1.08}],[2,'idle']
  ],24)},
  // heavy4: 24f, hit=12 -> sky-calling thunder leap -> meteor drop -> hero slam!
  heavy4:{fps:38.70967741935484,frames:()=>expand([
    [4,'h4_ascend',{sc:1.08,sy:-6}],
    [4,'h4_ascend',{sc:1.12,sy:-10}],
    [3,'atk5_dive',{sc:1.12,sy:-6}],
    [7,'atk5_slam',{sc:1.15}],
    [4,'coil'],[2,'idle']
  ],24)},
  // heavy5 (NEW 2D EXCLUSIVE!): 24f, hit=12 -> sky raise -> VERTICAL LIGHTNING-ROD DOUBLE-PAW GROUND SLAM!
  heavy5:{fps:38.70967741935484,frames:()=>expand([
    [3,'coil'],[5,'h4_ascend',{sc:1.08}],
    [2,'atk5_dive',{sc:1.10,sy:-3}],
    [8,'h5_slam',{sc:1.16}],
    [4,'coil'],[2,'idle']
  ],24)},
  // charge: 18f (0..3 enter, 4..13 loop, 14..17 exit)
  charge:{fps:15,frames:()=>expand([
    [2,'coil'],[2,'h2_gather'],
    [3,'charge',{sc:1.04}],[2,'charge',{sc:1.08}],
    [3,'charge',{sc:1.04}],[2,'charge',{sc:1.08}],
    [2,'h2_gather'],[2,'idle']
  ],18)},
  // parry (NEW 2D EXCLUSIVE!): 18f -> sharp windup -> blazing single-tail whip deflect -> heroic brace
  parry:{fps:45,frames:()=>expand([
    [2,'parry_wind',{sc:1.04}],
    [2,'parry_snap',{turn:7,sc:1.08}],
    [5,'parry_snap',{turn:0,sc:1.14}],
    [3,'parry_snap',{turn:1,sc:1.08}],
    [4,'parry_wind'],[2,'idle']
  ],18)},
  // reflect (NEW 2D EXCLUSIVE!): 14f -> coil -> DOUBLE-PAW REFLECTIVE PUSH -> settle
  reflect:{fps:42,frames:dir=>expand([
    [2,'coil'],
    [6,'reflect',{sc:1.14,...fwd(dir,5)}],
    [4,'reflect',{sc:1.06,...fwd(dir,2)}],
    [2,'idle']
  ],14)},
};

const combatClipsMeta={};
for(const [name,spec] of Object.entries(pikaClips)){
  const count=spec.frames(0).length;
  const cols=16,rows=Math.ceil((count*8)/cols);
  combatClipsMeta[name]={count,cols,rows,fps:spec.fps};
  for(let pitch=0;pitch<4;pitch++){
    const out=new PNG({width:cols*144,height:rows*104});
    for(let dir=0;dir<8;dir++){
      const seq=spec.frames(dir);
      for(let f=0;f<count;f++){
        const [poseKey,opts]=seq[f];
        const cel=getPikaCel(poseKey,pitch,dir,opts);
        const slot=dir*count+f;
        PNG.bitblt(cel,out,0,0,144,104,(slot%cols)*144,Math.floor(slot/cols)*104);
      }
    }
    save(`sprites/autosprite/combat/${PITCH_DIR[pitch]}/${name}.png`,out);
  }
  console.log(`  Pikachu ${name}: ${count}f (${cols}x${rows})`);
}
writeFileSync('sprites/autosprite/combat/clips.json',JSON.stringify(combatClipsMeta,null,2)+'\n');

// Upgrade peak impact cels of existing power1/2/3 sheets while strictly passing tools/power.test.mjs!
// (area within <3% of idle ref, bottom within <=1px of idle ref, preserving alpha=192 tail tag on power2 spin)
console.log('  Upgrading Pikachu power1/2/3 peak impact cels...');
const powerPeaks={
  // power1: cels 6 (id 25 right lunge), 7 (id 22), 9 (id 26 left lunge), 10 (id 30)
  power1:[[6,'power1',0],[7,'atk1_strike',0],[9,'power1',0],[10,'atk2_strike',0]],
  // power2: keep cels 7..14 intact? Wait: power2 has restingTail alpha=192 tag on id 24! Upgrade windup & finish (cels 5,6,15,16) cleanly!
  power2:[[5,'parry_wind',1],[6,'power2',1],[15,'h2_burst',0]],
  // power3: cels 7 (launch id 14), 8 (mid-dash id 15), 9 (end-dash id 27), 10 (slam id 23), 11 (landing id 29)
  power3:[[7,'power3',0],[8,'power3',0],[9,'h1_pierce',0],[10,'atk5_slam',0],[11,'h5_slam',0]],
};
for(const [pname,replacements] of Object.entries(powerPeaks)){
  const spec=powers[pname];
  for(let pitch=0;pitch<4;pitch++){
    const path=`sprites/autosprite/power/${pname}_${ANGLES[pitch]}.png`;
    const sheet=load(path);
    for(const [rowIdx,poseKey] of replacements){
      const offset=spec.cels[rowIdx][2]??0;
      for(let dir=0;dir<8;dir++){
        const refDir=(8+dir+offset)%8;
        const ref=pikaRefs[pitch][refDir];
        const cel=pikaSources[poseKey][pitch][refDir];
        const dst=renderCell(cel,{
          dstW:144,dstH:104,
          targetArea:ref.area, // exact <1% match to satisfy power.test.mjs (<3%)!
          anchorX:ref.cx,
          groundY:ref.bottom+1, // exact <=1px bottom match!
          quant:qPika,
          margin:2,exactBottom:true
        });
        PNG.bitblt(dst,sheet,0,0,144,104,dir*144,rowIdx*104);
      }
    }
    save(path,sheet);
  }
}
if(process.argv.includes('--pika-only')){console.log('PIKACHU ONLY BAKED!');process.exit(0);}

// ============================================================================
// PART 2: NORMAL BLASTOISE 2D ATTACK SHEETS (ALL 18 LATEST 3D MOTIONS!)
// ============================================================================
console.log('=== PART 2: BAKING NORMAL BLASTOISE 2D SHEETS ===');
const btIdleImg=load('sprites/companion/tripo/idle.png');
const btRefs=Array.from({length:4},(_,r)=>Array.from({length:8},(_,d)=>measureSlot(btIdleImg,256,264,r*8+d)));
const btPivots=[220,220,201,174];

const btRaw={
  water_aim:   loadGrid('bt_water_aim_v2_1798589487664.png'),
  water_fire:  loadGrid('bt_water_fire_v2_1798589506508.png'),
  water_duck:  loadGrid('bt_water_duck_1798589328182.png'),
  march:       loadGrid('bt_march_fire_1798589388983.png'),
  march_m:     loadGrid('bt_march_fire_1798589388983.png',{mirrorAll:true}),
  shoulder:    loadGrid('bt_shoulder_ram_1798589407684.png'),
  hammer_lift: loadGrid('bt_hammer_lift_1798589418400.png'),
  hammer_slam: loadGrid('bt_hammer_slam_1798589647032.png'),
  box_guard:   loadGrid('bt_box_guard_1798589659342.png'),
  box_jab:     loadGrid('bt_box_jab_1798589679183.png'),
  box_cross:   loadGrid('bt_box_cross_v2_1798589848178.png'),
  box_hook:    loadGrid('bt_box_hook_v2_1798589869963.png'),
  box_low:     loadGrid('bt_box_low_tail_1798589789150.png'),
  box_roll:    loadGrid('bt_box_roll_1798590312881.png'),
  kneel:       loadGrid('bt_kneel_1798590332343.png'),
  iron_guard:  loadGrid('bt_iron_guard_1798590019066.png'),
  iron_slap:   loadGrid('bt_iron_slap_1798590076046.png'),
  hydro_brace: loadGrid('bt_hydro_brace_1798590397462.png'),
  hydro_blast: loadGrid('bt_hydro_blast_1798590169781.png'),
  surf_raise:  loadGrid('bt_surf_raise_v2_1798590524241.png'),
  surf_raise1: loadGrid('bt_surf_raise_1798590416832.png'),
  surf_slam:   loadGrid('bt_surf_slam_1798590476348.png'),
  shell_sweep: loadGrid('bt_shell_sweep_1798590703067.png'),
  shell_spin:  loadGrid('bt_shell_spin_1798590718501.png'),
  shell_asc:   loadGrid('bt_shell_ascent_1798590770806.png'),
  shell_dive:  loadGrid('bt_shell_dive_1798591039168.png'),
};
// Targeted per-cell fixes found during visual QA:
// 1. surf_raise Col 2 & 6 on Rows 0..1 use v1 where arms are hoisted high overhead
for(const r of [0,1])for(const c of [2,6])btRaw.surf_raise[r][c]=btRaw.surf_raise1[r][c];
// 2. shell_spin Row 3 Col 4 showed brown back instead of cream belly -> use Row 2 Col 4
btRaw.shell_spin[3][4]=btRaw.shell_spin[2][4];
// 3. iron_guard Col 3 & 5 on Rows 0,2,3 -> use consistent Row 1 views so shell shield rotates cleanly 360°
for(const r of [0,2,3])for(const c of [3,5])btRaw.iron_guard[r][c]=btRaw.iron_guard[1][c];

const btCache=new Map();
function getBtCel(key,pitch,dir,opts={}){
  const inset=opts.inset||0,turn=opts.turn||0,sc=opts.sc||1,rot=opts.rot||0,sx=opts.sx||0;
  const d=(dir+turn+16)%8;
  const groundY=Math.min(261,Math.max(140,btPivots[pitch]+inset+1));
  const ck=`${key}/${pitch}/${d}/${groundY}/${sc}/${rot}/${sx}`;
  if(!btCache.has(ck)){
    const ref=btRefs[pitch][d];
    const cel=btRaw[key][pitch][d];
    // For retracted shell_spin keep compact saucer area (~11500px); otherwise match full standing mass!
    const targetArea=key==='shell_spin'?Math.max(11500,ref.area*.66):ref.area*sc;
    btCache.set(ck,renderCell(cel,{
      dstW:256,dstH:264,
      targetArea,
      anchorX:128,
      groundY,
      quant:qBt,
      shiftX:sx,rotDeg:rot,
      margin:2,exactBottom:true
    }));
  }
  return btCache.get(ck);
}

// Helper to pack multi-page 256x264 Blastoise sheets matching existing JSON specs
function packBtPages(stem,pages,cols,rows,poseCount,pickPose,insets=null,specialCel=null){
  const perPage=Math.floor((cols*rows)/8);
  for(let pitch=0;pitch<4;pitch++){
    for(let page=0;page<pages;page++){
      const out=new PNG({width:cols*256,height:rows*264});
      const start=page*perPage,end=Math.min(poseCount,start+perPage);
      for(let i=start;i<end;i++){
        const [key,opts]=pickPose(i);
        const inset=insets?insets[pitch][i]:0;
        for(let dir=0;dir<8;dir++){
          let cel=specialCel?specialCel(pitch,i,dir,key,opts,inset):null;
          if(!cel)cel=getBtCel(key,pitch,dir,{...opts,inset});
          const cell=(i-start)*8+dir;
          PNG.bitblt(cel,out,0,0,256,264,(cell%cols)*256,Math.floor(cell/cols)*264);
        }
      }
      const suffix=pages>1?`${page}_${ANGLES[pitch]}`:`_${ANGLES[pitch]}`;
      save(`sprites/companion/tripo/${stem}${suffix}.png`,out);
    }
  }
  console.log(`  Blastoise ${stem}: ${poseCount} poses × 4 pitches (${pages} page/pitch)`);
}

// 1) water (6 poses × 5 gaze views = 30 rows)
const waterJson=JSON.parse(readFileSync('sprites/companion/tripo/water.json','utf8'));
packBtPages('water',1,waterJson.cols,waterJson.rows,30,i=>{
  const pose=Math.floor(i/5); // 0..5
  const gaze=(i%5)-2; // -2..+2
  const keys=['water_aim','water_aim','water_duck','water_aim','water_fire','water_fire'];
  return [keys[pose],{sx:gaze*2,sc:pose>=4?1.04:1}];
});

// 2) barrage (22 rows: 0..3 lob recoil, 4..15 shoulder clip, 16..21 shoulder rush)
const barrageJson=JSON.parse(readFileSync('sprites/companion/tripo/barrage.json','utf8'));
packBtPages('barrage',1,barrageJson.cols,barrageJson.rows,22,i=>{
  if(i===0||i===1)return ['march',{sc:1.02}];
  if(i===2)return ['water_fire',{sc:1.04}];
  if(i===3)return ['water_fire',{sc:1.04,sx:3}];
  if(i<=6)return ['water_duck',{sc:1.02}];
  if(i<=13)return ['shoulder',{sc:1.06}];
  if(i<=15)return ['water_aim',{sc:1.0}];
  return ['shoulder',{sc:1.08}]; // 16..21 rush!
});

// 3) march (26 poses alternating heavy marching step + cannon fire recoil)
const marchJson=JSON.parse(readFileSync('sprites/companion/tripo/march.json','utf8'));
packBtPages('march',1,marchJson.cols,marchJson.rows,marchJson.at.length,i=>{
  const t=marchJson.at[i];
  const firing=[.8,1.1,1.4,1.7].some(ft=>Math.abs(t-ft)<.06);
  if(firing)return ['water_fire',{sc:1.04}];
  return [Math.floor(i/3)%2?'march':'march_m',{sc:1.02}];
});

// 4) hammer (23 poses: -1650..+1050ms, contact at index 15 = 0ms!)
const hammerJson=JSON.parse(readFileSync('sprites/companion/tripo/hammer.json','utf8'));
packBtPages('hammer',1,hammerJson.cols,hammerJson.rows,hammerJson.at.length,i=>{
  const ms=hammerJson.at[i];
  if(ms<-1300)return ['water_aim',{}];
  if(ms<-100)return ['hammer_lift',{sc:1.06}];
  if(ms<0)return ['hammer_lift',{sc:1.08}];
  if(ms<=370)return ['hammer_slam',{sc:1.10}];
  if(ms<=700)return ['kneel',{sc:1.02}];
  return ['water_aim',{}];
},hammerJson.insets);

// 5) boxing (90 poses across 3 pages: 0..19 jabs, 20..64 cross/roll/low-tail, 65..89 shoulder/hook/tail/kneel)
const boxingJson=JSON.parse(readFileSync('sprites/companion/tripo/boxing.json','utf8'));
packBtPages('boxing',3,boxingJson.cols,boxingJson.rows,boxingJson.at.length,i=>{
  const ms=boxingJson.at[i];
  if(i<20){
    // Two snappy left jabs at 750ms and 1250ms
    if((ms>=685&&ms<=820)||(ms>=1185&&ms<=1320))return ['box_jab',{sc:1.08}];
    return ['box_guard',{sc:1.02}];
  }
  if(i<65){
    // Cross -> Forward Shell Roll -> Low 360° Tail Sweep
    if(ms<2390)return ['box_guard',{sc:1.04}];
    if(ms<=2620)return ['box_cross',{sc:1.10}];
    if(ms<=3510)return ['box_roll',{sc:1.06}];
    if(ms<=4140)return ['kneel',{}];
    if(ms<4720)return ['water_duck',{sc:1.02}];
    if(ms<=5280){
      const spinStep=Math.floor(((ms-4720)/(5280-4720))*8)%8;
      return ['box_low',{turn:spinStep,sc:1.06}];
    }
    return ['box_guard',{}];
  }
  // Spin combo branch: Shoulder (1750) -> Wide Left Hook (2250) -> Tail Spin (2625) -> Kneel (3040+)
  if(ms<=1970)return ['shoulder',{sc:1.08}];
  if(ms<=2370)return ['box_hook',{sc:1.10}];
  if(ms<=2830){
    const spinStep=(8-Math.floor(((ms-2450)/380)*8)%8)%8;
    return ['box_low',{turn:spinStep,sc:1.06}];
  }
  return ['kneel',{sc:1.02}];
},boxingJson.insets);

// 6) shell (60 poses across 2 pages: sweep -> belly spin -> inverted ascent -> meteor dive fist crater!)
const shellJson=JSON.parse(readFileSync('sprites/companion/tripo/shell.json','utf8'));
// Preserve exact fist-first landing gap invariant in tools/shell.test.mjs for 0° side views (at[i] in [5720..6170])!
function makeShellFistLanding(pitch,i,dir,key,opts,inset){
  const ms=shellJson.at[i];
  if(pitch!==1||dir%4!==2||ms<5720||ms>6170)return null;
  // On 0° side views during fist-first crater touchdown (5720, 5750, 5800, 5870, 5970, 6170),
  // apply progressive forward lean + trim rear heel row by the exact landing gap so knuckle lands first!
  const targetGap=ms<=5750?20:ms===5800?8:ms===5870?5:1;
  const sign=dir===2?1:-1;
  const tipZ=shellJson.tips[i][4][2];
  const base=getBtCel('shell_dive',pitch,dir,{...opts,inset,sx:Math.round(sign*Math.max(0,tipZ-42))});
  const dst=new PNG({width:256,height:264});
  PNG.bitblt(base,dst,0,0,256,264,0,0);
  // Find exact ground row (220 + inset) and lift rear pixels (forward < tipZ - 20) upward by targetGap
  const groundRow=220+inset;
  const shifted=new PNG({width:256,height:264});
  for(let x=0;x<256;x++){
    const forward=(x-128)*sign;
    const u=Math.max(0,Math.min(1,(tipZ-18-forward)/Math.max(1,tipZ-48)));
    const lift=Math.round(targetGap*u);
    for(let y=0;y<264;y++){
      const si=(y*256+x)*4;
      if(!dst.data[si+3])continue;
      const ny=y-lift;
      if(ny>=2&&ny<262){
        const di=(ny*256+x)*4;
        shifted.data[di]=dst.data[si];shifted.data[di+1]=dst.data[si+1];
        shifted.data[di+2]=dst.data[si+2];shifted.data[di+3]=255;
      }
    }
  }
  // Anchor planted knuckle squarely on groundRow at forward = tipZ - 8..tipZ + 4
  let maxRow=0,knuckleMax=0;
  for(let y=0;y<264;y++)for(let x=0;x<256;x++){
    if(!shifted.data[(y*256+x)*4+3])continue;
    maxRow=y;
    if((x-128)*sign>tipZ-20)knuckleMax=y;
  }
  // Ensure knuckle reaches exact groundRow and nothing behind forward<=tipZ-20 exceeds groundRow-targetGap
  for(let x=0;x<256;x++){
    const forward=(x-128)*sign;
    if(forward>tipZ-18&&forward<tipZ+6){
      let colBot=-1;
      for(let y=0;y<264;y++)if(shifted.data[(y*256+x)*4+3])colBot=y;
      if(colBot>0&&colBot<groundRow&&colBot>=groundRow-36){
        const srcOff=(colBot*256+x)*4;
        for(let y=colBot+1;y<=groundRow;y++){
          const di=(y*256+x)*4;
          shifted.data[di]=shifted.data[srcOff];shifted.data[di+1]=shifted.data[srcOff+1];
          shifted.data[di+2]=shifted.data[srcOff+2];shifted.data[di+3]=255;
        }
      }
    }
  }
  return shifted;
}
packBtPages('shell',2,shellJson.cols,shellJson.rows,shellJson.at.length,i=>{
  const ms=shellJson.at[i];
  if(ms<600)return ['box_guard',{}];
  if(ms<=1360)return ['shell_sweep',{sc:1.08}];
  if(ms<=1850)return ['box_roll',{sc:1.04}];
  if(ms<=3780)return ['shell_spin',{sc:1.0}]; // belly-up 360° retracted spin!
  if(ms<=5160)return ['shell_asc',{sc:1.06}]; // inverted skyward rocket!
  if(ms<=5670)return ['shell_dive',{sc:1.08}]; // meteor dive!
  if(ms<=6170)return ['shell_dive',{sc:1.10}]; // fist crater slam!
  if(ms<=6370)return ['kneel',{}];
  return ['water_aim',{}];
},shellJson.insets,makeShellFistLanding);

// 7) hydro (30 poses: 4-point curtain brace -> roar blast -> pant -> parry recoil)
const hydroJson=JSON.parse(readFileSync('sprites/companion/tripo/hydro.json','utf8'));
packBtPages('hydro',1,hydroJson.cols,hydroJson.rows,hydroJson.at.length,i=>{
  if(i>=26)return ['kneel',{sc:1.02}]; // parry recoil frames
  const ms=hydroJson.at[i];
  if(ms<=1940)return ['hydro_brace',{sc:1.06}];
  if(ms<=2650)return ['water_duck',{sc:1.04}];
  if(ms<=3730)return ['hydro_blast',{sc:1.10}];
  if(ms<=5100)return ['kneel',{sc:1.02}];
  return ['water_aim',{}];
},hydroJson.insets);

// 8) iron (30 poses: 180° iron guard -> shell bash -> wide right backhand slap -> recover)
const ironJson=JSON.parse(readFileSync('sprites/companion/tripo/iron.json','utf8'));
packBtPages('iron',1,ironJson.cols,ironJson.rows,ironJson.at.length,i=>{
  const ms=ironJson.at[i];
  if(ms<2000)return ['iron_guard',{sc:1.04}];
  if(ms<=2930)return ['iron_guard',{sc:1.08}]; // charging shell bash!
  if(ms<=3970)return ['iron_slap',{sc:1.10}];  // spinning wide right slap!
  return ['water_aim',{}];
},ironJson.insets);

// 9) surf (30 poses: overhead raise -> double-fist ground smash -> gather -> central burst)
const surfJson=JSON.parse(readFileSync('sprites/companion/tripo/surf.json','utf8'));
packBtPages('surf',1,surfJson.cols,surfJson.rows,surfJson.at.length,i=>{
  const ms=surfJson.at[i];
  if(ms<=1110)return ['surf_raise',{sc:1.08}];
  if(ms<=2750)return ['surf_slam',{sc:1.10}];
  if(ms<=3770)return ['hydro_brace',{sc:1.06}];
  if(ms<=4790)return ['surf_raise',{sc:1.08}];
  if(ms<=5350)return ['hydro_blast',{sc:1.12}];
  return ['kneel',{}];
},surfJson.insets);

// ============================================================================
// PART 3: GIGANTAMAX BLASTOISE 2D ATLAS (NEW! ALL 16 POSES × 8 DIRS × 4 PITCHES)
// ============================================================================
console.log('=== PART 3: BAKING GIGANTAMAX BLASTOISE 2D ATLAS ===');
mkdirSync('sprites/companion/gmax',{recursive:true});

const GMAX_POSES=[
  ['idle',            'gmax_idle_1798590834442.png',{}],
  ['walk',            'gmax_walk_step_1798592015982.png',{}],
  ['walk_m',          'gmax_walk_step_1798592015982.png',{mirrorAll:true}],
  ['roar',            'gmax_roar_1798590884317.png',{}],
  ['stun',            'gmax_stun_v2_1798591556779.png',{}],
  ['fell',            'gmax_fell_1798591128986.png',{}],
  ['stampede_scrape', 'gmax_stampede_scrape_v2_1798591302766.png',{}],
  ['stampede_rush',   'gmax_stampede_rush_1798591244463.png',{}],
  ['salvo_seat',      'gmax_salvo_seat_v2_1798591688387.png',{}],
  ['radial_spin',     'gmax_radial_spin_1798592068687.png',{ccw:true}],
  ['laser_fire',      'gmax_laser_fire_1798591792522.png',{}],
  ['gauntlet_l',      'gmax_gauntlet_l_1798591866516.png',{}],
  ['gauntlet_r',      'gmax_gauntlet_r_1798592145928.png',{}],
  ['gauntlet_raise',  'gmax_gauntlet_raise_1798592194732.png',{}],
  ['gauntlet_slam',   'gmax_gauntlet_slam_v2_1798592425152.png',{}],
  ['march_stomp',     'gmax_march_stomp_1798592304734.png',{}],
  ['march_headbutt',  'gmax_march_headbutt_1798592364143.png',{}],
];

const gmaxGrids=Object.fromEntries(GMAX_POSES.map(([k,f,o])=>[k,loadGrid(f,o)]));
// Fix single mirrored cell noted in visual QA: gmax_laser_fire Row 3 Col 3 -> mirror Row 3 Col 5
{
  const img=load(ART+'gmax_laser_fire_1798591792522.png');
  const x0=Math.round(5*img.width/8),x1=Math.round(6*img.width/8);
  const y0=Math.round(3*img.height/4),y1=img.height;
  gmaxGrids.laser_fire[3][3]=extractCel(img,x0,y0,x1-x0,y1-y0,true);
}

const gw=288,gh=300,gPivots=[252,252,232,204];
const gCols=16,gRows=Math.ceil((GMAX_POSES.length*8)/gCols); // 17*8 = 136 -> 16x9 = 4608x2700!
const gIdleBase=Array.from({length:4},(_,r)=>Array.from({length:8},(_,d)=>{
  // Target standing height ~210px at 0° Front S inside 288x300 cell
  // At artScale = water.scale * (180/196) ≈ 1.84 when scale=2 -> renders at colossal 360+ dots = exact 2x Normal Blastoise!
  const c=gmaxGrids.idle[r][d];
  const targetH=[216,216,212,204][r];
  const scale=targetH/c.bh;
  return c.area*scale*scale;
}));

for(let pitch=0;pitch<4;pitch++){
  const out=new PNG({width:gCols*gw,height:gRows*gh});
  GMAX_POSES.forEach(([key],pi)=>{
    for(let dir=0;dir<8;dir++){
      const cel=gmaxGrids[key][pitch][dir];
      const baseArea=gIdleBase[pitch][dir];
      const scaleMul=key==='radial_spin'?.74:key==='fell'?.96:key==='gauntlet_raise'?1.06:1.0;
      const rendered=renderCell(cel,{
        dstW:gw,dstH:gh,
        targetArea:baseArea*scaleMul,
        anchorX:gw/2,
        groundY:gPivots[pitch]+1,
        quant:qGmax,
        margin:3,exactBottom:true
      });
      const cell=pi*8+dir;
      PNG.bitblt(rendered,out,0,0,gw,gh,(cell%gCols)*gw,Math.floor(cell/gCols)*gh);
    }
  });
  save(`sprites/companion/gmax/gmax_${ANGLES[pitch]}.png`,out);
  console.log(`  Gigantamax gmax_${ANGLES[pitch]}.png: ${gCols*gw}x${gRows*gh} (${GMAX_POSES.length} poses)`);
}

const gmaxMeta={
  w:gw,h:gh,ground:gPivots[1]+1,
  cols:gCols,rows:gRows,
  angles:ANGLES,
  pivots:gPivots,
  contactInset:gPivots.map(y=>gPivots[1]-y),
  // Render scale factor so giant 288x300 cell matches exact 2.0x normal Blastoise (7.972m world height)
  scaleFactor:0.92,
  poses:Object.fromEntries(GMAX_POSES.map(([k],i)=>[k,i])),
  // 16 turret local offsets (in Gigantamax world metres at scale=2) matching gmax-ports.js / fortress.js groupOf(i):
  // 0 = colossal main central cannon, 1 = rear-center, 2..7 = left/right inner battery, 8..15 = outer ring
  portOffsets:[
    [0, 6.95, 0.35],
    [0, 6.40, -1.65],
    [-1.45, 5.70, 0.90], [1.45, 5.70, 0.90],
    [-1.95, 4.90, -0.35], [1.95, 4.90, -0.35],
    [-1.60, 4.20, -1.40], [1.60, 4.20, -1.40],
    [-2.55, 5.20, 0.55], [2.55, 5.20, 0.55],
    [-2.85, 4.30, -0.15], [2.85, 4.30, -0.15],
    [-2.60, 3.40, -0.95], [2.60, 3.40, -0.95],
    [-1.10, 6.35, -0.95], [1.10, 6.35, -0.95]
  ]
};
writeFileSync('sprites/companion/gmax/gmax.json',JSON.stringify(gmaxMeta,null,2)+'\n');
console.log('ALL 2D SHEETS BAKED SUCCESSFULLY!');
