import {strikePose} from './companion-strike.mjs';
// Skinning weights for the unrigged Tripo mesh, in normalized model dots.
// Keep both cannons and the whole carapace rigidly attached to the torso.
const soft=(v,a,b)=>{
  const t=Math.min(1,Math.max(0,(v-a)/(b-a)));
  return t*t*(3-2*t);
};
const rad=Math.PI/180;
export function rig(parts){
  return parts.map(part=>{
    const {xyz:p,st,tex}=part;
    const weights=new Float32Array(4*p.length/3);
    for(let i=0;i<p.length/3;i++){
      const x=Math.abs(p[3*i]),y=p[3*i+1],z=p[3*i+2];
      const j=4*(Math.floor(st[i*2]*tex.width)+tex.width*Math.floor(st[i*2+1]*tex.height));
      const skin=soft(tex.data[j+2]-tex.data[j],6,37);
      const head=soft(x,41,28)*soft(y,105,127)*soft(z,10,33);
      const arm=soft(y,56,68)*soft(y,133,113)*soft(x,36,51)*soft(z,8,31);
      const thigh=Math.max(soft(x,14,33)*soft(y,63,31)*soft(z,-27,-10),soft(y,33,13)*soft(x,5,15)*soft(z,-42,-25));
      const tail=soft(y,39,17)*soft(x,30,10)*soft(z,-18,-49);
      weights.set([head,arm*(1-soft(y,90,120)*(1-skin)*.55),thigh,tail],4*i);
    }
    return {...part,weights};
  });
}
// Pitch compensation keeps eyes above the muzzle in a tiny overhead cel.
// Raw captures always use the untouched standing pose.
export function pose(parts,{look=0,pitch=0,gait=0,bash=null,march=null}={}){
  if(bash)return strikePose(parts,bash,pitch);
  const nod=[-15,0,7,28][pitch]*rad;
  const sn=Math.sin(nod),cn=Math.cos(nod),sy=Math.sin(look*rad),cy=Math.cos(look*rad);
  const phase=march?Math.PI*march.phase:gait?Math.PI*(gait-1)/8:0;
  const stride=march?(march.right-march.left)/47:gait?Math.cos(phase):0;
  const bob=(march?3.2:2.2)*Math.sin(phase)**2;
  const sway=(march?5:3.5)*Math.sin(phase);
  const roll=rad*(-sway*.52),lean=rad*(stride*1.4);
  const turn=rad*(stride*4);
  const cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(lean),sp=Math.sin(lean),ct=Math.cos(turn),st=Math.sin(turn);
  return parts.map(part=>{
    const {xyz:p,weights:w}=part,xyz=new Float32Array(p.length);
    for(let i=0;i<p.length/3;i++){
      let x=p[i*3],y=p[i*3+1],z=p[i*3+2];
      const side=x<0?-1:1,j=4*i,head=w[j],arm=w[j+1],leg=w[j+2],tail=w[j+3];
      if(head){
        const h=y-143,f=z-49;
        const front=f*cn-h*sn+5;
        x+=head*((cy-1)*x+sy*front);
        y+=head*((cn-1)*h+sn*f);
        z+=head*(cy*front-sy*p[3*i]-5-f);
      }
      if(arm){
        const reach=soft(y,120,69)*arm;
        // At high elevation the outstretched hand projects onto the
        // planted toes. Bend the forearm back around the elbow, retaining
        // the silhouette of both claws, instead of lowering the camera.
        const tuck=[0,0,.26,1][pitch]*arm;
        z-=tuck*11;
        x+=side*tuck*7;
        y+=tuck*9;
        z-=reach*(side*stride*12+7);
        y+=reach*(4-side*stride*6);
        x+=reach*side*(Math.abs(stride)*2);
      }
      if(tail)x+=tail*stride*5;
      // One rigid shoulder line drives the rim and both cannons. Fade
      // into the pelvis above the hip crease, preserving the planted sole.
      const upper=soft(y,37,100);
      const h=y-55;
      const u=x*ct-z*st,v=x*st+z*ct;
      const rollY=h*cr-u*sr;
      x+=upper*(u*cr+h*sr-x);
      y+=upper*(rollY*cp-v*sp-h);
      z+=upper*(v*cp+rollY*sp-z);
      const grounded=Math.max(leg*soft(y,56,18),soft(y,19,7));
      x+=sway*(1-grounded);
      y+=bob*(1-grounded);
      if(leg){
        const forward=march?(side>0?march.right:march.left):side*23.5*Math.asin(.96*stride)/Math.asin(.96);
        const lift=Math.max(0,-side*Math.sin(phase))**1.5*(march?11:8);
        z+=forward*grounded;
        y+=lift*leg*soft(y,55,29);
        z+=leg*soft(y,15,34)*lift*.47;
      }
      xyz[3*i]=x;xyz[3*i+1]=y;xyz[3*i+2]=z;
    }
    return {...part,xyz};
  });
}
