import {isBreaker} from './battle-events.js';

// [seconds from the tell, effect, volume, pitch] for each authored attack.
const sheets=new WeakMap();
export function cueSheet(move){
  let list=sheets.get(move);
  if(list)return list;
  list=[];
  const at=(t,name,gain=1,rate=1)=>list.push([t,name,gain,rate]);
  const m=move,hits=event=>m.markers.filter(k=>k.event===event);
  if(m.deluge){
    at(0,'growl',.9,.72);at(.82,'wave',.71,.65);
    for(const t of [3,5,6,7,8,8.5,9,9.5])at(t,'brace',.36+t*.041,.72+t*.039);
    at(9.72,'swipe',.9,.58);
    at(m.impact,'torrent',1.28);at(m.impact+.86,'splash',.88,.76);
    at(m.impact+1.12,'crush',.58,.71);
  }else if(m.surf){
    at(.05,'growl',.7,.9);at(m.release-.2,'wave',.8);at(m.surf.reverse-.2,'wave',.9,.86);
    at(m.impact,'surge',1);at(m.impact,'slam',.7);
  }else if(m.hydro){
    at(.05,'growl',.55,1.1);at(m.hydro.open,'cannon',.7);at(m.hydro.close+.05,'burst',.35,.7);
    at(m.impact,'cannon',1,.85);at(m.impact,'surge',.55,1.15);
  }else if(m.iron){
    at(.12,'bstep',.6);at(m.iron.open,'brace',.9);
    if(m.counter){
      at(m.signal,'wave',.77,1.3);at(m.iron.cyclone-.12,'spin',.95);at(m.iron.cyclone,'surge',.82);
    }else{at(m.release-.05,'swipe',1,.8);at(m.impact,'thud',1);at(m.iron.slap-.16,'swipe',.8);at(m.iron.slap,'thud',.8,1.15);}
  }else if(m.boxing){
    const {strikes,low,kind}=m.boxing;
    for(const {at:t,event} of strikes){
      if(event==='jab')at(t-.10,'jab',.8);
      else if(event==='low')at(low.start,'swipe',1,.7);
      else at(t-.17,'swipe',.95,event==='hook'?1.25:event==='tail'?.85:1);
      if(event==='tumble'){at(t,'slam',.55,1.2);at(t+.36,'thud',.7);}
      if(event==='shoulder')at(t-.3,'bstep',.8);
    }
    if(kind==='spin')at(strikes[4].at+.33,'thud',.6,.85);
  }else if(m.shell){
    at(.02,'growl',.6);at(m.impact-.17,'swipe',1,.85);at(m.shell.spin-.1,'splash',.6);at(m.shell.kick,'thud',.7,1.2);
    at(m.shell.launch,'cannon',1,.8);at(m.shell.lock,'swipe',1,.62);at(m.shell.crash,'slam',1.1);at(m.shell.crash+.02,'splash',.6,.8);
  }else if(m.effect==='barrage'){
    for(const k of hits('lob'))at(k.at,'lob',.75,k.i%2?1.08:.96);
    for(const k of hits('fall'))at(k.at,'splash',.75,k.i%2?1.05:.94);
    at(m.release,'swipe',1,.75);at(m.impact,'thud',.9);at(m.slam-.18,'swipe',.9,.8);at(m.slam,'slam',.95,1.05);
  }else{
    at(.02,'bstep',.35,1.2);at(m.release,'cannon',.9);at(m.release+.03,'cannon',.5,1.12);at(m.impact,'splash',.9);
  }
  for(const k of m.markers)if(k.at===m.impact||k.event==='crash')if(isBreaker(m,k.at)){at(k.at-.75,'warn',.75);break;}
  sheets.set(move,list.sort((a,b)=>a[0]-b[0]));
  return list;
}
