// Analyse colour landmarks on two independent recordings, without a
// registration pass. No remapping of time, alignment or per-frame scale.
import {gunzipSync} from 'node:zlib';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {sheet,W,H,ground} from './reference.mjs';

const mean=a=>a.reduce((s,b)=>s+b,0)/a.length;
export const folder='artifacts/pikachu-smooth/motion-match';
export function* frames(run,view,dir){
  const buffer=gunzipSync(readFileSync(join(folder,run,view+'-'+dir+'-pixels.gz')));
  const size=buffer.readUInt32LE(0);
  const table=JSON.parse(buffer.subarray(4,4+size));
  const frame=new Uint32Array(W*H);
  let offset=4+size;
  for(const [trial,n,block,clip,cel,model,id,row,bytes,ref,actor] of table){
    frame.fill(0);
    for(let j=0;j<bytes;j+=2,offset+=8)frame[buffer.readUInt32LE(offset)]=buffer.readUInt32LE(offset+4);
    yield {trial,n,block,clip,cel,model,id,row,frame,ref,actor};
  }
  if(offset!==buffer.length)throw Error('Unconsumed samples');
}

function avg(points,w){
  let x=0,y=0,s=0;
  for(const p of points){
    const m=w?w(p):1;
    x+=p.x*m;y+=p.y*m;s+=m;
  }
  return s>0?[x/s,y/s]:null;
}
// Connected regions are measured separately. Do not assign the tip of
// a tail to a foot just because a turn makes the foot farther away.
function islands(points,min){
  const map=new Map(points.map(p=>[p.j,p])),regions=[];
  for(const p of points)if(map.delete(p.j)){
    const region=[p];
    for(const {j} of region){
      for(const d of [-1,1,-W,W]){
        const a=map.get(j+d);
        if(a){region.push(a);map.delete(j+d)}
      }
    }
    if(region.length>=min)regions.push(region);
  }
  return regions.sort((a,b)=>b.length-a.length);
}
function features(pixels,row){
  const fur=[],red=[],dark=[];
  let low=1e3,high=-1e3;
  for(let j=0;j<W*H;j++)if(pixels[j]>>>24){
    const v=pixels[j],r=v&255,g=v>>8&255,b=v>>16&255;
    const p={x:j%W-W/2+.5,y:row-.5-Math.floor(j/W),j};
    low=Math.min(low,p.y);high=Math.max(high,p.y);
    if(r>=193&&g<80&&b>=17&&b<90)red.push(p);
    if(r>=167&&g>103&&b<200)fur.push(p);
    if(r<33&&g<=33)dark.push(p);
  }
  const [, ...extra]=islands(fur,18);
  // A toe can be separated from the belly by a complete line of ink.
  // Keep the small regions in the support measurement.
  const body=fur;
  if(!body.length)throw Error('Missing body');
  let [cx,cy]=avg(body);
  for(let i=0;i<3;i++)[cx,cy]=avg(body,({x,y})=>1/(1+((x-cx)**2+(y-cy)**2)/250));
  const far=({x,y})=>Math.hypot(x-cx,y-cy);
  const tail=extra.find(a=>{
    const [x,y]=avg(a);
    return a.length>=26&&Math.hypot(x-cx,y-cy)>19&&a.some(p=>far(p)>24);
  });
  const face=islands(red,3).slice(0,2).map(a=>avg(a));
  const byX=(a,b)=>a[0]-b[0];
  face.sort(byX);
  const mask=new Set(dark.map(p=>p.j));
  const inside=dark.filter(({j})=>{
    let n=0;
    for(const x of [-1,0,1])for(const y of [-W,0,W])n+=Number(mask.has(j+x+y));
    return n>=6;
  });
  const ears=islands(inside,3).filter(a=>{
    const [x,y]=avg(a);
    return a.length<96&&Math.hypot(x-cx,y-cy)>13&&face.every(([u,v])=>Math.hypot(x-u,y-v)>8.5);
  }).slice(0,2).map(a=>avg(a)).sort(byX);
  const marks={trunk:[cx,cy],cheeks:face,ears,tail:tail?avg(tail):null};
  // Lower support regions in the two screen halves, including a lifted
  // pad where visible. Inversion can put a different body part below it.
  for(const s of [-1,1]){
    const side=body.filter(p=>(p.x-cx)*s>1);
    let toe=Infinity;
    for(const p of side)toe=Math.min(toe,p.y);
    marks[s<0?'left':'right']=avg(side,p=>Math.max(0,1-(p.y-toe)/5)**2);
  }
  return {marks,height:high-low+1};
}
const names=['trunk','cheeks','ears','left','right','tail'];
const regions=(name,p)=>name==='cheeks'||name==='ears'?p:p?[p]:[];
const span=[1,3,6];
const get=(map,key,fn)=>{if(!map[key])map[key]=fn();return map[key]};
function metric(){return {count:0,dots:0,signal:0,actor:0,diff:0,xy:0,xx:0,yy:0}}
function add(m,x,y,u,v,height){
  const e=Math.hypot(x-u,y-v);
  m.count++;
  m.dots+=e;
  m.diff+=e/height;
  m.signal+=Math.hypot(x,y);
  m.actor+=Math.hypot(u,v);
  m.xy+=x*u+y*v;
  m.xx+=x*x+y*y;
  m.yy+=u*u+v*v;
}
function result(m){
  const round=x=>Number(x.toFixed(4));
  return {count:m.count,meanError:round(m.dots/m.count),meanMotion:round(m.signal/m.count),
    renderedMotion:round(m.actor/m.count),agreement:round(100*(1-m.diff/m.count)),
    cosine:round(m.xy/Math.sqrt(m.xx*m.yy))};
}
export function evaluate(run,out){
  const agg={},recorded=[],views={},cached=new Map();
  const data=readdirSync(join(folder,run)).filter(f=>/^[0-3]-[0-7]-pixels.gz$/.test(f));
  for(const file of data){
    const [v,d]=file.split('-').map(Number);
    const ref=(action,i)=>{
      const clip=action==='heavy5'?'heavy2':action;
      const key=clip+'/'+v;
      if(!cached.has(key))cached.set(key,sheet(clip,v));
      const px=cached.get(key)(d,i);
      return features(new Uint32Array(px.buffer,px.byteOffset,px.byteLength/4),ground);
    };
    const seen={},last=[];
    // Use the real upright height for this same heading as a fixed ruler
    // even when the character is running, squatting or upside down.
    const height=ref('idle',0).height;
    for(const r of frames(run,v,d)){
      const a=get(seen,r.clip+'-'+r.cel,()=>ref(r.clip,r.cel)).marks;
      const b=features(r.frame,r.row).marks;
      const bucket=tag=>get(agg,tag,()=>({frames:0,clock:0,world:0,points:{},missing:{},windows:{}}));
      const groups=[bucket(r.block),bucket('_all')];
      const shift=Math.hypot(...r.ref.slice(0,3).map((x,i)=>x-r.actor[i]));
      for(const g of groups){
        g.frames++;g.clock+=Number(r.clip===r.model&&r.cel===r.id);g.world=Math.max(g.world,shift);
      }
      if(last.at(-1)?.trial!==r.trial)last.length=0;
      for(const name of names){
        const x=regions(name,a[name]),y=regions(name,b[name]);
        if(x.length!==y.length)for(const g of groups)g.missing[name]=(g.missing[name]||0)+1;
        if(!x.length||x.length!==y.length)continue;
        for(const k of span){
          const earlier=last.at(-k);
          if(!earlier)continue;
          const px=regions(name,earlier.a[name]),py=regions(name,earlier.b[name]);
          if(px.length!==x.length||py.length!==y.length)continue;
          for(let i=0;i<x.length;i++){
            const vec=[x[i][0]-px[i][0],x[i][1]-px[i][1],
                       y[i][0]-py[i][0],y[i][1]-py[i][1],height];
            for(const g of groups){
              add(get(g.points,name,metric),...vec);
              add(get(g.windows,k,metric),...vec);
            }
            add(get(views,v+'-'+d,metric),...vec);
          }
        }
      }
      last.push({a,b,trial:r.trial});
      if(last.length>6)last.shift();
      if(process.env.TRACE)recorded.push([v,d,r.trial,r.n,r.block,r.clip,r.cel,a,b]);
    }
    cached.clear();
  }
  const pack=group=>Object.fromEntries(Object.entries(group).map(([k,v])=>[k,result(v)]));
  for(const [tag,g] of Object.entries(agg)){
    g.points=pack(g.points);g.windows=pack(g.windows);
    g.score=+mean(Object.values(g.points).map(p=>p.agreement)).toFixed(3);
    console.log(tag,g.frames,g.clock,g.world.toFixed(3),g.score.toFixed(2),...names.map(k=>g.points[k]?.agreement.toFixed(1)),g.windows[3].cosine.toFixed(2));
  }
  if(out)writeFileSync(out,JSON.stringify({measures:agg,views:pack(views)},null,2)+'\n');
  if(recorded.length)writeFileSync(process.env.TRACE,JSON.stringify(recorded));
  return agg;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)evaluate(process.argv[2],process.argv[3]);
