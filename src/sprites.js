import * as T from 'three';
import strawLow from '../sprites/scarecrow_m30.png';
import strawEye from '../sprites/scarecrow_00.png';
import strawMid from '../sprites/scarecrow_p30.png';
import strawHigh from '../sprites/scarecrow_p60.png';
import {pilot} from './attacks.js';
import {motionSheets,motionCell,frameSize,contactInset} from './auto-motion.js';
import {tint} from './hero-theme.js';

export function sprites(scene,canvas) {
  const manager=new T.LoadingManager();
  const ready=new Promise(resolve=>{manager.onLoad=resolve;});
  const loader=new T.TextureLoader(manager);
  const cache=new Map();
  const load=url=>{
    if(!cache.has(url)){
      const texture=loader.load(url);
      texture.minFilter=texture.magFilter=T.NearestFilter;
      texture.generateMipmaps=false;
      texture.flipY=false;
      cache.set(url,texture);
    }
    return cache.get(url);
  };
  const sheets=Object.fromEntries(Object.entries(motionSheets).map(([clip,views])=>[clip,views.map(load)]));
  const geometry=new T.PlaneGeometry(1,1);
  // A hero without sheets shows nothing until its live frame is bound.
  const blank=new T.DataTexture(new Uint8Array(4),1,1);
  blank.needsUpdate=true;
  function create() {
    const uniforms={ghost:{value:0},atlas:{value:Object.values(sheets)[0]?.[1]??blank},index:{value:new T.Vector4(0,0,1,1)},
      cellSize:{value:new T.Vector2(144,104)},screenSize:{value:new T.Vector2()},turn:{value:0},charge:{value:0},flipX:{value:0},padding:{value:0}};
    // 발바닥을 3D 좌표에 투영하고 화면 도트 하나에 고정한다.
    // 원근과 깊이 검사는 유지하되 그림 자체는 카메라를 향한다.
    const node=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms,
      vertexShader:`
        uniform vec4 index;
        uniform vec2 screenSize;
        uniform vec2 cellSize;
        uniform float turn;
        uniform float padding;
        uniform float flipX;
        varying vec2 coord;
        void main(){
          vec4 foot=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
          vec4 center=projectionMatrix*modelViewMatrix*vec4(0.,.97,0.,1.);
          float ratio=screenSize.y/180.*6.32/max(.5,center.w);
          vec2 px=round((.5+foot.xy/foot.w*.5)*screenSize);
          vec2 p=position.xy*cellSize;
          float sn=sin(turn),cs=cos(turn);
          p=mat2(cs,sn,-sn,cs)*p+vec2(0.,cellSize.y*.5-7.-padding);
          foot.xy=(2.*(px+p*ratio)/screenSize-1.)*foot.w;
          if(padding>0.)foot.z-=max(0.,-p.y)*.00048*foot.w;
          gl_Position=foot;
          float u=mix(uv.x,1.-uv.x,flipX);
          coord=(index.xy+vec2(u,1.-uv.y))/index.zw;
        }`,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D atlas;
        uniform float charge;
        uniform float ghost;
        void main(){
          vec4 pixel=texture2D(atlas,coord);
          if(pixel.a<.5)discard;
          if(ghost>0.){
            float grid=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*3.,4.);
            if(grid>=ghost*4.)discard;
            gl_FragColor=vec4(mix(${tint('vec3(1.,.57,.07)','vec3(.5,.36,.93)')},${tint('vec3(1.,1.,.78)','vec3(1.,.97,.92)')},pixel.g),.68);
            return;
          }
          gl_FragColor=vec4(pixel.rgb+charge*vec3(.074,.083,.18),1.);
        }`
    }));
    node.frustumCulled=false;
    node.renderOrder=4;
    scene.add(node);
    return node;
  }
  const root=create(),left=create(),right=create();
  const dummy=create(),straw=[strawLow,strawEye,strawMid,strawHigh].map(load);
  const shadow=new T.Mesh(new T.CircleGeometry(.51,20),
    new T.MeshBasicMaterial({color:0x1a281f,transparent:true,opacity:.38,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  scene.add(shadow);
  function displayTarget(target,dir,pitch){
    dummy.visible=shadow.visible=!!target;
    if(!target)return;
    dummy.position.copy(target.position);
    shadow.position.copy(target.position).y=.018;
    const u=dummy.material.uniforms;
    u.atlas.value=straw[pitch];
    const age=target.hitAge;
    const f=target.stun?10:age<.49?8+[.018,.04,.058,.084,.106,.13,.16,.185,.21,.25,.28,.32,.36,.40,.44,.49].findIndex(v=>age<v)
      :Math.floor(target.clock*8)%8;
    u.index.value.set(f,dir,24,8);
    u.padding.value=16;
    u.screenSize.value.set(canvas.width,canvas.height);
    u.charge.value=target.stun?.73:Math.max(0,1-age/.105)*3.6;
  }
  left.visible=right.visible=false;
  function set(node,state,dir,charge,live=false) {
    const u=node.material.uniforms;
    u.screenSize.value.set(canvas.width,canvas.height);
    const [w,h,ground]=frameSize;
    u.cellSize.value.set(w,h);
    u.charge.value=charge;
    if(live)return;
    // The optional legacy sheet set predates the grounded fifth discharge.
    const motion=state.motion.clip==='heavy5'?{...state.motion,clip:'heavy2'}:state.motion;
    u.index.value.set(...motionCell(motion,dir));
    u.atlas.value=sheets[motion.clip][state.pitch];
    u.padding.value=h-7-ground+contactInset[state.pitch];
  }
  // Reuse previously drawn dive poses at their actual world positions.
  const ghosts=[create(),create(),create()];
  ghosts.forEach((node,i)=>{
    node.material.transparent=true;
    node.material.depthWrite=false;
    node.material.uniforms.ghost.value=(3-i)/4;
    node.renderOrder=3;
  });
  const history=[];
  let modelTarget,showTrail;
  function displayModel(center,ground,front,back,trail){
    modelTarget=center;
    function bind(node,frame){
      const u=node.material.uniforms;
      u.atlas.value=frame.texture;
      u.index.value.set(0,0,1,1);
      u.padding.value=frame.height-7-ground;
    }
    bind(root,center);
    if(front)bind(left,front);
    if(back)bind(right,back);
    if(showTrail)trail.forEach(({frame,pos},i)=>{
      const node=ghosts[i];
      set(node,null,0,0,true);
      bind(node,frame);
      node.position.copy(pos);
      node.visible=true;
    });
  }
  function display(state,centers,charge,player,live=false) {
    modelTarget=null;
    for(const ghost of ghosts)ghost.visible=false;
    showTrail=!centers && player && state.action==='atk5' && player.atkT>=pilot.atk5.push[0] && player.atkT<pilot.atk5.impact;
    if(!live && showTrail){
      const ms=player.atkT*pilot.atk5.duration;
      if(history.length && history.at(-1).ms>ms)history.length=0;
      if(!history.length||ms-history.at(-1).ms>=7){
        history.push({ms,frame:state.frame,pos:player.position.clone().setY(player.height)});
      }
      while(history.length && ms-history[0].ms>120)history.shift();
      let previous;
      ghosts.forEach((node,i)=>{
        const last=history.findLast(v=>v.ms<=ms-23*(i+1));
        if(!last||last===previous)return;
        previous=last;
        set(node,{...state,motion:{...state.motion,index:last.frame}},state.dir,0);
        node.position.copy(last.pos);
        node.visible=true;
      });
    }else history.length=0;
    left.visible=right.visible=!!centers;
    if(centers){
      left.position.x=centers.x;
      root.position.x=centers.y;
      right.position.x=centers.z;
      set(left,state,0,0,live);
      set(right,state,4,0,live);
    }
    set(root,state,centers?2:state.dir,charge,live);
  }
  // PixelFX consumes the exact displayed alpha contour, including mirrored dashes.
  const sample=document.createElement('canvas');
  const [width,height]=frameSize;
  sample.width=width;sample.height=height;
  const ctx=sample.getContext('2d',{willReadFrequently:true});
  let previousKey,actor;
  function silhouette(renderer){
    const u=root.material.uniforms,{x,y}=u.index.value;
    if(modelTarget){
      // Only the powered aura needs a CPU mask. The render texture already has atlas orientation.
      const pixels=new Uint32Array(width*height);
      renderer.readRenderTargetPixels(modelTarget,0,0,width,height,new Uint8Array(pixels.buffer));
      return contour(pixels,u.padding.value);
    }
    const image=u.atlas.value.image;
    if(!image?.width)return null;
    const key=[u.atlas.value.uuid,x,y,u.flipX.value,u.padding.value].join('/');
    if(key===previousKey)return actor;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
    if(u.flipX.value)ctx.setTransform(-1,0,0,1,width,0);
    ctx.drawImage(image,x*width,y*height,width,height,0,0,width,height);
    const pixels=new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer);
    actor=contour(pixels,u.padding.value);
    previousKey=key;
    return actor;
  }
  function contour(pixels,padding){
    const data=Uint8Array.from(pixels,c=>c>>>24?1:0);
    if(!data.includes(1))return null;
    return {mask:{data,w:width,h:height},x:-width/2,y:7+padding-height,w:width,h:height,k:2,pixels};
  }
  return {root,display,displayModel,silhouette,displayTarget,ready};
}
