// Independent 16-turret 2D sprite array for Gigantamax Blastoise.
// Each cannon selects from 112 pre-baked angle-indexed pixel-art cells (16 screen yaw x 7 depth tilt),
// slews smoothly in 3D to track Pikachu, telescopes & recoils on attack beats, depth-sorts against
// the Gigantamax body, and drives water.ports so beams & tracers emerge from exact moving muzzles.
import * as T from 'three';
import turretMainUrl from '../sprites/companion/gmax/turret_main.png';
import turretMedUrl from '../sprites/companion/gmax/turret_medium.png';
import turretSmallUrl from '../sprites/companion/gmax/turret_small.png';
import turretMeta from '../sprites/companion/gmax/turrets.json';
import gmaxArt from '../sprites/companion/gmax/gmax.json';
import {arsenal,sweepReach,sweepStart} from './gmax-fire.js';
import {groupOf,rallyBlast} from './fortress.js';
import {between} from './giant-arena.js';
import {nightLightGLSL} from './night.js';
import {heroWindow,projectWindow,windowGLSL} from './hero-window.js';

const {MathUtils}=T;
const smooth=MathUtils.smoothstep;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const tau=Math.PI*2;
const SPOKES=[0,8,-3,3,-4,4,-7,7,-1,1,-2,2,-5,5,-6,6];
const TILT_DEGS=turretMeta.tiltDegs; // [75, 50, 25, 0, -25, -50, -75]
const YAW_STEPS=turretMeta.yawSteps; // 16

// 16 turret specifications anchored directly onto the stripped brown carapace ellipsoid
// (measured analytically at 24.55 px/m from gmax_0/gmax_30: center [0, 4.15, -0.65], radii [2.25, 2.55, 1.75]).
// Every socket sits solidly inside the dorsal brown dome (r^2 < 0.92) so brown mount domes fuse
// seamlessly into the carapace with zero sky gaps from front, 3/4, side, and rear angles!
const STANDING_OFFSETS=[
  [0,     6.65, -0.48], // 0: giant central main bore welded onto top carapace crown
  [0,     5.25, -1.60], // 1: rear-center secondary seated on upper-rear brown dome
  [-1.72, 5.80, -0.55], [1.72, 5.80, -0.55], // 2..3: upper shoulder pair emerging from brown rim
  [-1.92, 4.65, -1.25], [1.92, 4.65, -1.25], // 4..5: mid flank pair
  [-1.42, 3.60, -1.65], [1.42, 3.60, -1.65], // 6..7: lower rear pair
  [-2.22, 5.25, -0.80], [2.22, 5.25, -0.80], // 8..9: outer upper smalls
  [-2.22, 4.30, -0.95], [2.22, 4.30, -0.95], // 10..11: outer mid smalls
  [-1.85, 3.40, -1.30], [1.85, 3.40, -1.30], // 12..13: outer lower smalls
  [-1.08, 6.28, -0.68], [1.08, 6.28, -0.68], // 14..15: crown twin smalls welded onto brown crown peaks
];
// Dedicated seated-shell layout for `salvo_seat` (actual 2D dome: y=[1.8..7.8]m, halfW=3.4m):
// Covers every upper/mid/lower carapace socket symmetrically across the entire circular shell!
const SALVO_OFFSETS=[
  [0,     6.75,  1.35], // 0: giant central main bore covering upper-center dome socket
  [0,     2.85,  1.65], // 1: lower-center secondary
  [-1.52, 5.85,  1.55], [1.52, 5.85,  1.55], // 2..3: upper inner pair
  [-1.92, 4.55,  1.72], [1.92, 4.55,  1.72], // 4..5: mid inner pair
  [-1.38, 3.25,  1.65], [1.38, 3.25,  1.65], // 6..7: lower inner pair
  [-2.42, 5.55,  1.25], [2.42, 5.55,  1.25], // 8..9: upper outer smalls
  [-2.72, 4.38,  1.35], [2.72, 4.38,  1.35], // 10..11: mid outer smalls
  [-2.25, 3.12,  1.30], [2.25, 3.12,  1.30], // 12..13: lower outer smalls
  [-1.08, 7.02,  1.15], [1.08, 7.02,  1.15], // 14..15: top crown twin smalls
];
// Dedicated 360° spinning-disc layout for `radial_spin` (actual 2D disc: y=[1.5..5.70]m, halfW=3.2m)
const RADIAL_OFFSETS=SPOKES.map((sp,i)=>{
  if(i===0)return [0,5.55,0];
  const a=sp*Math.PI/8,rad=i<=7?2.40:2.90,y=i<=7?4.45:3.20;
  return [Math.sin(a)*rad,y,Math.cos(a)*rad];
});

