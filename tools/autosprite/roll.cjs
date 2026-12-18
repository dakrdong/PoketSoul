// Centre of the solid body, weighted by distance from the silhouette.
function pivot(img,f){
  const w=258,dist=new Uint16Array(w*w)
  for(let j=1;j<=256;j++)for(let i=1;i<=256;i++){
    const p=j*w+i
    if(img.data[((j-1+f.y)*img.width+f.x+i-1)*4+3]>127)
      dist[p]=Math.min(dist[p-1]+3,dist[p-w]+3,dist[p-w-1]+4,dist[p-w+1]+4)
  }
  let x=0,y=0,sum=0
  for(let j=256;j>0;j--)for(let i=256;i>0;i--){
    const p=j*w+i
    dist[p]=Math.min(dist[p],dist[p+1]+3,dist[p+w]+3,dist[p+w-1]+4,dist[p+w+1]+4)
    const weight=dist[p]**2
    x+=(i-.5)*weight;y+=(j-.5)*weight;sum+=weight
  }
  return [x/sum,y/sum]
}
module.exports={pivot}
