// Live 3D ActionMeshV2 Pikachu renderer for PoketSoul (33+ refined motions).
// Renders a 24K-tri, 192-bone GLB with smooth crossfades, impact-synced combat
// timing, directional meadow shadows, and toggleable HD-2D toon/dot vs smooth 3D.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {pilot} from './attacks.js';
import {powers,quickStart,landingAge,landingDuration} from './power.js';
import {fourthLanding} from './animation.js';
import {swallowAt} from './vitals.js';
import {diveHistory} from './tripo-motion.js';
import {bytes} from './asset.js';
import model from '../models/pikachu-actionmesh-game.glb';

const width=144,height=104,ground=70,samples=6;
// Normalized upright height is ~0.964 (crown ~0.76). Scale 58 matches PoketSoul's 45px crown.
const camScale=58;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};

const vertexShader=`
  varying vec2 tex;
  varying vec3 n,viewNormal;
  varying float depth;
  #include <skinning_pars_vertex>
  void main(){
    tex=uv;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    n=normalize(objectNormal);
    viewNormal=normalize(normalMatrix*objectNormal);
    vec4 eye=modelViewMatrix*vec4(transformed,1.);
    // Camera sits at z=6 looking at origin; eye.z is centered around -6.0.
    depth=.5+(eye.z+6.)/2.4;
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

  // 5-band PoketSoul Pikachu cel palette (matches idle/meadow lighting tone).
  vec3 palette(vec3 c,float key){
    // Eye glints (bright neutral white)
    if(c.b>.72&&c.g>.72&&c.r>.72)return vec3(1.);
    // Black ear tips, pupils, nose, mouth
    if(c.r<.28&&c.g<.24&&c.b<.24)return vec3(.105,.067,.085);
    // Brown back stripes & tail base MUST come before red cheeks (brown has r < 0.72)
    if(c.g<.52&&c.r<.72)return key<.08?vec3(.356,.151,.072):vec3(.463,.209,.075);
    // Bright crimson cheeks (high r >= 0.72, low g)
    if(c.r>c.g*1.75&&c.g<.48)return key<.06?vec3(.78,.095,.071):vec3(.965,.195,.113);
    // Signature yellow fur 5-step ramp
    if(key<-.50)return vec3(.834,.442,.056);
    if(key<-.16)return vec3(.969,.612,.063);
    if(key<.20)return vec3(1.,.724,.093);
    if(key>.92)return vec3(1.,.916,.414);
    return vec3(1.,.835,.147);
  }

  void main(){
    vec3 color=sRGBTransferOETF(texture2D(albedo,tex)).rgb;
    vec3 nL=normalize(n);
    vec3 vN=normalize(viewNormal);
    float fill=dot(vN,normalize(vec3(-.26,.44,.86)));
    float key=.64*dot(nL,light)+.38*fill+.08;
    if(toon){
      color=palette(color,key);
    }else{
      float rim=pow(1.-max(0.,vN.z),2.6)*.14;
      float spec=pow(max(0.,key),18.)*.05;
      color=clamp(color*(.82+.24*key)+vec3(1.,.97,.88)*(rim+spec),0.,1.);
    }
    gl_FragColor=vec4(color,clamp(depth,.02,.98));
  }`;

const resolveShader=`
  uniform sampler2D surface;
  uniform int block;
  uniform bool toon;
  varying vec2 coord;

  vec4 cell(ivec2 q){
    ivec2 size=textureSize(surface,0);
    if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,size)))return vec4(0.);
    if(block==1)return texelFetch(surface,q,0);
    vec4 best=vec4(0.);
    float score=200.,cover=0.,glints=0.,dark=0.;
    for(int j=0;j<block;j++)for(int i=0;i<block;i++){
      vec4 s=texelFetch(surface,q+ivec2(i,j),0);
      if(s.a==0.)continue;
      cover++;
      if(s.b>.78&&s.g>.78&&s.r>.78)glints++;
      if(s.r<.26&&s.g<.22)dark++;
      vec2 d=vec2(i,j)+.52-float(block)*.5;
      if(dot(d,d)<score){best=s;score=dot(d,d);}
    }
    if(cover<.42*float(block*block))return vec4(0.);
    if(glints>=cover*.28)best.rgb=vec3(1.);
    else if(dark>=cover*.24)best.rgb=vec3(.105,.067,.085);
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
      // Outer 1-dot ink silhouette
      if(c.a==0.&&closest>0.){
        gl_FragColor=vec4(.151,.082,.086,1.);
        return;
      }
      // Subtle depth-step crease accent (arms/ears/tail crossing body)
      if(c.a>0.&&c.r>.65&&c.g>.32&&(closest-c.a)>.068){
        c.rgb=mix(c.rgb,vec3(.506,.22,.054),.65);
      }
    }
    if(c.a==0.)discard;
    gl_FragColor=vec4(c.rgb,1.);
  }`;

