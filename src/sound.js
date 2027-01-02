// Plays the battle. Files are rendered by tools/audio and embedded in the page.
// Attack sounds follow the boss's own clock, a little ahead of each contact,
// so a blow can be read by ear as well as by eye.
import {cueSheet} from './cue-sheet.js';
import boreBreath from '../sounds/temple/bore-breath.mp3';
import ramJet from '../sounds/temple/ram-jet.mp3';
import slateStomp from '../sounds/temple/slate-stomp.mp3';
import stoneShear from '../sounds/temple/stone-shear.mp3';
import orbWake from '../sounds/temple/orb-wake.mp3';
import orbReturn from '../sounds/temple/orb-return.mp3';
import citadelBreak from '../sounds/temple/citadel-break.mp3';
import giant from '../sounds/temple/citadel-champion.mp3';
import roar from '../sounds/temple/roar.mp3';
import salvoA from '../sounds/temple/salvo-a.mp3';
import salvoB from '../sounds/temple/salvo-b.mp3';
import focus from '../sounds/temple/focus.mp3';
import beam from '../sounds/temple/beam.mp3';
import jet from '../sounds/jet.mp3';
import battle from '../sounds/temple/ashen-court-edit.mp3';
import embers from '../sounds/temple/courtyard-embers.mp3';
import fury from '../sounds/temple/gale.mp3';
import field from '../sounds/temple/vigil.mp3';
import ballLock from '../sounds/temple/ball-lock.mp3';
import ballDrop from '../sounds/temple/ball-drop.mp3';
import ballShake from '../sounds/temple/ball-shake.mp3';
import ballIn from '../sounds/temple/ball-in.mp3';
import victory from '../sounds/temple/last-tide.mp3';
import defeat from '../sounds/temple/dusk.mp3';
import barrier from '../sounds/barrier.mp3';
import block from '../sounds/block.mp3';
import brace from '../sounds/brace.mp3';
import bstep from '../sounds/bstep.mp3';
import burst from '../sounds/burst.mp3';
import cannon from '../sounds/cannon.mp3';
import charge from '../sounds/charge.mp3';
import clang from '../sounds/clang.mp3';
import claw from '../sounds/claw.mp3';
import {strikeAt,dropAt,skipAt} from './pump-motion.js';
import crush from '../sounds/crush.mp3';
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
import lob from '../sounds/lob.mp3';
import lock from '../sounds/lock.mp3';
import parry from '../sounds/parry.mp3';
import tailStatic from '../sounds/temple/tail-static.mp3';
import jetTurn from '../sounds/temple/jet-turn.mp3';
import shellSurge from '../sounds/temple/shell-surge.mp3';
import pawSnap from '../sounds/temple/paw-snap.mp3';
import rimCut from '../sounds/temple/rim-cut.mp3';
import plateBreak from '../sounds/temple/plate-break.mp3';
import roundSkip from '../sounds/temple/round-skip.mp3';
import beamSplit from '../sounds/temple/beam-split.mp3';
import shellRap from '../sounds/temple/shell-rap.mp3';
import shellBoom from '../sounds/temple/shell-boom.mp3';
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
import undertow from '../sounds/temple/maelstrom.mp3';
import rampart from '../sounds/temple/breakwater.mp3';
import torrent from '../sounds/temple/pressure.mp3';
import shelter from '../sounds/temple/sea-foam.mp3';

const music={giant,field,battle,fury,victory,defeat};
import shoulderSet from '../sounds/temple/shoulder-set.mp3';
import fallingSpray from '../sounds/temple/falling-spray.mp3';
import turretSeat from '../sounds/temple/turret-seat.mp3';
import pressureVent from '../sounds/temple/pressure-vent.mp3';
import tailCoil from '../sounds/temple/tail-coil.mp3';
const effects={ballLock,ballDrop,ballShake,ballIn,shoulderSet,fallingSpray,turretSeat,pressureVent,tailCoil,boreBreath,ramJet,slateStomp,stoneShear,orbWake,orbReturn,citadelBreak,salvoA,salvoB,focus,beam,jet,roar,undertow,rampart,torrent,shelter,barrier,block,brace,bstep,burst,cannon,charge,clang,claw,crush,dash,drink,enrage,fall,growl,guard,heal,hit1,hit2,hop,hurt,
  jab,lob,lock,parry,tailStatic,jetTurn,shellSurge,pawSnap,rimCut,plateBreak,roundSkip,beamSplit,shellRap,shellBoom,
  roll,shatter,slam,spin,splash,stagger,step1,step2,step3,surge,swing1,swing2,swipe,tail,thud,thunder,tired,topple,warn,wave,zap1,zap2};
