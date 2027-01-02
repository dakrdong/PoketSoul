import {bossFaceGLSL} from './expression.js';
// Unified 3D World Lighting, Real ShadowMap, 2D-Authentic Character Shaders,
// G-buffer edges, handheld palette and depth-tested PixelFX.
import {battleLight,radianceGLSL} from './battle-light.js';
import {heroWindow,projectWindow,windowGLSL} from './hero-window.js';
import {dotHeight,handheldGLSL} from './handheld.js';
import {actorColors,courtColors,paletteLookGLSL,paletteTexture} from './souls-palette.js';
import {airGLSL,createAir} from './souls-air.js';
import * as T from 'three';
import {shellShader} from './shell-sockets.js';
import {spriteInkGLSL,spriteLightGLSL} from './sprite-ink.js';
import {blastoiseInkGLSL,blastoiseFillGLSL} from './blastoise-ink.js';

const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
const linear={minFilter:T.LinearFilter,magFilter:T.LinearFilter};

// Inline Three.js r180 directional shadow-map sampler (works in every MeshLambertMaterial!)
export const WORLD_SHADOW_GLSL=`
  float worldShadow(){
    float sh=1.;
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow dl=directionalLightShadows[0];
      sh=receiveShadow?getShadow(directionalShadowMap[0],dl.shadowMapSize,dl.shadowIntensity,dl.shadowBias,dl.shadowRadius,vDirectionalShadowCoord[0]):1.;
    #endif
    return sh;
  }`;

// Raking key from the eclipsed side of the court.
export const WORLD_SUN_POS=new T.Vector3(-13,13,-15.2);
export const WORLD_SUN_DIR=WORLD_SUN_POS.clone().normalize();

// Quantize a 3D actor's camera-relative yaw to discrete N-degree steps (5 deg slider; 0 = smooth 360 deg).
export function snapCameraAngle(yaw,az,angleStepDeg){
  if(!angleStepDeg||angleStepDeg<=0||!Number.isFinite(az))return yaw;
  const step=angleStepDeg*Math.PI/180;
  return az+Math.round((yaw-az)/step)*step;
}

// Gate 3D skeletal pose updates to an exact classic cel FPS heartbeat (6..59 fps; 60 = smooth).
export function createPoseTicker(){
  let lastTick=-1,lastClip='',lastFps=60;
  return (t,animFps,clipName)=>{
    if(!animFps||animFps>=60){lastTick=-1;lastFps=60;lastClip=clipName;return true;}
    const tick=Math.floor(t*animFps+1e-9);
    if(tick===lastTick&&clipName===lastClip&&animFps===lastFps)return false;
    lastTick=tick;
    lastClip=clipName;
    lastFps=animFps;
    return true;
  };
}

const edgeVertexShader=`
  varying vec3 vNorm;
  varying vec3 vBindPos;
  varying float vLinDepth;
  varying float vStrength;
  uniform float uEdgeStrength;
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  void main(){
    vBindPos=position;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    vNorm=normalize(normalMatrix*objectNormal);
    vec4 mvPos=modelViewMatrix*vec4(transformed,1.);
    vLinDepth=-mvPos.z;
    vStrength=uEdgeStrength;
    gl_Position=projectionMatrix*mvPos;
  }`;

// Open a round window only on surfaces in front of the player. Keep the
// depth silhouette as a fallback for ears and feet outside the clear core.
const heroSight=`
  ${windowGLSL}
  uniform bool uProtectHero;
  uniform sampler2D uHeroDepth;
  bool blocksHero(){
    if(!uProtectHero)return false;
    if(gl_FragCoord.z<uWindow.w&&clearDot())return true;
    float d=texelFetch(uHeroDepth,ivec2(gl_FragCoord.xy),0).r;
    return d<1. && gl_FragCoord.z<d;
  }`;
const edgeFragmentShader=`
  ${heroSight}
  varying vec3 vNorm;
  varying vec3 vBindPos;
  varying float vLinDepth;
  varying float vStrength;
  uniform float uActor;
  void main(){
    if(uActor==2. && blocksHero())discard;
    vec3 n=normalize(vNorm)*.5+.5;
    float d=max(.01,vLinDepth)*vStrength;
    // Mark Pikachu's front face (eyes/nose/mouth/cheeks) with negative signed depth so outer
    // silhouette remains 100% identical via abs(d) while internal creases never smudge the face!
    bool eyeRim=length(vec2(abs(vBindPos.x)-.104,vBindPos.y-.606))<.070;
    bool muzzle=vBindPos.y>.508&&vBindPos.y<.668&&abs(vBindPos.x)<.148;
    if(uActor==1.&&((vBindPos.z>.048&&muzzle)||(vBindPos.z>.018&&eyeRim))){
      d=-d;
    }
    // The half-float normal buffer has room for an actor tag outside [0,1].
    n.b+=2.*uActor;
    gl_FragColor=vec4(n,d);
  }`;

// Mask alpha is UNORM8. Keep these separate from Pikachu's 1/3, 2/3 and 1.
const shellTags=`
  const float btOuter=42./255.;
  const float btBody=128./255.;`;

