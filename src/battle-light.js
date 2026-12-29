import {Vector3,Vector4} from 'three';
import {maxRadius} from './movement.js';

const slots=6;
export const brazierRadius=maxRadius+1.1;
const colors={
  giant:[.81,.072,1],lightning:[1,.51,.085],fever:[1,.45,.022],water:[.135,.6,1],guard:[.25,.86,1],
  parry:[1,.77,.32],wound:[1,.085,.026],heal:[.32,1,.56]
};

// Keep light origins in metres. Reuse the six strongest emitters across both
// character materials and the floor, without changing Three's light count.
export function battleLight(calm=false){
  const at=Array.from({length:slots},()=>new Vector4());
  const tint=at.map(()=>new Vector3());
  const weights=new Float32Array(slots);
  const uniforms={fireRadius:{value:brazierRadius},sources:{value:at},radiance:{value:tint},courtClock:{value:0}};
  function begin(t){
    uniforms.courtClock.value=t;
    weights.fill(0);
    for(const v of tint)v.setScalar(0);
  }
  function emit(p,type,power,radius){
    if(!p||!(power>.008)||!Number.isFinite(p.x+p.y+p.z+power+radius)||radius<=0)return;
    let i=0;
    for(let j=1;j<slots;j++)if(weights[j]<weights[i])i=j;
    if(power<=weights[i])return;
    weights[i]=power;
    tint[i].fromArray(colors[type]).multiplyScalar(power*(calm?.45:1));
    at[i].set(p.x,p.y,p.z,1/(radius*radius));
  }
  return {uniforms,begin,emit};
}

export const radianceGLSL=`
  uniform float courtClock,fireRadius;
  uniform vec4 sources[${slots}];
  uniform vec3 radiance[${slots}];
  vec3 courtLight(vec3 pos,vec3 normal){
    vec3 rgb=vec3(0.);
    for(int i=0;i<${slots};i++){
      vec3 toLight=sources[i].xyz-pos;
      float dd=dot(toLight,toLight);
      float fade=max(0.,1.-dd*sources[i].w);
      float facing=max(0.,dot(normal,toLight)*inversesqrt(dd+.018));
      rgb+=radiance[i]*fade*fade*(.24+.76*facing);
    }
    return rgb/(1.+rgb);
  }
  float fireLight(vec3 p){
    if(dot(p.xz,p.xz)<40.)return 0.;
    float a=floor((atan(p.x,p.z)+.055)*1.27323954+.5)*.78539816-.055;
    vec3 delta=vec3(sin(a)*fireRadius,1.57,cos(a)*fireRadius)-p;
    float k=max(0.,1.-dot(delta,delta)*.054);
    return k*k*(.81+.10*sin(courtClock*7.+a*8.)+.09*sin(13.*courtClock+a*4.));
  }`;
