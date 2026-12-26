// A suspended ring of slate. All textures are sampled in world space, so
// individual joints, inlays and patches of water stay put during an orbit.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {maxRadius} from './movement.js';
import {seedRandom} from './meadow.js';
import {WORLD_SHADOW_GLSL} from './world3d.js';
import {radianceGLSL,brazierRadius as fireRadius} from './battle-light.js';

const tau=Math.PI*2;
const stoneNoise=`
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

function eclipse(scene,time){
  const sky=new T.Mesh(new T.SphereGeometry(122,48,26),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{time},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform float time;
      ${stoneNoise}
      void main(){
        vec3 d=normalize(ray),sun=normalize(vec3(-.651,.018,-.759));
        float r=length(d-sun);
        vec2 cloud=d.xz*4.+d.y*vec2(-7.,12.);
        cloud.x+=.013*time;
        float n=drift(cloud+drift(1.6*cloud));
        float veil=drift(cloud*vec2(2.,6.)+vec2(.029*time,3.));
        float fog=exp(-abs(d.y+.056)*4.6);
        vec3 c=mix(vec3(.05,.066,.12),vec3(.44,.49,.565),fog);
        c+=vec3(.14,.135,.15)*(n-.46)*2.;
        c-=vec3(.13,.125,.115)*smoothstep(.48,.76,veil)*smoothstep(-.12,.10,d.y);
        float halo=exp(-r*4.8);
        c=mix(c,vec3(.96,.62,.36),halo*(.72+.5*n));
        c+=vec3(.44,.34,.19)*exp(-abs(r-.057)*34.)*(.6+n);
        float flare=drift((d-sun).xy*96.+time*.08);
        c+=vec3(.84,.64,.43)*exp(-abs(r-.057)*(95.+180.*flare));
        c=mix(vec3(.092,.076,.115)+.11*n,c,smoothstep(.052,.057,r+.0015*flare));
        c=mix(c,vec3(.22,.20,.25),.38*smoothstep(.55,.76,veil)*smoothstep(-.05,.05,d.y));
        c=mix(c,vec3(.065,.082,.125),smoothstep(.10,.68,-d.y));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  sky.name='잿빛 하늘';
  sky.renderOrder=-10;
  scene.add(sky);
  return sky;
}

function flagstones(scene,world,hero,time,contact){
  const floor=new T.MeshLambertMaterial();
  floor.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,world.light.uniforms,{hero:{value:hero.position},time,contact});
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vStone;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvStone=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vStone;
        uniform float time;
        uniform vec3 hero;
        uniform float contact;
        ${radianceGLSL}
        ${stoneNoise}
        float traceLine(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}`)
      .replace('#include <opaque_fragment>',`
        vec2 p=vStone.xz;
        float r=length(p),angle=atan(p.x,p.y);
        float aa=clamp(length(fwidth(p))*.38,.004,.054);
        float dst=length(vStone-cameraPosition);
        vec2 uv=mat2(.878,.479,-.479,.878)*p;
        float weather=drift(uv*1.4),chips=strata(uv*19.);
        vec2 q=uv/vec2(1.52,.87)+.027*vec2(chips,weather);
        q.x+=.5*mod(floor(q.y),2.);
        float id=grain(floor(q));
        vec2 tile=fract(q),edge=min(tile,1.-tile)*vec2(1.52,.87);
        float joint=min(edge.x,edge.y);
        float border=smoothstep(.005,.019+aa,joint-.025*max(0.,chips-.45));
        float bevel=traceLine(joint-.035,.006,aa)*(tile.x+tile.y>.96?1.:.25);
        float wet=smoothstep(.41,.58,drift(uv*.78+28.)+weather*.17-.1);
        vec3 view=normalize(cameraPosition-vStone);
        float shine=pow(max(0.,dot(view,normalize(vec3(.651,.25,.759)))),24.);
        float pool=shine*wet*(.65+.35*strata(uv*vec2(5.,31.)));
        vec3 rock=mix(vec3(.114,.126,.165),vec3(.327,.355,.415),.41*id+.59*weather);
        rock+=.032*(chips-.5)+.062*bevel-.048*wet;
        rock*=.62+.38*border;
        rock+=vec3(.38,.27,.16)*pool;
        // A worn radial seal, inlaid brass pins and a broken double fillet.
        float band=min(abs(r-3.65),abs(r-8.95));
        float lines=traceLine(band-.12,.014,aa)+.4*traceLine(band-.052,.008,aa);
        float ticks=traceLine(sin(angle*48.)*r/48.,.01,aa)*step(band,.073);
        float spoke=abs(sin(angle*8.))*r/8.;
        float spear=traceLine(spoke-.102*max(0.,1.-abs(r-3.45)/1.24),.012,aa)*step(abs(r-3.45),1.24);
        float seal=max(lines,max(ticks,spear))*(.49+.58*weather);
        rock=mix(rock,vec3(.58,.437,.265),seal*border);
        rock*=1.-.16*traceLine(band,.135,aa);
        float center=traceLine(r-.97,.014,aa)+traceLine(r-1.09,.009,aa);
        float petals=abs(sin(angle*4.))*r*.24;
        float diamonds=traceLine(petals-.09*max(0.,1.-abs(r-1.11)/.61),.012,aa)*step(abs(r-1.11),.61);
        rock=mix(rock,vec3(.65,.49,.31),min(1.,max(center,diamonds))*(.28+.56*weather)*border);
        float lip=smoothstep(9.42,9.53,r);
        rock=mix(rock,vec3(.16,.165,.205)*(.7+.54*grain(vec2(floor(angle*16.),1.))),lip);
        rock+=traceLine(r-9.5,.018,aa)*vec3(.52,.29,.095);
        float shade=worldShadow();
        rock*=mix(vec3(.43,.47,.59),vec3(1.),shade);
        rock*=1.-.27*(1.-smoothstep(.11,.49,length(p-hero.xz)))*(1.-smoothstep(.08,.78,hero.y));
        rock+=courtLight(vStone,vec3(0.,1.,0.))*(.8+.65*wet);
        rock+=vec3(.96,.41,.12)*fireLight(vStone)*(.56+wet*.39);
        float wisp=strata(p*vec2(.62,1.9)+vec2(.18,.044)*time+weather*.52);
        float haze=smoothstep(5.7,9.9,r)*smoothstep(.38,.82,wisp);
        rock=mix(rock,vec3(.48,.51,.57),haze*.26);
        float rim=length(hero.xz);
        float edgeHeat=smoothstep(7.75,9.49,rim)*(1.-smoothstep(.7,2.85,length(p-hero.xz)));
        float lipLight=traceLine(r-${maxRadius},.048,aa);
        float teeth=step(.72,cos(angle*112.))*smoothstep(9.18,9.41,r)*step(r,9.5);
        rock+=edgeHeat*(lipLight+teeth*.68+.30*traceLine(r-9.48,.18,.16))*
          mix(vec3(.54,.28,.10),vec3(1.,.68,.34),contact);
        float mist=smoothstep(9.,24.,dst)*(.13+.23*drift(p*.38+time*.033));
        gl_FragColor=vec4(mix(rock,vec3(.44,.465,.53),mist),1.);`)
      .replace('#include <colorspace_fragment>','')
      .replace('void main() {',WORLD_SHADOW_GLSL+'\nvoid main() {');
  };
  floor.customProgramCacheKey=()=>'court-slate';
  const plane=new T.Mesh(new T.CircleGeometry(maxRadius+.56,144).rotateX(-Math.PI/2),floor);
  plane.receiveShadow=true;
  plane.name='석판과 황동 상감';
  scene.add(plane);
}

