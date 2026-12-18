// Per-take edit points, in AutoSprite source cels. Each tuple maps the
// exposure numbers on the left to the matching motion beats on the right.
// Sample whole poses. No pixel blending, mirroring, rotation or pitch warp.
const pitch={m30:-30,'00':0,p30:30,p60:60}
const clamp=u=>Math.min(1,Math.max(0,u))
function interp(i,keys,values){
  let k=1
  while(k<keys.length-1&&i>keys[k])k++
  const u=clamp((i-keys[k-1])/(keys[k]-keys[k-1]))
  return (1-u)*values[k-1]+u*values[k]
}
const pair={
  p60:[29,26,25,24,23,19,17,16,15,14,12,10,7,3],
  m30:[10,13,14,15,20,22,19,18,19,21,23,25,26,33],
  '00':[6,10,11,12,14,17,20,22,23,25,27,30,33,36],
  p30:[4,7,8,9,11,14,17,21,24,27,29,31,33,37]
}
const peaks={
  // Peak extension of a single turn, plus the start and end of compression.
  '00':[6,12,17],m30:[6,11,16],p30:[4,9,15],p60:[4,9,14]
}
const air={
  // load, spring, tuck, invert, open, hang, tip over, dive, contact, push up, stand
  p60:[4,2,8,13,26,28,30,32,34,37,44],
  p30:[6,4,8,14,23,25,29,32,36,40,47],
  '00':[7,10,12,16,20,23,28,32,35,39,44],
  m30:[2,5,8,13,30,31,32,34,36,38,43]
}
// The eight cameras do not invert on the same source frame. Each row is
// launch, arch, tail lift, inversion, tuck, opening, and dive. The camera
// and heading stay fixed throughout, only whole drawings are selected.
const flip={
  m30:[
    [28,27,25,23,21,19,17],[35,33,31,27,23,19,15],
    [36,34,31,26,23,20,17],[38,35,32,28,24,20,16],
    [35,32,29,26,22,19,15],[40,37,34,31,28,24,20],
    [28,26,24,20,17,14,11],[32,30,27,23,19,16,12]
  ],
  '00':[
    [33,31,29,25,22,19,16],[29,28,26,23,20,17,15],
    [32,30,28,24,22,20,17],[27,26,25,23,20,17,13],
    [34,32,29,26,23,20,17],[33,31,28,24,21,18,14],
    [32,31,29,24,22,19,16],[29,28,26,21,18,15,12]
  ],
  p30:[
    [40,37,34,29,25,22,18],[38,36,33,27,23,19,14],
    [40,38,34,26,22,18,14],[38,36,33,28,23,18,14],
    [39,36,32,26,21,18,15],[36,35,32,26,23,20,16],
    [38,35,32,26,22,18,14],[37,36,33,28,25,22,19]
  ],
  p60:[
    [38,36,33,26,22,18,14],[31,29,26,21,18,15,12],
    [37,34,30,23,20,17,13],[33,31,28,23,20,17,14],
    [39,36,31,25,22,18,15],[37,34,31,26,23,20,16],
    [34,32,30,25,22,18,15],[32,30,28,24,21,18,15]
  ]
}
const heavy={
  // guard, coil, release, contact, compression, recover, stand
  '00':[[1,6,10,14,16,18,20],[1,8,11,14,16,18,20],[1,4,6,8,9,11,13],[25,27,29,31,36,39,44]],
  p60:[[1,6,9,12,14,17,21],[11,16,18,20,22,24,27],[1,4,6,8,10,12,16],[7,12,16,20,23,29,34]],
  p30:[[1,5,7,9,11,13,16],[15,19,22,24,27,30,33],[2,5,7,9,11,13,16],[31,35,37,39,40,42,46]],
  m30:[[0,5,7,10,12,15,18],[1,7,11,14,16,19,21],[0,4,6,8,10,12,15],[24,28,33,36,39,43,47]]
}
const charge={p30:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,17,18],p60:[0,1,2,3,4,5,6,7,8,9,8,7,6,5,4,3,2,0],m30:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,16,17,18],'00':[0,1,2,3,4,5,6,7,8,9,8,7,6,5,4,3,1,0]}
function timeline(tier,clip,d,draft=false){
  const edit=!draft&&require('./combo-poses.json')[tier][clip]?.[d]
  const yaw=d*Math.PI/4,angle=pitch[tier]*Math.PI/180
  const steps={atk1:18,atk2:18,atk3:34,atk4:28,atk5:35,charge:18}
  return Array.from({length:steps[clip]||24},(_,i)=>{
    let pack,frame,turn=0,across=0,forward=0,lift=0,flight=0
    const curve=(keys,values)=>interp(i,keys,values)
    const at=(keys,values)=>Math.round(curve(keys,values))
    const [load,spring,tuck,invert,open,hang,tip,dive,hit,push,stand]=air[tier]
    if(clip==='atk1'||clip==='atk2'){
      pack='pair'
      const first=clip==='atk1',t=pair[tier]
      frame=first?at([0,3,4,5,6,10,12,17],[...t.slice(0,7),t[6]])
        :at([0,2,4,6,9,12,14,17],t.slice(6))
      const k=[0,3,5,6,8,12,17]
      across=curve(k,first?[0,3,1,-2,-4,-2,0]:[-2,-4,-1,2,4,1,0])
      forward=curve(k,first?[0,-2,1,4,5,1,0]:[1,-1,2,5,6,2,0])
      lift=curve(k,first?[0,-1,0,1,0,0,0]:[0,2,2,0,-2,-1,0])
      if(first&&i>12)frame=at([12,17],[t[6],t[0]])
      if(first&&tier==='p60'&&i>12)frame=at([13,17],[27,32])
      if(tier==='00'){
        turn=first?at([0,3,6,9,12,17],[0,1,0,-2,-1,0]):at([0,4,7,11],[-1,0,1,0])
        if(first&&i>12)frame=at([12,14,17],[20,13,9])
      }
      if(tier==='p30'){
        turn=first?at([0,3,5,7,10,12],[0,1,0,-1,-1,0]):0
        if(first&&i>12)frame=at([12,17],[17,19])
      }
      // At the low angle the raised paws stay close to the centre line.
      // Follow the hips through the left oblique during the cross.
      if(tier==='m30'){
        turn=first?at([0,3,5,8,10,12,17],[0,1,0,-2,-2,-1,0]):at([0,3,6,10,14,17],[-1,-1,0,1,0,0])
        if(!first&&i>=12)frame=at([12,17],[25,27])
      }
    }else if(clip==='atk3'){
      pack='spin'
      const [low,peak,end]=peaks[tier]
      frame=at([0,6,11,16,21,25],[0,low,peak-2,peak,peak+2,end])
      // The tail points backwards. At contact the back must face the
      // target. Each heading is its own drawing from this same camera.
      turn=at([0,7,9,16,23,25],[0,0,1,4,7,8])
      const twist=(i-16)*Math.PI/8
      const tension=curve([0,6,10,16,22,25],[0,0,1,1,1,0])
      across=-3*Math.sin(twist)*tension
      forward=-3*Math.cos(twist)*tension
      lift=curve([0,6,12,21,26,29],[-1,-2,0,0,-1,0])
      flight=curve([4,8,23,27],[0,.88,.88,0])
      if(i>=26){
        pack=tier==='00'&&d===0?'h4':'air'
        frame=at([26,29,33],[0,load,0])
      }
    }else if(clip==='atk4'){
      pack='air'
      frame=at([0,4,7,12,17,22,24,25,26,27],[load,spring,tuck,invert,open,hang,dive,hit,push,stand])
      if(tier==='00'&&d===0&&i<7){
        pack='h4'
        frame=at([0,4,6],[7,9,11])
      }
      const first=angle>0?5:7
      if(i>=first&&i<=17){
        pack='tumble'
        frame=at([first,first+1,first+3,12,14,16,17],flip[tier][d])
      }
      if(i<5&&spring<load)frame=at([0,2,4],[load,load+1,spring])
      flight=curve([0,3,6,22,24,25],[0,0,1,1,.65,0])
      lift=curve([0,2,5,8,22,25,27],[0,-2,0,0,0,-2,0])
      forward=curve([0,5,11,17,22,27],[0,1,-2,-1,0,0])
    }else if(clip==='atk5'){
      pack='air'
      frame=at([0,4,9,12,16,21,31,34],[hang,tip,dive,hit,hit,push,stand,stand+2])
      // At the steepest angle the air take returns upright too early.
      // Finish the drop on the grounded, paws-down part of the slam.
      if(tier==='p60'&&i>=9){
        pack='h4'
        frame=at([9,12,16,22,29,34],[19,21,23,26,31,35])
      }
      flight=curve([0,6,9,12],[1,1,.65,0])
      forward=curve([0,4,11,14,22,34],[0,1,4,5,2,0])
      lift=curve([0,9,12,14,19,27,34],[0,0,-2,-3,-2,0,0])
    }else if(clip==='charge'){
      pack='charge'
      frame=(charge[tier]||charge['00'])[i]
    }else{
      const branch=Number(clip.at(-1))
      pack='h'+branch
      const keys=heavy[tier][branch-1]||heavy['00'][branch-1]
      frame=at([0,6,10,12,15,19,23],keys)
      // The mid-high take already turns fully on its own from 5 to 13.
      if(branch===3&&tier!=='p30')turn=at([6,12,18],[0,4,8])
      if(branch===4){
        flight=curve([0,9,12],[1,1,0])
        if(tier==='p60'&&i<4){
          pack='air'
          frame=at([0,2,3],[hang,32,34])
        }
      }
      forward=curve([0,7,12,15,23],[0,-1,branch===1?6:3,3,0])
      lift=curve([0,6,12,16,23],[0,branch===4?0:-2,branch===4?-2:1,0,0])
    }
    if(edit){
      const pick=edit.poses[i-edit.start]
      if(pick)[pack,frame]=pick
    }
    const dx=across*Math.cos(yaw)+forward*Math.sin(yaw)
    const dy=lift+(across*Math.sin(yaw)-forward*Math.cos(yaw))*Math.sin(angle)
    return {pack,dir:(d+turn+8)%8,frame,air:flight,dx,dy}
  })
}
module.exports={timeline}