const PORT_SPECS=STANDING_OFFSETS.map(([lx,ly,lz],i)=>{
  const tier=i===0?'main':i<=7?'medium':'small';
  let rx=lx*0.26, ry=i===0?0.78:i===1?0.68:0.56, rz=i===0?0.62:i===1?-0.73:lz*0.28;
  const rlen=Math.hypot(rx,ry,rz)||1;
  return {
    i,tier,
    offset:[lx,ly,lz],
    salvoOffset:SALVO_OFFSETS[i],
    radialOffset:RADIAL_OFFSETS[i],
    rest:new T.Vector3(rx/rlen,ry/rlen,rz/rlen),
    reach:i===0?1.95:i<=7?1.25:0.88,
    maxExtension:i===0?0.36:i<=7?0.24:0.18,
    maxSwingRad:i===0?1.42:1.22,
    slewRate:i===0?5.8:4.4+(i%5)*0.95,
    r:i===0?0.08:i<=7?0.045:0.03,
  };
});

// Pose-dependent shell pitch & height transform so all 16 sockets stay seated on the carapace.
function poseTransform(poseName,time){
  switch(poseName){
    case 'salvo_seat':
      // SALVO_OFFSETS already face forward (+Z) toward Pikachu!
      return {layout:'salvo', yawAdd:0, pitchX:0, yMul:1, yOff:0, zOff:0, rMul:1};
    case 'radial_spin':
      return {layout:'radial', yawAdd:time*11, pitchX:0, yMul:1, yOff:0, zOff:0, rMul:1};
    case 'laser_fire':
      return {layout:'stand', yawAdd:0, pitchX:0.04, yMul:1.00, yOff:0.12, zOff:0.08, rMul:1};
    case 'gauntlet_raise':
    case 'roar':
      return {layout:'stand', yawAdd:0, pitchX:0, yMul:0.99, yOff:0.04, zOff:0, rMul:1};
    case 'gauntlet_slam':
    case 'march_headbutt':
    case 'stampede_rush':
      return {layout:'stand', yawAdd:0, pitchX:0.08, yMul:0.96, yOff:0.04, zOff:0.12, rMul:1};
    case 'gauntlet_l':
    case 'gauntlet_r':
    case 'stampede_scrape':
      return {layout:'stand', yawAdd:0, pitchX:0.05, yMul:0.98, yOff:0.08, zOff:0.10, rMul:1};
    case 'stun':
      return {layout:'stand', yawAdd:0, pitchX:0.18, yMul:0.76, yOff:-0.40, zOff:0.10, rMul:0.96};
    case 'fell':
      return {layout:'stand', yawAdd:0, pitchX:-0.65, yMul:0.55, yOff:-0.60, zOff:-0.45, rMul:0.95};
    default:
      return {layout:'stand', yawAdd:0, pitchX:0, yMul:1, yOff:0, zOff:0, rMul:1};
  }
}