// Pass A: Preserve crisp 1px outer contour + make internal creases razor-thin 1px one-sided lines.
const edgeDetectFragment=`
  ${shellTags}
  uniform bool uProtectHero;
  uniform vec4 uWindow;
  uniform sampler2D uEdgeTex;
  uniform vec2 uTexel;
  uniform bool uDots;
  uniform bool uCel;
  uniform sampler2D uSceneDepth;
  uniform vec2 uNearFar;
  uniform float uLine;
  varying vec2 vUv;

  void main(){
    vec4 c=texture2D(uEdgeTex,vUv);
    bool turtle=c.b>3.5;
    bool pika=!turtle&&c.b>1.5;
    c.b-=turtle?4.:pika?2.:0.;
    bool nearPika=false,nearTurtle=false;
    float depthStep=0.;
    float litEdge=0.;
    float dc=abs(c.a);
    // The normal pass contains actors only. Keep their ink behind opaque
    // world surfaces, including when the camera crosses the arena boundary.
    if(dc>.005){
      float z=texture2D(uSceneDepth,vUv).r;
      float surface=uNearFar.x*uNearFar.y/mix(uNearFar.y,uNearFar.x,z);
      if(dc>surface+.015){
        gl_FragColor=vec4(0.);
        return;
      }
    }
    bool faceZone=c.a<0.;
    vec3 nc=normalize(c.rgb*2.-1.);

    // 4-neighbor cardinal cross:
    // - outerE: untouched 1px silhouette core + gentle anti-alias fringe
    // - innerZ: strictly ONE-SIDED behind-surface depth step (leaves foreground hands/feet clean!)
    // - innerN: strictly ONE-SIDED forward-difference normal crease (+x / -y only -> exact 1px!)
    float bgCard=0.,actCard=0.,maxBehindZ=0.,maxNDiff=0.,maxChin=0.;
    for(int j=-1;j<=1;j++){
      for(int i=-1;i<=1;i++){
        if((i==0&&j==0)||(i!=0&&j!=0))continue;
        vec4 s=texture2D(uEdgeTex,vUv+vec2(float(i),float(j))*uTexel);
        if(s.b>3.5){
          s.b-=4.;
          nearTurtle=true;
        }else if(s.b>1.5){
          s.b-=2.;
          nearPika=true;
          litEdge+=float(i)-float(j);
        }
        float ds=abs(s.a);
        if(ds>.005)actCard+=1.;
        else bgCard+=1.;
        if(dc>.005&&ds>.005){
          if(dc>ds){
            float gap=dc-ds;
            if(pika){
              // One distant dot spans a long stretch of a curved limb. A
              // surface that keeps falling away beyond it is no overlap.
              float beyond=abs(texture2D(uEdgeTex,vUv-vec2(float(i),float(j))*uTexel).a);
              if(beyond>.005)gap-=(1.-uLine)*max(0.,beyond-dc);
            }
            depthStep=max(depthStep,gap);
            float relZ=gap/max(.45,ds);
            maxBehindZ=max(maxBehindZ,relZ);
          }
          if((i==1&&j==0)||(i==0&&j==-1)){
            vec3 ns=normalize(s.rgb*2.-1.);
            float nd=1.-clamp(dot(nc,ns),-1.,1.);
            maxNDiff=max(maxNDiff,nd);
          }
          // Subtle 1px chin/jaw overhang fold right below the face
          if(j==-1&&i==0){
            vec3 ns=normalize(s.rgb*2.-1.);
            float downTurn=clamp(-nc.y,0.,1.)*clamp(ns.y-nc.y+.20,0.,1.5);
            maxChin=max(maxChin,downTurn);
          }
        }
      }
    }

    // Crisp 1px actor-side contour core + delicate outside anti-alias fringe (preserved!)
    float outerE=0.;
    if(dc>.005){
      outerE=bgCard>0.?mix(.78,1.,clamp((bgCard-1.)*.35,0.,1.)):0.;
    }else if(actCard>0.){
      outerE=clamp(.22+.14*actCard,0.,.54);
    }

    if(pika)maxNDiff*=mix(.72,1.,uLine);
    // Whisper-thin 1px internal lines (hands on chest, foot-thigh joints, chin fold)
    float innerZ=smoothstep(.008,.025,maxBehindZ);
    float innerN=smoothstep(.26,.64,maxNDiff);
    float chinE=smoothstep(.22,.54,maxChin)*.74;

    float innerE=faceZone?0.:max(max(innerZ,innerN),chinE);
    if(uDots && pika && !faceZone){
      // On the far side of each paw the gap to the chest can be less
      // than one depth step. Keep that side of the line continuous.
      innerE=max(innerE,smoothstep(.004,.017,maxBehindZ));
    }
    float actorMask=dc>.005?1.:0.;
    // For the pixel pass keep *one* exterior pixel and a hard interior seam.
    // Pack edge orientation into alpha without changing the smooth mask.
    float tag=pika?1.:dc<.005&&nearPika?(litEdge>0.?.66:.33):0.;
    if(uDots && turtle){
      // The sheet draws on the far side of a seven-dot depth jump.
      // 178 source dots correspond to the rig's 3.986 world units.
      innerE=nearPika?1.:step(7.*3.986/178.,depthStep);
      tag=btBody;
    }else if(uDots && dc<.005 && nearTurtle && !nearPika)tag=btOuter;
    if(uCel && dc>.005 && (pika||turtle)){
      // Only ink the far side of overlaps. Suppress little ripples on the
      // skinned surface, retaining the chin, elbow and shell boundaries.
      float gap=turtle?.138:mix(.088,.054,uLine);
      innerE=faceZone?0.:max(smoothstep(gap*.65,gap,depthStep),
        maxNDiff>.70&&depthStep>gap*.28?.65:0.);
    }
    // A gap in the ordered dots is not an exterior ink edge. Preserve the
    // small player's outline and the normal seams farther out on the shell.
    if(uProtectHero&&!pika&&!nearPika&&(turtle||nearTurtle)&&
       length(gl_FragCoord.xy-uWindow.xy)<uWindow.z+1.){
      if(!turtle){gl_FragColor=vec4(0.);return;}
      outerE=0.;
    }
    gl_FragColor=vec4(outerE,innerE,actorMask,tag);
  }`;

