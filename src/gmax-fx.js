// All geometry is in metres, sharing depth with both combatants and the court.
import * as T from 'three';
import {fireEffects} from './gmax-fire-fx.js';
import {rushAt} from './gmax.js';

const ramp=T.MathUtils.smoothstep,turn=2*Math.PI;
const vertexShader=`
  varying vec3 v,n,eye;
  void main(){
    v=position;
    n=normalize(normalMatrix*normal);
    vec4 p=modelViewMatrix*vec4(position,1.);
    eye=-p.xyz;
    gl_Position=projectionMatrix*p;
  }`;
const shell=`
  varying vec3 v,n,eye;
  uniform float time;
  void main(){
    float a=atan(v.z,v.x);
    float fres=1.-max(0.,dot(normalize(n),normalize(eye)));
    float ripple=.06*sin(4.*a+v.y*10.-time*5.)+.04*sin(6.*a+time*4.);
    float h=v.y+ripple;
    float opening=1.22-h-2.6*smoothstep(2.58,3.57,time);
    if(opening<0.) discard;
    float curl=h*.54+v.x*.13-v.z*.15;
    float thread=fract(curl*6.+time*1.45);
    float arc=step(.95,thread)*smoothstep(.2,.62,cos(a*3.+h*9.+time));
    float froth=step(.8,thread)*step(.62,sin(a*6.-h*8.+time*3.));
    vec3 deep=mix(vec3(.012,.031,.23),vec3(.015,.43,.77),.46+.36*h+.16*cos(curl*16.+time*3.));
    vec3 c=mix(deep,vec3(.18,.91,1.),.62*fres+arc*.8+froth*.33);
    float gleam=pow(max(0.,dot(normalize(n),normalize(vec3(-.45,.6,.57)))),42.);
    c+=vec3(.76,1.,1.)*(step(.55,fres)*.38+step(.81,fres)*.45+gleam*.88+1.-smoothstep(.0,.09,opening));
    float alpha=.52+.58*fres+.42*gleam+.3*arc+.55*smoothstep(1.17,1.62,time)*(1.-smoothstep(2.51,2.95,time));
    gl_FragColor=vec4(c,min(1.,alpha)*smoothstep(.32,.76,time));
  }`;
const vapor=`
  varying vec3 v,n,eye;
  uniform float time;
  void main(){
    float face=max(0.,dot(normalize(n),normalize(eye)));
    float a=smoothstep(2.42,2.95,time)*(1.-smoothstep(3.18,4.97,time));
    vec3 c=mix(vec3(.26,.42,.72),vec3(.89,.95,1.),.55+.44*v.y);
    c=mix(c,vec3(.61,.24,.66),smoothstep(2.87,4.,time)*.69);
    gl_FragColor=vec4(c,.63*a*face*face);
  }`;
function shader(fragmentShader,uniforms){
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false});
}
function basic(color,opacity=1){
  return new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide});
}

