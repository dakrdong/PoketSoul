import * as T from 'three';
import {cutPorts,retractTarget,alignPorts} from './gmax-ports.js';
import {arsenal,salvoReady} from './gmax-fire.js';
import {rallyBlast} from './fortress.js';
import {rushAt} from './gmax.js';
import {cycloneYaw} from './iron.js';

const smooth=T.MathUtils.smoothstep,tau=Math.PI*2;
export const swapTime=1.93;

// Feet to the two crown corners. Exclude the central barrel and lateral ports
// even if they are taller than the head. The meshes stay in their bind units.
export function crownSpan(geo,giant){
  const a=geo.attributes.position;
  let foot=Infinity,top=-Infinity;
  for(let i=0;i<a.count;i++){
    const x=Math.abs(a.getX(i)),y=a.getY(i),z=a.getZ(i);
    if(x>.1&&z>0)foot=Math.min(foot,y);
    if(x>.085&&x<.18&&z>.14&&(!giant||y<.76))top=Math.max(top,y);
  }
  if(!(top>foot))throw Error('머리 높이 기준점 누락');
  return top-foot;
}

// Each turret pivots at the shell. Its neutral transform follows the chest.
// A vertex can blend only across its own socket, never across a nearby
// surface of an unrelated limb. The two sides share mirrored pivots.
export function bindGiant(geometry,skin,material){
  const bones=[];
  function bone(name,parent,x,y,z){
    const b=new T.Bone();
    b.name=name;
    b.position.set(x,y,z);
    if(parent)parent.add(b);
    b.userData.rest=b.position.clone();
    bones.push(b);
    return b;
  }
  const root=bone('pivot',null,0,.44,0);
  const trunk=bone('carapace',root,0,-.20,0);
  const head=bone('skull',trunk,0,.326,.19);
  const tail=bone('tail',root,0,-.319,-.195);
  const arms=[-1,1].map(s=>bone('shoulder'+s,trunk,s*.233,.222,.152));
  const legs=[-1,1].map(s=>bone('hip'+s,root,s*.193,-.225,.012));
  const {ports,groups}=cutPorts(geometry);
  ports.forEach((port,i)=>{
    const {x,y,z}=port.base;
    port.bone=bone('turret'+i,trunk,x,y-.24,z);
  });
  const p=geometry.attributes.position;
  const ids=new Uint16Array(p.count*4),wt=new Float32Array(p.count*4);
  const floor=[];
  for(let i=0;i<p.count;i++){
    const x=Math.abs(p.getX(i)),side=Number(p.getX(i)>0),y=p.getY(i),z=p.getZ(i);
    let idx=1,w=1;
    if(groups[i]>0)idx=7+groups[i];
    else if(y>.424&&y<.758&&x<.179&&z>.135){
      idx=2;
      w=smooth(y+.42*(z-.21),.482,.561)*smooth(z,.137,.198)*(1-smooth(x,.124,.177));
    }else if(z<-.234&&y<.216){
      idx=3;
      w=(1-smooth(y,.087,.194))*(1-smooth(z,-.31,-.234))*(1-smooth(x,.056,.149));
    }else if(y>.236&&y<.614&&z>.047&&x>.173){
      idx=4+side;
      w=smooth(x+.40*(z-.16),.189,.322)*smooth(y,.236,.273)*
        (1-smooth(y,.466,.581))*smooth(z,.047,.191);
    }else if(y<.325){
      idx=6+side;
      // One continuous falloff from the sole to the pelvis. Multiplying
      // independent masks can double the gradient at the inner heel.
      const d=Math.max(y+.042,-z,.243-x,z-.084);
      const u=T.MathUtils.clamp((d-.101)/.134,0,1);
      w=1-.7*u-.3*smooth(u,0,1);
    }
    if(y<.026||z<-.193&&y<.103)floor.push(i);
    ids[i*4]=idx;
    ids[i*4+1]=1;
    wt[i*4]=w;
    wt[i*4+1]=1-w;
  }
  geometry.setAttribute('skinIndex',new T.BufferAttribute(ids,4));
  geometry.setAttribute('skinWeight',new T.BufferAttribute(wt,4));
  geometry.setAttribute('shellDirection',new T.BufferAttribute(new Float32Array(3*p.count),3));
  geometry.morphAttributes.position=[retractTarget(p,groups)];
  const giant=new T.SkinnedMesh(geometry,material);
  giant.userData.ports=ports;
  giant.add(root);
  giant.bind(new T.Skeleton(bones));
  giant.castShadow=giant.receiveShadow=true;
  giant.visible=giant.frustumCulled=false;
  giant.userData.ratio=crownSpan(skin.geometry,false)/crownSpan(geometry,true);
  giant.userData.joints={root,trunk,head,tail,arms,legs,floor};
  skin.parent.add(giant);
  return giant;
}