// Pass B: Preserved soft-brushed outer contour + crisp 1px thin internal separation lines.
const compositeFragment=`
  ${spriteInkGLSL}
  ${blastoiseInkGLSL}
  ${shellTags}
  uniform sampler2D uColorTex,uDepth;
  uniform vec2 uPlanes;
  uniform float uGlow;
  uniform sampler2D uMaskTex;
  uniform vec2 uTexel;
  uniform bool uToon;
  uniform bool uDots;
  uniform bool uCel;
  uniform float uExposure;
  ${handheldGLSL}
  varying vec2 vUv;

  ${paletteLookGLSL}
  ${airGLSL}
  uniform vec2 uRimDir;
  uniform float uBacklit;
  // 1 beside the lens, 0 far away. A line is never thinner than one dot, so
  // a small hero lets part of the paint behind the ink show through.
  uniform float uLine;

  float distanceAt(vec2 st){
    return uPlanes.x*uPlanes.y/mix(uPlanes.y,uPlanes.x,texture2D(uDepth,st).r);
  }
  // Only visible emitters can scatter. Disallow HUD paint near the lens and
  // reject taps behind the surface under this pixel, even around thin ears.
  vec3 scatter(vec2 st,float here){
    vec4 e=texture2D(uColorTex,st);
    if(abs(e.a-.5)>.003&&abs(e.a-.36)>.003)return vec3(0.);
    float z=distanceAt(st);
    if(z<.28||z>here+.24)return vec3(0.);
    float power=smoothstep(.54,.99,max(max(e.g,e.r),.89*e.b));
    return power*e.rgb*e.rgb*(uDots?.53:1.);
  }
  vec3 aura(vec2 st,float here){
    if(uGlow==0.)return vec3(0.);
    vec2 s=uTexel*max(1.,floor(.005/uTexel.y));
    vec3 light=vec3(0.);
    mat2 turn=mat2(1.);
    for(int i=0;i<4;i++){
      light+=scatter(st+s*(turn*vec2(1.,0.)),here)*.052;
      light+=scatter(st+s*(turn*vec2(2.,1.)),here)*.041;
      light+=scatter(st+s*(turn*vec2(1.,3.)),here)*.028;
      light+=scatter(st+s*(turn*vec2(5.,-1.)),here)*.017;
      turn=turn*mat2(0.,1.,-1.,0.);
    }
    return light*uGlow;
  }

  bool covered(vec2 st){return texture2D(uMaskTex,st).b>.5;}

  // One dot of light on the side of the silhouette that faces the key. A
  // lens looking away from the eclipse gets a thin cold edge from the sky.
  vec3 rimDot(vec3 col,float body){
    vec2 to=mix(vec2(0.,1.),uRimDir,smoothstep(.12,.5,uBacklit));
    vec2 axis=abs(to.x)>abs(to.y)*.42?vec2(sign(to.x),0.):vec2(0.);
    vec2 lift=abs(to.y)>abs(to.x)*.42?vec2(0.,sign(to.y)):vec2(0.);
    bool open=(axis.x!=0.&&!covered(vUv+axis*uTexel))||(lift.y!=0.&&!covered(vUv+lift*uTexel));
    if(!open)return col;
    vec3 lit=mix(vec3(.60,.73,.88),vec3(1.,.80,.47),smoothstep(.15,.5,uBacklit));
    return mix(col,max(col,lit),body*mix(.34,.92,uBacklit));
  }

  // Walk the mirrored ray through the depth buffer. Slate has no geometry
  // of its own below the horizon, so a miss simply shows the pale air.
  vec3 mirror(vec3 p,vec3 eyeRay,float wet){
    float ripple=strata(p.xz*vec2(3.1,3.7)+uClock*.16)-.5;
    vec3 ray=normalize(reflect(eyeRay,normalize(vec3(ripple*.022,1.,ripple*.03))));
    vec3 seen=airColor(ray)*.62;
    vec4 far=uProject*vec4(p+ray*100.,1.);
    vec2 sky=far.xy/far.w*.5+.5;
    if(far.w>0.&&sky.x>0.&&sky.x<1.&&sky.y<1.&&texture2D(uDepth,sky).r>.99999)seen=texture2D(uColorTex,sky).rgb;
    float t=.10,last=0.;
    for(int i=0;i<26;i++){
      vec4 q=uProject*vec4(p+ray*t,1.);
      if(q.w<=0.)break;
      vec2 st=q.xy/q.w*.5+.5;
      if(st.x<0.||st.x>1.||st.y<0.||st.y>1.)break;
      float gap=q.w-distanceAt(st);
      if(gap>.015&&gap<.25+(t-last)*1.4){
        vec4 hit=texture2D(uColorTex,st);
        if(hit.a>.93||hit.a<.55)seen=hit.rgb;
        break;
      }
      last=t;
      t*=1.255;
    }
    return seen;
  }

  // Carved edges for the galleries: a dark dot behind each nearer stone and
  // a warm or pale dot along the stone that catches the light.
  vec3 carve(vec3 col,float here,float air){
    vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
    float l=distanceAt(vUv-dx),r=distanceAt(vUv+dx),u=distanceAt(vUv+dy),d=distanceAt(vUv-dy);
    float nearest=min(min(l,r),min(u,d));
    if(here-nearest>.045*here&&nearest>9.)return col*mix(.50,1.,air);
    vec2 to=uBacklit>.3?uRimDir:vec2(.3,1.);
    float side=to.x>0.?r:l;
    bool lit=side-here>.05*here||(u-here>.05*here&&to.y>.2);
    if(lit)col+=mix(vec3(.10,.125,.16),vec3(.52,.31,.13),smoothstep(.3,.8,uBacklit))*(1.-air);
    return col;
  }

  vec3 finish(vec3 col,bool fighter,float spread){
    if(!uHandheld)return clamp(col,0.,1.);
    vec2 grid=floor(vUv/uTexel);
    // Plain shading has no ink steps; the sheet colours would turn its soft
    // yellow shade into skin.
    if(fighter)return uToon?swatch(uActorLut,col,0.,grid):clamp(col,0.,1.);
    return swatch(uCourtLut,col,spread,grid);
  }

  void main(){
    vec4 base=texture2D(uColorTex,vUv);
    vec3 col=base.rgb;
    float z=texture2D(uDepth,vUv).r;
    float here=uPlanes.x*uPlanes.y/mix(uPlanes.y,uPlanes.x,z);
    vec3 bloom=aura(vUv,here);
    vec3 haze=texture2D(uGlowTex,vUv).rgb;
    if(abs(base.a-.36)<.003){
      gl_FragColor=vec4(finish(col+.12*bloom+.35*haze,false,.02),1.);
      return;
    }
    if(abs(base.a-.5)<.003){
      vec3 graded=mix(fxInk(col),col,uDots?.12:.68);
      gl_FragColor=vec4(graded+.14*bloom+.10*haze,1.);
      return;
    }
    bool open=z>.99999,fighter=base.a>.9965,slate=base.a<.93;
    vec3 p=placeAt(vUv,z),ray=normalize(p-uEye);
    float air=open?0.:mistTo(p);

    if(!fighter&&!open&&base.a>.965)col=carve(col,here,clamp(here/70.,0.,1.));
    if(slate){
      float wet=clamp((.92-base.a)/.30,0.,1.);
      float graze=pow(1.-clamp(-ray.y,0.,1.),2.4);
      if(wet>.02)col=mix(col,mirror(p,ray,wet)*vec3(.80,.86,.95),wet*(.16+.66*graze));
    }

    bool drawn=false;
    if(uToon){
      vec4 mC=texture2D(uMaskTex,vUv);
      if(uDots&&mC.a>.1){
        fighter=true;
        if(abs(mC.a-btOuter)<.01){
          col=bt_ink;
          drawn=true;
        }else if(abs(mC.a-btBody)<.01){
          if(uCel&&mC.r>.7){
            // Weight the lower contour while keeping the lit side one dot.
            bool lower=texture2D(uMaskTex,vUv-vec2(0.,uTexel.y)).b<.5;
            if(lower)col=blastoiseLine(col);
            else col=rimDot(col,1.);
          }else if(mC.g>.5)col=blastoiseLine(col);
        }else if(mC.a<.85){
          col=mix(col,!uCel&&mC.a>.5 ? ink_warm : ink_ink,mix(.62,1.,uLine));
          fighter=uLine>.99;
          drawn=true;
        }else if(mC.r>.7 && col.g>.28 && col.b<.68){
          // A dark second pixel on the underside, a fine ochre rim on top.
          // Pick the lit side from the silhouette, not the mesh triangles.
          vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
          bool below=texture2D(uMaskTex,vUv-dy).b<.5;
          bool right=texture2D(uMaskTex,vUv+dx).b<.5;
          vec3 edge=below?ink_warm:right?ink_bark:(uCel?ink_amber:ink_ochre);
          edge=mix(below?mix(col,ink_umber,.55):col,edge,uLine);
          vec3 lit=rimDot(col,mix(.45,1.,uLine));
          col=below||all(equal(lit,col))?edge:lit;
        }else if(mC.g>.33 && col.g>.28 && col.b<.68){
          // A shallow crease needs a second sample. Ignore isolated normal noise.
          vec2 dx=vec2(uTexel.x,0.),dy=vec2(0.,uTexel.y);
          float side=max(texture2D(uMaskTex,vUv+dx).g,texture2D(uMaskTex,vUv-dx).g);
          float vert=max(texture2D(uMaskTex,vUv+dy).g,texture2D(uMaskTex,vUv-dy).g);
          if(mC.g>.85 || max(side,vert)>.26)
            col=mix(mC.g>.54?ink_umber:ink_amber,mC.g>.80?ink_dark:mC.g>.54?ink_seam:ink_ochre,uLine);
        }
      }else{
        vec4 mL=texture2D(uMaskTex,vUv+vec2(-uTexel.x,0.));
        vec4 mR=texture2D(uMaskTex,vUv+vec2( uTexel.x,0.));
        vec4 mU=texture2D(uMaskTex,vUv+vec2(0., uTexel.y));
        vec4 mD=texture2D(uMaskTex,vUv+vec2(0.,-uTexel.y));

        // Outer silhouette: preserved tight 5-tap brush feather
        float outerB=mC.r*.68+(mL.r+mR.r+mU.r+mD.r)*.08;

        // Sample nearest actor surface hue so edge ink matches Pikachu warm brown vs Blastoise deep slate
        vec3 actorSum=vec3(0.);
        float actorW=0.;
        if(mC.b>.5){actorSum+=col*2.;actorW+=2.;}
        if(mL.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2(-uTexel.x,0.)).rgb;actorW+=1.;}
        if(mR.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2( uTexel.x,0.)).rgb;actorW+=1.;}
        if(mU.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2(0., uTexel.y)).rgb;actorW+=1.;}
        if(mD.b>.5){actorSum+=texture2D(uColorTex,vUv+vec2(0.,-uTexel.y)).rgb;actorW+=1.;}

        // Protect crisp dark eyes & bright eye glints from inner-line smudge
        float lumC=dot(col,vec3(.299,.587,.114));
        float eyeProtect=smoothstep(.14,.28,lumC)*(1.-smoothstep(.88,.95,min(col.r,min(col.g,col.b))));

        float softOuter=max(mC.r*.92,outerB);
        // Zero 5-tap blur widening on internal lines -> keeps hands & foot-thigh joints razor-thin 1px!
        float softInner=mC.g*mC.b*eyeProtect*(1.-clamp(softOuter*1.35,0.,1.));

        // Preserved rich outer ink (.92) + delicate subtle internal ink (.46)
        float inkW=clamp(softOuter*.92+softInner*.46,0.,.93);

        if(inkW>.02&&actorW>.001){
          vec3 surf=actorSum/actorW;
          float warm=clamp((surf.r-surf.b)*2.2+.38,0.,1.);
          vec3 warmInk=mix(surf*vec3(.34,.16,.05),vec3(.20,.09,.035),.55);
          vec3 coolInk=mix(surf*vec3(.22,.28,.40),vec3(.075,.11,.185),.58);
          vec3 inkCol=mix(coolInk,warmInk,warm);

          // Delicate warmer ochre-brown for thin internal hand/ankle/chin lines
          float isInner=clamp(softInner-softOuter*.65,0.,1.);
          vec3 thinWarm=mix(surf*vec3(.52,.27,.075),vec3(.36,.18,.055),.36);
          vec3 thinCool=mix(surf*vec3(.36,.42,.54),vec3(.14,.18,.28),.36);
          inkCol=mix(inkCol,mix(thinCool,thinWarm,warm),isInner*.72);

          col=mix(col,inkCol,inkW);
          drawn=inkW>.5;
        }
      }
    }

    if(!drawn){
      col=mix(col,airColor(ray),air*(fighter?.32:slate?1.:.30));
      float shaft=texture2D(uBeamTex,vUv).r*uBeam;
      float depth=open?.62:1.-exp(-here*(fighter?.026:.055));
      col+=vec3(.66,.40,.19)*smoothstep(.05,.62,shaft)*depth;
    }
    col+=bloom*(fighter?.62:1.)+haze*(fighter?.20:.62)*(drawn?.3:1.);
    if(!fighter){
      vec2 corners=2.*vUv-1.;
      col*=uExposure*(1.-.34*smoothstep(.42,1.9,dot(corners,corners)));
    }
    gl_FragColor=vec4(finish(col,fighter,open?.013:.010),1.);
  }`;

