import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {seedRandom} from './meadow.js';
import {sceneryTag,stoneNoise} from './souls-air.js';
import {radianceGLSL,brazierRadius} from './battle-light.js';
import {bands,bandIndex,gapAngle,safeHalf} from './fortress.js';
import {age,arenaRadius,baseRadius,between,course,coverStones,expanded,riseDelay,rowDelay,stagger} from './giant-arena.js';

const smooth=T.MathUtils.smoothstep;

// Neighbouring slabs share their irregular cut. Only the shallow bevels
// recede, so the top closes without holes even at a grazing angle.
export function risingSlabs(){
  const rand=seedRandom(614),count=40,positions=[],stone=[];
  const rows=course.map((r,k)=>Array.from({length:count},(_,j)=>{
    const a=(j+(k%2)*.35+.44*(rand()-.5))*Math.PI*2/count;
    const d=r+(k===0?-.015:(rand()-.5)*(k===4?1.04:.48));
    return [Math.sin(a)*d,Math.cos(a)*d];
  }));
  for(let k=0;k<rows.length-1;k++)for(let j=0;j<count;j++){
    const next=(j+1)%count;
    const v=[rows[k][j],rows[k][next],rows[k+1][next],rows[k+1][j]];
    const start=riseDelay+rowDelay*k+rand()*stagger,shade=.87+.25*rand();
    const mid=[0,1].map(axis=>v.reduce((sum,p)=>sum+p[axis]/4,0));
    const top=v.map(([x,z])=>[x*.959+mid[0]*.041,-.006,z*.959+mid[1]*.041]);
    const rim=v.map(([x,z])=>[x,-.077,z]);
    const base=v.map(([x,z])=>[x,-6.7,z]);
    function quad(a,b,c,d,tone){
      for(const p of [a,c,b,a,d,c]){
        positions.push(...p);
        stone.push(start,tone);
      }
    }
    quad(...top,shade);
    for(let n=0;n<4;n++){
      const m=(n+1)%4;
      quad(top[n],rim[n],rim[m],top[m],.53);
      quad(rim[n],base[n],base[m],rim[m],.31);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('slab',new T.Float32BufferAttribute(stone,2));
  g.computeVertexNormals();
  return g;
}

function barricades(scene,world,hero,time,pillar){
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
    // Broad plinth, split courses, capstone and two recessed brass bands.
    block(0,.12,0,2*h,.26,2*b,.88);
    block(0,.31,0,2*h-.08,.13,2*b-.09,1.31);
    const rows=pillar?6:4,step=(y-.7)/rows;
    for(let j=0;j<rows;j++){
      const at=.38+(j+.5)*step;
      const gap=(j%2?.36:-.36)*h;
      for(const [l,r] of pillar?[[-h,h]]:[[-h,gap],[gap,h]]){
        block((l+r)/2,at,0,r-l-.024,step-.018,2*b-.16,.89+((j+i*3+(r===h?4:1))%7)*.045);
      }
    }
    block(0,y-.28,0,2*h-.06,.088,2*b-.04,2);
    block(0,y-.125,0,2*h,.207,2*b,1.3);
    for(const s of [-1,1]){
      block((h-.15)*s,y*.5,0,.22,y-.47,2*b-.06,.78);
      // A lozenge on either face catches light while the barrels deploy.
      block(0,1.29,s*(b-.078),.68,.68,.042,.61,Math.PI/4);
      block(0,1.29,s*(b-.052),.5,.5,.04,2,Math.PI/4);
      block(0,1.29,s*(b-.031),.32,.32,.014,.62,Math.PI/4);
      block(0,1.29,s*(b-.02),.12,.12,.015,2,Math.PI/4);
    }
  }
  const mat=new T.MeshLambertMaterial();
  world.protectHero(mat);
  const protect=mat.onBeforeCompile;
  const signal={value:0},safe={value:-1};
  mat.onBeforeCompile=(shader,renderer)=>{
    protect(shader,renderer);
    Object.assign(shader.uniforms,world.light.uniforms,{time,signal,safe,hero:{value:hero.position}});
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec4 masonry; varying vec4 vBlock; varying vec3 vPoint;')
      .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvBlock=masonry;vPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        varying vec4 vBlock; varying vec3 vPoint;
        uniform float time,signal,safe;uniform vec3 hero;
        ${stoneNoise}
        ${radianceGLSL}`)
      .replace('#include <opaque_fragment>',`
        vec3 p=vPoint,view=cameraPosition-p;
        float distanceToEye=length(view);
        // Cut away only the near foreground. A wall between the boss and
        // player stays solid and the player's own depth is always protected.
        if(distanceToEye<.9)discard;
        vec2 eye=cameraPosition.xz-hero.xz;
        float span=max(.01,length(eye));
        vec2 axis=eye/span,offset=vBlock.zw-hero.xz;
        float along=dot(axis,offset),side=abs(dot(axis,vec2(-offset.y,offset.x)));
        float sight=mix(hero.y+.65,cameraPosition.y,along/span);
        // Use the centre for the whole stone, never cut a single face in half.
        if(along>0.&&along<span&&side<2.05&&sight<4.&&p.y>.30&&
           mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>.5)discard;
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        float key=dot(n,normalize(vec3(-.7,.8,-.57)));
        float chip=strata((p.xz+p.y*vec2(.75,-.74))*8.);
        vec3 col=vec3(.184,.201,.257)*vBlock.x*(key>.4?1.41:key>-.1?1.:.63);
        col*=.88+.24*step(.48,chip);
        col+=vec3(.17,.10,.06)*max(0.,key);
        col+=courtLight(p,n)*.78;
        col*=.68+.32*smoothstep(.0,.49,p.y);
        if(vBlock.x>1.9){
          float held=1.-step(.25,abs(vBlock.y-safe));
          vec3 glow=mix(vec3(1.,.68,.24),vec3(.32,1.,.93),held);
          col=mix(vec3(.57,.362,.157),glow,.15+signal*(.76+.09*cos(time*5.)));
        }
        gl_FragColor=vec4(col,${sceneryTag});`)
      .replace('#include <colorspace_fragment>','');
  };
  mat.customProgramCacheKey=()=>'stone-cover';
  const mesh=new T.Mesh(mergeGeometries(pieces),mat);
  mesh.name=pillar?'외곽 석주':'방벽';
  scene.add(mesh);
  const ready=coverStones.find(w=>w.pillar===pillar).ready;
  return (t,lit,index)=>{
    const u=smooth(t,ready-.64,ready);
    mesh.visible=u>0;
    mesh.castShadow=u===1;
    mesh.position.y=-(1-u)*4.2;
    signal.value=lit;
    safe.value=index;
  };
}

export function giantCourt(scene,world,hero,time,slabs,uniforms){
  const walls=barricades(scene,world,hero,time,false),columns=barricades(scene,world,hero,time,true);
  const camera=world.sun.shadow.camera;
  return w=>{
    const t=age(w),radius=arenaRadius(w);
    slabs.visible=t>riseDelay;
    uniforms.rise.value=t;
    uniforms.limit.value=radius;
    uniforms.spread.value=smooth(t,0,expanded);
    world.light.uniforms.fireRadius.value=brazierRadius+baseRadius*uniforms.spread.value;
    const span=14.5+6.5*uniforms.spread.value;
    if(camera.right!==span){
      camera.left=camera.bottom=-span;camera.right=camera.top=span;
      camera.updateProjectionMatrix();
    }
    const m=w?.clock.move;
    const quake=uniforms.quake.value;
    const stamp=m?.id==='fault'&&w.active&&m.beats.find(b=>w.clock.time>=b.at-.37&&w.clock.time<b.at+.13);
    if(stamp){
      const b=bandIndex(stamp.i),d=w.clock.time-stamp.at;
      quake.set(bands[b],bands[b+1],gapAngle(stamp.i),d);
      uniforms.lane.value=stamp.i===3?1.1:Math.cos(4*safeHalf);
    }else quake.set(0,0,0,-2);
    const lit=w?.giant&&w.active&&(m.id==='salvo'||m.id==='radial'||m.id==='echo')&&w.clock.time>=0&&w.clock.time<(m.stop??m.beats.at(-1).at);
    const block=lit?between(w.boss.position,hero.position):null;
    const index=block?coverStones.indexOf(block.wall):-1;
    walls(t,Number(lit),index);
    columns(t,Number(lit),index);
  };
}
