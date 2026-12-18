// Package AutoSprite takes for the runtime. Each angle and each direction
// has its own downloaded loop. No view synthesis, rotation or mirroring.
const fs=require('node:fs'),assert=require('node:assert/strict'),{PNG}=require('pngjs')
const {read,stamp,measure,inkRun,dirs,w,h,cols,root}=require('./bake.cjs')
const {pivot}=require('./roll.cjs')
const {idle}=require('../../sprites/autosprite/clips.json')
const median=ns=>ns.slice().sort((a,b)=>a-b)[Math.floor(ns.length/2)]
const dest=root+'direct/'
fs.mkdirSync(dest,{recursive:true})
for(const tier of ['m30','p30','p60']){
  const sheet=new PNG({width:cols*w,height:idle.rows*h})
  for(const [d,view] of dirs.entries()){
    const {img,frames}=read('direct/'+tier,view)
    assert.equal(frames.length,idle.count)
    const stats=frames.map(f=>measure(img,f))
    const target=d%4===0?1160:1220
    const mass=median(stats.map(m=>m.area))
    const scale=Math.min(Math.sqrt(target/mass),64/Math.max(...frames.map(f=>f.trim.h)))
    const cx=median(frames.filter((_,i)=>i%4===0).map(f=>pivot(img,f)[0]))
    const ground=median(stats.map(m=>m.base))
    const areas=[]
    for(const [i,f] of frames.entries()){
      const slot=d*idle.count+i
      // A single isotropic scale and a fixed origin for the whole take
      // let the artist's breathing, ear movement and tail bob survive.
      areas.push(stamp(sheet,slot,img,f,scale,cx,ground)+inkRun(sheet,slot,d))
    }
    assert(Math.min(...areas)>750&&Math.max(...areas)<1850,tier+'/'+view)
    console.log(tier,view,Math.min(...areas),Math.max(...areas),Math.round(ground-Math.max(...stats.map(m=>m.base))))
  }
  fs.writeFileSync(dest+'idle_'+tier+'.png',PNG.sync.write(sheet))
}