const point=new T.Vector3(),axis=new T.Vector3(),q=new T.Quaternion();
const up=new T.Vector3(0,1,0),unseat=new T.Quaternion();

// The seated body is pitched back. Work in the horizontal plane before
// returning to hip space, or a sideways plant will also change foot height.
function placeFoot(leg,root,step,side){
  const lead=side===Math.sign(step.arc);
  const phase=lead?smooth(step.u,.02,.48):smooth(step.u,.52,.98);
  const offset=step.arc*(phase-step.weight);
  const height=.036*Math.sin(Math.PI*phase);
  const seat=root.quaternion;
  unseat.copy(seat).invert();
  leg.position.applyQuaternion(seat).add(root.position).applyAxisAngle(up,offset)
    .addScaledVector(up,height).sub(root.position).applyQuaternion(unseat);
  q.setFromAxisAngle(up,offset).premultiply(unseat).multiply(seat);
  leg.quaternion.premultiply(q);
}

// The fortress poses have no morph. With this rig's two weights only
// the vertical row of each skinning matrix is needed for exact support.
const skinMatrix=new T.Matrix4();
function supportHeight(mesh){
  const {skeleton,geometry,userData}=mesh;
  const rows=userData.supportRows??=new Float64Array(skeleton.bones.length*4);
  for(let i=0;i<skeleton.bones.length;i++){
    const m=skinMatrix.multiplyMatrices(mesh.bindMatrixInverse,skeleton.bones[i].matrixWorld)
      .multiply(skeleton.boneInverses[i]).multiply(mesh.bindMatrix).elements;
    for(let j=0;j<4;j++)rows[4*i+j]=m[j*4+1];
  }
  const {position,skinIndex,skinWeight}=geometry.attributes;
  const indices=skinIndex.array,weights=skinWeight.array;
  let low=Infinity;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const j=4*indices[4*i],k=4*indices[4*i+1];
    const h=(rows[j]*x+rows[j+1]*y+rows[j+2]*z+rows[j+3])*weights[4*i]+
      (rows[k]*x+rows[k+1]*y+rows[k+2]*z+rows[k+3])*weights[4*i+1];
    low=Math.min(low,h);
  }
  return low;
}

