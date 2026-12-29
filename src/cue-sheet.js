import {rallyBlast} from './fortress.js';
import {rushes} from './gmax.js';
import {isBreaker} from './battle-events.js';

// [seconds from the tell, effect, volume, pitch] for each authored attack.
const sheets=new WeakMap();
export function cueSheet(move){
  let list=sheets.get(move);
  if(list)return list;
  list=[];
  const at=(t,name,gain=1,rate=1)=>list.push([t,name,gain,rate]);
  // Lead is measured to the first 50% peak, corrected for playback speed.
  // The last field gates only the wind-up. Never shorten the contact sound.
  const half={shoulderSet:22,fallingSpray:16,turretSeat:32,pressureVent:24,tailCoil:22,
    swipe:65,roll:37,splash:37,boreBreath:15,spin:3,ramJet:11};
  const prep=(contact,lead,name,gain,rate,tail,side=0)=>{
    const start=contact-lead-half[name]/(1000*rate);
    list.push([start,name,gain,rate,{contact,tail,side}]);
  };
  const m=move,hits=event=>m.markers.filter(k=>k.event===event);
  if(m.fortress){
    const echo=m.id==='echo',orb=m.id==='rally';
    if(m.id==='gauntlet')prep(m.beats[3].at,.416,'pressureVent',1.02,.94,.302,.27);
    if(echo){
      // The call and the response are three seconds apart, including the pickups.
      for(const {at:t,i} of m.beats)at(t-3,'boreBreath',1.04,[.94,1.13,1.29,.74][i]);
    }else if(orb){
      at(.11,'brace',.57,.71);at(.62,'boreBreath',.65,.62);
      at(1.35,'boreBreath',.98,.81);at(1.84,'swipe',.61,.74);
    }else if(m.id==='gauntlet'){
      at(.23,'brace',.61,.74);at(1.81,'growl',.49,.72);at(2.11,'boreBreath',.74,.61);
    }else if(m.id==='march'){
      at(.36,'growl',.59,.71);at(2.97,'brace',.56,.67);
    }else{
      at(.19,'boreBreath',.81,.61);at(1.27,'ramJet',.81,.76);at(3.48,'growl',.43,.66);
    }
    for(const {at:t,i} of hits('launch')){
      if(echo)at(t,'ramJet',i===3?1:.76,[.94,1.13,1.29,.74][i]);
      else{
        at(t,'orbWake',i?.66:.94,.84+.14*i);
        // Keep the original pickup. A short pressure crack follows the flash.
        at(rallyBlast(m.beats[i].at),'ramJet',.92,1.08+.045*i);
      }
    }
    for(const {at:t,i} of m.beats){
      if(orb)continue;
      if(echo)at(t,'stoneShear',i===3?.69:.46,1.4);
      else if(m.id==='fault')at(t,'stoneShear',i===3?1.08:.83,i===3?.69:.94+.065*i);
      else{
        if(m.id==='gauntlet'&&i<3)prep(t,i===1?.416:.50,'ramJet',i===2?.7:(i===1?.83:.54),i===2?.73:1.18,.232,i===2?0:i?.33:-.25);
        if(m.id==='march'&&i>=4)prep(t,.416,i===4?'shoulderSet':'boreBreath',i===4?1.26:1.13,i===4?.76:.64,.27,i===4?-.38:.22);
        at(t,i===3&&m.id==='gauntlet'?'stoneShear':'slateStomp',.95,i%2?.88:1.04);
      }
    }
  }else if(m.effect==='growth'){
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
      const radial=m.id==='radial';
      for(const shot of hits('burst').slice(1))
        prep(shot.at,.50,'turretSeat',1.14,radial?1.23:.81,.29,radial?.3:-.2);
      for(let j=0;j<30;j++){
        const t=m.release+j*.1;
        // Keep all 30 tracers on the original clock. Dip only the decorative reports.
        const local=j%10;
        const nearSeat=j>=9&&j<=22&&(local===9||local<3);
        const room=nearSeat?.33:j>=9&&local===5?.52:1;
        at(t,j%2?'salvoB':'salvoA',room*(j%5?.36:.51)*(radial?.82:1),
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
      at(m.signal,'wave',.77,1.3);prep(m.iron.cyclone,.5,'spin',.94,1.12,.46);at(m.iron.cyclone,'surge',.82);
    }else{at(m.release-.05,'swipe',1,.8);at(m.impact,'thud',1);prep(m.iron.slap,.5,'swipe',.94,1.04,.37,-.2);at(m.iron.slap,'thud',.8,1.15);}
  }else if(m.boxing){
    const {strikes,low,kind}=m.boxing;
    for(const {at:t,event,i} of strikes){
      if(i===0)prep(t,.50,'shoulderSet',1.04,.98,.226,-.16);
      else if(event==='cross')prep(t,.50,'swipe',.97,.82,.41,.17);
      else if(event==='tumble')prep(t,.50,'roll',.93,.93,.37);
      else if(event==='tail')prep(t,.657,'tailCoil',1.11,.86,.213,-.3);
      else if(event==='jab')at(t-.10,'jab',.8);
      else if(event==='low')at(low.start,'swipe',1,.7);
      else at(t-.17,'swipe',.95,event==='hook'?1.25:1);
      if(event==='tumble'){at(t,'slam',.55,1.2);at(t+.36,'thud',.7);}
      if(event==='shoulder')at(t-.3,'bstep',.8);
    }
    if(kind==='spin')at(strikes[4].at+.33,'thud',.6,.85);
  }else if(m.shell){
    prep(hits('whirl')[1].at,.50,'splash',.86,1.37,.34,.22);
    at(.02,'growl',.6);prep(m.impact,.5,'swipe',.98,.85,.41);at(m.shell.spin-.1,'splash',.6);at(m.shell.kick,'thud',.7,1.2);
    at(m.shell.launch,'cannon',1,.8);at(m.shell.lock,'swipe',1,.62);at(m.shell.crash,'slam',1.1);at(m.shell.crash+.02,'splash',.6,.8);
  }else if(m.effect==='barrage'){
    const drops=hits('fall');
    // Two falling shells are audible at the same 375 ms spacing. Both
    // start in the air before the preceding impact, then fade out.
    prep(drops[0].at,.705,'fallingSpray',.86,.91,.191,-.35);
    prep(drops[1].at,.705,'fallingSpray',1.03,1.16,.235,.35);
    for(const k of hits('lob'))at(k.at,'lob',.75,k.i%2?1.08:.96);
    for(const k of hits('fall'))at(k.at,'splash',.75,k.i%2?1.05:.94);
    at(m.release,'swipe',1,.75);at(m.impact,'thud',.9);prep(m.slam,.416,'shoulderSet',1.13,.78,.232,.28);at(m.slam,'slam',.95,1.05);
  }else{
    at(.02,'bstep',.35,1.2);at(m.release,'cannon',.9);at(m.release+.03,'cannon',.5,1.12);at(m.impact,'splash',.9);
  }
  for(const k of m.markers)if(isBreaker(m,k.at)){at(k.at-.75,'warn',.75);break;}
  sheets.set(move,list.sort((a,b)=>a[0]-b[0]));
  return list;
}