// Loops carry this much periodic padding at both ends. Any point inside it
// joins cleanly, whatever delay the decoder leaves in front.
const padding=.12,bars={field:13.8,fury:17.5},hum=2;
const level={giant:.20,field:.28,battle:.43,fury:.29,victory:.425,defeat:.39};

// A common acoustic space for close, dry contacts. Early reflections are
// sparse and asymmetric. The diffuse tail loses its top end with distance.
function stoneCourt(ctx,bus){
  const send=ctx.createGain(),room=ctx.createConvolver(),shade=ctx.createBiquadFilter();
  const ir=ctx.createBuffer(2,Math.ceil(ctx.sampleRate*1.38),ctx.sampleRate);
  let seed=33;
  for(let side=0;side<2;side++){
    const samples=ir.getChannelData(side);
    for(let i=Math.floor(.048*ctx.sampleRate);i<samples.length;i++){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      samples[i]=(seed/2147483648-1)*Math.exp(-5.1*i/ctx.sampleRate)*.017;
    }
    for(const [t,a] of [[.023,.46],[.046,-.27],[.071,.19],[.131,-.13]])
      samples[Math.floor((t+.008*side)*ctx.sampleRate)]=a;
  }
  room.normalize=false;room.buffer=ir;
  shade.type='lowpass';shade.frequency.value=3700;
  send.gain.value=.22;
  send.connect(room).connect(shade).connect(bus);
  return send;
}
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

// Contact is sharp and close to the player. Recoil is lower and panned
// toward the shell. Gate the short accents before the next 375 ms beat.
const responses={
  orb:    [['orbReturn',1.16,1,.29],['shellRap',.88,.94,.16]],
  jab:    [['pawSnap',.94,1.07,.16],['shellRap',.69,1.14,.17]],
  sweep:  [['rimCut',.98,1,.24],['shellRap',.81,.88,.23]],
  heavy:  [['plateBreak',1,.98,.28],['shellBoom',.82,.96,.32]],
  drop:   [['jetTurn',.88,1.27,.17],['shellSurge',.7,1.23,.20]],
  wave:   [['jetTurn',1.02,.91,.32],['shellSurge',.94,.93,.57]],
  bullet: [['roundSkip',1.08,1.04,.22],['shellRap',.91,.85,.26]],
  beam:   [['beamSplit',1.2,1,.38],['shellBoom',1,.85,.49]]
};
const impactBeds=new Set(['splash','thud','slam','surge']);
// Play the supplied recording from frame zero. The repeated passage matches
// at 85.816 s and 168.7988125 s. Blend only the 80 ms before the later cut,
// in memory, once per decode. Use the context's native sample rate.
// A single decoded source crosses the intro/body boundary without a second
// decoder or a timer. The giant score repeats bars 11–53 only.
const loops48={battle:[85.816,3983175,.08],giant:[675000/48000,2902500,.012]};
function scoreLoop(buffer,[from,length,blend]){
  const sr=buffer.sampleRate,start=Math.round(from*sr);
  const end=start+Math.round(length*sr/48000),width=Math.round(blend*sr);
  if(end>=buffer.length)return null;
  for(let ch=0;ch<buffer.numberOfChannels;ch++){
    const x=buffer.getChannelData(ch);
    for(let i=0;i<width;i++){
      const w=.5-.5*Math.cos(Math.PI*i/(width-1));
      x[end-width+i]+=w*(x[start-width+i]-x[end-width+i]);
    }
  }
  return [start/sr,end/sr];
}

