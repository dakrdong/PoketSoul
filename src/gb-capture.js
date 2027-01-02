import {width as innerWidth,height as innerHeight} from './game-view.js';
import ball from './gb-ball.json';
import {label} from './gb-intro.js';
import {hex} from '../vendor/pixelfx/src/core/index.js';
import {ballPath} from './capture-trajectory.js';
import {fps,wobble,cues,snap,success} from './capture-time.js';

const ink='#202338',paper='#fffbed',gold='#efa51b',light='#ffdf53';
const paint={K:ink,R:'#e94c30',D:'#ae3031',S:'#93a0b4',W:'#fdf4db',H:'#fff',Y:light};
const {round,sin,cos,PI}=Math;
const unit=x=>Math.min(1,Math.max(0,x));
const ease=x=>unit(x)**2*(3-2*unit(x));
function rect(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(round(x),round(y),w,h);
}
function dot(g,x,y,w,h,c){
  g.rect(round(x),round(y),w,h,hex(c));
}
function star(g,x,y,r){
  r=round(r);
  if(r<1)return;
  dot(g,x-r,y,r*2+1,1,gold);dot(g,x,y-r,1,r*2+1,gold);
  if(r>2)dot(g,x-1,y-1,3,3,light);
  dot(g,x,y,1,1,'#fff');
}

// Read the actual combat cel once, in its current orientation. This is
// only an emission mask. The original panel and its shadow keep rendering.
function flecks(panel){
  const u=panel.material.uniforms,image=u.atlas.value.image;
  if(!image?.width)return [];
  const tile=document.createElement('canvas');
  const {x,y,z,w}=u.index.value;
  const width=tile.width=round(image.width/z),h=tile.height=round(image.height/w);
  const g=tile.getContext('2d',{willReadFrequently:true});
  g.drawImage(image,x*width,y*h,width,h,0,0,width,h);
  const pixels=g.getImageData(0,0,width,h).data,points=[];
  const scale=u.artScale.value*.022141;
  const off=u.poseOffset.value;
  for(let j=1;j<h;j+=3)for(let i=1;i<width;i+=3){
    if(pixels[4*(j*width+i)+3]<128)continue;
    const seed=(i*173+j*71+i*j*41)%397;
    if(seed%4)continue;
    const go=.75+.78*(j/h+.34*seed/397)/1.36;
    points.push({dx:((i-width*.5)*(u.flipX.value?-1:1)+off.x)*scale,
      dy:(h-j-7-u.padding.value+off.y)*scale,seed,go});
  }
  return points;
}

function scatter(stage,cloud,site,camera,ball,t,calm){
  const m=camera.matrixWorld.elements,foot=ball.foot;
  const stretch=1/Math.max(.5,Math.hypot(m[8],m[10]));
  for(const p of cloud){
    const u=(t-p.go)/.55;
    if(u<0||u>=1||calm&&p.seed%12)continue;
    const k=ease(u),arc=sin(PI*u)*(calm?2:4+p.seed%13)*stage.unit;
    const a=p.seed*.77+u*2.4;
    const start=stage.world?stage.project({x:site.x+m[0]*p.dx,y:site.y+p.dy*stretch,z:site.z+m[2]*p.dx}):
      {x:foot.x+p.dx*foot.scale,y:foot.y-p.dy*foot.scale,depth:foot.depth};
    if(start.depth<=.1)continue;
    const g=stage.stream.at(Math.max(.1,(start.depth-.11)*(1-k)+ball.depth*k));
    const px=start.x*(1-k)+ball.x*k+arc*cos(a);
    const py=start.y*(1-k)+(ball.y-2)*k+arc*(sin(a)*.74-.48);
    dot(g,px,py,1,1,p.seed%3?light:'#ff8d36');
    if(p.seed%19===0)star(g,px,py,arc/6);
  }
}

function drawBall(stage,ballAt,t,calm){
  const {x,y,depth,radius,height,floorY}=ballAt;
  const scale=radius/9;
  if(t>1.60){
    const r=Math.max(2,round(radius*(1.15-.64*height)));
    const shade=stage.ground;
    for(let j=-2;j<=2;j++){
      const l=round(r*Math.sqrt(1-j*j/6));
      shade.rect(x-l,floorY+j,2*l+1,1,hex('#160f23'),.74-.40*height);
    }
  }
  const g=stage.stream.at(depth);
  const lean=wobble(t)*(calm?.34:1),open=t>=1.01&&t<2.09;
  const cx=x+round(lean*5),cy=y-round(Math.abs(lean));
  const cel=open?ball.open:ball.closed;
  const tilt=lean*.65,c=cos(tilt),s=sin(tilt);
  // Inverse nearest-neighbour sampling avoids holes in a tilted 1px belt.
  for(let j=-Math.ceil(13*scale);j<=12*scale;j++)for(let i=-Math.ceil(12*scale);i<=12*scale;i++){
    const row=cel[round(12.5+((j+.5)*c-(i+.5)*s)/scale)];
    const col=row?.[round(8.5+((i+.5)*c+(j+.5)*s)/scale)];
    if(paint[col])dot(g,cx+i,cy+j,1,1,paint[col]);
  }
  if(open)star(g,cx,cy-3,3+sin(t*26)*2);
  if(t>=snap){
    dot(g,cx-1,cy-1,2,2,'#29a875');
    const u=unit((t-snap)/.71);
    for(const [sx,sy] of [[-1,.63],[0,1],[1,.63]]){
      const dist=radius+1+ease(u)*19;
      star(g,cx+sx*dist,cy-sy*dist,5*sin(PI*u));
    }
  }
}
const caption='포획 성공!';
function message(g,w,h,tick,above){
  const width=Math.min(w-12,round(h*1.45),246),x=round((w-width)/2);
  const y=above?Math.min(24,round(h*.065)):h-44;
  for(const [i,color] of [[0,ink],[1,paper],[2,ink],[4,paper]]){
    rect(g,x+i+2,y+i,width-4-2*i,36-2*i,color);
    rect(g,x+i,y+i+2,width-2*i,32-2*i,color);
  }
  label(g,caption.slice(0,1+tick-success*fps),x+13,y+13);
  if(Math.floor(tick*2/fps)%2===0)for(let i=0;i<4;i++)rect(g,x+width-17+i,y+24+i,7-2*i,1,ink);
  return [x+width-53,y+9];
}

