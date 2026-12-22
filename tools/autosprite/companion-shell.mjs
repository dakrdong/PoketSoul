// All coordinates are model dots. +Y is up, +Z is forward. Construct the
// right arm in the moving shoulder frame so it can cross the centre line.
import {Vector3,Quaternion,Euler} from 'three';
const rad=Math.PI/180;
const ease=(v,a,b)=>{
  const t=Math.max(0,Math.min(1,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
const v=(...args)=>new Vector3(...args);
const rotate=(x,y,z)=>new Quaternion().setFromEuler(new Euler(x*rad,y*rad,z*rad,'YXZ'));
const shoulder=v(-49,107,30),hand=v(-75,82,68);
const axis=hand.clone().sub(shoulder),length=axis.length();
axis.normalize();
const centre=v(0,89,-7),hip=v(0,55,0);
const round=p=>p.toArray().map(x=>Math.round(x*10)/10);

// Two equal links, pivoted about the rest mesh's shoulder and elbow.
// Project the proposed fist onto the reachable sphere before bending.
function solveArm(socket,goal,pole){
  const line=goal.clone().sub(socket);
  const span=Math.min(length,line.length());
  line.normalize();
  goal.copy(socket).addScaledVector(line,span);
  pole.addScaledVector(line,-pole.dot(line)).normalize();
  return socket.clone().lerp(goal,.5)
    .addScaledVector(pole,Math.sqrt(length*length-span*span)/2);
}

export function shellPose(parts,frame,tier){
  const {stance=[0,0,0,0,0,-75,82,68,0],roll=0,tip=0,yaw=0,tuck=0,feet=tuck,
    kick=0,rocket=0,spin=0,knee=0,spread=0,brace,box}=frame;
  const [,bend,lean,twist,bank,x,y,z,reach]=stance;
  const chest=rotate(lean*(1-.28*knee),twist,bank*(1-.20*knee)),look=rotate(-lean*.68-[15,0,-7,-28][tier]*(1-tuck),-twist*.62,-bank*.42);
  if(brace)look.setFromEuler(new Euler((brace.nod-lean)*rad,0,0));
  // Fold the tail under the lower rim before rotating back. Otherwise its
  // tip, rather than the shell, becomes the ground pivot for the entire fall.
  const foldTail=frame.iron||box?tuck:frame.at<1930?ease(frame.at,1120,1340):tuck;
  const attitude=rotate(tip,yaw,roll);
  const shift=v(0,-bend+5*knee,0);
  const swing=frame.drive?ease(frame.at,5570,5710)*(1-ease(frame.at,5750,5830)):0;
  if(box){
    shift.z=-10*ease(lean,15,31)-6*knee;
    if(box.crouch){
      shift.z-=23*box.crouch;
      look.premultiply(rotate(5*box.crouch,0,0));
    }
    if(knee)look.slerp(rotate(23,-twist*.4,0),knee);
    if(box.fold)look.slerp(rotate(28,0,0),box.fold);
  }else if(frame.iron){
    shift.z=frame.iron.rock;
  }else if(brace){
    shift.z=brace.rock;
  }else if(frame.drive){
    // The chest rides over the folding hips; the rear rim stays clear of
    // the ground. Lead with the shoulder, then let the pelvis catch up.
    shift.y+=17*knee*knee;
    shift.z+=11*swing-17*knee*knee;
  }else{
    // Sit the hips back as the shoulder cuts across the front foot.
    shift.z-=17*ease(frame.at,840,1000)*(1-ease(frame.at,1120,1250));
  }
  const torso=p=>p.sub(hip).applyQuaternion(chest).add(hip).add(shift);
  const socket=torso(shoulder.clone());
  const goal=v(x,y,z);
  // The diving hand leads the body. Solve from its intended position after
  // pitching the shell so the fist does not swing back under the stomach.
  const inverse=attitude.clone().invert();
  if(frame.drive)goal.sub(centre).applyQuaternion(inverse).add(centre);
  // Both segments share the elbow. Fold it back past the dropping shoulder
  // while keeping the knuckles in a constant orientation against the ground.
  const pole=brace?v(-1,.2,-1):frame.drive?v(-1,-.45,-.45).lerp(v(-.65,.42,-1),ease(frame.at,5520,5670)).applyQuaternion(inverse)
    :v(-1,-.8,-.55).lerp(v(-.7,.3,1),ease(frame.at,800,1000));
  function armLinks(origin,target,bend){
    const elbow=solveArm(origin,target,bend);
    return {elbow,upperTurn:new Quaternion().setFromUnitVectors(axis,elbow.clone().sub(origin).normalize()),
      lowerTurn:new Quaternion().setFromUnitVectors(axis,target.clone().sub(elbow).normalize())};
  }
  // Solve in the unturned chest space for boxing. Mirror only the local
  // arm, then rotate each shoulder and fist with the same rigid trunk.
  const lead=box&&v(-box.left[0],box.left[1],box.left[2]);
  const levelGuard=box?.punch!=null||box?.guard;
  if(levelGuard){
    const unturn=chest.clone().invert();
    const toChest=p=>p.sub(shift).sub(hip).applyQuaternion(unturn).add(hip);
    toChest(goal);
    lead.x*=-1;
    toChest(lead);
    lead.x*=-1;
  }
  const right=box?armLinks(shoulder,goal,v(-1,-1,-.4)):armLinks(socket,goal,pole);
  // Protract the lead shoulder around the chest, keeping both arm links
  // their original length. Folding the elbow down brings the glove back.
  const u=box?.punch??0;
  const leadSocket=shoulder.clone().add(v(6*u,1*u,14*u));
  const left=box?armLinks(leadSocket,lead,levelGuard?v(-.32,-1,0):v(-1,-1,-.4)):right;
  const tailBase=v(0,27,-47),tailLift=rotate(38*(box?.lash??0),0,0);
  const offSocket=v(-shoulder.x,shoulder.y,shoulder.z),counter=rotate(reach*.48,reach*.71,0);
  const plant=frame.drive?ease(frame.at,5670,5750)*(1-ease(frame.at,6170,6370)):0;
  const wristTurn=inverse.multiply(new Quaternion().setFromUnitVectors(axis,v(.08,-.8,.6).normalize()));
  const clench=box?ease(frame.at,0,310)*(1-ease(frame.at,3370,4120)):frame.drive?ease(frame.at,5300,5440)*(1-ease(frame.at,6170,6550)):0;
  const barrelOrigin=v(58,132,0),muzzle=v(79.5,156.5,24);
  const bore=muzzle.clone().sub(barrelOrigin).normalize();
  const ports=[-1,1].map(side=>{
    // Cant the two nozzles in opposite tangential directions to drive
    // the shell, then turn both outlets down for the inverted ascent.
    const aim=v(.74,side*.64,.16).normalize().lerp(v(.12,.993,-.01),rocket).normalize();
    const turn=new Quaternion().setFromUnitVectors(bore,aim).slerp(new Quaternion(),1-Math.max(spin,rocket));
    if(brace){
      const target=v(brace.splay,-(brace.plunge??.19),1).normalize().applyQuaternion(chest.clone().invert());
      turn.setFromUnitVectors(bore,target).slerp(new Quaternion(),1-brace.deploy);
    }
    // Clear the high backswing of the right elbow.
    if(frame.drive&&side<0){
      const lift=ease(frame.at,5300,5400)*(1-ease(frame.at,5460,5610));
      turn.premultiply(rotate(-62*lift,0,0));
    }
    if(box?.crouch)turn.premultiply(rotate(-38*box.crouch,0,0));
    const barrel=p=>{
      p.x*=side;
      p.sub(barrelOrigin).applyQuaternion(turn).add(barrelOrigin);
      if(box?.fold)p.addScaledVector(bore,-36*box.fold);
      p.x*=side;
      return p;
    };
    return {barrel,tip:barrel(v(side*muzzle.x,muzzle.y,muzzle.z)),axis:barrel(v(side*58,132,0))};
  });
  const push=rotate(43*kick,0,0),ankle=v(0,46,7);
  const face=v(0,137,45);
  const p=v(),a=v(),b=v(),local=v(),normal=v(),hidden=v(),knuckles=v();
  const glove=v();
  let gloveCount=0,floor=Infinity;
  const out=parts.map(part=>{
    const {xyz:src,weights, n:norm}=part,xyz=new Float32Array(src.length),n=new Float32Array(src.length);
    for(let i=0,k=0;i<src.length;i+=3,k+=4){
      p.fromArray(src,i);
      normal.fromArray(norm,i);
      const X=p.x,Y=p.y,Z=p.z,abs=Math.abs(X),side=X<0?-1:1;
      const {tex,st}=part;
      const uv=4*(Math.floor(st[k/2]*tex.width)+tex.width*Math.floor(st[k/2+1]*tex.height));
      const blue=ease(tex.data[uv+2]-tex.data[uv]||0,6,29);
      const head=weights[k],leg=weights[k+2],tail=weights[k+3];
      const arm=ease(abs,38,54)*ease(Y,130,111)*ease(Y,54,69)*ease(Z,11,36);
      const tube=ease(Y,123,143)*ease(abs,41,61)*ease(Z,-20,5);
      // Rotate the shell as one rigid piece. Only the hips blend into
      // the folded legs, which follow the planted arm a beat later.
      const upper=1-Math.max(leg,tail);
      if(head){
        a.copy(p).sub(face).applyQuaternion(look).add(face);
        if(box?.crouch){a.y-=9*box.crouch;a.z-=11*box.crouch;}
        p.lerp(a,head);
      }
      if(tube)p.lerp(ports[side>0?1:0].barrel(a.copy(p)),tube);
      if(arm&&side>0&&reach){
        p.lerp(a.copy(p).sub(offSocket).applyQuaternion(counter).add(offSocket),arm);
        normal.lerp(b.copy(normal).applyQuaternion(counter),arm);
      }
      p.lerp(torso(a.copy(p)),upper);
      normal.lerp(b.copy(normal).applyQuaternion(chest),upper);
      if(arm&&(side<0||brace||box)&&frame.stance){
        const {elbow,upperTurn,lowerTurn}=side>0?left:right;
        local.set(-abs,Y,Z).sub(shoulder);
        const along=local.dot(axis);
        const fist=clench*ease(along,34,47);
        if(clench){
          // Curl the tips of the claws into the palm.
          const wrist=clench*ease(along,23,35)*(1-ease(along,35,44));
          const curl=clench*ease(along,53,68);
          local.addScaledVector(axis,-along).multiplyScalar(1+.46*fist-.10*wrist-.39*curl);
          if(plant)knuckles.copy(local).addScaledVector(axis,along-length-7*curl).applyQuaternion(wristTurn).add(goal);
          local.addScaledVector(axis,along-7*curl);
        }
        local.addScaledVector(axis,-length/2);
        b.copy(local).applyQuaternion(lowerTurn);
        const mix=ease(along,length*.32,length*.68);
        local.applyQuaternion(upperTurn).lerp(b,mix).add(elbow);
        if(plant)local.lerp(knuckles,plant*fist);
        a.fromArray(norm,i).applyQuaternion(lowerTurn);
        b.fromArray(norm,i).applyQuaternion(upperTurn).lerp(a,mix);
        if(plant)b.lerp(a.fromArray(norm,i).applyQuaternion(wristTurn),plant*fist);
        b.normalize();
        if(side>0){
          local.x=-local.x;
          b.fromArray(norm,i);
          b.x=-b.x;
          a.copy(b).applyQuaternion(lowerTurn);
          b.applyQuaternion(upperTurn).lerp(a,mix).normalize();
          b.x=-b.x;
        }
        if(box){
          torso(local);
          b.applyQuaternion(chest);
        }
        p.lerp(local,arm);
        normal.lerp(b,arm);
      }
      const lower=ease(Y,61,48)*ease(abs,14,27)*ease(Z,-37,-17);
      const limb=Math.max(leg,lower*Math.max(blue,ease(Y,45,21)));
      if(limb){
        const sole=ease(Y,49,12)*leg;
        const joint=ease(Y,12,33)*leg;
        p.z+=sole*(side>0?37:-31)*knee+joint*bend*(side>0?.4+.52*knee:.44);
        p.x+=side*sole*(knee*10+spread*17);
        p.y+=joint*(side>0?knee*11:-knee*21);
        if(box?.crouch){
          const flex=box.crouch*joint;
          p.x+=side*flex*3;
          p.z+=flex*8;
          p.y+=flex*4;
        }
        const step=frame.iron?.step??box?.step;
        if(step){
          const foot=side>0?2:0;
          p.z+=sole*step[foot];
          p.y+=sole*step[foot+1];
        }
        if(box&&!step)p.z+=sole*8*spread*(side>0?1:-1)/.28;
        if(!brace&&!frame.iron&&!box)p.y+=sole*spread*6;
        p.y+=sole*swing*13;
        if(kick){
          a.copy(p).sub(ankle).applyQuaternion(push).add(ankle);
          a.z-=kick*12;
          a.y-=kick*5;
          p.lerp(a,limb);
        }
      }
      if(tail)p.z+=tail*22*knee;
      if(box?.crouch&&tail){
        p.y+=tail*box.crouch*(10-5*ease(Z,-50,-80));
        p.z-=tail*box.crouch*13;
      }
      if(box?.lash&&tail){
        p.lerp(a.copy(p).sub(tailBase).applyQuaternion(tailLift).add(tailBase),tail);
        normal.lerp(b.copy(normal).applyQuaternion(tailLift),tail);
      }
      // Draw head, shoulders, feet and tail into the recesses of the
      // existing carapace. Keep the chest plate and the cannon bases rigid.
      const skull=ease(Y,107,126)*ease(abs,43,30)*ease(Z,3,29);
      const claw=ease(abs,37,51)*ease(Y,128,110)*ease(Y,53,67)*ease(Z,7,30);
      const stump=blue*ease(Y,57,71)*ease(Y,132,118)*ease(abs,33,46)*ease(Z,8,18);
      const rump=ease(Y,50,30)*ease(abs,36,24)*ease(Z,-22,-35);
      if(tuck){
        p.lerp(hidden.set(0,102,12),tuck*skull);
        p.lerp(hidden.set(side*26,96,8),tuck*Math.max(claw,stump));
      }
      if(foldTail)p.lerp(hidden.set(0,59,-14),foldTail*Math.max(tail,rump));
      if(feet)p.lerp(hidden.set(side*24,63,4),feet*limb);
      const r=Math.hypot(p.x,p.z);
      if(!frame.stance&&r>110){const q=(110+12*Math.tanh((r-110)/12))/r;p.x*=q;p.z*=q;}
      p.sub(centre).applyQuaternion(attitude).add(centre);
      // A clenched paw rotates around the wrist as the elbow straightens.
      // Use the drawn knuckles rather than the wrist for the hit trail.
      if(levelGuard&&X>54&&Y>60&&Y<87&&Z>49&&
        (X-49)*26-(Y-107)*25+(Z-30)*38>47*length){
        glove.add(p);
        gloveCount++;
      }
      const edge=Math.hypot(p.x,p.z);
      if(!frame.stance&&edge>117){
        const scale=(117+7*Math.tanh((edge-117)/7))/edge;
        p.x*=scale;
        p.z*=scale;
      }
      normal.applyQuaternion(attitude).normalize().toArray(n,i);
      p.toArray(xyz,i);
      floor=Math.min(floor,p.y);
    }
    return {...part,xyz,n};
  });
  for(const {xyz} of out)for(let i=1;i<xyz.length;i+=3)xyz[i]-=floor;
  const place=p=>{
    p.sub(centre).applyQuaternion(attitude).add(centre);
    p.y-=floor;
    return round(p);
  };
  out.tips=[...ports.map(o=>place(torso(o.tip))),...ports.map(o=>place(torso(o.axis))),place(box?torso(goal):goal)];
  if(box){
    lead.x*=-1;
    if(gloveCount){glove.divideScalar(gloveCount);glove.y-=floor;}
    out.tips.push(gloveCount?round(glove):place(torso(lead)),place(socket),
      place(v(0,16,-90).sub(tailBase).applyQuaternion(tailLift).add(tailBase)),
      place(v(-38,10,30+(box.step?.[0]??0))));
  }
  if(brace)out.tips.push(place(torso(v(0,134,89).sub(face).applyQuaternion(look).add(face))));
  if(frame.iron)out.tips.push(place(torso(v(0,88,-63))));
  return out;
}
