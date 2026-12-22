import {pixelTexture,star,ramp,gold} from './pixel-stage.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const count=30;
const lightHeight=2.38;

// The field, foliage and sprite shaders all use display-space palettes.
// Each light's xyz and intensity also drive its visible glow in the scene.
export const nightLightGLSL=`
  uniform vec3 lantern;
  // Towards the moon, along the ground shadow it casts in shadowDirection.
  const vec3 moonRay=vec3(-.231,.642,-.732);
  uniform vec4 flies[${count}];
  float lampLight(vec3 p){
    vec3 delta=lantern-p;
    float d2=dot(delta,delta);
    return (1.-smoothstep(8.,30.,d2))*min(1.12,8.8/(2.4+d2));
  }
  float flyLight(vec3 p){
    float light=0.;
    for(int i=0;i<${count};i++){
      vec3 d=flies[i].xyz-p;
      float k=max(0.,1.-dot(d,d)*.32);
      light+=flies[i].w*k*k*k;
    }
    return min(1.3,light);
  }
  vec3 meadowLight(vec3 color,vec3 p,float visibility){
    vec3 moon=color*vec3(.15,.34,.62)+vec3(.004,.002,.055);
    vec3 pool=color*vec3(.97,.67,.21)+vec3(.068,.014,0.);
    vec3 c=mix(moon,pool,min(1.,lampLight(p)*visibility));
    c+=flyLight(p)*(color*vec3(.34,.29,.025)+vec3(.05,.05,.008));
    return mix(c,vec3(.12,.22,.35),smoothstep(9.,33.,distance(p,cameraPosition))*.85);
  }`;

// Dome coordinates are fixed to the compass. Panning changes the view,
// but the moon, stars and distant ridges remain in the same direction.
export const nightSkyGLSL=`
  vec2 skyUV=vec2(atan(d.x,-d.z),asin(d.y));
  float h=smoothstep(.02,.36,d.y);
  vec3 sky=mix(vec3(.31,.39,.62),vec3(.039,.061,.192),pow(h,.6));
  vec2 starUV=skyUV*39.;
  vec2 id=floor(starUV);
  float seed=hash21(id);
  vec2 point=fract(starUV)-.18-.64*vec2(hash21(id+8.),hash21(id+31.));
  float blink=.78+.22*sin(1.5*time+seed*125.);
  float star=1.-smoothstep(.025,.105,length(point));
  if(seed>.984)star+=max(0.,1.-min(abs(point.x),abs(point.y))*20.-length(point)*3.6);
  sky+=vec3(.75,.89,1.)*star*blink*step(.82,seed)*smoothstep(.06,.18,d.y);
  vec2 m=skyUV-vec2(-.106,.193);
  float r=length(m);
  sky+=vec3(.16,.28,.38)*exp(-r*19.);
  if(r<.030 && length(m-vec2(.012,.009))>.026)sky=vec3(1.,.97,.79);
  vec2 p=floor(skyUV*300.)/300.*vec2(5.,22.)+vec2(time*.023,0.);
  float wisp=.69*noise(p)+.31*noise(p*2.8);
  float cloud=step(.59,wisp)*.14+step(.66,wisp)*.22;
  sky=mix(sky,vec3(.46,.51,.77),cloud*(1.-smoothstep(.08,.27,d.y)));
  gl_FragColor=vec4(sky,1.);
`;