export function createGmaxTurrets(scene,canvas,night,load,heroRoot){
  const textures={
    main:load(turretMainUrl),
    medium:load(turretMedUrl),
    small:load(turretSmallUrl),
  };
  const geometry=new T.PlaneGeometry(1,1);
  const viewDir=new T.Vector3();
  const tmpA=new T.Vector3(),tmpB=new T.Vector3(),tmpC=new T.Vector3();
  const bossWorldPos=new T.Vector3();

  // Create 16 independent pixel-aligned turret billboard meshes with true 3D depth sorting
  const turrets=PORT_SPECS.map(spec=>{
    const tierInfo=turretMeta.tiers[spec.tier];
    const uniforms={
      ...(night?.uniforms??{}),
      atlas:{value:textures[spec.tier]},
      index:{value:new T.Vector4(0,3,YAW_STEPS,TILT_DEGS.length)},
      cellSize:{value:new T.Vector2(tierInfo.w,tierInfo.h)},
      screenSize:{value:new T.Vector2(canvas.width,canvas.height)},
      artScale:{value:1},
      charge:{value:0},
      steel:{value:-1},
      fade:{value:0},
      cover:{value:0},
      heat:{value:0},
      heatColor:{value:new T.Vector3(1.0,0.45,0.12)},
      bossFoot:{value:new T.Vector3()},
      depthOffset:{value:-0.00024},
      ...heroWindow(),
    };
    const mat=new T.ShaderMaterial({
      uniforms,
      defines:night?{NIGHT:1}:{},
      vertexShader:`
        uniform vec4 index;
        uniform vec2 screenSize;
        uniform vec2 cellSize;
        uniform float artScale;
        uniform vec3 bossFoot;
        uniform float depthOffset;
        varying vec2 coord;
        #ifdef NIGHT
        varying vec3 surface;
        #endif
        void main(){
          vec4 pivot=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
          vec4 refPt=projectionMatrix*modelViewMatrix*vec4(0.,.97,0.,1.);
          float ratio=screenSize.y/180.*6.32/max(.5,refPt.w);
          vec2 px=round((.5+pivot.xy/pivot.w*.5)*screenSize);
          vec2 p=position.xy*cellSize*artScale;
          #ifdef NIGHT
          vec3 right=vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x);
          vec3 up=vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y);
          surface=modelMatrix[3].xyz+(right*p.x+up*p.y)*(2.*6.32/180.)/projectionMatrix[1].y;
          #endif
          pivot.xy=(2.*(px+p*ratio)/screenSize-1.)*pivot.w;
          // Anchor depth strictly relative to the boss body plane (bossFoot), never skewed by turret height Y!
          vec4 bossClip=projectionMatrix*viewMatrix*vec4(bossFoot,1.);
          pivot.z=(bossClip.z/bossClip.w+depthOffset)*pivot.w;
          gl_Position=pivot;
          coord=(index.xy+vec2(uv.x,1.-uv.y))/index.zw;
        }`,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D atlas;
        uniform float charge,steel,fade,cover,heat;
        uniform vec3 heatColor;
        ${windowGLSL}
        uniform vec4 index;
        #ifdef NIGHT
        varying vec3 surface;
        ${night?nightLightGLSL:''}
        #endif
        void main(){
          vec4 pixel=texture2D(atlas,coord);
          if(pixel.a<.5)discard;
          if(cover>0.&&gl_FragCoord.z<uWindow.w&&clearDot())discard;
          float ember=0.;
          if(fade>0.){
            vec2 texel=floor(coord*vec2(textureSize(atlas,0)));
            float grain=fract(sin(dot(texel,vec2(12.9898,78.233)))*43758.5453);
            float left=fract(coord.y*index.w)+.34*grain-1.36*fade;
            if(left<0.)discard;
            ember=1.-smoothstep(0.,.10,left);
          }
          // Bore interior heat glow when charging/firing (detects boreDeep #1d1428 & boreWall #2e223c)
          if(heat>.01&&pixel.r<.22&&pixel.g<.17&&pixel.b>pixel.g+.03){
            float core=pixel.r<.14?1.:.55;
            pixel.rgb=mix(pixel.rgb,mix(heatColor,vec3(1.,1.,.92),core*heat*.72),heat);
          }
          // Iron Defense steel glint across turrets
          float glint=0.;
          if(steel>=0.){
            vec2 uv=fract(coord*index.zw);
            float band=abs(uv.x+.42*uv.y-(.22+mod(steel,1.05)*1.35));
            glint=band<.03?.42:band<.08?.16:0.;
          }
          #ifdef NIGHT
          vec3 glow=lampLight(surface)*vec3(.51,.38,.09);
          pixel.rgb=pixel.rgb*vec3(.58,.62,.86)+glow*pixel.rgb+flyLight(surface)*pixel.rgb*vec3(.30,.38,.10);
          #endif
          pixel.rgb+=glint;
          pixel.rgb=mix(pixel.rgb,vec3(1.,.83,.36),ember);
          gl_FragColor=vec4(pixel.rgb+charge*vec3(.074,.083,.18),1.);
        }`
    });
    const mesh=new T.Mesh(geometry,mat);
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.renderOrder=3.55;
    scene.add(mesh);

    const port={
      socket:new T.Vector3(),
      joint:new T.Vector3(),
      tip:new T.Vector3(),
      direction:new T.Vector3(0,0,1),
      r:spec.r,
    };

    const state={
      spec,mesh,uniforms,port,
      curDir:new T.Vector3(0,0.6,0.8).normalize(),
      curExt:0,
      curRecoil:0,
      initialized:false,
    };

    // Select the exact angle-indexed 2D pixel sprite cell in camera view space right before draw!
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      if(uniforms.cover.value&&heroRoot)projectWindow(uniforms,heroRoot.position,camera,canvas.width,canvas.height);
      viewDir.copy(state.curDir).transformDirection(camera.matrixWorldInverse).normalize();
      // Screen roll: 0 = straight UP (+Y), clockwise toward RIGHT (+X) -> matches bake-gmax-turrets.mjs!
      let roll=Math.atan2(viewDir.x,viewDir.y);
      if(roll<0)roll+=tau;
      const yawIdx=Math.round(roll/(tau/YAW_STEPS))%YAW_STEPS;
      // Depth tilt: +90° = muzzle pointing straight at camera (+Z in view space!)
      const tiltDeg=Math.asin(clamp(viewDir.z,-1,1))*180/Math.PI;
      let bestTilt=0,bestErr=Infinity;
      for(let k=0;k<TILT_DEGS.length;k++){
        const err=Math.abs(tiltDeg-TILT_DEGS[k]);
        if(err<bestErr){bestErr=err;bestTilt=k;}
      }
      uniforms.index.value.set(yawIdx,bestTilt,YAW_STEPS,TILT_DEGS.length);
      // Strict horizontal XZ front/back classification against the boss centerline (unaffected by camera pitch/height!):
      // Top crown mounts (0, 14, 15) sit strictly ABOVE head/shoulders on the brown dome apex so they ALWAYS fuse on top
      // of the carapace ridge; side/rear turrets use XZ forward sign so near-side mounts sit on the dome and far-side tuck behind!
      const cx=camera.position.x-bossWorldPos.x,cz=camera.position.z-bossWorldPos.z;
      const clen=Math.hypot(cx,cz)||1;
      const dx=mesh.position.x-bossWorldPos.x,dz=mesh.position.z-bossWorldPos.z;
      const forward=(dx*cx+dz*cz)/clen;
      const isCrown=(spec.i===0||spec.i===14||spec.i===15)&&state.allowCrownFront;
      const inFront=isCrown||forward>0.04;
      uniforms.bossFoot.value.set(bossWorldPos.x,0,bossWorldPos.z);
      uniforms.depthOffset.value=inFront?-0.00028:0.00038;
    };

    return state;
  });

  const ports=turrets.map(t=>t.port);
  let lastTime=0;

  function hide(){
    for(const t of turrets)t.mesh.visible=false;
  }

  function update(target,water,poseName,time,visible,opts={}){
    const dt=lastTime?clamp(time-lastTime,0,0.05):0.016;
    lastTime=time;
    if(!visible||!target||!water){
      hide();
      return null;
    }
    const {cover=0,steel=-1,fade=0,charge=0,rattle=0,player=null}=opts;
    const m=water.clock.move,ct=water.clock.time;
    const sc=water.scale*0.5; // 1.0 at full Gigantamax scale=2
    const pt=poseTransform(poseName,time);
    const baseYaw=target.yaw+pt.yawAdd;
    const sy=Math.sin(baseYaw),cy=Math.cos(baseYaw);
    const sp=Math.sin(pt.pitchX),cp=Math.cos(pt.pitchX);
    const bpos=target.position;
    bossWorldPos.copy(bpos).setY(2.8*sc);

    // Determine live tracking aim point (Pikachu or active weapon lock target!)
    const aimPoint=tmpC;
    let mode='track'; // 'track' | 'salvo' | 'laser' | 'radial' | 'echo' | 'rally' | 'vertical' | 'droop'
    let deployTarget=0;
    const block=m===arsenal.salvo&&water.fire?between(bpos,water.fire.target):null;

    if(poseName==='stun'||poseName==='fell'){
      mode='droop';
    }else if(m===arsenal.radial){
      mode='radial';
      deployTarget=smooth(ct,0.25,1.2)*(1-smooth(ct,m.stop+0.2,m.recover));
    }else if(m===arsenal.salvo){
      mode='salvo';
      deployTarget=smooth(ct,0.45,1.55)*(1-smooth(ct,m.stop+0.15,m.recover));
      if(block)aimPoint.lerpVectors(bpos,water.fire.target,block.t).setY(1.48);
      else if(water.fire?.target)aimPoint.copy(water.fire.target);
      else if(player)aimPoint.copy(player.position).setY(0.68+(player.height??0));
      else aimPoint.set(bpos.x+sy*8,0.7,bpos.z+cy*8);
    }else if(m===arsenal.laser){
      mode='laser';
      deployTarget=smooth(ct,0.15,1.1)*(1-smooth(ct,m.stop+0.15,m.recover));
      const d=ct<m.release
        ?MathUtils.lerp(Math.max(sweepStart,bpos.distanceTo(water.fire?.target??player?.position??bpos)),sweepStart,smooth(ct,2.45,3.0))
        :sweepReach(water);
      const fn=water.fire?.n??{x:Math.sin(target.yaw),z:Math.cos(target.yaw)};
      aimPoint.set(bpos.x+fn.x*d,0.08,bpos.z+fn.z*d);
    }else if(m?.id==='echo'||m?.id==='rally'){
      mode=m.id;
      deployTarget=smooth(ct,0,0.6)*(1-smooth(ct,m.recover-0.55,m.recover));
      if(water.fire?.target)aimPoint.copy(water.fire.target);
      else if(player)aimPoint.copy(player.position).setY(0.68+(player.height??0));
      else aimPoint.set(bpos.x+sy*8,0.7,bpos.z+cy*8);
    }else if(m?.id==='fault'||m?.id==='gauntlet'){
      mode='vertical';
      deployTarget=smooth(ct,0,0.7)*(1-smooth(ct,m.recover-0.6,m.recover));
      if(player)aimPoint.copy(player.position).setY(0.7);
      else aimPoint.set(bpos.x+sy*8,0.7,bpos.z+cy*8);
    }else{
      // Idle, walk, roar, stampede, boxing, iron: live autonomous Pikachu tracking!
      mode='track';
      if(player)aimPoint.copy(player.position).setY(0.72+(player.height??0));
      else aimPoint.set(bpos.x+Math.sin(target.yaw)*8,0.72,bpos.z+Math.cos(target.yaw)*8);
    }

    // Visual scale matching the 2D Gigantamax sprite artScale (slightly tighter when standing so sockets fuse cleanly)
    const baseArtScale=water.scale*gmaxArt.scaleFactor*(pt.layout==='stand'?1.05:1.16);

    for(let i=0;i<turrets.length;i++){
      const tr=turrets[i],{spec,mesh,uniforms,port}=tr;
      const [ox,oy,oz]=pt.layout==='salvo'?spec.salvoOffset:pt.layout==='radial'?spec.radialOffset:spec.offset;

      // Rotate local socket offset by pose pitch around shell hub (~y=4.15m), then boss yaw
      const py0=(oy-4.15)*pt.yMul, pz0=oz;
      const ry=4.15*pt.yMul+(py0*cp-pz0*sp)+pt.yOff;
      const rz=(py0*sp+pz0*cp)+pt.zOff;
      const rx=ox*pt.rMul;

      const wx=bpos.x+(rx*cy+rz*sy)*sc+rattle*0.006;
      const wy=Math.max(0.45,ry*sc);
      const wz=bpos.z+(rz*cy-rx*sy)*sc;
      port.socket.set(wx,wy,wz);

      // Compute boss-rotated rest direction for this turret
      let restWorld;
      if(pt.layout==='salvo'){
        restWorld=tmpA.set(ox*0.24*cy+0.92*sy,(oy-3.4)*0.18+0.15,0.92*cy-ox*0.24*sy).normalize();
      }else{
        const rlx=spec.rest.x, rly=spec.rest.y*cp-spec.rest.z*sp, rlz=spec.rest.y*sp+spec.rest.z*cp;
        restWorld=tmpA.set(rlx*cy+rlz*sy,rly,rlz*cy-rlx*sy).normalize();
      }

      // Compute desired target direction & visual heat/recoil for this turret
      const goal=tmpB.copy(restWorld);
      let heat=0, hr=1.0, hg=0.45, hb=0.12;
      let recoilImpulse=0;
      let extGoal=deployTarget;

      if(mode==='droop'){
        goal.set(restWorld.x*0.9,-0.32,restWorld.z*0.9).normalize();
        extGoal=0;
      }else if(mode==='radial'){
        const ang=baseYaw+SPOKES[i]*Math.PI/8;
        goal.set(Math.sin(ang),-0.05,Math.cos(ang)).normalize();
        if(ct>=0&&ct<m.stop){
          heat=ct<m.release?smooth(ct,0,m.release)*0.75:0.92;
          hr=0.76;hg=0.32;hb=1.0;
          if(ct>=m.release)recoilImpulse=0.32*Math.exp(-(((ct-m.release+(i%5)*0.03)%0.18)/0.05));
        }
      }else if(mode==='salvo'){
        goal.subVectors(aimPoint,port.socket).normalize();
        if(ct>=0&&ct<m.stop){
          heat=ct<m.release?smooth(ct,0.4,m.release)*0.82:0.95;
          hr=1.0;hg=0.46;hb=0.14;
          if(ct>=m.release)recoilImpulse=0.38*Math.exp(-(((ct-m.release+(i%5)*0.025)%0.16)/0.045));
        }
      }else if(mode==='laser'){
        if(i===0){
          goal.subVectors(aimPoint,port.socket).normalize();
          extGoal=deployTarget*1.22;
          if(ct>=0&&ct<m.stop+0.25){
            heat=ct<m.release?0.35+0.65*smooth(ct,0,m.release):1.0;
            hr=1.0;hg=0.14;hb=0.24;
            if(ct>=m.release&&ct<m.stop)recoilImpulse=0.22+0.12*Math.sin(ct*38);
          }
        }else{
          // Secondary turrets also converge loosely toward Pikachu during laser!
          const toHero=goal.subVectors(aimPoint,port.socket).normalize();
          goal.copy(restWorld).lerp(toHero,0.58).normalize();
          if(ct>=0&&ct<m.stop){heat=0.35*smooth(ct,0,m.release);hr=1.0;hg=0.25;hb=0.25;}
        }
      }else if(mode==='echo'){
        const toHero=goal.subVectors(aimPoint,port.socket).normalize();
        const grp=groupOf(i);
        const beat=m.beats[grp];
        goal.copy(restWorld).lerp(toHero,0.88).normalize();
        if(beat){
          const age=ct-(beat.at-3);
          if(age>0&&ct<beat.at+0.28){
            heat=ct<beat.at?0.35+0.65*clamp(age/2.7):1.0-clamp((ct-beat.at)/0.28);
            hr=0.78;hg=0.36;hb=1.0;
          }
          const shot=water.fort?.shots?.[grp];
          if(shot&&ct>=shot.t&&ct<shot.t+0.22)recoilImpulse=0.45*(1-(ct-shot.t)/0.22);
        }
      }else if(mode==='rally'){
        const toHero=goal.subVectors(aimPoint,port.socket).normalize();
        goal.copy(restWorld).lerp(toHero,i===0?0.98:0.65).normalize();
        if(i===0){
          extGoal=deployTarget*1.15;
          heat=ct<m.recover-0.6?0.85:0;
          hr=0.82;hg=0.38;hb=1.0;
          for(const b of m.beats){
            const fireAt=rallyBlast(b.at);
            if(ct>=fireAt&&ct<fireAt+0.22)recoilImpulse=Math.max(recoilImpulse,0.52*(1-(ct-fireAt)/0.22));
          }
        }
      }else if(mode==='vertical'){
        if(m.id==='fault'){
          goal.set(restWorld.x*0.35,0.92,restWorld.z*0.35).normalize();
          if(i===0&&ct<4.3){heat=clamp(ct/3.2);hr=1.0;hg=0.18;hb=0.28;}
        }else{
          // gauntlet: track Pikachu slightly while charging purple carapace energy!
          const toHero=goal.subVectors(aimPoint,port.socket).normalize();
          goal.copy(restWorld).lerp(toHero,0.52).normalize();
          if(i<=7){
            heat=0.55*smooth(ct,0.5,2.4)*(1-smooth(ct,3.3,4.2));
            hr=0.76;hg=0.34;hb=1.0;
          }
        }
      }else{
        // Live autonomous Pikachu tracking during idle, walk, roar, stampede, boxing, iron!
        // Each turret tracks Pikachu within its own mechanical swivel cone around restWorld.
        goal.subVectors(aimPoint,port.socket);
        if(goal.lengthSq()<1e-4)goal.copy(restWorld);
        else goal.normalize();
        const dot=clamp(restWorld.dot(goal),-1,1);
        const ang=Math.acos(dot);
        if(ang>spec.maxSwingRad){
          const keep=spec.maxSwingRad/ang;
          goal.copy(restWorld).lerp(goal,keep).normalize();
        }
        extGoal=0;
      }

      // Smooth mechanical slew so every turret visibly pivots to chase Pikachu!
      if(!tr.initialized){
        tr.curDir.copy(goal);
        tr.curExt=extGoal;
        tr.initialized=true;
      }else{
        const alpha=1-Math.exp(-dt*(mode==='radial'?26:spec.slewRate));
        tr.curDir.lerp(goal,alpha).normalize();
        tr.curExt=MathUtils.damp(tr.curExt,extGoal,8,dt);
      }
      tr.curRecoil=Math.max(recoilImpulse,tr.curRecoil*Math.exp(-dt*14));

      // Place turret joint with tight telescopic extension minus firing recoil kickback (mount dome stays seated!)
      const shift=(spec.maxExtension*tr.curExt-0.28*tr.curRecoil)*sc;
      port.joint.copy(port.socket).addScaledVector(tr.curDir,shift);
      port.direction.copy(tr.curDir);
      port.tip.copy(port.joint).addScaledVector(tr.curDir,spec.reach*sc);

      // Update mesh transform & shader uniforms
      tr.allowCrownFront=poseName!=='stun'&&poseName!=='fell';
      mesh.visible=true;
      mesh.position.copy(port.joint);
      uniforms.screenSize.value.set(canvas.width,canvas.height);
      uniforms.artScale.value=i===0?baseArtScale*1.08:baseArtScale;
      uniforms.charge.value=charge;
      uniforms.steel.value=steel;
      uniforms.fade.value=fade;
      uniforms.cover.value=cover;
      uniforms.heat.value=heat;
      uniforms.heatColor.value.set(hr,hg,hb);
    }

    water.ports=ports;
    return ports;
  }

  return {update,hide,ports};
}
