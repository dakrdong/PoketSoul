import rearWalk from '../sprites/autosprite/classic/rear-walk.png';
import screwAxes from '../sprites/autosprite/classic/screw-axis.json';
import {screwOffset} from './classic-motion.js';
import designB from '../raw/pikachu/agy-frames/idle-b.png';
import designC from '../raw/pikachu/agy-frames/idle-c.png';
import {normalLibrary} from './sprite-normal.js';
import {headLayers} from './sprite-head.js';
import {spriteClock} from './anime-gait.js';
import {frameLibrary,cellSize,ground as sole} from './agy-sheets.js';
import * as T from 'three';
import strawLow from '../sprites/scarecrow_m30.png';
import strawEye from '../sprites/scarecrow_00.png';
import strawMid from '../sprites/scarecrow_p30.png';
import strawHigh from '../sprites/scarecrow_p60.png';
import {pilot} from './attacks.js';
import {query,tripo,motionSheets,motionCell,frameSize,contactInset,walkFrames} from './auto-motion.js';
import {nightLightGLSL} from './night.js';
import {overheadPixels,fitRearBack} from './overhead.js';
import {attackPixels} from './attack-fit.js';

// Screen-space cell size and foot baseline for each front/profile pair.
const designPlacement=[[[64,55],[64,55]],[[63.81,54.70],[62.67,53.71]],[[63.57,54.30],[62.67,53.53]]];

