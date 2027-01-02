import {groundImpact,phrase} from './pose-weight.js';
import {burstSeconds} from './beam-clash.js';
import {strikeAt,dropAt,skipAt} from './pump-motion.js';
import {cycloneYaw} from './iron.js';
// Live 3D ActionMeshV2 Blastoise renderer for PoketSoul (21 refined motions).
// Renders the 22K-tri, 192-bone Blastoise GLB with smooth crossfades, exact
// boss pattern / combat landmark timing, PoketSoul 21-color HD-2D toon palette
// (preserving sprites.js iron-defense steel glint & defeat ember shaders),
// smooth 3D mode toggle, and both live Boss & ?hero=blastoise playback.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {marchAt} from './boss-patterns.js';
import {hammerFrame} from './hammer.js';
import {prepareSockets,shellShader} from './shell-sockets.js';
import {fistHold} from './shell-motion.js';
import {bytes} from './asset.js';
import {snapCameraAngle,createPoseTicker} from './world3d.js';
import {blastoiseFillGLSL,blastoiseInkGLSL} from './blastoise-ink.js';
import {bossStraight,heroPhase,piecewise,shellRetraction} from './actionmesh-timing.js';
import {createPosePlayer} from './actionmesh-playback.js';
import {bossScale,cannonAim,hammerPhase,heroCannons} from './turtle-aim.js';
import {localOffset} from './contact.js';
import {lowPhase} from './turtle-contact.js';
import {express} from './expression.js';
import {fitJaw} from './jaw-rig.js';
import {trackPunch} from './boxing-hand.js';
import {bindGiant,poseGiant,swapTime} from './gmax-rig.js';
import {alignPorts} from './gmax-ports.js';
import {arsenal} from './gmax-fire.js';
import {giantPose} from './gmax.js';
import giantModel from '../models/blastoise-gmax-game.glb';
import model from '../models/blastoise-actionmesh-game.glb';

// 288x300 cell @ camScale=180 matches PoketSoul's exact 180-dot standing height
// (4.0x Pikachu's 45-dot crown) while leaving generous headroom for raised fists,
// wide arm sweeps, and +60 deg near toes with exact integer divisibility by 1/2/3/4.
export const bossWidth=288,bossHeight=300,bossGround=252;
const samples=4,camScale=180,strollLength=2.32;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};

const vertexShader=`
  varying vec2 tex;
  varying vec3 n,viewNormal;
  varying float depth;
  attribute vec3 shellDirection;
  varying vec3 vShellDirection;
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  void main(){
    tex=uv;
    vShellDirection=shellDirection;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    n=normalize(objectNormal);
    viewNormal=normalize(normalMatrix*objectNormal);
    vec4 eye=modelViewMatrix*vec4(transformed,1.);
    depth=.5+(eye.z+6.)/2.6;
    gl_Position=projectionMatrix*eye;
    #ifdef CAST
      gl_Position.y*=-1.;
    #endif
  }`;

const fragmentShader=`
  varying vec2 tex;
  varying vec3 n,viewNormal;
  varying float depth;
  uniform sampler2D albedo;
  uniform vec3 light;
  uniform bool toon;
  ${blastoiseFillGLSL}
  ${shellShader}

  // Directionally lit palette for the smooth toon mode.
  // Brown shell scute colors strictly satisfy sprites.js's steel glint threshold so Iron Defense
  // automatically transforms only the brown carapace into gleaming animated steel!
  vec3 palette(vec3 c,float key){
    // Deep cannon bores, pupils, shell crevices
    if(c.r<.22&&c.g<.22&&c.b<.25)return vec3(.090,.125,.192);
    // Brown shell scutes (triggers sprites.js steel glint automatically; strict g/r ratio keeps shaded belly cream!)
    if(c.r>c.b+.14&&c.r-c.g>.11&&c.g<c.r*.78&&c.r<.74){
      if(key<-.36)return vec3(.255,.176,.145);
      if(key<-.04)return vec3(.376,.255,.184);
      if(key<.30)return vec3(.506,.333,.220);
      return vec3(.647,.451,.306);
    }
    // Cream plastron / belly plates (including lower shadowed creases)
    if(c.r>c.b+.06&&c.r>=.30&&c.g>=.24){
      if(key<-.36)return vec3(.678,.557,.392);
      if(key<-.02)return vec3(.831,.722,.533);
      if(key<.78)return vec3(.937,.835,.616);
      return vec3(1.,.902,.686);
    }
    // Signature blue Blastoise skin (5-step ramp)
    if(c.b>c.r+.06){
      if(key<-.45)return vec3(.216,.314,.478);
      if(key<-.14)return vec3(.302,.416,.588);
      if(key<.16)return vec3(.392,.537,.733);
      if(key<.78)return vec3(.478,.635,.808);
      return vec3(.647,.776,.878);
    }
    // White shell rim, claws, sclera
    if((c.r+c.g+c.b)/3.>.68){
      if(key<-.18)return vec3(.671,.722,.729);
      if(key<.48)return vec3(.839,.875,.851);
      return vec3(1.,.973,.875);
    }
    // Twin steel hydro cannons
    if(key<-.30)return vec3(.161,.212,.325);
    if(key<.05)return vec3(.325,.361,.396);
    if(key<.45)return vec3(.518,.565,.588);
    return vec3(.671,.722,.729);
  }

  void main(){
    vec3 color=sRGBTransferOETF(texture2D(albedo,tex)).rgb;
    vec3 nL=normalize(n);
    vec3 vN=normalize(viewNormal);
    float fill=dot(vN,normalize(vec3(-.26,.44,.86)));
    float key=.64*dot(nL,light)+.38*fill+.08;
    if(toon){
      color=uSpriteInk?blastoiseFill(color,vN):palette(color,key);
    }else{
      float rim=pow(1.-max(0.,vN.z),2.5)*.14;
      float spec=pow(max(0.,key),20.)*.07;
      color=clamp(color*(.80+.26*key)+vec3(.95,.98,1.)*(rim+spec),0.,1.);
    }
    color=shadeSockets(color,toon&&uSpriteInk);
    gl_FragColor=vec4(color,clamp(depth,.02,.98));
  }`;

