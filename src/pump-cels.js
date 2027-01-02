import {CanvasTexture,NearestFilter} from 'three';
import ink from '../sprites/companion/hydro-ink.json' with {type:'json'};
import {pumpRig} from './pump-rig.js';

// AGY ink plates have a transparent surround. The strokes, knuckles and claws
// are part of the sprite, so they also appear in its shadow and relief map.
const palette={i:'#172540',d:'#344e77',b:'#527cb4',m:'#729fd9',l:'#92c2ef',h:'#c3e6f9',
  w:'#fffce5',g:'#afbcbe',c:'#ffdc9a',t:'#b77c49',v:'#4d192f',r:'#c53b49',p:'#fc7668'};
const {min,max,round,abs,PI}=Math;
function canvas(w,h){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;
  return el;
}
function plate(g,name,x,y,sx=1,sy=sx,ox=0,oy=0){
  g.save();g.translate(x,y);g.scale(sx,sy);g.translate(-ox,-oy);
  for(const [color,...p] of ink[name]){
    g.fillStyle=palette[color];g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.fill();
  }
  g.restore();
}
function oval(g,x,y,w,h,color){
  g.fillStyle=palette[color]??color;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill();
}
function ball(g,x,y,r,s=r){
  oval(g,x,y,r+1.7,s+1.7,'i');
  oval(g,x,y,r,s,'d');
  oval(g,x-r*.06,y-s*.12,r*.93,s*.86,'b');
  oval(g,x-r*.18,y-s*.26,r*.76,s*.68,'m');
  oval(g,x-r*.28,y-s*.5,r*.48,s*.33,'l');
  g.fillStyle=palette.h;g.fillRect(x-r*.56,y-s*.65,4,2);
}
// Project a bent elbow and a separate wrist. Closing the claws happens
// before the shoulders load. They spring open only on the pressure beat.
function arm(g,r,side){
  const {view,profile,front,scale,reach,lift,elbow,spread,fallen}=r;
  const far=side<0;
  const a=far?r.fx:r.x,b=far?r.fy:r.y;
  const extent=view===2?.9:1;
  const depth=fallen?12:reach<0?55:reach<22?40:25;
  const dx=(side*reach*abs(front)-depth*profile)*extent;
  const dy=-lift+(r.tier===3?10:r.tier===2?5:0);
  const ex=elbow*side*abs(front)-profile*(reach<0?9:-5);
  const ey=dy*.43+12;
  g.save();g.translate(a,b);
  const k=scale*(view===1&&far?.83:1);
  g.scale(k,k);
  ball(g,0,0,18);
  ball(g,ex*.64,ey*.64,17.4);
  ball(g,ex,ey,15.4);
  const len=Math.hypot(dx-ex,dy-ey);
  g.save();g.translate(ex,ey);g.rotate(Math.atan2(dy-ey,dx-ex));
  ball(g,len*.49,0,len*.5+11,16.6);
  g.restore();
  g.save();g.translate(dx,dy);
  if(side===1&&view!==2)g.scale(-1,1);
  const angle=Math.atan2(dy-ey,view===2||far?dx-ex:ex-dx);
  g.rotate(angle-2.59);
  plate(g,spread?'spread':'fist',0,0,1.03,1.03,30,17);
  g.restore();g.restore();
}
function foot(g,x,y,angle,k){
  g.save();g.translate(x,y);g.scale(k,k);g.rotate(angle);
  ball(g,0,-6,22,24);
  plate(g,'sole',0,0,1,1,26,24);
  g.restore();
}
function paintFace(g,r){
  const {view,mx,my,face}=r;
  if(view>2)return;
  const profile=view===2;
  const hurt=face>=3;
  const open=face===2||face===4;
  const h=face===0?.48:face===1?.66:face===3?.78:1;
  const width=profile?.63:view===1?.86:1.03;
  // A second, lit jaw silhouette closes over the previous open throat.
  if(!open){
    oval(g,mx+1,my+4,27*width,14,'c');
    oval(g,mx+1,my-6,26*width,9,'m');
  }
  if(face===4)plate(g,'cry',mx,my,width,1,31,19);
  else plate(g,open?'jaw':'grit',mx,my+1,width,h,32,22);
  const ex=mx+(profile?5:view===1?13:16),ey=my-(profile?26:view===1?27:24);
  function eye(x,y,flip){
    oval(g,x,y,10,7,'m');
    plate(g,hurt?'squint':'glare',x,y,flip*.94,.94,12,8);
  }
  eye(ex,ey,1);
  if(!view)eye(mx-16,ey,-1);
}
// Drop any disconnected tip left by a small perspective change in the
// old elbow. This flood runs on the source layer, never on a cache hit.
function trim(g,w,h,middle){
  const rgba=g.getImageData(0,0,w,h),a=rgba.data;
  const connected=new Uint8Array(w*h),queue=new Uint32Array(w*h);
  let head=0,tail=0;
  function visit(j){
    if(!connected[j]&&a[j*4+3]>0){connected[j]=1;queue[tail++]=j;}
  }
  visit(middle);
  if(!tail)return;
  while(head<tail){
    const j=queue[head++];
    visit(j-1);visit(j+1);visit(j-w);visit(j+w);
  }
  for(let i=0;i<w*h;i++)if(!connected[i])a[4*i+3]=0;
  g.putImageData(rgba,0,0);
}
// Separate the original shell, face and chest plate from the old arms
// once per heading. The gap under the raised near elbow gets a new rim.
function layers(sheet,r,park){
  const {giant,view,cx,cy,x,y,ground,behind}=r;
  const w=cx*2,h=giant?300:264;
  const d=(8-view)%8,cell=(giant?3:18)*8+d;
  const body=canvas(w,h),g=body.getContext('2d',{willReadFrequently:true});
  if(!giant&&view===3&&r.tier===2){g.translate(w,0);g.scale(-1,1);}
  g.drawImage(sheet.image,cell%16*w,Math.floor(cell/16)*h,w,h,0,0,w,h);
  g.resetTransform();
  if(giant&&view)park?.(body,d);
  const legs=canvas(w,h),l=legs.getContext('2d');
  const joint=ground-(giant?63:58);
  // Preserve the plastron, shell and shadow contours. Trace only the
  // blue arm/white claw islands, including the visible far hand.
  const rgba=g.getImageData(0,0,w,h),a=rgba.data;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4;
    if(!a[k+3])continue;
    const blue=a[k+2]>a[k]+5||a[k]<60;
    const shoulder=abs(i-cx);
    const high=j<y-22;
    let cut=false;
    if(!view)cut=!high&&shoulder>=(giant?56:50)&&j<joint;
    if(view===1){
      cut=(!high&&i>x-26&&i<x+30&&j<joint-4&&blue)||
        (i<r.fx+6&&j>r.fy-16&&j<joint-4&&i<cx-41);
    }
    if(view===2)cut=i<x+18&&i>x-66&&j>=y-13&&j<joint-4&&blue;
    if(view===2&&i<x-27&&j>=y-2&&j<joint-4)cut=true;
    if(view===3)cut=i<cx-(giant?49:54)&&j>=y-21&&j<joint-7&&blue;
    if(view===4)cut=shoulder>(giant?73:66)&&j>=y-30&&j<joint;
    if(view===1&&i<r.fx-13&&j>r.fy-12&&j<joint-4)cut=true;
    if(cut)a[k+3]=0;
  }
  g.putImageData(rgba,0,0);
  // The feet and tail are kept in a ground-relative layer. Erase both
  // the old claws and their outlines before tilting the carapace.
  l.drawImage(body,0,joint-12,w,h-joint+12,0,joint-12,w,h-joint+12);
  for(let j=joint+3;j<h;j++)for(let i=0;i<w;i++){
    const k=(j*w+i)*4;
    if(a[k]<a[k+2]+16||j>joint+36)a[k+3]=0;
  }
  g.putImageData(rgba,0,0);
  const trace=canvas(w,h);
  trace.getContext('2d').drawImage(body,0,0);
  g.clearRect(0,0,w,h);
  if(!behind){
    const anchor=cx+(view===1?-8:0),wid=giant?58:51;
    oval(g,anchor,cy+1,wid+2,giant?66:61,'i');
    oval(g,anchor,cy+1,wid,giant?64:59,'c');
    if(view)ball(g,x,y+4,view===1?28:23,view===1?32:26);
  }else{
    oval(g,cx,cy,59,57,'i');
    oval(g,cx,cy,57,55,'t');
  }
  g.drawImage(trace,0,0);
  trim(g,w,h,cy*w+cx);
  return {body,legs,joint};
}
function paint(g,base,r){
  const {mirror,cx,cy,view,giant,profile,front,dy,dx,a,xScale,yScale,behind,roll,fallen}=r;
  const {body,legs,joint}=base;
  const W=body.width,H=body.height;
  g.imageSmoothingEnabled=false;
  if(mirror){g.translate(W,0);g.scale(-1,1);}
  // Knees stay down when the torso compresses. On launch expose the soles
  // and swing each knee independently around the hip under the shell.
  const stance=g.getTransform();
  function grounded(frontLeg){
    const knee=joint+round(dy*.48),k=(r.ground-knee)/(r.ground-joint);
    g.save();
    g.setTransform(stance);
    g.translate(0,knee);g.scale(1,k);g.translate(0,-joint);
    if(frontLeg){
      // Trace the original nearest knee over the moving lower plastron.
      // It remains planted, unlike the belly and the lifted front soles.
      const x=cx+(view===1?41:giant?-10:0);
      g.beginPath();
      g.ellipse(x,joint+22,giant?25:23,29,0,0,PI*2);
      g.clip();
    }
    g.drawImage(legs,0,0);
    g.restore();
  }
  if(!fallen)grounded(false);
  g.save();g.translate(cx+dx,cy+dy);g.rotate(a);g.scale(xScale,yScale);g.translate(-cx,-cy);
  function legsUp(near){
    const x=cx+near*(42+6*roll)*abs(front)-profile*10;
    const y=cy+43-roll*9;
    ball(g,x,y,24,23);
    foot(g,x+near*9*abs(front)-profile*18,y+19+near*6-abs(front)*roll*21,-near*.29,giant?1.07:1);
  }
  if(fallen&&(view||behind))legsUp(-1);
  if(fallen&&behind)legsUp(1);
  if(view===1)arm(g,r,-1);
  if(behind){
    const left=giant?62:56;
    const back={...r,x:cx+left,fx:cx-left,y:cy-15,fy:cy-15};
    arm(g,back,-1);arm(g,back,1);
  }
  g.drawImage(body,0,0);
  if(!fallen&&(view===1||view===2))grounded(true);
  if(fallen&&!view){
    // Looking along the flight path: shortened chest, exposed rim,
    // soles in front of the plastron with the toes pointing up.
    if(roll>.37)plate(g,'rim',cx,cy+48,.97,1,72,23);
    legsUp(-1);
  }
  if(fallen&&!behind)legsUp(1);
  if(!behind){
    if(!view)arm(g,r,-1);
    arm(g,r,1);
    paintFace(g,r);
  }
  g.restore();
}
// Cache bounded view-local cels, not a decoded atlas of every permutation.
// Normal and contact shadow samplers both consume the finished, inked image.
export function pumpCels(park){
  const layersByView=new Map(),frames=new Map();
  function insert(cache,k,entry,limit){
    if(cache.size>=limit){
      const first=cache.keys().next().value;
      cache.get(first).dispose?.();cache.delete(first);
    }
    cache.set(k,entry);
    return entry;
  }
  return function render(sheet,giant,pitch,dir,key){
    const rig=pumpRig(key,giant,pitch,dir);
    const id=sheet.uuid+'/'+rig.view;
    const code=id+'/'+dir+'/'+key;
    if(frames.has(code)){
      const frame=frames.get(code);
      frames.delete(code);frames.set(code,frame);
      return frame;
    }
    const base=layersByView.get(id)??insert(layersByView,id,layers(sheet,rig,park),6);
    const tile=canvas(base.body.width+48,base.body.height+76);
    const g=tile.getContext('2d',{willReadFrequently:true});
    // Let spread fingers and the tipped dorsal crown extend past the
    // source cell, keeping one artwork dot equal to one panel dot.
    g.translate(24,64);
    paint(g,base,rig);
    rig.ground+=64;
    if(rig.fallen){
      // Put the lowest solid shell/sole dot on the ballistic ground plane.
      const w=tile.width,data=g.getImageData(0,0,w,tile.height).data;
      for(let i=data.length-1;i>0;i-=4){
        if(data[i]>160){rig.ground=Math.floor(i/(4*w))+1;break;}
      }
    }
    const tx=new CanvasTexture(tile);
    tx.flipY=tx.generateMipmaps=false;tx.minFilter=tx.magFilter=NearestFilter;
    tx.userData.pump=rig;tx.needsUpdate=true;
    return insert(frames,code,tx,24);
  };
}
