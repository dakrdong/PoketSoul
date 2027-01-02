import {MathUtils} from 'three';
import {strikeAt} from './pump-motion.js';

const {clamp,smoothstep:S}=MathUtils;
const wave=(x,a,b,c,d)=>S(x,a,b)*(1-S(x,c,d));

// X jaw aperture, Y lid separation, Z brow compression, W signed gaze.
// This rides the visible clip. A long hold, however, follows the attack clock,
// not a looping pose sample or a new timer started by the renderer.
export function express(mesh,pose,t,w,age=Infinity,duel){
  const ex=mesh.material.userData.extra;
  const {clip:name,u=0,beat=0}=pose;
  const still=/^(idle|walk|reverse|side|guardwalk|tired|barrage_march)/.test(name);
  const cycle=(t+(w?1.71:.43))%3.93;
  const breath=.5+.5*Math.sin(t*3.87);
  let jaw=0,eye=1,brow=still?0:.46,gaze=0,flow=0;
  if(pose.lookAt){
    const {x,z}=pose.lookAt;
    gaze=clamp(Math.atan2(x,z)-(pose.lookYaw??0)*.55,-1,1);
  }
  if(still){
    eye-=wave(cycle,0,.065,.099,.203);
    brow=w?.13+.1*breath:0;
    if(beat>0){jaw=.41*beat;eye=1-.22*beat;brow+=.72*beat}
    if(name==='tired'){jaw=.33+.38*breath;eye*=.63}
  }else if(name==='drink'){
    eye=1-wave(u,.14,.37,.67,.82);jaw=.56*wave(u,.18,.32,.7,.84);
  }else if(name==='stun'||name==='down'||name==='hit'||name==='hitHard'){
    const dazed=name==='stun'||name==='down';
    const pain=name==='down'?1-S(pose.fallTime??0,.74,.94):
      dazed?1-S(u,.73,.98):1-S(u,.33,.88);
    eye=1-pain*(name==='stun'?1-.24*breath:1);
    jaw=pain*(.27+.58*(1-S(u,.1,.52))+.13*breath);
    brow=.85*pain;
  }else{
    eye=.83+.14*beat;
    brow=.57+.41*beat;
    jaw=.09+.60*beat;
  }
  if(w?.growing){
    const roar=wave(w.clock.time,2.94,3.34,4.24,4.96);
    eye=.55+.45*roar;brow=.45+.55*roar;jaw=roar*(.96+.04*Math.sin(t*23));
  }
  if(name==='hydro_pump'){
    const {time=0,move}=w?.clock??{};
    const stop=w?.flood?move.deluge.stop:w?.hydro?.stop;
    const wind=wave(u,.07,.25,.37,.49);
    jaw=.16*wind+.93*wave(u,.31,.444,.65,.79);
    flow=.9*wave(u,.39,.52,.63,.74);
    if(!duel&&stop!=null){
      const charge=wave(time,move.impact-.94,move.impact-.08,stop,stop+.29);
      flow=wave(time,move.impact-.57,move.impact,stop,stop+.18);
      jaw=Math.max(charge,jaw)*(1-S(time,stop,stop+.39));
    }
    eye=.88-.36*wind+.16*flow;brow=.76+.24*flow;
  }
  if(duel&&(!duel.won||duel.finish<strikeAt)){
    const roar=S(duel.release,-1.42,-.57);
    const fire=S(duel.release,-.24,.04);
    flow=w?roar*(.46+.54*fire):0;
    jaw=(.16+.84*roar)*(.96+.04*Math.sin(t*20));
    eye=.61+.39*roar-.21*fire+.07*Math.sin(t*9);
    brow=.74+.26*roar;
    if(!w&&!duel.won&&duel.finish>=strikeAt){
      eye*=1-S(duel.finish,strikeAt,strikeAt+.065);
      jaw*=1-.69*S(duel.finish,strikeAt,.61);
    }
  }
  if(age<.28){
    const flinch=1-S(age,.061,.28);
    eye*=1-flinch;brow=Math.max(brow,flinch);
    jaw=Math.max(jaw,.63*flinch);
  }
  const visible=mesh.userData.lip?1-mesh.morphTargetInfluences[0]:1;
  ex.uFace.value.set(jaw*visible,eye,brow*visible,gaze);
  ex.uStream.value=flow*visible;
  const offset=mesh.userData.lip?1:0;
  mesh.morphTargetInfluences[offset]=jaw*visible;
  mesh.morphTargetInfluences[offset+1]=brow*visible;
}

export const bossFaceGLSL=`
  varying float vThroat;
  vec3 expressiveFace(vec3 col,vec3 p,float px,float key){
    float x=abs(p.x-(uGiant?0.:.005));
    if(vThroat>.5){
      float f=vThroat-1.;
      float w=x/(uGiant?.083:.122);
      vec3 tissue=mix(vec3(.095,.032,.062),vec3(.36,.072,.115),smoothstep(.3,.9,f));
      if(f>.63+.21*w*w&&w<.92)tissue=vec3(.76,.21,.26);
      float pool=(1.-smoothstep(.05,.86,w))*sin(f*3.14159);
      tissue=mix(tissue,mix(vec3(.08,.49,.95),vec3(.82,1.,1.),pool),uStream*(.30+.70*pool));
      if(abs(w-.74)<.11*(1.-f*3.9))tissue=vec3(.98,.93,.81);
      return tissue;
    }
    // Measure the same eye wedge on each bind mesh. Never draw a pupil
    // outside the upper lid, even at the extreme end of a sideways glance.
    if(p.z<(uGiant?.234:.257))return col;
    float scale=uGiant?.652:1.;
    vec2 pt=vec2((x-(uGiant?.036:.048))/scale,(p.y-(uGiant?.638:.871))/scale);
    float s=pt.x/.074;
    if(s<-.25||s>1.20||pt.y<-.013||pt.y>.071)return col;
    float open=uFace.y,stress=uFace.z;
    float angle=clamp(s,0.,1.);
    float base=.001+.005*angle*angle+.010*(1.-open);
    float lid=base+open*(.017+.026*angle-.011*stress*(1.-angle));
    float brow=lid+.002+.007*(1.-stress)-.003*stress*(1.-angle);
    float thickness=max(.0031,.29*px/scale);
    vec3 ink=vec3(.075,.093,.16);
    float socket=1.-smoothstep(.94,1.16,length(vec2((s-.49)*1.50,(pt.y-.024)*22.)));
    vec3 skin=(uGiant?vec3(.38,.40,.62):vec3(.43,.61,.81))*(.9+.18*key);
    if(!uToon)skin*=vec3(.46,.57,.66);
    col=mix(col,skin,socket);
    if(s>-.08&&s<1.03&&abs(pt.y-brow)<thickness+.0025*stress)return ink;
    if(s<0.||s>1.)return col;
    if(abs(pt.y-lid)<thickness||abs(pt.y-base)<thickness*.58)return ink;
    if(pt.y<=base||pt.y>lid)return col;
    vec2 iris=pt-vec2(.030+sign(p.x)*.012*uFace.w,.012+.004*stress);
    if(length(iris-vec2(-.004,.005))<.0046)return vec3(1.);
    if(length(iris*vec2(1.,.83))<.014)return uGiant?vec3(.59,.055,.15):vec3(.18,.057,.043);
    return uGiant?vec3(1.,.82,.63):vec3(1.,.98,.93);
  }
`;
