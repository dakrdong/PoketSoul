// Re-time the source drawings for each heading. Compare the actual game
// pixels at the expected size. The output is a list of whole poses only.
const fs=require('node:fs'),{PNG}=require('pngjs')
const {root,w,h,dirs}=require('./bake.cjs')
const {audit}=require('./color-audit.cjs')
const {timeline}=require('./battle-cuts.cjs')
const {sources,stance,paint}=require('./strikes.cjs')
const {copyRest}=require('./direct-field.cjs')
const out={}
const rgb=(a,i)=>a[i+3]===0?0:a[i+1]<95?1:a[i+1]<180?2:3
function shape(im){
  const a=im.data,mask=new Uint8Array(w*h)
  let x=0,y=0,n=0,top=h,bottom=0
  for(let j=0;j<mask.length;j++){
    mask[j]=rgb(a,j*4)
    if(mask[j]){
      n++;x+=j%w;y+=Math.floor(j/w)
      top=Math.min(top,Math.floor(j/w))
      bottom=Math.max(bottom,Math.floor(j/w))
    }
  }
  return {x:x/n,y:y/n,span:bottom-top+1,mask}
}
function gap(a,b){
  let shift=0
  for(let y=5;y<95;y++)for(let x=25;x<119;x++){
    const n=y*w+x,p=a.mask[n],q=b.mask[n]
    if(p!==q)shift+=!p||!q?1:Math.abs(p-q)*.19
  }
  return (shift/660)**2+((a.y-b.y)**2+(a.x-b.x)**2)/65+((a.span-b.span)/36)**2
}
function select(tier,d,rest,ink,sample,clip){
  const flip=clip==='atk4',seq=timeline(tier,clip,d,true)
  const ref=stance(rest,d),start=flip?3:19,end=flip?21:34
  let last=[]
  for(let i=start;i<=end;i++){
    const origin=seq[i],choices=[]
    function add(pack,frame,penalty=0){
      if(frame<0||frame>=56||choices.some(v=>v.pack===pack&&v.frame===frame))return
      const im=new PNG({width:w,height:h})
      if(pack==='idle')copyRest(im,0,rest,d)
      else{
        const cut={...origin,pack,frame},p=sample(cut)
        paint(im,0,{...cut,...p,local:p.area},ref,d,ink,tier,clip,i)
      }
      const mask=shape(im)
      if(!flip){
        const u=Math.min(1,(i-start)/(end-start-2))
        // Don't stand taller than rest, then shrink in the final cel.
        const high=Math.max(0,81-ref.cy-mask.y-1)
        penalty+=high**2*.10+((81-ref.cy-mask.y)*u)**2*.005
      }
      choices.push({pack,frame,penalty,mask,total:Infinity})
    }
    if(!flip&&i===end)add('idle',0)
    else add(origin.pack,origin.frame)
    if(i!==start&&i!==end){
      if(flip){
        const tumble=origin.pack==='tumble'
        const radius=tumble?(i===12?2:4):1
        for(let j=-radius;j<=radius;j++)add(origin.pack,origin.frame+j,j*j*(tumble?.019:.052))
        // The first and last passing poses may still belong to the
        // neighbouring take. Keep the inside of the arc strictly ordered.
        for(const m of [seq[i-1],seq[i+1]])if(m.pack!==origin.pack){
          for(let j=-1;j<=1;j++)add(m.pack,m.frame+j,.11+Math.abs(j)*.04)
        }
      }else{
        for(let j=-2;j<=2;j++)add(origin.pack,origin.frame+j,j*j*.011)
        if(i>=23){
          // Anticipation/release drawings from the same heading are
          // useful for the last shoulder/ear movement back into guard.
          for(const pack of ['air','h4','spin','pair']){
            for(const j of [0,2,4,48,52,55])add(pack,j,.045)
          }
          for(const j of [40,42,44,48,53])add('tumble',j,.035)
          if(tier==='p60')for(const j of [32,33,34,35,36,37,38,39])add('air',j,.027)
          if(i>=29)add('idle',0,.03*(33-i))
        }
      }
    }
    for(const b of choices){
      if(last.length===0)b.total=b.penalty
      for(const a of last){
        if(!Number.isFinite(a.total))continue
        if(a.pack==='idle'&&b.pack!=='idle')continue
        const same=a.pack===b.pack,tumbling=a.pack==='tumble'
        if(flip&&same&&tumbling&&(b.frame>=a.frame||a.frame-b.frame>3))continue
        if(flip&&same&&!tumbling&&i>12&&b.frame<a.frame)continue
        if(same&&!flip&&a.frame>b.frame)continue
        const cost=gap(a.mask,b.mask)
        const wait=flip&&same&&b.frame===a.frame?.065:0
        const cut=!same&&!flip&&b.pack!=='idle'?.095:0
        const jump=same?Math.max(0,Math.abs(a.frame-b.frame)-2):0
        const total=a.total+cost+Math.max(0,cost-.64)**2*3+b.penalty+wait+cut+jump*jump*.05
        if(total<b.total){b.total=total;b.path=[...(a.path||[]),[b.pack,b.frame]]}
      }
    }
    last=choices
  }
  if(!last[0].path)throw Error(tier+'/'+clip+'/'+d)
  return {start:start+1,poses:last[0].path.slice(0,-1)}
}
for(const t of ['m30','00','p30','p60']){
  const sample=sources(t)
  const rest=PNG.sync.read(fs.readFileSync(t==='00'?root+'idle.png':root+'direct/idle_'+t+'.png'))
  const inks=t==='00'?audit(root,root,null,'idle'):audit(root+'direct/',root,t)
  out[t]={}
  for(const clip of ['atk4','atk5'])out[t][clip]=dirs.map((_,d)=>select(t,d,rest,inks[d].outlineMean,sample,clip))
  console.log(t,'selected')
}
fs.writeFileSync(__dirname+'/combo-poses.json',JSON.stringify(out,null,2).replace(/\[\s+"(\w+)",\s+(\d+)\s+\]/g,'["$1",$2]')+'\n')