export function gbCapture(again,sound,calm){
  const screen=document.createElement('canvas');
  screen.id='capture';
  screen.hidden=true;
  screen.setAttribute('role','img');
  screen.setAttribute('aria-label','몬스터볼');
  again.before(screen);
  const plate=document.createElement('canvas');
  plate.width=42;plate.height=18;
  const b=plate.getContext('2d');
  rect(b,0,0,42,18,ink);
  rect(b,1,1,40,15,'#ffce44');
  rect(b,1,15,40,2,'#cd7826');
  rect(b,2,1,38,1,'#fff5a6');
  label(b,'재대결',3,3);
  again.setAttribute('aria-label','재대결');
  again.replaceChildren(plate);
  const g=screen.getContext('2d');
  let site,origin,actor,cloud,view,above,index=0,frame=-1,width,height;
  function begin(camera,hero,panel){
    site=panel.position.clone();
    actor=hero;
    origin=hero.position.clone();
    cloud=flecks(panel);
    const m=camera.matrixWorld.elements;
    view={position:camera.position.clone(),quaternion:camera.quaternion.clone(),
      yaw:Math.atan2(m[8],m[10]),pitch:Math.asin(m[9]),
      offset:camera.view?.enabled?camera.view.offsetY/camera.view.fullHeight:0};
    document.body.classList.add('capturing');
    screen.hidden=false;
  }
  function hold(camera){
    camera.position.copy(view.position);
    camera.quaternion.copy(view.quaternion);
    if(view.offset)camera.setViewOffset(innerWidth,innerHeight,0,round(view.offset*innerHeight),innerWidth,innerHeight);
    else if(camera.view?.enabled)camera.clearViewOffset();
  }
  function reset(){
    screen.hidden=again.hidden=true;
    screen.setAttribute('aria-label','몬스터볼');
    again.classList.remove('caught');
    for(const name of ['--line','--edge-x','--unit'])again.style.removeProperty(name);
    document.body.classList.remove('capturing');
    view=cloud=site=origin=actor=null;frame=-1;index=0;
    g.clearRect(0,0,screen.width,screen.height);
  }
  function draw(age,giant,ready,stage,camera){
    while(index<cues.length&&age>=cues[index][0]){
      const [,name,gain,rate]=cues[index++];
      sound.capture(name,gain,rate);
    }
    again.hidden=!ready;
    const tick=Math.floor(age*fps),t=tick/fps;
    if(giant&&t<2.3){
      const glow=(.78+.12*sin(age*3))*(1-ease((t-.62)/1.68));
      stage.emit({x:site.x,y:1.85,z:site.z},'giant',glow,15);
      stage.emit({x:site.x,y:6.7,z:site.z-1.3},'giant',glow*.85,9);
    }
    const ballAt=ballPath(stage,origin,site,t,giant);
    if(t>=.46){
      if(t<2.09)scatter(stage,cloud,site,camera,ballAt,t,calm);
      drawBall(stage,ballAt,t,calm);
      const latch=t<snap?0:Math.max(0,1-(t-snap)/.32);
      if(t<2.14||latch)stage.emit(site,'lightning',t<2.14?.62*sin(PI*unit((t-.46)/1.68)):latch,giant?5:2.4);
    }
    // The only overlay is the small result box. All actors, the ball and
    // the sparks above were drawn on the field with its depth buffer.
    if(t<success)return;
    const layout=frame<0||width!==innerWidth||height!==innerHeight;
    const typed=frame-success*fps>=caption.length-1;
    if(!layout&&(frame===tick||typed&&Math.floor(frame*2/fps)===Math.floor(tick*2/fps)))return;
    frame=tick;width=innerWidth;height=innerHeight;
    const scale=Math.max(1,Math.floor(Math.min(width/184,height/195)));
    const w=Math.ceil(width/scale),h=Math.ceil(height/scale);
    if(screen.width!==w||screen.height!==h){
      screen.width=w;screen.height=h;
      g.imageSmoothingEnabled=false;
    }
    screen.style.width=w*scale+'px';screen.style.height=h*scale+'px';
    g.clearRect(0,0,w,h);
    if(layout){
      const feet=stage.project(actor.position,0);
      const low=Math.max(feet.y+feet.scale*.09,ballAt.floorY+3);
      above=low/stage.height>(h-49)/h;
    }
    const [left,top]=message(g,w,h,tick,above);
    if(!again.classList.contains('caught')){
      screen.setAttribute('aria-label',caption);
      again.classList.add('caught');
    }
    again.style.setProperty('--line',top*scale+'px');
    again.style.setProperty('--edge-x',left*scale+'px');
    again.style.setProperty('--unit',scale+'px');
  }
  return {reset,draw,begin,hold,get view(){return view;}};
}
