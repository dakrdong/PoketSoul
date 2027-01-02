import * as T from 'three';
import sheet from '../sprites/companion/gmax/salvo-cels.png';
import {footprint,groupOf} from './fortress.js';
import {launchAt} from './sprite-beats.js';

// AGY, 6 poses per strip. Sample by combat age, never by display frame count.
// Alpha cutouts share world depth, so a far-side gun cannot flash through the shell.
export function spriteCels(scene,calm){
  const source=new T.TextureLoader().load(sheet);
  source.minFilter=source.magFilter=T.NearestFilter;
  source.generateMipmaps=false;
  // Like the character sheets, these palette colours are already display-referred.
  const pool=[];
  let used=0;
  function show(row,age,duration,point,width){
    if(!point||age<0||age>=duration||!Number.isFinite(age))return;
    if(!pool[used]){
      const map=source.clone();
      map.repeat.set(1/6,1/3);
      const mat=new T.SpriteMaterial({map,depthWrite:false,depthTest:true,toneMapped:false});
      const node=new T.Sprite(mat);
      node.renderOrder=8;
      scene.add(node);
      pool.push(node);
    }
    const node=pool[used++];
    const frame=Math.floor(6*age/duration);
    node.material.map.offset.set(frame/6,(2-row)/3);
    node.material.opacity=(calm?.58:1)*(1-.35*frame/5);
    node.visible=true;
    node.position.copy(point);
    node.center.y=row===1?1-29/48:.5;
    node.scale.setScalar(width);
  }
  return function draw(w,hand){
    for(let i=0;i<used;i++)pool[i].visible=false;
    used=0;
    if(!w||!hand||!source.image?.width||w.growing||w.roaming||w.boss.hp<=0||w.boss.stun)return;
    const {time:t,move:m}=w.clock;
    if(!m||t<0)return;
    if(m.id==='gauntlet'||m.id==='march'){
      if(!w.fort)return;
      const count=m.id==='gauntlet'?3:6;
      for(let i=0;i<count;i++){
        const age=t-m.beats[i].at;
        if(age>=0&&age<.33)show(1,age,.33,footprint(w,i).position,i===count-1?4.25:3.14);
      }
    }else if(m.id==='fault'){
      for(const i of [0,3])show(1,t-m.beats[i].at,.42,w.boss.position,6.9);
    }else if(m.id==='salvo'||m.id==='radial'){
      if(calm||!w.ports||t<m.release||t>=m.stop)return;
      // Accent one pair per cycle. Keep the centre clear for the real hits.
      const dt=t-m.release,k=Math.floor(dt/.156);
      for(const i of [2+2*(k%3),3+2*(k%3)]){
        if(w.ports[i].visible!==false)show(0,dt-k*.156-(i%5)*.012,.115,w.ports[i].tip,1.34);
      }
    }else if(m.id==='echo'||m.id==='rally'||m.id==='laser'){
      if(!w.ports||w.fort?.down)return;
      for(let j=0;j<(m.id==='echo'?8:1);j++){
        if(w.ports[j].visible===false)continue;
        const i=m.id==='echo'?groupOf(j):0;
        if(m.id==='rally'){
          for(let k=0;k<m.beats.length;k++)show(0,t-launchAt(m,k),.21,w.ports[j].tip,2.72);
        }else show(0,t-launchAt(m,i),.22,w.ports[j].tip,j?1.62:2.85);
      }
    }else if(w.far){
      for(const shot of w.shells)show(2,t-shot.launch,.25,shot.port??hand.ports[shot.side],1.24);
    }else if(m.effect==='water'){
      for(const p of hand.ports)show(2,t-m.release,.26,p,1.43);
    }
  };
}
