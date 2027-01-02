// The resting turrets are part of the shell silhouette. Aiming, recoil,
// emission points and occlusion of active weapons stay in gmax-turrets.
const {round,min,max,abs,cos,sin,PI}=Math;

export function parkedPose(pose,dir,move){
  return dir!==0&&pose!=='fell'&&pose!=='salvo_seat'&&pose!=='radial_spin'&&
    pose!=='laser_fire'&&pose!=='gauntlet_raise'&&move!=='fault'&&move!=='gauntlet';
}

// The original cels aren't all mirrored in the same order. Use the upper
// brown plates, not the actor's yaw, to find the painted side of the shell.
export function crown(data,w,h,dir){
  const rim=min(64,round(w*.23));
  let top=h,n=0,sum=0,total=0,side=0,head=0;
  for(let y=0;y<min(top+74,h*.6);y++){
    let count=0,center=0;
    for(let x=rim;x<w-rim;x++){
      const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];
      if(data[i+3]<128)continue;
      if(b>r+32&&g>r+5&&y<top+53)head+=x-w/2;
      if(r<=50||r>=170||r<=g+12||g<=b+5||b>=99||2*b<=g)continue;
      count++;center+=x;
    }
    // Ignore isolated brown pixels left by the old barrel cutouts.
    if(count<5)continue;
    top=min(y,top);
    side+=center-count*w/2;total+=count;
    if(y-top<13){n+=count;sum+=center;}
  }
  if(n<12||total<90)return;
  const view=min(dir,8-dir);
  const sign=view===4?1:view===3?(head>0?-1:1):side<0?-1:1;
  const x=view===4?w/2:round(w/2+min(14,max(-14,sum/n-w/2)));
  return {x,y:top,sign,view,data,w};
}

// Reuse the game's three steel sprites. Select a shallow view of the bore
// and extend only the straight wall between the muzzle and the socket.
export function fitBattery(g,barrels,{x,y,sign,view,data,w},close=false){
  g.save();
  g.imageSmoothingEnabled=false;
  g.globalCompositeOperation='destination-over';
  g.translate(x,y);
  g.scale(sign,1);
  function tube(tier,u,v,angle,width,length){
    const s=barrels[tier],theta=angle*PI/180;
    const cap=round(s.w*.56),rim=round(cap*width/s.w);
    const steel=s.tile.height/2-s.t-cap-2;
    const dx=sin(theta),dy=cos(theta);
    const headroom=y+v-abs(dx)*width/2-2;
    length=min(length,Math.floor(headroom/max(.01,cos(theta))));
    if(length<rim+3)return;
    // Different poses leave different amounts of shell behind the mount.
    // Seat the whole base beneath the silhouette or omit the hidden gun.
    const front=g.globalCompositeOperation==='source-over';
    let inset=0;
    if(!front){
      const edge=Math.ceil(width/2);
      const at=(i,j)=>4*(round(y+v+dy*i+dx*j)*w+round(x+sign*(u-dx*i+dy*j)));
      const solid=(i,j)=>data[at(i,j)+3]>=128;
      for(;inset<=36;inset++){
        if(solid(inset,0)&&solid(inset,-edge)&&solid(inset,edge))break;
      }
      if(inset>36)return;
      if(tier!=='main'){
        // A far-side tube may be behind a raised arm or the head.
        // Do not let just its muzzle poke out of the blue contour.
        let visible=0;
        for(let i=-length;i<=inset;i++){
          if(!solid(i,0)){visible++;continue;}
          const k=at(i+3,0);
          if(data[k+2]>data[k]+20)return;
          break;
        }
        if(visible<rim+1)return;
      }
    }
    g.save();
    g.translate(u,v);
    g.rotate(theta);
    g.drawImage(s.tile,s.l,s.t,s.w,cap,-width/2,-length,width,rim);
    g.drawImage(s.tile,s.l,s.t+cap,s.w,steel,-width/2,rim-length,width,length-rim+inset);
    if(front){
      // The lip of the armoured socket wraps around the base of the tube.
      g.fillStyle='#241d27';g.fillRect(-width/2-1,-5,width+2,6);
      g.fillStyle='#596477';g.fillRect(-width/2,-4,width,4);
      g.fillStyle='#aebdc3';g.fillRect(-width/2+1,-4,width*.63,2);
    }
    g.restore();
  }
  if(view===1){
    tube('main',7,12,22,36,close?58:50);
    tube('medium',32,23,43,18,42);
    tube('medium',51,38,65,16,36);
    tube('small',59,60,83,10,28);
    tube('small',-14,5,-4,10,24);
    tube('small',-26,11,-12,8,24);
  }else if(view===2){
    tube('main',6,19,43,35,62);
    tube('medium',30,33,58,18,48);
    tube('small',-13,12,15,10,32);
    tube('small',51,64,76,12,35);
  }else{
    const rear=view===4;
    // The crown of the rear view has an open socket. Seat the central
    // gun inside it; all lateral guns emerge from behind the painted rim.
    for(const d of rear?[-1,1]:[1]){
      tube('small',d*23,20,16*d,10,37);
      tube('medium',d*48,43,49*d,18,41);
      tube('small',d*55,65,70*d,11,35);
    }
    if(rear){
      g.globalCompositeOperation='source-over';
      tube('main',0,36,0,34,74);
    }else tube('main',6,20,30,34,59);
  }
  g.restore();
}
