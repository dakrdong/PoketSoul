// A suspended ring of slate. All textures are sampled in world space, so
// individual joints, inlays and patches of water stay put during an orbit.
import * as T from 'three';
import {soleContact} from './sole-contact.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {maxRadius} from './movement.js';
import {seedRandom} from './meadow.js';
import {WORLD_SHADOW_GLSL} from './world3d.js';
import {radianceGLSL,brazierRadius as fireRadius} from './battle-light.js';
import {eclipseDir,sceneryTag,sparkTag,stoneNoise,wetTag} from './souls-air.js';
import {giantCourt,risingSlabs} from './giant-court.js';
import {liftTime} from './giant-arena.js';

const tau=Math.PI*2;
function eclipse(scene,time){
  const sky=new T.Mesh(new T.SphereGeometry(122,48,26),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{time},
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;uniform float time;
      ${stoneNoise}
      // Noise that closes on itself after a whole number of cells, so the
      // clouds and the corona have no seam where the angle wraps around.
      float hoop(vec2 p,float cells){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        float a=mod(i.x,cells),b=mod(i.x+1.,cells);
        return mix(mix(grain(vec2(a,i.y)),grain(vec2(b,i.y)),u.x),
                   mix(grain(vec2(a,i.y+1.)),grain(vec2(b,i.y+1.)),u.x),u.y);
      }
      float cloud(vec2 p,float cells){
        return hoop(p,cells)*.55+hoop(p*2.+vec2(0.,4.),cells*2.)*.28+
          hoop(p*5.,cells*5.)*.12+hoop(p*12.,cells*12.)*.05;
      }
      void main(){
        vec3 d=normalize(ray);
        const vec3 sun=vec3(${eclipseDir.toArray().map(v=>v.toFixed(5)).join(',')});
        float r=length(d-sun),near=max(0.,dot(d,sun));
        float around=atan(d.x,d.z)/6.2831853;
        // Torn vapour breaks the glow up before the palette can turn its
        // falloff into a target of concentric rings.
        float torn=cloud(vec2(around*19.-.006*time,d.y*15.+9.),19.)-.5;
        float veil=max(0.,r+smoothstep(.10,.42,r)*(1.15*torn+.05));
        // Three tones of open air, then two banks of cloud with cut edges.
        vec3 c=mix(vec3(.205,.245,.33),vec3(.045,.055,.105),smoothstep(-.02,.42,d.y));
        c=mix(c,vec3(.43,.49,.56),.86*exp(-abs(d.y+.03)*10.));
        c=mix(c,vec3(.52,.29,.175),.86*exp(-veil*veil*7.));
        c+=vec3(.46,.27,.12)*exp(-r*11.);
        float wind=.010*time;
        for(int i=0;i<2;i++){
          float k=float(i);
          float cells=15.+8.*k;
          vec2 q=vec2(around*cells+wind*(1.+k),d.y*(11.2+6.8*k)+3.7*k);
          q+=.55*(hoop(q*2.,cells*2.)-.5);
          float n=cloud(q,cells),toSun=n-cloud(q+vec2(-.067,-.112),cells);
          float bank=smoothstep(.505-.03*k,.535-.03*k,n)*smoothstep(-.03,.10,d.y)*(1.-.30*k);
          vec3 body=mix(vec3(.062,.068,.118),vec3(.155,.165,.225),k*.6+.4*smoothstep(.6,.05,d.y));
          vec3 lining=mix(vec3(.22,.25,.33),vec3(.86,.50,.24),smoothstep(.84,.985,near));
          body=mix(body,lining,smoothstep(.022,.075,toSun)*(.30+.58*smoothstep(.80,.99,near)));
          c=mix(c,body,bank);
        }
        // The corona is broken into long and short needles.
        vec3 east=normalize(cross(sun,vec3(0.,1.,0.)));
        float turn=atan(dot(d,cross(east,sun)),dot(d,east))/6.2831853;
        float needle=hoop(vec2(turn*44.,time*.05),44.)*.65+hoop(vec2(turn*119.,4.-time*.08),119.)*.35;
        float disc=.068,edge=r-disc;
        c+=vec3(1.,.72,.38)*exp(-max(0.,edge)*mix(74.,21.,needle*needle))*.74;
        c=mix(c,vec3(1.18,1.06,.76),1.-smoothstep(.0035,.0065,abs(edge-.002)));
        c=mix(vec3(.030,.026,.050),c,smoothstep(-.0015,.0015,edge));
        c=mix(c,vec3(.050,.065,.110),smoothstep(.06,.55,-d.y));
        gl_FragColor=vec4(c,${sceneryTag});
      }`
  }));
  sky.name='잿빛 하늘';
  sky.renderOrder=-10;
  scene.add(sky);
  return sky;
}

function flagstones(scene,world,hero,time,contact,field){
  const floor=new T.MeshLambertMaterial();
  floor.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,world.light.uniforms,{hero:{value:hero.position},foe:field.foe,soles:field.feet.patches,time,contact,quake:field.quake,lane:field.lane,rise:field.rise,courtLimit:field.limit});
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vStone;attribute vec2 slab;varying vec2 vSlab;uniform float rise,lane;uniform vec4 quake;')
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vSlab=slab;
        transformed.y-=5.5*(1.-smoothstep(0.,${liftTime},rise-slab.x));
        if(slab.x>0. && quake.y>0.){
          float a=atan(position.x,position.z);
          float k=step(quake.x,length(position.xz))*step(length(position.xz),quake.y)*step(cos(4.*(a-quake.z)),lane);
          float impact=smoothstep(-.08,.012,quake.w)*(1.-smoothstep(.025,.13,quake.w));
          transformed.y+=k*impact*(.18+.23*fract(13.73*slab.x));
        }`)
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvStone=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec3 vStone;varying vec2 vSlab;
        uniform float time,courtLimit,rise,lane;uniform vec4 quake;
        uniform vec3 hero;
        uniform vec4 foe; // floor xz, footprint radius, remaining opacity
        uniform vec4 soles[4];
        float planted(vec2 at){
          float a=0.;
          for(int i=0;i<4;i++){
            vec4 foot=soles[i];
            if(foot.w<=0.)continue;
            vec3 local=mat3(viewMatrix)*vec3(at.x-foot.x,0.,at.y-foot.y);
            float r=length(local*vec3(1.,1.65,1.65))/max(.04,foot.z);
            a=max(a,foot.w*(.57*(1.-smoothstep(.32,1.03,r))+.32*(1.-smoothstep(.32,1.57,r))));
          }
          return a;
        }
        float castFoot(vec2 delta,float radius){
          vec2 q=delta/max(.05,radius);
          float r2=dot(q,q);
          return .63*(1.-smoothstep(.12,1.,r2))+.37*(1.-smoothstep(.25,2.8,r2));
        }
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
        // Beyond a few metres one dot covers several chips. Drop the detail
        // there instead of letting it break up into horizontal dashes.
        float fine=1.-smoothstep(4.,8.5,dst);
        float weather=mix(strata(uv*.9),drift(uv*1.1),fine),chips=strata(uv*9.);
        vec2 q=uv/vec2(1.52,.87)+.030*vec2(weather,chips*fine);
        q.x+=.5*mod(floor(q.y),2.);
        vec2 cell=floor(q);
        float id=grain(cell);
        vec2 tile=fract(q),edge=min(tile,1.-tile)*vec2(1.52,.87);
        float joint=min(edge.x,edge.y);
        // Broken corners and a few cracked slabs. Nothing here is gradual.
        joint-=.055*step(.80,strata(uv*6.3+id*9.))*fine;
        float crack=abs(strata(uv*vec2(2.1,2.7)+id*31.)-.5)*step(.66,id);
        float border=smoothstep(.010,.018+aa,joint);
        border=mix(1.,border,1.-.55*smoothstep(8.,19.,dst));
        border*=1.-.8*step(crack,.016)*step(.001,crack)*fine;
        // Slabs lean a little, so each takes the low light differently.
        vec2 lean=vec2(grain(cell+7.),grain(cell+19.))-.5;
        float catchLight=.5+dot(lean,vec2(.8,-.6));
        float lip2=traceLine(joint-.045,.016,aa*.7)*fine;
        float bevel=lip2*(tile.y<.5?1.:-.65)*(.5+.5*border);
        float wet=smoothstep(.500,.520,drift(uv*.52+28.)+.05*(1.-border)-.05*id);
        vec3 view=normalize(cameraPosition-vStone);
        vec3 rock=mix(vec3(.088,.102,.148),vec3(.262,.292,.358),.10+.46*catchLight+.40*weather);
        rock+=.034*(step(.66,chips)-step(chips,.27))*step(.4,fine)*(1.-wet);
        rock+=bevel*vec3(.105,.110,.120);
        rock*=mix(mix(.30,.72,wet),1.,border);
        // Film of water: darker stone first, the mirror pass does the rest.
        rock*=1.-.36*wet;
        // The fight is the brightest part of the stage.
        rock*=mix(1.16,.66,smoothstep(3.4,9.4,r))+.26*smoothstep(10.,12.,r);
        // A worn radial seal, inlaid brass pins and a broken double fillet.
        float band=min(abs(r-3.65),abs(r-8.95));
        float lines=traceLine(band-.12,.014,aa)+.4*traceLine(band-.052,.008,aa);
        float ticks=traceLine(sin(angle*48.)*r/48.,.01,aa)*step(band,.073);
        float spoke=abs(sin(angle*8.))*r/8.;
        float spear=traceLine(spoke-.102*max(0.,1.-abs(r-3.45)/1.24),.012,aa)*step(abs(r-3.45),1.24);
        float worn=step(.30,strata(uv*2.6+3.));
        float seal=max(lines,max(ticks,spear))*(.42+.62*weather)*(.35+.65*worn);
        rock=mix(rock,vec3(.58,.437,.265),seal*border);
        rock*=1.-.16*traceLine(band,.135,aa);
        float center=traceLine(r-.97,.014,aa)+traceLine(r-1.09,.009,aa);
        float petals=abs(sin(angle*4.))*r*.24;
        float diamonds=traceLine(petals-.09*max(0.,1.-abs(r-1.11)/.61),.012,aa)*step(abs(r-1.11),.61);
        rock=mix(rock,vec3(.65,.49,.31),min(1.,max(center,diamonds))*(.28+.56*weather)*border);
        float lip=smoothstep(9.42,9.53,r)*(1.-smoothstep(9.9,10.06,r))+smoothstep(18.93,19.2,r);
        rock=mix(rock,vec3(.16,.165,.205)*(.7+.54*grain(vec2(floor(angle*16.),1.))),lip);
        rock+=traceLine(r-9.5,.018,aa)*vec3(.52,.29,.095)*(1.-.78*smoothstep(9.5,10.5,courtLimit));
        float shade=worldShadow();
        rock*=mix(vec3(.43,.47,.59),vec3(1.),shade);
        // Contact occlusion belongs to the receiver, including risen tiles.
        // Keep the existing directional shadows and all attack warnings.
        float liftHero=smoothstep(.02,.95,hero.y);
        float small=castFoot(p-hero.xz,.50+.24*liftHero)*(.49-.43*liftHero);
        float large=castFoot(p-foe.xy,foe.z)*foe.w;
        float grounding=max(max(small,large),planted(p));
        rock+=courtLight(vStone,vec3(0.,1.,0.))*(.8+.65*wet)*(.55+.45*border);
        rock+=vec3(.96,.41,.12)*fireLight(vStone)*(.56+wet*.39)*(.45+.55*border+.3*max(0.,bevel));
        float wisp=strata(p*vec2(.62,1.9)+vec2(.18,.044)*time+weather*.52);
        float haze=smoothstep(5.7,9.9,r)*smoothstep(.38,.82,wisp);
        rock=mix(rock,vec3(.48,.51,.57),haze*.26);
        rock*=1.-grounding*vec3(1.,.96,.86);
        wet*=1.-grounding;
        float rim=length(hero.xz);
        float edgeHeat=smoothstep(courtLimit-1.75,courtLimit-.01,rim)*(1.-smoothstep(.7,2.85,length(p-hero.xz)));
        float lipLight=traceLine(r-courtLimit,.048,aa);
        float teeth=step(.72,cos(angle*112.))*smoothstep(courtLimit-.32,courtLimit-.09,r)*step(r,courtLimit);
        rock+=edgeHeat*(lipLight+teeth*.68+.30*traceLine(r-courtLimit+.02,.18,.16))*
          mix(vec3(.54,.28,.10),vec3(1.,.68,.34),contact);
        if(vSlab.x>0.){
          float fire=1.-smoothstep(.0,.36,abs(rise-vSlab.x-${liftTime}));
          rock*=vSlab.y;
          rock+=vec3(.60,.32,.13)*traceLine(r-19.,.031,aa);
          if(vSlab.y<.7)rock+=vec3(.65,.33,1.)*fire*exp(min(0.,vStone.y+1.));
        }
        if(quake.y>0. && r>=quake.x && r<quake.y && (r<.35 || cos(4.*(angle-quake.z))<=lane)){
          float flash=smoothstep(-.37,-.015,quake.w)*(1.-smoothstep(0.,.13,quake.w));
          vec3 ink=lane>1.?vec3(1.,.07,.04):vec3(.71,.14,1.);
          rock+=ink*(.075+flash*(.30+.56*(1.-smoothstep(.012,.05,joint))+.23*weather));
        }
        wet*=(.72+.28*border)*(1.-lip);
        gl_FragColor=vec4(clamp(rock,0.,1.),${wetTag});`)
      .replace('#include <colorspace_fragment>','')
      .replace('void main() {',WORLD_SHADOW_GLSL+'\nvoid main() {');
  };
  floor.customProgramCacheKey=()=>'court-slate';
  const plane=new T.Mesh(new T.CircleGeometry(maxRadius+.56,144).rotateX(-Math.PI/2),floor);
  const data=new Float32Array(plane.geometry.attributes.position.count*2);
  for(let i=0;i<data.length;i+=2){data[i]=-2;data[i+1]=1;}
  plane.geometry.setAttribute('slab',new T.BufferAttribute(data,2));
  plane.receiveShadow=true;
  plane.name='석판과 황동 상감';
  const slabs=new T.Mesh(risingSlabs(),floor);
  slabs.name='떠오르는 외곽 석판';
  slabs.receiveShadow=true;
  scene.add(plane,slabs);
  return slabs;
}

// Broken galleries are real geometry out across the void. The lowest
// camera can see through their arches. Nothing tall is inside the play area.
function ruins(scene,time,field){
  let shift=0;
  const random=seedRandom(127),pieces=[];
  const add=(geo,k=1)=>{
    const g=geo.index?geo.toNonIndexed():geo;
    g.deleteAttribute('uv');
    g.setAttribute('tone',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k),1));
    g.setAttribute('shift',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(shift),1));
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
  shift=-1;
  // Thin broken pillars rise from directly below the lip.
  for(let j=0;j<20;j++){
    const a=tau*(j+.23*random())/20,d=15+random()*8;
    const y=-4+random()*6;
    const x=d*Math.sin(a),z=d*Math.cos(a);
    shaft(x,z,.47,18+y,y*.5-9,9,.94);
    shaft(x,z,.62,.23,y,9,1.3);
  }
  shift=0;
  shaft(0,0,maxRadius+.53,11,-5.54,144,.96);
  shift=-1;
  for(let j=0;j<72;j++){
    const a=tau*j/72,r=maxRadius+.38;
    box(r*Math.sin(a),.042,r*Math.cos(a),.843,.10+random()*.035,.36,a,.94+random()*.25);
  }
  for(let j=0;j<8;j++){
    const a=tau*j/8-.055,x=fireRadius*Math.sin(a),z=fireRadius*Math.cos(a);
    shift=1+j;
    shaft(x,z,.42,9,-3.95,8,.84);
    shaft(x,z,.56,.14,.51,8,1.6);
    shaft(x,z,.24,.43,.79,8,1.16);
    add(new T.CylinderGeometry(.50,.21,.32,8).translate(x,1.08,z),1.57);
    shaft(x,z,.54,.085,1.24,8,1.9);
    for(let i=0;i<5;i++)box(x+.43*Math.sin(i*tau/5),1.33,z+.43*Math.cos(i*tau/5),.057,.29,.057,0,1.1);
  }
  const mesh=new T.Mesh(mergeGeometries(pieces),new T.ShaderMaterial({
    uniforms:{time,rise:field.rise,spread:field.spread},
    vertexShader:`attribute float tone,shift;uniform float rise,spread;varying float k;varying vec3 wp,wn;
      void main(){
        wp=position;wn=normal;k=tone;
        if(shift<0.)wp.y-=4.*smoothstep(.12,.92,rise);
        if(shift>0.){
          float a=(shift-1.)*.78539816-.055;
          wp.xz+=${maxRadius}*spread*vec2(sin(a),cos(a));
        }
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`varying float k;varying vec3 wp,wn;uniform float time,spread;
      ${stoneNoise}
      void main(){
        float dist=length(wp-cameraPosition);
        // Hide the near lip if the orbit looks into the arena from outside.
        if(dist<2.8||dot(wp.xz,cameraPosition.xz)>dot(wp.xz,wp.xz))discard;
        vec3 n3=normalize(wn);
        const vec3 sun=vec3(${eclipseDir.toArray().map(v=>v.toFixed(5)).join(',')});
        // Two hard tones for form, a third where the eclipse grazes a face.
        float form=dot(n3,normalize(vec3(-.61,.65,-.45)));
        float tone=form>.45?1.30:form>-.10?.86:.50;
        float n=strata(wp.xz*1.4+wp.y);
        // Coursed blocks, laid on whichever side of the wall is showing.
        vec2 face=abs(n3.y)>.6?wp.xz:vec2(dot(wp.xz,normalize(vec2(-n3.z,n3.x)+.0001)),wp.y);
        vec2 brick=face*vec2(.92,1.75);
        brick.x+=.5*mod(floor(brick.y),2.);
        float id=grain(floor(brick)+3.);
        vec2 gap=min(fract(brick),1.-fract(brick))/vec2(.92,1.75);
        float near=1.-smoothstep(16.,46.,dist);
        float mortar=step(min(gap.x,gap.y),.030+.0011*dist);
        vec3 rock=vec3(.108,.120,.170)*tone*k*(.88+.34*step(.62,id)-.20*step(id,.2));
        rock*=1.-.45*mortar*(.35+.65*near);
        rock*=.86+.28*step(.52,n);
        rock+=vec3(.44,.255,.12)*max(0.,dot(n3,normalize(sun+vec3(0.,.28,0.))))*.72*k;
        rock+=vec3(.41,.173,.039)*max(wn.y+.2,0.)*step(10.11+${maxRadius}*spread,length(wp.xz))*step(length(wp.xz),11.32+${maxRadius}*spread);
        // A handful of windows still burn in the far towers.
        vec2 pane=vec2(face.x*1.1,wp.y*.62),room=floor(pane);
        vec2 inside=abs(fract(pane)-.5);
        float lamp=step(43.,length(wp.xz))*step(1.,wp.y)*step(.925,grain(room+11.))*step(abs(n3.y),.3)*
          step(inside.x,.16)*step(inside.y,.27);
        float mist=clamp(.80*smoothstep(20.,80.,dist)+.70*(1.-smoothstep(-5.,2.6,wp.y+1.4*n)),0.,.95);
        mist*=.86+.16*strata(wp.xz*.2+wp.y*.5+time*.057);
        vec3 toward=normalize(wp-cameraPosition);
        vec3 fog=mix(vec3(.135,.165,.235),vec3(.37,.42,.49),smoothstep(-15.,1.,wp.y));
        fog=mix(fog,vec3(.62,.38,.22),.75*pow(max(0.,dot(toward,sun)),14.));
        // Reduce contrast behind the fighting plane. Keep the high spires
        // cooler and lighter than the arches, even at a low camera angle.
        float depthBand=smoothstep(17.,51.,dist);
        float veil=depthBand*(1.-smoothstep(.2,6.5,wp.y+1.3*n));
        fog+=vec3(.048,.075,.127)*depthBand+vec3(.053,.046,.053)*veil;
        mist=mix(mist,1.,.34*veil);
        rock=mix(rock,vec3(1.,.62,.26),lamp*(1.-.35*mist));
        mist*=1.-.8*lamp;
        gl_FragColor=vec4(mix(rock,fog,mist),${sceneryTag});
      }`
  }));
  mesh.name='심연의 회랑';
  scene.add(mesh);
}

