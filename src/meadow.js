import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {nightLightGLSL,nightSkyGLSL} from './night.js';
import {maxRadius} from './movement.js';
import {age as giantAge,arenaRadius,between,coverStones,outerRadius} from './giant-arena.js';

export function seedRandom(seed) {
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
}

const noise=`
  float hash21(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
  }`;

function sky(scene,night,world3d) {
  const dome=new T.Mesh(new T.SphereGeometry(124,32,15),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{time:{value:0}},
    vertexShader:`varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 dir;
      uniform float time;
      ${noise}
      void main() {
        vec3 d=normalize(dir);
        ${night?nightSkyGLSL:world3d?`
        // Calmer, richer anime-meadow sky so 3D characters stand out cleanly without glare
        float height=clamp(d.y*2.5,0.,1.);
        vec3 sky=mix(vec3(.73,.82,.75),vec3(.24,.56,.75),pow(height,.62));
        sky=mix(sky,vec3(.16,.43,.66),clamp(d.y*1.6-.32,0.,1.));
        float y=max(.025,d.y);
        vec2 p=d.xz/(y+.024)*.60+vec2(.014*time,1.);
        float n=noise(p)*.70 + noise(p*2.8)*.23 + noise(p*7.5)*.07;
        float f=n-.58-max(0.,d.y-.32)*.55;
        if(f>-.076 && y>.029) {
          vec3 c=f<-.042?vec3(.63,.76,.80):f<-.004?vec3(.78,.85,.84):vec3(.88,.89,.82);
          sky=mix(sky,c,min(1.,y*8.)*.85);
        }
        gl_FragColor=vec4(sky,1.);
        `:`
        float height=clamp(d.y*2.6,0.,1.);
        vec3 sky=mix(vec3(.93,.982,.863),vec3(.321,.746,.925),pow(height,.6));
        sky=mix(sky,vec3(.226,.613,.868),clamp(d.y*1.6-.34,0.,1.));
        float y=max(.025,d.y);
        vec2 p=d.xz/(y+.024)*.63+vec2(.018*time,1.);
        p=floor(p*35.)/35.;
        float n=noise(p)*.72 + noise(p*3.)*.225 + noise(p*8.)*.055;
        float f=n-.58-max(0.,d.y-.32)*.58;
        if(f>-.076 && y>.029) {
          vec3 c=f<-.044?vec3(.787,.915,.953):f<-.004?vec3(.92,.974,.97):vec3(1.,.996,.917);
          sky=mix(sky,c,min(1.,y*9.));
        }
        gl_FragColor=vec4(sky,1.);
        `}
      }`
  }));
  dome.renderOrder=-10;
  scene.add(dome);
  return dome;
}

// Trace a ground sample back to the current sprite, viewed from the light.
// The row is selected from the light azimuth in world space, never the camera.
const sheetShadow=`
  uniform sampler2D ink;
  uniform vec2 inkGrid;
  uniform vec2 inkCells[8];
  uniform float inkGround;
  uniform float inkScale;
  uniform float inkYaw;
  uniform vec3 shadowSlope;
  varying vec3 footScreen;
  // The light and camera can see different pairs of paws. Trace the first
  // few dots from the visible underside, in exactly the billboard's pixel
  // grid, then join to the world projection with max (never two layers).
  float soleMask(){
    if(hero.y>.12||centers.z>0.)return 0.;
    vec2 local=(gl_FragCoord.xy-footScreen.xy)/footScreen.z;
    if(abs(local.x)>32.||local.y>10.||local.y< -6.)return 0.;
    vec2 light=(viewMatrix*vec4(shadowSlope.x,0.,shadowSlope.y,0.)).xy;
    vec2 stepDir=light/max(.52,length(light));
    float coverage=0.;
    for(int i=0;i<8;i++){
      float n=float(i);
      vec2 q=local-stepDir*n+vec2(0.,1.+n*.32);
      // The live model can reframe its visible surface independently of
      // the light pass. Follow the same row as the visible paws.
      q/=inkScale;
      vec2 texel=vec2(.5*cellSize.x+q.x,cellSize.y-7.-padding-q.y);
      float a=texture2D(atlas,(cell.xy+texel/cellSize)/cell.zw).a;
      coverage=max(coverage,a*(1.-smoothstep(1.,8.,n)));
    }
    return coverage*(1.-smoothstep(3.,10.,local.y))*(1.-smoothstep(0.,.12,hero.y));
  }
  float inkMask(vec2 offset){
    float lengthPerHeight=length(shadowSlope.xy);
    if(lengthPerHeight<.001)return 0.;
    vec2 away=shadowSlope.xy/lengthPerHeight;
    float along=dot(offset,away);
    if(along<0.||along>4.5)return 0.;
    float height=along/(lengthPerHeight+along*shadowSlope.z);
    float side=dot(offset,vec2(-away.y,away.x))*(1.-height*shadowSlope.z);
    vec2 texel=vec2(cellSize.x*.5,inkGround)+vec2(side,hero.y-height)*45.14/inkScale;
    if(any(lessThan(texel,vec2(0.)))||any(greaterThanEqual(texel,cellSize)))return 0.;
    float bearing=atan(-away.x,-away.y);
    int dir=int(mod(floor((inkYaw-bearing)*1.27323954+.5),8.));
    vec2 uv=(inkCells[dir]+(floor(texel)+.5)/cellSize)/inkGrid;
    float mask=texture2D(ink,uv).a;
    // Some running cels lift both feet above the atlas baseline. Bridge
    // that inset only while grounded, keeping airborne attacks detached.
    if(height<.19 && hero.y<.01){
      vec2 dy=vec2(0.,3./(cellSize.y*inkGrid.y));
      mask=max(mask,max(texture2D(ink,uv-dy).a,texture2D(ink,uv-2.*dy).a));
    }
    return mask*(1.-smoothstep(1.6,4.5,along));
  }`;