// Broken galleries are real geometry out across the void. The lowest
// camera can see through their arches. Nothing tall is inside the play area.
function ruins(scene,time){
  const random=seedRandom(127),pieces=[];
  const add=(geo,k=1)=>{
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');
    g.setAttribute('tone',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k),1));
    pieces.push(g);
  };
  const box=(x,y,z,w,h,d,a=0,k=1)=>add(new T.BoxGeometry(w,h,d).rotateY(a).translate(x,y,z),k);
  const shaft=(x,z,r,h,y,n,k)=>add(new T.CylinderGeometry(r,r*1.04,h,n).translate(x,y,z),k);
  const spire=(x,z,w,h,k)=>{
    shaft(x,z,w,h+24,(h-24)/2,8,k);
    for(const j of [0,.55,2.4])shaft(x,z,w*1.14,.26,h-j,8,k*1.3);
    add(new T.ConeGeometry(w*1.18,w*4.4,8).translate(x,h+2.2*w,z),k*.74);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2;
      const u=x+w*Math.sin(a),v=z+w*Math.cos(a);
      box(u,h-4,v,w*.28,10,w*.27,a,k*.8);
      add(new T.ConeGeometry(.22*w,1.5*w,4).translate(u,h+1+.75*w,v),k);
    }
  };
  for(let i=0;i<11;i++){
    const a=tau*(i+.32*random())/11,d=48+random()*27;
    const x=d*Math.sin(a),z=d*Math.cos(a);
    const h=2+random()*9;
    for(let j=0;j<6;j++){
      const u=random()*10-5,v=random()*6-3;
      const radius=.65+random()*1.25,height=h+random()*6-4,tone=.72+.37*random();
      if(Math.abs(Math.atan2(-x-u,-z-v)-.68)>.18)spire(x+u,z+v,radius,height,tone);
    }
  }
  for(const [a,d,count,base] of [[.32,33,4,1.2],[1.7,39,3,2.1],[2.97,34,4,1.9],[4.255,39,3,.4],[5.65,32,4,1.4]]){
    const s=Math.sin(a),c=Math.cos(a);
    for(let j=0;j<=count;j++){
      const off=(j-count*.5)*5.8,x=d*s+c*off,z=d*c-s*off;
      const h=base+random()*2;
      box(x,(h-22)/2,z,1.28,h+22,1.35,a);
      for(const sign of [-1,1]){
        const a0=x+.58*sign*s,b0=z+.58*sign*c;
        box(a0,base-6.5,b0,.48,12,.39,a,1.48);
        box(a0,base-.61,b0,.81,.59,.64,a,1.24);
      }
      for(const y of [base-.36,base-.82,h])box(x,y,z,1.75,.28,1.7,a,1.3);
      if(j===count||j===1)continue;
      const arch=new T.TorusGeometry(2.9,.38,6,24,Math.PI);
      // The crown tightens into a point. Part of each arcade is missing.
      const pos=arch.attributes.position;
      for(let n=0;n<pos.count;n++){
        pos.setY(n,pos.getY(n)*(1.04+.29*(1-Math.abs(pos.getX(n))/3.28)));
      }
      arch.computeVertexNormals();
      add(arch.translate(2.9,base-.42,0).rotateY(a).translate(x,0,z),.96);
      box(x+c*2.9,base+3.36,z,.74,1.13,1.2,a,1.33);
    }
  }
  // Thin broken pillars rise from directly below the lip.
  for(let j=0;j<20;j++){
    const a=tau*(j+.23*random())/20,d=15+random()*8;
    const y=-4+random()*6;
    const x=d*Math.sin(a),z=d*Math.cos(a);
    shaft(x,z,.47,18+y,y*.5-9,9,.94);
    shaft(x,z,.62,.23,y,9,1.3);
  }
  shaft(0,0,maxRadius+.53,11,-5.54,144,.96);
  for(let j=0;j<72;j++){
    const a=tau*j/72,r=maxRadius+.38;
    box(r*Math.sin(a),.042,r*Math.cos(a),.843,.10+random()*.035,.36,a,.94+random()*.25);
  }
  for(let j=0;j<8;j++){
    const a=tau*j/8-.055,x=fireRadius*Math.sin(a),z=fireRadius*Math.cos(a);
    shaft(x,z,.42,9,-3.95,8,.84);
    shaft(x,z,.56,.14,.51,8,1.6);
    shaft(x,z,.24,.43,.79,8,1.16);
    add(new T.CylinderGeometry(.50,.21,.32,8).translate(x,1.08,z),1.57);
    shaft(x,z,.54,.085,1.24,8,1.9);
    for(let i=0;i<5;i++)box(x+.43*Math.sin(i*tau/5),1.33,z+.43*Math.cos(i*tau/5),.057,.29,.057,0,1.1);
  }
  const mesh=new T.Mesh(mergeGeometries(pieces),new T.ShaderMaterial({
    uniforms:{time},
    vertexShader:`attribute float tone;varying float k;varying vec3 wp,wn;
      void main(){
        wp=position;wn=normal;k=tone;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying float k;varying vec3 wp,wn;uniform float time;
      ${stoneNoise}
      void main(){
        float dist=length(wp-cameraPosition);
        // Hide the near lip if the orbit looks into the arena from outside.
        if(dist<2.8||dot(wp.xz,cameraPosition.xz)>dot(wp.xz,wp.xz))discard;
        float l=.5+.5*dot(normalize(wn),vec3(-.61,.65,-.45));
        float n=strata(wp.xz*1.4+wp.y);
        vec3 rock=vec3(.115,.123,.166)*(.52+.91*l+.25*n)*k;
        rock+=vec3(.41,.173,.039)*max(wn.y+.2,0.)*step(10.11,length(wp.xz))*step(length(wp.xz),11.32);
        float courses=fract(wp.y*1.55+.05*n);
        rock*=.76+.24*smoothstep(.015,.094,courses);
        float mist=clamp(.78*smoothstep(16.,85.,dist)+.64*(1.-smoothstep(-4.,4.,wp.y+1.4*n)),0.,.96);
        mist*=.85+.16*strata(wp.xz*.2+wp.y*.5+time*.057);
        vec3 fog=mix(vec3(.19,.226,.293),vec3(.55,.565,.61),smoothstep(-15.,0.,wp.y));
        gl_FragColor=vec4(mix(rock,fog,mist),1.);
      }`
  }));
  mesh.name='심연의 회랑';
  scene.add(mesh);
}