// Animate rotations and foot placement from the combat score. No translation
// curves from the differently proportioned ordinary form are reused here.
export function poseGiant(mesh,w,pose,time){
  const {root,trunk,head,tail,arms,legs,floor}=mesh.userData.joints;
  const {clock:{time:t,move:m}}=w;
  const ease=(a,b)=>smooth(t,a,b);
  const window=(a,b,c,d)=>ease(a,b)*(1-ease(c,d));
  const punch=(at,inTime=.135,outTime=.16)=>window(at-inTime,at,at+.028,at+outTime);
  const breath=Math.sin(4*time);
  const shuffle=m===arsenal.salvo&&w.fire?.step;
  const transfer=shuffle?Math.sign(shuffle.arc)*Math.sin(tau*shuffle.u):0;
  let yaw=0,roll=0,twist=0,lean=0,lower=0,nod=0,guard=0,reach=0;
  let left=0,right=0,wind=0,hook=0,slap=0,brace=0,knee=0,roar=0;
  let scrape=0,step=0,stride=0,walk=0,track=1,settle=1,coil=0;
  let fold=0,seat=0,crouch=0,aim=0;
  let drive=0,raise=0,plant=0,tilt=0,headbutt=0,heave=0,fell=0;
  const marchFoot=[0,0];
  if(pose.clip==='stun'){
    const tired=w.rushing&&t>=m.kneel;
    knee=tired?window(m.kneel,m.kneel+.32,m.recover-.42,m.recover):
      smooth(pose.u,0,.30)*(1-smooth(pose.u,.74,1));
    track=0;
  }else if(pose.clip==='hydro_pump'){
    const inhale=smooth(pose.u,.21,.43),push=smooth(pose.u,.46,.56);
    roar=inhale*(1-.56*push);
    lean=-.16*inhale+.46*push;
    nod=-.27*inhale+.41*push;
    lower=.055*push;
    guard=.38*push;
    track=.42;
  }else if(w.growing){
    settle=ease(2.63,2.91);
    coil=window(2.63,2.92,3,3.34);
    roar=window(2.87,3.48,4.17,5.15);
    lean=.19*coil-.105*roar;
    lower=.061*coil;
    nod=.19*coil-roar*(.27+.029*Math.sin(18*t));
    track=0;
  }else if(m.fortress&&w.fort){
    const f=w.fort,id=m.id;
    const ready=window(0,.56,m.recover-.54,m.recover);
    track=.42;
    if(id==='gauntlet'){
      // Load the far shoulder, then turn the shell first. The arm catches
      // up at the bottom of the arc, holds contact and only then recovers.
      const [{at:l},{at:r},{at:slam},{at:wave}]=m.beats;
      const loadL=window(0,l-.40,l-.25,l-.025);
      const loadR=window(l+.055,r-.265,r-.25,r-.025);
      const cross=window(l-.245,l-.025,r-.25,r-.025)-window(r-.25,r-.025,r+.08,r+.44);
      left=window(l-.17,l,l+.07,l+.40);
      right=window(r-.17,r,r+.07,r+.40);
      drive=left+right;
      heave=window(.05,l-.32,l-.165,l)-window(l+.09,r-.19,r-.165,r);
      // Overlap the first follow-through with the opposite wind-up.
      twist=.57*loadL-.53*cross;
      tilt=.07*(loadL-loadR)-.055*cross;
      roll=.08*drive;
      plant=window(slam-.26,slam,wave+1.41,m.recover);
      raise=window(r+.18,slam-.58,slam-.25,slam);
      const shudder=punch(slam,.15,.48)+.64*punch(wave,.1,.38);
      lean=.17*ready-.33*raise+.46*plant+.10*shudder+.07*drive;
      lower=.048*ready+.020*drive+.028*plant+.012*shudder;
      nod=.41*plant+.21*raise;
    }else if(id==='march'){
      guard=.64*ready;
      for(const {i,at} of m.beats.slice(0,4)){
        const k=window(at-(i===3?.84:.45),at-(i===3?.55:.24),at-.16,at);
        marchFoot[i%2?0:1]+=k*(i===3?1.52:1);
        tilt+=(i%2?-1:1)*k*.10;
        const thump=punch(at,.13,.21);
        lower+=thump*.054;
        nod+=thump*.14;
      }
      left=punch(4,.23,.33);
      drive=left;
      twist=.18*left;
      roll=.25*left;
      headbutt=window(4.25,4.5,4.67,5.26);
      lower+=.156*headbutt+.061*left;
      lean+=.61*headbutt-.22*window(4,4.24,4.3,4.5);
      nod+=.62*headbutt;
      knee=window(4.79,5.1,5.71,6.25);
    }else if(id==='fault'){
      raise=window(0,.75,1.05,1.48);
      plant=window(1.18,1.5,5.62,6.5);
      const pulse=m.beats.reduce((s,b)=>s+punch(b.at,.135,.34),0);
      lean=-.22*raise+.68*plant+.10*pulse;
      lower=.102*plant+.026*pulse;
      nod=.35*plant;
      aim=ready;
    }else{
      const orb=id==='rally',blast=f.down?ease(f.down,f.down+.36):0;
      const reset=ease(m.recover-.62,m.recover);
      const recoil=orb?m.beats.reduce((s,b)=>s+(f.shots[b.i]?punch(rallyBlast(b.at)+.038,.038,.212):0),0)
        :m.markers.reduce((s,k)=>s+(k.event==='launch'?punch(k.at+.075,.085,.26):0),0);
      const engaged=ready*(1-blast);
      aim=engaged;
      crouch=engaged*(orb?.88:.74);
      roll=.29*crouch-(orb?.147:.096)*recoil;
      lean=.21*crouch;
      twist=.039*Math.sin(t*6)*engaged;
      lower=.045*crouch;
      nod=.16*crouch;
      if(orb){
        fell=blast*(1-reset);
        roll-=1.91*fell;
        roar=.73*fell;
        nod-=.32*fell;
        track*=1-fell;
      }else knee=blast*(1-reset);
    }
  }else if(m.artillery){
    track=0;
    const {release,stop,recover}=m;
    const back=1-ease(stop+.13,recover);
    aim=ease(.24,release-.14)*back;
    if(m===arsenal.salvo){
      // Seat and deploy the battery before the first sideways plant.
      aim=ease(.60,salvoReady)*back;
      yaw=Math.PI*(ease(0,.9)+ease(stop+.24,recover));
      seat=ease(.44,1.36)*back;
      roll=-.675*seat;
      lean=-.077*seat;
      lower=.055*seat;
      nod=.27*seat;
      walk=window(0,.1,.62,.94)+window(stop+.23,stop+.45,recover-.17,recover);
      step=t*15;
      stride=.033;
    }else if(m===arsenal.radial){
      fold=window(.05,.95,stop+.31,recover);
      roll=.966*window(.41,1.38,stop+.15,recover-.16);
      yaw=tau*(.5*ease(.92,release)+3.5*ease(release-.45,stop+.62));
      settle=1-fold;
    }else{
      crouch=(.45*ease(0,1.24)+.55*ease(2.39,release))*back;
      roll=(.42-.21*ease(release,stop))*crouch;
      lean=.15*crouch;
      lower=.055*crouch;
      nod=.15*crouch;
    }
  }else if(w.rushing){
    const r=rushAt(t),a=t-r.start;
    const run=window(r.go-.16,r.go+.08,r.end-.065,r.end+.16);
    brace=window(r.start+.14,r.start+.59,r.end-.015,r.end+.2);
    scrape=Math.sin(Math.PI*smooth(a,.48,1.13));
    walk=Math.max(run,window(r.start,r.start+.1,r.start+.32,r.start+.57));
    step=tau*(1.5*a+Math.max(0,t-r.go)*1.44);
    stride=.048+.027*run;
    track=0;
  }else if(w.boxing&&t>=0){
    const {strikes,kind,low}=w.boxing;
    const cross=kind==='roll',at=strikes[2].at;
    guard=window(0,.38,at-.16,at+.19);
    left=punch(strikes[0].at)+punch(strikes[1].at);
    if(cross){
      wind=window(1.47,1.97,at-.21,at);
      right=punch(at,.20,.23);
      roll=tau*ease(at+.16,3.96);
      yaw=tau*T.MathUtils.clamp((t-low.start)/(low.end-low.start),0,1);
      lower+=.045*window(low.start-.3,low.start,low.end,low.end+.38);
    }else{
      brace=punch(at,.29,.35);
      hook=punch(strikes[3].at,.29,.34);
      yaw=-tau*ease(strikes[4].at-.32,strikes[4].at+.32);
      knee=window(strikes[4].at+.29,strikes[4].at+.64,m.recover-.47,m.recover);
    }
    track=0;
  }else if(w.iron&&t>=0){
    if(m.counter){
      yaw=Math.PI*window(0,w.iron.open,w.iron.settle,m.recover)+cycloneYaw(w.clock);
      lean=.19*window(0,w.iron.open,w.iron.settle,m.recover);
    }else{
      yaw=Math.PI*(1-ease(m.impact,m.impact+.5));
      lean=.19*(1-ease(m.impact,m.impact+.36));
      slap=punch(w.iron.slap,.48,.41);
    }
    track=0;
  }else if(w.mind?.walking){
    step=tau*pose.u;
    walk=1;
    stride=.049;
  }
  const swing=walk*Math.sin(step),lift=walk*Math.cos(step);
  const straight=left+right;
  reach=straight+hook+slap;
  lower+=.055*brace+.043*guard+.043*reach+(.082+.007*breath)*knee;
  lean+=.26*brace+.17*guard+.21*reach+(.235+.025*breath)*knee;
  if(m.id!=='gauntlet')twist+=.44*brace-.39*left+.42*right-.46*hook+.45*slap-.26*wind;
  nod+=-.78*lean+.33*knee+.05*guard;
  // The fortress moves already solve the arm and barrel contacts. Let the
  // head trail the chassis; keep the marked plant and firing axis intact.
  if(pose.accent){
    const fall=pose.fall??0;
    nod+=.071*pose.load-.055*pose.beat-.16*fall;
    tilt+=.12*fall-.065*knee;
    if(pose.clip==='hydro_pump'){
      lean+=.11*smooth(pose.u,.45,.59)*(1-smooth(pose.u,.68,.92));
      nod-=.06*reach;
      roar+=.52*guard;
    }else if(walk){
      twist+=.047*swing;nod+=.029*Math.cos(step*2-.43);
    }else if(!m.fortress&&!m.artillery&&!roll&&!w.growing){
      lower+=.017*pose.load;
      lean+=.046*pose.beat-.061*pose.load;
    }
  }
  const tuck=m.artillery||m.fortress?0:Math.sin(roll*.5)**2;
  mesh.morphTargetInfluences[0]=fold;
  root.position.copy(root.userData.rest);
  root.position.z=-.184*seat-.108*crouch;
  for(const {bone} of mesh.userData.ports){
    bone.position.copy(bone.userData.rest);
    bone.quaternion.identity();
  }
  root.rotation.set(roll,yaw,0,'YXZ');
  trunk.position.copy(trunk.userData.rest);
  trunk.position.x-=.014*transfer;
  trunk.position.y+=.006*breath*settle-lower+.014*lift*lift;
  trunk.position.y+=.008*transfer*transfer;
  trunk.position.z=-.035*headbutt+.055*reach+.018*brace+.011*seat-.018*crouch;
  if(m.id==='gauntlet')trunk.position.z=-.067*drive-.033*plant;
  trunk.rotation.set(lean,twist,tilt+.047*swing+.039*brace+.037*transfer,'YXZ');
  const look=pose.lookAt;
  const targetYaw=look?T.MathUtils.clamp(Math.atan2(look.x,look.z),-.6,.6):0;
  const gaze=look?T.MathUtils.clamp(Math.atan2(2.23-look.y,Math.hypot(look.x,look.z))*.62,-.23,.36):0;
  head.rotation.set(nod+track*gaze,-.7*twist+track*targetYaw,0,'YXZ');
  tail.rotation.set(-.07*settle+.055*brace+.04*knee,.08*swing+.44*twist,0);
  tail.position.copy(tail.userData.rest);
  tail.position.x-=.082*twist;
  tail.position.z+=.026*reach;
  tail.rotation.x+=.29*seat;
  if(pose.fall){
    tail.rotation.y-=1.12*pose.fall;
    tail.rotation.x+=.83*pose.fall;
  }
  for(let i=0;i<2;i++){
    const s=i?1:-1,a=arms[i],leg=legs[i],strike=i?left+hook:right+slap;
    const ready=guard*(1-strike);
    const sweep=i?hook:slap;
    a.position.copy(a.userData.rest);
    a.rotation.set(-.82*ready-.19*strike-.12*knee+.19*s*swing+.33*brace+.45*tuck-(i?0:.68*wind),
      -s*(.51*ready+.72*strike+.6*sweep)+.17*brace,
      s*(.66*roar-.56*knee-.19*brace-.24*strike),'YXZ');
    if(knee){
      // Turn both forearms down onto the outside of the folded knees.
      point.set(.159*s,-.156,.187).normalize();
      axis.set(.099*s,-.252,-.105).normalize();
      a.quaternion.slerp(q.setFromUnitVectors(point,axis),knee);
    }
    if(pose.fall){
      a.rotation.x-=(i?.63:.27)*pose.fall;
      a.rotation.z+=s*(i?.75:.13)*pose.fall;
    }
    leg.position.copy(leg.userData.rest);
    a.rotation.z+=s*(-.48*seat-.37*crouch);
    leg.position.x+=s*.045*seat;
    leg.position.y-=.104*seat;
    leg.position.z+=-.049*seat+s*swing*stride+(i?0:-.074*scrape)+s*.037*knee;
    leg.position.y+=Math.max(0,s*lift)*.052+(i?0:.03*scrape);
    leg.rotation.set(.155*seat-.36*crouch-s*.176*swing+.09*scrape+.135*knee,0,0);
    if(m.id==='gauntlet'){
      const raiseArm=Math.max(raise,Math.max(0,heave*s));
      a.rotation.set(-1.03*raiseArm,-.22*s*raiseArm,s*.12*raiseArm,'YXZ');
      // Rotate the whole arm along the shortest swing. Leave the wrist
      // aligned with the forearm and avoid turning the knuckles inward.
      const weight=strike+plant;
      if(weight>0){
        point.set(.159*s,-.156,.187).normalize();
        axis.set(-s*(.04+.18*plant),-1,.04-.03*plant).normalize();
        axis.applyQuaternion(q.copy(root.quaternion).invert());
        axis.applyQuaternion(q.copy(trunk.quaternion).invert());
        a.quaternion.slerp(q.setFromUnitVectors(point,axis),weight);
      }
    }else if(m.fortress){
      const raised=raise,hit=plant+drive*strike;
      a.rotation.x+=-1.82*raised+.30*hit-.74*headbutt;
      a.rotation.z+=s*(.43*raised-.16*hit+.65*headbutt);
      a.rotation.y-=s*(.3*raised+.86*plant+.24*hit);
      leg.position.y+=marchFoot[i]*.088;
      leg.position.z+=marchFoot[i]*.05;
      leg.rotation.x-=.56*marchFoot[i]+.32*fell;
    }
    if(shuffle)placeFoot(leg,root,shuffle,s);
  }
  // A turn, stagger or step after a hit must not move the recoil to another
  // bone. Save the patch on the first impact sample and decay its rotation.
  const hit=pose.hit;
  if(hit&&hit.age<.245){
    if(!hit.anchor){
      mesh.parent.updateWorldMatrix(true,false);
      mesh.updateMatrixWorld(true);
      const {position,skinWeight,skinIndex}=mesh.geometry.attributes;
      let distance=Infinity;
      for(let i=0;i<position.count;i+=3){
        const d=mesh.getVertexPosition(i,point).distanceToSquared(hit.point);
        if(d<distance){
          distance=d;
          hit.anchor=mesh.skeleton.bones[skinIndex.getComponent(i,skinWeight.getX(i)>.5?0:1)];
        }
      }
    }
    const b=hit.anchor;
    const pulse=hit.force*Math.sin(58*hit.age+.82)*(1-hit.age/.245)**2;
    axis.set(hit.direction.z,.23,-hit.direction.x).normalize();
    b.quaternion.premultiply(q.setFromAxisAngle(axis,(b===trunk?.027:.081)*pulse));
  }
  // Seat the lowest toe on the floor. During a somersault use the actual
  // support point on the hard shell instead, including the large turret.
  mesh.parent.updateWorldMatrix(true,false);
  mesh.updateMatrixWorld(true);
  let low=Infinity;
  if(m.fortress&&!fold)low=supportHeight(mesh);
  else if(roll>0&&roll<tau||seat>0||crouch>0||fold>0){
    const n=mesh.geometry.attributes.position.count;
    for(let i=0;i<n;i++)low=Math.min(low,mesh.getVertexPosition(i,point).y);
  }else for(const i of floor)low=Math.min(low,mesh.getVertexPosition(i,point).y);
  root.position.y-=low;
  mesh.updateMatrixWorld(true);
  mesh.userData.deployment=aim;
  alignPorts(mesh,w,aim);
}
