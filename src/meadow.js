import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

function sky(scene) {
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
      }`
  }));
  dome.renderOrder=-10;
  scene.add(dome);
  return dome;
}

function terrain(scene,hero) {
  const g=new T.PlaneGeometry(106,106,68,68).rotateX(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getZ(i);
    const coast=T.MathUtils.smoothstep(Math.hypot(x,z),12,24);
    p.setY(i,coast*(1.4+1.27*Math.sin(.24*x+.17*z)+.84*Math.sin(.47*z-.135*x)+.6*Math.cos(.56*x)));
  }
  g.computeVertexNormals();
  const mat=new T.ShaderMaterial({
    uniforms:{stride:{value:new T.Vector3()},centers:{value:new T.Vector3()},hero:{value:hero.position},lift:{value:0},charge:{value:0},
      flash:{value:new T.Vector3()},sunAxis:{value:new T.Vector2()},
      reflection:{value:new T.Vector4()},
      atlas:hero.material.uniforms.atlas,cell:hero.material.uniforms.index,
      cellSize:hero.material.uniforms.cellSize,padding:hero.material.uniforms.padding,flipX:hero.material.uniforms.flipX},
    vertexShader:`
      varying vec3 v;
      varying float shade;
      void main(){v=position;shade=normal.x*.24+normal.y*.9+normal.z*.13;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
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
        c=mix(c,vec3(.36,.744,.531),smoothstep(5.,22.,dist)*.53);
        c=mix(c,vec3(.683,.879,.798),mist*.86);
        vec2 offset=(v.xz-hero.xz);
        if(centers.z>0.){
          if(v.x<-.9) offset.x=v.x-centers.x;
          if(v.x>1.15) offset.x=v.x-centers.z;
        }
        // Use the current ink silhouette for a short cast shadow. The two
        // concentric, soft contact shadows below still anchor the feet.
        vec2 groundUV=vec2(dot(offset,sunAxis),dot(offset,vec2(sunAxis.y,-sunAxis.x)));
        float up=(groundUV.y+.11)/.58-hero.y;
        vec2 texel=vec2(cellSize.x*.5+(groundUV.x-.39*(up+hero.y))*41.,cellSize.y-7.-padding-up*41.);
        if(flipX>.5)texel.x=cellSize.x-texel.x;
        if(centers.z<=0. && min(texel.x,texel.y)>0. && texel.x<cellSize.x && texel.y<cellSize.y){
          vec2 uv=(cell.xy+texel/cellSize)/cell.zw;
          float coverage=texture2D(atlas,uv).a;
          c=mix(c,vec3(.06,.29,.29),coverage*.28*(1.-lift*.65));
        }
        // Warm reflected flash on the ground, with a cool shadow opposite the blow.
        vec2 groundDelta=offset+flash.xy*(.25+.2*lift);
        float penumbra=1.-smoothstep(.32,.98,length(groundDelta*vec2(1.,1.35)));
        float falloff=1.-smoothstep(.15,1.78,length(p-hero.xz-flash.xy));
        c=mix(c,vec3(1.,.94,.49),flash.z*falloff*.84);
        c=mix(c,vec3(.07,.31,.27),penumbra*flash.z*.56);
        vec2 moving=vec2(dot(offset,stride.yx*vec2(1.,-1.)),dot(offset,stride.xy));
        offset=mix(vec2(length(offset*vec2(1.,1.46)),0.),vec2(length(moving*vec2(1.,.663)),0.),stride.z);
        offset.x/=cellSize.x>200.?2.8:1.;
        float shadow=offset.x;
        float contact=offset.x;
        c=mix(c,vec3(.151,.47,.346),.62*(1.-smoothstep(.55,.68,shadow))*(1.-lift*.42));
        c=mix(c,vec3(.099,.319,.228),.78*(1.-smoothstep(.26,.485,contact))*(1.-lift));
        vec3 light=reflection.w>0.?vec3(.10,.54,.76):vec3(.52,.31,.045);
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

function flatMaterial() {
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`attribute vec3 color; varying vec3 tone;
      void main(){ vec4 world=modelMatrix*vec4(position,1.);
        tone=mix(color,vec3(.733,.9,.87),.87*smoothstep(6.,61.,distance(cameraPosition,world.xyz)));
        gl_Position=projectionMatrix*viewMatrix*world; }`,
    fragmentShader:`varying vec3 tone; void main(){gl_FragColor=vec4(tone,1.);}`
  });
}

function scenery(scene) {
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
      const color=[0x50ad98,0x5797b5,0x6f92ba][row];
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
  scene.add(new T.Mesh(geo,flatMaterial()));
}

function grass(scene,plants) {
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
    const a=rng()*Math.PI*2,r=1.1+Math.pow(rng(),.6)*13.4;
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
    const a=rng()*Math.PI*2,r=4+rng()*8.5;
    bouquets.push([Math.sin(a)*r,Math.cos(a)*r]);
  }
  bouquets.forEach(([x,z],i)=>{
    for(let k=0;k<3;k++) flower(x+rng()*.44-.22,z+rng()*.33-.165,.115+.16*rng(),
      k===1 && i%3===0?0xffdb60:i%4===2?0xffadb0:0xfffee6);
  });
  scene.add(new T.Mesh(mergeGeometries(parts),flatMaterial()));
}

export function meadow(scene,hero,plants=[]) {
  const dome=sky(scene);
  const ground=terrain(scene,hero);
  scenery(scene);
  grass(scene,plants);
  return (t,camera,jump,charge,centers,running,impact,tip,boost)=>{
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