function embers(scene,time){
  const rand=seedRandom(663);
  const items=[];
  for(let i=0;i<8;i++){
    const a=i*tau/8-.055;
    for(let j=0;j<56;j++)items.push(fireRadius*Math.sin(a),rand(),fireRadius*Math.cos(a),j<38?1:2,rand());
  }
  for(let j=0;j<310;j++)items.push(rand()*32-16,rand(),rand()*32-16,0,rand());
  const geometry=new T.BufferGeometry();
  const data=new T.InterleavedBuffer(new Float32Array(items),5);
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0));
  geometry.setAttribute('flame',new T.InterleavedBufferAttribute(data,2,3));
  const points=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{time,screen:{value:192}},
    vertexShader:`attribute vec2 flame;uniform float time,screen;varying vec3 tint;
      void main(){
        float seed=flame.y*628.;
        bool ash=flame.x<.5;
        bool spark=flame.x>1.5;
        float u=fract(position.y+time*(ash?.073:spark?.48:1.6)*(.8+.4*flame.y));
        vec3 p=position;
        if(ash){
          p.y=5.2*(1.-u);
          p.x+=3.*u+sin(seed+time*.48)*.48;
          p.z+=sin(time*.63+seed)*.58;
          tint=mix(vec3(.26,.28,.32),vec3(.68,.66,.61),sin(seed)*.5+.5);
        }else{
          p.y=1.27+u*(spark?1.61:.71+.26*sin(seed));
          p.xz+=vec2(cos(seed),sin(seed))*(spark?.33:.24*(1.-u))+.09*u*sin(seed+time*5.);
          p.x+=u*u*(spark?.56:.15);
          tint=mix(vec3(1.,.90,.56),vec3(.98,.21,.043),u);
        }
        vec4 v=viewMatrix*vec4(p,1.);
        float size=ash?.016:spark?.03:.27*(1.-u);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(size*screen/max(1.,-v.z),1.,18.);
        if(-v.z<2.8||ash&&(u<.04||u>.95))gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`varying vec3 tint;
      void main(){if(length(gl_PointCoord-.5)>.55)discard;gl_FragColor=vec4(tint,1.);}`
  }));
  points.frustumCulled=false;
  points.name='불씨와 낙진';
  scene.add(points);
  return points;
}

export function ashenCourt(scene,hero,world){
  const time={value:0},contact={value:0};
  const dome=eclipse(scene,time);
  flagstones(scene,world,hero,time,contact);
  ruins(scene,time);
  const ash=embers(scene,time);
  return (t,camera,pressure=0)=>{
    contact.value=Math.min(1,pressure*6);
    time.value=t;
    dome.position.copy(camera.position);
    ash.material.uniforms.screen.value=world.height();
  };
}
