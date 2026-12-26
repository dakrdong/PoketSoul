// Procedural 3D Scarecrow sparring dummy modeled after PoketSoul's scarecrow_00.png.
// Replaces the 2D billboard sprite in 3D world mode, casting real 3D shadows and
// participating in the soft colored-ink outline pass with spring recoil & stun wobble.
import * as T from 'three';
import {snapCameraAngle} from './world3d.js';

function celLambert(hex,sunDir,style){
  const mat=new T.MeshLambertMaterial({color:hex});
  const baseCol=new T.Color(hex).convertLinearToSRGB();
  const extra={uSunDir:{value:sunDir.clone()},uBase:{value:baseCol},uToon:{value:true},uFlash:{value:0}};
  mat.userData.extra=extra;
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,extra);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWN;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vWN;
        uniform vec3 uSunDir,uBase;
        uniform bool uToon;
        uniform float uFlash;`)
      .replace('#include <opaque_fragment>',`
        float shMask=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow dl0=directionalLightShadows[0];
          shMask=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
        #endif
        float sh=mix(.58,1.,shMask);
        float l=(dot(normalize(vWN),uSunDir)*.55+.45)*sh;
        float band=uToon?(l<.38?.62:l<.70?.86:1.04):(.55+.50*l);
        vec3 col=uBase*band+uFlash*vec3(.32,.30,.24);
        gl_FragColor=vec4(clamp(col,0.,1.),1.);`)
      .replace('#include <colorspace_fragment>','');
  };
  mat.customProgramCacheKey=()=>'poketsoul-scarecrow3d';
  return mat;
}

export function createScarecrow3D(scene,world,style){
  const root=new T.Group();
  root.name='허수아비3D';
  const pivot=new T.Group();
  root.add(pivot);

  const mats=[];
  const makeMat=hex=>{const m=celLambert(hex,world.sunDir,style);mats.push(m);return m;};

  const woodMat=makeMat(0x6e472c);
  const tunicMat=makeMat(0x225a52);
  const strawMat=makeMat(0xd6aa4c);
  const burlapMat=makeMat(0xcfa56b);
  const scarfMat=makeMat(0xc73832);
  const hatBandMat=makeMat(0xb8352f);
  const leafMat=makeMat(0x529642);
  const whiteMat=makeMat(0xefe6cc);
  const eyeMat=makeMat(0x231915);

  const add=(geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{
    const m=new T.Mesh(geo,mat);
    m.position.set(x,y,z);
    m.rotation.set(rx,ry,rz);
    m.castShadow=true;
    m.receiveShadow=true;
    pivot.add(m);
    return m;
  };

  // Wooden vertical pole & horizontal crossbar (total height ~1.58m)
  add(new T.CylinderGeometry(.052,.064,1.25,8),woodMat,0,.62,0);
  add(new T.CylinderGeometry(.044,.044,1.32,8),woodMat,0,.96,0,0,0,Math.PI/2);

  // Stuffed teal tunic torso & flared hem
  add(new T.CylinderGeometry(.21,.27,.54,12),tunicMat,0,.84,0);
  add(new T.CylinderGeometry(.11,.13,.46,10),tunicMat,-.42,.95,0,0,0,Math.PI/2);
  add(new T.CylinderGeometry(.11,.13,.46,10),tunicMat,.42,.95,0,0,0,Math.PI/2);

  // Straw tufts peeking from sleeves & waist
  for(const sx of [-1,1]){
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+.3;
      add(new T.ConeGeometry(.032,.14,5),strawMat,sx*.66,.95+Math.sin(a)*.05,Math.cos(a)*.05,0,0,-sx*Math.PI/2+Math.sin(a)*.22);
    }
  }
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4;
    add(new T.ConeGeometry(.042,.16,5),strawMat,Math.sin(a)*.21,.54,Math.cos(a)*.21,Math.PI+Math.cos(a)*.2,0,-Math.sin(a)*.2);
  }

  // Painted circular bullseye target on front chest (+Z)
  add(new T.CylinderGeometry(.16,.16,.025,16),scarfMat,0,.86,.235,Math.PI/2,0,0);
  add(new T.CylinderGeometry(.105,.105,.032,16),whiteMat,0,.86,.238,Math.PI/2,0,0);
  add(new T.CylinderGeometry(.052,.052,.038,16),scarfMat,0,.86,.241,Math.PI/2,0,0);

  // Red scarf collar & fluttering rear tail
  add(new T.TorusGeometry(.16,.052,8,16),scarfMat,0,1.11,0,Math.PI/2,0,0);
  const scarfTail=add(new T.BoxGeometry(.11,.24,.04),scarfMat,.15,1.02,-.16,.35,0,-.22);

  // Round burlap-sack head + button eyes + stitched mouth
  add(new T.SphereGeometry(.20,14,12),burlapMat,0,1.30,0);
  add(new T.SphereGeometry(.026,8,8),eyeMat,-.068,1.32,.182);
  add(new T.SphereGeometry(.026,8,8),eyeMat,.068,1.32,.182);
  add(new T.BoxGeometry(.09,.016,.02),eyeMat,0,1.24,.192);

  // Woven straw sun hat + red hatband + green leaf sprig
  add(new T.CylinderGeometry(.36,.40,.045,16),strawMat,0,1.46,0);
  add(new T.CylinderGeometry(.18,.23,.14,14),strawMat,0,1.53,0);
  add(new T.CylinderGeometry(.215,.225,.045,14),hatBandMat,0,1.49,0);
  add(new T.BoxGeometry(.08,.04,.02),leafMat,.18,1.53,.11,0,-.4,.35);

  root.renderOrder=3.2;
  root.visible=false;
  root.userData.activeVisible=false;
  scene.add(root);
  world.registerOutlined(root,1.0);

  function update(target,t,az){
    const show=!!target&&!target.isBoss;
    root.visible=show;
    root.userData.activeVisible=show;
    if(!show)return;

    root.position.copy(target.position);
    root.rotation.y=snapCameraAngle(target.yaw,az,style.angleStep);

    // Gentle meadow sway + crisp damped spring recoil on hit + dizzy wobble on stun
    let rx=Math.sin(t*1.9)*.025,rz=Math.cos(t*1.5)*.022;
    if(target.hitAge<.52){
      const u=target.hitAge/.52;
      const spring=Math.sin(u*Math.PI*3.5)*Math.exp(-u*4.2)*.48;
      const rel=target.kick-target.yaw;
      rx+=Math.cos(rel)*spring;
      rz-=Math.sin(rel)*spring;
    }else if(target.stun>0){
      rx+=Math.sin(t*14)*.12;
      rz+=Math.cos(t*12)*.14;
    }
    pivot.rotation.set(rx,0,rz);
    scarfTail.rotation.x=.35+Math.sin(t*5.5)*.18;

    const flash=target.stun?.35:Math.max(0,1-target.hitAge/.12)*1.6;
    for(const m of mats){
      m.userData.extra.uToon.value=style.toon;
      m.userData.extra.uFlash.value=flash;
    }
  }

  return {root,update};
}
