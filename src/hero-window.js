import {Vector4} from 'three';

// Leave room for the ears and feet, then dither the outer 30% of the radius.
const outerRadius=1;

// Screen pixels, not UVs, keep the reveal round on portrait and wide views.
// Project the middle of the player with the actual lens shift and camera shake.
export function heroWindow(){
  return {uWindow:{value:new Vector4()},uCell:{value:1}};
}
export function projectWindow(uniforms,feet,camera,width,height){
  const p=uniforms.uWindow.value;
  p.set(feet.x,feet.y+.54,feet.z,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  const scale=.5/Math.max(.1,p.w);
  const ppm=height*camera.projectionMatrix.elements[5]*scale;
  p.set(width*(.5+p.x*scale),height*(.5+p.y*scale),ppm*outerRadius,.5+p.z*scale);
  uniforms.uCell.value=Math.max(1,Math.round(height/235));
}

// 4x4 ordered coverage. A stationary screen grid keeps the dots from
// sparkling as the window moves. The clear core and outer shell are solid.
export const windowGLSL=`
  uniform vec4 uWindow;
  uniform float uCell;
  float bayer2(vec2 p){return mod(2.*p.x+3.*p.y,4.);}
  bool clearDot(){
    float r=length(gl_FragCoord.xy-uWindow.xy)/uWindow.z;
    if(r<=.7)return true;
    if(r>=1.)return false;
    vec2 p=mod(floor(gl_FragCoord.xy/uCell),4.);
    float rank=4.*bayer2(mod(p,2.))+bayer2(floor(p*.5));
    return smoothstep(.7,1.,r)<(rank+.5)/16.;
  }`;
