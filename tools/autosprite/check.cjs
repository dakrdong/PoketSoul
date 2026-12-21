const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright')
const {PNG}=require('pngjs')
const clips=require('../../sprites/autosprite/clips.json')
const folder='artifacts/autosprite'
fs.mkdirSync(folder,{recursive:true})
const html=fs.readFileSync('index.html','utf8')
const colors=new Set()
const tiers=['m30','00','p30','p60']
const root='sprites/autosprite',direct=root+'/direct'
const file=(clip,tier)=>clip==='idle'&&tier==='00'?root+'/idle.png':direct+'/'+clip+'_'+tier+'.png'
const audit=tiers.flatMap(tier=>Object.keys(clips).flatMap(clip=>{
  const original=clip==='idle'&&tier==='00'
  return require('./color-audit.cjs').audit(original?root:direct,root,original?null:tier,clip).map(row=>({...row,tier}))
}))
assert.equal(audit.length,96)
for(const v of audit){
  assert.deepEqual(v.wrong,[],v.clip+'/'+v.view+' primary fur color drift')
  assert(v.minimumBaseShare>(v.tier==='00'?.45:.40),v.clip+'/'+v.view+' excess shadow')
  if(v.clip==='run'||v.clip==='roll'){
    const idle=audit.find(r=>r.clip==='idle'&&r.view===v.view&&v.tier===r.tier)
    assert(Math.abs(v.outlineMean-idle.outlineMean)<(v.tier==='00'?5:6),'Motion ink drift in '+v.view)
    assert(v.outlineMax-v.outlineMin<10,'Motion ink flicker in '+v.view)
  }
}
fs.writeFileSync(folder+'/color.json',JSON.stringify(audit,null,2))

