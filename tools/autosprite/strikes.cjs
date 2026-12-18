// Bake whole AutoSprite drawings at the requested pitch. The game supplies
// the world-space path. A cut is a frame number, optionally with a yaw change.
const assert=require('node:assert/strict'),fs=require('node:fs'),{PNG}=require('pngjs')
const {read,stamp,measure,inkRun,dirs,w,h,cols,root}=require('./bake.cjs')
const {pivot}=require('./roll.cjs')
const {audit}=require('./color-audit.cjs')
const {matchInk,matchBelly,furShare,copyRest}=require('./direct-field.cjs')
const {timeline}=require('./battle-cuts.cjs')
const out=root+'combat/',tiers=['m30','00','p30','p60']
const restCount=require('../../sprites/autosprite/clips.json').idle.count
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
function stance(rest,d){
  const slot=d*restCount
  const buf=new PNG({width:256,height:256})
  PNG.bitblt(rest,buf,slot%cols*w,Math.floor(slot/cols)*h,w,h,0,0)
  const [x,y]=pivot(buf,{x:0,y:0})
  const {area,cx,cy}=measure(buf,{x:0,y:0,trim:{x:0,y:0,w,h}})
  return {dx:x-w/2,rise:81-y,area,cx:cx-w/2,cy:81-cy}
}
function sources(tier){
  const files=new Map(),poses=new Map()
  return function sample({pack,dir,frame}){
    const name=pack==='tumble'?'field/roll/'+tier:'battle/'+tier+'/'+pack,key=name+'/'+dir
    if(!files.has(key)){
      if(files.size>=24)files.delete(files.keys().next().value)
      files.set(key,read(name,dirs[dir]))
    }
    const {img,frames}=files.get(key),f=frames[frame]
    assert(f,key+' missing '+frame)
    const id=key+'/'+frame
    if(!poses.has(id)){
      const {area,base,cx,cy}=measure(img,f),[x,y]=pivot(img,f)
      assert(area>2500&&Number.isFinite(x+y),id+' invalid silhouette')
      poses.set(id,{area,base,x,y,cx,cy})
    }
    return {img,f,...poses.get(id)}
  }
}
function paint(sheet,slot,pose,ref,d,target,tier,clip,i){
  const {img,f,x,y,base,area,air,dx,dy}=pose
  // A swinging tail changes the bounding box much more than the body.
  // Dampen camera zoom through the alpha mass, with the same scale on X/Y.
  const size=Math.sqrt((ref.area-65)/(.82*area+.18*pose.local))
  // A spinning tail can swap the lowest point between the toes and
  // the ears. In flight track mass, on landing align the actual contact.
  const spin=clip==='atk3',flip=clip==='atk4',slam=clip==='atk5'
  const steady=spin||flip||slam
  const balance=steady?air*.75:0
  const foot=(base-y)*size
  const ground=clamp(foot,ref.rise-6,ref.rise+6)
  const recover=slam?clamp((i-17)/10,0,1):0
  const cx=x-(dx+ref.dx)/size+(pose.cx-x)*(balance+recover)+(ref.dx-ref.cx)*recover/size
  const mid=ref.rise+(pose.cy-y)*size*(steady?.82:0)
  const centre=ground*(1-air)+mid*air+dy
  const contact=slam?clamp((i-8)/4,0,1):flip?clamp((i-23)/2,0,1):0
  const lift=clamp(centre*(1-contact)+foot*contact,foot-19,76-(y-f.trim.y)*size)
  let count=0
  const bright=tier==='p60'&&pose.pack==='h2'
  for(const fill of bright?[-20,-24,-28]:[0,8,16,24,32,40,48,56,64,72,80,88]){
    count=stamp(sheet,slot,img,f,size,cx,y,lift,0,fill)
    if(furShare(sheet,slot)>.54)break
  }
  if(tier==='m30'&&d===4&&pose.pack==='tumble')matchBelly(sheet,slot)
  count+=inkRun(sheet,slot,d)
  assert(count>640&&count<1850,'area '+count+' in slot '+slot)
  matchInk(sheet,slot,target)
  if(clip==='atk4'||clip==='atk5')matchInk(sheet,slot,target)
}
function copy(source,from,sheet,to){
  PNG.bitblt(source,sheet,from%cols*w,Math.floor(from/cols)*h,w,h,to%cols*w,Math.floor(to/cols)*h)
}
function bake(tier,clips,links){
  const sample=sources(tier),sheets={}
  const rest=PNG.sync.read(fs.readFileSync(tier==='00'?root+'idle.png':root+'direct/idle_'+tier+'.png'))
  const inks=tier==='00'?audit(root,root,null,'idle'):audit(root+'direct/',root,tier)
  const refs=dirs.map((_,d)=>stance(rest,d))
  fs.mkdirSync(out+tier,{recursive:true})
  for(const [clip,{count,rows}] of Object.entries(clips)){
    const sheet=sheets[clip]=new PNG({width:w*cols,height:h*rows})
    const link=links[clip]
    for(let d=0;d<8;d++){
      const seq=timeline(tier,clip,d)
      assert.equal(seq.length,count,clip)
      const drawings=seq.map(c=>c.pack==='idle'?{...c,area:0}:{...c,...sample(c)})
      // Carry the forepaw's recoil into the charge or the tail wind-up.
      // The paired strikes and the airborne follow-up share a take.
      const carry=clip==='atk3'||clip==='heavy2'?3:clip==='heavy1'?2:0
      for(const [i,p] of drawings.entries()){
        const slot=d*count+i
        if(i<=carry&&link){
          const [previous,last]=link
          copy(sheets[previous],d*clips[previous].count+last+i,sheet,slot)
        }else if(i===0||i===count-1||p.pack==='idle'){
          copyRest(sheet,slot,rest,d)
        }else{
          const near=drawings.slice(Math.max(0,i-2),i+3).map(q=>q.area).filter(Boolean).sort((a,b)=>a-b)
          p.local=near[near.length>>1]
          paint(sheet,slot,p,refs[d],d,inks[d].outlineMean,tier,clip,i)
        }
      }
    }
    fs.writeFileSync(out+tier+'/'+clip+'.png',PNG.sync.write(sheet))
    console.log(tier,clip,8*count)
  }
}
async function main(){
  const {pilot,attackFrame}=await import('../../src/attacks.js')
  const {ATK_SPEC}=await import('../../src/movement.js')
  const clips={},links={}
  for(const clip of ['atk1','atk2','atk3','atk4','atk5','heavy1','heavy2','heavy3','heavy4','charge']){
    const spec=clip.startsWith('heavy')?pilot.atk_heavy:pilot[clip]
    const count=spec?.ms.length||18
    clips[clip]={count,cols,rows:Math.ceil(8*count/cols),fps:spec?1000*count/spec.duration:15}
  }
  // The last possible drawing before the buffered cancel is the first
  // drawing of either follow-up. Use gameplay time, including for atk3.
  for(let j=1;j<=4;j++){
    const key='atk'+j,index=attackFrame(pilot[key],ATK_SPEC[key].cancelAt-1e-6)
    links['atk'+(j+1)]=links['heavy'+j]=[key,index]
  }
  for(const tier of tiers){
    if(process.argv.length>2&&!process.argv.slice(2).includes(tier))continue
    bake(tier,clips,links)
  }
  fs.writeFileSync(out+'clips.json',JSON.stringify(clips,null,2)+'\n')
}
module.exports={sources,stance,paint,copy}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