// One mesh for the cut stone, fluted cast iron, brass trim and glass.
function streetLamp(scene){
  const pieces=[];
  function band(y0,y1,r0,r1,color,top=color,sides=8,x=0,z=0){
    const g=new T.CylinderGeometry(r1,r0,y1-y0,sides,1,false,Math.PI/sides);
    const {position,normal}=g.attributes;
    const colors=new Float32Array(position.count*3);
    const low=new T.Color(color).convertLinearToSRGB(), high=new T.Color(top).convertLinearToSRGB();
    const rgb=new T.Color();
    for(let i=0;i<position.count;i++){
      const side=.79+.21*normal.getX(i)+.13*normal.getZ(i)+.1*normal.getY(i);
      rgb.copy(position.getY(i)>0?high:low).multiplyScalar(side).toArray(colors,i*3);
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    pieces.push(g.translate(x,(y1+y0)*.5,z));
  }
  const iron=0x25334b,bronze=0xb97539,brass=0xffbb59;
  band(0,.09,.34,.34,0x373448,0x8c796a);
  band(.09,.16,.3,.24,0x89705b,0xbd9669);
  band(.16,.24,.2,.18,iron,bronze);
  band(.24,.53,.16,.125,iron,0x545262);
  band(.53,.62,.14,.086,bronze,brass);
  band(.62,1.84,.079,.066,iron,0x75544a);
  band(1.78,1.87,.098,.105,bronze,brass);
  band(1.87,2.06,.08,.248,iron,0xe3994c);
  band(2.06,2.13,.26,.25,bronze,brass);
  band(2.13,lightHeight,.19,.226,0xff932d,0xfffcc4,6);
  band(lightHeight,2.64,.226,.26,0xfffcc4,0xffb33c,6);
  for(let i=0;i<6;i++){
    const a=(i+.5)*Math.PI/3;
    band(2.11,2.66,.018,.022,0x854421,0xa6642c,5,.224*Math.sin(a),.224*Math.cos(a));
  }
  band(2.64,2.69,.32,.36,brass,bronze,6);
  band(2.69,2.75,.37,.25,iron,0x465875,6);
  band(2.75,2.92,.25,.055,0x344861,0x6487a0,6);
  band(2.92,2.97,.06,.078,bronze,brass);
  band(2.97,3.105,.078,.001,bronze,brass);
  const mesh=new T.Mesh(mergeGeometries(pieces),new T.ShaderMaterial({
    transparent:true,uniforms:{opacity:{value:1}},
    vertexShader:`attribute vec3 color;
      varying vec3 tone;
      void main(){
        tone=color;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 tone;
      uniform float opacity;
      void main(){gl_FragColor=vec4(tone,opacity);}`
  }));
  mesh.name='가로등';
  scene.add(mesh);
  return mesh;
}

// Instanced camera-facing quads share depth with the world. Only the lantern
// halo moves to the near surface of its glass to avoid clipping inside it.
// Fireflies print before the fighters and never cross a face.
function glows(scene,lantern,flies){
  const green=ramp('11262d 215634 528633 809333 b4cc3f c1eb60 f5ff97 fffff0');
  const {map}=pixelTexture(64,32,p=>{
    for(const [x,c] of [[16,green],[48,gold]]){
      const lamp=x>32;
      p.disc(x,16,lamp?15:11,r=>c[r<.22?5:r<.47?4:3],r=>r<.19?.46:r<.3?.22:r<.51?.13:r<.76?.06:.03);
      p.glow(x,16,13,c[4],lamp?.48:.26);
      if(!lamp)star(p,x,16,2,c[7]);
    }
  });
  const glow=(n,lamp)=>{
    const geo=new T.InstancedBufferGeometry();
    geo.copy(new T.PlaneGeometry(2,2));
    const lights=new T.InstancedBufferAttribute(new Float32Array(n*4),4);
    geo.setAttribute('source',lights);
    geo.instanceCount=n;
    const mesh=new T.Mesh(geo,new T.ShaderMaterial({
      uniforms:{ink:{value:map},lamp:{value:lamp}},transparent:!!lamp,blending:T.AdditiveBlending,depthWrite:false,
      vertexShader:`
        attribute vec4 source;
        varying vec2 q;
        varying float power;
        uniform float lamp;
        void main(){
          vec4 view=modelViewMatrix*vec4(source.xyz,1.);
          float depth=-view.z;
          view.z+=lamp*.38;
          float size=mix(clamp(depth*.048,.155,.52),1.06,lamp);
          view.xy+=position.xy*size;
          q=position.xy;
          power=source.w*smoothstep(.65,2.1,depth)*(1.-smoothstep(13.,23.,depth));
          gl_Position=projectionMatrix*view;
        }`,
      fragmentShader:`
        varying vec2 q;
        varying float power;
        uniform float lamp;
        uniform sampler2D ink;
        void main(){
          vec4 glow=texture2D(ink,vec2((lamp+.5+.49*q.x)*.5,.5+.49*q.y));
          gl_FragColor=vec4(glow.rgb,power*glow.a);
        }`
    }));
    mesh.frustumCulled=false;
    mesh.renderOrder=lamp?5:3.4;
    scene.add(mesh);
    return lights;
  };
  const halo=glow(1,1),swarm=glow(count,0);
  return opacity=>{
    halo.setXYZW(0,lantern.x,lantern.y,lantern.z,opacity);
    for(let i=0;i<count;i++)flies[i].toArray(swarm.array,4*i);
    halo.needsUpdate=swarm.needsUpdate=true;
  };
}

// Blend light directions at the actor, before projecting any ink. xy is
// ground travel per unit of height. z is inverse light height (0 at infinity).
// Mixing the resulting silhouettes instead would draw multiple sets of ears.
export function shadowDirection(out,hero,lantern,flies){
  const dx=hero.x-lantern.x,dz=hero.z-lantern.z;
  const key=1-T.MathUtils.smoothstep(Math.hypot(dx,dz),2.65,5.4);
  out.set(.36*(1-key)+dx/lantern.y*key,1.14*(1-key)+dz/lantern.y*key,key/lantern.y);
  for(const fly of flies){
    const x=hero.x-fly.x,z=hero.z-fly.z,dy=hero.y+.55-fly.y;
    const k=Math.max(0,1-(x*x+z*z+dy*dy)*.32);
    const weight=fly.w*k*k*k*(.6-.49*key)/Math.max(.7,fly.y);
    out.x+=x*weight;
    out.y+=z*weight;
  }
  return out;
}

export function nightMeadow(scene){
  const lantern=new T.Vector3(0,lightHeight,0);
  const projection=new T.Vector3();
  const flies=Array.from({length:count},()=>new T.Vector4());
  const lamp=streetLamp(scene),updateGlows=glows(scene,lantern,flies);
  const paths=flies.map((_,i)=>{
    // Two close passes through the starting clearing, then a loose spiral
    // of independent, world-anchored paths across the walkable field.
    const a=i*2.39996,r=1.3+i*.342;
    return {x:i<2?-1.38:r*Math.sin(a),z:i<2?1.32:r*Math.cos(a),
      y:.46+(i*7%11)*.113,phase:a,speed:.47+(i*3%7)*.068};
  });
  function lampCover(point,camera,eyeHeight,width){
    const dx=camera.position.x-point.x,dz=camera.position.z-point.z;
    const distance=Math.max(.001,Math.hypot(dx,dz));
    const along=-(point.x*dx+point.z*dz)/distance;
    const side=Math.abs(point.x*dz-point.z*dx)/distance;
    const height=T.MathUtils.lerp(point.y+eyeHeight,camera.position.y,along/distance);
    return T.MathUtils.smoothstep(along,-.28,.12)
      *(1-T.MathUtils.smoothstep(side,width,width+.62))*(1-T.MathUtils.smoothstep(height,3.,3.9));
  }
  function update(time,compare,hero,camera,lockedTarget){
    lamp.visible=!compare;
    // Fade the whole lamp when it crosses either line of sight. The light
    // and the cast shadows keep their world position and intensity.
    const cover=Math.max(lampCover(hero,camera,.62,.32),lockedTarget?lampCover(lockedTarget,camera,2.85,.92):0);
    const opacity=1-.88*cover;
    lamp.material.uniforms.opacity.value=opacity;
    for(let i=0;i<count;i++){
      const {x,z,y,phase,speed}=paths[i],t=time*speed+phase;
      const pulse=.5+.5*Math.sin(3.1*t+.8*Math.sin(1.7*t));
      flies[i].set(x+1.09*Math.cos(t)+.29*Math.sin(2.8*t),
        y+.23*Math.sin(1.82*t)+.12*Math.cos(3.14*t),
        z+.81*Math.sin(t)+.34*Math.cos(2.17*t),.18+.82*pulse*pulse);
    }
    shadowDirection(projection,hero,lantern,flies);
    updateGlows(lamp.visible?opacity:0);
  }
  return {uniforms:{lantern:{value:lantern},flies:{value:flies},shadowSlope:{value:projection}},update};
}
