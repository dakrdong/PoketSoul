// Air between the lens and the court: shafts from the eclipse, a cold mist
// along the slate and light bleeding out of flame and magic. Everything here
// runs on the dot grid, before the palette, so no effect adds its own colours.
import * as T from 'three';

export const eclipseDir=new T.Vector3(-.651,.018,-.759).normalize();
export const stoneNoise=`
  float grain(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float strata(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(grain(i),grain(i+vec2(1,0)),u.x),
               mix(grain(i+vec2(0,1)),grain(i+1.),u.x),u.y);
  }
  float drift(vec2 p){
    return strata(p)*.55+strata(p*2.32+4.)*.28+strata(p*5.3)*.12+strata(p*12.6)*.05;
  }`;

// colorRT alpha is a material tag. PixelFX uses .5 and the seals .36. Slate
// stores its water film between .62 and .92, sparks .95, other scenery .98,
// upright 2D panels 253/255 (.992) and 3D fighters 1.
export const wetTag=`(.92-.30*clamp(wet,0.,1.))`;
export const sparkTag='.95';
export const sceneryTag='.98';
export const panelTag='(253./255.)';

const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const gatherFragment=`
  varying vec2 vUv;
  uniform sampler2D uColorTex,uDepth;
  uniform vec2 uTexel;
  void main(){
    vec4 sum=vec4(0.);
    for(int j=0;j<2;j++)for(int i=0;i<2;i++){
      vec2 st=vUv+(vec2(float(i),float(j))-.5)*uTexel;
      vec4 c=texture2D(uColorTex,st);
      float top=max(max(c.r,c.g),.89*c.b);
      bool magic=abs(c.a-.5)<.003||abs(c.a-.36)<.003;
      float power=magic?smoothstep(.52,.98,top):c.a>.989?0.:smoothstep(.70,1.,top)*.8;
      sum.rgb+=c.rgb*power;
      // Open sky is the only thing left at the far plane.
      if(texture2D(uDepth,st).r>.99999)sum.a+=smoothstep(.30,.92,dot(c.rgb,vec3(.4,.5,.1)));
    }
    gl_FragColor=sum*.25;
  }`;
const beamFragment=`
  varying vec2 vUv;
  uniform sampler2D uGather;
  uniform vec2 uSun;
  void main(){
    vec2 stride=(uSun-vUv)/30.;
    // Keep an off-screen sun from skipping over whole pillars.
    stride*=min(1.,.045/max(.0001,length(stride)));
    vec2 st=vUv;
    float light=0.,weight=1.,total=0.;
    for(int i=0;i<30;i++){
      light+=texture2D(uGather,clamp(st,vec2(.004),vec2(.996))).a*weight;
      total+=weight;
      weight*=.955;
      st+=stride;
    }
    gl_FragColor=vec4(light/total);
  }`;
const blurFragment=`
  varying vec2 vUv;
  uniform sampler2D uSource;
  uniform vec2 uStep;
  void main(){
    vec4 c=texture2D(uSource,vUv)*.2042;
    c+=(texture2D(uSource,vUv+uStep*1.4)+texture2D(uSource,vUv-uStep*1.4))*.2344;
    c+=(texture2D(uSource,vUv+uStep*3.3)+texture2D(uSource,vUv-uStep*3.3))*.1163;
    c+=(texture2D(uSource,vUv+uStep*5.2)+texture2D(uSource,vUv-uStep*5.2))*.0472;
    gl_FragColor=c;
  }`;

export const airGLSL=`
  uniform sampler2D uGlowTex,uBeamTex;
  uniform mat4 uUnproject,uProject;
  uniform vec3 uEye,uEclipse;
  uniform float uBeam,uClock;
  ${stoneNoise}
  vec3 placeAt(vec2 st,float z){
    vec4 p=uUnproject*vec4(vec3(st,z)*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec3 airColor(vec3 ray){
    float toSun=max(0.,dot(ray,uEclipse));
    vec3 c=mix(vec3(.205,.245,.325),vec3(.35,.385,.44),smoothstep(-.2,.12,ray.y));
    return mix(c,vec3(.72,.44,.24),.74*pow(toSun,14.));
  }
  // Exponential mist, integrated along the view ray.
  float mistTo(vec3 p){
    vec3 d=p-uEye;
    float len=length(d),fall=1.25;
    float a=exp(-fall*max(0.,uEye.y)),b=exp(-fall*max(0.,p.y));
    float k=abs(d.y)<.02?b:(a-b)/(fall*(p.y-uEye.y));
    float wisps=.45+1.15*drift(p.xz*.34+vec2(.11,.047)*uClock+p.y*.4);
    return 1.-exp(-len*(.040*k*wisps+.0036));
  }`;