export function sprites(scene,canvas,night,castSheet=false,idleStudy=null) {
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
  const rearSheet=sheets.run?load(rearWalk):null;
  const frames=idleStudy?frameLibrary(manager):null;
  const normals=night&&idleStudy?.normals?normalLibrary():null;
  const sheetNormals=night&&castSheet&&sheets.run&&query.get('normals')!=='0'
    ?normalLibrary(frameSize[0],frameSize[1]):null;
  const designs=idleStudy?.designs?[load(designB),load(designC)]:null;
  const advanceCel=spriteClock();
  const composeHead=idleStudy?headLayers():null;
  let current=null;
  const geometry=new T.PlaneGeometry(1,1);
  // A hero without sheets shows nothing until its live frame is bound.
  const blank=new T.DataTexture(new Uint8Array(4),1,1);
  blank.needsUpdate=true;
  function create() {
    const uniforms={...night?.uniforms,artScale:{value:1},compareLight:{value:0},relief:{value:blank},useRelief:{value:0},studyGrid:{value:0},ghost:{value:0},atlas:{value:Object.values(sheets)[0]?.[1]??blank},index:{value:new T.Vector4(0,0,1,1)},
      cellSize:{value:new T.Vector2(144,104)},screenSize:{value:new T.Vector2()},turn:{value:0},charge:{value:0},flipX:{value:0},padding:{value:0}};
    // 발바닥을 3D 좌표에 투영하고 화면 도트 하나에 고정한다.
    // 원근과 깊이 검사는 유지하되 그림 자체는 카메라를 향한다.
    const node=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms,
      defines:{...(night?{NIGHT:1}:{}),...(idleStudy?{STUDY:1}:{})},
      vertexShader:`
        uniform vec4 index;
        uniform vec2 screenSize;
        uniform vec2 cellSize;
        uniform float turn;
        uniform float padding;
        uniform float artScale;
        uniform float flipX;
        varying vec2 coord;
        #ifdef NIGHT
        varying vec3 surface;
        uniform float compareLight;
        #endif
        void main(){
          vec4 foot=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
          vec4 center=projectionMatrix*modelViewMatrix*vec4(0.,.97,0.,1.);
          float ratio=screenSize.y/180.*6.32/max(.5,center.w);
          vec2 px=round((.5+foot.xy/foot.w*.5)*screenSize);
          vec2 p=position.xy*cellSize;
          float sn=sin(turn),cs=cos(turn);
          p=mat2(cs,sn,-sn,cs)*p+vec2(0.,cellSize.y*.5-7.-padding);
          p*=artScale;
          #ifdef NIGHT
          // Undo the pixel scale in the camera plane at the sprite's depth.
          // Keep the pivot at the feet even when the sheet is mirrored.
          vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
          vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
          surface=mix(modelMatrix[3].xyz,vec3(-1.36,0.,1.32),compareLight)+(right*p.x+up*p.y)*(2.*6.32/180.)/projectionMatrix[1].y;
          #endif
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
        #ifdef STUDY
        uniform float studyGrid;
        #endif
        #ifdef NIGHT
        varying vec3 surface;
        uniform float flipX;
        ${night?nightLightGLSL:''}
        uniform vec4 index;
        uniform sampler2D relief;
        uniform float useRelief;
        vec3 litInk(vec3 ink){
          // Alpha gradients supply the rim direction for the current drawing
          // without repainting the cels or shading across the transparent edge.
          vec2 dx=vec2((1.-2.*flipX)*3.,0.)/vec2(textureSize(atlas,0));
          vec2 dy=vec2(0.,-3.)/vec2(textureSize(atlas,0));
          vec2 rim=vec2(texture2D(atlas,coord-dx).a-texture2D(atlas,coord+dx).a,
                        texture2D(atlas,coord-dy).a-texture2D(atlas,coord+dy).a);
          vec3 ray=mat3(viewMatrix)*normalize(lantern-surface);
          if(useRelief>.5){
            vec2 uv=coord*index.zw-index.xy;
            vec3 n=normalize(texture2D(relief,uv).rgb*255.-128.);
            n.x*=1.-2.*flipX;
            float diffuse=dot(n,ray);
            float band=.17+.48*step(-.08,diffuse)+.55*step(.48,diffuse);
            float glow=lampLight(surface);
            vec3 moon=ink*vec3(.52,.56,.82);
            vec3 gold=ink*vec3(.51,.38,.09);
            vec3 edge=vec3(.23,.2,.08)*step(.68,diffuse)*step(.38,ink.r);
            return moon+glow*(gold*band+edge)+flyLight(surface)*ink*vec3(.46,.6,.15);
          }
          float facing=clamp(dot(rim,ray.xy),-1.,1.);
          float key=lampLight(surface)*(.84+.23*ray.z+.32*facing);
          float shine=max(0.,max(ink.r,ink.g)-.11);
          vec3 c=ink*vec3(.54,.58,.83)+shine*vec3(.014,.039,.132);
          c+=vec3(.06,.115,.18)*shine*max(0.,rim.y-.34*rim.x);
          c+=key*(ink*vec3(.51,.37,.074)+vec3(.06,.027,.002)*shine);
          c+=shine*vec3(.30,.24,.09)*lampLight(surface)*max(0.,facing);
          c+=flyLight(surface)*(ink*vec3(.24,.32,.065)+shine*vec3(.23,.34,.10));
          return c;
        }
        #endif
        void main(){
          vec4 pixel=texture2D(atlas,coord);
          float opacity=1.;
          #ifdef STUDY
          if(studyGrid<0.){opacity=pixel.a;pixel.rgb/=max(.001,pixel.a);}
          else
          #endif
          if(pixel.a<.5)discard;
          if(opacity<.001)discard;
          if(ghost>0.){
            float grid=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*3.,4.);
            if(grid>=ghost*4.)discard;
            gl_FragColor=vec4(mix(vec3(1.,.57,.07),vec3(1.,1.,.78),pixel.g),.68);
            return;
          }
          #ifdef NIGHT
          pixel.rgb=litInk(pixel.rgb);
          #endif
          gl_FragColor=vec4(pixel.rgb+charge*vec3(.074,.083,.18),opacity);
        }`
    }));
    node.frustumCulled=false;
    node.renderOrder=4;
    scene.add(node);
    return node;
  }
  const root=create(),left=create(),right=create();
  // Keep the eight level views of the same cel available to the lights.
  // The camera-facing drawing can then change without rotating its shadow.
  const caster=castSheet?{
    inkScale:root.material.uniforms.artScale,ink:{value:blank},inkCells:{value:Array.from({length:8},()=>new T.Vector2())},
    inkGrid:{value:new T.Vector2()},inkGround:{value:frameSize[2]},inkYaw:{value:0}
  }:null;
  const dummy=create(),straw=[strawLow,strawEye,strawMid,strawHigh].map(load);
  const shadow=new T.Mesh(new T.CircleGeometry(.51,20),
    new T.MeshBasicMaterial({color:0x1a281f,transparent:true,opacity:.38,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  scene.add(shadow);
  const lockRing=castSheet&&!tripo?new T.Mesh(new T.RingGeometry(.49,.54,48),
    new T.MeshBasicMaterial({color:0xffe08a,transparent:true,side:T.DoubleSide,depthWrite:false})):null;
  if(lockRing){
    lockRing.rotation.x=-Math.PI/2;
    lockRing.visible=false;
    scene.add(lockRing);
  }
  function displayTarget(target,dir,pitch,locked=false){
    if(lockRing){
      lockRing.visible=locked&&!!target;
      if(lockRing.visible)lockRing.position.copy(target.position).y=.026;
    }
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
  // Keep only the current fitted cel per displayed actor. The source
  // sheets, review screen and light-facing views stay intact.
  const fitted=new WeakMap();
  function fitCel(node,u,pitch,dir,attack,clip){
    const {x,y}=u.index.value,{image,uuid}=u.atlas.value;
    if(!image?.width)return;
    let texture=fitted.get(node);
    if(!texture){
      texture=new T.DataTexture(new Uint8Array(width*height*4),width,height);
      fitted.set(node,texture);
    }
    const key=uuid+'/'+x+'/'+y;
    if(texture.name!==key){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,width,height);
      ctx.drawImage(image,x*width,y*height,width,height,0,0,width,height);
      const {data}=ctx.getImageData(0,0,width,height);
      let pixels=pitch===3?overheadPixels(data,width,height,frameSize[2]):new Uint32Array(data.buffer);
      if(pitch===3&&dir===4&&clip==='run')fitRearBack(pixels,width);
      if(attack)pixels=attackPixels(pixels,width,height,pitch,dir);
      new Uint32Array(texture.image.data.buffer).set(pixels);
      texture.name=key;
      texture.needsUpdate=true;
    }
    u.atlas.value=texture;
    u.index.value.set(0,0,1,1);
  }
  function set(node,state,dir,charge,live=false) {
    const u=node.material.uniforms;
    u.screenSize.value.set(canvas.width,canvas.height);
    const [w,h,ground]=frameSize;
    u.cellSize.value.set(w,h);
    u.charge.value=charge;
    u.artScale.value=1;
    u.compareLight.value=0;
    u.useRelief.value=0;
    if(live)return;
    if(frames){
      const atlas=current&&frames(current.clip,idleStudy.dots);
      const smooth=atlas&&!idleStudy.dots;
      if(node===root||node===left||node===right)node.material.transparent=!!smooth;
      u.studyGrid.value=smooth?-1:0;
      if(atlas){
        const strip=atlas.image.width===atlas.image.height*8;
        const look=node===root?state.look:null;
        const frame=!strip&&look?.retreat&&current.clip!=='idle'?(8-current.index)%8:current.index;
        const body=strip?4:(look?.body??dir);
        const head=strip&&look?.retreat?body:(look?.head??body);
        const rows=strip?1:8;
        u.atlas.value=atlas;
        u.index.value.set(frame,strip?0:body,8,rows);
        if(head!==body){
          u.atlas.value=composeHead(frames(current.clip,false),frames('walk',false)??atlas,current.clip,frame,body,head,idleStudy.dots);
          u.index.value.set(0,0,1,1);
        }
        if(normals){
          u.relief.value=normals(u.atlas.value,u.index.value);
          u.useRelief.value=1;
        }
        // Match the projected mass of the idle drawing without stretching
        // individual poses. Preserve ear motion, crouches and airborne frames.
        const row=Math.min(body,8-body);
        if(current.clip==='run')u.artScale.value=[1.15,1.07,1.10,1.08,1.025][row];
        if(current.clip==='walk')u.artScale.value=[.99,.96,.97,.97,1.01][row];
        if(current.clip==='sidestep')u.artScale.value=1.015;
        if(current.clip==='backstep')u.artScale.value=1.04;
        u.cellSize.value.setScalar(cellSize);
        u.padding.value=cellSize-7-sole;
        if(node===root){
          caster.ink.value=atlas;
          caster.inkGround.value=sole;
          caster.inkYaw.value=root.rotation.y;
          caster.inkGrid.value.set(8,rows);
          caster.inkCells.value.forEach((cell,i)=>cell.set(frame,strip?0:i));
          canvas.dataset.idle=idleStudy.dots?'pixel':'smooth';
          canvas.dataset.motion=current.clip;
          canvas.dataset.cel=frame;
          canvas.dataset.bodyDir=body;
          canvas.dataset.headDir=head;
        }
        return;
      }
    }
    // The optional legacy sheet set predates the grounded fifth discharge.
    const motion=state.motion.clip==='heavy5'?{...state.motion,clip:'heavy2'}:state.motion;
    if(frames)u.artScale.value=.90;
    u.index.value.set(...motionCell(motion,dir));
    u.atlas.value=sheets[motion.clip][state.pitch];
    const screw=motion.clip==='sideRoll';
    const offset=screw?screwOffset(screwAxes,motion.index):0;
    u.padding.value=h-7-ground+contactInset[state.pitch]-offset;
    if(caster&&node===root){
      caster.inkGround.value=ground+offset;
      caster.ink.value=sheets[motion.clip][1];
      caster.inkYaw.value=root.rotation.y;
      caster.inkGrid.value.set(u.index.value.z,u.index.value.w);
      caster.inkCells.value.forEach((cell,i)=>{
        const [x,y]=motionCell(motion,i);
        cell.set(x,y);
      });
    }
    // The light caster still needs the full directional atlas.
    if(motion.rearFrame!=null&&dir===4&&state.pitch===2){
      u.index.value.set(motion.rearFrame,0,8,1);
      u.atlas.value=rearSheet;
    }
    if(frames&&node===root)canvas.dataset.idle='sheet';
    const attack=(dir===0||dir===4)&&/^(atk|heavy)/.test(motion.clip);
    if(castSheet&&!screw&&(state.pitch===3||attack))fitCel(node,u,state.pitch,dir,attack,motion.clip);
    if(sheetNormals&&!u.ghost.value){
      u.relief.value=sheetNormals(u.atlas.value,u.index.value);
      u.useRelief.value=1;
    }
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
      // A higher resolution render still occupies the same field cell.
      u.padding.value=u.cellSize.value.y-7-(frame.texture.userData.contactRow??ground);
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
  function display(state,centers,charge,player,live=false,headTurn=0,time=0,actor=null) {
    current=frames?advanceCel(actor,state.motion,time):null;
    if(current?.clip==='barrier'||current?.clip==='guardwalk'){
      current={clip:'idle',index:current.index};
    }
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
    if(centers&&designs){
      // Freeze A on its open-eyed drawing. B and C are single-pose studies.
      const side=Number(idleStudy.side);
      caster.inkGrid.value.set(8,8);
      for(const [i,node] of [left,root,right].entries()){
        node.position.set(centers.getComponent(i),0,0);
        const u=node.material.uniforms;
        u.screenSize.value.set(canvas.width,canvas.height);
        node.material.transparent=false;
        u.artScale.value=1;
        u.compareLight.value=1;
        u.studyGrid.value=u.charge.value=0;
        u.atlas.value=i?designs[i-1]:frames('idle',true);
        if(i)u.index.value.set(side,0,2,1);
        else u.index.value.set(0,side*2,8,8);
        const [size,base]=designPlacement[i][side];
        u.cellSize.value.setScalar(size);
        u.padding.value=size-7-base;
        if(normals)u.relief.value=normals(u.atlas.value,u.index.value);
        u.useRelief.value=Number(!!normals);
      }
      canvas.dataset.cel='0';
      return;
    }
    if(centers){
      left.position.x=centers.x;
      root.position.x=centers.y;
      right.position.x=centers.z;
      set(left,state,0,0,live);
      set(right,state,4,0,live);
    }
    set(root,state,centers?2:state.dir,charge,live);
    if(headTurn&&!centers)root.material.uniforms.index.value.y=walkFrames+1+Number(headTurn>0);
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
    if(u.atlas.value.isDataTexture)return contour(new Uint32Array(image.data.buffer),u.padding.value);
    const key=[u.atlas.value.uuid,u.atlas.value.version,x,y,u.flipX.value,u.padding.value,u.artScale.value].join('/');
    if(key===previousKey)return actor;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,width,height);
    if(u.flipX.value)ctx.setTransform(-1,0,0,1,width,0);
    const sw=image.width/u.index.value.z,sh=image.height/u.index.value.w;
    const w=u.cellSize.value.x*u.artScale.value,h=u.cellSize.value.y*u.artScale.value;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(image,x*sw,y*sh,sw,sh,(width-w)/2,0,w,h);
    const pixels=new Uint32Array(ctx.getImageData(0,0,width,height).data.buffer);
    const base=(u.cellSize.value.y-7-u.padding.value)*u.artScale.value;
    actor=contour(pixels,height-7-base);
    previousKey=key;
    return actor;
  }
  function contour(pixels,padding){
    const data=Uint8Array.from(pixels,c=>c>>>24?1:0);
    if(!data.includes(1))return null;
    return {mask:{data,w:width,h:height},x:-width/2,y:7+padding-height,w:width,h:height,k:2,pixels};
  }
  return {root,display,displayModel,silhouette,displayTarget,ready,caster};
}
