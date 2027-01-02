// The 3D pass shares the arena depth buffer. Its alpha tag keeps the stone,
// foam and thin luminous cuts out of the character outline pass.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {chargeSeconds,sealReach,wallSeconds,wallHalf,wallDepth} from './deluge.js';

const surface=`
  varying vec2 st;
  varying vec3 wp,wn,local;
  void main(){
    st=uv;local=position;
    wn=normalize(mat3(modelMatrix)*normal);
    wp=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
const base=`
  varying vec2 st;
  varying vec3 wp,wn,local;
  uniform float time,fill,live,heat;
  const float tau=6.2831853;
  float hash(vec2 p){
    vec3 s=fract(p.xyx*vec3(.117,.103,.119));
    s+=dot(s,s.yzx+17.71);return fract((s.x+s.y)*s.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);
    return mix(mix(hash(i),hash(i+vec2(1,0)),v.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),v.x),v.y);
  }
  float fbm(vec2 p){return .61*noise(p)+.28*noise(2.24*p+8.)+.11*noise(5.5*p-3.);}
  float thread(float d,float w){float a=clamp(.58*fwidth(d),.001,.04);return 1.-smoothstep(w-a,w+a,abs(d));}
  void finish(vec3 c){gl_FragColor=vec4(clamp(c,0.,1.),.36);}