// Eight world-space light pools on airborne ash. A single draw with
// depth testing prevents spill over foreground sprites and cover. Keep
// the alpha channel intact: the resolve uses it as the material ID.
function fireMist(scene,time,spread){
  const centers=[];
  for(let i=0;i<8;i++){
    const a=i*tau/8-.055;
    centers.push(Math.sin(a),1.57,Math.cos(a));
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(centers,3));
  const screen={value:180};
  const pools=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{time,spread,screen},transparent:true,depthTest:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`uniform float spread,time,screen;varying float density;
      void main(){
        vec3 p=position;
        p.xz*=${fireRadius}+${maxRadius}*spread;
        vec4 v=viewMatrix*vec4(p,1.);
        float a=atan(p.x,p.z);
        density=(.86+.08*sin(time*7.+a*8.)+.06*sin(time*13.+a*4.))*smoothstep(3.,7.,-v.z);
        gl_PointSize=clamp(5.8*screen/max(1.,-v.z),1.,190.);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying float density;
      void main(){
        vec2 d=gl_PointCoord*2.-1.;
        d.x*=1.14;
        float a=max(0.,1.-length(d));
        vec3 light=vec3(.48,.164,.042)*a*a*a+vec3(.52,.31,.085)*pow(a,11.);
        gl_FragColor=vec4(light*density,0.);
      }`
  }));
  pools.frustumCulled=false;
  pools.name='화로 잿빛 번짐';
  scene.add(pools);
  return screen;
}

