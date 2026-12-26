import {Vector3,BufferGeometry,Float32BufferAttribute,LineSegments,LineBasicMaterial} from 'three';

// World-space streaks and spark spokes share the scene depth buffer. The
// shell, cannons, grass and opponent can all hide the far side of a stroke.
function handEffects(scene){
  const geometry=new BufferGeometry();
  const positions=new Float32BufferAttribute(new Float32Array(384*3),3);
  const colors=new Float32BufferAttribute(new Float32Array(384*3),3);
  geometry.setAttribute('position',positions);
  geometry.setAttribute('color',colors);
  const lines=new LineSegments(geometry,new LineBasicMaterial({
    vertexColors:true,depthTest:true,depthWrite:false,transparent:true
  }));
  lines.frustumCulled=lines.visible=false;
  scene.add(lines);
  let n=0;
  function vertex(p,x,y,z,glint){
    positions.setXYZ(n,p.x+x,p.y+y,p.z+z);
    colors.setXYZ(n++,.43+.57*glint,.83+.17*glint,1);
  }
  function show(){
    geometry.setDrawRange(0,n);
    positions.needsUpdate=colors.needsUpdate=true;
    lines.visible=n>0;
  }
  return {
    clear(){n=0;lines.visible=false;},
    streak(trail){
      for(let i=1;i<trail.length;i++){
        const u=i/trail.length;
        for(const offset of [-.045,0,.045]){
          vertex(trail[i-1].p,0,offset*(u-.1),0,u*.5);
          vertex(trail[i].p,0,offset*u,0,u);
        }
      }
      show();
    },
    spark(p,yaw,u){
      if(u>=.58)return;
      const c=Math.cos(yaw),s=Math.sin(yaw);
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6,r=(i%2?.43:.65)*(.6+1.5*u);
        for(const d of [u*1.72,1]){
          const x=Math.cos(a)*r*d,z=(i%3-1)*.24*d;
          vertex(p,c*x+s*z,Math.sin(a)*r*d,c*z-s*x,1-d*.48);
        }
      }
      show();
    }
  };
}

// Find three spread samples across each claw cluster on the supplied game skin.
// getVertexPosition() includes the same morph and bone weights as the visible hand.
function fistSamples(mesh,side){
  const pos=mesh.geometry.attributes.position,ids=[];
  for(let i=0;i<pos.count;i++){
    if(side*pos.getX(i)>.31&&pos.getY(i)>.36&&pos.getY(i)<.52&&
      pos.getZ(i)>(side>0?.29:.36))ids.push(i);
  }
  ids.sort((a,b)=>pos.getX(a)-pos.getX(b));
  return [.15,.5,.85].map(f=>ids[Math.floor(ids.length*f)]);
}

export function trackPunch(mesh,group,scene){
  const fx=scene?handEffects(scene):null;
  const left=fistSamples(mesh,1),right=fistSamples(mesh,-1);
  const pos=mesh.geometry.attributes.position;
  function cluster(test){
    const ids=[];
    for(let i=0;i<pos.count;i++)if(test(pos.getX(i),pos.getY(i),pos.getZ(i)))ids.push(i);
    return Array.from({length:9},(_,i)=>ids[Math.floor((i+.5)*ids.length/9)]);
  }
  const guns=[-1,1].map(side=>cluster((x,y,z)=>x*side>.32&&y>.79&&z>.095));
  const jaw=cluster((x,y,z)=>y>.68&&z>.31&&Math.abs(x)<.15);
  const ports=[new Vector3(),new Vector3()],mouth=new Vector3(),palm=new Vector3(),claw=new Vector3();
  function sample(ids,v){
    v.setScalar(0);
    for(const i of ids)v.add(mesh.getVertexPosition(i,point));
    return v.divideScalar(ids.length).applyMatrix4(mesh.matrixWorld);
  }
  const point=new Vector3(),tip=new Vector3(),trail=[];
  let event='';
  return {tip,fx,ports,mouth,palm,claw,streak:()=>fx?.streak(trail),get event(){return event;},update({clip,u},time){
    fx?.clear();
    const next=clip==='iron_bash_slap'&&u>.5?'slap':clip==='shell_01_sweep_retract'?'shell':
      clip==='boxing_jab'?'jab':clip==='boxing_cross'?'cross':
      clip==='boxing_spin_combo'&&u>.27&&u<.49?'hook':'';
    if(next!==event||time<(trail.at(-1)?.time??0))trail.length=0;
    event=next;
    if(!clip)return;
    group.updateMatrixWorld(true);
    if(/^(water_|hydro_|barrage_|shell_)/.test(clip)){
      guns.forEach((ids,i)=>sample(ids,ports[i]));
      sample(jaw,mouth);
    }
    if(/^(hammer_|iron_|shell_|boxing_)/.test(clip)){
      sample(right,palm);
      sample(left,claw);
    }
    if(!event)return;
    tip.copy(event==='cross'||event==='slap'?palm:claw);
    while(trail.length&&(time-trail[0].time>.095||trail.length>=36))trail.shift();
    if(time!==trail.at(-1)?.time)trail.push({time,p:tip.clone()});
  }};
}
