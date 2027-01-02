import {Euler,MathUtils,Quaternion,Vector3} from 'three';
const {smoothstep:S}=MathUtils;
const {sin,cos,PI}=Math;
const pulse=(u,at,rise,decay)=>S(u,at-rise,at)*(1-S(u,at,at+decay));

// Work from the authored impact markers, including repeated fortress beats.
// A change here cannot move a simulation contact or open a parry window.
export function phrase(pose,meta,w){
  const at=meta?.impactPhase;
  pose.accent=true;
  pose.beat=at==null?0:pulse(pose.u,at,.145,.29);
  pose.load=at==null?0:pulse(pose.u,at-.158,.24,.153)*S(pose.u,0,.115);
  if(w?.active&&pose.group===w.clock.move.id){
    const {time,move}=w.clock;
    const mark=t=>{
      pose.beat=Math.max(pose.beat,pulse(time,t,.16,.28));
      pose.load=Math.max(pose.load,pulse(time,t-.18,.30,.18));
    };
    if(move.beats)for(const b of move.beats)mark(b.at);
    else if(move.id==='laser')mark(move.impact);
    else for(const m of move.markers??[])if(m.event==='burst')mark(m.at);
  }
}

// A flat deformation rig has no spine hierarchy. Turn the torso and shoulder
// mass around a shared pelvis, then let the crown trail the chest. Fade off
// moving joints near the floor so the original planted paw remains planted.
export function weightLayer(mesh,boss){
  const bones=mesh.skeleton.bones;
  const patches=mesh.skeleton.boneInverses.map((m,i)=>{
    const {x,y,z}=new Vector3().setFromMatrixPosition(m.clone().invert());
    const upper=S(y,boss?.14:.045,boss?.56:.32);
    const crown=S(y,boss?.63:.43,boss?.82:.63)*(boss?S(z,.09,.24):1);
    const arms=boss?S(Math.abs(x),.16,.32)*S(y,.19,.42):S(z,.03,.18)*(1-S(y,.33,.54));
    return {i,upper,crown,arms,side:Math.sign(x)};
  }).filter(p=>p.i&&p.upper>0);
  const socket=new Vector3(),shoulder=new Quaternion();
  const pivot=new Vector3(),euler=new Euler(0,0,0,'YXZ'),q=new Quaternion();
  return function act(pose,t){
    const {clip:c,u,beat,load,fall=0}=pose;
    const phase=2*PI*u,breath=sin(t*(boss?3.15:4.8));
    let pitch=0,twist=0,roll=0,drop=0,lag=0,spread=0,brace=0;
    if(c==='idle'||c==='tired'||c==='guardLoop'||c==='chargeLoop'){
      const strain=c==='tired'?1.65:1;
      pitch=-.021*breath*strain;roll=.014*sin(t*2.1);
      drop=-.005*strain*breath;lag=.016*sin(t*3.6-.8);
      spread=.017*breath;
      if(c==='chargeLoop'||c==='guardLoop'){
        pitch+=.068;drop+=.016+.003*sin(t*19);lag-=.06;
      }
    }else if(/^(walk|reverse|run|barrage_march|guardwalk|sideLeft|sideRight|crouchDown)$/.test(c)){
      const run=c==='run',drive=run?1.3:1;
      pitch=(run?.047:0)+.025*drive*cos(phase*2);
      twist=.043*sin(phase);roll=(boss?.042:.027)*sin(phase-.57);
      lag=-.023*drive*cos(phase*2-.74);spread=.03*sin(phase);
      drop=(boss?.009:.004)*(1-cos(phase*2));
    }else if(c==='hydro_pump'){
      const draw=S(u,.17,.44),blast=S(u,.45,.56),stop=1-S(u,.67,.95);
      const press=(.26*blast-.12*draw)*stop;
      pitch=press;lag=-.58*press;drop=.022*blast*stop;
      brace=blast*stop;spread=.115*draw*stop;roll=.014*blast*stop*sin(t*12);
    }else if(c==='stun'){
      const tired=S(u,0,.28)*(1-S(u,.70,1));
      pitch=tired*(.079+.036*breath)-.12*fall;
      twist=.16*fall+.046*tired;roll=-.094*tired+.15*fall;
      lag=.075*tired-.14*fall;spread=.36*fall-.09*tired;
    }else if(/^(hit|hitHard|down)$/.test(c)){
      const hit=pulse(u,.21,.21,.49);
      pitch=-.16*hit;roll=-.115*hit;lag=-.075*hit;spread=.24*hit;
    }else if(c==='drink'||c==='guard'||c==='charge'){
      pitch=(c==='drink'?-.09:.07)*sin(PI*u);lag=-pitch*.6;
    }else if(/^(shell_|screw|roll|boxing_roll|boxing_low_tail|boxing_spin_combo)/.test(c)){
      // Respect the rigid rolling axis. Add weight only on entry and exit.
      pitch=.072*pulse(u,.115,.115,.095)+.09*pulse(u,.887,.1,.113);
      if(!pitch)return;
    }else{
      const heavy=/^(heavy|power|hammer|surf|iron)/.test(c);
      const side=/^(atk2|heavy2|boxing_jab|parry|power2)/.test(c)?-1:1;
      const recoil=c.startsWith('water_');
      const force=(heavy?1.3:1)*(beat-load*.71);
      pitch=(recoil?-.106:.092)*force;lag=-.58*pitch;
      twist=(recoil?0:.108)*force*side;
      roll=-.049*side*force;drop=.018*load+.009*beat;
      spread=.068*load;
      // Keep the active impact silhouette at the authored reach.
      if(boss){
        const free=1-S(beat,.54,1);
        twist*=free;pitch*=free;roll*=free;lag*=free;drop*=free;
      }
    }
    pivot.set(0,boss?.36:.19,0);
    for(const {i,upper,crown,arms,side} of patches){
      const b=bones[i],s=upper*S(b.position.y,.025,boss?.24:.125);
      if(!s)continue;
      if(arms&&(brace||fall)){
        // Flex at the shoulder, not the hip. The lower arm trails during
        // flight and the far hand reaches out to arrest the roll.
        socket.set(side*.26,.58,.085);
        const amount=arms*upper;
        shoulder.setFromEuler(euler.set(-amount*(.51*brace+.43*fall),
          side*amount*.12*brace,side*amount*(.38*brace+(side<0?.16:.45)*fall),'YXZ'));
        b.position.sub(socket).applyQuaternion(shoulder).add(socket);
        b.quaternion.premultiply(shoulder);
      }
      euler.set(s*(pitch+crown*lag),s*twist*(1-.66*crown),
        s*(roll+side*spread*arms),'YXZ');
      q.setFromEuler(euler);
      b.position.sub(pivot).applyQuaternion(q).add(pivot);
      b.position.y-=s*drop;
      b.quaternion.premultiply(q);
    }
  };
}

