// Validate the actual indexed cels and the source that authored each view.
const {PNG}=require('pngjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const {audit}=require('./color-audit.cjs')
const {dirs,root,w,h,cols}=require('./bake.cjs')
const {timeline}=require('./battle-cuts.cjs')
const clips=require('../../sprites/autosprite/combat/clips.json')
const idle=require('../../sprites/autosprite/clips.json').idle
const read=f=>PNG.sync.read(fs.readFileSync(f))
const cut=(image,slot)=>{
  const buf=new PNG({width:w,height:h})
  PNG.bitblt(image,buf,slot%cols*w,Math.floor(slot/cols)*h,w,h,0,0)
  return buf.data
}
async function main(){
  const {pilot,attackFrame}=await import('../../src/attacks.js')
  const {ATK_SPEC}=await import('../../src/movement.js')
  const report=[],ids=new Set(),sheets=new Set()
  let joins=0,total=0
  for(const tier of ['m30','00','p30','p60']){
    if(process.argv.length>2&&!process.argv.slice(2).includes(tier))continue
    const {jobs}=require('../../raw/autosprite/battle/'+tier+'.json')
    for(const name of ['pair','spin','air','h1','h2','h3','h4','charge']){
      const job=jobs[name]
      assert(job.done&&job.status==='succeeded',tier+'/'+name)
      assert(!ids.has(job.job))
      ids.add(job.job)
      assert.deepEqual(Object.values(job.sheets).sort(),dirs.slice().sort())
      for(const id of Object.keys(job.sheets)){
        assert(!sheets.has(id))
        sheets.add(id)
      }
    }
    const base=root+'combat/'
    const rest=read(tier==='00'?root+'idle.png':root+'direct/idle_'+tier+'.png')
    const ref=tier==='00'?audit(root,root,null,'idle'):audit(root+'direct/',root,tier)
    const inks=audit(base+tier,base)
    const bank={}
    for(const [clip,{count}] of Object.entries(clips)){
      const im=bank[clip]=read(base+tier+'/'+clip+'.png')
      for(const [d,heading] of dirs.entries()){
        const name=tier+'/'+clip+'/'+heading
        const at=i=>cut(im,d*count+i)
        const seq=timeline(tier,clip,d)
        if(clip==='atk3'||(clip==='heavy3'&&tier!=='p30')){
          assert.equal(new Set(seq.map(p=>p.dir)).size,8,name)
          assert.equal(seq[clip==='atk3'?16:12].dir,(d+4)%8,name)
        }
        const start=cut(rest,d*idle.count)
        assert(start.equals(at(count-1)),name+' idle exit')
        let enter=start
        if(clip!=='atk1'&&clip!=='charge'){
          const prev='atk'+(Number(clip.at(-1))-(clip.startsWith('heavy')?0:1))
          const track=pilot[prev],handoff=attackFrame(track,ATK_SPEC[prev].cancelAt-1e-6)
          enter=cut(bank[prev],d*clips[prev].count+handoff)
          joins++
        }
        assert(enter.equals(at(0)),name+' entry')
        const record=inks.find(a=>a.clip===clip&&a.view===heading)
        const delta=+(record.outlineMean-ref[d].outlineMean).toFixed(2)
        const inkRange=+(record.outlineMax-record.outlineMin).toFixed(2)
        const valid=!record.wrong.length&&record.minimumBaseShare>.40&&Math.abs(delta)<5&&inkRange<10
        if(!valid)console.log(name,'gold',record.minimumBaseShare,'ink',delta,inkRange,record.wrong)
        report.push({tier,...record,delta,inkRange,valid})
        total+=count
      }
    }
    const rows=report.filter(a=>a.tier===tier)
    console.log(tier,'min base',Math.min(...rows.map(a=>a.minimumBaseShare)),'max ink delta',
      Math.max(...rows.map(a=>Math.abs(a.delta))),'max ink range',Math.max(...rows.map(a=>a.inkRange)))
  }
  if(process.argv.length===2){
    fs.mkdirSync('artifacts/autosprite',{recursive:true})
    fs.writeFileSync('artifacts/autosprite/combat-color.json',JSON.stringify(report,null,2)+'\n')
    assert.equal(ids.size,32)
    assert.equal(sheets.size,256)
    assert.equal(joins,256)
    assert.equal(total,7904)
  }
  assert(report.every(r=>r.valid),'Combat palette or outline drift')
  console.log(ids.size,'packs,',sheets.size,'direction sheets,',joins,'pixel-exact combo joins,',total,'cels OK')
}
main().catch(e=>{console.error(e);process.exitCode=1})
