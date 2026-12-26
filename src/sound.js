// Plays the battle. Files are rendered by tools/audio and embedded in the page.
// Attack sounds follow the boss's own clock, a little ahead of each contact,
// so a blow can be read by ear as well as by eye.
import {cueSheet} from './cue-sheet.js';
import battle from '../sounds/bgm-battle.mp3';
import fury from '../sounds/bgm-fury.mp3';
import field from '../sounds/bgm-field.mp3';
import victory from '../sounds/bgm-victory.mp3';
import defeat from '../sounds/bgm-defeat.mp3';
import barrier from '../sounds/barrier.mp3';
import block from '../sounds/block.mp3';
import brace from '../sounds/brace.mp3';
import bstep from '../sounds/bstep.mp3';
import burst from '../sounds/burst.mp3';
import cannon from '../sounds/cannon.mp3';
import charge from '../sounds/charge.mp3';
import clang from '../sounds/clang.mp3';
import claw from '../sounds/claw.mp3';
import crush from '../sounds/crush.mp3';
import cue from '../sounds/cue.mp3';
import dash from '../sounds/dash.mp3';
import drink from '../sounds/drink.mp3';
import enrage from '../sounds/enrage.mp3';
import fall from '../sounds/fall.mp3';
import growl from '../sounds/growl.mp3';
import guard from '../sounds/guard.mp3';
import heal from '../sounds/heal.mp3';
import hit1 from '../sounds/hit1.mp3';
import hit2 from '../sounds/hit2.mp3';
import hop from '../sounds/hop.mp3';
import hurt from '../sounds/hurt.mp3';
import jab from '../sounds/jab.mp3';
import jet from '../sounds/jet.mp3';
import lob from '../sounds/lob.mp3';
import lock from '../sounds/lock.mp3';
import parry from '../sounds/parry.mp3';
import roll from '../sounds/roll.mp3';
import shatter from '../sounds/shatter.mp3';
import slam from '../sounds/slam.mp3';
import spin from '../sounds/spin.mp3';
import splash from '../sounds/splash.mp3';
import stagger from '../sounds/stagger.mp3';
import step1 from '../sounds/step1.mp3';
import step2 from '../sounds/step2.mp3';
import step3 from '../sounds/step3.mp3';
import surge from '../sounds/surge.mp3';
import swing1 from '../sounds/swing1.mp3';
import swing2 from '../sounds/swing2.mp3';
import swipe from '../sounds/swipe.mp3';
import tail from '../sounds/tail.mp3';
import thud from '../sounds/thud.mp3';
import thunder from '../sounds/thunder.mp3';
import tired from '../sounds/tired.mp3';
import topple from '../sounds/topple.mp3';
import warn from '../sounds/warn.mp3';
import wave from '../sounds/wave.mp3';
import zap1 from '../sounds/zap1.mp3';
import zap2 from '../sounds/zap2.mp3';
import {bytes} from './asset.js';
import undertow from '../sounds/undertow.mp3';
import rampart from '../sounds/rampart.mp3';
import torrent from '../sounds/torrent.mp3';
import shelter from '../sounds/seal-stop.mp3';

const music={field,battle,fury,victory,defeat};
const effects={undertow,rampart,torrent,shelter,barrier,block,brace,bstep,burst,cannon,charge,clang,claw,crush,cue,dash,drink,enrage,fall,growl,guard,heal,hit1,hit2,hop,hurt,
  jab,jet,lob,lock,parry,roll,shatter,slam,spin,splash,stagger,step1,step2,step3,surge,swing1,swing2,swipe,tail,thud,thunder,tired,topple,warn,wave,zap1,zap2};
