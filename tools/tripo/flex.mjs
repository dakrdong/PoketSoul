// Pose-space corrections for the round limb sections made by skin.mjs.
// Distances are in sculpt units. No joint, socket or contact pad moves.
import {MathUtils,Quaternion,Vector3} from 'three';
import {limbFlex} from '../../src/tripo-flex.js';

const smooth=MathUtils.smoothstep;
const down=new Vector3(0,-1,0);
const bump=(x,r)=>Math.exp(-((x/r)**2));

export function poseFlex(frame,units){
  const out={};
  for(const side of ['L','R']){
    const joint=name=>{
      const {r,t,s}=frame.get(name+side);
      return {quaternion:new Quaternion().fromArray(r),position:new Vector3().fromArray(t),scale:new Vector3().fromArray(s)};
    };
    limbFlex(out,side,units,joint('Fore'),joint('ForeArc'),joint('PawF'),joint('Shin'));
  }
  return out;
}

function arm(p,sign,dx,dz,wrist){
  const radial=new Vector3(p.x-22*sign,0,p.z).normalize();
  const f=radial.x*dx+radial.z*dz;
  const inner=Math.max(0,f)**2,outer=Math.max(0,-f)**2;
  const side=1-f*f;
  // Make a soft valley only on the closing side. Round the stretched
  // outside and carry displaced volume around to the sides of the joint.
  if(wrist){
    const h=p.y-30;
    const fade=smooth(h,-1.4,0)*(1-smooth(h,7,11));
    const d=radial.multiplyScalar(.45*side*bump(h-4,3.5)+.43*outer*bump(h-3,3.5));
    d.y+=inner*(.2*bump(h-3.5,2.5)-.32*bump(h,1.9));
    d.z+=inner*(.28*bump(h-3,2.3)-.49*bump(h,2.8));
    d.x*=smooth(h,0,3);
    return d.multiplyScalar(fade);
  }
  const h=p.y-45,fade=smooth(p.y,34,41)*(1-smooth(p.y,53,59));
  const crease=.16*bump(h,3.3),roll=.28*bump(Math.abs(h)-5,3.9);
  const spread=.9*bump(h,7.4);
  const d=radial.multiplyScalar(inner*(.55*roll-crease)+outer*roll+side*spread);
  // Ease the elbow point towards the inside over several rings so that
  // a sharp corner doesn't simply move one ring along the forearm.
  const ease=1.13*bump(h,4.8)*(1-smooth(f,.1,.96));
  d.x+=ease*dx;d.z+=ease*dz;
  return d.multiplyScalar(fade);
}

function haunch(p,sign){
  const x=(p.x-sign*23)/16.45,z=p.z/21.4;
  // Keep the rear contact patch fixed as the roll comes off the back.
  const support=smooth(-z,.68,.93)*smooth(p.y,21,27);
  const low=smooth(p.y,11,18)*(1-smooth(p.y,26,36))*(1-support);
  // Roll the lower thigh forward above the shin. Leave the hip, outside
  // waist line and the pole over the ankle anchored.
  const crease=bump(p.y-19,5)*smooth(-z,0,.76);
  const round=bump(p.y-23,9)*smooth(z,-.4,.6);
  return new Vector3(.86*x*bump(p.y-20,6),.7*crease-.65*round,
    1.07*crease+1.65*round-.37*bump(p.y-26,6)*smooth(-z,.12,.86)).multiplyScalar(low);
}

export function jointFolds({pos,normal,ids},names,units){
  const result=[];
  for(const side of ['L','R']){
    const sign=side==='L'?1:-1;
    const fore=[],rear=[];
    for(let i=0;i<pos.length/3;i++){
      const name=names[ids[4*i]];
      if(!name.endsWith(side))continue;
      if(/^(Arm|Fore)/.test(name))fore.push(i);
      if(name==='Thigh'+side)rear.push(i);
    }
    function add(name,vertices,warp){
      const indices=[],delta=[],normals=[];
      for(const i of vertices){
        const p=new Vector3().fromArray(pos,3*i).multiplyScalar(units);
        const d=warp(p);
        if(d.lengthSq()<1e-10)continue;
        // Transport the tangent plane through the same local deformation
        // so that light rolls over the fold instead of drawing a seam.
        const n=new Vector3().fromArray(normal,3*i).normalize();
        const a=new Vector3().crossVectors(n,Math.abs(n.y)<.9?down:new Vector3(1,0,0)).normalize();
        const b=new Vector3().crossVectors(n,a);
        function tangent(t){
          const before=warp(p.clone().addScaledVector(t,-.05));
          const after=warp(p.clone().addScaledVector(t,.05));
          return t.addScaledVector(after.sub(before),10);
        }
        const dn=tangent(a).cross(tangent(b)).normalize().sub(n);
        indices.push(i);
        delta.push(...d.divideScalar(units).toArray());
        normals.push(...dn.toArray());
      }
      result.push({name:name+side,indices:Uint32Array.from(indices),
        delta:Float32Array.from(delta),normals:Float32Array.from(normals)});
    }
    add('Elbow',fore,p=>arm(p,sign,-sign*.24,.97,false));
    add('ElbowIn',fore,p=>arm(p,sign,-sign*.99,.14,false));
    add('Wrist',fore,p=>arm(p,sign,sign*.32,-.947,true));
    add('Knee',rear,p=>haunch(p,sign));
  }
  return result;
}
