import {armBeat,armCel,bodyBeat,batteryPose,shellSteps,ironStep} from './sprite-beats.js';
import {echoTexture} from './pixel-stage.js';
import {heroWindow,projectWindow,windowGLSL} from './hero-window.js';
import bossLow from '../sprites/companion/tripo/look_-30.png';
import bossEye from '../sprites/companion/tripo/look_0.png';
import bossMid from '../sprites/companion/tripo/look_30.png';
import bossHigh from '../sprites/companion/tripo/look_60.png';
import strollLow from '../sprites/companion/tripo/atlas.png?view=0';
import strollEye from '../sprites/companion/tripo/atlas.png?view=1';
import strollMid from '../sprites/companion/tripo/atlas.png?view=2';
import strollHigh from '../sprites/companion/tripo/atlas.png?view=3';
import companion from '../sprites/companion/tripo/atlas.json';
import waterLow from '../sprites/companion/tripo/water_-30.png';
import waterEye from '../sprites/companion/tripo/water_0.png';
import waterMid from '../sprites/companion/tripo/water_30.png';
import waterHigh from '../sprites/companion/tripo/water_60.png';
import waterArt from '../sprites/companion/tripo/water.json';
import volleyLow from '../sprites/companion/tripo/barrage_-30.png';
import volleyEye from '../sprites/companion/tripo/barrage_0.png';
import volleyMid from '../sprites/companion/tripo/barrage_30.png';
import volleyHigh from '../sprites/companion/tripo/barrage_60.png';
import volleyArt from '../sprites/companion/tripo/barrage.json';
import marchLow from '../sprites/companion/tripo/march_-30.png';
import marchEye from '../sprites/companion/tripo/march_0.png';
import marchMid from '../sprites/companion/tripo/march_30.png';
import marchHigh from '../sprites/companion/tripo/march_60.png';
import {marchArt,marchFrame} from './march.js';
import {shellArt,shellFrame,punchOffset,shellAnchor} from './shell-motion.js';
import {pumpCels} from './pump-cels.js';
import {pumpKey,getUp} from './pump-motion.js';
import {hydroArt,hydroFrame} from './hydro.js';
import {ironArt,ironFrame,cycloneYaw} from './iron.js';
import {surfArt,surfFrame} from './surf.js';
import surfLow from '../sprites/companion/tripo/surf_-30.png';
import surfEye from '../sprites/companion/tripo/surf_0.png';
import surfMid from '../sprites/companion/tripo/surf_30.png';
import surfHigh from '../sprites/companion/tripo/surf_60.png';
import {boxingFrame,boxingArt} from './boxing.js';
import glovesLow from '../sprites/companion/tripo/boxing0_-30.png';
import glovesEye from '../sprites/companion/tripo/boxing0_0.png';
import glovesMid from '../sprites/companion/tripo/boxing0_30.png';
import glovesHigh from '../sprites/companion/tripo/boxing0_60.png';
import finishLow from '../sprites/companion/tripo/boxing1_-30.png';
import finishEye from '../sprites/companion/tripo/boxing1_0.png';
import finishMid from '../sprites/companion/tripo/boxing1_30.png';
import finishHigh from '../sprites/companion/tripo/boxing1_60.png';
import comboLow from '../sprites/companion/tripo/boxing2_-30.png';
import comboEye from '../sprites/companion/tripo/boxing2_0.png';
import comboMid from '../sprites/companion/tripo/boxing2_30.png';
import comboHigh from '../sprites/companion/tripo/boxing2_60.png';
import ironLow from '../sprites/companion/tripo/iron_-30.png';
import ironEye from '../sprites/companion/tripo/iron_0.png';
import ironMid from '../sprites/companion/tripo/iron_30.png';
import ironHigh from '../sprites/companion/tripo/iron_60.png';
import hydroLow from '../sprites/companion/tripo/hydro_-30.png';
import hydroEye from '../sprites/companion/tripo/hydro_0.png';
import hydroMid from '../sprites/companion/tripo/hydro_30.png';
import hydroHigh from '../sprites/companion/tripo/hydro_60.png';
import shellLow from '../sprites/companion/tripo/shell0_-30.png';
import shellEye from '../sprites/companion/tripo/shell0_0.png';
import shellMid from '../sprites/companion/tripo/shell0_30.png';
import shellHigh from '../sprites/companion/tripo/shell0_60.png';
import diveLow from '../sprites/companion/tripo/shell1_-30.png';
import diveEye from '../sprites/companion/tripo/shell1_0.png';
import diveMid from '../sprites/companion/tripo/shell1_30.png';
import diveHigh from '../sprites/companion/tripo/shell1_60.png';
import hammerLow from '../sprites/companion/tripo/hammer_-30.png';
import hammerEye from '../sprites/companion/tripo/hammer_0.png';
import hammerMid from '../sprites/companion/tripo/hammer_30.png';
import hammerHigh from '../sprites/companion/tripo/hammer_60.png';
import {hammerArt,hammerFrame} from './hammer.js';
import gmaxLow from '../sprites/companion/gmax/gmax_-30.png';
import gmaxEye from '../sprites/companion/gmax/gmax_0.png';
import gmaxMid from '../sprites/companion/gmax/gmax_30.png';
import gmaxHigh from '../sprites/companion/gmax/gmax_60.png';
import gmaxArt from '../sprites/companion/gmax/gmax.json';
import {createGmaxTurrets} from './gmax-turrets.js';
import {swapTime} from './gmax-rig.js';
import {arsenal} from './gmax-fire.js';
import {rushAt} from './gmax.js';
import {headSteps} from './companion-look.js';
import {powerEchoes} from './power-echo.js';
import {powers,powerFrame,quickStart,quickDistance,quickHeight,landingAge} from './power.js';
import rearWalk from '../sprites/autosprite/classic/rear-walk.png';
import screwAxes from '../sprites/autosprite/classic/screw-axis.json';
import {screwOffset} from './classic-motion.js';
import {normalLibrary,bossRadii} from './sprite-normal.js';
import * as T from 'three';
import strawLow from '../sprites/scarecrow_m30.png';
import strawEye from '../sprites/scarecrow_00.png';
import strawMid from '../sprites/scarecrow_p30.png';
import strawHigh from '../sprites/scarecrow_p60.png';
import {pilot} from './attacks.js';
import {query,turtle,motionSheets,motionCell,frameSize,contactInset,walkFrames} from './auto-motion.js';
import {nightLightGLSL} from './night.js';
import {radianceGLSL} from './battle-light.js';
import {panelLightGLSL} from './panel-light.js';
import {panelTag} from './souls-air.js';
import {overheadPixels,fitRearBack} from './overhead.js';
import {attackPixels} from './attack-fit.js';