// Loops carry this much periodic padding at both ends. Any point inside it
// joins cleanly, whatever delay the decoder leaves in front.
const padding=.12,bars={field:48,battle:64,fury:48},hum=2;
const level={field:.235,battle:.285,fury:.225,victory:.425,defeat:.39};
// Playable boss contacts come from the move's fired markers. Misses still
// displace air, but only a registered contact adds the body impact.
const turtleBeats={
  jab:['jab'],cross:['swipe'],lowTail:['swipe'],spinCombo:['thud','swipe','swipe'],
  hammer:['slam'],shoulder:['thud'],roll:['roll'],ironCounter:['clang','swipe'],
  waterTwin:['cannon'],waterDrawback:['cannon'],hydro:['cannon'],
  surf:['wave','wave','surge'],shell:['swipe','splash','splash','slam']
};

const strikes={atk1:['hit1',.8,1.08],atk2:['hit1',.85,.98],atk3:['hit2',.7,1.15],atk4:['hit2',.75,1.05],atk5:['hit2',1,.86],
  power1:['hit1',.9,.92],power2:['hit2',1,.92],power3:['hit2',1.1,.78],counter:['hit2',.85,1],atk_heavy:['hit2',.8,1]};
const swings={atk1:['swing1',.5,1.06],atk2:['swing2',.5,1],atk3:['tail',.6,1.1],atk4:['swing1',.6,.86],atk5:['swing2',.75,.74],
  power1:['claw',.6,1],power2:['tail',.7,.85],power3:['dash',.5,1]};
// Seconds from the start of a swing to the moment the air is cut.
const lead={atk5:.12,power1:.72,power2:.98,power3:.72,atk_heavy:.27};

