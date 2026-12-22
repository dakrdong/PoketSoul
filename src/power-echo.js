import {echoTexture} from './pixel-stage.js';
import * as T from 'three';
import paw from '../sprites/autosprite/power/paw.png';
import tail from '../sprites/autosprite/power/tail.png';
import {powers,whipAngle,whipRadius} from './power.js';

// Draw delayed exposures of the actual paw or tail, anchored to the
// shoulder/hips. Only the living tail swings in front of the body. The
// exposures left behind it are light, and stay beneath the player.
export function powerEchoes(scene,load){
  const maps=[load(paw),load(tail)],echoMask=echoTexture();
  const steps=16;
  const layers=Array.from({length:4},(_,i)=>{
    const geometry=new T.PlaneGeometry(1,1,steps,1);
    geometry.attributes.position.setUsage(T.DynamicDrawUsage);
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms:{echoMask:{value:echoMask},art:{value:maps[0]},whip:{value:0},opacity:{value:0},boost:{value:0},echo:{value:i/3}},
      side:T.DoubleSide,depthWrite:false,
      blending:T.CustomBlending,blendSrcAlpha:T.OneFactor,
      vertexShader:`
        varying vec2 coord;
        uniform float whip;
        void main(){
          coord=vec2(mix(uv.x,1.-uv.x,whip),1.-uv.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D art,echoMask;
        uniform float opacity,boost,echo,whip;
        void main(){
          vec4 ink=texture2D(art,coord);
          if(ink.a<.5)discard;
          float grid=mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*3.,4.);
          vec4 sampleInk=texture2D(echoMask,vec2((grid+min(.999,ink.g))*.25,(boost*4.+echo*3.+.5)/8.));
          if(sampleInk.a<.5)discard;
          vec3 glow=sampleInk.rgb;
          vec3 tone=mix(ink.rgb,glow,whip>.5?min(1.,.15+.85*echo+.15*boost):1.);
          gl_FragColor=vec4(tone,opacity);
        }`
    }));
    mesh.frustumCulled=false;
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  });

  return player=>{
    const whip=player?.atk==='power2';
    const t=whip||player?.atk==='power1'?player.atkT*powers[player.atk].dur:0;
    for(let i=0;i<layers.length;i++){
      const node=layers[i];
      node.visible=false;
      const sample=t-i*(whip?.021:.022);
      if(whip?sample<1||sample>=1.3:sample<.7||sample>=1.1)continue;
      const hand=sample<.9?1:-1;
      const u=whip?(sample-1)/.3:(sample-(hand===1?.7:.9))/.2;
      const reach=Math.sin(Math.PI*u);
      const uniforms=node.material.uniforms;
      uniforms.art.value=maps[Number(whip)];
      uniforms.whip.value=Number(whip);
      uniforms.opacity.value=whip?[1,.49,.35,.21][i]:[.82,.62,.44,.31][i]*Math.min(1,reach*4);
      uniforms.boost.value=Number(player.combat.powered);
      node.position.copy(player.position);
      node.rotation.y=player.yaw;
      node.renderOrder=whip&&!i?5:3.95-i*.03;
      node.visible=true;
      const pos=node.geometry.attributes.position;
      for(let k=0;k<=steps;k++){
        const f=k/steps;
        // The tail root leads. Its tip catches up at full extension.
        const angle=whip?whipAngle(u,f)
          :hand*((u-.5)*2.6-.23*(1-f));
        const r=whip?whipRadius(u,f):.39+(.29+.39*reach)*f;
        const h=whip?.31+.23*f+.08*Math.sin(Math.PI*2*u):.40+(.23-.37*u)*f;
        const sin=Math.sin(angle),cos=Math.cos(angle);
        const width=whip?.35:.15;
        for(let row=0;row<2;row++){
          const v=(1-row*2)*width;
          pos.setXYZ(row*(steps+1)+k,sin*r+.55*cos*v,h+v,cos*r-.55*sin*v);
        }
      }
      pos.needsUpdate=true;
    }
  };
}
