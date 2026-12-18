const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {PNG}=require('pngjs')
const clips=require('../../sprites/autosprite/combat/clips.json')
const folder='artifacts/autosprite'
const html=fs.readFileSync('index.html','utf8')
const colors=new Set()
let total=0
for(const tier of ['m30','00','p30','p60']){
  for(const [clip,{count,cols,rows}] of Object.entries(clips)){
    const file='sprites/autosprite/combat/'+tier+'/'+clip+'.png'
    const buf=fs.readFileSync(file)
    assert(html.includes(buf.toString('base64')),file)
    const im=PNG.sync.read(buf)
    assert.equal(im.width,cols*144)
    assert.equal(im.height,rows*104)
    for(let k=0;k<count*8;k++){
      let area=0
      const left=k%cols*144,top=Math.floor(k/cols)*104
      for(let y=0;y<104;y++)for(let x=0;x<144;x++){
        const idx=((top+y)*im.width+left+x)*4
        if(!im.data[idx+3])continue
        assert(x>0&&x<143&&y>0&&y<103&&im.data[idx+3]===255,file+' clipped '+k)
        colors.add(im.data.readUInt32BE(idx))
        area++
      }
      assert(area>640&&area<1850,file+' area '+area+' frame '+k)
      total++
    }
  }
}
assert.equal(colors.size,17)
console.log(total,'combat cels in 17 colors')
async function check(){
  const url=pathToFileURL(path.resolve('index.html')).href
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try{
    const p=await browser.newPage({viewport:{width:960,height:600}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
    const shot=name=>p.screenshot({path:folder+'/'+name+'.png'})
    await p.addInitScript(()=>{
      window.actions=[]
      const capture=()=>{
        const name=document.querySelector('canvas')?.dataset.motion
        if(name&&actions.at(-1)!==name)actions.push(name)
        requestAnimationFrame(capture)
      }
      requestAnimationFrame(capture)
    })
    await p.goto(url+'?hero=auto&demo=combo&speed=0.25')
    const seen=name=>p.waitForFunction(name=>actions.includes(name),name,{timeout:15000})
    await seen('atk3')
    await p.waitForFunction(()=>{const d=document.querySelector('canvas').dataset;return d.motion==='atk3'&&+d.cel>=14})
    await shot('tail-strike')
    await seen('atk5')
    await p.waitForTimeout(1000)
    await shot('impact')
    await p.waitForFunction(()=>actions.includes('atk5')&&actions.at(-1)==='idle')
    assert.deepEqual(await p.evaluate(()=>actions.filter(a=>a!=='idle')),['atk1','atk2','atk3','atk4','atk5'])
    assert.equal(await p.textContent('#powerAmount'),'25 / 100')
    assert.match(await p.textContent('#damage'),/^5회/)
    await p.locator('#speed').evaluate(el=>{el.value=1;el.dispatchEvent(new Event('input'))})
    for(let level=1;level<=4;level++){
      await p.keyboard.press(String(level+4))
      await p.evaluate(()=>actions.length=0)
      await p.keyboard.press('b')
      await seen('heavy'+level)
      if(level===4){await p.waitForTimeout(330);await shot('heavy4')}
      await p.waitForFunction(()=>actions.at(-1)==='idle')
      const expected=[...Array.from({length:level},(_,i)=>'atk'+(i+1)),'heavy'+level]
      assert.deepEqual(await p.evaluate(()=>actions.filter(a=>a!=='idle')),expected)
    }
    assert.match(await p.textContent('#damage'),/^19회/)
    await p.keyboard.press('r')
    await p.keyboard.press('n')
    await p.evaluate(()=>actions.length=0)
    await p.mouse.click(480,320)
    await p.mouse.click(480,320,{button:'right'})
    await seen('heavy1')
    await p.waitForFunction(()=>actions.at(-1)==='idle')
    assert.equal(await p.textContent('#powerAmount'),'15 / 100')
    await p.keyboard.down('y')
    await seen('charge')
    await p.waitForTimeout(1050)
    await shot('charging')
    await p.locator('#speed').evaluate(el=>{el.value=2;el.dispatchEvent(new Event('input'))})
    await p.waitForFunction(()=>document.querySelector('#power').classList.contains('boost'))
    await p.keyboard.up('y')
    await p.waitForFunction(()=>actions.at(-1)==='idle')
    assert.equal(await p.textContent('#powerPhase'),'공격력 +30%')
    await shot('charged')
    await p.keyboard.press('j')
    await p.waitForFunction(()=>document.querySelector('#damage').textContent.endsWith('−13'))
    await p.waitForFunction(()=>document.querySelector('#power').hidden)
    await p.goto(url+'?hero=auto&review=1&set=combat&speed=0.25')
    await p.waitForFunction(()=>document.querySelectorAll('#strips canvas[data-frame]').length===80)
    const routes=await p.evaluate(()=>{
      const route=document.querySelector('#chainRoute'),slider=document.querySelector('#frameSeek')
      const tiles=[...document.querySelectorAll('#chainPreview canvas')]
      if(tiles.length!==8)throw Error('Missing directions')
      return [5,1,2,3,4].map(level=>{
        route.value=String(level)
        route.dispatchEvent(new Event('change'))
        const names=[]
        for(let i=0;i<=+slider.max;i+=4){
          slider.value=String(i)
          slider.dispatchEvent(new Event('input'))
          const {motion,frame}=tiles[0].dataset
          if(!tiles.every(c=>c.dataset.motion===motion&&c.dataset.frame===frame))throw Error('Chain direction drift')
          if(names.at(-1)!==motion)names.push(motion)
        }
        return names
      })
    })
    for(const [i,level] of [5,1,2,3,4].entries()){
      const expected=Array.from({length:level},(_,i)=>'atk'+(i+1))
      if(level<5)expected.push('heavy'+level)
      assert.deepEqual(routes[i],expected)
    }
    await p.selectOption('#chainRoute','5')
    await p.keyboard.press('8')
    await p.locator('#frameSeek').evaluate(el=>{el.value=Math.round(+el.max*.52);el.dispatchEvent(new Event('input'))})
    await shot('eight-way-combo')
    await p.locator('#freeze').click()
    await p.waitForFunction(()=>document.querySelector('#chainPreview canvas').dataset.motion==='atk5')
    await p.locator('#source').check()
    for(const [i,pitch] of [-30,0,30,60].entries()){
      await p.keyboard.press(String(i+5))
      const views=await p.evaluate(pitch=>{
        const canvases=[...document.querySelectorAll('#strips canvas')]
        const seen=canvases.map(()=>new Set())
        const seek=document.querySelector('#frameSeek')
        for(let i=0;i<=Number(seek.max);i++){
          seek.value=i;seek.dispatchEvent(new Event('input'))
          canvases.forEach((c,n)=>{
            if(Number(c.dataset.pitch)!==pitch)throw Error('Pitch mismatch')
            seen[n].add(c.dataset.frame)
          })
        }
        return seen.map(s=>s.size)
      },pitch)
      assert.deepEqual(views,Object.values(clips).flatMap(s=>Array(8).fill(s.count)))
    }
    assert.deepEqual(errors,[])
    console.log('5-hit combo at 0.25x, all four heavy branches at 1x, mouse inputs, charging and 320 combat views OK')
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
