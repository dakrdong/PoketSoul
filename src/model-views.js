// Orthographic registration of the skinned reference pose, in field pixels.
// These coordinates are attached to vertices, independent of the live camera.
import {Vector3} from 'three';
import {fieldPose} from './model-pose.js';

export const density=53, originX=72, originY=81;
export const gridSize=41, spacing=2, left=-40, bottom=-12;
export function referenceSkin(scene){
  const mesh=scene.getObjectByName('Pikachu'),pose=fieldPose(scene);
  const point=new Vector3();
  return (dir,pitch)=>pose(dir,pitch,1,()=>{
    scene.updateMatrixWorld(true);
    const xyz=new Float32Array(mesh.geometry.attributes.position.count*3);
    const a=dir*Math.PI/4,b=pitch*Math.PI/180;
    const c=Math.cos(a),s=Math.sin(a),up=Math.cos(b),down=Math.sin(b);
    for(let i=0;i<xyz.length;i+=3){
      const {x,y,z}=mesh.getVertexPosition(i/3,point).multiplyScalar(density);
      const d=z*c-x*s;
      xyz[i]=x*c+z*s;
      xyz[i+1]=y*up-d*down;
      xyz[i+2]=d*up+y*down;
    }
    return xyz;
  });
}

// Bilinear interpolation of a smooth displacement field. No colour or alpha
// lives in this grid. Only the original triangles can cover a screen pixel.
export function deform(xyz,grid,frame){
  const stride=gridSize*2;
  const out=xyz.slice();
  for(let i=0;i<xyz.length;i+=3){
    out[i]=xyz[i]*frame[0]+frame[2];
    out[i+1]=xyz[i+1]*frame[1]+frame[3];
    const u=Math.max(0,Math.min(gridSize-1.001,(out[i]-left)/spacing));
    const v=Math.max(0,Math.min(gridSize-1.001,(out[i+1]-bottom)/spacing));
    const x=Math.floor(u),y=Math.floor(v),fx=u-x,fy=v-y;
    for(let k=0;k<2;k++){
      const j=stride*y+2*x+k;
      out[i+k]+=(1-fy)*((1-fx)*grid[j]+fx*grid[j+2])+fy*((1-fx)*grid[j+stride]+fx*grid[j+stride+2]);
    }
  }
  return out;
}

const decode=text=>Uint8Array.from(atob(text),ch=>ch.charCodeAt(0));
export function projectView(xyz,{frame,offsets,visible}){
  const packed=new Int8Array(decode(offsets).buffer),mask=decode(visible);
  const art=deform(xyz,Float32Array.from(packed,v=>v/12),frame);
  const delta=new Float32Array(xyz.length/3*2);
  let floor=Infinity;
  for(let i=1;i<art.length;i+=3)floor=Math.min(floor,art[i]);
  for(let i=0,j=0;i<xyz.length;i+=3,j+=2){
    delta[j]=art[i]-xyz[i];
    delta[j+1]=art[i+1]-xyz[i+1]-floor;
    const id=i/3;
    art[i+2]=(mask[id>>3]>>(id&7))&1;
  }
  return {art,delta};
}

// At intermediate elevations the lowest vertex can switch from a toe
// to the opposite heel. Ground the actual pose after interpolation.
export function middleProfile(xyz,low,high){
  const delta=new Float32Array(low.length);
  let floor=Infinity;
  for(let i=0,j=0;i<xyz.length;i+=3,j+=2){
    delta[j]=(low[j]+high[j])*.5;
    delta[j+1]=(low[j+1]+high[j+1])*.5;
    floor=Math.min(floor,xyz[i+1]+delta[j+1]);
  }
  for(let j=1;j<delta.length;j+=2)delta[j]-=floor;
  return delta;
}