function embers(scene,time,spread){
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
    uniforms:{time,spread,screen:{value:192}},
    vertexShader:`attribute vec2 flame;uniform float time,screen,spread;varying vec3 tint;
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
          tint=mix(vec3(.24,.27,.33),vec3(.58,.60,.62),sin(seed)*.5+.5);
          // One flake in six is still alight.
          if(fract(seed*.731)<.17)tint=vec3(.96,.52,.20);
        }else{
          p.xz+=${maxRadius}*spread*normalize(p.xz);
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
      void main(){if(length(gl_PointCoord-.5)>.55)discard;gl_FragColor=vec4(tint,${sparkTag});}`
  }));
  points.frustumCulled=false;
  points.name='불씨와 낙진';
  scene.add(points);
  return points;
}

export function ashenCourt(scene,hero,world){
  const time={value:0},contact={value:0};
  const dome=eclipse(scene,time);
  const field={feet:soleContact(),foe:{value:new T.Vector4(0,0,1,0)},quake:{value:new T.Vector4()},lane:{value:0},rise:{value:0},limit:{value:maxRadius},spread:{value:0}};
  const slabs=flagstones(scene,world,hero,time,contact,field);
  const expand=giantCourt(scene,world,hero,time,slabs,field);
  ruins(scene,time,field);
  const ash=embers(scene,time,field.spread);
  const fireScreen=fireMist(scene,time,field.spread);
  return (t,camera,pressure=0,w,panel)=>{
    field.feet.project(hero,0,camera);
    field.feet.project(panel,2,camera);
    const footprint=field.foe.value;
    if(panel?.visible&&panel.material.uniforms.boss.value){
      const {x,y,z}=panel.position;
      const scale=w?.scale??1;
      const lift=T.MathUtils.smoothstep(y,.04,3.2*scale);
      const opacity=(1-panel.material.uniforms.fade.value)*(.59-.54*lift);
      footprint.set(x,z,scale*(1.52+.53*lift),opacity);
    }else footprint.w=0;
    expand(w);
    contact.value=Math.min(1,pressure*6);
    time.value=t;
    dome.position.copy(camera.position);
    fireScreen.value=ash.material.uniforms.screen.value=world.height();
  };
}
