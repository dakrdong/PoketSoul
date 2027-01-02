import * as T from 'three';
import {Painter,clearFrame,composite} from '../vendor/pixelfx/src/core/index.js';
import {pixelTexture,clamp} from './pixel-stage.js';
import {dotHeight} from './handheld.js';

// Positive camera-space distances. Along a projected line or triangle it is
// reciprocal distance that varies linearly, even with a pitched camera.
export function span(a,b){
  const x=b.x-a.x,y=b.y-a.y,k=1/(x*x+y*y||1);
  return (i,j)=>1/((1-clamp(((i-a.x)*x+(j-a.y)*y)*k))*(1/a.depth-1/b.depth)+1/b.depth);
}
export function facet(a,b,c){
  const x=b.x-a.x,y=b.y-a.y,u=c.x-a.x,v=c.y-a.y,d=x*v-y*u;
  if(Math.abs(d)<.01)return span(a,c);
  const p=1/a.depth,q=(1/b.depth-p)/d,r=(1/c.depth-p)/d;
  const lo=Math.min(a.depth,b.depth,c.depth),hi=Math.max(a.depth,b.depth,c.depth);
  return (i,j)=>Math.min(hi,Math.max(lo,1/(p+(i-a.x)*(v*q-y*r)+(j-a.y)*(x*r-u*q))));
}
export function floorRay(camera,w,h,height=.036){
  const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements;
  const sx=m[1]/p[0],sy=m[5]/p[5],eye=height-m[13];
  const base=sx*(1/w-1+p[8])+sy*(1-1/h+p[9])-m[9];
  return (x,y)=>eye/(base+2*x*sx/w-2*y*sy/h);
}

