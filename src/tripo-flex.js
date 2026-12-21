// Shared by the glTF exporter and post-animation foot placement.
import {MathUtils,Quaternion,Vector3} from 'three';

const smooth=MathUtils.smoothstep;
const down=new Vector3(0,-1,0),dir=new Vector3(),femur=new Vector3(),turn=new Quaternion();
const bend=degrees=>1-Math.cos(degrees*Math.PI/180);

export function limbFlex(out,side,units,fore,arc,paw,shin,reach=false){
  // The bisector ring's local frame separates closing forwards on all
  // fours from folding across the body in a strike.
  dir.copy(down).applyQuaternion(fore.quaternion);
  const angle=1+dir.y;
  dir.sub(down).applyQuaternion(turn.copy(fore.quaternion).multiply(arc.quaternion).invert());
  const medial=(side==='L'?-1:1)*dir.x/Math.max(.001,Math.hypot(dir.x,dir.z));
  const across=smooth(medial,.25,.96);
  out['Elbow'+side]=smooth(angle,bend(19),bend(85))*(1-across);
  out['ElbowIn'+side]=smooth(angle,bend(44),bend(85))*across;

  // Release the crease when the open paw hangs at its steep idle angle.
  // A sideways reach can pass through the same angle with a loaded paw.
  // Keep the authored release and only measure the extra flexion there.
  const wrist=1+dir.copy(down).applyQuaternion(paw.quaternion).y;
  const load=smooth(1-paw.scale.y,0,.09);
  const closed=reach?1:1-smooth(wrist,bend(61),bend(69));
  out['Wrist'+side]=smooth(wrist,bend(18),bend(58))*closed*(.75+.25*load);

  // Near full tuck the knee passes almost through the hip. Gradually
  // borrow the thigh's stable down axis before the short vector flips.
  femur.copy(shin.position).multiplyScalar(units);
  femur.y-=8*(1-smooth(femur.length(),0,11));
  const lower=dir.copy(down).applyQuaternion(shin.quaternion);
  out['Knee'+side]=smooth(1-femur.normalize().dot(lower),bend(20),bend(95));
}

export function liveFlex(mesh,units){
  const bones=mesh.skeleton;
  const chains=['L','R'].map(side=>[side,...['Fore','ForeArc','PawF','Shin'].map(n=>bones.getBoneByName(n+side))]);
  const weights=mesh.morphTargetInfluences,indices=mesh.morphTargetDictionary;
  const saved=[],before={},after={};
  function measure(out){
    for(const [side,fore,arc,paw,shin] of chains)limbFlex(out,side,units,fore,arc,paw,shin,true);
  }
  measure(before);
  const names=Object.keys(before);
  let active=false;
  return {
    capture(){
      // Retain the mixer's eased weights. Only add the change in bend
      // caused by reaching a pad or adjusting the stance during guard.
      measure(before);
      for(const k of names)saved[indices[k]]=weights[indices[k]];
      active=true;
    },
    apply(){
      if(!active)return;
      measure(after);
      for(const k of names){
        const i=indices[k];
        weights[i]=MathUtils.clamp(saved[i]+(after[k]-before[k]),0,1);
      }
      for(const [side] of chains){
        const a=indices['Elbow'+side],b=indices['ElbowIn'+side];
        const sum=weights[a]+weights[b];
        if(sum>1){weights[a]/=sum;weights[b]/=sum}
      }
    },
    restore(){
      if(!active)return;
      // The mixer may skip unchanged tracks on the next render.
      for(const k of names)weights[indices[k]]=saved[indices[k]];
      active=false;
    }
  };
}
