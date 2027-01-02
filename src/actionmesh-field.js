// Live 3D ActionMeshV2 Pikachu renderer for PoketSoul (33+ refined motions).
// Renders a 24K-tri, 192-bone GLB with smooth crossfades, impact-synced combat
// timing, directional meadow shadows, and toggleable HD-2D toon/dot vs smooth 3D.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {pilot} from './attacks.js';
import {powers,landingAge,landingDuration} from './power.js';
import {warpImpact,comboPhase,powerPhase,dashLanding,forwardRollPhase} from './actionmesh-timing.js';
import {parryRecovery,missPoseTime,rollDuration} from './movement.js';
import {swallowAt} from './vitals.js';
import {diveHistory} from './tripo-motion.js';
import {bytes} from './asset.js';
import {snapCameraAngle} from './world3d.js';
import {spriteLightGLSL} from './sprite-ink.js';
import {strikeAt} from './pump-motion.js';
import {fitMuzzle} from './jaw-rig.js';
import {landHero,phrase} from './pose-weight.js';
import {express} from './expression.js';
import {createPosePlayer,groundGait} from './actionmesh-playback.js';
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
  ${spriteLightGLSL}
  uniform bool spriteInk;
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
      color=spriteInk?spriteFill(color,spriteLight(vN),false):palette(color,key);
    }else{
      float rim=pow(1.-max(0.,vN.z),2.6)*.14;
      float spec=pow(max(0.,key),18.)*.05;
      color=clamp(color*(.82+.24*key)+vec3(1.,.97,.88)*(rim+spec),0.,1.);
    }
    gl_FragColor=vec4(color,clamp(depth,.02,.98));
  }`;

const resolveShader=`
  ${spriteLightGLSL}
  uniform bool spriteInk;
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
    if(glints>=cover*.28)best.rgb=spriteInk?ink_white:vec3(1.);
    else if(dark>=cover*.24)best.rgb=spriteInk?ink_ink:vec3(.105,.067,.085);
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
        gl_FragColor=vec4(spriteInk?(aD.a>aU.a?ink_warm:ink_ink):vec3(.151,.082,.086),1.);
        return;
      }
      // Subtle depth-step crease accent (arms/ears/tail crossing body)
      if(c.a>0.&&c.r>.65&&c.g>.32&&(closest-c.a)>.068){
        c.rgb=spriteInk?ink_ochre:mix(c.rgb,vec3(.506,.22,.054),.65);
      }
    }
    if(c.a==0.)discard;
    gl_FragColor=vec4(c.rgb,1.);
  }`;

const wrap=x=>x-Math.floor(x);
const clamp01=x=>Math.max(0,Math.min(1,x));

export const ACTIONMESH_MOTIONS=[
  ['idle','기본 이동·회피 · 대기 (2발)'],
  ['crouchDown','기본 이동·회피 · 달리기 준비'],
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
  ['guardLoop','방어·패링·충전 · 방어 유지'],
  ['guardwalk','방어·패링·충전 · 방어 걸음'],
  ['charge','방어·패링·충전 · 전기 충전'],
  ['chargeLoop','방어·패링·충전 · 충전 유지'],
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

export async function actionmeshField(renderer,caster,style,worldScene=null,world3d=null){
  const {scene,animations,parser}=await new GLTFLoader().parseAsync(await bytes(model),'');
  const extras=parser.json.extras||{};
  const clipMeta=extras.clips||{};
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true);
  mesh.frustumCulled=false;

  // Direct 3D World Mode: mount Pikachu SkinnedMesh directly into the live 3D scene
  // with real 3D shadow casting, 2D-authentic palette, and soft brushed ink outlines!
  let worldGroup=null,worldMat=null;
  if(worldScene&&world3d){
    const tex=mesh.material.map;
    if(tex){tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.needsUpdate=true;}
    worldMat=world3d.createCharacterMaterial('pikachu',tex);
    mesh.material=worldMat;
    fitMuzzle(mesh);
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    worldGroup=new T.Group();
    worldGroup.name='피카츄3D';
    worldGroup.scale.setScalar(1.284);
    worldGroup.renderOrder=4;
    worldGroup.add(scene);
    worldScene.add(worldGroup);
    world3d.registerOutlined(worldGroup,1.0,'pikachu');
  }

  const uniforms={
    albedo:{value:mesh.material.map},
    light:{value:new T.Vector3(0.2,0.85,0.45).normalize()},
    toon:{value:true},
    spriteInk:{value:false},
  };
  const ink=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader});
  const cast=new T.ShaderMaterial({
    uniforms,vertexShader,defines:{CAST:1},
    side:T.DoubleSide,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',
  });

  const {applyPose,blending,hasClip}=createPosePlayer(scene,mesh,animations,style);

  const camera=new T.OrthographicCamera(
    -width/2/camScale,width/2/camScale,ground/camScale,(ground-height)/camScale,.01,20
  );
  const surface=new T.WebGLRenderTarget(width*samples,height*samples,nearest);
  const block={value:samples};
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{surface:{value:surface.texture},toon:uniforms.toon,spriteInk:uniforms.spriteInk,block},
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

  let chargePeak=0;
  // Pick the active ActionMeshV2 clip name + normalized phase u ∈ [0, 1] from live Player state.
  function selectPose(player,t,action,state,preview){
    // 1. Direct showcase preview (from 옵션 → 모션 시연 or ?demo=<clip>)
    if(preview?.clip && hasClip(preview.clip)){
      if(preview.clip==='roll'){
        const phase=(t%(rollDuration+.48))/rollDuration;
        return phase<1?{clip:'roll',u:forwardRollPhase(phase),blend:.045}
                      :{clip:'idle',u:wrap(t/clipMeta.idle.duration),blend:.08};
      }
      const m=clipMeta[preview.clip];
      const dur=preview.clip==='run'?render.strides.run/render.strides.pace.run:Math.max(.35,m?.duration||1.2);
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
      // First contact at .52 of the airborne clock, then settle before pushing up.
      const k=player.knockdown;
      const u=k<.52?.75*T.MathUtils.smoothstep(k,0,.52):
        k<.72?.75+.25*T.MathUtils.smoothstep(k,.52,.72):1-T.MathUtils.smoothstep(k,.72,1);
      return {clip:'down',u,fallTime:k,blend:.06};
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

    // 5. Timed parry -> parry
    if(player.parrying && player.atk){
      const m=clipMeta.parry;
      return {clip:'parry',u:warpImpact(player.atkT,pilot.atk3.impact,m?.impactPhase??.48),blend:.04};
    }

    // 6. Specials (power1 / power2 / power3 + power3 landing!)
    if(player.atk && powers[player.atk]){
      const clip=player.atk;
      return {clip,u:powerPhase(clip,player.atkT,clipMeta[clip]),blend:clip==='power3'?.05:.06};
    }
    if(player.landing?.pose){
      const age=clamp01(landingAge(player)/landingDuration);
      return {clip:'power3',u:dashLanding+(1-dashLanding)*age,blend:.05};
    }

    if(player.parryMiss>parryRecovery-missPoseTime&&!player.busy()&&!player.jump&&player.speed<.2){
      const u=(parryRecovery-player.parryMiss)/missPoseTime;
      return {clip:'guard',u:.62*Math.sin(Math.PI*u),blend:.045};
    }
    // 7. Basic 5-hit combo (atk1~atk5) & 5 Heavy finishers (heavy1~heavy5)
    if(player.atk){
      const cname=player.atk==='atk_heavy'?'heavy'+(player._atkChainFrom||1):player.atk;
      const track=pilot[player.atk]||pilot.atk_heavy;
      const m=clipMeta[cname];
      if(cname==='atk3'||cname==='atk4'||cname==='atk5'){
        return {clip:cname,u:comboPhase(cname,player,m),blend:.06};
      }
      return {clip:cname,u:warpImpact(player.atkT,track.impact,m?.impactPhase??.55),blend:.05};
    }

    // 8. 4th hit airborne hover window -> smooth landing
    if(player.comboStep===4 && player.comboWindow>0){
      return {clip:'atk4',u:comboPhase('atk4',player,clipMeta.atk4),blend:.06};
    }

    // 9. Dodge / Roll / Side-Roll / Backstep / Dash
    if(player.roll>0){
      if(player.backstep)return {clip:'backstep',u:clamp01(player.roll),blend:.045};
      if(player.rollSide<0)return {clip:'screwLeft',u:clamp01(player.roll),blend:.045};
      if(player.rollSide>0)return {clip:'screwRight',u:clamp01(player.roll),blend:.045};
      return {clip:'roll',u:forwardRollPhase(player.roll),blend:.045};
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
      if(!player.guarding){
        return {clip:'guard',u:Math.min(player.guardBlend,player.guardAge/.24),blend:.07};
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
        return {clip:'charge',u:u*chargePeak,blend:.08};
      }
      chargePeak=clamp01(combat.chargeTime/.24);
      if(combat.chargeTime<.24){
        return {clip:'charge',u:chargePeak,blend:.08};
      }
      const dur=clipMeta.chargeLoop?.duration||.67;
      return {clip:'chargeLoop',u:wrap((combat.chargeTime-.24)/dur),blend:.08};
    }

    // 12. Locomotion (crouch transition + walk / reverse / run / sideLeft / sideRight)
    if(player.stance>0)return groundGait(player);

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

  let lastKey='';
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

  function render(player,t,dir,pitch,compare,show,action,state,preview,continuing,_customPose,worldExtras){
    const clash=worldExtras?.contest;
    let pose;
    if(clash){
      const launch=clash.release+.21;
      const clip=launch<0?'chargeLoop':launch<.24?'guard':'guardLoop';
      const u=clip==='guard'?launch/.24:wrap((launch<0?clash.age:launch-.24)/(clipMeta[clip]?.duration||.6));
      pose={clip,u,blend:.07};
      if(!clash.won&&clash.finish>=strikeAt){
        const flinch=T.MathUtils.smoothstep(clash.finish,strikeAt,strikeAt+.22);
        pose={clip:'hit',u:.26*flinch,blend:.065};
      }
    }else pose=selectPose(player,t,action,state,preview);

    // Direct 3D World Mode: pose SkinnedMesh directly in world space!
    if(worldGroup&&worldMat){
      phrase(pose,clipMeta[pose.clip]);
      applyPose(pose,t,player.hitStop>0);
      express(mesh,pose,t,null,Infinity,clash);
      worldGroup.visible=true;
      worldGroup.userData.activeVisible=true;
      worldGroup.position.set(
        player.position.x+(action==='sidestep'?(state.motion.x||0):0),
        // The forward roll already contains the airborne translation. Keep
        // player.height for gameplay and effects, never apply it twice here.
        pose.clip==='roll'?0:(worldExtras?.y??player.height),
        player.position.z+(action==='sidestep'?(state.motion.z||0):0)
      );
      const rawYaw=compare?Math.PI/2:player.yaw;
      const turn=clash||compare||player.atk?rawYaw:snapCameraAngle(rawYaw,worldExtras?.az,style.angleStep);
      worldGroup.rotation.set(0,turn,0,'YXZ');
      if(pose.clip==='down'||pose.clip==='hitHard')landHero(worldGroup,mesh,turn,pose);
      const ex=worldMat.userData.extra;
      ex.uToon.value=style.toon;
      ex.uSpriteInk.value=style.dots&&style.spriteInk!==false;
      ex.uCharge.value=worldExtras?.charge??0;
      ex.uBoost.value=worldExtras?.boost?1:0;
      ex.uFade.value=player.fade??0;
      return pose;
    }

    const slope=caster?.shadowSlope?.value||sun;
    const az=player.yaw-Math.atan2(-slope.x,-slope.y);
    const trail=history(player,!compare&&action==='atk5');
    // P cycles 144x104 -> 216x156 -> 288x208 in dot mode; dots=false renders full 864x624 crisp 3D
    const size=style.dots?[6,4,3][style.density]:1;
    const key=[
      pose.clip,Math.round(pose.u*120),blending(pose)||pose.layers?Math.round(t*60):0,
      dir,pitch,compare,style.toon,style.spriteInk,size,Math.round(az*64)
    ].join('/');

    if(key!==lastKey){
      const prevTarget=renderer.getRenderTarget(),prevAlpha=renderer.getClearAlpha();
      renderer.getClearColor(clear);
      try{
        renderer.setClearColor(0,0);
        uniforms.toon.value=style.toon;
        uniforms.spriteInk.value=style.toon&&style.dots&&style.spriteInk!==false;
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

  // The packed rig only has numbered joints. Sample the outer corner of
  // the lightning bolt after skinning, including during the spin blend.
  if(worldGroup){
    const pos=mesh.geometry.attributes.position;
    let tip=0;
    for(let i=1;i<pos.count;i++)if(pos.getZ(i)<pos.getZ(tip))tip=i;
    render.pulse=out=>worldGroup.localToWorld(out.set(0,.48,.36));
    render.tailTip=out=>{
      worldGroup.updateMatrixWorld(true);
      return mesh.getVertexPosition(tip,out).applyMatrix4(mesh.matrixWorld);
    };
  }
  // World distance per cycle of the packed four-paw bound.
  render.strides={
    walk:.56,run:1.44,sideWalk:.56,sheetClock:false,sheetRoll:true,
    pace:{walk:2.35,run:4.75},
  };
  return render;
}
