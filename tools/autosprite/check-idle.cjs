const fs=require('node:fs'),assert=require('node:assert/strict'),{PNG}=require('pngjs')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {resolve}=require('node:path')
const refs=require('../../raw/autosprite/direct/manifest.json')
const url=pathToFileURL(resolve('index.html')).href
const html=fs.readFileSync('index.html','utf8')
const sheets=new Set(Object.values(refs).map(t=>t.sheet))
assert.equal(sheets.size,24)
const source=fs.readFileSync('tools/pixelize_sprites.py','utf8').split('PALETTE:')[1].split('WHITE_IDX')[0]
const palette=new Set([...source.matchAll(/\((\d+),\s*(\d+),\s*(\d+)\)/g)]
  .map(m=>Buffer.from([...m.slice(1).map(Number),255]).readUInt32BE()))
assert.equal(palette.size,17)
let total=0
for(const tier of ['m30','p30','p60']){
  const rows=require('./color-audit.cjs').audit('sprites/autosprite/direct','sprites/autosprite',tier)
  assert.equal(rows.length,8)
  for(const row of rows){
    assert.deepEqual(row.wrong,[])
    assert(row.minimumBaseShare>.45&&row.outlineMean<53,tier+' '+row.view)
  }
  const file=fs.readFileSync('sprites/autosprite/direct/idle_'+tier+'.png')
  assert(html.includes(file.toString('base64')))
  const img=PNG.sync.read(file)
  for(let d=0;d<8;d++){
    const frames=new Set()
    for(let f=0;f<56;f++){
      const slot=d*56+f,ox=slot%16*144,oy=Math.floor(slot/16)*104
      let area=0,hash=0
      for(let y=0;y<104;y++)for(let x=0;x<144;x++){
        const offset=((oy+y)*img.width+ox+x)*4
        const rgb=img.data.readUInt32BE(offset)
        if(!img.data[offset+3])continue
        assert(palette.has(rgb))
        assert(x>=20&&x<124&&y>=9&&y<93,tier+'/'+d+'/'+f+' cropped')
        hash=(Math.imul(hash,31)+rgb+x+144*y)|0
        area++
      }
      assert(area>750&&area<1850)
      frames.add(hash);total++
    }
    assert(frames.size>=10,tier+'/'+d+' minimal motion')
  }
}
console.log(total,'cels from 24 AutoSprite takes')
async function test(){
  const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try{
    const p=await b.newPage({viewport:{width:1170,height:780}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))})
    const shot=name=>p.screenshot({path:'artifacts/autosprite/'+name+'.png'})
    await p.goto(url+'?hero=auto&review=1&set=idle&pitch=60&speed=0.25')
    await p.waitForFunction(()=>document.querySelectorAll('#strips canvas[data-frame]').length===12)
    await shot('idle-comparison')
    await p.locator('#freeze').click()
    for(const key of ['5','6','7','8']){
      await p.keyboard.press(key)
      const views=await p.evaluate(()=>{
        const seek=document.querySelector('#frameSeek')
        const thumbs=[...document.querySelectorAll('#strips button')]
        const large=[...document.querySelectorAll('#idleFocus canvas')]
        const ids=new Set()
        const tier=document.querySelector('#reviewPitch').selectedIndex
        if(large.length!==4||large[tier].closest('figure').dataset.selected!=='true')throw Error('incorrect pitch')
        for(let i=0;i<56;i++){
          seek.value=i;seek.dispatchEvent(new Event('input'))
          thumbs[i%8].click()
          if(large.some(el=>Number(el.dataset.frame)!==i||Number(el.dataset.dir)!==i%8))throw Error('lost sync')
          if(large[tier].toDataURL()!==thumbs[i%8].firstChild.toDataURL())throw Error('wrong direction')
          ids.add(large[tier].toDataURL())
        }
        return ids.size
      })
      assert(views>=24)
    }
    await p.locator('#idleChoice+.angles button').nth(2).click()
    await p.locator('[data-rate="1"]').click()
    await p.locator('#toGame').click()
    await p.waitForFunction(()=>document.querySelector('canvas').dataset.motion==='idle')
    await p.waitForTimeout(600)
    await shot('direct-game')
    await p.goto(url+'?hero=auto&demo=combo&speed=0.25')
    await p.waitForFunction(()=>{const d=document.querySelector('canvas').dataset;return d.motion==='atk3'&&Number(d.cel)>=15})
    await p.keyboard.press('9')
    const stopped=await p.locator('canvas').first().getAttribute('data-cel')
    for(const key of ['6','7','8']){
      await p.keyboard.press(key)
      await p.waitForTimeout(160)
      await shot('sweep-'+key)
      assert.equal(await p.locator('canvas').first().getAttribute('data-cel'),stopped)
    }
    await p.keyboard.press('9')
    await p.waitForFunction(()=>document.querySelector('canvas').dataset.motion==='atk4')
    assert.deepEqual(errors,[])
    console.log('All idle tiers and directions, field preview and frozen combat camera OK')
  }finally{await b.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
