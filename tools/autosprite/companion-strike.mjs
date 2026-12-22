// Feet stay in ground space. The shell, cannons and both shoulder sockets
// share one hip transform. The arm swings about its own socket in world space.
const rad=Math.PI/180;
function smooth(x,a,b){
  const v=Math.min(1,Math.max(0,(x-a)/(b-a)));
  return v*v*(3-2*v);
}
export function strikePose(parts,b,tier){
  const slam=b.lift!=null;
  const load=slam?1:b.elbow/80;
  const turn=b.twist*rad*.9,roll=b.roll*rad*.68,lean=b.pitch*rad*.84;
  const ct=Math.cos(turn),st=Math.sin(turn),cr=Math.cos(roll),sr=Math.sin(roll),cp=Math.cos(lean),sp=Math.sin(lean);
  function body(x,y,z){
    const u=x*ct+z*st,v=z*ct-x*st,h=y-55;
    const q=h*cr+u*sr;
    return [u*cr-h*sr,55+q*cp-v*sp-b.crouch,q*sp+v*cp+b.pelvis];
  }
  const socket=body(-54,106,34);
  const drive=b.drive*.8;
  const rise=slam?smooth(b.lift,0,132):0;
  const pull=slam?smooth(b.at,400,1050):0;
  const swing=rad*(slam?(56-b.lift)*(1-pull):load*65);
  const ca=Math.cos(swing),sa=Math.sin(swing);
  const nod=rad*([-15,0,7,28][tier]+b.pitch*.42);
  const cn=Math.cos(nod),sn=Math.sin(nod);
  const look=-turn*.7,cy=Math.cos(look),sy=Math.sin(look);
  const contact=slam?smooth(b.pitch,18,44):0;
  const fold=slam?Math.max(0,1-(b.at+1650)/290):load;
  const fist=[0,0,0];
  let samples=0;
  const result=parts.map(part=>{
    const {xyz:p,weights:w}=part,xyz=new Float32Array(p.length);
    let floor=Infinity;
    const glove=[];
    for(let i=0,j=0;i<p.length;i+=3,j+=4){
      const x=p[i],y=p[i+1],z=p[i+2],head=w[j],leg=w[j+2];
      const left=x>0;
      const rooted=Math.max(leg*smooth(y,56,18),smooth(y,19,7));
      const upper=smooth(y,33,94);
      let a=x,c=y,d=z;
      const barrel=smooth(y,121,141)*smooth(Math.abs(x),39,60)*smooth(z,-22,1);
      const recoil=barrel*Math.max(fold,contact);
      d-=recoil*33;
      a-=Math.sign(x)*recoil*7;
      if(head){
        const v=z-43,h=y-136;
        const front=v*cn-h*sn;
        a+=head*(x*(cy-1)+sy*front+b.tuck*.16);
        c+=head*(h*(cn-1)+sn*v-b.tuck*.63);
        d+=head*(front*cy-sy*x-v-b.tuck*1.28);
      }
      if(left&&w[j+1]){
        const u=w[j+1]*smooth(y,123,75);
        a+=u*(slam?b.spread*.21:4*load);
        c+=u*(slam?b.spread*.38:load*6);
        d-=u*(slam?b.spread*.64:load*38);
      }
      const target=body(a,c,d);
      let X=x+(target[0]-x)*upper,Y=y+(target[1]-y)*upper,Z=z+(target[2]-z)*upper;
      Y-=(1-upper)*b.crouch*(1-rooted)*.78;
      Z+=(1-upper)*b.pelvis*(1-rooted);
      if(!left&&y>60){
        const weight=smooth(-x,41,60)*smooth(y,133,113)*smooth(z,14,36);
        if(weight){
          const dist=smooth(z-y,-86,-12),reach=dist*weight;
          const extension=1+rise*.44;
          const h=(y-106)*extension, v=(z-34)*extension;
          const forward=h*sa+v*ca;
          const side=x+54;
          const bulge=fold*smooth(dist,0,.25)*(1-smooth(dist,.48,.94));
          const dx=socket[0]+side*ct+forward*st*.48+rise*9+contact*12+fold*(50*dist-15)+bulge*side*.12;
          const dy=socket[1]+h*ca-v*sa+rise*13+fold*(32*dist+8);
          const dz=socket[2]+forward*ct+drive-side*st*.28+(slam?reach*b.elbow*.23:0)-fold*6*dist+bulge*3;
          const m=weight*(slam?1-pull:load);
          X+=(dx-X)*m;Y+=(dy-Y)*m;Z+=(dz-Z)*m;
          if(slam&&weight>.75){
            floor=Math.min(floor,Y);
            glove.push([i,dist]);
          }
        }
      }
      if(leg){
        const foot=left?b.back:b.front;
        if(foot){
          Z+=foot[0]*rooted;
          Y+=Math.max(0,foot[2]>0?33-z:z+15)*Math.abs(foot[2])*rad*.53*rooted;
          Y+=foot[1]*leg*smooth(y,55,29);
        }
        Z+=leg*smooth(y,15,34)*b.crouch*.58;
      }
      const r=Math.hypot(X,Z);
      const limit=r>102?(102+18*Math.tanh((r-102)/18))/r:1;
      xyz[i]=(X+b.tail*w[j+3])*limit;xyz[i+1]=Y;xyz[i+2]=Z*limit;
    }
    for(const [i,dist] of glove){
      xyz[i+1]+=((1-floor)*contact+(b.at===-20?13:0))*smooth(dist,.12,.85);
      if(dist>.88){
        for(let k=0;k<3;k++)fist[k]+=xyz[i+k];
        samples++;
      }
    }
    for(let i=1;i<xyz.length;i+=3)xyz[i]=Math.max(0,xyz[i]);
    return {...part,xyz};
  });
  if(fold>.1){
    const r=smooth(fold,.12,.85);
    result.push(deltoid(socket[0]-6,socket[1]+12,socket[2]+drive-8,r));
  }
  if(slam)result.fist=fist.map(x=>Math.round(x/samples*10)/10);
  return result;
}

// Round out the compressed deltoid where the forearm folds under the shell.
function deltoid(x,y,z,r){
  const xyz=[],n=[],st=[],indices=[],width=24;
  for(let j=0;j<=12;j++)for(let i=0;i<=width;i++){
    const a=2*Math.PI*i/width,v=Math.PI*j/12;
    const nx=Math.cos(a)*Math.sin(v),ny=Math.cos(v),nz=Math.sin(a)*Math.sin(v);
    xyz.push(x+(nx*(21-ny*3)-ny*6)*r,y+(ny*20+nx*4)*r,z+nz*19*r);
    n.push(nx,ny,nz);st.push(.5+.49*(ny*.82-nx*.23+nz*.09),0);
    const k=j*(width+1)+i;
    if(i&&j)indices.push(k,k-1,k-width-1,k-1,k-width-1,k-width-2);
  }
  return {xyz,n,st,indices,tex:{width:5,height:1,data:new Uint8Array([48,73,121,255,67,100,152,255,90,128,179,255,99,141,190,255,123,165,205,255])}};
}