// The dot grid rarely divides the window evenly. Blend only the one screen
// pixel on each seam, so every dot keeps the same width.
const enlargeFragment=`
  uniform sampler2D uPicture;
  uniform vec2 uGrid,uScreen;
  uniform bool uCrisp;
  varying vec2 vUv;
  void main(){
    vec2 st=vUv;
    if(uCrisp){
      vec2 p=vUv*uGrid,cell=floor(p),off=p-cell-.5,per=max(vec2(1.),uScreen/uGrid);
      vec2 flat2=.5-.5/per;
      st=(cell+.5+(off-clamp(off,-flat2,flat2))*per)/uGrid;
    }
    gl_FragColor=vec4(texture2D(uPicture,st).rgb,1.);
  }`;

// Character cel-shading GLSL palettes (2D 정본 Pikachu & Blastoise colors, crisp facial features)
const pikachuPaletteGLSL=`
  ${spriteLightGLSL}
  uniform bool uSpriteInk;
  // Crisp Pikachu eyes, eye catchlights, inverted-triangle nose, and 'w' smile anchored in
  // bind-pose local coordinates so they stay crisp on the logical screen and track all 33+ animations.
  vec3 pikachuFaceDetail(vec3 c,vec3 bp,float pxW,out bool hit,out bool cleanYellow){
    hit=false;
    cleanYellow=false;
    if(bp.z<.045||bp.y<.505||bp.y>.662||abs(bp.x)>.150)return vec3(0.);
    if(c.r>.70&&c.r>c.g*1.75&&c.g<.48)return vec3(0.);
    float lum=dot(c,vec3(.299,.587,.114));
    float ax=abs(bp.x);

    // The stretched painted pupils are replaced in bind space in all three modes.
    vec2 e=vec2(ax-.104,bp.y-.606);
    if(length(e)<.052&&bp.z>.05){
      cleanYellow=true;
      float h=uFace.y,bank=uFace.z;
      float lid=.035*h+bank*(.5*e.x-.012)+.006*(1.-h);
      float line=.006*(1.-h)+.52*bank*e.x-.006*pow(abs(e.x)/.034,2.);
      if(h<.28){
        hit=abs(e.x)<.035&&abs(e.y-line)<max(.005,pxW*.48);
        return vec3(.13,.058,.04);
      }
      if(length(e)<.035&&e.y<lid&&e.y>-.036*h){
        hit=true;
        vec2 shine=e-vec2(-.010,min(.014,lid-.010));
        if(length(shine)<max(.010,pxW*.48))return vec3(1.,.985,.96);
        return mix(vec3(.068,.04,.043),vec3(.32,.135,.045),smoothstep(.011,.037,-e.y));
      }
      return vec3(0.);
    }

    // 2. Crisp little inverted-triangle nose (centered at x=0, y=0.573)
    if(ax<.028&&bp.y>.558&&bp.y<.588&&bp.z>.115){
      float nDy=max(0.,max(.568-bp.y,bp.y-.5775));
      float nHW=mix(.0035,.015,clamp((bp.y-.5675)/.010,0.,1.));
      float nD=length(vec2(max(0.,ax-nHW),nDy));
      if(nD<max(.0020,pxW*.46)||(nD<.006&&lum<.46)){
        hit=true;
        return vec3(.095,.055,.048);
      }
      cleanYellow=true;
    }

    // 3. Crisp cute 'w' smile mouth (anchored to the muzzle)
    if(ax<.068&&bp.y>.505&&bp.y<.551&&bp.z>.105){
      float ang=min(ax,.058)/.058*4.55;
      float yM=.531+.007*cos(ang)-.004*uFace.z;
      float width=.037*uFace.x;
      if(ax<width&&length(vec2(ax,(bp.y-.529)*1.95))<width){
        hit=true;
        return bp.y<.522?vec3(.82,.26,.25):vec3(.28,.067,.063);
      }
      float slope=-.549*sin(ang);
      float dCurve=abs(bp.y-yM)/sqrt(1.+slope*slope);
      float dEnd=max(0.,ax-.058);
      float mD=length(vec2(dCurve,dEnd));
      if(mD<max(.0026,pxW*.44)){
        hit=true;
        return vec3(.145,.068,.042);
      }
      cleanYellow=true;
    }
    return vec3(0.);
  }

  vec3 charPalette(vec3 c,float key,vec3 bp,float pxW){
    bool faceHit=false,cleanYellow=false;
    vec3 faceCol=pikachuFaceDetail(c,bp,pxW,faceHit,cleanYellow);
    vec3 result=vec3(.942,.782,.180);
    if(uSpriteInk||uCel){
      // The scan has unequal painted eye rims. Keep a single outline and
      // catchlight on each side instead of sampling a second, offset pupil.
      vec2 eye=vec2(abs(bp.x)-.104,bp.y-.606);
      bool cheek=c.r>.70 && c.g<.48 && c.r>1.75*c.g;
      if(bp.z>.018 && length(eye)<.070 && !cheek){
        cleanYellow=true;
      }
      result=spriteFill(c,key,cleanYellow);
      if(faceHit)result=faceCol.r>.9?ink_white:faceCol.r>.65?ink_blush:ink_ink;
      // Small painted accents follow the skin. Do not put a round, moving
      // highlight on every limb, the back and the muzzle.
      else if(all(equal(result,ink_yellow))){
        if(bp.y>.68 && bp.y<.81 && abs(bp.x)<.15 && bp.z>-.065){
          vec2 patchUV=vec2(bp.x+.052,bp.y-.746-.21*(bp.x+.052));
          float band=abs(patchUV.x)/.070+abs(patchUV.y)/.026;
          if(band<1.0)result=band<.46?ink_shine:ink_light;
        }else if((bp.z<-.37 || bp.y>.795) && key>.70){
          result=key>.812?ink_shine:ink_light;
        }
      }else if(cheek && bp.y>.55 && key>.34)result=ink_blush;
    }else if(faceHit)result=faceCol;
    else if(!cleanYellow&&c.b>.72&&c.g>.72&&c.r>.72)result=vec3(.955,.945,.900);
    else if(!cleanYellow&&c.r<.28&&c.g<.24&&c.b<.24)result=vec3(.110,.075,.067);
    else if(!cleanYellow&&c.g<.52&&c.r<.72)result=key<.06?vec3(.325,.148,.062):vec3(.445,.210,.078);
    else if(c.r>c.g*1.75&&c.g<.48)result=key<.04?vec3(.650,.105,.082):vec3(.825,.185,.118);
    else if(key<-.42)result=vec3(.715,.368,.075);
    else if(key<-.12)result=vec3(.838,.525,.094);
    else if(key<.20)result=vec3(.910,.672,.130);
    else if(key>.84)result=vec3(.972,.888,.425);
    return result;
  }`;