// A genuine overhead roll hides the cheeks behind the body. Verify the
// selected full-body poses, entry, flight, recovery and exact handoff to idle.
const records=require('../../raw/autosprite/field/manifest.json')
// From behind, a tuck that just rocks back to standing can change nearly
// every pixel. Check the inverted face *in the active sheet*, followed by
// a clean return to the rear view, and a stable centre through the arc.
function checkUpRoll(cels,key){
  const stats=cels.map(buf=>{
    let sum=0,n=0,left=0,right=0,dark=0,inkY=0
    for(let i=0;i<buf.length;i+=4){
      if(!buf[i+3])continue
      const x=i/4%144,y=Math.floor(i/576),color=buf.readUInt32BE(i)>>>8
      sum+=y;n++
      if(color===0xe02e20||color===0xfa6048||color===0xa61a16){
        if(x<72)left++;else right++
      }
      if(color===0x1a110f||color===0x342e34){inkY+=y;dark++}
    }
    return {y:sum/n,cheeks:Math.min(left,right),ink:inkY/dark-sum/n}
  })
  const middle=stats.slice(11,18)
  assert(middle.filter(s=>s.cheeks>=4&&s.ink>5).length>=4,key+' missing upside-down face')
  assert(stats.slice(0,7).concat(stats.slice(-5)).every(s=>s.cheeks<2),key+' lost rear view')
  const flight=stats.slice(7,19).map(s=>s.y)
  assert(Math.max(...flight)-Math.min(...flight)<4,key+' unstable airborne pivot')
  assert(stats[21].y>stats[14].y,key+' missing landing compression')
}
function checkMotion(sheet,tier,clip){
  const {count,cols}=clips[clip],idle=PNG.sync.read(fs.readFileSync(file('idle',tier)))
  const cell=(img,slot)=>{
    const x=slot%cols*144,y=Math.floor(slot/cols)*104
    const data=Buffer.alloc(104*144*4)
    for(let j=0;j<104;j++){
      const start=((y+j)*img.width+x)*4
      img.data.copy(data,j*144*4,start,start+144*4)
    }
    return data
  }
  for(let d=0;d<8;d++){
    const key=clip+'_'+tier+'_'+d
    const frames=records[key].frames
    assert.equal(frames.length,count,key)
    // A backwards somersault may be played in reverse to roll forward.
    // Never change the playback direction halfway through a tumble.
    const sign=clip==='roll'&&frames[0]>frames.at(-1)?-1:1
    assert(frames.every((v,i)=>i===0||sign*(v-frames[i-1])>=0),key+' changes direction')
    const cels=frames.map((_,i)=>cell(sheet,count*d+i))
    const rest=cell(idle,d*clips.idle.count)
    assert(cels[0].equals(rest)&&cels.at(-1).equals(rest),key+' discontinuous contact')
    const different=seq=>new Set(seq.map(b=>b.toString('base64'))).size
    if(clip==='roll'){
      assert(different(cels)>=19&&different(cels.slice(6,20))>=10,key+' missing flight frames')
      let changed=0
      for(let i=0;i<rest.length;i+=4)if(cels[12].readUInt32BE(i)!==rest.readUInt32BE(i))changed++
      assert(changed>550,key+' missing tumble')
      if(d===4)checkUpRoll(cels,key)
    }else{
      assert(different(cels.slice(6,32))>=13,key+' static gait')
    }
  }
}
let checked=0
for(const tier of tiers)for(const [clip,{count,cols,rows}] of Object.entries(clips)){
  const png=fs.readFileSync(file(clip,tier))
  assert(html.includes(png.toString('base64')))
  const sheet=PNG.sync.read(png)
  assert.equal(sheet.width,cols*144)
  assert.equal(sheet.height,rows*104)
  if(clip!=='idle')checkMotion(sheet,tier,clip)
  for(let slot=0;slot<count*8;slot++){
    const x0=slot%cols*144,y0=Math.floor(slot/cols)*104
    let area=0
    for(let y=0;y<104;y++)for(let x=0;x<144;x++){
      const k=((y0+y)*sheet.width+x0+x)*4
      if(!sheet.data[k+3])continue
      assert.equal(sheet.data[k+3],255)
      assert(x>0&&x<143&&y>0&&y<103)
      colors.add(sheet.data.readUInt32BE(k))
      area++
    }
    assert(area>650&&area<1800)
    checked++
  }
}
assert(colors.size<=17)
assert.equal(checked,3840)
console.log(checked,'cels;',colors.size,'colors')
const companion=require('../../sprites/companion/tripo/atlas.json')
const walk=require('../../sprites/companion/walk.json')
// Legacy comparison art. The active embedded textures are tested in tools/companion.test.mjs.
const {createHash}=require('node:crypto')
// A squashed eye-level view can pass the ordinary area tests. The high
// camera should reveal a substantial shell even when facing the player.
const shellColors=new Set([0x412d25,0x60412f,0x815538,0xa5734e,0xc99965])
for(const tier of tiers){
  const png=fs.readFileSync('sprites/companion/walk_'+tier+'.png')
  const sheet=PNG.sync.read(png)
  for(let d=0;d<8;d++){
    const poses=new Set()
    for(let f=0;f<=walk.count;f++){
      const hash=createHash('sha256')
      let area=0,shell=0,top=walk.h,bottom=0
      for(let y=0;y<walk.h;y++){
        const start=((f*walk.h+y)*sheet.width+d*walk.w)*4
        hash.update(sheet.data.subarray(start,start+walk.w*4))
        for(let x=0;x<walk.w;x++)if(sheet.data[start+4*x+3]){
          assert(x>0&&x<walk.w-1&&y>0&&y<walk.h-1)
          if(shellColors.has(sheet.data.readUInt32BE(start+4*x)>>>8))shell++
          top=Math.min(top,y)
          bottom=Math.max(bottom,y)
          area++
        }
      }
      assert(area>10000&&area<30000)
      if(tier==='p60'){
        assert(bottom-top+1>=150,'Flat overhead silhouette at '+d+'/'+f)
        assert(shell/area>.30,'Hidden shell at '+d+'/'+f)
      }
      poses.add(hash.digest('hex'))
    }
    assert.equal(poses.size,walk.count+1)
  }
}
console.log('32 views of the large character with 16 walk poses and a rest pose each')
async function check(){
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=pathToFileURL(path.resolve('index.html')).href
  const shot=async name=>page.screenshot({path:folder+'/'+name+'.png'})
  try{
    await page.addInitScript(({cols,heights,companionRows})=>{
      window.framesUsed=[]
      const api=WebGL2RenderingContext.prototype,original=api.uniform4f
      // Track actual character draws, independent of uniform changes. Ground
      // shadows sample the same images, but never use the sprite shader.
      const draw=api.drawElements,clear=api.clear,source=api.shaderSource
      const spriteShaders=new WeakSet(),spritePrograms=new WeakMap()
      let count=0
      window.drawCounts=[]
      api.shaderSource=function(shader,src){
        if(src.includes('uniform float ghost;'))spriteShaders.add(shader)
        return source.call(this,shader,src)
      }
      api.clear=function(...args){
        if(count)drawCounts.push(count)
        count=0
        return clear.apply(this,args)
      }
      api.drawElements=function(...args){
        const program=this.getParameter(this.CURRENT_PROGRAM)
        if(!spritePrograms.has(program))spritePrograms.set(program,this.getAttachedShaders(program).some(s=>spriteShaders.has(s)))
        if(spritePrograms.get(program))count++
        return draw.apply(this,args)
      }
      api.uniform4f=function(loc,x,y,w,h){
        if((w===cols&&heights.includes(h))||(w===8&&h===companionRows))window.framesUsed.push([h,x+y*w])
        return original.call(this,loc,x,y,w,h)
      }
    },{cols:clips.roll.cols,companionRows:companion.walkCount+3,heights:Object.values(clips).map(c=>c.rows)})
    async function verifySoloView(){
      for(const key of ['5','6','7','8']){
        await page.keyboard.press(key)
        await page.evaluate(()=>drawCounts.length=0)
        await page.waitForFunction(()=>drawCounts.length>=3)
        assert.deepEqual(await page.evaluate(()=>[...new Set(drawCounts)]),[1],'Overlapping sprites at key '+key)
      }
      await page.keyboard.press('6')
    }
    await page.goto(url+'?hero=auto')
    await page.waitForFunction(()=>framesUsed.length>=5)
    await page.waitForFunction(()=>[...document.querySelectorAll('#relics img')].every(i=>i.naturalWidth>0))
    await shot('game')
    await verifySoloView()
    await page.keyboard.down('d')
    await page.waitForFunction(()=>framesUsed.some(([h,f])=>h===19&&Math.floor(f/38)===2&&f%38>=6))
    await shot('move')
    await page.keyboard.down('Shift')
    await page.waitForTimeout(500)
    await page.keyboard.up('Shift')
    await page.keyboard.up('d')
    await page.waitForFunction(()=>document.querySelector('canvas').dataset.motion==='idle')
    const run=await page.evaluate(()=>framesUsed.filter(([h])=>h===19).map(([,f])=>f%38))
    assert(run.some(f=>f<6)&&run.some(f=>f>=6&&f<32)&&run.some(f=>f>=32),'Missing run transitions')
    await page.waitForTimeout(150)
    await page.keyboard.press('h')
    await page.locator('#speed').evaluate(el=>{el.value=.25;el.dispatchEvent(new Event('input'))})
    await shot('menu')
    await page.keyboard.press('Escape')
    await page.evaluate(()=>framesUsed.length=0)
    await page.keyboard.press('Space')
    await page.waitForTimeout(830)
    await shot('dodge')
    await page.waitForTimeout(1400)
    const roll=await page.evaluate(({count,rows})=>[...new Set(framesUsed.filter(([h])=>h===rows).map(([,i])=>i%count))],clips.roll)
    assert(roll.length>=clips.roll.count-1,'Short roll '+roll.length)
    console.log('Quarter-speed roll and recovery',roll.length,'different frames')
    await page.keyboard.press('1')
    await page.setViewportSize({width:390,height:844})
    await page.waitForTimeout(300);await shot('portrait')
    await page.setViewportSize({width:1280,height:800})
    await page.addInitScript(()=>{
      const api=CanvasRenderingContext2D.prototype,draw=api.drawImage
      window.reviewSources=new Map()
      api.drawImage=function(img,...args){
        if(this.canvas.closest('#strips')&&img.src)reviewSources.set(this.canvas,img.src)
        return draw.call(this,img,...args)
      }
    })
    await page.goto(url+'?hero=auto&review=1&speed=0.25')
    await page.waitForFunction(()=>document.querySelectorAll('#strips canvas[data-frame]').length===24)
    await page.waitForTimeout(700)
    await shot('review')
    for(const speed of [.25,1]){
      await page.locator('[data-rate="'+speed+'"]').click()
      const shown=await page.evaluate(async count=>{
        document.querySelector('#rewind').click()
        const views=[...document.querySelectorAll('#strips section:last-child canvas')]
        const seen=new Set(),start=performance.now()
        do{
          const frame=Number(views[0].dataset.frame)
          if(views.length!==8||views.some(c=>Number(c.dataset.frame)!==frame))throw Error('Out of sync')
          seen.add(frame)
          if(frame===count-1)break
          await new Promise(requestAnimationFrame)
        }while(performance.now()-start<4500)
        return [...seen]
      },clips.roll.count)
      assert.equal(shown[0],0)
      assert.equal(shown.at(-1),clips.roll.count-1)
      assert(shown.length>=(speed===.25?25:18),'Roll playback skipped too many frames')
      console.log(speed+'x, eight synchronized views:',shown.length,'roll poses')
      await page.locator('#freeze').click()
      const frames=await page.locator('#strips small').allTextContents()
      assert.equal(frames.length,3)
      await page.waitForTimeout(120)
      assert.deepEqual(await page.locator('#strips small').allTextContents(),frames)
    }
    await page.locator('#source').check()
    async function inspect(turtle){
      await page.waitForFunction(()=>!!document.querySelector('#strips canvas[data-frame]'))
      await page.locator('#source').check()
      const samples=new Set()
      for(const [i,angle] of [-30,0,30,60].entries()){
        await page.keyboard.press(String(i+5))
        const result=await page.evaluate(angle=>{
          const canvases=[...document.querySelectorAll('#strips canvas')]
          const seen=canvases.map(()=>new Set())
          const slider=document.querySelector('#frameSeek')
          for(let i=0;i<=Number(slider.max);i++){
            slider.value=i;slider.dispatchEvent(new Event('input'))
            canvases.forEach((canvas,d)=>{
              const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
              if(!data.some((n,k)=>k%4===3&&n===255))throw Error('Empty view '+d+' at '+i)
              if(Number(canvas.dataset.pitch)!==angle)throw Error('Stale tier')
              seen[d].add(canvas.dataset.frame)
            })
          }
          return [seen.map(s=>s.size),canvases[0].toDataURL()]
        },angle)
        assert.deepEqual(result[0],turtle?Array(8).fill(companion.walkCount):Object.values(clips).flatMap(c=>Array(8).fill(c.count)))
        samples.add(result[1])
        if(!turtle){
          const sources=await page.evaluate(()=>[...document.querySelectorAll('#strips section')].map(section=>{
            const ids=new Set([...section.querySelectorAll('canvas')].map(c=>reviewSources.get(c)))
            if(ids.size!==1)throw Error('Mixed source directions')
            const src=[...ids][0].split(',')[1]
            return [src.length,src.slice(160,384)]
          }))
          const expected=Object.keys(clips).map(clip=>{
            const src=fs.readFileSync(file(clip,tiers[i])).toString('base64')
            return [src.length,src.slice(160,384)]
          })
          assert.deepEqual(sources,expected,'Different sheets in review for '+angle)
          if(angle===60){
            await page.locator('#frameSeek').evaluate(e=>{e.value=26;e.dispatchEvent(new Event('input'))})
            await shot('direct-review-60')
          }
        }
      }
      assert.equal(samples.size,4)
    }
    await inspect(false)
    await page.locator('#otherHero').click()
    await page.locator('#turnaround img').waitFor()
    await inspect(true)
    await shot('walk-review')
    await page.locator('#toGame').click()
    await page.waitForFunction(()=>document.body.classList.contains('turtle')&&framesUsed.length>=2)
    await verifySoloView()
    await page.keyboard.down('a')
    await page.waitForFunction(rows=>framesUsed.some(([h,f])=>h===rows&&f>=8&&f%8===6),companion.walkCount+3)
    await page.keyboard.up('a')
    await page.keyboard.press('6')
    await page.waitForTimeout(500)
    await shot('turtle')
    assert.deepEqual(errors,[])
    console.log('All 128 animated views OK')
  }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