const wrap=x=>x-Math.floor(x);
const clamp01=x=>Math.max(0,Math.min(1,x));
const smoothstep=(x,a,b)=>{const t=clamp01((x-a)/(b-a));return t*t*(3-2*t);};

// Monotonic piecewise time-warp so game impact time `gImpact` hits the exact
// 3D peak impact frame `cImpact` of the ActionMeshV2 clip.
function warpImpact(u,gImpact,cImpact){
  u=clamp01(u);
  if(!gImpact||!cImpact||gImpact<=.02||gImpact>=.98||cImpact<=.02||cImpact>=.98)return u;
  if(u<=gImpact){
    // Slight anticipation ease into impact strike
    const s=u/gImpact;
    return cImpact*(s*(.82+.18*s));
  }
  const s=(u-gImpact)/(1-gImpact);
  return cImpact+(1-cImpact)*s;
}

export const ACTIONMESH_MOTIONS=[
  ['idle','기본 이동·회피 · 대기 (2발)'],
  ['walk','기본 이동·회피 · 걷기'],
  ['reverse','기본 이동·회피 · 뒷걸음'],
  ['run','기본 이동·회피 · 4족 달리기'],
  ['sideLeft','기본 이동·회피 · 왼쪽 옆걸음'],
  ['sideRight','기본 이동·회피 · 오른쪽 옆걸음'],
  ['roll','기본 이동·회피 · 앞구르기 (24fps)'],
  ['screwLeft','기본 이동·회피 · 왼쪽 구르기'],
  ['screwRight','기본 이동·회피 · 오른쪽 구르기'],
  ['backstep','기본 이동·회피 · 백스텝'],
  ['guard','방어·패링·충전 · 배리어 방어'],
  ['guardwalk','방어·패링·충전 · 방어 걸음'],
  ['charge','방어·패링·충전 · 전기 충전'],
  ['parry','방어·패링·충전 · 꼬리 패링'],
  ['reflect','방어·패링·충전 · 반사 패링'],
  ['atk1','기본 공격 5연타 · 1타 왼손 치기'],
  ['atk2','기본 공격 5연타 · 2타 오른손 치기'],
  ['atk3','기본 공격 5연타 · 3타 꼬리 회전'],
  ['atk4','기본 공격 5연타 · 4타 공중제비 (24fps)'],
  ['atk5','기본 공격 5연타 · 5타 착지 공격'],
  ['heavy1','강공격 5종 · 1타 전격 찌르기'],
  ['heavy2','강공격 5종 · 2타 부채꼴 방전'],
  ['heavy3','강공격 5종 · 3타 회전 전격'],
  ['heavy4','강공격 5종 · 4타 낙뢰 강하'],
  ['heavy5','강공격 5종 · 5타 대지 방전'],
  ['power1','필살기 3종 · 할퀴기'],
  ['power2','필살기 3종 · 꼬리 휘두르기'],
  ['power3','필살기 3종 · 전광석화'],
  ['hit','피격·상태·회복 · 약피격'],
  ['hitHard','피격·상태·회복 · 강한 피격 (24fps)'],
  ['down','피격·상태·회복 · 쓰러짐'],
  ['drink','피격·상태·회복 · 물약 회복'],
  ['tired','피격·상태·회복 · 지침'],
];

