// Record real browser playback. Capture all eight live canvases in one stream
// and log their displayed frames separately from the authored exposure list.
const {chromium}=require('playwright'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const label=process.argv[2]||'after'
assert(/^[a-z0-9-]+$/.test(label))
const dest='artifacts/autosprite/combo-audit/'+label
fs.mkdirSync(dest,{recursive:true})
async function record(page,pitch,speed){
  const title=pitch+'deg-'+speed+'x'
  await page.locator('[data-rate="'+speed+'"]').click()
  await page.evaluate(()=>{
    window.videoData=new Promise((resolve,reject)=>{
      const tiles=[...document.querySelectorAll('#chainPreview canvas')]
      const c=document.createElement('canvas')
      c.width=880;c.height=166
      const g=c.getContext('2d'),chunks=[],stream=c.captureStream(60)
      const rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:4500000})
      const log=[]
      rec.ondataavailable=e=>chunks.push(e.data)
      rec.onstop=()=>{
        const reader=new FileReader()
        reader.onload=()=>resolve({video:reader.result.split(',')[1],log})
        reader.readAsDataURL(new Blob(chunks))
        stream.getTracks().forEach(t=>t.stop())
      }
      let start,prev
      function sample(t){
        start??=t
        const {motion,frame,pitch}=tiles[0].dataset
        if(tiles.some(c=>c.dataset.frame!==frame||c.dataset.motion!==motion||pitch!==c.dataset.pitch)){
          reject(Error('Unsynchronised directions'));return
        }
        if(prev==='atk5'&&motion==='atk1'){rec.stop();return}
        if(t-start>18000){reject(Error('Playback stalled'));return}
        prev=motion
        log.push([Math.round((t-start)*10)/10,motion,+frame,+pitch])
        g.fillStyle='#87a8af';g.fillRect(0,0,880,166)
        tiles.forEach((el,d)=>g.drawImage(el,d*110,0))
        requestAnimationFrame(sample)
      }
      document.querySelector('#rewind').addEventListener('click',()=>{
        rec.start();requestAnimationFrame(sample)
      },{once:true})
    })
  })
  await page.locator('#rewind').click()
  const {video,log}=await page.evaluate(()=>window.videoData)
  fs.writeFileSync(dest+'/'+title+'.webm',Buffer.from(video,'base64'))
  fs.writeFileSync(dest+'/'+title+'.json',JSON.stringify(log))
  const arcs=log.filter((r,i,a)=>!i||r[1]!==a[i-1][1])
  assert.deepEqual(arcs.map(row=>row[1]),['atk1','atk2','atk3','atk4','atk5'])
  assert(log.every((row,i)=>row[3]===pitch&&(!i||row[1]!==log[i-1][1]||row[2]>=log[i-1][2])))
  const shots=arcs.map(([,action])=>{
    const frames=log.filter(row=>row[1]===action)
    return [action,frames[0][2],frames.at(-1)[2],new Set(frames.map(f=>f[2])).size]
  })
  const hz=Math.round((log.length-1)*1000/log.at(-1)[0])
  console.log(title,hz+'Hz',shots.map(([a,start,end,n])=>a+' '+start+'-'+end+' ('+n+')').join(' '))
  return {pitch,speed,shots,hz}
}
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']})
 try{
   const page=await browser.newPage({viewport:{width:1360,height:780}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(pathToFileURL(path.resolve('index.html')).href+'?hero=auto&review=1&set=combat&pitch=30&speed=0.25')
   await page.waitForFunction(()=>document.querySelectorAll('#chainPreview canvas[data-frame]').length===8)
   const results=[]
   for(const [i,pitch] of [-30,0,30,60].entries()){
     await page.keyboard.press(String(i+5))
     for(const speed of [.25,1])results.push(await record(page,pitch,speed))
   }
   assert.deepEqual(errors,[])
   fs.writeFileSync(dest+'/playback.json',JSON.stringify(results,null,2))
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