`;
const glyph=base+`
  void main(){
    vec2 p=st*2.-1.;float r=length(p);
    if(r>1.)discard;
    float a=atan(p.x,p.y+.00001),s=abs(fract(a*6./tau+.5)-.5);
    float arc=fract((a+tau)/tau);
    float patina=fbm(wp.xz*8.);
    float outer=thread(r-.925,.014)+thread(r-.72,.009);
    float arrow=thread(r-.59-.25*s,.013)*step(s,.43);
    float cut=abs(fract(a*30./tau+.5)-.5);
    float notches=thread(cut,.053)*step(abs(r-.818),.054+.022*step(s,.09));
    float crest=thread(r-.5,.01)+thread(abs(p.x)+abs(p.y)-.5,.013);
    float teeth=step(.47,cos(10.*a))*thread(r-.971,.02);
    // A cut-out lightning bolt with tapered tips.
    vec2 q=p*vec2(1.48,1.);
    if(q.y<0.)q=-q;
    float bolt=step(q.y,.42)*step(-.245+.9*q.y,q.x)*step(q.x,.075+.17*q.y+.17*step(q.y,.062));
    float gold=max(crest*.56,max(arrow*.88,max(outer,notches*.84)));
    float power=step(arc,fill)*thread(r-.816,.054)*smoothstep(0.,.01,fill);
    vec3 brass=mix(vec3(.38,.236,.13),vec3(.94,.72,.39),patina);
    vec3 c=vec3(.049,.05,.078)+patina*.095;
    c=mix(c,brass,clamp(gold,0.,1.));
    vec3 hot=mix(vec3(1.,.62,.168),vec3(.23,1.,.79),live);
    c+=hot*(.36+heat*.29)*exp(-9.*abs(r-.51))*fill;
    c+=hot*(.22+heat*.54)*(bolt+thread(r-.94,.012));
    c+=vec3(1.,.81,.43)*bolt*.75+hot*teeth*.58;
    c+=hot*power*1.5+hot*fill*.37*exp(-27.*abs(r-.816));
    c+=hot*heat*thread(r-fract(time*.67),.018)*.4;
    if(r>.95&&teeth<.01)discard;
    finish(c);
  }`;
const masonry=base+`
  void main(){
    vec2 p=local.xy;
    float x=abs(p.x),y=p.y;
    vec3 n=normalize(wn);
    float sun=dot(n,normalize(vec3(-.43,.82,-.46)));
    float g=fbm(p*vec2(9.,5.)+local.z*5.);
    float grain=noise(p*64.);
    float bevel=smoothstep(.06,.62,1.-abs(dot(n,normalize(cameraPosition-wp))));
    vec3 c=mix(vec3(.035,.042,.075),vec3(.31,.322,.367),.16+.51*g+.3*sun+.14*grain);
    c+=bevel*vec3(.15,.135,.116);
    float crack=thread(fbm(p*2.9+g*.28)-.52,.013);
    c*=1.-.58*crack;
    // Pointed arches, inset brass fillets, and a central split diamond.
    float lancet=abs(y-2.42+1.08*x);
    float vein=thread(lancet-.064,.018)+thread(y-.39,.024)+thread(x-1.21,.022);
    float seam=abs(abs(fract((p.x+.27)/.54)-.5)-.48);
    float facets=abs(y-1.5)+x*1.85;
    vec3 metal=vec3(.76,.50,.21)*(.5+.88*g);
    c=mix(c,metal,clamp(.94*vein+thread(facets-.66,.03),0.,1.));
    vec3 lit=mix(vec3(1.,.52,.13),vec3(.22,1.,.81),live);
    float pulse=.64+.22*sin(3.*time-y*4.)+.11*grain;
    float hot=thread(seam,.023)*.68+thread(facets-.43,.025)+thread(lancet,.012)*.75;
    c+=lit*(pulse*hot+exp(-facets*5.)*2.+.15*exp(-5.*lancet));
    c+=lit*heat*(.36+.7*crack)*exp(-length(p-vec2(0.,1.65))*1.6);
    c+=lit*.34*exp(-5.*y);
    finish(c);
  }`;

function wallGeometry(){
  const pieces=[];
  for(let i=-2;i<=2;i++){
    const x=i*wallHalf*.4,h=[2.21,2.62,3.1,2.62,2.21][i+2];
    const profile=new T.Shape();
    profile.moveTo(-.22,0);profile.lineTo(.22,0);
    profile.lineTo(.22,h-.34);profile.lineTo(0,h-.04);profile.lineTo(-.22,h-.34);
    profile.closePath();
    const geo=new T.ExtrudeGeometry(profile,{depth:wallDepth*2-.09,steps:1,bevelSegments:1,
      bevelThickness:.045,bevelSize:.045,curveSegments:1});
    geo.translate(x,0,-wallDepth+.045);
    pieces.push(geo);
  }
  const result=mergeGeometries(pieces);
  for(const g of pieces)g.dispose();
  return result;
}

// Stream coordinates are cylindrical. The core, torn thin sheets and
// travelling whitecaps have independent angular and longitudinal speeds.
const waterVertex=`
  varying vec2 st;varying vec3 wp,wn,local;
  uniform float time,span,radius;
  uniform vec3 origin,dest;
  uniform float bend,nozzle;
  void main(){
    st=uv;local=position;
    vec3 axis=normalize(dest-origin);
    vec3 right=normalize(cross(axis,abs(axis.y)>.97?vec3(1,0,0):vec3(0,1,0)));
    vec3 up=cross(right,axis);
    float u=uv.y,a=uv.x*6.283185;
    float fan=smoothstep(.0,1.35,u*span);
    float phase=u*span*2.6-time*16.;
    float swell=pow(.5+.5*sin(phase+.32*sin(3.*a-phase*.4)),2.);
    float r=radius*(.36+.64*fan)*(.74+.31*swell+.075*sin(phase+3.*a)+.062*sin(phase*1.29-5.*a));
    #ifdef SPINDRIFT
      float turn=position.z*2.0944+time*4.6-u*span*1.18;
      float gust=.5+.5*sin(1.14*phase+position.z*3.);
      a=turn+.17*sin(phase*.55)+(.15+.34*gust)*(uv.x-.5);
      r=radius*(.4+.6*fan)*(1.14+.24*gust+.27*pow(u,5.));
    #endif
    // A pressurised jet fits between the lips before it blossoms.
    r*=mix(nozzle,1.,smoothstep(.0,.72,u*span));
    wn=right*sin(a)+up*cos(a);
    // Narrow the foreground of a long jet without touching its hit lane.
    float foreground=1.-.54*bend*(1.-smoothstep(2.,6.,length(cameraPosition-mix(origin,dest,u))));
    wp=mix(origin,dest,u)+wn*r*foreground;
    wp.y+=bend*(origin.y-dest.y)*(pow(max(0.,1.-u*4.),2.)-(1.-u));
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`;
const waterInk=base+`
  uniform float span;
  uniform vec3 origin,dest;
  void main(){
    float len=st.y*span;
    // Broad colour shapes survive even at the coarsest pixel grid.
    float a=st.x*tau;
    float flow=len*2.4-time*13.;
    vec3 axis=normalize(dest-origin),eye=normalize(cameraPosition-wp);
    vec3 radial=eye-axis*dot(axis,eye);
    float d=abs(dot(radial,normalize(wn)))/max(.055,length(radial));
    float l=d+.077*sin(3.*a+flow)+.061*sin(flow*1.7-2.*a)+.04;
    vec3 c=l<.32?vec3(.055,.074,.19):l<.62?vec3(.095,.26,.61):
      l<.84?vec3(.08,.59,.89):l<.989?vec3(.25,.86,.99):vec3(.81,1.,1.);
    // Follow the moving sheet rather than sampling screen noise. The
    // thin lit edge stays cyan, while only breaking foam reaches white.
    float light=pow(1.-clamp(d,0.,1.),2.);
    float crest=sin(flow+sin(3.*a))+.22*sin(5.*a-flow*1.3);
    c+=light*vec3(.025,.15,.21);
    if(l>.34 && crest>.68 && cos(a*4.+len)>.32)c=vec3(.88,1.,1.);
    finish(c);
  }`;
const spindrift=base+`
  uniform float span;
  void main(){
    float edge=abs(st.x-.5)*2.;
    float f=sin(st.y*span*2.1-time*10.+local.z*2.);
    if(f<.35+.64*edge||st.y<.09)discard;
    finish(edge>.63?vec3(.08,.38,.7):vec3(.65,.97,1.));
  }`;
const heart=base+`
  void main(){
    vec3 n=normalize(mat3(viewMatrix)*wn);
    float r=length(n.xy),a=atan(n.y,n.x);
    float whirl=sin(2.*a+7.*r-time*5.);
    vec3 col=r>.94?vec3(.065,.035,.16):r>.82?vec3(.35,.9,1.):
      r>.70?vec3(.21,.25,.78):whirl>.25?vec3(.36,.16,.78):vec3(.15,.09,.46);
    if(r<.73 && whirl>.88)col=vec3(.68,.48,1.);
    if(r<.17+.18*heat)col=vec3(.26,.86,1.);
    if(r<.10+.09*heat||length(n.xy-vec2(-.37,.47))<.14)col=vec3(.99,1.,1.);
    finish(col);
  }`;
function part(root,geometry,fragment,uniforms,vertex=surface){
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
  const mesh=new T.Mesh(geometry,material);
  mesh.frustumCulled=false;mesh.renderOrder=4;
  root.add(mesh);
  return mesh;
}
const uniform=value=>({value});
const variables=()=>({time:uniform(0),fill:uniform(0),heat:uniform(0),live:uniform(0)});
export function sanctuaryFX(scene,calm){
  const root=new T.Group();
  root.name='세 문장 · 성벽과 수압';
  scene.add(root);
  const stone=wallGeometry();
  const floor=new T.PlaneGeometry(2*sealReach,2*sealReach).rotateX(-Math.PI/2);
  const sites=Array.from({length:3},()=>{
    const u=variables();
    const plate=part(root,floor,glyph,u),wall=part(root,stone,masonry,u);
    wall.castShadow=true;
    return {u,plate,wall};
  });
  const globe=variables(),orb=part(root,new T.SphereGeometry(1,40,26),heart,globe);
  const tube=new T.PlaneGeometry(1,1,28,36);
  const sheets=[0,1,2].map(i=>new T.PlaneGeometry(1,1,1,80).translate(0,0,i));
  const spray=mergeGeometries(sheets);
  for(const g of sheets)g.dispose();
  const streams=Array.from({length:2},()=>{
    const u={...variables(),origin:uniform(new T.Vector3()),dest:uniform(new T.Vector3()),span:uniform(1),radius:uniform(.6),bend:uniform(0),nozzle:uniform(1)};
    const mesh=part(root,tube,waterInk,u,waterVertex);
    part(mesh,spray,spindrift,u,'#define SPINDRIFT\n'+waterVertex);
    return {u,mesh};
  });
  return {
    begin(w,player){
      root.visible=!!w;
      if(!w)return;
      orb.visible=false;
      for(const s of streams)s.mesh.visible=false;
      w.field.seals.forEach((s,i)=>{
        const {plate,wall,u}=sites[i];
        const b=s.wall;
        u.time.value=w.field.time;
        u.fill.value=b?b.left/wallSeconds:s.charge/chargeSeconds;
        u.live.value=Number(!!b);
        u.heat.value=b?(b.covered&&w.clock.phase==='torrent'?1:.13):w.field.charging===s?1:w.field.nearby(player.position)===s?.42:0;
        plate.position.copy(s.position).y=.021;
        wall.visible=!!b;
        if(!b)return;
        wall.position.copy(b.position);
        wall.position.y=-3.24*(1-b.height);
        wall.rotation.y=Math.atan2(b.normal.x,b.normal.z);
      });
    },
    orb(point,size,t,power){
      orb.visible=true;orb.position.copy(point);orb.scale.setScalar(size);
      globe.time.value=t;globe.heat.value=power;
    },
    jet(origin,dest,radius,t,i=0,bend=0,nozzle=1){
      const {mesh,u}=streams[i];
      u.origin.value.copy(origin);u.dest.value.copy(dest);
      u.span.value=u.origin.value.distanceTo(u.dest.value);
      if(u.span.value<.1)return;
      mesh.visible=true;
      u.bend.value=bend;
      u.nozzle.value=nozzle;
      u.time.value=t*(calm?.65:1);
      u.radius.value=radius;
    }
  };
}
