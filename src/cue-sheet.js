import {rushes} from './gmax.js';
import {isBreaker} from './battle-events.js';

// [seconds from the tell, effect, volume, pitch] for each authored attack.
const sheets=new WeakMap();
export function cueSheet(move){
  let list=sheets.get(move);
  if(list)return list;
  list=[];
  const at=(t,name,gain=1,rate=1)=>list.push([t,name,gain,rate]);
  const m=move,hits=event=>m.markers.filter(k=>k.event===event);
  if(m.effect==='growth'){
    at(.04,'splash',1.3,.71);at(.12,'thud',.9,.65);at(.56,'surge',.76,.56);
    at(2.59,'shelter',.94,.76);at(3,'roar');
  }else if(m.artillery){
    if(m.breaker){
      // The charge and the moving beam follow the phase clock in sound.js.
      at(.03,'brace',.56,.7);
      at(m.release,'thunder',.51,.83);
      at(m.stop,'crush',.43,.71);
    }else{
      at(.18,'bstep',.64,.73);
      at(.76,'brace',.63,.91);
      if(m.id==='radial')at(m.release-.21,'spin',.62,.74);
      for(let j=0;j<30;j++){
        const t=m.release+j*.1;
        const radial=m.id==='radial';
        at(t,j%2?'salvoB':'salvoA',(j%5?.36:.51)*(radial?.82:1),
           (radial?1.19:.94)+.057*Math.sin(j*3.74));
      }
    }
  }else if(m.effect==='stampede'){
    for(const r of rushes){
      at(r.start+.42,'bstep',.92,.61);at(r.start+.7,'crush',.52,.69);
      at(r.go-.05,'swipe',1,.62);
      for(let j=0;j<5;j++)at(r.go+.172*j,'thud',j%2?.33:.41,.78-.08*(j%2));
      at(r.end,'slam',.68,.76);
    }
    at(m.kneel,'topple',.62,.86);
  }else if(m.deluge){
    at(0,'growl',.44,.76);
    at(m.impact-.26,'swipe',.45,.58);
    at(m.impact,'torrent',1.15);
    at(m.deluge.stop,'splash',.46,.72);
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
