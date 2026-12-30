import * as T from 'three';
import {createFrame,clearFrame,composite,painterFor,hex} from '../vendor/pixelfx/src/core/index.js';

export const ramp=colors=>colors.split(' ').map(s=>hex('#'+s));
export const water=ramp('191934 253b70 295aab 298dde 45cbf2 8defff d6ffff fffff2');
export const gold=ramp('281932 78311d b95011 ed8318 ffd529 fff37c ffffc0 fffff2');
export const fever=ramp('3e1220 982b15 c94810 ff780b ffad18 ffe341 fff7a4 fffef1');
export const ice=ramp('24224a 224184 155ea4 1699e8 28d4ff 97faff dcffff ffffff');
export const earth=ramp('362038 663533 9e5432 d48038 f7ad4e ffdb8a fff3be ffffff');
export const tau=Math.PI*2;
export const clamp=v=>Math.max(0,Math.min(1,v));

export function pixelTexture(w,h,draw){
  const frame=createFrame(w,h),rgba=new Uint8Array(w*h*4);
  const map=new T.DataTexture(rgba,w,h);
  map.magFilter=map.minFilter=T.NearestFilter;
  map.generateMipmaps=false;
  if(draw){
    draw(painterFor(frame));
    composite(frame,rgba);
    map.needsUpdate=true;
  }
  return {frame,map,rgba};
}

// Sprite edition only. The real-time game uses worldPixelStage instead.
export function pixelStage(scene,canvas,camera){
  // Keep both passes in the opaque render queue between the meadow and the
  // player (order 4). Transparent objects render after every actor, so
  // explicit source-over blending is needed here even for soft particles.
  function surface(order){
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      vertexShader:'varying vec2 st;void main(){st=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'uniform sampler2D ink;varying vec2 st;void main(){gl_FragColor=texture2D(ink,st);}',
      uniforms:{ink:{value:null}},depthTest:false,depthWrite:false,
      blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor
    }));
    mesh.frustumCulled=mesh.visible=false;
    mesh.renderOrder=order;
    scene.add(mesh);
    return mesh;
  }
  const ground=surface(2),current=surface(3.75);
  const v=new T.Vector3();
  let soil,water,w,h,heroAt=Infinity,bossAt=Infinity;
  function wrapPainter(p){
    p.tube=()=>p;
    p.along=()=>p;
    p.at=()=>p;
    p.emit=()=>{};
    return p;
  }
  function layer(surface,texture){
    if(!surface.visible){
      if(!texture||texture.frame.w!==w||texture.frame.h!==h){
        texture?.map.dispose();
        texture=pixelTexture(w,h);
        texture.painter=wrapPainter(painterFor(texture.frame));
        surface.material.uniforms.ink.value=texture.map;
      }
      clearFrame(texture.frame);
      surface.visible=true;
    }
    return texture;
  }
  function finish(texture){
    composite(texture.frame,texture.rgba,null,.69);
    texture.map.needsUpdate=true;
  }
  function project(pos,y=pos.y){
    const wx=pos.x,wz=pos.z;
    v.copy(pos).setY(y).applyMatrix4(camera.matrixWorldInverse);
    const depth=-v.z;
    v.applyMatrix4(camera.projectionMatrix);
    return {x:Math.round((1+v.x)*w*.5),y:Math.round((1-v.y)*h*.5),depth,
      scale:h*camera.projectionMatrix.elements[5]*.5/Math.max(depth,.5),
      world:{x:wx,y,z:wz}};
  }
  function local(actor,x,y,z){
    const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw);
    return project(v.set(actor.position.x+x*c+z*s,y,actor.position.z+z*c-x*s));
  }
  return {
    project,local,emit(){},
    get ground(){
      soil=layer(ground,soil);
      return soil.painter;
    },
    // Drawn on top of the boss and beneath the player.
    get stream(){
      water=layer(current,water);
      return water.painter;
    },
    // Effects lie beneath both fighters, or on the boss when they are nearer
    // to the camera than its body. `slack` lets a blow show on the skin of
    // the boss when both stand equally far from the camera.
    over(depth,slack=-.35){return depth<bossAt+slack?this.stream:this.ground;},
    // A socket on the boss, hidden by its body when it faces away.
    skin({near=0}){return near<-18?this.ground:this.stream;},
    get heroBehind(){return heroAt>bossAt+.2;},
    begin(hero,boss){
      ground.visible=current.visible=false;
      h=Math.min(240,canvas.height);
      w=Math.round(canvas.width*h/canvas.height);
      this.unit=h/180;
      this.width=w;
      this.height=h;
      heroAt=hero?project(hero,0).depth:Infinity;
      bossAt=boss?project(boss,0).depth:Infinity;
    },
    end(){
      if(ground.visible)finish(soil);
      if(current.visible)finish(water);
    }
  };
}

export function star(p,x,y,r,color){
  p.line(x-r,y,x+r,y,color);
  p.line(x,y-r,x,y+r,color);
  if(r>3)p.rect(x-1,y-1,3,3,color);
}
// Project a ground footprint in world units, including perspective and pitch.
export function groundArc(stage,origin,radius,color,width=1,heading=0,half=Math.PI,y=.055){
  const p={x:0,z:0};
  let prev;
  const segments=Math.max(12,Math.ceil(half*20));
  for(let i=0;i<=segments;i++){
    const a=heading+half*(2*i/segments-1);
    p.x=origin.x+Math.sin(a)*radius;
    p.z=origin.z+Math.cos(a)*radius;
    const edge=stage.project(p,y);
    if(prev?.depth>.4&&edge.depth>.4){
      if(width>1)stage.ground.beam(prev.x,prev.y,edge.x,edge.y,width,color);
      else stage.ground.line(prev.x,prev.y,edge.x,edge.y,color);
    }
    prev=edge;
  }
}

export function ripple(p,x,y,r,squeeze,c,width=1,phase=0,gaps=0){
  if(p.ringAt)return p.ringAt(x,y,r,c,width,phase,gaps);
  let a=x+r,b=y;
  for(let i=1;i<=48;i++){
    const t=i*tau/48,dx=x+r*Math.cos(t),dy=y+r*squeeze*Math.sin(t);
    if(!gaps||Math.sin(5*t+phase)>gaps-1){
      if(width<=1)p.line(a,b,dx,dy,c);
      else p.beam(a,b,dx,dy,width,c);
    }
    a=dx;b=dy;
  }
}
export function streak(p,a,b,width,c){
  if(a.depth<.3||b.depth<.3||width<=.05)return;
  p=p.along?.(a,b)??p;
  if(width<1.3)p.line(a.x,a.y,b.x,b.y,c[width<.6?4:6]);
  else p.beam(a.x,a.y,b.x,b.y,width,(_,v)=>v<.36?c[7]:v<.73?c[5]:c[3]);
}

// The mesh supplies only occlusion and the source silhouette. PixelFX owns
// the four exposure masks and both indexed colour ramps for every afterimage.
export function echoTexture(){
  return pixelTexture(32,8,p=>{
    for(let j=0;j<8;j++){
      const c=j<4?gold:ice;
      for(let i=0;i<32;i++){
        const n=i%8,phase=Math.floor(i/8);
        if(phase<4-j%4)p.dot(i,j,c[Math.min(7,3+Math.floor(n*.63))]);
      }
    }
  }).map;
}
