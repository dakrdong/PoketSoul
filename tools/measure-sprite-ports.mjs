// Extract muzzle centres from the actual normalized cels. Never sample pixels
// from the WebGL back buffer. A rear/occluded barrel falls back to rig projection.
import fs from 'node:fs';
import {PNG} from 'pngjs';
const folder='sprites/companion/tripo/';
function ports(image,idx,dir){
  const pitch=image.width,ox=idx%16*256,oy=Math.floor(idx/16)*264;
  const occupied=new Uint8Array(256*134),centres=[];
  const at=n=>((oy+(n>>8))*pitch+ox+(n&255))*4;
  for(let n=0;n<occupied.length;n++)occupied[n]=+(image.data.readUInt32BE(at(n))===0x172031ff);
  const depth=occupied.slice();
  for(let n=0;n<occupied.length;n++){
    for(const d of [-1,1,-256,256,-257,257,255,-255]){
      if(!depth[n+d])occupied[n]=0;
    }
  }
  for(let n=0;n<occupied.length;n++){
    if(!occupied[n])continue;
    const q=[n];
    occupied[n]=0;
    let x=0,y=0;
    for(let j=0;j<q.length;j++){
      const p=q[j];x+=p&255;y+=p>>8;
      for(const v of [p-1,p+1,p-256,p+256]){
        if(!occupied[v])continue;
        occupied[v]=0;
        q.push(v);
      }
    }
    if(q.length<10||q.length>240)continue;
    x=Math.round(x/q.length);y=Math.round(y/q.length);
    // The hollow mouth has an unbroken pale, neutral collar; eyes do not.
    let silver=0;
    for(let k=0;k<16;k++){
      const rad=k*Math.PI/8;
      for(let r=2;r<=15;r++){
        const px=Math.round(x+Math.cos(rad)*r),py=Math.round(y+Math.sin(rad)*r);
        if(py<0||px<0||px>=256)break;
        const p=at(px+py*256),[red,g,b,a]=image.data.subarray(p,p+4);
        if(a>127&&red>130&&Math.abs(red-b)<40&&g>=red){silver++;break;}
      }
    }
    if(y<=92&&silver>=9&&depth[x+y*256]&&depth[x+1+y*256])centres.push({x,y,area:q.length});
  }
  const best=centres.sort((a,b)=>b.area-a.area);
  const pair=[null,null];
  for(const pt of best){
    const side=dir===0?Number(pt.x>128):dir===1?(pt.x>140?1:0):dir===7?(pt.x>112?1:0):dir===2?0:1;
    if(dir===0&&Math.abs(pt.x-128)<56)continue;
    if(dir===2&&pt.x<127)continue;
    if(dir===6&&pt.x>132)continue;
    if((dir===1||dir===7)&&Math.abs(pt.x-128)<38)continue;
    if(!pair[side])pair[side]=[pt.x,pt.y];
  }
  // A dark shoulder seam can outscore the far bore in a foreshortened
  // drawing. The two front bores are level to within four source pixels.
  if(dir===0&&pair[0]&&pair[1]&&Math.abs(pair[0][1]-pair[1][1])>8){
    const top=pair[0][1]<pair[1][1]?0:1;
    pair[1-top]=[256-pair[top][0],pair[top][1]];
  }
  return pair;
}
const output={};
for(const name of ['water','barrage','march']){
  const views=[];
  for(const angle of [-30,0,30,60]){
    const image=PNG.sync.read(fs.readFileSync(folder+name+'_'+angle+'.png'));
    const total=name==='barrage'?4:name==='march'?26:30;
    const records={};
    for(let frame=0;frame<total;frame++){
      for(const dir of [0,1,2,6,7]){
        const idx=frame*8+dir;
        const pair=ports(image,idx,dir);
        if(pair.some(Boolean))records[idx]=pair;
      }
      // Adjacent mirror views provide the near bore when one contour is open.
      const left=records[frame*8+1]?.[0],right=records[frame*8+7]?.[1];
      if(left&&right&&Math.abs(left[1]-right[1])>11){
        const dx=name==='water'?(frame%5-2)*2:0;
        const near=left[1]<right[1]?left:right;
        const far=near===left?right:left;
        far[0]=256-near[0]+dx*2;
        far[1]=near[1];
      }
    }
    views.push(records);
  }
  output[name]=views;
}
process.stdout.write(JSON.stringify(output).replaceAll(']],"',']],\n"')+'\n');
