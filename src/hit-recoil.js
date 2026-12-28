import {MathUtils,Quaternion,Vector3} from 'three';
const q=new Quaternion(),xAxis=new Vector3(1,0,0),pivot=new Vector3(),smooth=MathUtils.smoothstep;

// Pick the closest *posed* patch. World-space impacts near a claw should
// not kick the belly, even in the middle of a turn or a follow-through.
export function recoilPatches(bones,hit){
  if(!hit||hit.age>=.245)return;
  const {point,age,force}=hit;
  let nearest=1,best=Infinity;
  for(let i=1;!hit.anchor&&i<bones.length;i++){
    const d=point.distanceToSquared(bones[i].position);
    if(d<best){nearest=i;best=d;}
  }
  hit.anchor??=bones[nearest];
  pivot.copy(hit.anchor.position);
  const a=(1-age/.245)**2*force;
  const pulse=Math.sin(58*age+.73)*a;
  for(let i=1;i<bones.length;i++){
    const b=bones[i],d=b.position.distanceTo(pivot);
    const f=(1-smooth(d,.02,.29))*smooth(b.position.y,.012,.105);
    if(!f)continue;
    b.position.addScaledVector(hit.direction,.032*pulse*f);
    b.position.y+=.012*a*f*Math.sin(age*108);
    b.quaternion.premultiply(q.setFromAxisAngle(xAxis,.077*pulse*f));
  }
}
