// Project sparse residual tracks onto bounded velocities and second
// differences. Do this after registration: a rapidly changing occlusion
// can otherwise flip a fitted blade from one valid solution to another.
// Leave all the actual skeletal trajectories (including impact) untouched.
export function steady(buffer,{count,clips,scale},frames){
  const p=new Int8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength);
  const stride=count*3;
  for(const [name,clip] of Object.entries(clips)){
    const loop=name==='idle',quiet=loop||name==='charge';
    // In a somersault the tail crosses most of the silhouette within
    // two exposures. Allow the fast rotation to lead the body.
    const spin=name==='roll'||name==='atk4'||name==='heavy3';
    const n=clip.count;
    const offset=(i)=>loop?(i+n)%n:Math.max(0,Math.min(n-1,i));
    for(let t=0;t<4;t++)for(let d=0;d<8;d++)for(let k=0;k<count;k++){
      const start=((frames*t+clip.offset)*8+n*d)*stride+3*k;
      const blade=scale[k]===3;
      const dive=blade&&clip.bladeRange;
      const limit=scale[k]*(quiet?(loop?1.8:3.2):dive?32:spin?(blade?32:16):blade?18:10);
      const speed=limit*(quiet?1:1.3);
      const v=new Float32Array(n*3);
      for(let j=0;j<n;j++)for(let i=0;i<3;i++)v[3*j+i]=p[start+j*stride+i];
      const length=(a,b)=>Math.hypot(v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2]);
      // Alternating directions keep a bad sample from causing a visible lag.
      for(let pass=0;pass<6;pass++)for(let j=0;j<n;j++){
        const index=pass%2?n-1-j:j;
        const a=3*offset(index-1),b=index*3,c=3*offset(index+1);
        if(loop||index>0&&index<n-1){
          let sum=0;
          for(let i=0;i<3;i++)sum+=(v[a+i]+v[c+i]-2*v[b+i])**2;
          const w=Math.max(0,1-limit/Math.sqrt(sum))*.4;
          for(let i=0;i<3;i++)v[b+i]+=w*(v[a+i]+v[c+i]-2*v[b+i]);
        }
        const z=pass%2?a:c;
        const w=.5*Math.max(0,1-speed/length(b,z));
        for(let i=0;i<3;i++){
          const delta=w*(v[z+i]-v[b+i]);
          v[b+i]+=delta;v[z+i]-=delta;
        }
      }
      for(let j=0;j<n;j++)for(let i=0;i<3;i++)p[start+j*stride+i]=Math.round(v[j*3+i]);
    }
  }
}