export function createGiantFX(scene,calm,protectHero){
  const shoot=fireEffects(scene,calm,protectHero);
  const root=new T.Group(),center=new T.Vector3(),tmp=new T.Object3D();
  root.visible=false;
  scene.add(root);
  const uniforms={time:{value:0}};
  function part(geo,mat,order){
    const m=new T.Mesh(geo,mat);
    m.renderOrder=order;
    root.add(m);
    return m;
  }
  const bubble=part(new T.SphereGeometry(1,48,28),shader(shell,uniforms),5);
  const fog=Array.from({length:15},()=>part(new T.SphereGeometry(1,14,10),shader(vapor,uniforms),6));
  const ring=part(new T.RingGeometry(.965,1,80),basic(0xcafaff),4);
  ring.rotation.x=-Math.PI/2;
  const lane=part(new T.PlaneGeometry(1,1),shader(`
    varying vec3 v;
    void main(){
      float x=abs(2.*v.x),y=v.y+.5;
      float edge=smoothstep(.94,.985,x);
      float arrow=step(.91,fract((y-.075*x)*6.));
      float a=(.09+edge*.64+arrow*.19)*smoothstep(0.,.11,y);
      gl_FragColor=vec4(.84,.24,.92,a);
    }`,{}),3);
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),basic(0xffffff),calm?38:84);
  shards.frustumCulled=false;
  shards.renderOrder=7;
  root.add(shards);
  const blue=[0xbffbff,0x6ad4fe,0x398deb],dust=[0xffdf9d,0xefa470,0xc481d4];
  const tint=new T.Color();
  function shard(x,y,z,r,len,angle,tilt,color){
    if(y<0||r<.004)return;
    tmp.position.set(x,y,z);
    tmp.rotation.set(tilt,angle,0,'YXZ');
    tmp.scale.set(r,len,r);
    tmp.updateMatrix();
    shards.setColorAt(shards.count,tint.setHex(color));
    shards.setMatrixAt(shards.count++,tmp.matrix);
  }
  return (w,time,stage)=>{
    shoot(w,stage);
    root.visible=!!w?.giant;
    if(!root.visible)return;
    const {boss,clock,growing}=w;
    const t=clock.time,r=rushAt(t),a=t-r.start;
    const run=w.rushing&&t>=0&&t<w.clock.move.kneel;
    const violet=growing?ramp(t,2.29,3.55):1;
    root.position.copy(boss.position);
    const light=growing?1.15+3.35*ramp(t,2.42,3.48)*(1-ramp(t,3.74,5.22)):.78+.12*Math.sin(time*3);
    center.copy(boss.position).y=1.85;
    stage.emit(center,'giant',light*violet,4+violet*11);
    center.y=6.7;center.z-=1.3;
    stage.emit(center,'giant',light*violet*.85,9);
    uniforms.time.value=t;
    bubble.visible=growing&&t>.32&&t<3.57;
    if(bubble.visible){
      const b=ramp(t,.30,.86),s=w.scale;
      bubble.position.y=2.54*s;
      bubble.scale.setScalar(3.18*s*b);
      bubble.scale.y*=1.115;
      stage.emit(center,'water',2.3*b*(1-ramp(t,2.52,3.77)),11);
    }
    for(let i=0;i<fog.length;i++){
      const f=fog[i];
      f.visible=growing&&t>2.42&&t<4.97;
      if(!f.visible)continue;
      const age=t-2.42,angle=i*2.4+age*.13,rad=2.1+(i%3)+age*1.72;
      f.position.set(Math.sin(angle)*rad,.51+(i%4)*1.38+age*(.8+i%3*.55),Math.cos(angle)*rad);
      f.scale.setScalar(1.7+age*.86);
    }
    const shock=growing&&t>=3.16;
    const u=shock?(t-3.16)/1.15:t/1.07;
    ring.visible=growing&&u>=0&&u<1;
    if(ring.visible){
      ring.position.y=.066;
      ring.material.color.setHex(shock?0xff90ff:0x93edff);
      ring.material.opacity=.83*(1-u);
      ring.scale.setScalar(1.55+12*u*(2-u));
    }
    lane.visible=run&&!!w.lane&&t<r.go;
    if(lane.visible){
      const d=w.lane.length;
      lane.position.copy(w.lane.n).multiplyScalar(d/2).y=.049;
      lane.rotation.set(-Math.PI/2,boss.yaw+Math.PI,0,'YXZ');
      lane.scale.set(4.04,d,1);
    }
    shards.count=0;
    if(growing||run)for(let i=0;i<shards.instanceMatrix.count;i++){
      const angle=i*2.39996,s=Math.sin(angle),c=Math.cos(angle),j=(i*.618034)%1;
      if(growing&&t<1.49){
        const dt=t-.19*j,rad=1.4+dt*(6+5*j);
        if(dt<0)continue;
        shard(s*rad,.8+dt*(4+i%7-9*dt),c*rad,.052+j*.08,.22+j*.42,angle,Math.atan2(8,5+i%7-18*dt),blue[i%3]);
      }else if(growing&&t>2.56){
        const dt=t-2.56-j*1.47,rad=3.6+.78*dt;
        if(dt<0)continue;
        shard(s*rad,dt*(3+4*j),c*rad,.06*(1-ramp(dt,.61,1.22)),.2,angle,.24,0xff86df);
      }else if(run&&a>.37){
        const dashing=t>=r.go;
        const dt=a-(dashing?1.3:.37)-j*(dashing?1:.56);
        if(dt<0||dt>.42)continue;
        const x=(i%2?-1:1)*(1.12+dt*(i%6)),z=.13-dt*(dashing?12:5);
        const sin=Math.sin(boss.yaw),cos=Math.cos(boss.yaw);
        shard(x*cos+z*sin,dt*(2+i%5-10*dt),z*cos-x*sin,.05,.13+dt*.42,boss.yaw,-1.1,dust[i%3]);
      }
    }
    if(shards.count){
      shards.instanceMatrix.needsUpdate=true;
      shards.instanceColor.needsUpdate=true;
    }
  };
}
