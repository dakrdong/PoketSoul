// Apply the same elevation and recoil to the body and muzzle markers.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
export function lift(x,y,z,arm,row){
  const side=Math.sign(x),raise=row===0?.48:1;
  const recoil=row===(side<0?2:3)?1:0;
  const tube=smooth((y-126)/18)*smooth((Math.abs(x)-40)/20)*smooth((z+9)/14);
  const upper=smooth((y-32)/94),lower=smooth((y-10)/52);
  const lean=raise*upper*.105;
  const forward=z*Math.cos(lean)-(y-55)*Math.sin(lean);
  const h=z*Math.sin(lean)+(y-55)*Math.cos(lean)+55;
  const a=raise*tube*.44,b=raise*tube*.5;
  const u=Math.abs(x)-58,v=h-130,w=forward+5;
  const up=v*Math.cos(a)+u*Math.sin(a);
  x=side*(58+u*Math.cos(a)-v*Math.sin(a))+side*arm*raise*12;
  y=130+up*Math.cos(b)+w*Math.sin(b)-raise*lower*5-recoil*tube*12+arm*raise*9;
  z=-5+w*Math.cos(b)-up*Math.sin(b)-tube*recoil*3;
  return [x,y,z];
}

export function raiseCannons(parts,row){
  for(const {xyz,weights} of parts){
    for(let j=0,k=0;j<xyz.length;j+=3,k+=4)
      xyz.set(lift(xyz[j],xyz[j+1],xyz[j+2],weights[k+1],row),j);
  }
  return parts;
}