export function battleSound(settings){
  let ctx,master,tune,fx,duck,current,wanted='field',loops=new Map(),later=[],muted=false;
  const buffers=new Map(),recent=new Map();
  let room,waterFilter,pressure,ambience,waiting=false;
  const repeats=new Map();
  let lastMove,lastBeat=0,braced=false,lastStep=0;
  function open(){
    if(ctx){if(ctx.state==='suspended'&&!muted)ctx.resume();return;}
    ctx=new AudioContext({latencyHint:'interactive'});
    const limiter=ctx.createDynamicsCompressor();
    Object.entries({threshold:-9,knee:8,ratio:10,attack:.002,release:.14}).forEach(([k,v])=>{limiter[k].value=v;});
    master=ctx.createGain();tune=ctx.createGain();fx=ctx.createGain();duck=ctx.createGain();
    duck.connect(tune).connect(master);fx.connect(master);master.connect(limiter).connect(ctx.destination);
    room=stoneCourt(ctx,fx);
    waterFilter=ctx.createBiquadFilter();
    waterFilter.type='lowpass';waterFilter.frequency.value=17000;waterFilter.Q.value=-2;
    waterFilter.connect(fx);
    mix();
    for(const name of Object.keys(effects))load(name,effects[name]);
    const name=wanted;
    wanted=null;
    play(name);
  }
  function load(name,asset){
    // decodeAudioData takes the buffer over, so hand it a copy.
    if(!buffers.has(name))buffers.set(name,bytes(asset).then(v=>ctx.decodeAudioData(v)).then(b=>{
      const key=name.slice(1);
      if(name[0]==='~'&&loops48[key])repeats.set(key,scoreLoop(b,loops48[key]));
      buffers.set(name,b);return b;
    }));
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
      const repeat=repeats.get(name);
      if(repeat){source.loop=true;[source.loopStart,source.loopEnd]=repeat;}
      const quick=name==='battle'||name==='giant'||name==='fury'||name==='victory'||name==='defeat';
      gain.gain.setValueAtTime(quick?level[name]:0,ctx.currentTime);
      if(!quick)gain.gain.linearRampToValueAtTime(level[name],ctx.currentTime+(name==='battle'?.5:2.5));
      source.connect(gain).connect(duck);
      source.start(0,bars[name]?padding:0);
      current={source,gain,name};
    });
  }
  function dip(depth,time){
    if(!ctx)return;
    const now=ctx.currentTime,g=duck.gain;
    g.cancelScheduledValues(now);
    g.setTargetAtTime(depth,now,.012);
    g.setTargetAtTime(1,now+time,.22);
  }
  function hit(name,gain=1,rate=1,pan=0,tail=0,hold=.36){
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
    if(tail){
      g.gain.setValueAtTime(gain,now+tail*hold);
      g.gain.exponentialRampToValueAtTime(.0001,now+tail);
    }
    side.pan.value=Math.max(-.8,Math.min(.8,pan));
    source.connect(g).connect(side).connect(fx);
    if(!['ballLock','ballShake','ballDrop','step1','step2','step3','lock','shelter','rampart','salvoA','salvoB'].includes(name))side.connect(room);
    source.start();
    if(tail)source.stop(now+tail);
  }
  // Long attack recordings follow simulation time, including
  // deliberate slow motion, hit holds, and an audio context unlocked late.
  function attackBed(w,phase,near,pan,speed){
    const name=phase==='deluge'?'undertow':phase==='torrent'?'torrent':
      phase==='zero'?'focus':phase==='laser'?'beam':null;
    const age=name?w.clock.time-(name==='torrent'?w.flood.impact:name==='beam'?w.clock.move.release:0):0;
    const rate=name==='undertow'?.816:1;
    if(pressure&&(name!==pressure.name||age<pressure.age-.05||!name)){
      pressure.gain.gain.setTargetAtTime(0,ctx.currentTime,.044);
      pressure.source.stop(ctx.currentTime+.19);
      pressure=null;
    }
    const b=buffers.get(name);
    if(!name||muted||!(b instanceof AudioBuffer))return;
    if(!pressure){
      const source=ctx.createBufferSource(),gain=ctx.createGain(),side=ctx.createStereoPanner();
      source.buffer=b;
      source.connect(gain).connect(side).connect(waterFilter);
      source.playbackRate.value=rate*speed;
      gain.gain.value=name==='beam'?.92*near:.01;
      source.start(0,age*rate);
      pressure={source,gain,side,name,age};
    }
    const jet=name==='torrent',safe=jet&&w.flood.covered,now=ctx.currentTime;
    pressure.source.playbackRate.setTargetAtTime(rate*speed,now,.012);
    pressure.age=age;
    waterFilter.frequency.setTargetAtTime(safe&&jet?1650:16200,now,.05);
    pressure.side.pan.setTargetAtTime(pan,now,.065);
    const level=jet?(safe?.69:1.06):name==='focus'?.74:.94;
    pressure.gain.gain.setTargetAtTime(level*near,now,.028);
  }
  function loop(name,on,gain=1,pan=0){
    let l=loops.get(name);
    if(!on||muted){
      if(l){l.gain.gain.setTargetAtTime(0,ctx.currentTime,.06);l.source.stop(ctx.currentTime+.4);loops.delete(name);}
      return;
    }
    // Jet has its own seamless loop. The muzzle attack plays once.
    const buffer=buffers.get(name);
    if(!ctx||!(buffer instanceof AudioBuffer))return;
    if(!l){
      const source=ctx.createBufferSource(),g=ctx.createGain(),side=ctx.createStereoPanner();
      source.buffer=buffer;source.loop=true;source.loopStart=padding*.9;source.loopEnd=source.loopStart+hum;
      g.gain.value=0;
      source.connect(g).connect(side).connect(fx);
      if(name==='charge')source.playbackRate.value=.74;
      source.start(0,source.loopStart);
      loops.set(name,l={source,gain:g,side});
    }
    l.gain.gain.setTargetAtTime(gain,ctx.currentTime,.05);
    l.side.pan.setTargetAtTime(Math.max(-.8,Math.min(.8,pan)),ctx.currentTime,.08);
  }
  return {
    open,mix,play,
    capture:(name,gain,rate)=>hit(name,gain,rate),
    clash(phase,previous,won,from,to,giant){
      if(won&&to>=strikeAt){
        const crossed=t=>from<t&&to>=t;
        if(crossed(strikeAt)){
          hit('zap2',.76,1.07,.24);
          hit('stagger',.71,giant?.84:1,.23);
          dip(.27,.32);
        }
        if(crossed(dropAt))hit('crush',.92,giant?.77:.94,.05);
        if(crossed(skipAt))hit('thud',.48,giant?.86:1.09,.12);
      }
      if(phase!==previous){
        if(phase==='cut'){hit('roar',.91,.93,.42);hit('zap1',.43,.91,-.55);}
        if(phase==='push'){hit('thunder',.64,1.14,-.45);hit('cannon',.64,.93,.45);}
        if(phase==='burst')hit(won?'thunder':'splash',.9,.78,won?.55:-.55);
      }
      loop('jet',phase==='push',.39,.35);
      loop('charge',phase==='cut'||phase==='push',phase==='cut'?.27:.39,-.38);
    },
    // Predecode without ever routing the score to the output before input.
    prepare(){
      wanted=null;
      waiting=true;
      open();
      const air=Promise.resolve(load('~air',embers)).then(buffer=>{
        if(!waiting)return;
        const source=ctx.createBufferSource(),gain=ctx.createGain();
        source.buffer=buffer;source.loop=true;
        source.loopStart=.12;source.loopEnd=12.12;
        gain.gain.setValueAtTime(0,ctx.currentTime);
        gain.gain.linearRampToValueAtTime(.235,ctx.currentTime+.55);
        source.connect(gain).connect(fx);
        source.start(0,.12);
        ambience={source,gain};
      });
      return Promise.allSettled([air,load('~battle',battle)]);
    },
    engage(){
      waiting=false;
      open();
      if(ambience){
        const now=ctx.currentTime,vol=ambience.gain.gain;
        vol.cancelScheduledValues(now);
        vol.setTargetAtTime(0,now,.063);
        ambience.source.stop(now+.38);
        ambience=null;
      }
      play('battle');
    },
    prepareGiant(){
      if(ctx&&!buffers.has('~giant'))load('~giant',giant).catch(()=>buffers.delete('~giant'));
    },
    get ready(){return !!ctx;},
    get track(){return current?.name??'';},
    // Paused, or in a background tab: keep every clock where it is.
    hush(value){
      if(value===muted)return;
      muted=value;
      if(ctx)value?ctx.suspend():ctx.resume();
    },
    clear(){later.length=0;lastMove=null;lastBeat=0;braced=false;for(const name of [...loops.keys()])loop(name,false);if(pressure)attackBed(null,'',0,0,1);},
    react(events,player,boss,az,turtle,speed=1){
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
          if(e.waterReturn){
            hit('shellSurge',.72+.18*near,1,pan);dip(.63,.12);
            break;
          }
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
        case 'rampart':hit('rampart',.89);dip(.56,.24);break;
        case 'shelter':hit('shelter',.85);break;
        case 'tailCharge':hit('tailStatic',.44,1,0,Math.min(.14,e.lead));break;
        case 'parry':
          if(e.profile){
            const {kind,giant,low,side,size}=e.profile;
            const [name,gain,rate,tail]=responses[kind][0];
            hit(name,gain,rate*(low?.85:giant?.92:1),pan*.23+side*.07,tail);
            dip(size<.9?.48:.32,tail*.59);
          }else if(e.reflection){hit('jetTurn',1.04,1,pan*.23);dip(.32,.18);}
          else{hit('parry',.91,.97,pan*.28);hit('thud',.58,.76);dip(.22,.32);}
          break;
        case 'recoil':{
          const {kind,giant}=e.profile;
          const [name,gain,rate,tail]=responses[kind][1];
          hit(name,gain*(.7+.30*near),rate*(giant?.89:1),pan,tail);
          break;
        }
        case 'hurt':hit(e.heavy?'crush':'hurt',e.heavy?.83:.71,e.heavy?.85:.94,pan*.4);if(e.heavy)dip(.4,.3);break;
        case 'block':hit('block',.95);break;
        case 'backfire':
          hit('citadelBreak',e.move.id==='rally'?1.13:.87,e.move.id==='rally'?.88:1.12,pan);
          dip(.23,.52);break;
        case 'shatter':hit('shatter',1);dip(.4,.3);break;
        case 'clang':hit('clang',.95,1,pan);break;
        case 'guard':hit('guard',.6);break;
        case 'tired':hit('tired',.7);break;
        case 'roll':hit('roll',.65);break;
        case 'hop':hit('hop',.65);break;
        case 'land':hit('thud',.55,1.3);break;
        case 'step':
          if(turtle){hit('bstep',.48);break;}
          lastStep=(lastStep+1+Math.floor(Math.random()*2))%3;
          hit('step'+(1+lastStep),e.run?.32:.19,e.run?1.1:1);
          break;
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
        case 'beat':for(const [t,name,gain,rate,wind] of cueSheet(e.move))if(t>e.from&&t<=e.to){
          if(wind){
            // A short physical preparation has its own envelope. Leave the contact transient clear.
            hit(name,gain*Math.max(.68,near),rate,pan+wind.side,wind.tail,.71);
            continue;
          }
          if(e.reflected&&name==='splash')continue;
          if(e.move.fortress){
            if(e.move.id==='rally'&&boss.water.fort?.failAt!=null)continue;
            if(e.move.id==='echo'&&name==='stoneShear'&&Math.abs(t-e.deflected)<.032)continue;
            const s=e.move.id==='echo'?(rate===.94?-.29:rate===1.13?.29:0):0;
            const soft=Math.abs(t-e.deflected)<.032?.41:1;
            const volume=name==='boreBreath'?Math.max(.84,near):Math.max(.65,near);
            const cut=e.move.id==='rally'&&name==='ramJet'?.108:name==='slateStomp'?.36:0;
            hit(name,gain*volume*soft,rate,pan+s,cut);
            if(name==='warn')dip(.51,.25);
            continue;
          }
          if(Math.abs(t-e.deflected)<.032&&impactBeds.has(name))continue;
          if(name==='roar'){hit('roar',1.18,.94,pan);dip(.48,.89);continue;}
          if(name==='torrent'){dip(.22,.84);continue;}
          else if(name==='warn')dip(.51,.25);
          if(name==='salvoA'||name==='salvoB'){
            const time=t-e.move.release;
            const spread=e.move.id==='radial'?.41*Math.sin(time*6.28):name==='salvoA'?-.11:.11;
            hit(name,gain*near,rate,pan+spread);
            continue;
          }
          if(name==='cannon'){
            hit('torrent',.76*gain*near,rate*1.13,pan,.63);
            hit('cannon',.32*gain*near,rate*.79,pan);
          }else if(name==='wave'||name==='surge'||name==='splash'){
            const small=name==='splash';
            hit('shelter',gain*near*(small?.42:.69),rate*(small?1.47:.87),pan,small?.68:1.7);
            hit(name,.36*gain*near,rate,pan);
          }else hit(name,gain*(name==='warn'?1:near),rate,name==='warn'?0:pan);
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
      attackBed(w,phase,near,pan,speed);
      loop('jet',phase==='curtain'||phase==='pump'||phase==='rise'&&!!w.shell,(phase==='pump'?.49:.31)*near,pan);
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
