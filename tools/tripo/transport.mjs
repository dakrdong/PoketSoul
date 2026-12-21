// Projected transport of colour mass. For a translating patch the mean
// absolute displacement over viewing axes is 2/pi times the 2D distance.
// Rank matching is done independently in each projection. It does not
// swap the toe with the tail when a character turns over, nor assume
// that a visible contour pixel stays on one particular bone.
import {writeFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {frames,folder} from './trajectory.mjs';
import {sheet,ground,W,H} from './reference.mjs';

const bins=256,axes=8,rank=24;
const parts=['gold','pigment','extremities','cheek'];
const plane=Array.from({length:axes},(_,a)=>{
  const c=Math.cos(a*Math.PI/axes),s=Math.sin(a*Math.PI/axes);
  return {s,ix:Uint8Array.from({length:W*H},(_,i)=>Math.round(128+c*(i%W-W/2+.5)+s*(H/2-.5-Math.floor(i/W))))};
});
function sample(pixels,row){
  const fg=[],fur=[],ink=[],red=[];
  let hi=0,lo=H;
  for(let j=0;j<pixels.length;j++){
    const p=pixels[j];
    if(!(p>>>24))continue;
    fg.push(j);
    hi=Math.max(hi,Math.floor(j/W));lo=Math.min(lo,Math.floor(j/W));
    const r=p&255,g=p>>8&255,b=p>>16&255;
    if(r>=193&&r>g*1.85&&g<80&&b>=17&&b<90)red.push(j);
    else if(r<155&&g<98)ink.push(j);
    else if(r>167&&g>103&&b<190)fur.push(j);
  }
  function project(ids,tail=false){
    if(ids.length<3)return null;
    const out=new Float32Array(axes*rank),hist=new Uint16Array(bins);
    for(let a=0;a<axes;a++){
      const {s,ix}=plane[a];
      hist.fill(0);
      for(const j of ids)hist[ix[j]]++;
      let k=0,less=0;
      for(let i=0;i<rank;i++){
        // Twelve equally spaced quantiles in each of the two outer deciles.
        const p=(i+.5)/rank;
        const u=ids.length*(tail?p*.2+(p<.5?0:.8):p);
        while(less+hist[k]<u)less+=hist[k++];
        out[a*rank+i]=k-128.5+(u-less)/hist[k]+s*(row-H/2);
      }
    }
    return out;
  }
  return {gold:project(fur),pigment:project(ink),extremities:project(fg,true),cheek:project(red),height:hi-lo+1};
}
const metric=()=>({samples:0,dist:0,signal:0,model:0,error:0,xx:0,yy:0,xy:0});
function compare(a,b,earlier,name,height,targets){
  const pa=earlier.a[name],pb=earlier.b[name];
  if(!pa||!pb||!a||!b)return;
  let xx=0,yy=0,xy=0,dist=0,signal=0,model=0;
  for(let j=0;j<a.length;j++){
    const x=a[j]-pa[j],y=b[j]-pb[j];
    xx+=x*x;yy+=y*y;xy+=x*y;
    dist+=Math.abs(x-y);signal+=Math.abs(x);model+=Math.abs(y);
  }
  const norm=Math.PI/(2*a.length);
  for(const m of targets){
    m.samples++;
    m.dist+=dist*norm;m.signal+=signal*norm;m.model+=model*norm;
    m.error+=dist*norm/height;
    m.xx+=xx;m.yy+=yy;m.xy+=xy;
  }
}
function stats(m){
  const f=v=>+v.toFixed(4);
  return {pairs:m.samples,px:f(m.dist/m.samples),source:f(m.signal/m.samples),render:f(m.model/m.samples),
    agreement:f(100*(1-m.error/m.samples)),cosine:f(m.xy/Math.sqrt(m.xx*m.yy)),
    reductionVsFrozen:f(100*(1-m.dist/m.signal))};
}
const cache=new Map();
const get=(dict,k,fn=metric)=>dict[k]??=fn();
const pack=dict=>Object.fromEntries(Object.entries(dict).map(([key,m])=>[key,stats(m)]));
const group=()=>({frames:0,matched:0,world:0,missing:0,extra:0,visible:0,points:{},intervals:{},motion:metric()});
function evaluate(run){
  const report={},views={};
  for(const file of readdirSync(join(folder,run)).filter(f=>/^[0-3]-[0-7]-pixels.gz$/.test(f))){
    const [v,d]=file.split('-').map(Number);
    function ref(clip,i){
      const name=clip==='heavy5'?'heavy2':clip;
      if(!cache.has(name))cache.set(name,sheet(name,v));
      return sample(new Uint32Array(cache.get(name)(d,i).buffer),ground);
    }
    const height=ref('idle',0).height,seen={},last=[];
    for(const r of frames(run,v,d)){
      const a=get(seen,r.clip+'/'+r.cel,()=>ref(r.clip,r.cel)),b=sample(r.frame,r.row);
      const groups=[get(report,r.block,group),get(report,'_all',group)];
      const world=Math.hypot(...r.ref.slice(0,3).map((x,i)=>x-r.actor[i]));
      for(const g of groups){
        g.frames++;g.matched+=Number(r.clip===r.model&&r.cel===r.id);
        g.world=Math.max(g.world,world);
        if(a.cheek){g.visible++;if(!b.cheek)g.missing++}
        else if(b.cheek)g.extra++;
      }
      if(last.at(-1)?.trial!==r.trial)last.length=0;
      for(const k of [1,3,6]){
        const earlier=last.at(-k);
        if(!earlier)continue;
        for(const name of parts){
          const metrics=[get(views,v+'-'+d)];
          for(const g of groups)metrics.push(get(g.points,name),get(g.intervals,k),g.motion);
          compare(a[name],b[name],earlier,name,height,metrics);
        }
      }
      last.push({a,b,trial:r.trial});
      if(last.length>6)last.shift();
    }
    cache.clear();
  }
  for(const [key,g] of Object.entries(report)){
    g.points=pack(g.points);g.intervals=pack(g.intervals);g.motion=stats(g.motion);
    const m=g.motion;
    console.log(key,m.agreement.toFixed(2),m.px.toFixed(2),m.cosine.toFixed(2),m.reductionVsFrozen.toFixed(1),...parts.map(p=>g.points[p].agreement.toFixed(1)),g.missing+'/'+g.visible);
  }
  return {report,views:pack(views)};
}
const [run,out]=process.argv.slice(2);
const summary=evaluate(run);
if(out)writeFileSync(out,JSON.stringify(summary,null,2)+'\n');