const resolveShader=`
  ${blastoiseInkGLSL}
  uniform bool uSpriteInk;
  uniform sampler2D surface;
  uniform int block;
  uniform bool toon;
  varying vec2 coord;

  vec4 cell(ivec2 q){
    ivec2 size=textureSize(surface,0);
    if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,size)))return vec4(0.);
    if(block==1)return texelFetch(surface,q,0);
    vec4 best=vec4(0.);
    float score=200.,cover=0.,dark=0.;
    for(int j=0;j<block;j++)for(int i=0;i<block;i++){
      vec4 s=texelFetch(surface,q+ivec2(i,j),0);
      if(s.a==0.)continue;
      cover++;
      if(s.r<.15&&s.g<.18&&s.b<.24)dark++;
      vec2 d=vec2(i,j)+.52-float(block)*.5;
      if(dot(d,d)<score){best=s;score=dot(d,d);}
    }
    if(cover<.42*float(block*block))return vec4(0.);
    if(dark>=cover*.35)best.rgb=uSpriteInk?bt_ink:vec3(.090,.125,.192);
    return best;
  }

  void main(){
    ivec2 q=ivec2(floor(coord*vec2(textureSize(surface,0))/float(block)))*block;
    vec4 c=cell(q);
    if(toon){
      int stepSize=max(2,block);
      ivec2 x=ivec2(stepSize,0),y=ivec2(0,stepSize);
      vec4 aR=cell(q+x),aL=cell(q-x),aU=cell(q+y),aD=cell(q-y);
      float closest=max(max(aR.a,aL.a),max(aU.a,aD.a));
      // Outer 1-dot deep navy silhouette ink
      if(c.a==0.&&closest>0.){
        gl_FragColor=vec4(uSpriteInk?bt_ink:vec3(.090,.125,.192),1.);
        return;
      }
      // Subtle internal depth-step crease between cannons/arms/head and shell
      if(c.a>0.&&(closest-c.a)>(uSpriteInk?7./(178.*2.6):.068)){
        c.rgb=uSpriteInk?blastoiseLine(c.rgb):mix(c.rgb,vec3(.090,.125,.192),.48);
      }
    }
    if(c.a==0.)discard;
    gl_FragColor=vec4(c.rgb,1.);
  }`;

const wrap=x=>x-Math.floor(x);
const clamp01=x=>Math.max(0,Math.min(1,x));
const lerp=(a,b,u)=>a+(b-a)*clamp01(u);

export const BLASTOISE_MOTIONS=[
  ['idle','기본 · 대기 (호흡)'],
  ['walk','기본 · 2보 행진 걷기'],
  ['barrage_march','원거리 · 포격 행진'],
  ['barrage_shoulder','원거리 · 어깨 돌진'],
  ['hammer_slam','원거리 · 오른주먹 강타'],
  ['water_twin','물대포 · 양포신 동시 사격'],
  ['water_drawback','물대포 · 숙임 페이크 사격'],
  ['hydro_pump','중거리 · 하이드로펌프'],
  ['surf_slam_burst','광역 · 파도타기 강타·폭발'],
  ['iron_guard','철벽 · 180° 등껍질 방어'],
  ['iron_bash_slap','철벽 반격 · 등껍질 박치기+후려치기'],
  ['boxing_jab','근접 권투 · 가드+왼손 잽'],
  ['boxing_cross','근접 권투 · 오른손 크로스'],
  ['boxing_roll','근접 권투 · 전방 껍질 구르기'],
  ['boxing_low_tail','근접 권투 · 하단 360° 꼬리 쓸기'],
  ['boxing_spin_combo','근접 권투 · 어깨·훅·꼬리·무릎꿇기'],
  ['stun','상태 · 경직·무릎꿇기'],
  ['shell_01_sweep_retract','껍질 필살 1 · 팔 쓸기→배 위 수납'],
  ['shell_02_belly_spin','껍질 필살 2 · 360° 껍질 회전'],
  ['shell_03_inverted_ascent','껍질 필살 3 · 킥플립→역위 상승'],
  ['shell_04_dive_slam','껍질 필살 4 · 역위 낙하→주먹 강타'],
];