// An FX depth buffer resolves intersections between emitters. The GPU then
// compares the winning dot with the terrain, both fighters and the barrier.
const thresholds=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
class DepthPainter extends Painter{
  constructor(frame,z,camera,depth,parent){
    super(frame);
    this.z=z;this.camera=camera;this.depth=depth;
    this.strokes=parent?.strokes??new Uint32Array(z.length);
    this.id=parent?.id??0;
    this.project=parent?.project;
    this.emit=parent?.emit;
  }
  at(depth){
    if(!Number.isFinite(depth)&&typeof depth!=='function')return this;
    return new DepthPainter(this.frame,this.z,this.camera,depth,this);
  }
  // A multiband water jet is ONE continuous stroke. Overlapping caps of
  // adjacent segments share their nearest surface depth. Re-inking that
  // surface must not make the dark rim of every segment occlude its core.
  tube(){
    const p=this.at(this.depth);
    p.id=++this.frame.strokeId;
    return p;
  }
  along(a,b){return a.depth>0&&b.depth>0?this.at(span(a,b)):this;}
  // World painters work directly in screen coordinates. Clip before
  // rasterisation and skip the callback/angle path for solid PixelFX ink.
  beam(x,y,bx,by,width,c,a=1){
    if(typeof c==='function'||typeof a==='function'||this.tx||this.ty||this.cs!==1||this.fx!==1)
      return super.beam(x,y,bx,by,width,c,a);
    const r=width*.5,xx=Math.max(0,Math.ceil(Math.min(x,bx)-r-.5));
    const end=Math.min(this.w-1,Math.floor(Math.max(x,bx)+r-.5));
    const yy=Math.max(0,Math.ceil(Math.min(y,by)-r-.5));
    const bottom=Math.min(this.h-1,Math.floor(Math.max(y,by)+r-.5));
    if(xx>end||yy>bottom)return;
    const dx=bx-x,dy=by-y,len=dx*dx+dy*dy||1;
    for(let j=yy;j<=bottom;j++){
      const v=j+.5-y;
      for(let i=xx;i<=end;i++){
        const u=i+.5-x,s=clamp((u*dx+v*dy)/len);
        const px=dx*s-u,py=dy*s-v;
        if(px*px+py*py<=r*r)this.put(i,j,c,a);
      }
    }
  }
  circle(x,y,r,c,a=1){
    if(r<.6||typeof c==='function'||typeof a==='function')return super.circle(x,y,r,c,a);
    this.beam(x,y,x,y,2*r,c,a);
  }
  // Rasterise only the triangle's covered spans. Same half-open fill rule
  // as Painter.poly, including a shared edge and subpixel-width triangles.
  triangle(a,b,c,ink,opacity){
    if(a.y>b.y)[a,b]=[b,a];
    if(a.y>c.y)[a,c]=[c,a];
    if(b.y>c.y)[b,c]=[c,b];
    const top=Math.max(0,Math.ceil(a.y-.5)),bottom=Math.min(this.h,Math.ceil(c.y-.5));
    if(top>=bottom)return;
    const old=this.depth;
    if(a.depth!=null)this.depth=facet(a,b,c);
    for(let y=top;y<bottom;y++){
      const mid=y+.5;
      const l=mid<b.y?a:b,h=mid<b.y?b:c;
      const x0=a.x+(c.x-a.x)*(mid-a.y)/(c.y-a.y),x1=l.x+(h.x-l.x)*(mid-l.y)/(h.y-l.y);
      const end=Math.min(this.w,Math.ceil(Math.max(x0,x1)-.5));
      for(let x=Math.max(0,Math.ceil(Math.min(x0,x1)-.5));x<end;x++)this.put(x,y,ink,opacity);
    }
    this.depth=old;
  }
  panel(a,b,c,d,ink,opacity=1){
    this.triangle(a,b,c,ink,opacity);
    this.triangle(a,c,d,ink,opacity);
  }
  tri(ax,ay,bx,by,cx,cy,ink,opacity=1){
    if(typeof ink==='function'||typeof opacity==='function')return super.tri(ax,ay,bx,by,cx,cy,ink,opacity);
    this.triangle({x:ax,y:ay},{x:bx,y:by},{x:cx,y:cy},ink,opacity);
  }
  accept(x,y){
    if(x<0||x>=this.w||y<0||y>=this.h)return false;
    const i=x+y*this.w,d=typeof this.depth==='function'?this.depth(x,y):this.depth;
    if(!(d>this.camera.near&&d<this.camera.far))return false;
    if(this.id&&this.strokes[i]===this.id){
      this.z[i]=Math.min(d,this.z[i]);
      return true;
    }
    if(d>this.z[i]+.001)return false;
    this.strokes[i]=this.id;
    if(d<this.z[i]-.001)this.C[i]=this.L[i]=0;
    this.z[i]=d;
    return true;
  }
  put(x,y,c,a=1){
    if(!c||a*this.fade*16<=thresholds[(y&3)*4+(x&3)]+.5)return;
    if(this.accept(x,y))this.C[x+y*this.w]=c;
  }
  blendPx(x,y,c,a){this.put(x,y,c,a);}
  add(x,y,c,k=1){
    // Dither the glow before depth selection. An empty halo must never erase
    // the solid pixels of a farther emitter.
    if(k*this.lightK*this.fade*9<=thresholds[(y&3)*4+(x&3)]+.5)return;
    if(this.accept(x,y)){
      const i=x+y*this.w;
      if(!this.C[i])this.C[i]=c;
      else super.add(x,y,c,k);
    }
  }
}

