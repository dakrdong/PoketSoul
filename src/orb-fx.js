import * as T from 'three';

export function orbEffects(scene){
  const pool=[];
  const ball=new T.SphereGeometry(1,20,12),hoop=new T.TorusGeometry(1,.045,8,48);
  const material=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,depthTest:false});
  const burst=new T.Mesh(hoop,material(0xfff397));
  burst.rotation.x=Math.PI/2;
  scene.add(burst);
  function orb(){
    const group=new T.Group();
    const core=new T.Mesh(ball,material(0xfffbd9));
    const shell=new T.Mesh(ball,material(0xff5625,.54));
    shell.scale.setScalar(1.4);
    const ring=new T.Mesh(hoop,material(0xffa440));
    ring.scale.setScalar(1.7);
    const trail=Array.from({length:5},(_,i)=>{
      const dot=new T.Mesh(ball,material(0xff7930,.55-.09*i));
      dot.scale.setScalar(.85-.13*i);
      return dot;
    });
    group.renderOrder=50;
    core.renderOrder=2;
    shell.renderOrder=1;
    group.add(core,shell,ring,...trail);
    scene.add(group);
    return {group,shell,ring,trail};
  }
  return (orbs,player,time)=>{
    for(const item of pool)item.group.visible=false;
    burst.visible=orbs.burst>0;
    if(burst.visible){
      burst.position.copy(orbs.flash).y=.48;
      burst.scale.setScalar(.35+1.6*(1-orbs.burst/.34));
      burst.material.opacity=orbs.burst/.34;
    }
    let index=0;
    function draw(pos,size,shot){
      pool[index]??=orb();
      const {group,shell,ring,trail}=pool[index++];
      group.visible=true;
      group.position.copy(pos).y=.79;
      group.scale.setScalar(size);
      const color=shot?.returning?0x29eaff:shot&&orbs.incoming(player)===shot?0xffce19:0xff4826;
      shell.material.color.setHex(color);
      ring.material.color.setHex(color);
      ring.rotation.set(time*5,time*3,0);
      for(const [i,dot] of trail.entries()){
        dot.visible=!!shot;
        if(!shot)continue;
        dot.material.color.setHex(color);
        dot.position.copy(shot.velocity).setLength(-.72*(i+1));
      }
    }
    if(orbs.target?.hp&&!orbs.target.stun&&orbs.next<.8)draw(orbs.target.position,.05+.14*(1-orbs.next/.8));
    for(const s of orbs.shots)draw(s.position,.14+.012*Math.sin(time*22),s);
  };
}
