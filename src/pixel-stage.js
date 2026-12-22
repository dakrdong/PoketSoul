import * as T from 'three';
import {createFrame,clearFrame,composite,painterFor,hex} from '../vendor/pixelfx/src/core/index.js';

export const ramp=colors=>colors.split(' ').map(s=>hex('#'+s));
export const water=ramp('0a193d 153779 1666bf 169eeb 27dcf7 82fcff c9ffff ffffff');
export const gold=ramp('391736 81321c c45109 f39411 ffcd25 fff253 fffcc0 ffffff');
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

// Nearest-sampled PixelFX surfaces for ground marks and foreground casts.
// The 3D world still owns camera perspective, socket positions and collision.
export function pixelStage(scene,canvas,camera){
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,uniforms:{ink:{value:null}},
    vertexShader:'varying vec2 st;void main(){st=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D ink;varying vec2 st;void main(){gl_FragColor=texture2D(ink,st);}'
  }));
  mesh.frustumCulled=false;
  mesh.renderOrder=60;
  scene.add(mesh);
  // Keep the ground pass in the opaque render queue between the meadow
  // and the actors (order 4). Transparent objects render after both, so
  // explicit source-over blending is needed here even for soft particles.
  const ground=new T.Mesh(mesh.geometry,new T.ShaderMaterial({
    vertexShader:mesh.material.vertexShader,fragmentShader:mesh.material.fragmentShader,
    uniforms:{ink:{value:null}},depthTest:false,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor
  }));
  ground.frustumCulled=ground.visible=false;
  ground.renderOrder=2;
  scene.add(ground);
  const v=new T.Vector3();
  let tile,soil,current,water,w,h;
  function layer(surface,texture){
    if(!surface.visible){
      if(!texture||texture.frame.w!==w||texture.frame.h!==h){
        texture?.map.dispose();
        texture=pixelTexture(w,h);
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
    v.copy(pos).setY(y).applyMatrix4(camera.matrixWorldInverse);
    const depth=-v.z;
    v.applyMatrix4(camera.projectionMatrix);
    return {x:Math.round((1+v.x)*w*.5),y:Math.round((1-v.y)*h*.5),depth,
      scale:h*camera.projectionMatrix.elements[5]*.5/Math.max(depth,.5)};
  }
  function local(actor,x,y,z){
    const s=Math.sin(actor.yaw),c=Math.cos(actor.yaw);
    return project(v.set(actor.position.x+x*c+z*s,y,actor.position.z+z*c-x*s));
  }
  return {
    project,local,
    get ground(){
      soil=layer(ground,soil);
      return painterFor(soil.frame);
    },
    // The unbroken jet runs between the actors. Contact foam is composited
    // in the foreground only where the stream actually strikes the player.
    get stream(){
      if(!current){
        current=ground.clone();
        current.material=ground.material.clone();
        current.visible=false;
        current.renderOrder=3.75;
        scene.add(current);
      }
      water=layer(current,water);
      return painterFor(water.frame);
    },
    begin(){
      ground.visible=false;
      if(current)current.visible=false;
      h=Math.min(240,canvas.height);
      w=Math.round(canvas.width*h/canvas.height);
      if(!tile||tile.frame.w!==w||tile.frame.h!==h){
        tile?.map.dispose();
        tile=pixelTexture(w,h);
        mesh.material.uniforms.ink.value=tile.map;
      }
      clearFrame(tile.frame);
      this.p=painterFor(tile.frame);
      this.unit=h/180;
      this.height=h;
    },
    end(){
      if(ground.visible)finish(soil);
      if(current?.visible)finish(water);
      finish(tile);
    }
  };
}

export function star(p,x,y,r,color){
  p.line(x-r,y,x+r,y,color);
  p.line(x,y-r,x,y+r,color);
  if(r>3)p.rect(x-1,y-1,3,3,color);
}
export function ripple(p,x,y,r,squeeze,c,width=1,phase=0,gaps=0){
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