export function createAir(renderer){
  const half={minFilter:T.LinearFilter,magFilter:T.LinearFilter,type:T.HalfFloatType,depthBuffer:false};
  const gather=new T.WebGLRenderTarget(4,4,half),beam=new T.WebGLRenderTarget(4,4,half);
  const across=new T.WebGLRenderTarget(4,4,half),glow=new T.WebGLRenderTarget(4,4,half);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2)),lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const stage=new T.Scene().add(quad);
  quad.frustumCulled=false;
  const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false});
  const gatherMat=pass(gatherFragment,{uColorTex:{value:null},uDepth:{value:null},uTexel:{value:new T.Vector2()}});
  const beamMat=pass(beamFragment,{uGather:{value:gather.texture},uSun:{value:new T.Vector2()}});
  const blurMat=pass(blurFragment,{uSource:{value:null},uStep:{value:new T.Vector2()}});
  const uniforms={
    uGlowTex:{value:glow.texture},uBeamTex:{value:beam.texture},
    uUnproject:{value:new T.Matrix4()},uProject:{value:new T.Matrix4()},
    uEye:{value:new T.Vector3()},uEclipse:{value:eclipseDir},
    uBeam:{value:0},uClock:{value:0},
    // Screen direction of the key and how far the lens looks into it.
    uRimDir:{value:new T.Vector2(0,1)},uBacklit:{value:0},
  };
  const v=new T.Vector3();
  let width=0,height=0;
  function draw(material,target){
    quad.material=material;
    renderer.setRenderTarget(target);
    renderer.render(stage,lens);
  }
  function setSize(w,h){
    if(w===width&&h===height)return;
    width=w;height=h;
    // The soft passes stay coarse even when the dot filter is off.
    const k=Math.min(1,320/h);
    const x=n=>Math.max(4,Math.round(w*k/n)),y=n=>Math.max(4,Math.round(h*k/n));
    gather.setSize(x(2),y(2));
    beam.setSize(x(2),y(2));
    across.setSize(x(4),y(4));
    glow.setSize(x(4),y(4));
    gatherMat.uniforms.uTexel.value.set(.5/gather.width,.5/gather.height);
  }
  function aim(camera,key,clock){
    uniforms.uClock.value=clock;
    uniforms.uEye.value.copy(camera.position);
    uniforms.uProject.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    uniforms.uUnproject.value.copy(uniforms.uProject.value).invert();
    v.copy(eclipseDir).transformDirection(camera.matrixWorldInverse);
    const facing=-v.z;
    uniforms.uBeam.value=T.MathUtils.smoothstep(facing,.35,.86);
    v.copy(eclipseDir).multiplyScalar(90).add(camera.position).applyMatrix4(uniforms.uProject.value);
    beamMat.uniforms.uSun.value.set(.5+.5*v.x,.5+.5*v.y);
    v.copy(key).transformDirection(camera.matrixWorldInverse);
    uniforms.uBacklit.value=T.MathUtils.smoothstep(-v.z,-.25,.72);
    uniforms.uRimDir.value.set(v.x,v.y).normalize();
  }
  function render(color){
    gatherMat.uniforms.uColorTex.value=color.texture;
    gatherMat.uniforms.uDepth.value=color.depthTexture;
    draw(gatherMat,gather);
    if(uniforms.uBeam.value>0)draw(beamMat,beam);
    blurMat.uniforms.uSource.value=gather.texture;
    blurMat.uniforms.uStep.value.set(1/across.width,0);
    draw(blurMat,across);
    blurMat.uniforms.uSource.value=across.texture;
    blurMat.uniforms.uStep.value.set(0,1/glow.height);
    draw(blurMat,glow);
  }
  return {uniforms,setSize,aim,render};
}
