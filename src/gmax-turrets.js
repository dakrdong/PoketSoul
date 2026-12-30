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

// 16 turret specifications aligned with gmax-ports.js & fortress.js groupOf(i):
// 0 = giant central main bore, 1..7 = medium secondary cannons, 8..15 = small rapid-fire cannons.
const LOCAL_OFFSETS=[
  [0,     6.05, -0.35], // 0: giant central main bore (seated snugly on top carapace crown behind head!)
  [0,     5.55, -1.70], // 1: rear-center secondary
  [-1.35, 5.15,  0.45], [1.35, 5.15,  0.45], // 2..3: upper shoulder pair
  [-1.85, 4.45, -0.45], [1.85, 4.45, -0.45], // 4..5: mid flank pair
  [-1.50, 3.80, -1.35], [1.50, 3.80, -1.35], // 6..7: lower rear pair
  [-2.20, 4.85,  0.20], [2.20, 4.85,  0.20], // 8..9: outer upper smalls
  [-2.45, 4.05, -0.35], [2.45, 4.05, -0.35], // 10..11: outer mid smalls
  [-2.15, 3.25, -1.05], [2.15, 3.25, -1.05], // 12..13: outer lower smalls
  [-1.00, 5.70, -0.95], [1.00, 5.70, -0.95], // 14..15: top crown twin smalls
];
const PORT_SPECS=LOCAL_OFFSETS.map(([lx,ly,lz],i)=>{
  const tier=i===0?'main':i<=7?'medium':'small';
  // Resting outward barrel axis in boss-local space (upward + radially outward from shell dome)
  let rx=lx*0.32, ry=i===0?0.74:i===1?0.68:0.54, rz=i===0?0.67:i===1?-0.73:lz*0.36+0.12;
  const rlen=Math.hypot(rx,ry,rz)||1;
  return {
    i,tier,
    offset:[lx,ly,lz],
    rest:new T.Vector3(rx/rlen,ry/rlen,rz/rlen),
    reach:i===0?1.75:i<=7?1.12:0.80,
    maxExtension:i===0?0.72:i<=7?0.48:0.38,
    maxSwingRad:i===0?1.45:1.25, // generous independent tracking arc!
    slewRate:i===0?5.8:4.4+(i%5)*0.95, // staggered mechanical tracking speeds!
    r:i===0?0.08:i<=7?0.045:0.03,
  };
});

// Pose-dependent shell pitch & height transform so all 16 sockets stay anchored to the carapace
// without ever dropping the main cannon in front of Blastoise's face.
function poseTransform(poseName,time){
  switch(poseName){
    case 'salvo_seat':
      return {yawAdd:Math.PI, pitchX:-0.52, yMul:0.78, yOff:-0.20, zOff:0.12, rMul:0.96};
    case 'radial_spin':
      return {yawAdd:time*11, pitchX:0.0, yMul:0.54, yOff:-0.18, zOff:0, rMul:1.08};
    case 'laser_fire':
      return {yawAdd:0, pitchX:0.10, yMul:0.95, yOff:0.05, zOff:0.05, rMul:1.0};
    case 'gauntlet_raise':
    case 'roar':
      return {yawAdd:0, pitchX:-0.10, yMul:1.00, yOff:0.05, zOff:-0.12, rMul:1.0};
    case 'gauntlet_slam':
    case 'march_headbutt':
    case 'stampede_rush':
      return {yawAdd:0, pitchX:0.14, yMul:0.90, yOff:-0.12, zOff:0.12, rMul:1.0};
    case 'gauntlet_l':
    case 'gauntlet_r':
    case 'stampede_scrape':
      return {yawAdd:0, pitchX:0.08, yMul:0.95, yOff:-0.04, zOff:0.06, rMul:1.0};
    case 'stun':
      return {yawAdd:0, pitchX:0.22, yMul:0.75, yOff:-0.45, zOff:0.15, rMul:0.96};
    case 'fell':
      return {yawAdd:0, pitchX:-0.75, yMul:0.55, yOff:-0.65, zOff:-0.55, rMul:0.95};
    default:
      return {yawAdd:0, pitchX:0.0, yMul:1.0, yOff:0, zOff:0, rMul:1.0};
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
      depthBias:{value:0},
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
        uniform float depthBias;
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
          pivot.z-=depthBias*pivot.w;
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
      // Depth-sort cleanly against the Gigantamax body plane (bossWorldPos)!
      tmpA.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse);
      tmpB.copy(bossWorldPos).applyMatrix4(camera.matrixWorldInverse);
      // Turrets closer to camera than the boss centerline draw cleanly in front; rear turrets tuck behind!
      const inFront=(-tmpA.z)<(-tmpB.z)+0.22;
      uniforms.depthBias.value=inFront?0.00018:-0.00012;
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

    // Visual scale matching Gigantamax 288x300 sprite artScale (water.scale * 0.92)
    const artScale=water.scale*gmaxArt.scaleFactor*0.94;

    for(let i=0;i<turrets.length;i++){
      const tr=turrets[i],{spec,mesh,uniforms,port}=tr;
      const [ox,oy,oz]=spec.offset;

      // Rotate local socket offset by pose pitch around shell hub (~y=3.2m), then boss yaw
      const py0=(oy-3.2)*pt.yMul, pz0=oz;
      const ry=3.2*pt.yMul+(py0*cp-pz0*sp)+pt.yOff;
      const rz=(py0*sp+pz0*cp)+pt.zOff;
      const rx=ox*pt.rMul;

      const wx=bpos.x+(rx*cy+rz*sy)*sc+rattle*0.006;
      const wy=Math.max(0.45,ry*sc);
      const wz=bpos.z+(rz*cy-rx*sy)*sc;
      port.socket.set(wx,wy,wz);

      // Compute boss-rotated rest direction for this turret
      const rlx=spec.rest.x, rly=spec.rest.y*cp-spec.rest.z*sp, rlz=spec.rest.y*sp+spec.rest.z*cp;
      const restWorld=tmpA.set(rlx*cy+rlz*sy,rly,rlz*cy-rlx*sy).normalize();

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
        extGoal=0.18;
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

      // Place turret joint with telescopic extension minus firing recoil kickback
      const shift=(spec.maxExtension*tr.curExt-0.42*tr.curRecoil)*sc;
      port.joint.copy(port.socket).addScaledVector(tr.curDir,shift);
      port.direction.copy(tr.curDir);
      port.tip.copy(port.joint).addScaledVector(tr.curDir,spec.reach*sc);

      // Update mesh transform & shader uniforms
      mesh.visible=true;
      mesh.position.copy(port.joint);
      uniforms.screenSize.value.set(canvas.width,canvas.height);
      uniforms.artScale.value=artScale;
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
