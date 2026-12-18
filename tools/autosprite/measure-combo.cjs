// Measure authored cels on the buffered combo path, excluding world-space travel.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {PNG}=require('pngjs')
const {w,h,root}=require('./bake.cjs')
const clips=require('../../sprites/autosprite/combat/clips.json')

function silhouette(sheet,slot,cols){
  const sx=slot%cols*w,sy=Math.floor(slot/cols)*h
  const alpha=new Uint8Array(w*h)
  let x=0,y=0,area=0
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(!sheet.data[((sy+j)*sheet.width+sx+i)*4+3])continue
    alpha[j*w+i]=1
    x+=i
    y+=j
    area++
  }
  assert(area>0,'Empty cell '+slot)
  return {x:x/area,y:y/area,area,alpha}
}

function difference(a,b){
  let common=0
  for(let i=0;i<a.alpha.length;i++)common+=a.alpha[i]&b.alpha[i]
  return {
    move:Math.hypot(b.x-a.x,b.y-a.y),
    delta:1-common/(a.area+b.area-common),
    area:Math.abs(b.area-a.area)/a.area
  }
}

async function main(){
  const {pilot,attackFrame}=await import('../../src/attacks.js')
  const {ATK_SPEC}=await import('../../src/movement.js')
  const rows=[]
  for(const tier of ['m30','00','p30','p60']){
    for(const clip of ['atk3','atk4','atk5']){
      const {count,cols}=clips[clip]
      const image=PNG.sync.read(fs.readFileSync(root+'combat/'+tier+'/'+clip+'.png'))
      const last=clip==='atk5'?count-1:attackFrame(pilot[clip],ATK_SPEC[clip].cancelAt-1e-6)
      for(let d=0;d<8;d++){
        let previous=silhouette(image,d*count,cols)
        for(let i=1;i<=last;i++){
          const current=silhouette(image,d*count+i,cols)
          rows.push({tier,clip,d,i,...difference(previous,current)})
          previous=current
        }
      }
    }
  }
  for(const name of ['atk3','atk4','atk5','rise']){
    const group=rows.filter(r=>name==='rise'?r.clip==='atk5'&&r.i>=13:r.clip===name)
    const summary=['move','delta','area'].map(key=>{
      const v=group.map(r=>r[key]).sort((x,y)=>x-y)
      return key+' p95 '+v[Math.ceil(v.length*.95)-1].toFixed(2)+' max '+v.at(-1).toFixed(2)
    })
    console.log(name,group.length,summary.join('  '))
  }
  const dest='artifacts/autosprite/combo-audit'
  fs.mkdirSync(dest,{recursive:true})
  fs.writeFileSync(dest+'/metrics.json',JSON.stringify(rows))
}
main().catch(err=>{console.error(err);process.exitCode=1})