function terrain(scene,hero,night,caster) {
  const g=new T.PlaneGeometry(106,106,68,68).rotateX(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i);
    const coast=T.MathUtils.smoothstep(Math.hypot(x,z),12,24);
    p.setY(i,coast*(1.4+1.27*Math.sin(.24*x+.17*z)+.84*Math.sin(.47*z-.135*x)+.6*Math.cos(.56*x)));
  }
  g.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    defines:caster?(night?{SHEET_SHADOW:1,NIGHT:1}:{SHEET_SHADOW:1}):{},
    uniforms:{shadowSlope:{value:new T.Vector3(.71,-.82,0)},...night?.uniforms,...caster,
      flatRadius:{value:0},
      stride:{value:new T.Vector3()},centers:{value:new T.Vector3()},hero:{value:hero.position},lift:{value:0},charge:{value:0},
      flash:{value:new T.Vector3()},sunAxis:{value:new T.Vector2()},
      screenSize:hero.material.uniforms.screenSize,
      reflection:{value:new T.Vector4()},
      atlas:hero.material.uniforms.atlas,cell:hero.material.uniforms.index,
      cellSize:hero.material.uniforms.cellSize,padding:hero.material.uniforms.padding,flipX:hero.material.uniforms.flipX},
    vertexShader:`
      varying vec3 v;
      varying float shade;
      uniform float flatRadius;
      #ifdef SHEET_SHADOW
      uniform vec3 hero;
      uniform vec2 screenSize;
      varying vec3 footScreen;
      #endif
      void main(){
        vec3 pos=position;
        if(flatRadius>0.)pos.y*=smoothstep(flatRadius,flatRadius+10.,length(pos.xz));
        v=pos;shade=normal.x*.24+normal.y*.9+normal.z*.13;
        #ifdef SHEET_SHADOW
        vec4 foot=projectionMatrix*viewMatrix*vec4(hero,1.);
        vec4 center=projectionMatrix*viewMatrix*vec4(hero+vec3(0.,.97,0.),1.);
        footScreen=vec3(round((.5+foot.xy/foot.w*.5)*screenSize),screenSize.y/180.*6.32/max(.5,center.w));
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:`varying vec3 v;
      varying float shade;
      uniform vec3 hero;
      uniform vec3 flash;
      uniform vec4 reflection;
      uniform vec2 sunAxis;
      uniform sampler2D atlas;
      uniform vec4 cell;
      uniform vec2 cellSize;
      uniform float padding;
      uniform float flipX;
      uniform vec3 centers;
      uniform vec3 stride;
      uniform float lift;
      uniform float charge;
      ${noise}
      ${caster?sheetShadow:''}
      ${night?nightLightGLSL:''}
      void main(){
        vec2 p=floor(v.xz*22.)/22.;
        float dist=length(cameraPosition-v);
        float mist=smoothstep(7.,34.,dist);
        float speck=hash21(p);
        float tuft=noise(p*vec2(3.,6.));
        float broad=.60*noise(p*.48)+.40*noise(p*vec2(1.07,2.03));
        float local=1.-smoothstep(.8,2.9,length(p));
        float l=.06+shade*.21+.56*broad+.07*local;
        l+=((tuft-.5)*.15+(speck-.5)*.051)*(1.-smoothstep(4.,10.,dist));
        vec3 c=l<.39 ?vec3(.247,.621,.406) : l<.485?vec3(.347,.699,.395):
          l<.56?vec3(.467,.77,.389): l<.63?vec3(.566,.81,.408): l<.70?vec3(.645,.839,.427):vec3(.73,.866,.465);
        c=mix(c,vec3(.657,.842,.449),.39*local);
        #ifndef NIGHT
        c=mix(c,vec3(.36,.744,.531),smoothstep(5.,22.,dist)*.53);
        c=mix(c,vec3(.683,.879,.798),mist*.86);
        #endif
        vec2 offset=(v.xz-hero.xz);
        if(centers.z>0.){
          if(v.x<-.9) offset.x=v.x-centers.x;
          if(v.x>1.15) offset.x=v.x-centers.z;
        }
        #ifdef SHEET_SHADOW
          float mask=max(inkMask(offset),soleMask());
          #ifdef NIGHT
          c=meadowLight(c,v,1.-.91*mask);
          c*=1.-.48*mask*(1.-min(1.,lampLight(v)));
          if(centers.z<=0.)c*=.43+.57*smoothstep(.24,.53,length(v.xz-lantern.xz));
          #else
          c=mix(c,vec3(.052,.21,.28),mask*.58);
          #endif
          float contact=length(offset);
        #else
          vec2 groundUV=vec2(dot(offset,sunAxis),dot(offset,vec2(sunAxis.y,-sunAxis.x)));
          float up=(groundUV.y+.11)/.58-hero.y;
          vec2 texel=vec2(cellSize.x*.5+(groundUV.x-.39*(up+hero.y))*41.,cellSize.y-7.-padding-up*41.);
          if(flipX>.5)texel.x=cellSize.x-texel.x;
          if(centers.z<=0. && min(texel.x,texel.y)>0. && texel.x<cellSize.x && texel.y<cellSize.y){
            vec2 uv=(cell.xy+texel/cellSize)/cell.zw;
            float coverage=texture2D(atlas,uv).a;
            c=mix(c,vec3(.06,.29,.29),coverage*.28*(1.-lift*.65));
          }
        #endif
        float falloff=1.-smoothstep(.15,1.78,length(p-hero.xz-flash.xy));
        c=mix(c,vec3(1.,.94,.49),flash.z*falloff*.84);
        #ifndef SHEET_SHADOW
          vec2 groundDelta=offset+flash.xy*(.25+.2*lift);
          float penumbra=1.-smoothstep(.32,.98,length(groundDelta*vec2(1.,1.35)));
          c=mix(c,vec3(.07,.31,.27),penumbra*flash.z*.56);
          vec2 moving=vec2(dot(offset,stride.yx*vec2(1.,-1.)),dot(offset,stride.xy));
          float contact=mix(length(offset*vec2(1.,1.46)),length(moving*vec2(1.,.663)),stride.z);
          contact/=cellSize.x>200.?2.8:1.;
          c=mix(c,vec3(.151,.47,.346),.62*(1.-smoothstep(.55,.68,contact))*(1.-lift*.42));
          c=mix(c,vec3(.099,.319,.228),.78*(1.-smoothstep(.26,.485,contact))*(1.-lift));
        #endif
        vec3 light=reflection.w>0.?vec3(.87,.43,.04):vec3(.52,.31,.045);
        float halo=1.-smoothstep(.08,1.95,contact);
        c+=charge*light*floor(halo*5.+.5)*.2;
        float spill=1.-smoothstep(.04,.94,length(v.xz-hero.xz-reflection.xy));
        c+=light*reflection.z*floor(spill*4.+.5)*.25;
        gl_FragColor=vec4(c,1.);
      }`
  });
  scene.add(new T.Mesh(g,mat));
  return mat.uniforms;
}

function flatMaterial(night,plants=false) {
  return new T.ShaderMaterial({
    uniforms:night?.uniforms??{},
    side:T.DoubleSide,
    vertexShader:`attribute vec3 color; varying vec3 tone;
      ${night&&plants?nightLightGLSL:''}
      void main(){ vec4 world=modelMatrix*vec4(position,1.);
        ${night?(plants?'tone=meadowLight(color,world.xyz,1.);':'tone=color;'):
          'tone=mix(color,vec3(.733,.9,.87),.87*smoothstep(6.,61.,distance(cameraPosition,world.xyz)));'}
        gl_Position=projectionMatrix*viewMatrix*world; }`,
    fragmentShader:`varying vec3 tone; void main(){gl_FragColor=vec4(tone,1.);}`
  });
}

function scenery(scene,night) {
  const rng=seedRandom(2276);
  const verts=[],colors=[];
  function tri(a,b,c,h) {
    verts.push(...a,...b,...c);
    for(let i=0;i<3;i++) colors.push((h>>16)/255,((h>>8)&255)/255,(h&255)/255);
  }
  for(let row=0;row<3;row++){
    const radius=32+row*15;
    const ridge=[];
    const count=220;
    for(let j=0;j<count;j++){
      const a=2*Math.PI*j/count;
      const peak=2.7+row*1.38+(row*.84+1.12)*Math.sin(a*(5+row)+row*18)
        +Math.cos(a*12-.4*row)*(row*.65+.59)+rng()*(.15+.35*row);
      ridge.push([radius*Math.sin(a),peak,-radius*Math.cos(a)]);
    }
    for(let j=0;j<count;j++){
      const a=ridge[j],b=ridge[(j+1)%count],c=[b[0],-2,b[2]],d=[a[0],-2,a[2]];
      const color=(night?[0x142844,0x273962,0x384a79]:[0x50ad98,0x5797b5,0x6f92ba])[row];
      tri(a,b,c,color);tri(a,c,d,color);
      if(row===0 && Math.sin(j*.52)>.2) {
        for(let k=0;k<3;k++) {
          const w=.32+rng()*.33, h=w*(1.55+rng()*1.5);
          const p=a.map((v,i)=>v+(b[i]-v)*k/3);
          const dx=a[2]/radius*w,dz=-a[0]/radius*w;
          tri([p[0]+dx,p[1]-.29,p[2]+dz],[p[0],p[1]+h,p[2]],[p[0]-dx,p[1]-.29,p[2]-dz],color);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  scene.add(new T.Mesh(geo,flatMaterial(night)));
}

function grass(scene,plants,night) {
  const rng=seedRandom(541);
  const parts=[];
  function tuft(g,col) {
    const arr=new Float32Array(g.attributes.position.count*3);
    const rgb=new T.Color(col).convertLinearToSRGB();
    for(let j=0;j<arr.length;j+=3) rgb.toArray(arr,j);
    g.setAttribute('color',new T.BufferAttribute(arr,3));
    parts.push(g);
  }
  function blade(x,z,h,w,a,lean,col){
    const g=new T.PlaneGeometry(1,1,1,2);
    for(let k=0;k<6;k++) {
      const y=.5+g.attributes.position.getY(k);
      g.attributes.position.setXYZ(k,w*g.attributes.position.getX(k)*(y===1?.45:1)+y*y*lean,h*y,0);
    }
    tuft(g.rotateY(a).translate(x,-.006,z),col);
  }
  for(let i=0;i<940;i++){
    const a=rng()*Math.PI*2;
    let r=1.1+Math.pow(rng(),.6)*13.4;
    // Keep grass tufts clear of the low brick boundary wall ring
    if(r>maxRadius+.16 && r<maxRadius+1.04)r=r<maxRadius+.60?maxRadius+.12:maxRadius+1.08;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    const h=(.042+.12*rng())*Math.min(1,r*.36);
    plants.push(new T.Vector3(x,h,z));
    const palette=rng()<.62?[0x55a34e,0x73ba45,0x93d348]:[0x91c641,0xbadd52,0xe5ec7a];
    for(let q=-1;q<=1;q++){
      blade(x+q*.034,z,h*(1-.34*Math.abs(q)),.045,rng()*.9,q*h*.44,palette[q+1]);
    }
  }
  function flower(x,z,h,col) {
    plants.push(new T.Vector3(x,h,z));
    blade(x,z,h,.023,0,.005,0x428749);
    blade(x,z,h*.61,.041,0,-.061,0x499842);
    const angle=rng()*1.34-.67;
    for(let i=0;i<5;i++){
      const a=i*1.2566;
      tuft(new T.PlaneGeometry(.044,.051).rotateZ(-a).translate(.036*Math.sin(a),.036*Math.cos(a),0)
        .rotateX(-.34).rotateY(angle).translate(x,h,z),col);
    }
    tuft(new T.BoxGeometry(.042,.042,.042).translate(x,h,z),0xffaf25);
  }
  const bouquets=[[-1.42,1.46],[2.3,1.25],[-2.43,-1.65],[2.25,-2.4],[-3.8,-4.7],[.86,-6.3]];
  for(let i=0;i<56;i++){
    const a=rng()*Math.PI*2;
    let r=4+rng()*8.5;
    if(r>maxRadius-.05 && r<maxRadius+1.15)r=r<maxRadius+.55?maxRadius-.15:maxRadius+1.25;
    bouquets.push([Math.sin(a)*r,Math.cos(a)*r]);
  }
  bouquets.forEach(([x,z],i)=>{
    for(let k=0;k<3;k++) flower(x+rng()*.44-.22,z+rng()*.33-.165,.115+.16*rng(),
      k===1 && i%3===0?0xffdb60:i%4===2?0xffadb0:0xfffee6);
  });
  scene.add(new T.Mesh(mergeGeometries(parts),flatMaterial(night,true)));
}

// Low circular brick border wall around the playable arena (`maxRadius`),
// kept low (~0.30 m) so it clearly marks walkable bounds without blocking the camera.
function terrain3D(scene,hero,world3d){
  const g=new T.PlaneGeometry(106,106,76,76).rotateX(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    const coast=T.MathUtils.smoothstep(Math.hypot(x,z),11.5,24);
    p.setY(i,coast*(1.5+1.35*Math.sin(.24*x+.17*z)+.88*Math.sin(.47*z-.135*x)+.62*Math.cos(.56*x)));
  }
  g.computeVertexNormals();
  const extra={
    uSunDir:{value:world3d.sunDir.clone()},
    hero:{value:hero.position},
    flash:{value:new T.Vector3()},
    reflection:{value:new T.Vector4()},
    centers:{value:new T.Vector3()},
    stride:{value:new T.Vector3()},
    sunAxis:{value:new T.Vector2()},
    lift:{value:0},
    charge:{value:0},
  };
  const mat=new T.MeshLambertMaterial({color:0xffffff});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,extra);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWorldP;\nvarying vec3 vWorldN;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWorldP=(modelMatrix*vec4(transformed,1.)).xyz;\nvWorldN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vWorldP,vWorldN;
        uniform vec3 uSunDir,hero,flash;
        uniform vec4 reflection;
        uniform float charge;
        ${noise}`)
      .replace('#include <opaque_fragment>',`
        vec2 p=vWorldP.xz;
        float dist=length(cameraPosition-vWorldP);
        float mist=smoothstep(9.,38.,dist);
        float speck=hash21(floor(p*18.)/18.);
        float tuft=noise(p*vec2(2.6,5.2));
        float broad=.60*noise(p*.45)+.40*noise(p*vec2(1.05,1.95));
        float shade=clamp(dot(normalize(vWorldN),uSunDir)*.55+.45,0.,1.);
        float local=1.-smoothstep(1.2,4.6,length(p));
        float l=.06+shade*.24+.54*broad+.05*local;
        l+=((tuft-.5)*.14+(speck-.5)*.045)*(1.-smoothstep(5.,12.,dist));
        // Rich, calmer 2D-RPG meadow greens (zero blinding neon glare!)
        vec3 c=l<.39?vec3(.165,.435,.285):l<.485?vec3(.235,.505,.300):
          l<.56?vec3(.315,.575,.315):l<.63?vec3(.390,.630,.340):l<.70?vec3(.460,.675,.365):vec3(.535,.710,.395);
        // Subtle worn-earth arena clearing patina near center
        float ring=smoothstep(${(maxRadius-.8).toFixed(2)},${(maxRadius+.3).toFixed(2)},length(p));
        c=mix(c,c*vec3(.88,.84,.76),.16*ring);
        // Real 3D ShadowMap reception from Pikachu, Blastoise, Scarecrow, Wall & Trees!
        float sm=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow dl0=directionalLightShadows[0];
          sm=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
        #endif
        c=mix(c*vec3(.38,.50,.56),c,sm);
        // Distance atmospheric fog matching calmer sky
        c=mix(c,vec3(.26,.54,.44),smoothstep(7.,24.,dist)*.45);
        c=mix(c,vec3(.58,.74,.69),mist*.82);
        // Combat attack flash & electric glow spill
        float falloff=1.-smoothstep(.15,1.85,length(p-hero.xz-flash.xy));
        c=mix(c,vec3(.96,.88,.44),flash.z*falloff*.75);
        vec3 light=reflection.w>0.?vec3(.84,.38,.04):vec3(.48,.28,.05);
        float halo=1.-smoothstep(.08,1.95,length(p-hero.xz));
        c+=charge*light*floor(halo*5.+.5)*.18;
        float spill=1.-smoothstep(.04,.94,length(p-hero.xz-reflection.xy));
        c+=light*reflection.z*floor(spill*4.+.5)*.22;
        gl_FragColor=vec4(clamp(c,0.,1.),1.);`)
      .replace('#include <colorspace_fragment>','');
  };
  mat.customProgramCacheKey=()=>'poketsoul-terrain3d';
  const mesh=new T.Mesh(g,mat);
  mesh.receiveShadow=true;
  scene.add(mesh);
  return extra;
}

