import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const tau = Math.PI * 2;
const fur = 0xffdf30, ink = 0x29171a, red = 0xf43c28, coffee = 0x984623;
const up = new T.Vector3(0,1,0);
const vec = (x,y,z) => new T.Vector3(x,y,z);

// 높이별 단면을 연결한다. 귀는 중심선에 수직한 단면을 쓴다.
function surface(rows, n, follow = false) {
  const p = [], faces = [];
  rows.forEach(([x,y,z,w,d], i) => {
    const prev = rows[Math.max(i-1,0)], next = rows[Math.min(i+1,rows.length-1)];
    const tilt = follow ? Math.atan2(next[0]-prev[0],next[1]-prev[1]) : 0;
    for (let j=0;j<n;j++) {
      const a=tau*j/n, t=Math.sin(a)*w;
      const front=rows===faceShape && Math.cos(a)>0 ? muzzle(t,y) : 0;
      p.push(x+t*Math.cos(tilt), y-t*Math.sin(tilt), z+Math.cos(a)*d+front);
      if (i) {
        const l=(i-1)*n+j, r=(i-1)*n+(j+1)%n;
        faces.push(l,r,r+n, l,r+n,l+n);
      }
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(faces);
  g.computeVertexNormals();
  return g;
}

function muzzle(x,y) {
  const snout=.068*Math.exp(-((x/.223)**2+((y+.143)/.136)**2));
  const brow=.252*(y+.024)*Math.exp(-(((Math.abs(x)-.276)/.178)**2+((y-.067)/.158)**4));
  return snout+brow;
}
function section(rows,y) {
  let i=1;
  while (i<rows.length-1 && rows[i][1]<y) i++;
  const a=rows[i-1], b=rows[i], s=(y-a[1])/(b[1]-a[1]);
  const mix=k=>a[k]+s*(b[k]-a[k]);
  return [mix(2),mix(3),mix(4)];
}
function depth(rows,x,y) {
  const [z,w,d]=section(rows,y);
  return [z,d*Math.sqrt(Math.max(0,1-(x/w)**2))+(rows===faceShape?muzzle(x,y):0)];
}

// 눈과 볼 등의 무늬를 두상에 밀착시켜 옆에서도 둥글게 이어지게 한다.
function patch(profile,cx,cy,w,h,zOffset,back=false,shape=null,angular=false) {
  const p=[], faces=[], n=24;
  for (let k=0;k<=4;k++) {
    for(let j=0;j<n;j++) {
      const t=j*tau/n;
      let x=Math.cos(t)*k/4, y=Math.sin(t)*k/4;
      if(shape) [x,y]=shape(x,y);
      x=cx+w*x; y=cy+h*y;
      if (angular) {
        // 열리는 각도를 기준으로 볼의 둥근 무늬를 옆면까지 감싼다.
        const [z,rx,rz]=section(profile,y);
        const xx=(rx+zOffset)*Math.sin(x);
        p.push(xx,y,z+(rz+zOffset)*Math.cos(x)+muzzle(xx,y));
      } else {
        const [z,d]=depth(profile,x,y);
        p.push(x,y,z+(back?-1:1)*(d+zOffset));
      }
      if(k){
        const l=(k-1)*n+j, r=(k-1)*n+(j+1)%n;
        if(back) faces.push(l,r,r+n,l,r+n,l+n);
        else faces.push(l,l+n,r+n,l,r+n,r);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  return geo;
}

function oval(x,y,z,w,h,d,segments=14) {
  return new T.SphereGeometry(1,segments,Math.ceil(segments*.68)).scale(w,h,d).translate(x,y,z);
}
function painted(geo,color) {
  if(geo.index) geo=geo.toNonIndexed();
  geo.deleteAttribute('uv');
  const c=new T.Color(color), count=geo.attributes.position.count;
  const tones=new Float32Array(count*3);
  for(let j=0;j<count;j++) c.toArray(tones,j*3);
  geo.setAttribute('color',new T.BufferAttribute(tones,3));
  return geo;
}
function segment(from,to,radius) {
  const mid=from.clone().lerp(to,.5);
  return new T.CylinderGeometry(radius,radius,from.distanceTo(to),7)
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(up,to.clone().sub(from).normalize()))
    .translate(mid.x,mid.y,mid.z);
}
function bolt(points,thickness,bevel) {
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  return new T.ExtrudeGeometry(path,{depth:thickness,bevelEnabled:true,bevelThickness:bevel,
    bevelSize:bevel,bevelSegments:1,steps:1}).translate(0,0,-thickness/2);
}
// 머리와 배의 폭이 비슷하고, 볼 아래에서 목과 어깨로 완만하게 이어진다.
const bodyShape=[
  [0,.231,-.042,.001,.001],[0,.243,-.045,.22,.184],[0,.279,-.073,.376,.337],
  [0,.349,-.071,.479,.454],[0,.475,-.064,.539,.501],[0,.598,-.055,.551,.501],
  [0,.725,-.044,.548,.492],[0,.873,-.023,.514,.467],[0,1.02,-.004,.479,.426],
  [0,1.14,.01,.452,.383],[0,1.252,.018,.431,.361],[0,1.34,.025,.415,.358],
  [0,1.428,.032,.445,.349],[0,1.53,.031,.403,.32],[0,1.64,0,.285,.259],
  [0,1.706,0,.001,.001]
];
const faceShape=[
  [0,-.496,0,.001,.001],[0,-.485,.032,.156,.145],[0,-.459,.045,.248,.253],
  [0,-.415,.046,.335,.332],[0,-.36,.045,.408,.393],[0,-.291,.041,.468,.439],
  [0,-.214,.033,.508,.465],[0,-.138,.021,.526,.482],[0,-.059,.015,.519,.487],
  [0,.006,.009,.507,.481],[0,.083,.002,.497,.471],[0,.159,-.006,.478,.453],
  [0,.231,-.008,.445,.419],[0,.303,-.008,.393,.368],[0,.365,-.006,.326,.307],
  [0,.417,-.006,.245,.23],[0,.454,-.006,.16,.152],[0,.474,-.006,.085,.08],
  [0,.481,-.006,.001,.001]
];

// 두상의 곡률에 맞춘 입 안쪽과 혀를 별도 면으로 처리한다.
function smile(tongue) {
  const p=[],indices=[],count=28;
  for(let i=0;i<=count;i++){
    const u=2*i/count-1,v=Math.abs(u);
    const x=.147*u*(tongue?.712:1);
    const top=tongue?-.289+.068*(1-v*v):-.19-.023*Math.sin(v*3.1)+.009*v**6;
    const bottom=tongue?-.310+.029*v*v:-.317+.139*Math.pow(v,2.45);
    for(const y of [bottom,Math.max(top,bottom+.001)]) {
      const [z,d]=depth(faceShape,x,y);
      p.push(x,y,z+d+(tongue?.015:.009));
    }
    if(i>0) {
      const k=i*2;
      indices.push(k-2,k,k-1,k-1,k,k+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function pikachu(material = new T.MeshStandardMaterial({vertexColors:true,roughness:1})) {
  const joints={};
  function group(name,parent,x=0,y=0,z=0) {
    const node=new T.Group();
    node.name=name;
    node.position.set(x,y,z);
    if(parent) parent.add(node);
    joints[name]=node;
    return node;
  }
  function skin(parent,id,parts) {
    const g=mergeGeometries(parts);
    const code=new Uint8Array(g.attributes.position.count).fill(id);
    g.setAttribute('part',new T.BufferAttribute(code,1));
    const mesh=new T.Mesh(g,material);
    mesh.name=parent.name+'_surface';
    parent.add(mesh);
    return mesh;
  }
  const root=group('Pikachu'), flip=group('Roll',root,0,1,0);
  const body=group('Body',flip,0,-1,0);
  const torso=[painted(surface(bodyShape,32),fur)];
  for(const [height,width] of [[.982,.358],[.723,.391]]) {
    torso.push(painted(patch(bodyShape,0,height,width,.066,.011,true,(x,y)=>
      [x,y*(1-.22*Math.abs(x))-.54*x*x+.10*Math.cos(x*9)]),coffee));
  }
  skin(body,2,torso);
  const head=group('Head',body,0,1.702,.101);
  const face=[painted(surface(faceShape,48),fur)];
  const laugh=group('Laugh',head),smirk=group('Smirk',head);
  skin(laugh,1,[painted(smile(false),0x742020),painted(smile(true),0xed504a)]);
  const lips=[];
  const eyes=group('Eyes',head,0,.017,0), eyeParts=[], blink=group('Blink',head);
  const lids=[];
  function drawLine(target,pts,r,col) {
    const line=pts.map(([x,y])=>{
      const [z,d]=depth(faceShape,x,y);
      return vec(x,y,z+d+.009);
    });
    for(let j=0;j<line.length-1;j++) target.push(painted(segment(line[j],line[j+1],r),col));
    for(const v of line) target.push(painted(oval(v.x,v.y,v.z,r,r,r,6),col));
  }
  for(const s of [-1,1]) {
    const side=s<0?'L':'R';
    face.push(painted(patch(faceShape,s*.885,-.168,.274,.12,.008,false,null,true),red));
    drawLine(lips,[[0,-.159],[s*.035,-.184],[s*.061,-.189],[s*.091,-.184],[s*.116,-.159]],.013,0x693526);
    for(const [x,y,w,h,offset,col] of [
      [.241*s,-.001,.087,.106,.007,ink],[.241*s,-.006,.073,.088,.012,0x3f211c],
      [.241*s,-.052,.059,.036,.017,0x693526],
      [.241*s-.017*s,.038,.031,.036,.024,0xfffdf6],
      [.241*s+.029*s,-.042,.011,.013,.025,0xfff2c7]
    ]) eyeParts.push(painted(patch(faceShape,x,y,w,h,offset,false,(a,b)=>
      [a-s*.032*(y+b*h-.017)/w,b]).translate(0,-.017,0),col));
    drawLine(lids,[[s*.17,-.025],[s*.202,.016],[s*.24,.026],[s*.276,.016],[s*.31,-.022]],.012,ink);
    const ear=group('Ear'+side,head,s*.313,.298,-.045);
    const shape=[[0,-.095,.00,.061,.048],[0,-.03,0,.085,.063],[.009,.055,.003,.099,.069],
      [.034,.153,0,.114,.076],[.055,.258,-.004,.123,.078],[.064,.376,-.008,.118,.073],
      [.067,.468,-.015,.103,.062],[.065,.543,-.025,.084,.052],
      [.06,.623,-.038,.057,.039],[.048,.704,-.054,.019,.014],
      [.043,.728,-.06,.001,.001]].map(([x,y,z,w,d])=>[x*s,y*1.054,z,w,d*1.3]);
    const geo=painted(surface(shape,18,true),fur);
    const black=new T.Color(0x221721);
    for(let j=0;j<geo.attributes.color.count;j++){
      if(j>=6*18*6) geo.attributes.color.setXYZ(j,black.r,black.g,black.b);
    }
    skin(ear,3,[geo]);
    const arm=group('Arm'+side,body,s*.374,1.17,.036);
    const paw=[painted(surface([[0,-.59,.052,.001,.001],[0,-.575,.052,.073,.052],
      [0,-.55,.051,.107,.083],[0,-.506,.05,.124,.098],[0,-.428,.049,.131,.117],
      [0,-.301,.041,.137,.127],[0,-.174,.025,.143,.134],[0,-.065,.011,.158,.149],
      [0,.018,0,.161,.15],[0,.093,0,.133,.118],[0,.148,0,.079,.067],[0,.169,0,.001,.001]],20),fur)];
    for(let i=-2;i<=2;i++){
      const x=i*.043,y=-.596+.0125*i*i;
      paw.push(painted(new T.ConeGeometry(.034,.077,9).rotateZ(Math.PI+i*.139).translate(x,y,.07-.004*i*i),fur));
    }
    skin(arm,4,paw);
    const leg=group('Leg'+side,body,s*.278,.561,-.032);
    skin(group('Haunch'+side,leg),7,[painted(surface([[0,-.389,.003,.001,.001],[0,-.374,.007,.123,.158],
      [0,-.337,.013,.192,.23],[0,-.276,.015,.241,.318],[0,-.186,.016,.275,.379],
      [0,-.065,.01,.277,.39],[0,.055,.006,.271,.354],[0,.153,0,.232,.294],
      [0,.223,0,.148,.153],[0,.266,0,.001,.001]],20),fur)]);
    const foot=group('Foot'+side,leg,0,-.361,.023);
    const toes=[painted(oval(0,-.008,.055,.112,.07,.19,18),fur)];
    for(let i=-1;i<=1;i++) toes.push(painted(oval(i*.059,-.011,.19-.016*i*i,.041,.044,.085,10),fur));
    skin(foot,5,toes);
  }
  skin(smirk,1,lips);
  skin(eyes,1,eyeParts);
  skin(blink,1,lids);
  face.push(painted(oval(0,-.093,.571,.022,.014,.016,12),ink));
  skin(head,1,face);
  const tail=group('Tail',body,-.031,.452,-.388);
  const tip=bolt([[.448,.175],[.395,.352],[.556,.54],[.318,.753],
    [1.374,1.412],[1.436,.958],[.791,.685],[.935,.465],[.648,.281],[.659,.142],
    [.606,.21],[.569,.158],[.533,.21],[.481,.153]],.095,.009);
  const base=bolt([[-.036,.051],[.244,.106],[.425,.235],[.448,.175],[.481,.153],
    [.533,.21],[.569,.158],[.606,.21],[.659,.142],[.648,.281],[.665,.035],
    [.432,.051],[.134,-.068],[-.025,-.044]],.074,.006);
  skin(tail,6,[painted(tip,fur),painted(base,coffee)]);
  pose(joints,0);
  return {root,joints};
}

// 2개의 발바닥과 발가락을 타원체로 근사해 회전 중에도 접지 높이를 보정한다.
const footMatrix=new T.Matrix4();
function sole(j,side) {
  const leg=j['Leg'+side],foot=j['Foot'+side];
  leg.updateMatrix();foot.updateMatrix();
  footMatrix.copy(j.Body.matrix).multiply(leg.matrix).multiply(foot.matrix);
  const e=footMatrix.elements;
  function low(a,b,c,x,y,z) {
    return e[13]+e[1]*a+e[5]*b+e[9]*c-Math.hypot(e[1]*x,e[5]*y,e[9]*z);
  }
  let y=low(0,-.008,.055,.112,.07,.19);
  for(let i=-1;i<=1;i++) y=Math.min(y,low(i*.059,-.011,.19-.016*i*i,.041,.044,.085));
  return y;
}

export function pose(j,t,run=0,phase=0,roll=0,spark=0,cheer=0) {
  const {sin,cos,PI}=Math;
  const breath=sin(t*3.2);
  const tuck=sin(roll*PI), charge=sin(spark*PI);
  const joy=(1-run)*cheer*(1-tuck)*(1-charge);
  const rest=(1-joy)*(1-tuck)*(1-charge);
  const hop=.096*Math.pow(Math.max(0,sin(t*3.2)),5)*joy;
  j.Roll.rotation.x=roll*2*PI;
  j.Body.scale.set(1+.039*rest+.105*tuck-.004*breath,1+.005*breath-.26*tuck-.046*charge-.056*rest,1+.13*tuck);
  j.Body.position.y=-1+.255*tuck;
  j.Body.rotation.set(-.038*charge-.039*joy,0,.025*joy);
  j.Head.position.set(0,1.658+.094*joy,.121-.054*joy);
  j.Head.scale.set(1+.161*rest,1+.16*rest,1+.104*rest);
  j.Head.rotation.set(-.013-.004*breath+.196*tuck-.091*charge,0,.103*joy+.008*sin(t*1.6));
  const flicker=(t+.82)%4.7;
  j.Blink.visible=(flicker<.096 || (flicker>.203 && flicker<.276)) && run<.2;
  j.Eyes.visible=!j.Blink.visible;
  j.Laugh.visible=joy>.42 || charge>.38;
  j.Smirk.visible=!j.Laugh.visible;
  for(const side of ['L','R']) {
    const s=side==='L'?-1:1;
    const flick=Math.pow(Math.max(0,cos(3*t+s)),18);
    const ear=j['Ear'+side],arm=j['Arm'+side];
    ear.rotation.set(-.595+.014*s+.504*joy-.66*tuck,
      -.062*s,-s*(.615+(s<0?-.604:.46)*joy+.018*sin(3*t+s)+.058*flick-.21*charge));
    arm.position.set(s*(.40-.026*joy),1.091+.132*joy,.149-.113*joy);
    arm.rotation.set(-.501-.64*tuck-.54*charge+.401*joy,
      s*.06,s*(-.372+.017*breath+1.71*charge+(s<0?2.534:2.661)*joy));
    const leg=j['Leg'+side],foot=j['Foot'+side];
    j['Haunch'+side].scale.setScalar(1);
    const high=s<0?joy:0;
    leg.rotation.set(-1.241*high-.59*tuck,0,-.451*high+s*.068);
    leg.position.y=.492+.114*high;
    leg.position.z=-.078+.107*high;
    foot.rotation.set(-.019+.98*joy-.98*high+.52*tuck,
      s*(.63-.39*joy+.702*high),.05*s);
    foot.position.set(s*.032,-.387+.02*joy,.023);
  }
  j.Body.updateMatrix();
  const floor=Math.min(sole(j,'L'),sole(j,'R'));
  const noRoll=1-T.MathUtils.smoothstep(tuck,0,.42);
  j.Roll.position.y=1+.307*tuck+hop+(-floor-1)*noRoll;
  j.Tail.scale.set(.835+.174*joy,.911+.085*joy,1);
  j.Tail.rotation.set(-.016+.031*sin(t*3.1),
    2.85+.042*sin(t*2)-.18*joy,-.039+.045*sin(t*2.3)+.17*charge);
  j.Tail.position.set(-.031,.452,-.388);
  if(run>0) trot(j,run,phase);
}

// 대각선 발을 짝지어 딛고 반대쪽 다리를 앞으로 가져온다.
// 지면에 닿아 있는 반 주기 동안 발은 이동 거리만큼 몸의 뒤로 빠진다.
function strideAt(phase){
  const t=(phase/tau)%1;
  const swing=Math.max(0,t*2-1);
  const z=t<.5?.29-1.16*t:-.29*Math.cos(Math.PI*swing);
  return {z, lift:.152*Math.sin(Math.PI*swing)};
}
function trot(j,weight,phase) {
  const blend=(a,b)=>a+(b-a)*weight;
  const pitch=1.49*weight, c=Math.cos(pitch),s=Math.sin(pitch);
  const bob=.047*Math.sin(phase*2-.85);
  const mid=blend(.83,.666+bob);
  const length=blend(j.Body.scale.y,1);
  const y0=mid-c*.88*length, z0=-s*.88*length;
  j.Roll.position.y=blend(j.Roll.position.y,1);
  j.Body.scale.y=length;
  j.Body.rotation.x=pitch;
  j.Body.position.set(0,y0-1,z0);
  // 원래 상체에 매인 관절을 몸통의 피치만큼 역회전해 월드 기준 접지 위치에 둔다.
  function anchor(node,x,y,z){
    node.position.set(x,((y-y0)*c+(z-z0)*s)/length,-(y-y0)*s+(z-z0)*c);
  }
  anchor(j.Head,0,mid+.74*c+.292*s,.121+.684*s);
  j.Head.scale.multiplyScalar(1-.056*weight);
  j.Head.rotation.set(-pitch+blend(j.Head.rotation.x,-.036+.028*Math.sin(2*phase)),0,.023*weight*Math.cos(phase));
  for(const side of ['L','R']){
    const sign=side==='L'?-1:1;
    const arm=j['Arm'+side],leg=j['Leg'+side],foot=j['Foot'+side],ear=j['Ear'+side];
    const front=strideAt(phase+(sign===1?Math.PI:0));
    const back=strideAt(phase+(sign===-1?Math.PI:0));
    const angleF=-Math.asin(front.z/.62);
    const angleB=-Math.asin(back.z/.387*.83);
    const palmY=.637*Math.cos(angleF)+.063*Math.sin(angleF)+.002+front.lift;
    anchor(arm,sign*blend(.401,.296),blend(1.034,palmY),blend(.149,.327));
    arm.rotation.set(-pitch+blend(arm.rotation.x,angleF),blend(sign*.06,0),blend(arm.rotation.z,0));
    const ankleY=.387*Math.cos(angleB)+.079+.023*Math.sin(angleB)+back.lift;
    j['Haunch'+side].scale.set(1-.057*weight,1-.193*weight,1-.206*weight);
    const haunchY=.341+.015*Math.abs(Math.sin(angleB));
    const hipY=Math.max(ankleY,haunchY+back.lift);
    anchor(leg,sign*blend(.278,.265),blend(.469,hipY)+.039*Math.sin(weight*Math.PI),blend(-.078,-.423));
    leg.rotation.set(-pitch+angleB*weight,0,blend(leg.rotation.z,0));
    foot.position.y-=weight*(hipY-ankleY)/Math.cos(angleB);
    foot.rotation.set(blend(foot.rotation.x,-angleB-.3*back.lift),blend(foot.rotation.y,.07*sign),0);
    ear.rotation.x-=weight*(.385+.076*Math.cos(phase*2-.52));
    ear.rotation.z=blend(ear.rotation.z,-sign*.41);
  }
  anchor(j.Tail,-.031,blend(.426,.791+bob),blend(-.388,-.491));
  j.Tail.rotation.set(-pitch+blend(j.Tail.rotation.x,-.328+.089*Math.cos(phase*2)),
    blend(j.Tail.rotation.y,2.33+.09*Math.cos(phase)),blend(j.Tail.rotation.z,.061));
}