const blastoisePaletteGLSL=`
  ${blastoiseFillGLSL}
  vec3 pikachuFaceDetail(vec3 c,vec3 bp,float pxW,out bool hit,out bool cleanYellow){
    hit=false;cleanYellow=false;return vec3(0.);
  }
  vec3 charPalette(vec3 c,float key,vec3 bp,float pxW){
    if(c.r<.22&&c.g<.22&&c.b<.25)return vec3(.095,.125,.185);
    if(c.r>c.b+.14&&c.r-c.g>.11&&c.g<c.r*.78&&c.r<.74){
      if(key<-.36)return vec3(.230,.160,.130);
      if(key<-.04)return vec3(.340,.230,.165);
      if(key<.28)return vec3(.460,.305,.200);
      return vec3(.585,.408,.275);
    }
    if(c.r>c.b+.06&&c.r>=.30&&c.g>=.24){
      if(key<-.36)return vec3(.600,.490,.345);
      if(key<-.02)return vec3(.740,.635,.465);
      if(key<.74)return vec3(.845,.745,.545);
      return vec3(.915,.815,.615);
    }
    if(c.b>c.r+.06){
      if(key<-.45)return vec3(.195,.285,.435);
      if(key<-.14)return vec3(.275,.380,.540);
      if(key<.16)return vec3(.360,.495,.675);
      if(key<.76)return vec3(.445,.590,.750);
      return vec3(.575,.700,.810);
    }
    if((c.r+c.g+c.b)/3.>.68){
      if(key<-.18)return vec3(.600,.645,.655);
      if(key<.48)return vec3(.755,.790,.770);
      return vec3(.895,.875,.790);
    }
    if(key<-.30)return vec3(.155,.200,.295);
    if(key<.05)return vec3(.300,.335,.370);
    if(key<.45)return vec3(.470,.515,.540);
    return vec3(.615,.660,.670);
  }`;