function scenery3D(scene,world3d){
  const rng=seedRandom(2276);
  // 1. Calmer distant mountain ridges
  const verts=[],colors=[];
  function tri(a,b,c,h){
    verts.push(...a,...b,...c);
    for(let i=0;i<3;i++)colors.push((h>>16)/255,((h>>8)&255)/255,(h&255)/255);
  }
  for(let row=0;row<3;row++){
    const radius=34+row*16,ridge=[],count=220;
    for(let j=0;j<count;j++){
      const a=2*Math.PI*j/count;
      const peak=2.6+row*1.45+(row*.85+1.1)*Math.sin(a*(5+row)+row*18)
        +Math.cos(a*12-.4*row)*(row*.65+.58)+rng()*(.15+.35*row);
      ridge.push([radius*Math.sin(a),peak,-radius*Math.cos(a)]);
    }
    for(let j=0;j<count;j++){
      const a=ridge[j],b=ridge[(j+1)%count],c=[b[0],-2,b[2]],d=[a[0],-2,a[2]];
      const color=[0x3b7d6e,0x426f86,0x516d8c][row];
      tri(a,b,c,color);tri(a,c,d,color);
    }
  }
  const ridgeGeo=new T.BufferGeometry();
  ridgeGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  ridgeGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  scene.add(new T.Mesh(ridgeGeo,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`attribute vec3 color; varying vec3 tone;
      void main(){ vec4 world=modelMatrix*vec4(position,1.);
        tone=mix(color,vec3(.58,.74,.69),.78*smoothstep(10.,68.,distance(cameraPosition,world.xyz)));
        gl_Position=projectionMatrix*viewMatrix*world; }`,
    fragmentShader:`varying vec3 tone; void main(){gl_FragColor=vec4(tone,1.);}`
  })));

  // 2. Real 3D Pine Trees & Sculpted Mossy Boulders outside the brick arena wall!
  const propParts=[];
  function pushProp(geo,hex){
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');
    const arr=new Float32Array(g.attributes.position.count*3);
    const col=new T.Color(hex).convertLinearToSRGB();
    for(let i=0;i<arr.length;i+=3)col.toArray(arr,i);
    g.setAttribute('color',new T.BufferAttribute(arr,3));
    propParts.push(g);
  }
  const terrainY=(x,z)=>{
    const coast=T.MathUtils.smoothstep(Math.hypot(x,z),11.5,24);
    return coast*(1.5+1.35*Math.sin(.24*x+.17*z)+.88*Math.sin(.47*z-.135*x)+.62*Math.cos(.56*x));
  };
  // 26 3D stylized pine trees circling the meadow clearing (r = 12.6..22m)
  for(let i=0;i<26;i++){
    const a=i*2.39996+.4;
    const r=12.6+rng()*9.5;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,y=terrainY(x,z)-.12;
    const sc=.85+rng()*.65;
    pushProp(new T.CylinderGeometry(.14*sc,.22*sc,1.1*sc,7).translate(x,y+.55*sc,z),0x5a3c28);
    const greens=[0x235238,0x2c643f,0x357245];
    pushProp(new T.ConeGeometry(1.15*sc,1.45*sc,8).translate(x,y+1.45*sc,z),greens[0]);
    pushProp(new T.ConeGeometry(.90*sc,1.35*sc,8).translate(x,y+2.20*sc,z),greens[1]);
    pushProp(new T.ConeGeometry(.60*sc,1.10*sc,7).translate(x,y+2.85*sc,z),greens[2]);
  }
  // 18 3D mossy fieldstone boulders just outside the brick wall
  for(let i=0;i<18;i++){
    const a=rng()*Math.PI*2;
    const r=11.4+rng()*5.8;
    const x=Math.sin(a)*r,z=Math.cos(a)*r,y=terrainY(x,z);
    const sx=.45+rng()*.55,sy=.28+rng()*.32,sz=.42+rng()*.52;
    pushProp(new T.DodecahedronGeometry(1,0).scale(sx,sy,sz).rotateY(rng()*6).translate(x,y+sy*.55,z),
      i%3===0?0x6d746b:0x7d7a6c);
  }
  const propMat=new T.MeshLambertMaterial({vertexColors:true});
  propMat.onBeforeCompile=shader=>{
    shader.uniforms.uSunDir={value:world3d.sunDir.clone()};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWP,vWN;\nuniform vec3 uSunDir;')
      .replace('#include <opaque_fragment>',`
        float shMask=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow dl0=directionalLightShadows[0];
          shMask=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
        #endif
        float sh=mix(.58,1.,shMask);
        float l=(dot(normalize(vWN),uSunDir)*.55+.45)*sh;
        float band=l<.36?.62:l<.68?.86:1.04;
        vec3 c=vColor.rgb*band;
        float mist=smoothstep(12.,40.,length(cameraPosition-vWP));
        c=mix(c,vec3(.58,.74,.69),mist*.78);
        gl_FragColor=vec4(clamp(c,0.,1.),1.);`)
      .replace('#include <colorspace_fragment>','');
  };
  propMat.customProgramCacheKey=()=>'poketsoul-props3d';
  const propMesh=new T.Mesh(mergeGeometries(propParts),propMat);
  propMesh.castShadow=true;
  propMesh.receiveShadow=true;
  scene.add(propMesh);
}