export async function actionmeshField(renderer,caster,style){
  const {scene,animations,parser}=await new GLTFLoader().parseAsync(await bytes(model),'');
  const extras=parser.json.extras||{};
  const clipMeta=extras.clips||{};
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  mesh.frustumCulled=false;

  const uniforms={
    albedo:{value:mesh.material.map},
    light:{value:new T.Vector3(0.2,0.85,0.45).normalize()},
    toon:{value:true},
  };
  const ink=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const cast=new T.ShaderMaterial({
    uniforms,vertexShader,defines:{CAST:1},
    side:T.DoubleSide,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
  });

  const mixer=new T.AnimationMixer(scene);
  const actions=new Map();
  for(const clip of animations){
    const action=mixer.clipAction(clip);
    action.setLoop(T.LoopOnce,1);
    action.clampWhenFinished=true;
    action.paused=true;
    action.play();
    action.setEffectiveWeight(0);
    action.enabled=false;
    actions.set(clip.name,action);
  }

  const camera=new T.OrthographicCamera(
    -width/2/camScale,width/2/camScale,ground/camScale,(ground-height)/camScale,.01,20
  );
  const surface=new T.WebGLRenderTarget(width*samples,height*samples,nearest);
  const block={value:samples};
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{surface:{value:surface.texture},toon:uniforms.toon,block},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:resolveShader,
  }));
  resolve.frustumCulled=false;

  const targets=[],clear=new T.Color();
  const shadow=new T.WebGLRenderTarget(width,height,nearest);
  const history=diveHistory(targets);
  if(caster){
    caster.ink.value=shadow.texture;
    caster.inkGrid.value.set(1,1);
    caster.inkGround.value=ground;
  }
  const sun=new T.Vector3(.71,-.82,0);

  // Pick the active ActionMeshV2 clip name + normalized phase u ∈ [0, 1] from live Player state.
  function selectPose(player,t,action,state,preview){
    // 1. Direct showcase preview (from 옵션 → 연습 33종 시연 or ?demo=<clip>)
    if(preview?.clip && actions.has(preview.clip)){
      const m=clipMeta[preview.clip];
      const dur=Math.max(.35,m?.duration||1.2);
      const rate=m?.loop?1:1.35;
      const u=m?.loop?wrap((t*rate)/dur):clamp01(((t*rate)%(dur+.45))/dur);
      return {clip:preview.clip,u,blend:.10};
    }

    // 2. Death / Knockdown -> down
    if(player.dead>0){
      // Collapse onto the ground quickly (first 55% of dead timer), then stay collapsed
      return {clip:'down',u:clamp01(player.dead/.55),blend:.08};
    }
    if(player.knockdown>0){
      // Collapse through 0..0.72 then rise cleanly
      const u=player.knockdown<.72?player.knockdown/.72:1-(player.knockdown-.72)/.28*.7;
      return {clip:'down',u:clamp01(u),blend:.07};
    }

    // 3. Light hit / Heavy hit -> hit / hitHard
    if(player.hit>0){
      const cname=player.hitForce?'hitHard':'hit';
      return {clip:cname,u:clamp01(player.hit),blend:.045};
    }

    // 4. Flask heal -> drink (sync gulp peak to swallowAt = 0.58)
    if(player.drink>0){
      const m=clipMeta.drink;
      return {clip:'drink',u:warpImpact(player.drink,swallowAt,m?.impactPhase??.55),blend:.09};
    }

    // 5. Spacebar Parry -> parry
    if(player.parrying && player.atk){
      const m=clipMeta.parry;
      return {clip:'parry',u:warpImpact(player.atkT,pilot.atk3.impact,m?.impactPhase??.48),blend:.04};
    }

    // 6. Specials (power1 / power2 / power3 + power3 landing!)
    if(player.atk && powers[player.atk]){
      const pname=player.atk,spec=powers[pname],m=clipMeta[pname];
      const gImp=(spec.contacts[0]??spec.dur*.5)/spec.dur;
      if(pname==='power3'){
        // Reserve final 18% of power3 clip for post-dash landing cushion
        const dashU=warpImpact(player.atkT,quickStart/spec.dur,m?.impactPhase??.54);
        return {clip:'power3',u:dashU*.84,blend:.05};
      }
      return {clip:pname,u:warpImpact(player.atkT,gImp,m?.impactPhase??.5),blend:.06};
    }
    if(player.landing?.pose){
      const age=clamp01(landingAge(player)/landingDuration);
      return {clip:'power3',u:.84+.16*age,blend:.05};
    }

    // 7. Basic 5-hit combo (atk1~atk5) & 5 Heavy finishers (heavy1~heavy5)
    if(player.atk){
      const cname=player.atk==='atk_heavy'?'heavy'+(player._atkChainFrom||1):player.atk;
      const track=pilot[player.atk]||pilot.atk_heavy;
      const m=clipMeta[cname];
      if(cname==='atk4'){
        // Rise into inverted backflip apex, hold apex at cancel window
        const hoverStart=m?.hoverStart??.46;
        return {clip:'atk4',u:warpImpact(player.atkT,track.impact,m?.impactPhase??hoverStart),blend:.05};
      }
      return {clip:cname,u:warpImpact(player.atkT,track.impact,m?.impactPhase??.55),blend:.05};
    }

    // 8. 4th hit airborne hover window -> smooth landing
    if(player.comboStep===4 && player.comboWindow>0){
      const m=clipMeta.atk4;
      const h0=m?.hoverStart??.46,h1=m?.hoverEnd??.60;
      const {fallStart,contact}=fourthLanding;
      const left=player.comboWindow;
      if(left>fallStart){
        const w=clamp01((.38-left)/(.38-fallStart));
        return {clip:'atk4',u:h0+(h1-h0)*w,blend:.06};
      }
      const drop=clamp01((fallStart-left)/Math.max(.01,fallStart));
      return {clip:'atk4',u:h1+(1-h1)*drop,blend:.06};
    }

    // 9. Dodge / Roll / Side-Roll / Backstep / Dash
    if(player.roll>0){
      if(player.backstep)return {clip:'backstep',u:clamp01(player.roll),blend:.045};
      if(player.rollSide<0)return {clip:'screwLeft',u:clamp01(player.roll),blend:.045};
      if(player.rollSide>0)return {clip:'screwRight',u:clamp01(player.roll),blend:.045};
      return {clip:'roll',u:clamp01(player.roll),blend:.05};
    }
    if(player.dashSide>0){
      return {clip:player.sideDir>=0?'screwLeft':'screwRight',u:clamp01(player.dashSide),blend:.045};
    }
    if(player.dashFwd>0){
      return {clip:'power3',u:clamp01(player.dashFwd),blend:.045};
    }

    // 10. Guard, Guard-Reflect, Guard-Walk
    if(player.guardWeight>.05){
      // Just-guard / blocked orb or boss strike -> reflect!
      if(player.blockDelay>0){
        return {clip:'reflect',u:clamp01(1-player.blockDelay/.25),blend:.04};
      }
      if(player.orbs?.burst){
        return {clip:'reflect',u:clamp01(1-player.orbs.burst/.25),blend:.04};
      }
      const moving=player.velocity.lengthSq()>.001;
      if(moving){
        const step=wrap(player.step/(2*Math.PI));
        return {clip:'guardwalk',u:step,blend:.09};
      }
      if(player.guardAge<.24){
        return {clip:'guard',u:clamp01(player.guardAge/.24),blend:.07};
      }
      const dur=clipMeta.guardLoop?.duration||.42;
      return {clip:'guardLoop',u:wrap((player.guardAge-.24)/dur),blend:.08};
    }

    // 11. Electric Charge (enter -> loop -> release)
    const combat=player.combat;
    if(combat?.charging || combat?.release>0){
      if(!combat.charging){
        const u=clamp01(combat.release/.18);
        return {clip:'charge',u,blend:.08};
      }
      if(combat.chargeTime<.24){
        return {clip:'charge',u:clamp01(combat.chargeTime/.24),blend:.08};
      }
      const dur=clipMeta.chargeLoop?.duration||.67;
      return {clip:'chargeLoop',u:wrap((combat.chargeTime-.24)/dur),blend:.08};
    }

    // 12. Locomotion (crouch transition + walk / reverse / run / sideLeft / sideRight)
    const moving=player.velocity.lengthSq()>.0001;
    const step=wrap(player.step/(2*Math.PI));
    if(player.stance>0 && (moving || player.stance>.12)){
      // Smooth upright -> all-fours drop on start & rise on stop (for forward/run)
      const isStrafe=player.strafing && !player.runningForward && Math.abs(player.gaitSide)>.45;
      const isReverse=player.strafing && !player.runningForward && player.gaitForward<-.35 && !isStrafe;
      if(!isStrafe && player.stance<.65){
        return {clip:'crouchDown',u:clamp01(player.stance/.65),blend:.07};
      }
      if(isStrafe){
        return {clip:player.gaitSide>0?'sideLeft':'sideRight',u:step,blend:.09};
      }
      if(isReverse){
        // movement.js decrements player.step when walking backward; reverse clip is already
        // time-reversed so advancing (1 - step) plants paws forward-to-back with zero slip.
        return {clip:'reverse',u:wrap(1-step),blend:.09};
      }
      if(player.runBlend>.5){
        return {clip:'run',u:step,blend:.09};
      }
      return {clip:'walk',u:step,blend:.09};
    }

    // 13. Exhausted panting -> tired
    if(player.exhausted>0){
      const dur=clipMeta.tired?.duration||.92;
      return {clip:'tired',u:wrap(t/dur),blend:.12};
    }

    // 14. Default upright Idle breathing loop
    const idleClock=player.afterFifth??t;
    const dur=clipMeta.idle?.duration||1.42;
    return {clip:'idle',u:wrap(idleClock/dur),blend:.11};
  }

  // Smooth clip crossfade state
  let activeClip='idle',activeU=0;
  let prevClip=null,prevU=0,blendAge=1,blendDur=.09,prevTime=null;
  let lastKey='';

  function applyPose(pose,t){
    const dt=prevTime==null?0:Math.max(0,Math.min(.1,t-prevTime));
    prevTime=t;
    if(pose.clip!==activeClip){
      prevClip=activeClip;
      prevU=activeU;
      blendAge=0;
      blendDur=pose.blend??.08;
      activeClip=pose.clip;
    }
    activeU=pose.u;
    if(prevClip){
      blendAge+=dt;
      if(blendAge>=blendDur)prevClip=null;
    }

    // Disable all inactive actions so mixer only evaluates 1–2 clips (ultra fast!)
    for(const [name,a] of actions){
      if(name!==activeClip && name!==prevClip){
        if(a.enabled){a.setEffectiveWeight(0);a.enabled=false;}
      }
    }
    const wCurr=prevClip?smoothstep(blendAge,0,blendDur):1;
    const aCurr=actions.get(activeClip);
    if(aCurr){
      aCurr.enabled=true;
      aCurr.time=clamp01(activeU)*aCurr.getClip().duration;
      aCurr.setEffectiveWeight(wCurr);
    }
    if(prevClip && prevClip!==activeClip){
      const aPrev=actions.get(prevClip);
      if(aPrev){
        aPrev.enabled=true;
        aPrev.time=clamp01(prevU)*aPrev.getClip().duration;
        aPrev.setEffectiveWeight(1-wCurr);
      }
    }
    mixer.update(0);
    scene.updateMatrixWorld(true);
  }

  function drawView(slot,dir,pitch){
    const w=width*samples/block.value,h=height*samples/block.value;
    const target=targets[slot]??=new T.WebGLRenderTarget(w,h,{...nearest,depthBuffer:false});
    target.setSize(w,h);
    target.texture.userData.contactRow=ground;
    camera.rotation.x=-pitch*Math.PI/180;
    camera.position.set(0,0,6).applyQuaternion(camera.quaternion);
    scene.rotation.y=dir*Math.PI/4;
    renderer.setRenderTarget(surface);
    renderer.render(scene,camera);
    renderer.setRenderTarget(target);
    renderer.render(resolve,camera);
  }

  function render(player,t,dir,pitch,compare,show,action,state,preview){
    const slope=caster?.shadowSlope?.value||sun;
    const az=player.yaw-Math.atan2(-slope.x,-slope.y);
    const pose=selectPose(player,t,action,state,preview);
    const trail=history(player,!compare&&action==='atk5');
    // P cycles 144x104 -> 216x156 -> 288x208 in dot mode; dots=false renders full 864x624 crisp 3D
    const size=style.dots?[6,4,3][style.density]:1;
    const blending=prevClip!==null||pose.clip!==activeClip;
    const key=[
      pose.clip,Math.round(pose.u*120),blending?Math.round(t*60):0,
      dir,pitch,compare,style.toon,size,Math.round(az*64)
    ].join('/');

    if(key!==lastKey){
      const prevTarget=renderer.getRenderTarget(),prevAlpha=renderer.getClearAlpha();
      renderer.getClearColor(clear);
      try{
        renderer.setClearColor(0,0);
        uniforms.toon.value=style.toon;
        block.value=size;
        applyPose(pose,t);

        const r=Math.hypot(slope.x,slope.y);
        uniforms.light.value.set(-r*Math.sin(az),1,r*Math.cos(az)).normalize();

        // 1. Directional cast shadow onto meadow grass
        camera.rotation.x=0;
        camera.position.set(0,0,6);
        mesh.material=cast;
        scene.rotation.y=az;
        renderer.setRenderTarget(shadow);
        renderer.render(scene,camera);

        // 2. Visible Pikachu pass (single view or 3-view comparison)
        mesh.material=ink;
        drawView(0,compare?2:dir,pitch);
        if(compare){
          drawView(1,0,pitch);
          drawView(2,4,pitch);
        }
        lastKey=key;
      }finally{
        renderer.setRenderTarget(prevTarget);
        renderer.setClearColor(clear,prevAlpha);
      }
    }
    show(targets[0],ground,compare?targets[1]:null,compare?targets[2]:null,trail);
  }

  // Stride cadence calibrated to measured ActionMeshV2 symmetrized paw stance travel
  // (walk ~0.56 m/cycle, run ~1.22 m/cycle) so paws grip the meadow grass with zero drag!
  render.strides={
    walk:.56,run:1.22,sideWalk:.56,sheetClock:false,sheetRoll:true,
    pace:{walk:2.35,run:4.75},
  };
  return render;
}
