// Shared palette and sampling helpers. Rebuild the approved eye-level rest pose.
const fs=require('node:fs'),assert=require('node:assert/strict'),{PNG}=require('pngjs')
const dirs=['down','southeast','right','northeast','up','northwest','left','southwest']
const master=fs.readFileSync('tools/pixelize_sprites.py','utf8').split('PALETTE:')[1].split('WHITE_IDX')[0]
const palette=[...master.matchAll(/\((\d+),\s*(\d+),\s*(\d+)\)/g)].map(m=>m.slice(1).map(Number))
assert.equal(palette.length,17)
const root='sprites/autosprite/',w=144,h=104,cols=16

// The video generator's golden midtone has nearly constant green but blue
// ranges from ~8 to ~40. RGB nearest-neighbour can jump a full shadow step.
// Use the same broad yellow bands as the three supplied reference sprites,
// keeping the eyes, brown markings and red cheeks outside that ramp.
function choose(r,g,b,fill=0){
  if(r>=148&&g>=78&&g>r*.405&&g-b>=38){
    // An overexposed take needs its highlights moved down before banding.
    // Keep positive shadow fill below the two highlight thresholds.
    if(fill<0)g+=fill
    if(g>=220&&b>=115)return palette[5]
    if((g>=208&&b>=50)||g>=218)return palette[6]
    // A fill adjustment can lift shadowed fur without washing out highlights.
    if(fill>0)g+=fill
    if(g>=164&&g>=r*.655)return palette[7]
    if(g>=125&&g>=r*.57)return palette[8]
    if(g>=90&&r>=163)return palette[9]
    return palette[10]
  }
  let best=Infinity,color
  for(const p of palette){
    const e=(r-p[0])**2+(g-p[1])**2+(b-p[2])**2
    if(e<best){best=e;color=p}
  }
  return color
}
function measure(im,frame){
  let area=0,cx=0,cy=0
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const i=((frame.y+y)*im.width+frame.x+x)*4
    if(im.data[i+3]>127){area++;cx+=x+.5;cy+=y+.5}
  }
  return {area,cx:cx/area,cy:cy/area,base:frame.trim.y+frame.trim.h}
}
function stamp(sheet,slot,img,frame,scale,ax,ay,height=0,degrees=0,fill=0){
  const col=slot%cols*w,row=Math.floor(slot/cols)*h
  const {trim}=frame
  const rad=degrees*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad)
  const corners=[]
  for(const dx of [trim.x-ax,trim.x-ax+trim.w])for(const dy of [trim.y-ay,trim.y-ay+trim.h])
    corners.push([72+(dx*c-dy*s)*scale,81-height+(dy*c+dx*s)*scale])
  const x0=Math.floor(Math.min(...corners.map(p=>p[0])))-1,y0=Math.floor(Math.min(...corners.map(p=>p[1])))-1
  const x1=Math.ceil(Math.max(...corners.map(p=>p[0])))+1,y1=Math.ceil(Math.max(...corners.map(p=>p[1])))+1
  let area=0
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    let a=0,r=0,g=0,b=0,dark=0,glint=0
    // Area-sample the PNG through its original alpha mask. Keep dark outlines
    // at the silhouette and single-pixel eye glints inside the pupils.
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      const dx=(x-72+(i+.5)/4)/scale,dy=(y-81+height+(j+.5)/4)/scale
      const sx=Math.floor(ax+c*dx+s*dy)
      const sy=Math.floor(ay+c*dy-s*dx)
      if(sx<0||sx>=256||sy<0||sy>=256)continue
      const k=((frame.y+sy)*img.width+frame.x+sx)*4
      const {data:p}=img
      if(p[k+3]<115)continue
      a++;r+=p[k];g+=p[k+1];b+=p[k+2]
      if(p[k]<82&&p[k+1]<62)dark++
      if(p[k]>219&&p[k+1]>206&&p[k+2]>180)glint++
    }
    if(a<7)continue
    assert(x>0&&x<w-1&&y>0&&y<h-1,`Out of cell at ${slot} ${x},${y}`)
    const color=glint>=3&&dark>=3?palette[4]:dark>=a*.43?palette[0]:choose(r/a,g/a,b/a,fill)
    const k=((row+y)*sheet.width+col+x)*4
    sheet.data.set(color,k);sheet.data[k+3]=255;area++
  }
  return area
}
// The run export leaves yellow and amber pixels at its silhouette. For those
// pixels carry the ink outside, preserving the narrow tail, toes and glints.
// Keep shaded edges and the contact line inside the original silhouette.
// Queue edits so ink can never propagate to a second row of empty pixels.
function inkRun(sheet,slot,view){
  const x0=slot%cols*w,y0=Math.floor(slot/cols)*h,step=sheet.width*4
  const p=sheet.data,delta=[-step,step,-4,4],changes=[]
  // Match idle's lighter axial views and deeper rear obliques.
  const lit=view===0||view===4
  const back=view===3||view===5
  let added=0
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const i=(y+y0)*step+(x+x0)*4
    if(!p[i+3])continue
    const gaps=delta.filter(d=>!p[i+3+d])
    if(!gaps.length)continue
    // A single bright sample between two dark ones belongs on the same line.
    const cross=Math.abs(gaps[0])===4?step:4
    const flat=gaps.length===1&&[-cross,cross].every(k=>
      p[i+k+3]&&p[i+k+1]<94&&!p[i+k+gaps[0]+3])
    if(!flat&&p[i+1]>=94&&y<80){
      for(const d of gaps){
        const highlight=d===-step||p[i+1]>=(lit?170:200)
        const rim=back&&p[i+1]<211?2:11
        const tone=d===step?0:highlight?rim:p[i+1]>=160?2:1
        changes.push([i+d,tone])
      }
      if(p[i]===palette[10][0])changes.push([i,2])
      if(p[i]===palette[9][0])changes.push([i,11])
      if(p[i]===palette[8][0])changes.push([i,9])
    }else if(p[i]>96)changes.push([i,gaps.includes(step)?0:p[i+1]>135?2:1])
  }
  for(const [i,index] of changes){
    if(!p[i+3])added++
    p.set(palette[index],i);p[i+3]=255
  }
  return added
}
function read(action,name){
  const base='raw/autosprite/'+action+'/'+name
  const img=PNG.sync.read(fs.readFileSync(base+'.png'))
  const {frames,meta}=JSON.parse(fs.readFileSync(base+'.json'))
  assert.equal(meta.frame_size.w,256)
  assert.equal(meta.frame_size.h,256)
  return {img,frames:Object.values(frames),meta}
}
module.exports={read,stamp,measure,inkRun,dirs,w,h,cols,root,palette}
if(require.main===module)main()
function main(){
  const {idle}=require('../../sprites/autosprite/clips.json')
  const sheet=new PNG({width:cols*w,height:idle.rows*h})
  for(const [d,name] of dirs.entries()){
    const {img,frames,meta}=read('idle',name)
    assert.equal(frames.length,idle.count)
    const scale=Math.min(56/frames[0].trim.h,Math.sqrt(1350/measure(img,frames[0]).area))
    const x=Math.round(meta.pivot.x*256),y=Math.round(meta.pivot.y*256)
    frames.forEach((f,i)=>{
      const area=stamp(sheet,d*idle.count+i,img,f,scale,x,y)
      assert(area>850&&area<1800,name+' #'+i)
    })
  }
  const png=PNG.sync.write(sheet)
  const hash=require('node:crypto').createHash('sha256').update(png).digest('hex')
  assert.equal(hash,require('./approved.json').idle)
  fs.writeFileSync(root+'idle.png',png)
}