// Use the animated skin as floor support. The simulation still owns the
// ballistic height. No per-frame mesh copies or edits to the packed model.
const support=new Vector3();
export function groundImpact(root,mesh,floor){
  root.updateMatrixWorld(true);
  const count=mesh.geometry.attributes.position.count;
  const stride=Math.max(1,Math.floor(count/2400));
  let low=Infinity;
  for(let i=0;i<count;i+=stride){
    mesh.getVertexPosition(i,support).applyMatrix4(mesh.matrixWorld);
    low=Math.min(low,support.y);
  }
  root.position.y+=floor-low;
}

export function landHero(root,mesh,yaw,pose){
  const down=pose.clip==='down',u=pose.fallTime??pose.u;
  const land=down?.52:.69;
  const roll=down?S(u,.03,land)*(1-S(u,.68,.96)):pulse(u,.50,.46,.47);
  const bounce=pulse(u,land+.082,.082,.109);
  const push=pulse(u,.84,.138,.16);
  // At contact the down clip is already on its side. Finish the airborne
  // twist before landing, or the low corner of the tail props up the body.
  const bank=down?-.39*pulse(u,.27,.24,.22)+.085*roll:-.34*roll;
  root.rotation.set(-.14*sin(PI*roll)+.105*push,yaw,bank+.034*bounce+.061*push,'YXZ');
  if(roll||push)groundImpact(root,mesh,root.position.y+.045*bounce);
}
