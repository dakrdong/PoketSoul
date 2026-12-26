import * as T from 'three';
import {createFrame,clearFrame,composite,createFx,painterFor,rng,hex} from '../vendor/pixelfx/src/core/index.js';
import * as charging from '../vendor/pixelfx/src/fx/lightning/charge-up.js';
import * as aura from '../vendor/pixelfx/src/fx/lightning/electrified.js';
import * as thunder from '../vendor/pixelfx/src/fx/lightning/thunderclap.js';
import * as shock from '../vendor/pixelfx/src/fx/lightning/zap-hit.js';
import * as stun from '../vendor/pixelfx/src/fx/status/stunned.js';
import * as spark from '../vendor/pixelfx/src/fx/impacts/hit-spark.js';
import {crackle,zigzag} from '../vendor/pixelfx/src/fx/lightning/_lib.js';

const gold=['#341033','#854019','#cb6d16','#ff9c13','#ffce23','#fff356','#fffdc4','#ffffff'];
const blue=['#24224a','#224184','#155ea4','#1699e8','#28d4ff','#97faff','#dcffff','#ffffff'];
const palette=gold.map(hex),ice=blue.map(hex);
const W=192,H=160,foot=112;

// PixelFX buffers share the same foot anchor and projected pixel size as the sprite.
// They print in the opaque pass, on top of the boss and before the player.
function layer(scene,canvas){
  const frame=createFrame(W,H,-W/2,-foot);
  const rgba=new Uint8Array(W*H*4);
  const tex=new T.DataTexture(rgba,W,H);
  tex.magFilter=tex.minFilter=T.NearestFilter;
  const screen=new T.Vector2();
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms:{ink:{value:tex},screen:{value:screen}},
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
    vertexShader:`uniform vec2 screen;
      varying vec2 pt;
      void main(){
        vec4 f=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
        vec4 c=projectionMatrix*modelViewMatrix*vec4(0.,.97,0.,1.);
        vec2 at=round((.5+f.xy/f.w*.5)*screen);
        vec2 offset=position.xy*vec2(${W}.,${H}.)+vec2(0.,${foot-H/2}.);
        f.xy=((at+offset*(screen.y/180.*6.32/max(.5,c.w)))*2./screen-1.)*f.w;
        f.z-=.0008*f.w;
        gl_Position=f;
        pt=vec2(uv.x,1.-uv.y);
      }`,
    fragmentShader:`uniform sampler2D ink;varying vec2 pt;
      void main(){gl_FragColor=texture2D(ink,pt);}`
  }));
  mesh.renderOrder=3.8;mesh.frustumCulled=false;mesh.visible=false;
  scene.add(mesh);
  return {
    frame,
    hide(){mesh.visible=false;},
    draw(position,height=0,behind=false){
      mesh.renderOrder=behind?3.2:3.8;
      composite(frame,rgba,null,.68);
      screen.set(canvas.width,canvas.height);
      tex.needsUpdate=true;
      mesh.position.copy(position).y=height;
      mesh.visible=true;
    }
  };
}

function streaks(p,state,player,t){
  const {action,dir}=state,c=player.combat;
  const q=rng(32,Math.floor(t*24));
  if(player.atk){
    // Swings and bolts have depth-tested geometry. Reserve the overlay
    // for contact sparks and the character's surface response.
    return;
  }else if(player.hit){
    if(player.mortal)return;
    const u=player.hit;
    for(let i=0;i<7;i++){
      const a=i*.898,r=8+u*31;
      p.beam(Math.cos(a)*r,Math.sin(a)*r-26,Math.cos(a)*(r+7),Math.sin(a)*(r+7)-26,2,palette[6],1-u);
    }
  }else if(action==='cheer'){
    for(let i=0;i<3;i++){
      const u=(t+i*.37)%1;
      const x=(i%2?1:-1)*(18+i*4),y=-15-u*42;
      p.line(x-2,y,x+2,y,palette[7],1-u);
      p.line(x,y-3,x,y+3,palette[6],1-u);
    }
  }else if(player.dashSide||player.dashFwd||player.roll||player.jump||player.speed>.2||player.knockdown){
    const dash=player.dashSide||player.dashFwd;
    const angle=dir*Math.PI/4+(player.dashSide?Math.PI/2:0);
    const side=Math.sin(angle)*(state.flipX?-1:1);
    if(dash){
      for(let i=0;i<3;i++){
        const y=-8-i*10+q.range(-3,3);
        crackle(p,zigzag(q,-side*9,y,-side*q.range(25,55)+q.range(-5,5),y+q.range(-5,5),.12,.2),
          Math.sin(dash*Math.PI)*.85,c.powered?ice:palette,.12);
      }
    }else if(player.height<.18){
      for(let i=0;i<5;i++){
        const u=(t*3+i*.21)%1,x=(player.jump?i%2?1:-1:-side)*(10+12*u)+q.range(-4,4);
        p.circle(x,-1-5*Math.sin(u*3.14),1.6-u,hex('#ffecad'),1-u);
      }
    }
  }
}

