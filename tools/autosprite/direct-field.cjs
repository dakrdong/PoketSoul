// Assemble actual AutoSprite cels. Each take has its own camera, direction,
// and timing. Never synthesize or mirror a view, or rotate a pose in 2D.
const fs=require('node:fs'),assert=require('node:assert/strict'),{PNG}=require('pngjs')
const {read,stamp,measure,inkRun,dirs,w,h,cols,root,palette}=require('./bake.cjs')
const {pivot}=require('./roll.cjs')
const {audit}=require('./color-audit.cjs')
const clips=require('../../sprites/autosprite/clips.json')
const records=require('../../raw/autosprite/field/manifest.json')
const dest=root+'direct/'
const median=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]
const clamp=(x,low,high)=>Math.max(low,Math.min(high,x))
const luminance=([r,g,b])=>r*.213+g*.715+b*.072
const inks=[0,1,2,11],light=palette.map(luminance)
function furShare(sheet,slot){
  const p=sheet.data,offset=(slot%cols*w+Math.floor(slot/cols)*h*sheet.width)*4
  let base=0,fur=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=offset+(y*sheet.width+x)*4
    if(!p[k+3]||p[k+1]<94||p[k+1]>245||p[k]<186||p[k+2]>162)continue
    if(p[k+1]===211)base++
    fur++
  }
  return base/fur
}
// A large cream patch on the underside is a lighting change in the source.
// Preserve individual eye glints and restore the rest pose's golden belly.
function matchBelly(sheet,slot){
  const p=sheet.data,step=sheet.width*4,offset=(slot%cols*w+Math.floor(slot/cols)*h*sheet.width)*4
  const seen=new Set()
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const k=offset+y*step+x*4
    if(p[k+1]<238||seen.has(k))continue
    const group=[k]
    seen.add(k)
    for(const j of group)for(const i of [j-step,j+step,j-4,j+4]){
      if(p[i+1]>=238&&!seen.has(i)){seen.add(i);group.push(i)}
    }
    if(group.length>18)for(const i of group)p.set(palette[7],i)
  }
}
function matchInk(sheet,slot,target){
  const p=sheet.data,step=sheet.width*4,origin=(slot%cols*w+Math.floor(slot/cols)*h*sheet.width)*4
  const edge=[]
  let sum=0
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const k=origin+y*step+x*4
    if(!p[k+3]||p[k+step+3]&&p[k-step+3]&&p[k+7]&&p[k-1])continue
    const l=p[k]*.213+p[k+1]*.715+p[k+2]*.072
    edge.push({k,l})
    sum+=l
  }
  // Match the mean edge luminance of this same direction at rest. Only
  // replace exposed ink with adjacent tones of the 17-colour palette.
  const diff=target*edge.length-sum
  if(Math.abs(diff)<1.5*edge.length)return
  const brighter=diff>0
  edge.sort((a,b)=>brighter?a.l-b.l:b.l-a.l)
  let delta=0
  for(const {k,l} of edge){
    const code=inks.findIndex(i=>p[k]===palette[i][0]&&p[k+1]===palette[i][1])
    if(code<0)continue
    const next=inks[clamp(code+(brighter?1:-1),0,inks.length-1)]
    p.set(palette[next],k)
    delta+=light[next]-l
    if(Math.abs(delta)>=Math.abs(diff)-edge.length)break
  }
}
function copyRest(sheet,slot,idle,d){
  const from=d*clips.idle.count
  PNG.bitblt(idle,sheet,from%cols*w,Math.floor(from/cols)*h,w,h,slot%cols*w,Math.floor(slot/cols)*h)
}
function pack(sheet,clip,tier,d,rest,ink){
  const rec=records[clip+'_'+tier+'_'+d]
  const {count}=clips[clip],run=clip==='run'
  assert.equal(rec.heading,dirs[d])
  assert.equal(rec.frames.length,count)
  const take=read('field/'+clip+'/'+tier,rec.heading)
  const rear=clip==='roll'&&d===4
  // At eye level the generated back stays visible through the entire turn.
  // Use the matching, face-on part of the overhead somersault at inversion.
  const {insert}=rec
  const alternate=insert&&read('field/'+clip+'/'+insert.tier,rec.heading)
  const stats=rec.frames.map((frame,i)=>{
    const useInsert=insert&&i>=insert.start&&i<insert.start+insert.count
    const {img,frames}=useInsert?alternate:take
    const f=frames[frame]
    const [x,y]=pivot(img,f)
    return {...measure(img,f),x,y,f,img}
  })
  const mass=median(stats.map(s=>s.area))
  const target=d%4===0?1160:1220
  const scale=Math.sqrt(target/mass)
  const ground=median(stats.map(s=>s.base))
  const anchor=median(stats.map(s=>s.x))
  const poses=stats.map(({x,y,cy,area,base,f,img},i)=>{
    // Filter apparent zoom over a short window. Use one scale on both axes.
    const local=median(stats.slice(Math.max(0,i-2),i+3).map(s=>s.area))
    const size=rear?Math.sqrt(target/(.75*area+.25*local)):scale*clamp(Math.sqrt(mass/local),.89,1.12)
    const weight=clamp(Math.min(i,count-1-i)/(run?6:5),0,1)
    const cx=x+clamp((anchor-x)*.34,-5,5)*weight
    const lift=run?clamp((ground-base)*size,0,4)*weight:0
    const radius=run?(base-y)*size+lift:((base-y)*size*(1-weight)+23*weight)
    // The game controller supplies the jump arc. Keep the core stable as
    // the tail passes underneath it and the ears move across the ground.
    if(rear){
      // The world controller supplies vertical travel. Keep the mass centered
      // in flight so the passing tail and ears can't kick the body skyward.
      const air=clamp(Math.min(i-3,22-i)/4,0,1)
      const centre=24+(cy-y)*size
      const stance=tier==='p60'?Math.min((base-y)*size,centre+1):(base-y)*size
      const floor=stance*(1-air)+centre*air
      return {cx,y,size,f,img,radius:clamp(floor,(base-y)*size-10,75-(y-f.trim.y)*size)}
    }
    const floor=Math.max(radius,(base-y)*size-(run?0:5))
    return {cx,y,size,f,img,radius:Math.min(floor,75-(y-f.trim.y)*size)}
  })
  for(const [i,pose] of poses.entries()){
    const slot=d*count+i
    if(i===0||i===count-1){copyRest(sheet,slot,rest,d);continue}
    const {cx,y,size,f,img,radius}=pose
    // Side lighting occasionally shifts an entire back into a shadow band.
    // Re-sample the same pixels, changing only the yellow quantization.
    let area
    for(const fill of [0,6,12,18,24,30,36,42,48]){
      area=stamp(sheet,slot,img,f,size,cx,y,radius,0,fill)
      if(furShare(sheet,slot)>.53)break
    }
    if(!run&&tier==='m30'&&d===4)matchBelly(sheet,slot)
    area+=inkRun(sheet,slot,d)
    assert(area>650&&area<1800,clip+'/'+tier+'/'+d+' #'+i+' area '+area)
    matchInk(sheet,slot,ink)
  }
}
module.exports={matchInk,furShare,matchBelly,copyRest}
if(require.main===module)main()
function main(){
fs.mkdirSync(dest,{recursive:true})
for(const tier of ['m30','00','p30','p60']){
  const rest=PNG.sync.read(fs.readFileSync(tier==='00'?root+'idle.png':dest+'idle_'+tier+'.png'))
  const ref=tier==='00'?audit(root,root,null,'idle'):audit(dest,root,tier)
  for(const clip of ['run','roll']){
    const sheet=new PNG({width:cols*w,height:clips[clip].rows*h})
    for(let d=0;d<8;d++){
      pack(sheet,clip,tier,d,rest,ref[d].outlineMean)
    }
    fs.writeFileSync(dest+clip+'_'+tier+'.png',PNG.sync.write(sheet))
    console.log(clip,tier,clips[clip].count*8)
  }
}
}