export function sprites(scene,canvas,night,castSheet=false,live3D=false,world3d=null) {
  const manager=new T.LoadingManager();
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
  const showEchoes=!live3D&&motionSheets.power1?powerEchoes(scene,load):null;
  const sheets=live3D?{}:Object.fromEntries(Object.entries(motionSheets).map(([clip,views])=>[clip,views.map(load)]));
  const rearSheet=sheets.run?load(rearWalk):null;
  const sheetNormals=night&&castSheet&&query.get('normals')!=='0'
    ?normalLibrary(frameSize[0],frameSize[1]):null;
  const geometry=new T.PlaneGeometry(1,1);
  // The middle row of the boss follows its contact line in the shader.
  const standing=new T.PlaneGeometry(1,1,1,2);
  // A hero without sheets shows nothing until its live frame is bound.
  const blank=new T.DataTexture(new Uint8Array(4),1,1);
  blank.needsUpdate=true;
  const echoMask=echoTexture();
  const panel3D=!!world3d&&!live3D;
  const swingPanel=panel3D?new T.PlaneGeometry(1,1,30,34):null;
  const panelVertexShader=`
    uniform vec4 index;
    uniform vec4 motionWeight;
    uniform vec2 cellSize;
    uniform float turn;
    uniform float padding;
    uniform vec2 poseOffset;
    uniform bool boss;
    uniform float artScale;
    uniform float flipX;
    varying vec2 coord;
    varying vec3 vWorldPos;
    varying vec3 vPanelNorm;
    void main(){
      vec2 at=position.xy,st=uv;
      // Only the boss uses the subdivided panel for wind-up and recoil.
      bool swing=boss&&any(notEqual(motionWeight,vec4(0.)));
      if(!swing&&abs(at.y)<.25){
        at.y=clamp((7.+padding-poseOffset.y)/cellSize.y-.5,-.5,.5);
        st.y=at.y+.5;
      }
      vec2 p=at*cellSize;
      float sn=sin(turn),cs=cos(turn);
      p=mat2(cs,sn,-sn,cs)*p+vec2(0.,cellSize.y*.5-7.-padding);
      if(swing){
        float lift=smoothstep(2.,118.,p.y);
        float shoulder=clamp(p.x/70.,-1.,1.);
        float arm=smoothstep(0.,48.,sign(motionWeight.w)*p.x);
        float fist=arm*lift*abs(motionWeight.w);
        // Keep the skull rigid. Shoulder roll decays above the collar.
        float torso=1.-smoothstep(96.,167.,p.y);
        p.x+=motionWeight.x*lift*120.+motionWeight.z*max(0.,p.y-91.)*.58;
        p.y+=lift*(motionWeight.y*136.-motionWeight.z*shoulder*80.*torso)-fist*16.;
      }
      p=(p+poseOffset)*artScale;
      // Canonical 3D world scale: 1 sprite dot = 2 * 6.32 * tan(17.5 deg) / 180 = 0.022141 m
      const float M_PER_PX=.022141;
      vec3 camRight=vec3(viewMatrix[0].x,0.,viewMatrix[2].x);
      float rLen=length(camRight);
      camRight=rLen>.001?camRight/rLen:vec3(1.,0.,0.);
      vec3 camFwdXZ=vec3(viewMatrix[0].z,0.,viewMatrix[2].z);
      float fLen=length(camFwdXZ);
      camFwdXZ=fLen>.001?camFwdXZ/fLen:vec3(0.,0.,1.);
      float pitchSin=clamp(viewMatrix[1].z,0.,.96);
      float pitchCos=sqrt(max(.04,1.-pitchSin*pitchSin));
      // Exact 1:1 native pixel aspect ratio across all camera pitches (-30..+60 deg)
      // while remaining strictly vertical in 3D world space.
      float yComp=1./max(.50,pitchCos);
      vec3 base=modelMatrix[3].xyz;
      float wx=p.x*M_PER_PX;
      float wy=p.y*M_PER_PX*yComp;
      vec3 wp;
      if(p.y<0.&&base.y<.18){
        float fwd=(-p.y*M_PER_PX)/max(.34,pitchSin);
        wp=vec3(base.x,.025,base.z)+camRight*wx+camFwdXZ*min(fwd,boss?2.4*artScale:.65);
      }else{
        wp=base+camRight*wx+vec3(0.,wy,0.);
        wp.y=max(.02,wp.y);
      }
      vWorldPos=wp;
      vPanelNorm=camFwdXZ;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      float u=mix(st.x,1.-st.x,flipX);
      coord=(index.xy+vec2(u,1.-st.y))/index.zw;
    }`;
  // In the frontal stance both shoulders are visible. Borrow a single raised
  // or guarded arm from the neighbouring AGY cel without changing its torso.
  // The shadow pass samples exactly the same silhouette.
  const armSample=`
    uniform vec4 armLayer;
    vec2 limbUV(vec2 uv){
      if(armLayer.x==0.)return uv;
      vec2 p=(fract(uv*index.zw)-vec2(.5,0.))*vec2(288.,300.);
      // Cut along the curved outside edge of the breastplate.
      float hip=smoothstep(139.,193.,p.y);
      float edge=mix(43.+clamp((p.y-108.)*.18,-3.,13.),12.,hip);
      if(p.x*armLayer.x<edge||p.y<armLayer.w)return uv;
      // Keep the whole outside leg on one cel and cancel shoulder offset at the heel.
      vec2 offset=armLayer.yz;
      offset.y=mix(offset.y,floor(offset.y+.5),hip);
      return uv+offset/index.zw;
    }`;
  const shadowDepthFragment=`
    #include <packing>
    varying vec2 coord;
    uniform sampler2D atlas;
    uniform float fade;
    uniform vec4 index;
    ${armSample}
    void main(){
      if(texture2D(atlas,limbUV(coord)).a<.5)discard;
      if(fade>0.){
        vec2 texel=floor(coord*vec2(textureSize(atlas,0)));
        float grain=fract(sin(dot(texel,vec2(12.9898,78.233)))*43758.5453);
        if(fract(coord.y*index.w)+.34*grain-1.36*fade<0.)discard;
      }
      gl_FragColor=packDepthToRGBA(gl_FragCoord.z);
    }`;
  const heroDepthFragment=`
    varying vec2 coord;
    uniform sampler2D atlas;
    void main(){
      if(texture2D(atlas,coord).a<.5)discard;
    }`;
  function create(kind='') {
    const uniforms={armLayer:{value:new T.Vector4(0,0,0,0)},motionWeight:{value:new T.Vector4(0,0,0,0)},echoMask:{value:echoMask},...night?.uniforms,...(panel3D?world3d.light.uniforms:{}),panelSun:{value:world3d?.sunDir},...(panel3D?world3d.sight:heroWindow()),
      artScale:{value:1},compareLight:{value:0},relief:{value:blank},useRelief:{value:0},ghost:{value:0},echo:{value:0},whipping:{value:false},atlas:{value:Object.values(sheets)[0]?.[1]??blank},index:{value:new T.Vector4(0,0,1,1)},
      cellSize:{value:new T.Vector2(144,104)},screenSize:{value:new T.Vector2()},turn:{value:0},charge:{value:0},flipX:{value:0},padding:{value:0},
      fade:{value:0},boss:{value:false},cover:{value:0},steel:{value:-1},poseOffset:{value:new T.Vector2()}};
    const mat=new T.ShaderMaterial({
      uniforms,
      defines:panel3D?{WORLD3D:1}:night?{NIGHT:1}:{},
      side:panel3D?T.DoubleSide:T.FrontSide,
      blending:panel3D?T.NoBlending:T.NormalBlending,
      vertexShader:panel3D?panelVertexShader:`
        uniform vec4 index;
        uniform vec2 screenSize;
        uniform vec2 cellSize;
        uniform float turn;
        uniform float padding;
        uniform vec2 poseOffset;
        uniform bool boss;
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
          vec2 at=position.xy,st=uv;
          if(boss&&abs(at.y)<.25){
            at.y=clamp((7.+padding-poseOffset.y)/cellSize.y-.5,-.5,.5);
            st.y=at.y+.5;
          }
          vec2 p=at*cellSize;
          float sn=sin(turn),cs=cos(turn);
          p=mat2(cs,sn,-sn,cs)*p+vec2(0.,cellSize.y*.5-7.-padding);
          p=(p+poseOffset)*artScale;
          #ifdef NIGHT
          // Undo the pixel scale in the camera plane at the sprite's depth.
          // Keep the pivot at the feet even when the sheet is mirrored.
          vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
          vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
          surface=mix(modelMatrix[3].xyz,vec3(-1.36,0.,1.32),compareLight)+(right*p.x+up*p.y)*(2.*6.32/180.)/projectionMatrix[1].y;
          #endif
          foot.xy=(2.*(px+p*ratio)/screenSize-1.)*foot.w;
          // Keep the large boss in its own depth plane. Seen from above, its
          // near toes reach below the contact line. Lay only that part on the
          // field, or the grass in front of the line would cut them off.
          if(boss){
            foot.z-=.00004*foot.w;
            if(p.y<0.){
              vec4 under=vec4(modelMatrix[3].x,0.,modelMatrix[3].z,1.);
              vec3 back=normalize(vec3(viewMatrix[0].z,0.,viewMatrix[2].z));
              vec4 base=projectionMatrix*viewMatrix*under;
              vec4 near=projectionMatrix*viewMatrix*(under+vec4(back*.5,0.));
              float slope=(near.z/near.w-base.z/base.w)/min(-.0001,near.y/near.w-base.y/base.w);
              float field=base.z/base.w+slope*(foot.y/foot.w-base.y/base.w)-.0004;
              foot.z=min(foot.z,field*foot.w);
            }
          }
          else if(padding>0.)foot.z-=max(0.,-p.y)*.00048*foot.w;
          gl_Position=foot;
          float u=mix(st.x,1.-st.x,flipX);
          coord=(index.xy+vec2(u,1.-st.y))/index.zw;
        }`,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D atlas;
        uniform float charge;
        uniform sampler2D echoMask;
        uniform float ghost,echo,cover,steel,fade;
        ${windowGLSL}
        uniform vec4 index;
        ${armSample}
        uniform bool whipping;
        uniform bool boss;
        #ifdef WORLD3D
        varying vec3 vWorldPos;
        varying vec3 vPanelNorm;
        uniform bool uProtectHero;
        uniform sampler2D uHeroDepth;
        ${radianceGLSL}
        ${panelLightGLSL}
        uniform float flipX;
        bool blocksHero3D(){
          if(!uProtectHero)return false;
          if(gl_FragCoord.z<uWindow.w&&clearDot())return true;
          float d=texelFetch(uHeroDepth,ivec2(gl_FragCoord.xy),0).r;
          return d<1.&&gl_FragCoord.z<d;
        }
        #endif
        #ifdef NIGHT
        varying vec3 surface;
        uniform float flipX;
        ${night?nightLightGLSL:''}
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
            // Out of the lamp's reach the moon alone has to shape the body.
            float sky=dot(n,mat3(viewMatrix)*moonRay);
            vec3 moon=ink*vec3(.52,.56,.82)*(.84+.16*step(-.42,sky)+.18*step(.22,sky));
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
          vec2 sampleUV=limbUV(coord);
          vec4 pixel=texture2D(atlas,sampleUV);
          if(whipping&&pixel.a<.9)discard;
          if(pixel.a<.5)discard;
          #ifdef WORLD3D
          if(boss&&blocksHero3D())discard;
          #else
          if(cover>0.&&gl_FragCoord.z<uWindow.w&&clearDot())discard;
          #endif
          // Come apart dot by dot from the top, along a burning edge.
          float ember=0.;
          if(fade>0.){
            vec2 texel=floor(coord*vec2(textureSize(atlas,0)));
            float grain=fract(sin(dot(texel,vec2(12.9898,78.233)))*43758.5453);
            float left=fract(coord.y*index.w)+.34*grain-1.36*fade;
            if(left<0.)discard;
            ember=1.-smoothstep(0.,boss?.24:.10,left);
          }
          if(ghost>0.){
            float grid=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*3.,4.);
            vec4 ink=texture2D(echoMask,vec2((grid+min(.999,pixel.g))*.25,(echo*4.+floor((1.-ghost)*4.)+.5)/8.));
            if(ink.a<.5)discard;
            #ifdef WORLD3D
            gl_FragColor=vec4(ink.rgb,.5);
            #else
            gl_FragColor=vec4(ink.rgb,.68);
            #endif
            return;
          }
          // Only the brown scutes harden. Leave the rim, eyes, belly and
          // feet in their original ramps and use the same night normals.
          float glint=0.;
          if(steel>=0. && pixel.r<.82 && pixel.r-pixel.g>.09 && pixel.r-pixel.g>.9*(pixel.g-pixel.b)){
            vec2 uv=fract(coord*index.zw);
            float band=abs(uv.x+.42*uv.y-(.22+mod(steel,1.05)*1.35));
            glint=band<.025?.44:band<.078?.18:0.;
            pixel.rgb=vec3(.78,1.,1.15)*pixel.r+vec3(.01,.04,.075);
          }
          #ifdef NIGHT
          pixel.rgb=litInk(pixel.rgb);
          #endif
          #ifdef WORLD3D
          pixel.rgb=lightCel(pixel.rgb,sampleUV,1.-2.*flipX,boss);
          #endif
          pixel.rgb+=glint;
          pixel.rgb=mix(pixel.rgb,vec3(1.,.83,.36),ember);
          #ifdef WORLD3D
          gl_FragColor=vec4(clamp(pixel.rgb+charge*vec3(.074,.083,.18),0.,1.),${panelTag});
          #else
          gl_FragColor=vec4(pixel.rgb+charge*vec3(.074,.083,.18),1.);
          #endif
        }`
    });
    const node=new T.Mesh(panel3D?standing:geometry,mat);
    node.frustumCulled=false;
    node.renderOrder=panel3D?0:4;
    if(panel3D&&(kind==='pikachu'||kind==='blastoise')){
      node.castShadow=true;
      node.customDepthMaterial=new T.ShaderMaterial({
        uniforms,
        vertexShader:panelVertexShader,
        fragmentShader:shadowDepthFragment,
        side:T.DoubleSide,
      });
      const heroDepth=kind==='pikachu'?new T.ShaderMaterial({
        uniforms,
        vertexShader:panelVertexShader,
        fragmentShader:heroDepthFragment,
        colorWrite:false,
        side:T.DoubleSide,
      }):null;
      world3d.registerPanel(node,kind,heroDepth);
    }
    scene.add(node);
    return node;
  }
  const root=create('pikachu'),left=create(),right=create();
  // Keep the eight level views of the same cel available to the lights.
  // The camera-facing drawing can then change without rotating its shadow.
  const caster=castSheet?{
    inkScale:root.material.uniforms.artScale,ink:{value:blank},inkCells:{value:Array.from({length:8},()=>new T.Vector2())},
    inkGrid:{value:new T.Vector2()},inkGround:{value:frameSize[2]},inkYaw:{value:0}
  }:null;
  const dummy=create('blastoise'),straw=live3D?[]:[strawLow,strawEye,strawMid,strawHigh].map(load);
  const shadow=new T.Mesh(new T.CircleGeometry(.51,20),
    new T.MeshBasicMaterial({color:0x1a281f,transparent:true,opacity:.38,depthWrite:false}));
  shadow.rotation.x=-Math.PI/2;
  scene.add(shadow);
  const bossViews=!live3D&&!turtle?[bossLow,bossEye,bossMid,bossHigh].map(load):null;
  // Two full steps cover this many metres in the original walk.
  const strollViews=[strollLow,strollEye,strollMid,strollHigh],strollLength=2.32;
  const waterViews=[waterLow,waterEye,waterMid,waterHigh];
  const hydroViews=[hydroLow,hydroEye,hydroMid,hydroHigh];
  const ironViews=[ironLow,ironEye,ironMid,ironHigh];
  const surfViews=[surfLow,surfEye,surfMid,surfHigh];
  const boxingViews=[[glovesLow,glovesEye,glovesMid,glovesHigh],[finishLow,finishEye,finishMid,finishHigh],
    [comboLow,comboEye,comboMid,comboHigh]];
  const hammerViews=[hammerLow,hammerEye,hammerMid,hammerHigh];
  const volleyViews=[volleyLow,volleyEye,volleyMid,volleyHigh];
  const marchViews=[marchLow,marchEye,marchMid,marchHigh];
  const shellViews=[[shellLow,shellEye,shellMid,shellHigh],[diveLow,diveEye,diveMid,diveHigh]];
  const gmaxViews=[gmaxLow,gmaxEye,gmaxMid,gmaxHigh];
  const gmaxTurrets=!live3D&&!turtle?createGmaxTurrets(scene,canvas,night,load,root,world3d):null;
  const renderPump=pumpCels(gmaxTurrets?.park);
  // Turning into a cold height tier must not replace a punch with idle.
  // Keep sampling the current action (and its matching foot and muzzle
  // anchors) from the closest decoded tier while the requested one loads.
  function artPitch(views,pitch){
    if(!views||load(views[pitch]).image?.width)return pitch;
    let nearest=pitch,delta=views.length;
    for(let i=0;i<views.length;i++){
      if(Math.abs(i-pitch)<delta&&cache.get(views[i])?.image?.width){
        nearest=i;delta=Math.abs(i-pitch);
      }
    }
    return nearest;
  }
  function pickGmaxPose(target,water,dir){
    const t=water.clock.time,m=water.clock.move,mind=water.mind;
    if(target.hp<=0)return {pose:'fell',dir,steel:-1};
    if(target.stun>0)return {pose:'stun',dir,steel:-1};
    if(water.flood&&t<water.flood.stop)return {pose:'roar',dir,steel:-1};
    if(water.growing)return {pose:t>=2.85?'roar':'idle',dir,steel:-1};
    const battery=batteryPose(water,dir,target.yaw);
    if(battery)return battery;
    if(m?.fortress&&water.fort){
      const b=m.beats;
      const arm=armBeat(water);
      if(arm)return {pose:armCel(arm),dir,steel:-1};
      if(m.id==='march'){
        const stomp=b.findIndex((v,i)=>i<4&&t>=v.at-.3&&t<v.at+.175);
        const pose=t>=b[4].at+.24&&t<b[5].at+.55?'march_headbutt':
          t>=b[5].at+.55&&t<m.recover-.25?'stun':
          stomp>=0?'march_stomp':t<b[3].at+.23?'walk':'idle';
        return {pose,dir,steel:-1};
      }
      if(m.id==='fault'||m.id==='gauntlet')return {pose:'idle',dir,steel:-1};
    }
    if(water.artillery&&m===arsenal.radial){
      const spin=t>=.45&&t<m.recover-.25;
      return {pose:spin?'radial_spin':'idle',dir:spin?(dir+shellSteps(m,t))%8:dir,steel:-1};
    }
    if(water.rushing){
      if(t>=m.kneel)return {pose:'stun',dir,steel:-1};
      const r=rushAt(t);
      const pose=t<r.go?'stampede_scrape':t<r.end?'stampede_rush':'idle';
      return {pose,dir,steel:-1};
    }
    if(water.boxing&&t>=0){
      const {strikes,kind}=water.boxing;
      if(kind==='spin'&&t>=strikes[4].at+.25&&t<m.recover-.35)return {pose:'stun',dir,steel:-1};
      const beat=strikes.find(s=>t>=s.at-.17&&t<s.at+.178);
      const low=water.boxing.low;
      if(low&&t>=low.start&&t<low.end){
        const spin=Math.round((t-low.start)*8/(low.end-low.start));
        return {pose:'stampede_scrape',dir:(dir+spin)%8,steel:-1};
      }
      const roll=kind==='roll'&&t>=strikes[3].at-.31&&t<strikes[3].at+.38;
      if(roll)return {pose:'radial_spin',dir:(dir+Math.round((t-strikes[3].at+.31)*8/.69))%8,steel:-1};
      if(kind==='spin'&&t>=strikes[3].at&&t<strikes[4].at+.18){
        const spin=Math.round((t-strikes[3].at)*8/(strikes[4].at+.18-strikes[3].at));
        return {pose:'stampede_rush',dir:(dir+spin)%8,steel:-1};
      }
      const pose=beat?.event==='cross'?'gauntlet_r':beat?.event==='shoulder'?'stampede_rush':
        beat?.event==='jab'||beat?.event==='hook'?'gauntlet_l':
        kind==='roll'&&t>strikes[1].at+.25&&t<strikes[2].at?'stampede_scrape':'idle';
      return {pose,dir,steel:-1};
    }
    if(water.iron&&t>=0){
      const st=['brace','coil','bash'].includes(water.clock.phase)||!m.counter&&t<m.impact+.14?t-water.iron.open:-1;
      const step=ironStep(m,t);
      if(step===4)return {pose:'salvo_seat',dir:(dir+Math.round(cycloneYaw(water.clock)*4/Math.PI)+16)%8,steel:st};
      const slap=!m.counter&&t>=m.iron.slap-.22&&t<m.iron.slap+.25;
      return {pose:step?'walk':slap?'gauntlet_r':'idle',dir:(dir+step)%8,steel:st};
    }
    if(water.roaming&&mind?.walking)return {pose:Math.floor(mind.stride/2.6)%2?'walk':'walk_m',dir,steel:-1};
    return {pose:'idle',dir,steel:-1};
  }
  if(bossViews){load(waterEye);load(volleyEye);load(marchEye);}
  if(!live3D&&turtle){
    for(const p of [1,2]){load(boxingViews[0][p]);load(hammerViews[p]);load(waterViews[p]);load(ironViews[p]);load(surfViews[p]);load(hydroViews[p]);}
  }
  if(bossViews&&query.get('pattern')==='hydro'){load(hydroEye);load(hydroMid);}
  if(bossViews&&query.get('pattern')==='iron'){load(ironEye);load(ironMid);}
  if(bossViews&&query.get('pattern')==='surf'){load(surfEye);load(surfMid);}
  if(bossViews&&['gmax','salvo','radial','laser','arsenal','gauntlet','echo','march','fault','rally'].includes(query.get('pattern'))){
    load(gmaxEye);load(gmaxMid);
  }
  const bossNormals=bossViews&&night&&query.get('normals')!=='0'?normalLibrary(companion.w,companion.h,bossRadii):null;
  const gmaxNormals=bossViews&&night&&query.get('normals')!=='0'?normalLibrary(gmaxArt.w,gmaxArt.h,bossRadii):null;
  const lockRing=!turtle?new T.Mesh(new T.RingGeometry(.49,.54,48),
    new T.MeshBasicMaterial({color:0xffe08a,transparent:true,side:T.DoubleSide,depthWrite:false})):null;
  if(lockRing){
    lockRing.rotation.x=-Math.PI/2;
    lockRing.visible=false;
    scene.add(lockRing);
  }
  // Order of the opaque pass: field, floor effects, these markers, the boss,
  // effects on the boss, then the player. In the normal transparent pass the
  // shadow and lock ring would print across the feet and the water.
  const markers=lockRing?[shadow,lockRing]:[shadow];
  for(const mark of markers){
    mark.material.blending=T.CustomBlending;
    mark.material.blendSrcAlpha=T.OneFactor;
    mark.material.transparent=false;
    mark.renderOrder=3;
  }
  if(!panel3D){
    dummy.renderOrder=3.5;
    dummy.onBeforeRender=(_renderer,_scene,camera)=>{
      const u=dummy.material.uniforms;
      if(u.cover.value)projectWindow(u,root.position,camera,canvas.width,canvas.height);
    };
    dummy.material.blending=T.CustomBlending;
    dummy.material.blendSrcAlpha=T.OneFactor;
  }
  function displayTarget(target,dir,pitch,locked=false,neck=0,cover=0,time=0,player=null,catching=false,clash=null,az,elevation){
    // Keep the last visible cel, its pose and the deployed barrels in place.
    if(catching&&target&&dummy.visible){
      if(lockRing)lockRing.visible=false;
      const u=dummy.material.uniforms;
      u.fade.value=target.fade;
      u.charge.value=Math.max(0,1-target.hitAge/.105)*1.9;
      u.steel.value=-1;
      shadow.material.opacity=.38*(1-target.fade);
      gmaxTurrets?.fade(target.fade);
      return;
    }
    dummy.userData.pump=null;
    gmaxTurrets?.hide();
    if(lockRing){
      lockRing.visible=locked&&!!target;
      if(lockRing.visible){
        lockRing.position.copy(target.position).y=.026;
        lockRing.scale.setScalar(target.isBoss?2.85*(target.water?.scale??1):1);
      }
    }
    dummy.visible=!!target;
    shadow.visible=!!target&&!panel3D;
    if(!target)return;
    dummy.position.copy(target.position);
    dummy.geometry=panel3D||target.isBoss?standing:geometry;
    shadow.material.opacity=.38;
    shadow.position.copy(target.position).y=.018;
    const u=dummy.material.uniforms;
    u.armLayer.value.set(0,0,0,0);
    const weight=u.motionWeight.value;
    weight.set(0,0,0,0);
    if(panel3D&&target.isBoss&&target.water&&target.hp>0&&!target.stun){
      bodyBeat(weight,target.water,dir);
      if(weight.lengthSq()>0)dummy.geometry=swingPanel;
    }
    u.steel.value=-1;
    u.artScale.value=1;
    u.cover.value=cover;
    u.boss.value=!!target.isBoss;
    u.poseOffset.value.set(0,0);
    u.useRelief.value=0;
    if(live3D){
      const w=target.water,clock=w?.clock;
      if(w?.iron&&['brace','coil','bash'].includes(clock.phase))u.steel.value=clock.time-w.iron.open;
      u.charge.value=Math.max(0,1-target.hitAge/.105)*(w?.mind?1.9:3.6);
      return;
    }
    if(target.isBoss){
      const {water}=target;
      const enlarged=!!(water?.giant&&(!water.growing||water.clock.time>=swapTime));
      if(water?.giant){
        load(gmaxViews[pitch]);
        if(locked)load(gmaxViews[1]);
        if(water.growing&&water.clock.time>1.59&&water.clock.time<2.49)dummy.visible=false;
      }
      const downed=clash?.downed===target&&target.stun&&target.hp>0;
      const pump=downed?getUp(target.stun):pumpKey(water,clash);
      if(pump){
        const views=enlarged?gmaxViews:hydroViews;
        const tier=artPitch(views,pitch),sheet=load(views[tier]);
        if(sheet.image?.width){
          const tx=renderPump(sheet,enlarged,tier,dir,pump);
          const r=dummy.userData.pump=tx.userData.pump;
          dummy.userData.artPitch=tier;
          dummy.geometry=standing;
          weight.set(0,0,0,0);
          u.atlas.value=tx;
          u.index.value.set(0,0,1,1);
          u.cellSize.value.set(tx.image.width,tx.image.height);
          u.artScale.value=water.scale*(enlarged?gmaxArt.scaleFactor:1);
          u.padding.value=tx.image.height-7-r.ground;
          u.fade.value=target.fade??0;
          u.charge.value=pump==='collapse'?1.9:pump==='struck'?.74:Math.max(0,1-target.hitAge/.105)*1.9;
          u.screenSize.value.set(canvas.width,canvas.height);
          u.poseOffset.value.x+=target.rattle??0;
          shadow.scale.set(2.8*water.scale,2.05*water.scale,1);
          shadow.material.opacity*=(1-u.fade.value)/(1+target.position.y);
          const normal=enlarged?gmaxNormals:bossNormals;
          if(normal){
            u.relief.value=normal(tx,u.index.value);
            u.useRelief.value=1;
          }
          return;
        }
      }
      if(enlarged){
        pitch=artPitch(gmaxViews,pitch);
        const gSheet=load(gmaxViews[pitch]);
        const {pose:gp,dir:gdir,steel:gsteel}=pickGmaxPose(target,water,dir);
        const pi=gmaxArt.poses[gp]??0,cell=pi*8+gdir;
        const arm=armBeat(water);
        if(arm?.side&&gdir===0&&target.hp>0&&!target.stun&&panel3D){
          const wind=arm.dt<-.12;
          if(wind||gp==='gauntlet_slam'){
            const other=gmaxArt.poses[wind?'gauntlet_raise':'gauntlet_l']*8;
            const dx=other%gmaxArt.cols-cell%gmaxArt.cols;
            const dy=Math.floor(other/gmaxArt.cols)-Math.floor(cell/gmaxArt.cols);
            u.armLayer.value.set(wind?arm.side:-arm.side,dx,dy-(wind?7:15)/gmaxArt.h,wind?12:76);
          }
        }
        shadow.scale.set(2.8*water.scale,2.05*water.scale,1);
        u.cellSize.value.set(gmaxArt.w,gmaxArt.h);
        u.artScale.value=water.scale*gmaxArt.scaleFactor;
        u.index.value.set(cell%gmaxArt.cols,Math.floor(cell/gmaxArt.cols),gmaxArt.cols,gmaxArt.rows);
        u.padding.value=gmaxArt.h-7-gmaxArt.ground+gmaxArt.contactInset[pitch];
        const parked=gmaxTurrets?.resting(gSheet,u.index.value,gp,gdir,water.clock.move?.id);
        if(parked)u.index.value.set(0,0,1,1);
        u.atlas.value=parked??gSheet;
        u.steel.value=gsteel;
        u.fade.value=target.fade??0;
        shadow.material.opacity*=1-u.fade.value;
        u.poseOffset.value.x+=target.rattle??0;
        u.screenSize.value.set(canvas.width,canvas.height);
        u.charge.value=Math.max(0,1-target.hitAge/.105)*(water.mind?1.9:3.6);
        gmaxTurrets?.update(target,water,gp,time,dummy.visible,{
          cover,weight,dir,gdir,az,elevation,parked:!!parked,steel:gsteel,fade:u.fade.value,charge:u.charge.value,rattle:target.rattle??0,player
        });
        if(gmaxNormals&&gSheet.image?.width){
          u.relief.value=gmaxNormals(u.atlas.value,u.index.value);
          u.useRelief.value=1;
        }
        return;
      }
      const wScale=water?.scale??1;
      shadow.scale.set(2.8*wScale,2.05*wScale,1);
      u.artScale.value=wScale;
      u.cellSize.value.set(companion.w,companion.h);
      u.index.value.set(dir,headSteps+neck,8,headSteps*2+1);
      const pose=water?.pose;
      const pressure=water?.hydro||water?.flood?hydroFrame(water):-1;
      const clock=water?.clock;
      const box=water?.boxing?boxingFrame(water):-1;
      const mind=water?.mind,soon=mind&&clock.time<0?mind.plan?.id:null;
      const pageSize=boxingArt.cols*boxingArt.rows/8;
      const iron=water?.iron?ironFrame(water):-1;
      const surf=water?.surf?surfFrame(water):-1;
      const shell=water?.shell&&water.clock.time<water.clock.move.recover?shellFrame(water,dir):null;
      const down=target.hp<=0?target.down??0:target.stun?5-target.stun:-1;
      const swing=water?.far?hammerFrame(water):-1;
      const active=down>=0?boxingViews[2]:water?.roaming&&mind?.walking?strollViews:
        box>=0?boxingViews[Math.floor(box/pageSize)]:surf>=0?surfViews:iron>=0?ironViews:
        pressure>=0?hydroViews:shell?shellViews[shell.page]:swing>=0?hammerViews:
        water?.marching?marchViews:pose?water?.far?volleyViews:waterViews:null;
      pitch=artPitch(active,pitch);
      dummy.userData.artPitch=pitch;
      u.padding.value=companion.h-7-companion.ground+companion.contactInset[pitch];
      u.atlas.value=bossViews[pitch];
      const stroll=mind?load(strollViews[pitch]):null;
      if(soon){
        // The mind settles on an attack before the pause ends. Decode its
        // sheet now, for this view and for the lock camera's usual one.
        const page={boxing:boxingViews[0],shell:shellViews[0],iron:ironViews,surf:surfViews,hydro:hydroViews,deluge:hydroViews,
          barrage:volleyViews,twin:waterViews,drawback:waterViews}[soon];
        if(page){
          load(page[pitch]);
          if(locked)load(page[1]);
        }
        if(soon==='barrage'){load(marchViews[pitch]);load(hammerViews[pitch]);}
      }
      if(clock&&(clock.openWithBox&&clock.time<0||clock.boxNext&&!clock.selected&&clock.move.next-clock.time<.65))
        load(boxingViews[0][pitch]);
      if(box>=0){
        const next=box<boxingArt.split&&water.boxing.kind==='spin'?boxingArt.shoulderStart:box+6;
        if(next<boxingArt.at.length)load(boxingViews[Math.floor(next/pageSize)][pitch]);
      }
      const gloves=box>=0?load(boxingViews[Math.floor(box/pageSize)][pitch]):null;
      const plating=iron>=0||clock?.ironNext&&!clock.selected&&clock.move.next-clock.time<.65?load(ironViews[pitch]):null;
      const prepareJets=clock&&!clock.selected&&clock.index===clock.score.sequence.length-1&&
        clock.move.next-clock.time<.65;
      const wave=surf>=0||prepareJets&&clock.surfNext?load(surfViews[pitch]):null;
      if(locked&&surf>=0&&clock.time<clock.move.release)load(surfMid);
      const stream=pressure>=0||prepareJets&&!clock.surfNext?load(hydroViews[pitch]):null;
      if(locked&&pressure>=0&&clock.time<water.hydro?.open)load(hydroMid);
      // Decode in advance of the close-range branch and its overhead cut.
      // The lock camera changes tier twice during the same attack.
      if(water&&!water.shell&&(water.clock.openWithShell&&water.clock.time<0||
        water.clock.move.next-water.clock.time<.65&&!water.far))load(shellViews[0][pitch]);
      const skin=shell?load(shellViews[shell.page][pitch]):null;
      if(shell){
        const lift=water.height;
        shellAnchor(dummy.position,water).y+=lift;
        shadow.scale.multiplyScalar(1-lift*.1);
        shadow.material.opacity-=lift*.047;
        if(locked){
          load(shellViews[shell.page][1]);
          load(shellViews[shell.page][2]);
        }
        if(water.clock.phase==='spin'){
          load(shellViews[1][pitch]);
          if(locked)load(diveEye);
        }
      }
      const attack=load((water?.far?volleyViews:waterViews)[pitch]);
      const march=water?.far?load(marchViews[pitch]):null;
      const hammer=water?.far?load(hammerViews[pitch]):null;
      // A broken stance and the final fall share the drawings of the knee.
      const kneeling=down>=0||mind&&(target.shock>=60||target.hp<target.maxHp*.2)?load(boxingViews[2][pitch]):null;
      if(down>=0&&kneeling?.image?.width){
        const rest=target.hp>0?target.stun:Infinity;
        const cel=down<.2?83:rest<.16?89:rest<.42?88:rest<.75?87:[84,85,86,85][target.hp>0?Math.floor((down-.2)/.38)%4:0];
        const {cols,rows,insets}=boxingArt,cell=cel%pageSize*8+dir;
        u.index.value.set(cell%cols,Math.floor(cell/cols),cols,rows);
        u.padding.value-=insets[pitch][cel];
        u.atlas.value=kneeling;
      }else if(water?.roaming&&mind?.walking&&stroll?.image?.width){
        const {walkRow,walkCount,shoulderRow}=companion;
        const step=Math.floor(mind.stride/strollLength*walkCount)%walkCount;
        u.index.value.set(dir,walkRow+(step+walkCount)%walkCount,8,shoulderRow+2);
        u.atlas.value=stroll;
      }else if(box>=0&&gloves?.image?.width){
        const {cols,rows,insets}=boxingArt,cell=box%pageSize*8+dir;
        u.index.value.set(cell%cols,Math.floor(cell/cols),cols,rows);
        u.padding.value-=insets[pitch][box];
        u.atlas.value=gloves;
      }else if(surf>=0&&wave?.image?.width){
        const {cols,rows,insets}=surfArt,cell=surf*8+dir;
        u.index.value.set(cell%cols,Math.floor(cell/cols),cols,rows);
        u.padding.value-=insets[pitch][surf];
        u.atlas.value=wave;
      }else if(iron>=0&&plating?.image?.width){
        const {cols,rows,insets}=ironArt,cell=iron*8+(dir+Math.round(cycloneYaw(clock)*4/Math.PI)+8)%8;
        u.index.value.set(cell%cols,Math.floor(cell/cols),cols,rows);
        u.padding.value-=insets[pitch][iron];
        u.atlas.value=plating;
        if(clock.phase==='brace'||clock.phase==='coil'||clock.phase==='bash'||
          !clock.move.counter&&clock.time<clock.move.impact+.14)
          u.steel.value=clock.time-water.iron.open;
      }else if(pressure>=0&&stream?.image?.width){
        const {cols,rows,insets}=hydroArt,cell=pressure*8+dir;
        u.index.value.set(cell%cols,Math.floor(cell/cols),cols,rows);
        u.padding.value-=insets[pitch][pressure];
        u.atlas.value=stream;
      }else if(skin?.image?.width){
        const {cols,rows,insets}=shellArt;
        const offset=punchOffset(water,shell,pitch);
        u.poseOffset.value.set(offset.x,-offset.y);
        u.index.value.set(shell.cell%cols,Math.floor(shell.cell/cols),cols,rows);
        u.padding.value-=insets[pitch][shell.index];
        u.atlas.value=skin;
      }else if(swing>=0&&hammer.image?.width){
        const cell=swing*8+dir;
        u.index.value.set(cell%hammerArt.cols,Math.floor(cell/hammerArt.cols),hammerArt.cols,hammerArt.rows);
        u.padding.value-=hammerArt.insets[pitch][swing];
        u.atlas.value=hammer;
      }else if(water?.marching&&march.image?.width){
        const cell=marchFrame(water.clock.time)*8+dir;
        u.index.value.set(cell%marchArt.cols,Math.floor(cell/marchArt.cols),marchArt.cols,marchArt.rows);
        u.atlas.value=march;
      }else if(water?.far&&pose&&attack.image?.width){
        let row=pose-1;
        if(water.clock.phase==='rush'){
          const {impact,release}=water.clock.move;
          const u=1-water.remaining/(impact-release);
          row=volleyArt.rush[Math.min(volleyArt.rush.length-1,Math.floor(u*volleyArt.rush.length))];
        }else if(pose>=10){
          const clip=companion.shoulder;
          const ms=clip.frames[clip.contactFrame].startMs-water.remaining*1000;
          row=ms<clip.totalMs?4+clip.frames.findLastIndex(f=>f.startMs<=ms):-1;
        }
        if(row>=0){
          const cell=row*8+dir;
          u.index.value.set(cell%volleyArt.cols,Math.floor(cell/volleyArt.cols),volleyArt.cols,volleyArt.rows);
          u.atlas.value=attack;
        }
      }else if(pose&&attack.image?.width){
        const index=Math.round((neck+headSteps)*(waterArt.views.length-1)/(2*headSteps));
        const cell=((pose-1)*waterArt.views.length+index)*8+dir;
        u.index.value.set(cell%waterArt.cols,Math.floor(cell/waterArt.cols),waterArt.cols,waterArt.rows);
        u.atlas.value=attack;
      }
      u.fade.value=target.fade??0;
      shadow.material.opacity*=1-u.fade.value;
      u.poseOffset.value.x+=target.rattle??0;
      u.screenSize.value.set(canvas.width,canvas.height);
      // A held frame keeps the flash on screen, so the duel uses less of it.
      u.charge.value=Math.max(0,1-target.hitAge/.105)*(mind?1.9:3.6);
      if(bossNormals&&u.atlas.value.image?.width){
        u.relief.value=bossNormals(u.atlas.value,u.index.value);
        u.useRelief.value=1;
      }
      return;
    }
    shadow.scale.setScalar(1);
    u.fade.value=0;
    u.cellSize.value.set(144,104);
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
  function applyTurtle2D(u,tp,dir,pitch){
    if(!tp||tp.clip==='idle'||tp.clip==='walk')return false;
    const pu=Math.max(0,Math.min(.9999,tp.u??0));
    let views,meta,idx=0,pageSize=0;
    switch(tp.clip){
      case 'boxing_jab': views=boxingViews; meta=boxingArt; pageSize=30; idx=Math.floor(pu*14); break;
      case 'boxing_cross': views=boxingViews; meta=boxingArt; pageSize=30; idx=14+Math.floor(pu*14); break;
      case 'boxing_roll': views=boxingViews; meta=boxingArt; pageSize=30; idx=36+Math.floor(pu*14); break;
      case 'boxing_low_tail': views=boxingViews; meta=boxingArt; pageSize=30; idx=50+Math.floor(pu*12); break;
      case 'boxing_spin_combo': views=boxingViews; meta=boxingArt; pageSize=30; idx=62+Math.floor(pu*21); break;
      case 'stun': views=boxingViews; meta=boxingArt; pageSize=30; idx=83+Math.floor(pu*7); break;
      case 'hammer_slam': views=hammerViews; meta=hammerArt; idx=Math.floor(pu*23); break;
      case 'barrage_shoulder': views=volleyViews; meta=volleyArt; idx=4+Math.floor(pu*18); break;
      case 'barrage_march': views=marchViews; meta=marchArt; idx=Math.floor(pu*26); break;
      case 'iron_guard': views=ironViews; meta=ironArt; idx=Math.floor(pu*12); break;
      case 'iron_bash_slap': views=ironViews; meta=ironArt; idx=12+Math.floor(pu*18); break;
      case 'water_twin':
      case 'water_drawback': views=waterViews; meta=waterArt; idx=Math.floor(pu*6)*waterArt.views.length+2; break;
      case 'hydro_pump': views=hydroViews; meta=hydroArt; idx=Math.floor(pu*30); break;
      case 'surf_slam_burst': views=surfViews; meta=surfArt; idx=Math.floor(pu*30); break;
      case 'shell_01_sweep_retract': views=shellViews; meta=shellArt; pageSize=30; idx=Math.floor(pu*15); break;
      case 'shell_02_belly_spin': views=shellViews; meta=shellArt; pageSize=30; idx=15+Math.floor(pu*12)%12; break;
      case 'shell_03_inverted_ascent': views=shellViews; meta=shellArt; pageSize=30; idx=27+Math.floor(pu*12); break;
      case 'shell_04_dive_slam': views=shellViews; meta=shellArt; pageSize=30; idx=39+Math.floor(pu*21); break;
      default: return false;
    }
    const url=pageSize?views[Math.floor(idx/pageSize)][pitch]:views[pitch];
    const tex=load(url);
    if(!tex?.image?.width)return false;
    const localIdx=pageSize?idx%pageSize:idx;
    const cell=localIdx*8+dir;
    u.cellSize.value.set(companion.w,companion.h);
    u.index.value.set(cell%meta.cols,Math.floor(cell/meta.cols),meta.cols,meta.rows);
    u.atlas.value=tex;
    const inset=meta.insets?.[pitch]?.[idx]??0;
    u.padding.value=companion.h-7-companion.ground+companion.contactInset[pitch]-inset;
    return true;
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
    if(turtle&&state.turtlePose&&applyTurtle2D(u,state.turtlePose,dir,state.pitch))return;
    const motion=state.motion;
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
    const attack=(dir===0||dir===4)&&/^(atk|heavy)/.test(motion.clip);
    if(castSheet&&!screw&&(state.pitch===3||attack))fitCel(node,u,state.pitch,dir,attack,motion.clip);
    // The first frames can run before the sheet has been decoded.
    if(sheetNormals&&!u.ghost.value&&u.atlas.value.image?.width){
      u.relief.value=sheetNormals(u.atlas.value,u.index.value);
      u.useRelief.value=1;
    }
  }
  // Reuse previously drawn dive poses at their actual world positions. They
  // blend in the opaque pass, beneath the living body they trail behind.
  const ghosts=[create(),create(),create()];
  ghosts.forEach((node,i)=>{
    node.material.blending=T.CustomBlending;
    node.material.blendSrcAlpha=T.OneFactor;
    node.material.depthWrite=false;
    node.material.uniforms.ghost.value=(3-i)/4;
    node.renderOrder=3.9;
  });
  const history=[];
  let modelTarget,showTrail;
  function displayModel(center,ground,front,back,trail,cellW,cellH){
    modelTarget=center;
    function bind(node,frame){
      const u=node.material.uniforms;
      u.atlas.value=frame.texture;
      u.index.value.set(0,0,1,1);
      if(cellW&&cellH)u.cellSize.value.set(cellW,cellH);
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
  function displayBossModel(frame,cellW,cellH,groundRow){
    const u=dummy.material.uniforms;
    u.atlas.value=frame.texture;
    u.index.value.set(0,0,1,1);
    u.cellSize.value.set(cellW,cellH);
    u.padding.value=cellH-7-(frame.texture.userData.contactRow??groundRow);
    u.useRelief.value=0;
  }
  function display(state,centers,charge,player,live=false,headTurn=0,time=0,actor=null) {
    showEchoes?.(centers?null:player);
    root.material.uniforms.fade.value=player?.fade??0;
    root.material.uniforms.whipping.value=!centers&&player?.atk==='power2';
    modelTarget=null;
    for(const ghost of ghosts){
      ghost.visible=false;
      ghost.material.uniforms.echo.value=0;
    }
    // Sample the dash by time, not by display frames. Never draw a copy
    // beyond the distance actually covered at the edge of the arena.
    if(player&&!centers&&!live&&state.motion.clip==='power3'){
      const dash=powers.power3;
      const now=player.atk==='power3'?player.atkT*dash.dur:dash.dur+landingAge(player);
      if(now>quickStart&&now<dash.dur+.1&&player.dashOrigin){
        const covered=player.dashOrigin.distanceTo(player.position);
        ghosts.forEach((node,i)=>{
          const past=now-.031*(i+1);
          if(past<quickStart||past>=dash.dur)return;
          const distance=quickDistance(past);
          if(covered-distance<.28)return;
          const index=powerFrame(dash,past/dash.dur);
          set(node,{...state,motion:{clip:'power3',index}},state.dir,0);
          node.position.lerpVectors(player.dashOrigin,player.position,distance/covered);
          node.position.y=quickHeight(past);
          node.material.uniforms.echo.value=Number(player.combat.powered);
          node.visible=true;
        });
      }
    }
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
    if(headTurn&&!centers&&(!state.turtlePose||state.turtlePose.clip==='idle'))root.material.uniforms.index.value.y=walkFrames+1+Number(headTurn>0);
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
  function setWorld3D(hideHero,hideTarget){
    if(hideHero){
      root.visible=left.visible=right.visible=false;
      for(const g of ghosts)g.visible=false;
    }
    if(hideTarget)dummy.visible=shadow.visible=false;
  }
  const introArt=bossViews?{
    prepareClash:giant=>{for(const page of (giant?gmaxViews:hydroViews))load(page);},
    hero:sheets.idle[1],rear:motionCell({clip:'idle',index:0},3),
    boss:bossViews[1],front:[7,headSteps+1,8,headSteps*2+1]
  }:null;
  return {introArt,root,dummy,shadow,display,displayModel,displayBossModel,setWorld3D,silhouette,displayTarget,caster};
}