export async function blastoiseField(renderer,caster,style,worldScene=null,world3d=null,stage=null){
  const {scene,animations,parser}=await new GLTFLoader().parseAsync(await bytes(model),'');
  const extras=parser.json.extras||{};
  const clipMeta=extras.clips||{};
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  mesh.frustumCulled=false;

  // Direct 3D World Mode: mount Blastoise SkinnedMesh directly into the live 3D scene
  // at exact 3.986m world height (4.0x Pikachu crown) with real shadows & soft ink outlines!
  let worldGroup=null,worldMat=null,giant=null;
  const contactPoint=new T.Vector3(),recoilDir=new T.Vector3();
  const giantTick=createPoseTicker();
  let recoil=null;
  if(worldScene&&world3d){
    worldMat=world3d.createCharacterMaterial('blastoise',mesh.material.map);
    mesh.material=worldMat;
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    worldGroup=new T.Group();
    worldGroup.name='거북왕3D';
    worldGroup.scale.setScalar(bossScale);
    worldGroup.renderOrder=3.5;
    worldGroup.visible=false;
    worldGroup.userData.activeVisible=false;
    worldScene.add(worldGroup);
    worldGroup.add(scene);
    world3d.registerOutlined(worldGroup,1.0,'blastoise');
  }

  const uniforms={
    albedo:{value:mesh.material.map},
    light:{value:new T.Vector3(.2,.85,.45).normalize()},
    toon:{value:true},
    uSpriteInk:{value:false},
    uRetract:{value:0},
  };
  const ink=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const cast=new T.ShaderMaterial({
    uniforms,vertexShader,defines:{CAST:1},
    side:T.DoubleSide,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
  });

  // Sample one fully withdrawn pose to build the reusable shell correction.
  createPosePlayer(scene,mesh,animations,style).applyPose({clip:'shell_02_belly_spin',u:0},0);
  prepareSockets(mesh);
  mesh.skeleton.pose();
  const playback=createPosePlayer(scene,mesh,animations,style);
  if(worldGroup&&caster===null){
    const form=await new GLTFLoader().parseAsync(await bytes(giantModel),'');
    const source=form.scene.getObjectByProperty('isMesh',true);
    giant=bindGiant(source.geometry,mesh,world3d.createCharacterMaterial('blastoise',source.material.map));
    giant.material.userData.extra.uGiant.value=true;
  }
  const fist=worldGroup?trackPunch(mesh,worldGroup,stage):null;
  if(worldGroup){
    mesh.userData.lip=fitJaw(mesh);
    if(giant)giant.userData.lip=fitJaw(giant,true);
  }
  const {blending,hasClip}=playback;
  function applyPose(pose,t){
    const retract=shellRetraction(pose);
    if(worldMat)worldMat.userData.extra.uRetract.value=retract;
    mesh.morphTargetInfluences[0]=uniforms.uRetract.value=retract;
    const hit=(pose.clip==='boxing_jab'||pose.clip==='boxing_cross')&&
      Math.abs(pose.u-clipMeta[pose.clip].impactPhase)<.0001;
    playback.applyPose(pose,t,hit||pose.contact);
  }

  const camera=new T.OrthographicCamera(
    -bossWidth/2/camScale,bossWidth/2/camScale,bossGround/camScale,(bossGround-bossHeight)/camScale,.01,20
  );
  const surface=new T.WebGLRenderTarget(bossWidth*samples,bossHeight*samples,nearest);
  const block={value:samples};
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{surface:{value:surface.texture},toon:uniforms.toon,uSpriteInk:uniforms.uSpriteInk,block},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:resolveShader,
  }));
  resolve.frustumCulled=false;

  const targets=[],clear=new T.Color();
  const shadow=new T.WebGLRenderTarget(bossWidth,bossHeight,nearest);
  if(caster){
    caster.ink.value=shadow.texture;
    caster.inkGrid.value.set(1,1);
    caster.inkGround.value=bossGround;
  }
  const sun=new T.Vector3(.71,-.82,0);

  // Choose active Blastoise clip + phase u in [0,1] from live Boss WaterCannon state.
  function selectBossPose(boss,t,previewClip){
    if(previewClip && hasClip(previewClip)){
      const m=clipMeta[previewClip];
      const dur=Math.max(.5,m?.duration||1.8);
      const u=m?.loop?wrap(t/dur):clamp01((t%(dur+.45))/dur);
      return {clip:previewClip,u,blend:.10};
    }

    // 1. Defeat collapse or Stagger / Stun kneel
    const down=boss.hp<=0?(boss.down??0):boss.stun?5-boss.stun:-1;
    if(down>=0){
      const m=clipMeta.stun||{};
      const p0=m.pantStart??.30,p1=m.pantEnd??.74;
      if(boss.hp<=0){
        return {clip:'stun',u:lerp(0,p0,down/.30),blend:.08};
      }
      const rest=boss.stun;
      if(down<.28)return {clip:'stun',u:lerp(0,p0,down/.28),blend:.07};
      if(rest<.75)return {clip:'stun',u:lerp(p1,1,1-rest/.75),blend:.08};
      // Breathe back and forth, finishing at p1 for the get-up transition.
      const u=clamp01((down-.28)/(5-.28-.75));
      return {clip:'stun',u:lerp(p0,p1,.5-.5*Math.cos(u*Math.PI*3)),blend:.08};
    }

    const water=boss.water;
    const clock=water?.clock;
    const mind=water?.mind;

    // 2. Roaming walk between attacks
    if(water?.artillery||clock?.move.fortress)return {clip:'idle',u:0,group:clock.move.id,blend:.14};
    if(water?.growing||water?.rushing)return giantPose(water);
    if(water?.roaming && mind?.walking){
      return {clip:'walk',u:wrap(mind.stride/strollLength),blend:.10};
    }

    if(clock && clock.time>=0){
      const ct=clock.time,m=clock.move;
      // A high two-arm intake distinguishes this from the two side jets.
      // Sink into a breathing brace, pitch the jaw up, then snap forward.
      if(water.flood&&ct<m.recover){
        if(ct<1.02)return {clip:'surf_slam_burst',u:piecewise(ct,[[0,0],[.76,.24],[1.02,.32]]),blend:.12};
        const hm=clipMeta.hydro_pump||{};
        const brace=hm.brace??.24,roar=hm.roar??.44,blast=hm.blast??.53;
        const fire=m.impact,end=m.deluge.stop;
        const u=piecewise(ct,[[1.02,.11],[1.58,brace],[3,brace+.055],[fire-.85,roar-.07],
          [fire-.2,roar],[fire,blast],[fire+.19,blast+.085],[end,blast+.06],[end+.46,hm.pant??.76],[m.recover,1]]);
        const inhale=T.MathUtils.smoothstep(ct,1.45,2)*(1-T.MathUtils.smoothstep(ct,fire-.7,fire-.16));
        const pressure=ct>fire+.2&&ct<end?.009*Math.sin((ct-fire)*16):0;
        return {clip:'hydro_pump',u:u+inhale*.023*Math.sin(ct*3+ct*ct*.32)+pressure,blend:.14};
      }

      // 3. Boxing (shared jabs -> roll branch OR spin branch)
      if(water.boxing && ct<m.recover){
        const {kind,split,strikes,low}=m.boxing;
        if(ct<split)return bossStraight(ct,m.boxing,clipMeta);
        if(kind==='roll'){
          const crossAt=strikes[2].at,tumbleAt=strikes[3].at;
          const rollStart=crossAt+.18;
          if(ct<rollStart)return bossStraight(ct,m.boxing,clipMeta);
          if(ct<low.start-.15){
            const imp=clipMeta.boxing_roll?.impactPhase??.43;
            const u=piecewise(ct,[[rollStart,0],[tumbleAt,imp],[low.start-.22,.92],[low.start-.15,1]]);
            return {clip:'boxing_roll',u,blend:.05};
          }
          if(ct<low.start)return {clip:'boxing_low_tail',u:lowPhase(0)*(1-(low.start-ct)/.15),blend:.06};
          const u=ct<=low.end?lowPhase((ct-low.start)/(low.end-low.start)):
            piecewise(ct,[[low.end,lowPhase(1)],[m.recover,1]]);
          return {clip:'boxing_low_tail',u,blend:.07};
        }
        // Spin branch: shoulder -> hook -> tail -> kneel -> rise
        const sm=clipMeta.boxing_spin_combo||{};
        const u=piecewise(ct,[
          [split,0],
          [strikes[2].at,sm.shoulder??.20],
          [strikes[3].at,sm.hook??.40],
          [strikes[4].at,sm.tail??.60],
          [strikes[4].at+.75,sm.kneel??.87],
          [m.recover-.45,sm.kneel??.87],
          [m.recover,1],
        ]);
        return {clip:'boxing_spin_combo',u,blend:.07};
      }

      // 4. Surf: raise overhead -> slam ground -> radiate -> gather -> burst -> recover
      if(water.surf && ct<m.recover){
        const sm=clipMeta.surf_slam_burst||{};
        const sf=water.surf;
        const u=piecewise(ct,[
          [0,0],
          [m.signal,sm.raise??.24],
          [m.release,sm.slam??.42],
          [sf.reverse,(sm.slam??.42)+.03],
          [sf.gather,sm.gather??.67],
          [m.impact,sm.burst??.84],
          [m.impact+.55,(sm.burst??.84)+.04],
          [m.recover,1],
        ]);
        return {clip:'surf_slam_burst',u,blend:.08};
      }

      // 5. Iron Defense (turn guard + unwind OR counter bash + wide slap)
      if(water.iron && ct<m.recover){
        if(m.counter){
          const open=water.iron.open;
          if(ct<open)return {clip:'iron_guard',u:lerp(0,.85,ct/open),blend:.07};
          if(ct<m.signal){
            const pulse=.85+.13*(.5-.5*Math.cos((ct-open)*5.2));
            return {clip:'iron_guard',u:pulse,blend:.08};
          }
          const held=.85+.13*(.5-.5*Math.cos((m.signal-open)*5.2));
          const {settle,unwind}=water.iron;
          const wind=T.MathUtils.smoothstep(ct,m.signal,water.iron.cyclone);
          return {clip:'iron_guard',u:lerp(held,.97,wind)*(1-clamp01((ct-settle)/unwind)),
            spin:cycloneYaw(clock),blend:.08};
        }
        const im=clipMeta.iron_bash_slap||{};
        const u=piecewise(ct,[
          [m.signal,0],
          [m.release,.14],
          [m.impact,im.bash??.27],
          [m.impact+.35,im.turn??.47],
          [water.iron.slap,im.slap??.69],
          [m.recover,1],
        ]);
        return {clip:'iron_bash_slap',u,blend:.06};
      }

      // 6. Hydro Pump (4-point curtain brace -> roar -> blast recoil -> pant -> rise)
      if(water.hydro && ct<m.recover){
        const hm=clipMeta.hydro_pump||{};
        const hy=water.hydro;
        const brace=hm.brace??.24,roar=hm.roar??.44,blast=hm.blast??.53,pant=hm.pant??.76;
        let u;
        if(ct<hy.open)u=lerp(0,brace,ct/hy.open);
        else if(ct<hy.close)u=brace+.03*Math.sin((ct-hy.open)*6)*clamp01((hy.close-ct)/.16);
        else if(ct<m.impact)u=lerp(brace,roar,(ct-hy.close)/(m.impact-hy.close));
        else if(ct<hy.stop){
          const base=lerp(roar,blast,clamp01((ct-m.impact)/.24));
          u=base+.025*Math.sin((ct-m.impact)*22)*clamp01((hy.stop-ct)/.12);
        }else{
          u=piecewise(ct,[[hy.stop,blast],[hy.stop+.55,pant],[m.recover-.45,pant+.04],[m.recover,1]]);
        }
        return {clip:'hydro_pump',u:clamp01(u),blend:.08};
      }

      // 7. 4-Phase Seamless Shell Special
      if(water.shell && ct<m.recover){
        const sh=water.shell;
        if(ct<sh.spin){
          const imp=clipMeta.shell_01_sweep_retract?.impactPhase??.48;
          const u=piecewise(ct,[[0,0],[m.impact,imp],[sh.settle,.88],[sh.spin,1]]);
          return {clip:'shell_01_sweep_retract',u,blend:.06};
        }
        if(ct<sh.kick){
          const u=wrap((ct-sh.spin)/sh.turn);
          return {clip:'shell_02_belly_spin',u,blend:.03};
        }
        // The dive clip starts inverted. Finish its turn on the rise,
        // so the fist is already above the head at the instant of commitment.
        const flip=sh.launch+(sh.lock-sh.launch)*.52;
        if(ct<flip){
          const am=clipMeta.shell_03_inverted_ascent||{};
          const u=piecewise(ct,[[sh.kick,0],[sh.launch-.42,am.kick??.36],
            [sh.launch,am.launch??.52],[flip,1]]);
          return {clip:'shell_03_inverted_ascent',u,blend:.04};
        }
        const dm=clipMeta.shell_04_dive_slam||{};
        const u=piecewise(ct,[
          [flip,0],
          [sh.lock,dm.dive??.20],
          [sh.crash,dm.slam??.40],
          [sh.crash+fistHold,dm.holdEnd??.56],
          [m.recover,1],
        ]);
        return {clip:'shell_04_dive_slam',u,blend:.04};
      }

      // 8. Barrage (March + Lob -> Shoulder Rush/Crunch -> Hammer Bare Fist Slam)
      if(water.far && ct<m.recover){
        const hf=hammerFrame(water);
        if(hf>=0){
          const hm=clipMeta.hammer_slam||{};
          const st=water.slamTime;
          const u=hammerPhase(st,hm);
          return {clip:'hammer_slam',u,blend:.145,contact:st>=0&&st<.08};
        }
        if(ct>=m.release){
          const imp=clipMeta.barrage_shoulder?.impactPhase??.43;
          const u=piecewise(ct,[[m.release,0],[m.impact,imp],[m.impact+.76,1]]);
          return {clip:'barrage_shoulder',u,blend:.07};
        }
        if(water.marching){
          const {phase}=marchAt(m.march,ct);
          return {clip:'barrage_march',u:wrap(phase/2),blend:.08};
        }
        // Cannon raise windup before march starts
        return {clip:'water_twin',u:lerp(0,.22,ct/Math.max(.1,m.march.start)),blend:.09};
      }

      // 9. Twin Water Shot & Drawback Fake-Out Shot
      if(m.effect==='water' && ct<m.recover){
        if(m.id==='drawback'){
          const dm=clipMeta.water_drawback||{};
          const u=piecewise(ct,[[0,0],[m.draw,dm.duck??.36],[m.release,dm.fire??.56],[m.release+.82,1]]);
          return {clip:'water_drawback',u,blend:.08};
        }
        const imp=clipMeta.water_twin?.impactPhase??.30;
        const u=piecewise(ct,[[0,0],[m.release,imp],[m.release+.82,1]]);
        return {clip:'water_twin',u,blend:.08};
      }
    }

    // 10. Default upright Idle breathing loop
    const dur=clipMeta.idle?.duration||1.92;
    return {clip:'idle',u:wrap(t/dur),blend:.11};
  }

  // Choose active Blastoise clip for playable ?hero=blastoise mode.
  function selectHeroPose(player,t,previewClip){
    if(previewClip && hasClip(previewClip)){
      const m=clipMeta[previewClip];
      const dur=Math.max(.5,m?.duration||1.8);
      const u=m?.loop?wrap(t/dur):clamp01((t%(dur+.45))/dur);
      return {clip:previewClip,u,blend:.10};
    }
    if(player.velocity.lengthSq()>.001){
      return {clip:'walk',u:wrap(player.step/(2*Math.PI)),blend:.10};
    }
    const dur=clipMeta.idle?.duration||1.92;
    return {clip:'idle',u:wrap(t/dur),blend:.11};
  }

  let lastKey='';
  function drawView(slot,yawRad,pitchDeg){
    const w=bossWidth*samples/block.value,h=bossHeight*samples/block.value;
    const target=targets[slot]??=new T.WebGLRenderTarget(w,h,{...nearest,depthBuffer:false});
    target.setSize(w,h);
    target.texture.userData.contactRow=bossGround;
    camera.rotation.x=-pitchDeg*Math.PI/180;
    camera.position.set(0,0,6).applyQuaternion(camera.quaternion);
    scene.rotation.y=yawRad;
    renderer.setRenderTarget(surface);
    renderer.render(scene,camera);
    renderer.setRenderTarget(target);
    renderer.render(resolve,camera);
  }

  function syncStyle(target){
    (target.uToon??target.toon).value=style.toon;
    target.uSpriteInk.value=style.dots&&style.spriteInk!==false;
  }

  function renderBoss(boss,t,dir,pitchDeg,showBoss,previewClip,gazeDeg=0,worldExtras=null){
    if(!boss){
      if(worldGroup)worldGroup.visible=worldGroup.userData.activeVisible=false;
      fist?.update({},t);
      return 'idle';
    }
    const contest=worldExtras?.contest,down=worldExtras?.downed;
    const water=boss.water,target=worldExtras?.opponent;
    let pose,fall=0,bank=0;
    if(contest&&(!contest.won||contest.finish<strikeAt)){
      const h=clipMeta.hydro_pump||{};
      const u=piecewise(contest.release,[[-2,.23],[-1.04,.34],[-.42,h.roar??.44],[-.08,.46],[0,h.blast??.53],[.14,.617],[6,.58]]);
      pose={clip:'hydro_pump',u:u+.009*Math.sin(t*16),blend:.06};
    }else if(contest||down){
      const f=contest?.finish??(burstSeconds+5-down);
      const k=T.MathUtils.smoothstep(f,strikeAt,dropAt);
      const bounce=Math.sin(Math.PI*clamp01((f-dropAt)/(skipAt-dropAt)));
      // The far shoulder gives first. The shell takes the impact, rolls
      // onto its flank, rebounds, then the nearer forearm pushes it upright.
      const rise=contest?0:1-T.MathUtils.smoothstep(down,0,.8);
      const rock=T.MathUtils.smoothstep(f,dropAt+.49,2.27);
      const release=T.MathUtils.smoothstep(f,dropAt+.29,2.08);
      fall=(k-.19*bounce)*(1-release);
      bank=(1.68*k+.085*bounce)*(1-rock);
      pose={clip:'stun',u:.03+.48*k+.49*rise,fall,blend:.085};
    }else pose=selectBossPose(boss,t,previewClip);
    const enlarged=giant&&water?.giant&&(!water.growing||water.clock.time>=swapTime);
    const bodyScale=bossScale*(water?.scale??1)*(enlarged?giant.userData.ratio:1);
    if(!contest&&!down&&!previewClip&&water?.active&&target&&!water.growing&&!water.rushing&&!water.artillery&&!water.clock.move.fortress){
      const {x,z}=localOffset(boss,target.position);
      if(water.boxing&&z>0&&Math.abs(x)<1)pose.nearTarget=z;
      pose.cannons=cannonAim(water,target);
      if(!shellRetraction(pose)&&!pose.spin){
        pose.lookYaw=water.iron&&water.clock.time>=0?Math.atan2(x,z):T.MathUtils.degToRad(gazeDeg);
        const ratio=bossScale/bodyScale;
        pose.lookAt={x:x*ratio,z:z*ratio,y:(worldExtras.level??target.height+.69)*ratio};
      }
    }
    if(worldGroup&&worldMat){
      worldGroup.visible=worldGroup.userData.activeVisible=true;
      if(giant){giant.visible=!!enlarged;mesh.visible=!enlarged;}
      worldGroup.scale.setScalar(bodyScale);
      if(boss.hitAge<.245&&!water?.growing&&boss.hp>0){
        if(recoil?.boss!==boss||recoil.hits!==boss.hits){
          const yaw=boss.yaw+(enlarged?0:pose.spin??0),k=boss.kick-yaw;
          recoilDir.set(Math.sin(k),.14,Math.cos(k));
          if(boss.hitPoint){
            const {x,z}=localOffset({position:boss.position,yaw},boss.hitPoint);
            contactPoint.set(x,boss.hitPoint.y-(water?.height??0),z).divideScalar(bodyScale);
          }else contactPoint.copy(recoilDir).multiplyScalar(-.29).setY(.61);
          recoil={boss,hits:boss.hits,point:contactPoint,direction:recoilDir,force:Math.min(1.36,.6+boss.lastDamage*.019)};
        }
        recoil.age=boss.hitAge;
        pose.hit=recoil;
      }
      phrase(pose,clipMeta[pose.clip],water);
      const salvo=enlarged&&water.clock.move===arsenal.salvo&&water.fire;
      // Sample the actual hand plant even if two stepped poses straddle contact.
      const plant=enlarged&&water.fort&&water.clock.move.id==='gauntlet'
        ?water.clock.move.beats.filter(b=>b.at<=water.clock.time).length:0;
      const nextPose=enlarged&&giantTick(t/Math.min(1,style.timeScale??1),style.animFps??60,
        (salvo?'salvo':pose.group??pose.clip)+boss.hits+':'+plant);
      // Keep the planted foot and shell on the same animation frame. The
      // turrets still solve from that exact pose each time a round is drawn.
      const yaw=salvo&&!nextPose?worldGroup.rotation.y:boss.yaw;
      if(enlarged){
        worldGroup.position.copy(boss.position);
        worldGroup.rotation.set(0,yaw,0,'YXZ');
        worldGroup.updateWorldMatrix(true,false);
      }
      if(!enlarged)applyPose(pose,t);
      else if(nextPose)poseGiant(giant,water,pose,t);
      else if(salvo)alignPorts(giant,water,giant.userData.deployment);
      express(enlarged?giant:mesh,pose,t,water,boss.hitAge,contest);
      // No silhouette from the edge-only pass can leak out of the opaque water.
      worldGroup.userData.activeVisible=!(water?.growing&&water.clock.time>1.59&&water.clock.time<2.49);
      const rattle=(boss.rattle??0)*.005;
      worldGroup.position.set(
        boss.position.x+rattle,
        boss.position.y+(water?.height??0),
        boss.position.z
      );
      // Smooth 360 deg real 3D boss yaw (or quantized to 5-deg slider steps relative to camera!)
      const turn=contest||down||water?.active?yaw+(enlarged?0:pose.spin??0):snapCameraAngle(boss.yaw,worldExtras?.az,style.angleStep);
      worldGroup.rotation.set(-fall*(enlarged?.58:.53),turn+.30*bank,bank,'YXZ');
      if(fall>0||bank>0){
        // Rotate around the loaded shell, not the origin between the feet.
        // At full extension a foot pivot throws the head several metres
        // outside the impact decal and into cover in phase two.
        const center=bodyScale*(enlarged?.36:.405);
        const {x:pitch,y:heading}=worldGroup.rotation;
        const dx=center*Math.sin(bank),dz=-center*Math.cos(bank)*Math.sin(pitch);
        worldGroup.position.x+=Math.cos(heading)*dx+Math.sin(heading)*dz;
        worldGroup.position.z+=Math.cos(heading)*dz-Math.sin(heading)*dx;
        groundImpact(worldGroup,enlarged?giant:mesh,boss.position.y);
      }
      const ex=(enlarged?giant.material:worldMat).userData.extra;
      syncStyle(ex);
      ex.uSteel.value=worldExtras?.steel??-1;
      ex.uCharge.value=worldExtras?.charge??0;
      ex.uFade.value=boss.fade??0;
      if(enlarged&&(water.artillery||water.clock.move.fortress))water.ports=giant.userData.ports;
      fist.update(pose,t,enlarged?giant:null);
      return pose.clip;
    }

    const size=style.dots?[4,3,2][style.density]:1;
    const yawRad=dir*Math.PI/4;
    const key=[
      'boss',pose.clip,Math.round(pose.u*120),blending(pose)?Math.round(t*60):0,
      Math.round(gazeDeg),pose.lookAt&&Math.round(60*Math.atan2(3-pose.lookAt.y,Math.hypot(pose.lookAt.x,pose.lookAt.z))),
      pose.cannons?.weight?Math.round(t*60):0,
      Math.round(yawRad*64),Math.round(pitchDeg*2),style.toon,style.spriteInk,size
    ].join('/');

    if(key!==lastKey){
      const prevTarget=renderer.getRenderTarget(),prevAlpha=renderer.getClearAlpha();
      renderer.getClearColor(clear);
      try{
        renderer.setClearColor(0,0);
        syncStyle(uniforms);
        block.value=size;
        applyPose(pose,t);
        uniforms.light.value.set(.22,.86,.45).normalize();
        mesh.material=ink;
        drawView(0,yawRad,pitchDeg);
        lastKey=key;
      }finally{
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(clear,prevAlpha);
      }
    }
    showBoss(targets[0],bossWidth,bossHeight,bossGround);
    return pose.clip;
  }

  function renderHero(player,t,dir,pitchDeg,compare,showHero,previewClip,customPose=null,worldExtras=null){
    let pose=previewClip&&hasClip(previewClip)?selectHeroPose(player,t,previewClip):
      customPose||selectHeroPose(player,t,null);
    pose={...pose,u:heroPhase(pose,clipMeta[pose.clip])};
    pose.cannons=heroCannons(pose);
    if(worldGroup&&worldMat){
      phrase(pose,clipMeta[pose.clip]);
      applyPose(pose,t);
      express(mesh,pose,t);
      worldGroup.visible=true;
      worldGroup.userData.activeVisible=true;
      worldGroup.renderOrder=4;
      worldGroup.position.set(player.position.x,player.height,player.position.z);
      const rawYaw=compare?Math.PI/2:player.yaw;
      worldGroup.rotation.y=compare||pose.contacts||pose.impact?rawYaw:snapCameraAngle(rawYaw,worldExtras?.az,style.angleStep);
      const ex=worldMat.userData.extra;
      syncStyle(ex);
      ex.uSteel.value=worldExtras?.steel??-1;
      ex.uCharge.value=worldExtras?.charge??0;
      ex.uFade.value=player.fade??0;
      fist.update(pose,t,null);
      return pose.clip;
    }

    const slope=caster?.shadowSlope?.value||sun;
    const az=player.yaw-Math.atan2(-slope.x,-slope.y);
    const size=style.dots?[4,3,2][style.density]:1;
    const key=[
      'hero',pose.clip,Math.round(pose.u*120),blending(pose)||pose.layers?Math.round(t*60):0,
      dir,Math.round(pitchDeg*2),compare,style.toon,style.spriteInk,size,Math.round(az*64)
    ].join('/');

    if(key!==lastKey){
      const prevTarget=renderer.getRenderTarget(),prevAlpha=renderer.getClearAlpha();
      renderer.getClearColor(clear);
      try{
        renderer.setClearColor(0,0);
        syncStyle(uniforms);
        block.value=size;
        applyPose(pose,t);

        const r=Math.hypot(slope.x,slope.y);
        uniforms.light.value.set(-r*Math.sin(az),1,r*Math.cos(az)).normalize();

        // Directional cast shadow onto meadow grass
        camera.rotation.x=0;
        camera.position.set(0,0,6);
        mesh.material=cast;
        scene.rotation.y=az;
        renderer.setRenderTarget(shadow);
        renderer.render(scene,camera);

        // Visible 3D Blastoise pass
        mesh.material=ink;
        drawView(0,(compare?2:dir)*Math.PI/4,pitchDeg);
        if(compare){
          drawView(1,0,pitchDeg);
          drawView(2,Math.PI,pitchDeg);
        }
        lastKey=key;
      }finally{
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(clear,prevAlpha);
      }
    }
    showHero(targets[0],bossGround,compare?targets[1]:null,compare?targets[2]:null,[],bossWidth,bossHeight);
    return pose.clip;
  }

  renderHero.strides={walk:strollLength,run:2.65,sideWalk:strollLength,sheetClock:false,sheetRoll:false,pace:{walk:2.35,run:3.65}};
  // Capture the last posed surface once. Motes leave the actual mesh, including
  // the fortress turrets, in the same world coordinates as the battle.
  renderBoss.samples=()=>{
    const active=giant?.visible?giant:mesh;
    const n=active.geometry.attributes.position.count,cloud=[],point=new T.Vector3();
    worldGroup.updateMatrixWorld(true);
    let bottom=Infinity,top=-Infinity;
    for(let i=0;i<n;i+=Math.max(1,Math.floor(n/1200))){
      active.getVertexPosition(i,point).applyMatrix4(active.matrixWorld);
      bottom=Math.min(bottom,point.y);top=Math.max(top,point.y);
      cloud.push({x:point.x,y:point.y,z:point.z,seed:(i*313+17)%397});
    }
    for(const p of cloud)p.go=.75+.78*((top-p.y)/Math.max(.01,top-bottom)+.34*p.seed/397)/1.34;
    return cloud;
  };
  return {renderBoss,renderHero,strides:renderHero.strides,fist};
}
