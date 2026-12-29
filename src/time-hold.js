import {onBeat} from './boss-rhythm.js';
// Weight. A blow holds the whole scene for a few frames, a parry or a kill
// stretches time after it, and the camera carries what is left as shake.
// Only the display's clock is scaled. The simulation keeps its own timings.
// Drills stay `steady`: their boss keeps the written beat, so only shake is left.
const weight={
  atk1:[.034,.10],atk2:[.040,.12],atk3:[.052,.20],atk4:[.050,.22],atk5:[.088,.46],
  power1:[.046,.18],power2:[.098,.42],power3:[.122,.58],atk_heavy:[.080,.36],counter:[.040,.22]
};
const clamp=v=>Math.max(0,Math.min(1,v));

export function timeHold({calm=false,steady=false}={}){
  let hold=0,slow=0,length=0,rate=1,trauma=0,clock=0;
  const stop=s=>{if(!steady)hold=Math.min(.17,Math.max(hold,s));};
  const stretch=(s,r)=>{if(!steady&&s>slow){slow=length=s;rate=r;}};
  const jolt=v=>{trauma=clamp(Math.max(trauma,v)+.15*Math.min(trauma,v));};
  return {
    reset(){hold=slow=trauma=0;},
    react(events,near=0){
      // A combo must keep the same wall-clock cadence after hit, deflect
      // and miss. Preserve the recoil; only an interruption can stop time.
      const chain=events.some(e=>e.type==='beat'&&onBeat(e.move)&&e.to<e.move.recover);
      for(const e of events)switch(e.type){
        case 'strike':{
          const [s,j]=weight[e.action]??weight.atk1,k=e.action==='atk_heavy'?.8+.14*e.level:1;
          if(!chain)stop(s*k);
          jolt(j*k);
          break;
        }
        case 'hurt':if(!chain)stop(e.heavy?.125:.062);jolt(e.heavy?.85:.48);break;
        case 'backfire':jolt(.85);break;
        case 'rampart':jolt(.42);break;
        case 'shelter':stop(.082);jolt(.64);break;
        case 'block':if(!chain)stop(.045);jolt(.3);break;
        case 'shatter':if(!chain){stop(.12);stretch(.30,.45);}jolt(.7);break;
        case 'parry':if(!chain){stop(.094);stretch(.24,.39);}jolt(calm?.22:.64);break;
        case 'clang':if(!chain)stop(.08);jolt(.36);break;
        case 'stagger':stop(.14);stretch(.42,.38);jolt(.75);break;
        case 'death':stop(.16);stretch(.95,.30);jolt(.8);break;
        case 'kill':stop(.17);stretch(1.25,.20);jolt(.9);break;
        case 'enrage':jolt(.6);break;
        case 'tread':jolt(.15*near);break;
        case 'rumble':jolt(e.force*(.35+.65*near));break;
      }
    },
    // Real seconds in, scene seconds out.
    advance(dt){
      clock+=dt;
      trauma=Math.max(0,trauma-dt*1.9);
      let out=0;
      const h=Math.min(hold,dt);
      hold-=h;
      dt-=h;
      const s=Math.min(slow,dt);
      if(s){
        // Let go gradually over the last fifth of a second.
        out+=s*(rate+(1-rate)*(1-clamp(slow/Math.min(.2,length))));
        slow-=s;
        dt-=s;
      }
      return out+dt;
    },
    get holding(){return hold>0;},
    // Offsets in sprite dots. Two detuned sines never repeat on screen.
    shake(){
      const a=(calm?1.4:5.2)*trauma*trauma;
      return {x:a*(Math.sin(clock*71)+.6*Math.sin(clock*113+1))*.62,y:a*(Math.sin(clock*83+2)+.6*Math.sin(clock*127))*.62};
    },
    get rattle(){return hold>0?Math.round(2.2*Math.sin(clock*190)):0;}
  };
}