export function pixelEffects(scene,canvas,silhouette){
  const hero=layer(scene,canvas),victim=layer(scene,canvas),release=layer(scene,canvas);
  const releasePoint=new T.Vector3();
  let coil,live,burst,contact,previous,dizzy,oldCombat,oldTarget;
  const blank=new Uint32Array(144*104);
  return (player,state,dt,enabled,behind)=>{
    const c=player.combat,target=c.targets[0];
    hero.hide();victim.hide();release.hide();
    if(c!==oldCombat||!enabled){
      coil=live=burst=contact=previous=dizzy=null;
      oldCombat=c;
      if(!enabled)return;
    }
    if(target!==oldTarget){contact=dizzy=null;oldTarget=target;}
    const recent=c.strike && c.time-c.strike.time<.24;
    const active=c.charging||c.powered||player.busy()||player.jump||player.speed>.2||state.action==='cheer';
    const actor=(c.charging||c.powered)?silhouette():null;
    if(!c.charging)coil=null;
    if(!c.powered)live=burst=null;
    if(active){
      const frame=clearFrame(hero.frame);
      if(c.charging&&actor){
        // Move the core from the demo actor's hand to the space between the paws.
        const shift=Math.round(9*Math.sin(state.dir*Math.PI/4))-15;
        if(!coil)coil=createFx(charging,{charge:Math.max(.1,(100-c.energy)*.1+c.fraction),palette:gold,
          sparks:gold.slice(-4).reverse(),actor,light:.64});
        coil.options.x=shift;
        coil.options.actor={...actor,x:actor.x-shift};
        coil.update(dt);
        coil.draw(frame);
      }
      if(c.powered&&actor){
        // Draw the animated outline without replacing the facial colours on each jolt.
        if(!live){
          live=createFx(aura,{palette:gold,actor,light:.64});
          if(c.remaining>9.9){
            burst=createFx(thunder,{palette:gold,actor,reach:67,light:.55});
            releasePoint.copy(player.position).y=player.height;
            burst.update(.12);
          }
        }
        if(burst){
          burst.options.actor=actor;
          burst.update(dt*1.55);
          burst.draw(clearFrame(release.frame));
          release.draw(releasePoint,releasePoint.y,behind);
          if(burst.done())burst=null;
        }
        live.options.actor={...actor,pixels:blank};
        live.update(dt);
        live.draw(frame);
      }
      const p=painterFor(frame);
      if(c.powered||c.charging){
        const k=c.energy/100;
        if(c.charging){
          const cx=10*Math.sin(state.dir*Math.PI/4);
          const pulse=.5+.5*Math.sin(c.chargeTime*(12+6*k));
          const r=2+3*k+pulse;
          // Keep a bright, readable core and draw motes toward the paws.
          p.glow(cx,-19,15+9*k,palette[4],.6);
          p.circle(cx,-19,r+1,palette[3],.96);
          p.circle(cx,-19,r,palette[6],1);
          for(let j=0;j<10;j++){
            const u=(c.chargeTime*(1.35+k)+j*.381966)%1;
            const a=j*2.4+u*.9,dist=56-44*u;
            const x=cx+Math.cos(a)*dist,y=-21+Math.sin(a)*dist*.63;
            p.line(x,y,x+Math.cos(a)*5,y+Math.sin(a)*3,palette[4],.96);
            p.dot(x,y,palette[7],1);
          }
        }
      }
      streaks(p,state,player,c.time);
      hero.draw(player.position,player.height,behind);
    }
    if(!target)return;
    if(previous!==c.strike){
      previous=c.strike;
      // The duel draws its own contact, at the height of the blow.
      if(recent && !previous.point && previous.hits.includes(target)&&!(player.mortal&&target.isBoss)){
        const opts={y:-34,seed:target.hits,height:0};
        contact=previous.volts?createFx(shock,{...opts,palette:previous.boost?blue:gold,light:.65})
          :createFx(spark,{...opts,light:.7});
        contact.update(previous.volts?.051:.015);
      }
    }
    if(!target.stun)dizzy=null;
    const stunned=target.stun&&!(player.mortal&&target.isBoss);
    if(!contact&&!stunned)return;
    const frame=clearFrame(victim.frame);
    if(contact){
      contact.draw(frame);
      contact.update(dt*1.6);
      if(contact.done())contact=null;
    }
    if(stunned){
      if(!dizzy)dizzy=createFx(stun,{actor:{w:29,y:-72}});
      dizzy.update(dt);dizzy.draw(frame);
      const p=painterFor(frame);
      for(const s of [-1,1])crackle(p,zigzag(rng(s,Math.floor(c.time*18)),s*14,-48,s*12,-19,.34,.65),.82,ice,.26);
    }
    victim.draw(target.position);
  };
}
