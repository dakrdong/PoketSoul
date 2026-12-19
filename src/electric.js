import * as T from 'three';
import {rng} from '../vendor/pixelfx/src/core/index.js';
import {zigzag} from '../vendor/pixelfx/src/fx/lightning/_lib.js';
import {electric,pilot} from './attacks.js';
import {tint,moon} from './hero-theme.js';

// One dynamic mesh, with thickness in screen dots and endpoints in world space.
export function electricFX(scene,canvas){
  const geometry=new T.BufferGeometry();
  const xyz=new T.BufferAttribute(new Float32Array(12288*3),3);
  const other=new T.BufferAttribute(new Float32Array(12288*3),3);
  const strip=new T.BufferAttribute(new Float32Array(12288*3),3);
  geometry.setAttribute('position',xyz);
  geometry.setAttribute('opposite',other);
  geometry.setAttribute('edge',strip);
  const screen=new T.Vector2();
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{screen:{value:screen},boost:{value:0}},
    vertexShader:`
      attribute vec3 opposite;
      attribute vec3 edge;
      uniform vec2 screen;
      varying float lateral;
      varying float intensity;
      void main(){
        vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.);
        vec4 b=projectionMatrix*modelViewMatrix*vec4(opposite,1.);
        vec2 d=(a.xy/a.w-b.xy/b.w)*screen;
        vec2 n=vec2(-d.y,d.x)/max(.001,length(d));
        a.xy+=n*edge.x*edge.y*2.*a.w/screen;
        lateral=edge.z;
        intensity=edge.y;
        gl_Position=a;
      }`,
    fragmentShader:`
      uniform float boost;
      varying float lateral;
      varying float intensity;
      void main(){
        float x=abs(lateral);
        vec3 tone=x<.37?${tint('vec3(1.,1.,.92)',moon.core)}:x<.74?${tint('vec3(1.,.89,.13)',moon.body)}:${tint('vec3(1.,.50,.02)',moon.edge)};
        vec3 ion=x<.37?vec3(1.):x<.74?vec3(.46,.96,1.):vec3(.09,.56,1.);
        gl_FragColor=vec4(mix(tone,ion,boost),min(1.,intensity*1.6));
      }`
  }));
  mesh.renderOrder=7;
  mesh.frustumCulled=false;
  scene.add(mesh);
  let count=0,seed=0,scale=1;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5;}
  function segment(a,b,width){
    function vertex(p,q,side){
      xyz.setXYZ(count,...p);
      other.setXYZ(count,...q);
      strip.setXYZ(count++,side,width*scale,p===a?side:-side);
    }
    vertex(a,b,-1);vertex(b,a,1);vertex(b,a,-1);
    vertex(a,b,-1);vertex(b,a,-1);vertex(a,b,1);
  }
  function arc(a,b,width,jitter,steps=8){
    // Lift PixelFX's midpoint-displacement path into the plane of each 3D bolt.
    const {pts}=zigzag(rng(seed,count),0,0,steps*2,0,.095,0).paths[0];
    let prev=a;
    for(let i=1;i<pts.length;i++){
      const f=i/(pts.length-1),offset=pts[i][1]*jitter*.38;
      const next=i===pts.length-1?b:a.map((x,j)=>x+(b[j]-x)*f+(j===0?offset:random()*jitter));
      segment(prev,next,width*(1-f*.38));
      prev=next;
    }
  }
  const polar=(angle,r,h)=>[r*Math.sin(angle),h,r*Math.cos(angle)];
  return (player,enabled,tip)=>{
    mesh.visible=false;
    if(!enabled)return;
    const c=player.combat,heavy=player.atk==='atk_heavy';
    const boosted=Number.isFinite(player.impactAge)&&player.atk?c.strike?.boost:c.powered;
    if(!heavy&&!c.charging&&!boosted)return;
    mesh.position.copy(player.position);
    mesh.rotation.y=player.yaw;
    mesh.material.uniforms.boost.value=Number(!!boosted);
    screen.set(canvas.width,canvas.height);
    scale=canvas.height/180;
    seed=13+Math.floor(c.time*22);
    count=0;
    if(boosted||c.charging){
      const k=boosted?1:c.energy/100;
      const segments=boosted?5:3;
      const phase=c.time*(boosted?5:3+1.2*k);
      for(let i=0;i<segments;i++){
        const a=phase+i*2*Math.PI/segments;
        const y=player.height+.57+.31*Math.sin(a*2+c.time*3);
        const r=.61+.1*Math.cos(3*a);
        const p=polar(a,r,y),q=polar(a+.84,r+.07,y+.21*Math.cos(a*3));
        arc(p,q,1.06+.31*k,.15,7);
        if(c.charging&&i===0){
          arc(p,[0,player.height+.41,.34],.65+.25*k,.14,6);
        }
      }
      if(c.charging){
        for(let i=0;i<4;i++){
          const a=i*Math.PI/2-phase*.63;
          const u=(c.time*1.7+i*.25)%1;
          arc(polar(a,.85-.31*u,.045),polar(a+.16,.64-.25*u,.085+.22*u),.66,.07,4);
        }
      }
      if(tip&&boosted){
        const p=[tip.x,tip.y+player.height,tip.z];
        arc([0,player.height+.49,.22],p,1.07,.12,8);
        for(let i=0;i<3;i++)arc(p,p.map(v=>v+random()*.62),.72,.1,5);
      }
    }
    if(heavy)discharge(player);
    geometry.setDrawRange(0,count);
    xyz.needsUpdate=other.needsUpdate=strip.needsUpdate=true;
    mesh.visible=count>0;
  };
  function discharge(player){
    const level=player._atkChainFrom||1,s=electric[level];
    const t=player.atkT*pilot.atk_heavy.duration/1000;
    const age=player.impactAge;
    if(age>.29&&Number.isFinite(age))return;
    if(!Number.isFinite(age)){
      const u=t/.3;
      for(let j=0;j<3+level;j++){
        const a=j*2.4+17*t,r=.85-.48*u;
        const p=polar(a,r,player.height+.72+random()*.58);
        const q=polar(a+1,.55*r,player.height+.7+.38*random());
        arc(p,q,.5+u*.55,.14,5);
      }
    }else{
      const fade=Math.max(.02,1-age/.29);
      const radius=s.reach;
      const width=1.55*fade+.32;
      const start=[0,.7,.15];
      if(level===1){
        for(const a of [-1,0,1]){
          arc(start,[s.halfWidth*a,.65+a*.10,radius],width*(a?.58:1.65),.25,10);
        }
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          segment([0,.65,radius],[.34*fade*Math.cos(a),.65+.34*fade*Math.sin(a),radius],width*.76);
        }
      }else{
        const rays=[0,0,6,11,14,16][level];
        const sweep=level===3?age*5:0;
        for(let j=0;j<rays;j++){
          const a=-s.halfAngle+2*s.halfAngle*j/(level===2?rays-1:rays)+sweep;
          const tip=polar(a,radius,.10);
          const half=polar(a+.09*random(),radius*.49,.13+Math.abs(random())*.48);
          arc(level>=4?[0,.14,0]:start,half,width*.68,.2,5);
          arc(half,tip,width*.76,.24,6);
          if(level>=3&&j%3===0)arc(tip,polar(a+.05,radius,.12+fade*.62),width*.6,.14,4);
        }
        // A broken rim marks the reach of the fan or ring.
        const parts=level===2?24:68;
        for(let i=0;i<parts;i++){
          const a=-s.halfAngle+i*2*s.halfAngle/parts;
          if(i%7!==5)segment(polar(a,radius,.095),polar(a+2*s.halfAngle/parts,radius,.095),.92*fade);
        }
        if(level===5){
          // A low expanding front travels from the tail strike to the outer rim.
          const front=radius*Math.min(1,age/.23);
          for(let i=0;i<36;i++){
            const a=i*Math.PI/18;
            segment(polar(a,front,.16),polar(a+Math.PI/18,front,.16),1.7*fade);
          }
        }
        if(level===4&&age<.18){
          arc([.43,5.5,-.38],[0,.09,.08],width*2.35,.62,17);
          for(let j=0;j<4;j++){
            const a=j*Math.PI*.5+.3;
            arc(polar(a,radius*.70,3.5),polar(a,radius*.61,.1),width*.82,.38,12);
          }
        }
      }
    }
  }
}