export function worldPixelStage(scene,canvas,camera,style){
  const uniforms={ink:{value:null},rangeMap:{value:null},planes:{value:new T.Vector2()}};
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:true,depthWrite:true,blending:T.NoBlending,
    vertexShader:`varying vec2 st;
      void main(){st=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D ink,rangeMap;
      uniform vec2 planes;
      varying vec2 st;
      void main(){
        vec4 pixel=texture2D(ink,st);
        if(pixel.a<.5)discard;
        float z=texture2D(rangeMap,st).r,n=planes.x,f=planes.y;
        gl_FragDepth=f/(f-n)*(1.-n/z);
        // A reserved alpha tag keeps foreground FX out of actor edge ink.
        gl_FragColor=vec4(pixel.rgb,.5);
      }`
  }));
  mesh.name='PixelFX · world depth';
  mesh.renderOrder=10;
  mesh.frustumCulled=mesh.visible=false;
  scene.add(mesh);
  const v=new T.Vector3();
  let w,h,fx,map,z,ground,stream,hud,used;
  function project(pos,y=pos.y){
    const world={x:pos.x,y,z:pos.z};
    v.copy(world).applyMatrix4(camera.matrixWorldInverse);
    const depth=-v.z;
    v.applyMatrix4(camera.projectionMatrix);
    return {x:Math.round((1+v.x)*w*.5-.5),y:Math.round((1-v.y)*h*.5-.5),depth,world,
      scale:h*camera.projectionMatrix.elements[5]*.5/Math.max(.5,depth)};
  }
  function local(actor,x,y,z){
    const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw);
    return project({x:actor.position.x+x*c+z*s,y,z:actor.position.z+z*c-x*s});
  }
  function use(p){
    if(!used){clearFrame(fx.frame);z.fill(Infinity);stream.strokes.fill(0);fx.frame.strokeId=0;used=true;}
    return p;
  }
  return {
    get active(){return !!used;},
    world:true,project,local,heroBehind:false,
    get ground(){return use(ground);},
    get stream(){return use(stream);},
    get hud(){return use(hud);},
    over(d){return use(stream).at(d);},
    skin(point){return this.over(point.depth);},
    begin(hero,boss){
      used=mesh.visible=false;
      const aspect=canvas.width/Math.max(1,canvas.height);
      h=style.dots?dotHeight(style,aspect):Math.min(360,canvas.height);
      w=Math.max(1,Math.round(aspect*h));
      this.height=h;this.width=w;this.unit=h/180;
      if(!fx||fx.frame.w!==w||fx.frame.h!==h){
        fx?.map.dispose();map?.dispose();
        fx=pixelTexture(w,h);
        z=new Float32Array(w*h);
        map=new T.DataTexture(z,w,h,T.RedFormat,T.FloatType);
        uniforms.ink.value=fx.map;uniforms.rangeMap.value=map;
        stream=new DepthPainter(fx.frame,z,camera,1);
        stream.project=project;
        hud=stream.at(camera.near*1.01);
      }
      stream.emit=this.emit;
      stream.depth=project(boss||hero,.97).depth;
      ground=stream.at(floorRay(camera,w,h));
      ground.ringAt=(x,y,r,color,width,phase,gaps)=>{
        // Anchor a circular footprint to the meadow. Its screen ellipse
        // follows the camera pitch, including the forward and rear edges.
        const d=ground.depth(x,y);
        if(!(d>camera.near&&d<camera.far))return;
        v.set((2*x+1)/w-1,1-(2*y+1)/h,0).applyMatrix4(camera.projectionMatrixInverse);
        v.multiplyScalar(-d/v.z).applyMatrix4(camera.matrixWorld);
        const cx=v.x,cz=v.z,radius=r*d*2/(h*camera.projectionMatrix.elements[5]);
        let last;
        for(let i=0;i<=48;i++){
          const a=i*Math.PI/24;
          const q=project({x:cx+Math.cos(a)*radius,y:.036,z:cz+Math.sin(a)*radius});
          if(last?.depth>.35&&q.depth>.35&&(!gaps||Math.sin(5*a+phase)>gaps-1)){
            if(width<=1)ground.line(last.x,last.y,q.x,q.y,color);
            else ground.beam(last.x,last.y,q.x,q.y,width,color);
          }
          last=q;
        }
      };
      uniforms.planes.value.set(camera.near,camera.far);
    },
    end(){
      if(!used)return;
      composite(fx.frame,fx.rgba,null,.5);
      mesh.visible=map.needsUpdate=fx.map.needsUpdate=true;
    }
  };
}