export function createWorld3D(scene,renderer,style,calm=false){
  const light=battleLight(calm);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  // One shared uniform switches the shading, not the actors or camera.
  const cel={value:false};
  const sight={...heroWindow(),uProtectHero:{value:false},uHeroDepth:{value:null}};
  let playerRoot,playerMesh,heroRT;
  const depthOnly=new T.MeshDepthMaterial({colorWrite:false});

  // Pale backlight, cool open shadows and a faint bronze bounce.
  const sun=new T.DirectionalLight(0xfde2bb,1.46);
  sun.position.copy(WORLD_SUN_POS);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.camera.near=2;
  sun.shadow.camera.far=48;
  const d=14.5;
  sun.shadow.camera.left=-d;
  sun.shadow.camera.right=d;
  sun.shadow.camera.top=d;
  sun.shadow.camera.bottom=-d;
  sun.shadow.bias=-.00045;
  sun.shadow.normalBias=.038;
  sun.shadow.radius=2.2;
  scene.add(sun);
  scene.add(sun.target);

  const hemi=new T.HemisphereLight(0x929fd6,0x47343a,.52);
  scene.add(hemi);

  const rim=new T.DirectionalLight(0x92b4eb,.34);
  rim.position.set(10,6,-11);
  scene.add(rim);

  // 2. Shared 3D character material with shadow reception and silhouette protection.
  function createCharacterMaterial(kind,map){
    const mat=new T.MeshLambertMaterial({map});
    const extra={
      ...light.uniforms,
      ...sight,
      uSunDir:{value:WORLD_SUN_DIR.clone()},
      uGiant:{value:false},
      uFace:{value:new T.Vector4(0,1,0,0)},uStream:{value:0},
      uToon:{value:true},
      uSpriteInk:{value:false},
      uCel:cel,
      uCharge:{value:0},
      uBoost:{value:0},
      uSteel:{value:-1},
      uRetract:{value:0},
      uFade:{value:0},
    };
    mat.userData.extra=extra;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,extra);
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>',`#include <common>
          varying vec3 vLitPoint;
          varying vec3 vWorldNormal3D;
          varying vec3 vViewNormal3D;
          varying vec3 vLocalPos3D;
          varying vec3 vBindPos3D;
          ${kind==='blastoise'?'attribute float throat; varying float vThroat; attribute vec3 shellDirection; varying vec3 vShellDirection;':''}`)
        .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
          vLitPoint=(modelMatrix*vec4(transformed,1.)).xyz;
          vWorldNormal3D=normalize(mat3(modelMatrix)*objectNormal);
          vViewNormal3D=normalize(transformedNormal);
          vLocalPos3D=transformed;
          vBindPos3D=position;
          ${kind==='blastoise'?'vThroat=throat; vShellDirection=shellDirection;':''}`);
      shader.fragmentShader=shader.fragmentShader
        // The sheet baker samples the unfiltered paint at 3x. A finer mip
        // retains the one-dot pupils, wrist lines and plastron grooves.
        .replace('#include <map_fragment>',kind==='blastoise'?`
          #ifdef USE_MAP
            diffuseColor*=texture2D(map,vMapUv,uCel||(uToon&&uSpriteInk)?-1.25:0.);
          #endif`:'#include <map_fragment>')
        .replace('#include <common>',`#include <common>
          varying vec3 vWorldNormal3D;
          varying vec3 vViewNormal3D;
          varying vec3 vLocalPos3D;
          varying vec3 vBindPos3D;
          varying vec3 vLitPoint;
          ${radianceGLSL}
          uniform vec3 uSunDir;
          uniform bool uToon;
          uniform bool uCel;
          uniform float uCharge,uBoost,uSteel,uFade;
          uniform bool uGiant;
          uniform vec4 uFace;
          uniform float uStream;
          ${heroSight}
          ${kind==='blastoise'?blastoisePaletteGLSL+shellShader+bossFaceGLSL:pikachuPaletteGLSL}`)
        .replace('#include <opaque_fragment>',`
          ${kind==='blastoise'?'if(blocksHero())discard;':''}
          // Defeat burning-ember dissolution from top down
          float ember=0.;
          if(uFade>0.){
            vec2 tx=floor(gl_FragCoord.xy*.5);
            float grain=fract(sin(dot(tx,vec2(12.9898,78.233)))*43758.5453);
            float left=clamp(1.-vLocalPos3D.y,0.,1.)+.34*grain-1.36*uFade;
            if(left<0.)discard;
            ember=1.-smoothstep(0.,.10,left);
          }

          vec3 rawAlbedo=sRGBTransferOETF(vec4(diffuseColor.rgb,1.)).rgb;
          if(uGiant && rawAlbedo.r>rawAlbedo.b+.032 && rawAlbedo.r<.41)
            rawAlbedo=rawAlbedo*vec3(1.84,1.46,1.3)+vec3(.008,.024,.034);
          vec3 wn=normalize(vWorldNormal3D);
          vec3 vn=normalize(vViewNormal3D);
          float shMask=1.;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            DirectionalLightShadow dl0=directionalLightShadows[0];
            shMask=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
          #endif
          float sh=mix(.58,1.,shMask);
          float ndl=dot(wn,uSunDir);
          float fill=dot(vn,normalize(vec3(-.22,.42,.88)));
          float key=(.62*ndl+.30*fill)*sh-.06;
          float pxW=clamp(.5*(fwidth(vBindPos3D.x)+fwidth(vBindPos3D.y)),.001,.022);

          vec3 col;
          if(uToon){
            if(uCel){
              ${kind==='pikachu'?`
              // A broad two-tone shadow and small painted accents. Use
              // vertical light in world space so orbiting won't relight the face.
              float painted=.82*wn.y-.16*vn.x+.17*vn.z;
              col=charPalette(rawAlbedo,painted,vBindPos3D,pxW);
              if(all(equal(col,ink_gold)))col=ink_yellow;
              if(all(equal(col,ink_umber)))col=ink_amber;
              if(all(equal(col,ink_ochre)))col=ink_bark;
              if(all(equal(col,ink_cheekShade)))col=ink_cheek;
              `:`
              // Keep the painted folds, belly plates and blue skin on
              // separate ramps. Broad shadows replace round limb highlights.
              vec3 painted=vec3(.16*vn.x,.27+.38*wn.y,.18+.10*vn.z);
              col=blastoiseFill(rawAlbedo,painted);
              if(all(equal(col,bt_mid)))col=wn.y<-.25?bt_shade:bt_skin;
              else if(all(equal(col,bt_sky))&&wn.y<.82)col=bt_skin;
              else if(all(equal(col,bt_deepBlue)))col=bt_shade;
              else if(all(equal(col,bt_ochre))&&wn.y<.7)col=bt_shell;
              else if(all(equal(col,bt_sand)))col=bt_tan;
              else if(all(equal(col,bt_cream)))col=bt_belly;
              `}
            }else if(uSpriteInk){
              ${kind==='pikachu'?'col=charPalette(rawAlbedo,spriteLight(vn),vBindPos3D,pxW);':
                'col=blastoiseFill(rawAlbedo,vn);'}
            }else col=charPalette(rawAlbedo,key,vBindPos3D,pxW);
          }else{
            float rimL=pow(1.-max(0.,vn.z),2.6)*.12;
            float spec=pow(max(0.,key+.15),18.)*.05;
            col=clamp(rawAlbedo*(.64+.32*key)*sh+vec3(.92,.95,.98)*(rimL+spec),0.,1.);
            bool fHit=false,fClean=false;
            vec3 fCol=pikachuFaceDetail(rawAlbedo,vBindPos3D,pxW,fHit,fClean);
            if(fClean)col=vec3(.99,.79,.16)*(.75+.23*key);
            if(fHit)col=fCol;
          }

          ${kind==='blastoise'?'col=expressiveFace(col,vBindPos3D,pxW,key); col=shadeSockets(col,uCel||(uToon&&uSpriteInk));':''}

          // Preserve the painted material steps, then shade on deformed
          // world normals. Tiny dark facial features never pick up the rim.
          float facing=dot(wn,normalize(cameraPosition-vLitPoint));
          float sideKey=smoothstep(-.33,.54,ndl)*shMask;
          float skyFill=smoothstep(-.84,.55,wn.y);
          float keyLight=.68*sideKey+.32*skyFill;
          if(uToon)keyLight=floor(keyLight*3.+.45)/3.;
${kind==='blastoise'?`
          // A heavy body sits in the dark from the knees down. The belly and
          // the underside of the arms turn away from the only open light.
          float mass=smoothstep(-.35,uGiant?4.6:2.3,vLitPoint.y+.55*wn.y);
          mass=uToon?floor(mass*4.+.5)/4.:mass;`:'const float mass=1.;'}
          vec3 ambient=mix(${kind==='pikachu'?'vec3(.93,.84,.70)':'vec3(.71,.685,.75)'},vec3(1.03,.97,.89),keyLight)*mix(vec3(.60,.60,.72),vec3(1.),mass);
          vec3 bounce=courtLight(vLitPoint,wn);
          float rimPower=pow(1.-clamp(facing,0.,1.),2.);
          vec3 edgeLight=mix(vec3(.32,.55,.9),vec3(1.,.75,.38),sideKey);
          float skin=smoothstep(.14,.44,max(col.r,max(col.g,col.b)));
          float grazing=uToon?step(.26,rimPower)*.6:rimPower;
          float fire=fireLight(vLitPoint);
          col=col*ambient+skin*(vec3(.045,.039,.045)+edgeLight*grazing*(.17+.38*sideKey)
            +bounce*(.69+.53*rimPower)+fire*vec3(.56,.21,.054));
          ${kind==='pikachu'?'if(uProtectHero)col+=skin*vec3(.115,.084,.014)*(1.-.55*keyLight);':''}
          // Iron Defense animated steel glint on Blastoise brown shell scutes!
          float glint=0.;
          bool scute=rawAlbedo.r<.74&&rawAlbedo.r-rawAlbedo.g>.11&&rawAlbedo.g<rawAlbedo.r*.78&&rawAlbedo.r>rawAlbedo.b+.14;
          ${kind==='blastoise'?'if(uCel||(uToon&&uSpriteInk))scute=brownScute(col);':''}
          if(uSteel>=0.&&scute){
            float band=abs(vLocalPos3D.x+.65*vLocalPos3D.y-(mod(uSteel,1.05)*1.8-.85));
            glint=band<.055?.42:band<.14?.17:0.;
            col=vec3(.74,.96,1.10)*col.r+vec3(.02,.05,.09)+glint;
          }

          // Powered-up Pikachu 3D Fresnel electric rim aura
          if(uBoost>0.){
            float f=pow(1.-max(0.,vn.z),2.1);
            col+=vec3(1.,.64,.075)*f*uBoost*.65;
          }

          col=mix(col,vec3(.98,.80,.34),ember);
          col+=uCharge*mix(vec3(.074,.083,.18),vec3(.18,.099,.009),uBoost);
          gl_FragColor=vec4(clamp(col,0.,1.),1.);`)
        .replace('#include <colorspace_fragment>','');
    };
    mat.customProgramCacheKey=()=>'poketsoul-char3d-'+kind;
    return mat;
  }

  // 3. Edge-Data G-Buffer & Soft Brushed Ink Post-Process Pipeline
  const edgeMatCache=new Map();
  function getEdgeMaterial(strength,kind){
    const key=strength.toFixed(2)+'_'+kind;
    if(!edgeMatCache.has(key)){
      edgeMatCache.set(key,new T.ShaderMaterial({
        uniforms:{
          ...sight,uEdgeStrength:{value:strength},
          uActor:{value:kind==='pikachu'?1:kind==='blastoise'?2:0},
        },
        vertexShader:edgeVertexShader,
        fragmentShader:edgeFragmentShader,
      }));
    }
    return edgeMatCache.get(key);
  }

  const outlined=[];
  function registerOutlined(object,strength=1,kind='generic'){
    outlined.push({object,strength,kind});
    if(kind==='pikachu'){
      playerRoot=object;
      playerMesh=object.getObjectByProperty('isSkinnedMesh',true);
    }
  }

  let rtW=320,rtH=180;
  const colorRT=new T.WebGLRenderTarget(rtW,rtH,{...nearest,depthBuffer:true});
  colorRT.depthTexture=new T.DepthTexture(rtW,rtH);
  const edgeRT=new T.WebGLRenderTarget(rtW,rtH,{...nearest,type:T.HalfFloatType,depthBuffer:true});
  const maskRT=new T.WebGLRenderTarget(rtW,rtH,{...nearest,depthBuffer:false});

  const line={value:1};
  const quadGeo=new T.PlaneGeometry(2,2);
  const quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1);

  const detectMat=new T.ShaderMaterial({
    uniforms:{uWindow:sight.uWindow,uProtectHero:sight.uProtectHero,
      uEdgeTex:{value:edgeRT.texture},uTexel:{value:new T.Vector2(1/rtW,1/rtH)},uDots:{value:true},
      uCel:cel,uSceneDepth:{value:colorRT.depthTexture},uNearFar:{value:new T.Vector2()},uLine:line},
    depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:edgeDetectFragment,
  });
  const detectScene=new T.Scene();
  detectScene.add(new T.Mesh(quadGeo,detectMat));

  const air=createAir(renderer);
  const compMat=new T.ShaderMaterial({
    uniforms:{
      ...air.uniforms,
      uCourtLut:{value:paletteTexture(courtColors)},uActorLut:{value:paletteTexture(actorColors,2.2)},
      uColorTex:{value:colorRT.texture},
      uDepth:{value:colorRT.depthTexture},uPlanes:detectMat.uniforms.uNearFar,
      uGlow:{value:0},
      uMaskTex:{value:maskRT.texture},
      uTexel:{value:new T.Vector2(1/rtW,1/rtH)},
      uToon:{value:true},
      uDots:{value:true},
      uHandheld:{value:true},uExposure:{value:.94},
      uCel:cel,uLine:line,
    },
    depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:compositeFragment,
  });
  const compScene=new T.Scene();
  compScene.add(new T.Mesh(quadGeo,compMat));
  // Finish on the dot grid first. The window only ever enlarges that picture.
  const pictureRT=new T.WebGLRenderTarget(rtW,rtH,{...linear,depthBuffer:false});
  const enlargeMat=new T.ShaderMaterial({
    uniforms:{uPicture:{value:pictureRT.texture},uGrid:{value:new T.Vector2(rtW,rtH)},
      uScreen:{value:new T.Vector2(1,1)},uCrisp:{value:true}},
    depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:enlargeFragment,
  });
  const enlargeScene=new T.Scene();
  enlargeScene.add(new T.Mesh(quadGeo,enlargeMat));

  const clearCol=new T.Color();
  const savedMats=[];

  function ensureSize(canvasW,canvasH){
    // Unified 3D resolution:
    // - 도트 ON: crisp HD-2D pixel grid across the ENTIRE 3D world (same grid as PixelFX)
    // - 도트 OFF: crisp native HD (up to 1080p)
    const aspect=canvasW/Math.max(1,canvasH);
    const targetH=style.dots
      ?dotHeight(style,aspect)
      :Math.min(900,Math.max(480,canvasH));
    const w=Math.max(1,Math.round(targetH*aspect));
    const h=Math.max(120,targetH);
    if(w!==rtW||h!==rtH){
      rtW=w;rtH=h;
      colorRT.setSize(w,h);
      edgeRT.setSize(w,h);
      maskRT.setSize(w,h);
      pictureRT.setSize(w,h);
      otherRT?.setSize(w,h);
      holdRT?.setSize(w,h);
      enlargeMat.uniforms.uGrid.value.set(w,h);
      detectMat.uniforms.uTexel.value.set(1/w,1/h);
      compMat.uniforms.uTexel.value.set(1/w,1/h);
    }
    const filt=style.dots?T.NearestFilter:T.LinearFilter;
    if(colorRT.texture.magFilter!==filt){
      colorRT.texture.minFilter=colorRT.texture.magFilter=filt;
      colorRT.texture.needsUpdate=true;
      maskRT.texture.minFilter=maskRT.texture.magFilter=filt;
      maskRT.texture.needsUpdate=true;
    }
  }

  // The second picture exists only at the opening. Use one shared set of
  // G-buffers and the usual dot resolve, so the seam cannot blur the actors.
  let otherRT=null,holdRT=null,versus=null;
  const enlargeQuad=enlargeScene.children[0];
  function render(camera,hasEffects=false,protect=false,split=null){
    if(!split){
      if(otherRT){
        otherRT.dispose();
        holdRT?.dispose();holdRT=null;
        versus.dispose();
        otherRT=versus=null;
      }
      drawView(camera,hasEffects,protect,pictureRT);
      renderer.setRenderTarget(null);
      renderer.render(enlargeScene,quadCam);
      return;
    }
    if(!otherRT){
      otherRT=new T.WebGLRenderTarget(rtW,rtH,{...linear,depthBuffer:false});
      versus=new T.ShaderMaterial({
        uniforms:{...enlargeMat.uniforms,uRight:{value:otherRT.texture},uLeft:{value:pictureRT.texture},uPeel:{value:0},uCut:{value:split.axis}},
        depthTest:false,depthWrite:false,vertexShader:enlargeMat.vertexShader,
        fragmentShader:enlargeFragment.replace('void main(){',`
          uniform sampler2D uRight,uLeft;
          uniform float uPeel;
          uniform vec3 uCut;
          void main(){`).replace('gl_FragColor=vec4(texture2D(uPicture,st).rgb,1.);',`
          vec2 uv=vUv-.5;
          float dist=dot(uv,uCut.xy)/length(uCut.xy/uScreen);
          vec2 move=normalize(uCut.xy)*uPeel;
          float gap=abs(dist)-dot(move,uCut.xy)/length(uCut.xy/uScreen);
          float d=abs(gap);
          vec2 tile=clamp(st-sign(dist)*move,0.,1.);
          vec3 color=gap<0.?texture2D(uPicture,st).rgb:
            (dist<0.?texture2D(uLeft,tile).rgb:texture2D(uRight,tile).rgb);
          float edge=clamp(.005*min(uScreen.x,uScreen.y),2.,5.);
          vec3 amber=mix(vec3(.87,.45,.17),vec3(1.,.91,.62),1.-smoothstep(.04,.62,length(uv)));
          float core=1.-smoothstep(.26*edge,.26*edge+1.,d);
          float stroke=1.-smoothstep(edge,edge+1.,d);
          color*=1.-uCut.z*.48*exp(-d/(6.*edge));
          color=mix(color,mix(vec3(.06,.042,.05),amber,core),uCut.z*stroke);
          gl_FragColor=vec4(color,1.);`)
      });
    }
    const separate=split.axis.z>.025;
    // Hold the last pair during the wipe. The third view is live, so no
    // frame needs to render three scenes, or read pixels back from the GPU.
    const peeling=split.peel>0;
    if(split.peel===0&&!holdRT)holdRT=otherRT.clone();
    versus.uniforms.uCut.value=split.axis;
    versus.uniforms.uLeft.value=(holdRT??pictureRT).texture;
    versus.uniforms.uPeel.value=peeling?(holdRT?.78*split.peel:1):0;
    if(peeling){
      drawView(camera,hasEffects,protect,pictureRT);
    }else{
      drawView(split.right,hasEffects,false,otherRT,separate?'pikachu':null);
      drawView(split.left,hasEffects,false,holdRT??pictureRT,separate?'blastoise':null);
    }
    renderer.setRenderTarget(null);
    enlargeQuad.material=versus;
    renderer.render(enlargeScene,quadCam);
    enlargeQuad.material=enlargeMat;
  }
  function drawView(camera,hasEffects,protect,target,exclude=null){
    compMat.uniforms.uGlow.value=hasEffects?(calm?.42:1.):0;
    const size=renderer.getSize(new T.Vector2());
    ensureSize(size.x,size.y);
    air.setSize(rtW,rtH);
    air.aim(camera,WORLD_SUN_DIR,light.uniforms.courtClock.value);
    enlargeMat.uniforms.uScreen.value.copy(size);
    enlargeMat.uniforms.uCrisp.value=!!style.dots;
    cel.value=!!(style.cel&&style.toon);
    detectMat.uniforms.uNearFar.value.set(camera.near,camera.far);
    const ink=cel.value||(style.dots&&style.spriteInk!==false);
    // Dots per world unit at the hero, who stands about one unit tall.
    const reach=playerRoot?camera.position.distanceTo(playerRoot.position):1;
    line.value=T.MathUtils.smoothstep(.5*rtH*camera.projectionMatrix.elements[5]/Math.max(.1,reach),36,62);

    // One extra skinned draw on possible overlap. World depth, shadows and FX
    // stay intact. The ink pass reads the same mask as the colour pass.
    sight.uProtectHero.value=!!(protect&&playerMesh&&playerRoot.visible);
    if(sight.uProtectHero.value){
      projectWindow(sight,playerRoot.position,camera,rtW,rtH);
      if(!heroRT){
        heroRT=new T.WebGLRenderTarget(rtW,rtH,{...nearest,depthBuffer:true});
        heroRT.depthTexture=new T.DepthTexture(rtW,rtH);
        sight.uHeroDepth.value=heroRT.depthTexture;
      }
      heroRT.setSize(rtW,rtH);
      const old=playerMesh.material,shadows=renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate=false;
      playerMesh.material=depthOnly;
      renderer.setRenderTarget(heroRT);
      renderer.clearDepth();
      renderer.render(playerRoot,camera);
      playerMesh.material=old;
      renderer.shadowMap.autoUpdate=shadows;
    }
    // 1. Main 3D world + 3D characters + PixelFX color pass
    const hidden=exclude&&outlined.find(entry=>entry.kind===exclude)?.object;
    const wasVisible=hidden?.visible;
    if(hidden)hidden.visible=false;
    renderer.setRenderTarget(colorRT);
    renderer.render(scene,camera);
    if(hidden)hidden.visible=wasVisible;

    // 2. Edge-Data G-Buffer pass (ONLY 3D actors: Pikachu, Blastoise, Scarecrow)
    if(style.toon&&outlined.length){
      const prevVis=[];
      for(const child of scene.children){
        prevVis.push(child.visible);
        child.visible=false;
      }
      savedMats.length=0;
      for(const entry of outlined){
        const obj=entry.object;
        if(obj===hidden)continue;
        // Restore root ancestor visibility if registered object was hidden by scene sweep
        let cur=obj;
        while(cur&&cur!==scene){cur.visible=true;cur=cur.parent;}
        if(obj.userData.activeVisible===false){obj.visible=false;continue;}
        obj.traverse(node=>{
          if(node.isMesh&&node.visible&&!node.userData.noEdge){
            savedMats.push([node,node.material]);
            node.material=getEdgeMaterial(entry.strength,entry.kind);
          }
        });
      }
      renderer.getClearColor(clearCol);
      const prevAlpha=renderer.getClearAlpha();
      const prevShadowAuto=renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate=false;
      renderer.setClearColor(0x000000,0);
      renderer.setRenderTarget(edgeRT);
      renderer.clear(true,true,false);
      renderer.render(scene,camera);

      // Restore all materials & scene visibility
      for(const [node,mat] of savedMats)node.material=mat;
      savedMats.length=0;
      for(let i=0;i<scene.children.length;i++)scene.children[i].visible=prevVis[i];
      renderer.setClearColor(clearCol,prevAlpha);
      renderer.shadowMap.autoUpdate=prevShadowAuto;

      // 3. Pass A: Detect outer silhouette + chin/hand normal creases + depth overlaps
      detectMat.uniforms.uDots.value=ink;
      renderer.setRenderTarget(maskRT);
      renderer.render(detectScene,quadCam);
    }

    // 4. Pass B: Soft painterly brushed colored-ink + balanced exposure composite to screen
    compMat.uniforms.uToon.value=style.toon;
    compMat.uniforms.uDots.value=ink;
    compMat.uniforms.uHandheld.value=style.dots;
    compMat.uniforms.uExposure.value=style.toon?.95:.90;
    air.render(colorRT);
    renderer.setRenderTarget(target);
    renderer.render(compScene,quadCam);
  }

  // Telescoping sleeves are separate instanced draws, but still part of
  // the boss for camera occlusion.
  function protectHero(material){
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,sight);
      shader.fragmentShader=heroSight+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        'if(blocksHero())discard;\n#include <opaque_fragment>');
    };
  }
  return {sun,hemi,rim,light,protectHero,height:()=>rtH,sunDir:WORLD_SUN_DIR,createCharacterMaterial,registerOutlined,render};
}