export function battleSound(settings){
  let ctx,master,tune,fx,duck,current,wanted='field',loops=new Map(),later=[],muted=false;
  const buffers=new Map(),recent=new Map();
  let lastMove,lastBeat=0,braced=false;
  function open(){
    if(ctx){if(ctx.state==='suspended'&&!muted)ctx.resume();return;}
    ctx=new AudioContext({latencyHint:'interactive'});
    const limiter=ctx.createDynamicsCompressor();
    Object.entries({threshold:-9,knee:8,ratio:10,attack:.002,release:.14}).forEach(([k,v])=>{limiter[k].value=v;});
    master=ctx.createGain();tune=ctx.createGain();fx=ctx.createGain();duck=ctx.createGain();
    duck.connect(tune).connect(master);fx.connect(master);master.connect(limiter).connect(ctx.destination);
    mix();
    for(const name of Object.keys(effects))load(name,effects[name]);
    const name=wanted;
    wanted=null;
    play(name);
  }
  function load(name,asset){
    // decodeAudioData takes the buffer over, so hand it a copy.
    if(!buffers.has(name))buffers.set(name,bytes(asset).then(v=>ctx.decodeAudioData(v)).then(b=>{buffers.set(name,b);return b;}));
    return buffers.get(name);
  }
  function mix(){
    if(!ctx)return;
    tune.gain.setTargetAtTime(settings.music**1.6,ctx.currentTime,.03);
    fx.gain.setTargetAtTime(settings.effects**1.6,ctx.currentTime,.03);
  }
  function play(name,fade=1.1){
    if(name===wanted)return;
    wanted=name;
    if(!ctx)return;
    const old=current;
    current=null;
    if(old){
      old.gain.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.gain.setTargetAtTime(0,ctx.currentTime,fade/3);
      old.source.stop(ctx.currentTime+fade*2);
    }
    if(!name)return;
    Promise.resolve(load('~'+name,music[name])).then(buffer=>{
      if(wanted!==name)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=buffer;
      if(bars[name]){source.loop=true;source.loopStart=padding*.9;source.loopEnd=padding*.9+bars[name];}
      const quick=name==='fury'||name==='victory'||name==='defeat';
      gain.gain.setValueAtTime(quick?level[name]:0,ctx.currentTime);
      if(!quick)gain.gain.linearRampToValueAtTime(level[name],ctx.currentTime+(name==='battle'?.5:2.5));
      source.connect(gain).connect(duck);
      source.start(0,bars[name]?padding:0);
      current={source,gain};
    });
  }
  function dip(depth,time){
    if(!ctx)return;
    const now=ctx.currentTime,g=duck.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(depth,now,.012);
    g.setTargetAtTime(1,now+time,.22);
  }
  function hit(name,gain=1,rate=1,pan=0){
    const buffer=buffers.get(name);
    if(!ctx||muted||!(buffer instanceof AudioBuffer))return;
    // The same sound twice within a frame or two only gets louder, not richer.
    const now=ctx.currentTime;
    if(now-(recent.get(name)??-1)<.035)return;
    recent.set(name,now);
    const source=ctx.createBufferSource(),g=ctx.createGain(),side=ctx.createStereoPanner();
    source.buffer=buffer;
    source.playbackRate.value=rate*(.97+.06*Math.random());
    g.gain.value=gain;
    side.pan.value=Math.max(-.8,Math.min(.8,pan));
    source.connect(g).connect(side).connect(fx);
    source.start();
  }
  function loop(name,on,gain=1,pan=0){
    let l=loops.get(name);
    if(!on||muted){
      if(l){l.gain.gain.setTargetAtTime(0,ctx.currentTime,.06);l.source.stop(ctx.currentTime+.4);loops.delete(name);}
      return;
    }
    const buffer=buffers.get(name);
    if(!ctx||!(buffer instanceof AudioBuffer))return;
    if(!l){
      const source=ctx.createBufferSource(),g=ctx.createGain(),side=ctx.createStereoPanner();
      source.buffer=buffer;source.loop=true;source.loopStart=padding*.9;source.loopEnd=padding*.9+hum;
      g.gain.value=0;
      source.connect(g).connect(side).connect(fx);
      source.start(0,padding);
      loops.set(name,l={source,gain:g,side});
    }
    l.gain.gain.setTargetAtTime(gain,ctx.currentTime,.05);
    l.side.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,pan)),ctx.currentTime,.08);
  }
  return {
    open,mix,play,
    get ready(){return !!ctx;},
    // Paused, or in a background tab: keep every clock where it is.
    hush(value){
      if(value===muted)return;
      muted=value;
      if(ctx)value?ctx.suspend():ctx.resume();
    },
    clear(){later.length=0;lastMove=null;lastBeat=0;braced=false;for(const name of [...loops.keys()])loop(name,false);},
    react(events,player,boss,az,turtle){
      if(!ctx)return;
      const dx=boss?boss.position.x-player.position.x:0,dz=boss?boss.position.z-player.position.z:0,gap=Math.hypot(dx,dz);
      const pan=gap>.01?.55*(dx*Math.cos(az)-dz*Math.sin(az))/Math.max(2.5,gap):0,near=Math.min(1,1.25/(1+.08*gap));
      for(const e of events)switch(e.type){
        case 'swing':{
          const s=swings[e.action],t=lead[e.action]??.05;
          if(e.action==='atk_heavy')later.push({at:t,name:e.level>=4?'thunder':e.level>1?'zap2':'zap1',gain:.75,rate:1.1-.05*e.level,owner:'atk_heavy'});
          else if(s)later.push({at:t,name:s[0],gain:s[1],rate:s[2],owner:e.action});
          if(e.action==='power1')later.push({at:.93,name:'claw',gain:.6,rate:1.12,owner:e.action});
          break;
        }
        case 'strike':{
          if(turtle){
            const water=['waterTwin','waterDrawback','hydro','surf'].includes(e.action);
            hit(water?'splash':e.boost?'hit2':'hit1',water?.55:.8,e.boost?.83:.97);
            if(e.boost)dip(.58,.15);
            break;
          }
          const [name,gain,rate]=strikes[e.action]??strikes.atk1;
          hit(name,gain,rate);
          if(e.volts)hit(e.action==='power3'?'thunder':'zap1',e.action==='power3'?.8:.55);
          if(gain>=1)dip(.55,.12);
          break;
        }
        case 'whiff':hit('swipe',.29,1.33);break;
        case 'rampart':hit('rampart',1);break;
        case 'shelter':hit('shelter',1);break;
        case 'parry':hit('parry',1);hit('clang',.54,1.27,pan);hit('thud',.63,.79);dip(.28,.32);break;
        case 'hurt':hit(e.heavy?'crush':'hurt',1);if(e.heavy)dip(.4,.3);break;
        case 'block':hit('block',.95);break;
        case 'shatter':hit('shatter',1);dip(.4,.3);break;
        case 'clang':hit('clang',.95,1,pan);break;
        case 'guard':hit('guard',.6);break;
        case 'tired':hit('tired',.7);break;
        case 'roll':hit('roll',.65);break;
        case 'hop':hit('hop',.65);break;
        case 'land':hit('thud',.55,1.3);break;
        case 'step':if(turtle){hit('bstep',.48);break;}hit('step'+(1+Math.floor(Math.random()*3)),e.run?.40:.22,e.run?1.1:1);break;
        case 'drink':hit('drink',.8);break;
        case 'heal':hit('heal',.7);break;
        case 'burst':hit('burst',.85);break;
        case 'lock':hit('lock',.4);break;
        case 'death':hit('fall',1);break;
        case 'tread':hit('bstep',.62*near,1,pan);break;
        case 'wake':hit('growl',.9,.86,pan);break;
        case 'enrage':hit('enrage',1,1,pan);dip(.1,1.2);break;
        case 'stagger':hit('stagger',1,1,pan);dip(.35,.7);break;
        case 'kill':hit('topple',1,1,pan);break;
        case 'cue':dip(.68,.095);hit('cue',.51,1,pan);break;
        case 'beat':for(const [t,name,gain,rate] of cueSheet(e.move))if(t>e.from&&t<=e.to){
          if(name==='torrent')dip(.22,.74);
          else if(name==='warn')dip(.51,.25);
          hit(name,gain*(name==='warn'?1:near),rate,name==='warn'?0:pan);
        }
      }
      if(turtle){
        const {move,age,fired,guarding,chargeKey}=turtle;
        if(lastMove!==move||fired.size<lastBeat){lastMove=move;lastBeat=0;}
        while(lastBeat<fired.size){
          const cue=turtleBeats[move]?.[lastBeat];
          lastBeat++;
          if(cue)hit(cue,.88,move==='waterDrawback'?.78:1);
        }
        if(guarding&&!braced)hit('brace',.85);
        braced=guarding;
        loop('jet',move==='hydro'&&fired.size>0&&age<1.84,.34);
        loop('spin',move==='shell'&&age>.95&&age<2.1,.58);
        loop('charge',chargeKey,.14);
        return;
      }
      const w=boss?.water,phase=w?.active&&w.clock.time>=0?w.clock.phase:'';
      const suction=phase==='deluge'?w.clock.time/w.clock.move.impact:0;
      loop('undertow',phase==='deluge',(.22+.51*suction)*near,pan);
      loops.get('undertow')?.source.playbackRate.setTargetAtTime(.68+.84*suction*suction,ctx.currentTime,.08);
      loop('jet',phase==='curtain'||phase==='pump'||phase==='rise',(phase==='pump'?.49:.31)*near,pan);
      loop('spin',phase==='spin'||phase==='vortex',.42*near,pan);
      loop('charge',player.combat.charging,.17);
      loop('barrier',player.guarding,.11);
    },
    // Swings are timed on the scene clock, so a hold delays them too.
    advance(dt,player){
      for(let i=later.length-1;i>=0;i--){
        const s=later[i];
        s.at-=dt;
        if(player.atk!==s.owner){later.splice(i,1);continue;}
        if(s.at<=0){hit(s.name,s.gain,s.rate);later.splice(i,1);}
      }
    }
  };
}
