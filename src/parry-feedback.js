// Accepted input, physical contact and the short recoil on the boss share a
// single descriptor. Never infer a parry from an attack's animation phase.
import {fortProfile} from './fortress.js';
import {surfacePoint} from './contact.js';
import {boxingSocket} from './boxing.js';

const families={
  orb:      {delay:.15,size:1.17,height:1.55},
  jab:      {delay:.067,size:.68,height:.86},
  sweep:    {delay:.086,size:.88,height:.76},
  heavy:    {delay:.102,size:1.14,height:1.04},
  wave:     {delay:.138,size:1.03,height:1.48},
  drop:     {delay:.092,size:.66,height:1.16},
  bullet:   {delay:.126,size:.87,height:1.55},
  beam:     {delay:.166,size:1.28,height:2.19}
};

function family(w,event){
  const m=w.clock.move;
  if(m.artillery)return m.id==='laser'?'beam':'bullet';
  if(m.hydro)return w.clock.time<m.hydro.close?'drop':'wave';
  if(m.surf)return 'wave';
  if(event==='fall')return 'drop';
  if(event==='jab')return 'jab';
  if(['low','tail','hook','slap','cyclone','whirl'].includes(event)||
    m.shell&&event==='impact')return 'sweep';
  return 'heavy';
}

export function prepareParry(w,lead){
  const {move,time,cursor}=w.clock;
  if(move.fortress){
    const profile=fortProfile(w);
    return {...families[profile.kind],...profile};
  }
  const mark=move.markers[cursor],event=mark?.event;
  const kind=family(w,event),low=event==='low'||event==='tail';
  const side=event==='cross'||event==='low'||event==='slam'?-1:1;
  const socket=move.boxing?['palm','claw','shoulder','tail','back'][boxingSocket(event)-4]:
    move.id==='stampede'||move.march&&event==='impact'?'shoulder':
    ['crash','slam','slap'].includes(event)?'palm':move.iron&&!move.counter?'back':
    move.hydro&&kind==='wave'?'mouth':null;
  return {kind,...families[kind],socket,side,low,giant:w.giant,
    height:low?.55:move.id==='radial'?.93:families[kind].height,
    at:time+lead,curtain:!!move.hydro&&time<move.hydro.close};
}

// Track the near surface until the recoil blooms, including a boss that is
// running past the camera. Contact itself stays at its original world point.
export function responsePoint(boss,start,profile,hand){
  const {ports,scale}=boss.water;
  let socket=profile.port??hand?.[profile.socket];
  if(ports&&profile.kind==='beam')socket=ports[0].tip;
  if(ports&&profile.kind==='bullet'){
    // Follow one barrel through the turn instead of flickering across them.
    if(!profile.port){
      let near=Infinity;
      for(const {tip} of ports){
        const gap=tip.distanceToSquared(start);
        if(gap<near){near=gap;profile.port=tip;}
      }
    }
    socket=profile.port;
  }
  if(socket){
    const toward=start.clone().sub(socket);
    return socket.clone().add(toward.setLength(Math.min(toward.length(),.13*scale)));
  }
  const point=surfacePoint(start,boss,profile.height*scale);
  return point.lerp(start,.12);
}
