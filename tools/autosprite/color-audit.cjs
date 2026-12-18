const {PNG}=require('pngjs'),fs=require('node:fs')
const ramp=['fff5a2','ffe85c','ffd32c','f6b420','e48a18','ba5e14'].map(c=>parseInt(c,16))
const dirs=['down','southeast','right','northeast','up','northwest','left','southwest']
function audit(base,meta=base,directTier,only=directTier?'idle':null){
  const clips=JSON.parse(fs.readFileSync(meta+'/clips.json'))
  const report=[]
  for(const [clip,{count,cols}] of Object.entries(clips)){
    if(only&&clip!==only)continue
    const sheet=PNG.sync.read(fs.readFileSync(base+'/'+clip+(directTier?'_'+directTier:'')+'.png'))
    for(const [dir,view] of dirs.entries()){
      const hues=[],baseShares=[],wrong=[],outlines=[]
      const dy=sheet.width*4,neighbors=[-4,4,-dy,dy]
      for(let i=0;i<count;i++){
        const slot=count*dir+i,x0=(slot%cols)*144,y0=Math.floor(slot/cols)*104
        const pixels=ramp.map(()=>0)
        let rim=0,light=0
        for(let y=0;y<104;y++)for(let x=0;x<144;x++){
          const k=((y0+y)*sheet.width+x0+x)*4
          if(!sheet.data[k+3])continue
          if(neighbors.some(offset=>!sheet.data[k+3+offset])){
            rim++
            light+=.213*sheet.data[k]+.715*sheet.data[k+1]+.072*sheet.data[k+2]
          }
          const code=ramp.indexOf(sheet.data.readUInt32BE(k)>>>8)
          if(code>=0)pixels[code]++
        }
        outlines.push(light/rim)
        const n=pixels.reduce((a,b)=>a+b,0)
        if(!n||pixels[2]!==Math.max(...pixels))wrong.push(i)
        baseShares.push(pixels[2]/n)
        hues.push(pixels.reduce((a,b,j)=>a+b*((ramp[j]>>8)&255),0)/n)
      }
      report.push({clip,view,count,wrong,minimumBaseShare:+Math.min(...baseShares).toFixed(3),
        outlineMean:+(outlines.reduce((a,b)=>a+b,0)/count).toFixed(2),
        outlineMin:+Math.min(...outlines).toFixed(2),outlineMax:+Math.max(...outlines).toFixed(2),
        meanGreen:+(hues.reduce((a,b)=>a+b,0)/count).toFixed(2)})
    }
  }
  return report
}
if(require.main===module){
  const rows=audit(process.argv[2]||'sprites/autosprite')
  for(const row of rows)console.log(row.clip,row.view,row.wrong.length,row.minimumBaseShare,row.meanGreen)
  console.log('Frames without dominant #FFD32C:',rows.reduce((sum,r)=>sum+r.wrong.length,0))
}
module.exports={audit}