function grass3D(scene,plants,world3d){
  const rng=seedRandom(541);
  const parts=[];
  function tuft(g,col){
    const gg=g.index?g.toNonIndexed():g;
    gg.deleteAttribute('uv');
    const arr=new Float32Array(gg.attributes.position.count*3);
    const rgb=new T.Color(col).convertLinearToSRGB();
    for(let j=0;j<arr.length;j+=3)rgb.toArray(arr,j);
    gg.setAttribute('color',new T.BufferAttribute(arr,3));
    parts.push(gg);
  }
  function blade(x,z,h,w,a,lean,col){
    const g=new T.PlaneGeometry(1,1,1,2);
    for(let k=0;k<6;k++){
      const y=.5+g.attributes.position.getY(k);
      g.attributes.position.setXYZ(k,w*g.attributes.position.getX(k)*(y===1?.42:1)+y*y*lean,h*y,0);
    }
    tuft(g.rotateY(a).translate(x,-.006,z),col);
  }
  for(let i=0;i<900;i++){
    const a=rng()*Math.PI*2;
    let r=1.1+Math.pow(rng(),.6)*13.2;
    if(r>maxRadius+.16&&r<maxRadius+1.04)r=r<maxRadius+.60?maxRadius+.12:maxRadius+1.08;
    const x=Math.sin(a)*r,z=Math.cos(a)*r;
    const h=(.045+.12*rng())*Math.min(1,r*.36);
    plants.push(new T.Vector3(x,h,z));
    // Calmer rich RPG grass tones (no blinding neon!)
    const palette=rng()<.62?[0x38743d,0x4b873b,0x649b40]:[0x5d8d3a,0x7ca244,0xa5b459];
    for(let q=-1;q<=1;q++){
      blade(x+q*.034,z,h*(1-.34*Math.abs(q)),.045,rng()*.9,q*h*.44,palette[q+1]);
    }
  }
  function flower(x,z,h,col){
    plants.push(new T.Vector3(x,h,z));
    blade(x,z,h,.023,0,.005,0x316638);
    blade(x,z,h*.61,.041,0,-.061,0x3a7638);
    const angle=rng()*1.34-.67;
    for(let i=0;i<5;i++){
      const a=i*1.2566;
      tuft(new T.PlaneGeometry(.044,.051).rotateZ(-a).translate(.036*Math.sin(a),.036*Math.cos(a),0)
        .rotateX(-.34).rotateY(angle).translate(x,h,z),col);
    }
    tuft(new T.BoxGeometry(.042,.042,.042).translate(x,h,z),0xd48e24);
  }
  const bouquets=[[-1.42,1.46],[2.3,1.25],[-2.43,-1.65],[2.25,-2.4],[-3.8,-4.7],[.86,-6.3]];
  for(let i=0;i<56;i++){
    const a=rng()*Math.PI*2;
    let r=4+rng()*8.5;
    if(r>maxRadius-.05&&r<maxRadius+1.15)r=r<maxRadius+.55?maxRadius-.15:maxRadius+1.25;
    bouquets.push([Math.sin(a)*r,Math.cos(a)*r]);
  }
  bouquets.forEach(([x,z],i)=>{
    for(let k=0;k<3;k++)flower(x+rng()*.44-.22,z+rng()*.33-.165,.115+.16*rng(),
      k===1&&i%3===0?0xddb84e:i%4===2?0xd98a8e:0xe2e0c8);
  });
  const extra={uTime:{value:0}};
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,extra);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nuniform float uTime;\nvarying vec3 vWP;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        float sway=sin(uTime*2.1+transformed.x*.85+transformed.z*.65)*.022*clamp(transformed.y*4.,0.,1.);
        transformed.x+=sway;`)
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWP;')
      .replace('#include <opaque_fragment>',`
        float smMask=1.;
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow dl0=directionalLightShadows[0];
          smMask=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
        #endif
        float sm=mix(.54,1.,smMask);
        vec3 c=vColor.rgb*sm;
        float mist=smoothstep(9.,38.,length(cameraPosition-vWP));
        c=mix(c,vec3(.58,.74,.69),mist*.78);
        gl_FragColor=vec4(clamp(c,0.,1.),1.);`)
      .replace('#include <colorspace_fragment>','');
  };
  mat.customProgramCacheKey=()=>'poketsoul-grass3d';
  const mesh=new T.Mesh(mergeGeometries(parts),mat);
  mesh.receiveShadow=true;
  scene.add(mesh);
  return extra;
}

function boundaryWall(scene,hero,night,world3d) {
  const rIn=maxRadius+.36,rOut=rIn+.44,rMid=(rIn+rOut)*.5;
  const wallH=.27,capH=.042,seg=72;
  const parts=[];
  function tagPart(geo,kind){
    const arr=new Float32Array(geo.attributes.position.count);
    arr.fill(kind);
    geo.setAttribute('part',new T.BufferAttribute(arr,1));
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');
    parts.push(g);
  }
  // Helper: extruded annular ring from y0..y1 between r0 and r1
  function ring(r0,r1,y0,y1,kind){
    const pos=[],norm=[],part=[];
    function quad(a,b,c,d,nx,ny,nz){
      pos.push(...a,...b,...c,...a,...c,...d);
      for(let i=0;i<6;i++){norm.push(nx,ny,nz);part.push(kind);}
    }
    for(let i=0;i<seg;i++){
      const a0=2*Math.PI*i/seg,a1=2*Math.PI*(i+1)/seg,am=(a0+a1)*.5;
      const s0=Math.sin(a0),c0=Math.cos(a0),s1=Math.sin(a1),c1=Math.cos(a1);
      const sm=Math.sin(am),cm=Math.cos(am);
      const i00=[r0*s0,y0,r0*c0],i10=[r0*s1,y0,r0*c1],i01=[r0*s0,y1,r0*c0],i11=[r0*s1,y1,r0*c1];
      const o00=[r1*s0,y0,r1*c0],o10=[r1*s1,y0,r1*c1],o01=[r1*s0,y1,r1*c0],o11=[r1*s1,y1,r1*c1];
      // Inner face (facing arena center)
      quad(i00,i01,i11,i10,-sm,0,-cm);
      // Outer face
      quad(o00,o10,o11,o01,sm,0,cm);
      // Top face
      quad(i01,o01,o11,i11,0,1,0);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('part',new T.Float32BufferAttribute(part,1));
    parts.push(g);
  }
  // Main 3-course brick wall body + overhanging stone coping cap + base stone plinth
  ring(rIn,rOut,0,wallH,0);
  ring(rIn-.035,rOut+.035,wallH,wallH+capH,1);
  if(world3d)ring(rIn-.025,rOut+.025,0,.045,1);

  // 16 short stone/brick posts evenly spaced every 22.5 deg for clear radial landmarks
  const posts=16;
  for(let i=0;i<posts;i++){
    const a=2*Math.PI*i/posts;
    const x=rMid*Math.sin(a),z=rMid*Math.cos(a);
    const body=new T.BoxGeometry(.54,.33,.54).rotateY(a).translate(x,.165,z);
    tagPart(body,2);
    const cap=new T.BoxGeometry(.62,.052,.62).rotateY(a).translate(x,.33+.026,z);
    tagPart(cap,3);
  }

  if(world3d){
    const extra={hero:{value:hero.position},rMid:{value:rMid},uSunDir:{value:world3d.sunDir.clone()}};
    const mat=new T.MeshLambertMaterial({color:0xffffff});
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,extra);
      shader.vertexShader=shader.vertexShader
        .replace('#include <common>','#include <common>\nattribute float part;\nvarying vec3 wp,wn;\nvarying float vPart;')
        .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nwp=(modelMatrix*vec4(transformed,1.)).xyz;\nwn=normalize(mat3(modelMatrix)*objectNormal);\nvPart=part;');
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <common>',`#include <common>
          varying vec3 wp,wn;
          varying float vPart;
          uniform vec3 hero,uSunDir;
          uniform float rMid;
          ${noise}`)
        .replace('#include <opaque_fragment>',`
          vec3 target=hero+vec3(0.,.45,0.);
          vec3 ray=target-cameraPosition;
          float rayLen=max(.001,length(ray));
          vec3 toFrag=wp-cameraPosition;
          float proj=dot(toFrag,ray)/(rayLen*rayLen);
          float ahead=(1.-proj)*rayLen;
          if(proj>.04 && ahead>.62){
            float perp=length(toFrag-ray*proj);
            if(perp<.46){
              vec2 px=mod(floor(gl_FragCoord.xy),2.);
              float dither=px.x+px.y*2.;
              float cut=(1.-smoothstep(.16,.46,perp))*3.8;
              if(dither<cut)discard;
            }
          }
          float arc=atan(wp.z,wp.x)*rMid;
          vec2 qp=vec2(arc,wp.y);
          vec3 n=normalize(wn);
          float smMask=1.;
          #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
            DirectionalLightShadow dl0=directionalLightShadows[0];
            smMask=receiveShadow?getShadow(directionalShadowMap[0],dl0.shadowMapSize,dl0.shadowIntensity,dl0.shadowBias,dl0.shadowRadius,vDirectionalShadowCoord[0]):1.;
          #endif
          float sm=mix(.60,1.,smMask);
          float sun=clamp(dot(n,uSunDir)*.55+.45,0.,1.)*sm;
          float shade=sun<.44?.66:sun<.74?.86:1.02;
          vec3 c;
          if(vPart>.5 && vPart<1.5 || vPart>2.5){
            float tile=floor(qp.x/.58);
            float edge=fract(qp.x/.58);
            float seam=step(edge,.045)+step(.955,edge);
            float v=hash21(vec2(tile,floor(vPart+.5)));
            c=mix(vec3(.62,.59,.52),vec3(.72,.68,.60),v);
            if(n.y<.65)c*=.84;
            if(seam>.5)c*=.65;
            c*=shade;
          }else{
            float courseH=.09,brickW=.34;
            float row=floor(qp.y/courseH);
            float u=qp.x/brickW+mod(row,2.)*.5;
            float col=floor(u);
            vec2 cell=fract(vec2(u,qp.y/courseH));
            float mortar=step(cell.x,.075)+step(.925,cell.x)+step(cell.y,.12)+step(.88,cell.y);
            float tone=hash21(vec2(col,row+vPart*7.));
            vec3 brick=tone<.25?vec3(.49,.27,.21):tone<.55?vec3(.57,.32,.24):
              tone<.82?vec3(.63,.37,.27):vec3(.44,.25,.20);
            if(vPart>1.5)brick=mix(brick,vec3(.56,.49,.41),.32);
            c=mortar>.5?vec3(.33,.28,.24):brick;
            float base=smoothstep(0.,.065,wp.y);
            c=mix(c*vec3(.56,.66,.50),c,base);
            c*=shade;
          }
          float dist=length(cameraPosition-wp);
          float mist=smoothstep(9.,38.,dist);
          c=mix(c,vec3(.26,.54,.44),smoothstep(10.,26.,dist)*.28);
          c=mix(c,vec3(.58,.74,.69),mist*.75);
          gl_FragColor=vec4(clamp(c,0.,1.),1.);`)
        .replace('#include <colorspace_fragment>','');
    };
    mat.customProgramCacheKey=()=>'poketsoul-wall3d';
    const mesh=new T.Mesh(mergeGeometries(parts),mat);
    mesh.name='경기장 담장';
    mesh.castShadow=true;
    mesh.receiveShadow=true;
    scene.add(mesh);
    return mesh;
  }

  const mat=new T.ShaderMaterial({
    uniforms:{hero:{value:hero.position},rMid:{value:rMid},...(night?.uniforms??{})},
    vertexShader:`
      attribute float part;
      varying vec3 wp,wn;
      varying float vPart;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        wp=world.xyz;
        wn=normalize(mat3(modelMatrix)*normal);
        vPart=part;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 wp,wn;
      varying float vPart;
      uniform vec3 hero;
      uniform float rMid;
      ${noise}
      ${night?nightLightGLSL:''}
      void main(){
        // Keep the hero 100% unobstructed if a wall segment sits directly in front of
        // the hero between camera and hero, without dithering walls beside the hero.
        vec3 target=hero+vec3(0.,.45,0.);
        vec3 ray=target-cameraPosition;
        float rayLen=max(.001,length(ray));
        vec3 toFrag=wp-cameraPosition;
        float proj=dot(toFrag,ray)/(rayLen*rayLen);
        float ahead=(1.-proj)*rayLen;
        if(proj>.04 && ahead>.62){
          float perp=length(toFrag-ray*proj);
          if(perp<.46){
            vec2 px=mod(floor(gl_FragCoord.xy),2.);
            float dither=px.x+px.y*2.;
            float cut=(1.-smoothstep(.16,.46,perp))*3.8;
            if(dither<cut)discard;
          }
        }

        // Pixel-crisp world-space running-bond bricks & stone coping
        float arc=atan(wp.z,wp.x)*rMid;
        vec2 qp=floor(vec2(arc,wp.y)*28.)/28.;
        vec3 n=normalize(wn);
        float sun=clamp(dot(n,normalize(vec3(.42,.82,.38)))*.55+.45,0.,1.);
        // Crisp 3-step cel light matching meadow HD-2D look
        float shade=sun<.46?.72:sun<.76?.90:1.06;
        vec3 c;
        if(vPart>.5 && vPart<1.5 || vPart>2.5){
          // Cut sandstone coping stone cap
          float tile=floor(qp.x/.58);
          float edge=fract(qp.x/.58);
          float seam=step(edge,.045)+step(.955,edge);
          float v=hash21(vec2(tile,floor(vPart+.5)));
          c=mix(vec3(.78,.74,.65),vec3(.88,.84,.74),v);
          if(n.y<.65)c*=.84;
          if(seam>.5)c*=.68;
          c*=shade;
        }else{
          // 3-course running-bond warm terracotta brick
          float courseH=.09;
          float brickW=.34;
          float row=floor(qp.y/courseH);
          float stagger=mod(row,2.)*.5;
          float u=qp.x/brickW+stagger;
          float col=floor(u);
          vec2 cell=fract(vec2(u,qp.y/courseH));
          float mortar=step(cell.x,.075)+step(.925,cell.x)+step(cell.y,.12)+step(.88,cell.y);
          float tone=hash21(vec2(col,row+vPart*7.));
          vec3 brick=tone<.25?vec3(.63,.35,.27):tone<.55?vec3(.72,.41,.31):
            tone<.82?vec3(.77,.47,.35):vec3(.56,.32,.25);
          // Subtle warm-stone trim on posts (vPart > 1.5)
          if(vPart>1.5)brick=mix(brick,vec3(.68,.59,.50),.32);
          c=mortar>.5?vec3(.42,.36,.31):brick;
          // Ground grass-contact darkening & moss hint at very base
          float base=smoothstep(0.,.065,wp.y);
          c=mix(c*vec3(.58,.68,.52),c,base);
          c*=shade;
        }
        #ifdef NIGHT
          c=meadowLight(c,wp,1.);
        #else
          float dist=length(cameraPosition-wp);
          float mist=smoothstep(7.,34.,dist);
          c=mix(c,vec3(.36,.744,.531),smoothstep(10.,26.,dist)*.32);
          c=mix(c,vec3(.683,.879,.798),mist*.78);
        #endif
        gl_FragColor=vec4(c,1.);
      }`
  });
  if(night)mat.defines={NIGHT:1};
  const mesh=new T.Mesh(mergeGeometries(parts),mat);
  mesh.name='경기장 담장';
  scene.add(mesh);
  return mesh;
}

function coverWalls2D(scene,hero,night,pillar){
  const pieces=[];
  for(const [i,w] of coverStones.entries()){
    if(w.pillar!==pillar)continue;
    const {half:h,depth:b,height:y}=w;
    function block(x,cy,z,width,height,depth,tone,tilt=0){
      const g=new T.BoxGeometry(width,height,depth).rotateZ(tilt).translate(x,cy,z).rotateY(w.a).translate(w.x,0,w.z);
      const attr=[];
      for(let j=0;j<g.attributes.position.count;j++)attr.push(tone,i,w.x,w.z);
      g.setAttribute('masonry',new T.Float32BufferAttribute(attr,4));
      pieces.push(g);
    }
    block(0,.12,0,2*h,.26,2*b,.86);
    block(0,.31,0,2*h-.08,.13,2*b-.09,1.22);
    const rows=pillar?6:4,step=(y-.7)/rows;
    for(let j=0;j<rows;j++){
      const at=.38+(j+.5)*step;
      const gap=(j%2?.36:-.36)*h;
      for(const [l,r] of pillar?[[-h,h]]:[[-h,gap],[gap,h]]){
        block((l+r)/2,at,0,r-l-.024,step-.018,2*b-.16,.88+((j+i*3+(r===h?4:1))%7)*.04);
      }
    }
    block(0,y-.28,0,2*h-.06,.088,2*b-.04,2);
    block(0,y-.125,0,2*h,.207,2*b,1.26);
    for(const s of [-1,1]){
      block((h-.15)*s,y*.5,0,.22,y-.47,2*b-.06,.78);
      block(0,1.29,s*(b-.078),.68,.68,.042,.64,Math.PI/4);
      block(0,1.29,s*(b-.052),.5,.5,.04,2,Math.PI/4);
      block(0,1.29,s*(b-.031),.32,.32,.014,.64,Math.PI/4);
      block(0,1.29,s*(b-.02),.12,.12,.015,2,Math.PI/4);
    }
  }
  const time={value:0},signal={value:0},safe={value:-1};
  const mat=new T.ShaderMaterial({
    defines:night?{NIGHT:1}:{},
    uniforms:{hero:{value:hero.position},time,signal,safe,...(night?.uniforms??{})},
    vertexShader:`
      attribute vec4 masonry;
      varying vec4 vBlock;
      varying vec3 wp,wn;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        wp=world.xyz;
        wn=normalize(mat3(modelMatrix)*normal);
        vBlock=masonry;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec4 vBlock;
      varying vec3 wp,wn;
      uniform vec3 hero;
      uniform float time,signal,safe;
      ${noise}
      ${night?nightLightGLSL:''}
      void main(){
        float distEye=length(cameraPosition-wp);
        if(distEye<.9)discard;
        vec2 eye=cameraPosition.xz-hero.xz;
        float span=max(.01,length(eye));
        vec2 axis=eye/span,offset=vBlock.zw-hero.xz;
        float along=dot(axis,offset),side=abs(dot(axis,vec2(-offset.y,offset.x)));
        float sight=mix(hero.y+.65,cameraPosition.y,along/span);
        if(along>0.&&along<span&&side<2.05&&sight<4.&&wp.y>.30&&
           mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>.5)discard;
        vec3 n=normalize(wn);
        float sun=clamp(dot(n,normalize(vec3(.42,.82,.38)))*.55+.45,0.,1.);
        float shade=sun<.46?.70:sun<.76?.90:1.06;
        vec2 qp=floor((wp.xz+wp.y*vec2(.75,-.74))*18.)/18.;
        float grain=hash21(qp);
        vec3 col=vec3(.56,.54,.49)*vBlock.x*shade*(.92+.14*step(.52,grain));
        col*=mix(vec3(.65,.74,.58),vec3(1.),smoothstep(0.,.38,wp.y));
        if(vBlock.x>1.9){
          float held=1.-step(.25,abs(vBlock.y-safe));
          vec3 glow=mix(vec3(1.,.72,.26),vec3(.28,1.,.94),held);
          col=mix(vec3(.66,.46,.22),glow,.18+signal*(.74+.08*cos(time*5.)));
        }
        #ifdef NIGHT
          col=meadowLight(col,wp,1.);
        #else
          float mist=smoothstep(10.,42.,distEye);
          col=mix(col,vec3(.683,.879,.798),mist*.55);
        #endif
        gl_FragColor=vec4(col,1.);
      }`
  });
  const mesh=new T.Mesh(mergeGeometries(pieces),mat);
  mesh.visible=false;
  mesh.name=pillar?'2D 외곽 석주':'2D 방벽';
  scene.add(mesh);
  const ready=coverStones.find(w=>w.pillar===pillar).ready;
  return (t,now,lit,index,hide)=>{
    const u=T.MathUtils.smoothstep(t,ready-.64,ready);
    mesh.visible=!hide&&u>0;
    mesh.position.y=-(1-u)*4.2;
    time.value=now;
    signal.value=lit;
    safe.value=index;
  };
}

export function meadow(scene,hero,plants=[],night,caster,world3d=null) {
  const dome=sky(scene,night,world3d);
  const ground=world3d?terrain3D(scene,hero,world3d):terrain(scene,hero,night,caster);
  let wind=null;
  if(world3d){
    scenery3D(scene,world3d);
    wind=grass3D(scene,plants,world3d);
  }else{
    scenery(scene,night);
    grass(scene,plants,night);
  }
  const wall=boundaryWall(scene,hero,night,world3d);
  const walls2D=!world3d?coverWalls2D(scene,hero,night,false):null;
  const pillars2D=!world3d?coverWalls2D(scene,hero,night,true):null;
  const outerRing=!world3d?new T.Mesh(
    new T.RingGeometry(outerRadius+.15,outerRadius+.55,96).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:night?0x455a7e:0xc4b79b,side:T.DoubleSide})
  ):null;
  if(outerRing){
    outerRing.position.y=.025;
    outerRing.visible=false;
    scene.add(outerRing);
  }
  return (t,camera,jump,charge,centers,running,impact,tip,boost,lockedTarget,water=null)=>{
    night?.update(t,centers,hero.position,camera,lockedTarget);
    if(wind)wind.uTime.value=t;
    const gt=giantAge(water);
    const shrink=T.MathUtils.smoothstep(gt,.12,.92);
    wall.visible=!centers&&shrink<.99;
    wall.position.y=-shrink*.55;
    if(ground.flatRadius)ground.flatRadius.value=gt>0?Math.max(12,arenaRadius(water)+1.5):0;
    if(outerRing)outerRing.visible=!centers&&gt>.9;
    if(walls2D&&pillars2D){
      const m=water?.clock?.move;
      const lit=!!(water?.giant&&water.active&&(m?.id==='salvo'||m?.id==='radial'||m?.id==='echo')&&water.clock.time>=0&&water.clock.time<(m.stop??m.beats.at(-1).at));
      const block=lit?between(water.boss.position,hero.position):null;
      const index=block?coverStones.indexOf(block.wall):-1;
      walls2D(gt,t,Number(lit),index,!!centers);
      pillars2D(gt,t,Number(lit),index,!!centers);
    }
    ground.flash.value.copy(impact);
    const yaw=hero.rotation.y,sn=Math.sin(yaw),cs=Math.cos(yaw);
    const reflected=ground.reflection.value;
    if(tip)reflected.set(tip.x*cs+tip.z*sn,tip.z*cs-tip.x*sn,
      .93/(1+Math.max(0,hero.position.y+tip.y)*1.3),Number(boost));
    else reflected.set(0,0,0,Number(boost));
    const axis=camera.matrixWorld.elements;
    ground.sunAxis.value.set(axis[0],axis[2]).normalize();
    ground.stride.value.set(Math.sin(hero.rotation.y),Math.cos(hero.rotation.y),running);
    if(centers)ground.centers.value.copy(centers);
    else ground.centers.value.setScalar(0);
    dome.position.copy(camera.position);
    dome.material.uniforms.time.value=t;
    ground.lift.value=jump;
    ground.charge.value=charge;
  };
}
