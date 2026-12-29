import {fortressPhase} from './fortress.js';
import {firePhase} from './gmax-fire.js';
import {bossBpm,checkCadence} from './boss-rhythm.js';
import {giantPhase,growth,stampede} from './gmax.js';

// All times in the authored score are beats measured from the first tell.
// A move owns a visible posture, a final cue, and a guaranteed punish window.
export const blastoiseScore={
  bpm:bossBpm,leadIn:2,order:['twin','twin','drawback'],range:{min:9,id:'barrage'},
  close:{max:3.2,id:'shell',alternate:'iron',basic:'boxing'},middle:'hydro',tide:'surf',
  moves:{
    deluge:{
      tell:'두 팔로 물을 끌어올려 양 포신과 입에 압축',effect:'deluge',
      poses:[[0,1],[1.5,4],[2.4,2],[4,3],[8,4]],
      signal:9,release:10,impact:10,stop:16,recover:21,next:22
    },
    twin:{
      tell:'양 포신을 함께 내려 조준',effect:'water',
      poses:[[0,1],[.65,2],[1.4,3],[2.2,4]],
      signal:2.6,release:3,impact:4,recover:6,next:8
    },
    drawback:{
      tell:'깊이 숙인 뒤 포신을 다시 들어 올림',effect:'water',
      poses:[[0,2],[.35,3],[.75,4],[1.4,3],[1.7,2],[2,1],[2.85,2],[3.1,3],[3.3,4]],
      draw:2.25,signal:3.1,release:3.5,impact:4.5,recover:6.5,next:8
    },
    hydro:{
      tell:'두 손을 짚고 양 포신을 바깥으로 벌림',effect:'hydro',
      poses:[[0,1],[.28,2],[.56,3],[.84,4],[1.18,5],[1.48,6]],
      signal:9.56,release:10,impact:10,recover:15.2,next:15.6,
      hydro:{open:1.6,close:4,stop:11.6}
    },
    surf:{
      tell:'양손을 머리 위로 들고 포구를 땅으로 기울임',effect:'surf',
      poses:[[0,1],[.28,2],[.6,3],[.94,4],[1.3,5],[1.68,6]],
      signal:2,release:2.5,impact:14.5,recover:18,next:18.5,
      surf:{peak:5.5,reverse:6.5,gather:8.5,inside:1,outside:9,blast:4.8}
    },
    boxing:{
      tell:'양 주먹을 볼 옆에 붙이고 왼손으로 두 번 찌름',effect:'boxing',
      poses:[[0,1],[.22,2],[.48,3],[.74,4]],
      signal:1.06,release:1.3,impact:1.5,recover:10,next:10.5,
      boxing:{jab:2.5,split:2.9,pivot:4,roll:[5,6.5],spin:[3.5,4.5,5.25],
        low:{start:9.44,end:10.56,recover:12.4,next:13}}
    },
    iron:{
      tell:'발을 벌리고 돌아서며 등껍질을 세움',effect:'iron',
      poses:[[0,1],[.3,2],[.54,3],[.86,4],[1,5]],
      signal:4,release:8,impact:8.5,recover:13,next:14,
      iron:{open:1,slap:10.5,wind:1.6,spin:1.36,unwind:1.1,radius:3.7}
    },
    shell:{
      tell:'오른팔을 뒤로 크게 빼고 반대쪽으로 체중 이동',effect:'shell',
      poses:[[0,1],[.24,2],[.52,3],[.86,4],[1.2,5]],
      signal:1.2,release:1.56,impact:2,recover:19.3,next:20.5,
      shell:{settle:3.44,spin:4,turn:1.5,contact:.5,kick:7,launch:13,apex:16,lock:16,crash:17}
    },
    barrage:{
      tell:'양 포신을 위로 세운 뒤 걸어오며 교대로 발사',effect:'barrage',
      poses:[[0,1],[.45,2],[3.66,5],[3.86,6],[4.06,7]],
      signal:3.7,release:4.2,impact:6,recover:12,next:13,
      volley:{first:1.6,count:4,intervalSeconds:.3,fall:7,fallBeats:.75,slamDelay:.5,stride:.72,recoil:.11}
    }
  }
};

// Count only dedicated charging time, excluding approach, travel and recovery.
export const minBreakerCharge=3;
function breaker(move){
  const start=move.hydro?.close??move.surf?.gather??move.shell?.kick??(move.iron?move.signal:null);
  if(start==null)return null;
  const release=move.shell?.launch??(move.surf?move.impact:move.release);
  const minimum=move.iron?2:minBreakerCharge;
  if(release-start<minimum-1e-9)throw Error(move.id+'의 가드 불능 공격은 '+minimum+'초 이상 충전해야 합니다.');
  return {start,release,hit:move.shell?.crash??move.impact};
}

// The legacy sprite sheets keep their baked timing. Only stretch the windup,
// keeping the launch, hit and recovery cels at their original speed.
export function sheetTime(move,t){
  const b=move.breaker;
  if(!b||t<=b.start)return t;
  if(move.shell){
    const {kick,launch,lock,crash}=move.shell;
    if(t<launch)return kick+.5*(t-kick)/(launch-kick);
    if(t<lock)return 4+1.44*(t-launch)/(lock-launch);
    return t<crash?5.44+.31*(t-lock)/(crash-lock):5.75+t-crash;
  }
  const span=move.iron ? .5 : .75;
  return b.start+span*Math.min(1,(t-b.start)/(b.release-b.start))+Math.max(0,t-b.release);
}

export function compileScore({bpm,leadIn,order,moves,range,close,middle,tide}){
  if(!(bpm>0&&Number.isFinite(bpm)&&leadIn>=0&&Number.isFinite(leadIn)&&order.length))
    throw Error('박자와 시작 시간을 확인하세요.');
  const beat=60/bpm,tells=new Set(),silhouettes=new Set();
  const catalog=new Map();
  for(const [id,move] of Object.entries(moves)){
    const {tell,poses,signal,release,impact,recover,next}=move;
    const signature=move.effect+'/'+poses.filter(([at],i)=>at<signal&&(!i||poses[i-1][1]!==poses[i][1])).map(([,pose])=>pose).join(',');
    if(!tell||!move.effect||tells.has(tell)||silhouettes.has(signature))
      throw Error(id+'의 준비 자세가 없거나 다른 공격과 겹칩니다.');
    tells.add(tell);
    silhouettes.add(signature);
    if(!(poses[0]?.[0]===0&&poses.every(([at,pose],i)=>at<release&&Number.isInteger(pose)&&pose>0&&
      (!i||at>poses[i-1][0]))&&signal>0&&release>signal&&impact>=release&&
      recover>impact&&next>=recover&&Number.isFinite(next)&&Number.isInteger(impact*2)))
      throw Error(id+'의 자세·신호·발사·판정·회복 순서를 확인하세요.');
    const markers=[{at:release*beat,event:'release'},{at:impact*beat,event:'impact'}];
    let march,shell,hydro,iron,surf;
    if(move.surf){
      const {peak,reverse,gather,inside,outside,blast}=move.surf;
      if(!(release<peak&&peak<reverse&&reverse<gather&&gather<impact&&
        inside>0&&inside<blast&&blast<outside&&Number.isFinite(outside)))
        throw Error(id+'의 파도·역류·폭발 시각과 반경을 확인하세요.');
      surf={peak:peak*beat,reverse:reverse*beat,gather:gather*beat,inside,outside,blast};
      checkCadence(id,[surf.peak,surf.reverse]);
      checkCadence(id,[surf.gather,impact*beat]);
      // Both crests are moving hitboxes. Sample the same clock in combat
      // and rendering, including the exact endpoints of both passes.
      for(const [i,a,b] of [[0,release*beat,surf.peak],[1,surf.reverse,surf.gather]]){
        for(let n=0;a+n/60<b-1e-9;n++)markers.push({at:a+n/60,event:'wave',i});
        markers.push({at:b,event:'wave',i});
      }
      markers[1].i=2;
    }
    if(move.iron){
      const {open,slap,wind,spin,unwind,radius}=move.iron;
      if(!(open>0&&open<signal&&signal<release&&release<impact&&impact<slap&&slap<recover&&unwind>0&&wind>.44&&spin>0&&radius>0))
        throw Error(id+'의 철벽·들이받기·후속타 순서를 확인하세요.');
      const cyclone=(signal+wind)*beat;
      iron={open:open*beat,slap:slap*beat,unwind:unwind*beat,cyclone,settle:cyclone+spin*beat,radius};
      markers[1].i=0;
      markers.push({at:iron.slap,event:'slap',i:1});
    }
    if(move.hydro){
      const {open,close,stop}=move.hydro;
      if(!(open>0&&open<close&&close<signal&&release===impact&&impact<stop&&stop<recover))
        throw Error(id+'의 봉쇄·충전·분사 시각을 확인하세요.');
      hydro={open:open*beat,close:close*beat,stop:stop*beat};
      // A fast roll can cross a moving stream between two display frames.
      // Split player integration at the same fixed samples on every device.
      for(let i=0;hydro.open+i/60<hydro.close-1e-9;i++)
        markers.push({at:hydro.open+i/60,event:'curtain'});
      for(let i=1;impact*beat+i/60<hydro.stop-1e-9;i++)
        markers.push({at:impact*beat+i/60,event:'pump'});
      markers.push({at:hydro.close,event:'charge'},{at:hydro.stop,event:'vent'});
    }
    if(move.shell){
      const {settle,spin,turn,contact,kick,launch,apex,lock,crash}=move.shell;
      if(!(impact<settle&&settle<spin&&contact>0&&contact<turn&&spin+2*turn===kick&&
        kick<launch&&launch<apex&&apex===lock&&lock<crash&&crash<recover))
        throw Error(id+'의 두 바퀴와 이륙·착지 순서를 확인하세요.');
      shell=Object.fromEntries(Object.entries(move.shell).map(([key,value])=>[key,value*beat]));
      markers[1].i=0;
      for(let i=0;i<2;i++)markers.push({at:(spin+turn*i+contact)*beat,event:'whirl',i:i+1});
      // Split player integration at takeoff and at the final target sample,
      // even if a long render frame straddles either beat.
      markers.push({at:shell.launch,event:'launch'},{at:shell.lock,event:'lock'},
        {at:shell.crash,event:'crash',i:3});
    }
    if(move.volley){
      const {first,count,intervalSeconds,fall,slamDelay,stride,recoil}=move.volley;
      const spacing=move.volley.fallBeats*beat;
      const slam=fall*beat+(count-1)*spacing+slamDelay;
      if(!(Number.isInteger(count)&&count>0&&intervalSeconds>0&&first>0&&first*beat+(count-1)*intervalSeconds<release*beat&&
        fall>impact&&slamDelay>0&&slam<recover*beat))throw Error(id+'의 연속 발사 시각을 확인하세요.');
      const start=poses.find(([,pose])=>pose===2)?.[0]*beat;
      const end=poses.find(([,pose])=>pose===5)?.[0]*beat;
      if(!(start<first*beat&&end>=first*beat+(count-1)*intervalSeconds+recoil&&
        stride>0&&Number.isFinite(stride)&&recoil>0&&recoil<intervalSeconds))throw Error(id+'의 보행과 반동 구간을 확인하세요.');
      march={start,end,stride,recoil};
      markers.push({at:slam,event:'slam'});
      for(let i=0;i<count;i++){
        markers.push({at:first*beat+i*intervalSeconds,event:'lob',i});
        markers.push({at:fall*beat+i*spacing,event:'fall',i});
      }
    }
    markers.sort((a,b)=>a.at-b.at);
    if(march||shell||iron)
      checkCadence(id,markers.filter(k=>k.i!=null&&k.event!=='lob'||k.event==='slam'||k.event==='impact').map(k=>k.at));
    const action={id,tell,effect:move.effect,markers,march,shell,hydro,iron,surf,slam:markers.find(m=>m.event==='slam')?.at,draw:move.draw*beat||0,poses:poses.map(([at,pose])=>[at*beat,pose]),
      signal:signal*beat,release:release*beat,impact:impact*beat,recover:recover*beat,next:next*beat};
    if(move.effect==='deluge'){
      const stop=move.stop*beat;
      if(action.impact!==5||action.release!==action.impact||stop-action.impact!==3||stop>=action.recover)
        throw Error('전역기는 5초 충전하고 3초 동안 발사합니다.');
      action.deluge={stop};
      markers.push({at:stop,event:'vent'});
    }
    action.breaker=breaker(action);
    // One tell and one pair of jabs. Pick a complete continuation once,
    // before the first frame. Neither player input nor distance can reroll it.
    if(move.boxing){
      const {jab,split,pivot,roll,spin,low}=move.boxing;
      if(!(impact<jab&&jab<split&&split<spin[0]&&spin[0]<spin[1]&&spin[1]<spin[2]&&
        spin[2]<recover&&split<pivot&&pivot+.5<roll[0]&&roll[0]<roll[1]&&
        roll[1]<low.start&&low.start<low.end&&low.end<low.recover&&low.recover<low.next&&Number.isFinite(low.next)))
        throw Error('잽과 후속 공격의 박자를 확인하세요.');
      const branch=(kind,times,names)=>{
        const strikes=[impact,jab,...times].map((at,i)=>({
          at:at*beat,i,event:i<2?'jab':names[i-2]
        }));
        const marks=[...strikes];
        const boxing={kind,split:split*beat,pivot:pivot*beat,strikes};
        const move={...action,boxing,markers:marks};
        if(kind==='roll'){
          marks.splice(2,0,{at:pivot*beat,event:'pivot'});
          const start=low.start*beat,end=low.end*beat;
          boxing.low={start,end};
          move.recover=low.recover*beat;
          move.next=low.next*beat;
          // Resolve one moving contact. Include the exact front and rear
          // crossings even when a render frame covers the entire sweep.
          const i=strikes.length,steps=2*Math.ceil((end-start)*30);
          strikes.push({at:(start+end)/2,event:'low',i});
          for(let n=0;n<=steps;n++)marks.push({at:start+(end-start)*n/steps,event:'low',i});
        }
        checkCadence(id,strikes.map(s=>s.event==='low'?boxing.low.start:s.at));
        return move;
      };
      catalog.set(id,{roll:branch('roll',roll,['cross','tumble']),spin:branch('spin',spin,['shoulder','hook','tail'])});
      continue;
    }
    // Waiting out the shell gets a different, interruptible radial punish.
    // A shell contact switches scores, so the two branches never hit together.
    catalog.set(id,iron?{...action,counter:action,breaker:null,
      recover:iron.settle+iron.unwind,next:iron.settle+iron.unwind+.36,
      markers:[{at:iron.open,event:'brace'},{at:action.signal,event:'wind'},
        {at:iron.cyclone,event:'cyclone',i:0}]}:action);
  }
  const sequence=order.map(id=>{
    if(!catalog.has(id))throw Error('등록되지 않은 공격 '+id);
    return catalog.get(id);
  });
  if(range&&(!catalog.has(range.id)||!(range.min>0)))throw Error('원거리 분기를 확인하세요.');
  if(close&&(!catalog.get(close.id)?.shell||!(close.max>0&&close.max<(range?.min??Infinity))))
    throw Error('근접 분기를 확인하세요.');
  if(middle&&(!catalog.get(middle)?.hydro||!range||!close))throw Error('중거리 분기를 확인하세요.');
  if(tide&&(!middle||!catalog.get(tide)?.surf))throw Error('파도타기 분기를 확인하세요.');
  if(close?.alternate&&!catalog.get(close.alternate)?.counter)throw Error('철벽 반격 분기를 확인하세요.');
  if(close?.basic&&!catalog.get(close.basic)?.roll?.boxing)throw Error('권투 분기를 확인하세요.');
  return {beat,leadIn:leadIn*beat,catalog,sequence,middle:catalog.get(middle),tide:catalog.get(tide),range:range&&{min:range.min,move:catalog.get(range.id)},
    close:close&&{max:close.max,move:catalog.get(close.id),alternate:catalog.get(close.alternate),basic:catalog.get(close.basic)}};
}

// The first and last steps cover half a stride to leave both feet together.
// The sprite baker and simulation share the trajectory of the planted foot.
export function marchAt({start,end,stride},time){
  const phase=4*Math.max(0,Math.min(1,(time-start)/(end-start)));
  const travel=phase<1?.5*phase**2:phase>3?3-.5*(4-phase)**2:phase-.5;
  return {phase,distance:travel*stride};
}

// Simulation time only. Never poll the player's input to change a selected beat.
export class PatternClock{
  constructor(score,random=Math.random){
    this.score=score;
    this.random=random;
    this.reset();
  }
  reset(){
    this.index=0;
    this.ironNext=false;
    this.boxNext=true;
    this.surfNext=false;
    this.selected=null;
    this.cursor=0;
    this.time=-this.score.leadIn;
    if(this.mind){this.mind.plan=null;this.mind.speed=0;}
  }
  get move(){return this.selected??this.score.sequence[this.index];}
  get phase(){
    const t=this.time,m=this.move;
    if(t<0)return 'idle';
    if(m.fortress)return fortressPhase(this);
    if(m.artillery)return firePhase(m,t);
    if(m===growth||m===stampede)return giantPhase(m,t);
    if(m.deluge)return t<m.impact?'deluge':t<m.deluge.stop?'torrent':'recover';
    if(m.boxing){
      const {kind,split,strikes}=m.boxing;
      if(t<m.release)return 'gloves';
      if(t+1e-9<split)return 'jab';
      if(kind==='roll'){
        if(t<strikes[2].at-.2)return 'windup';
        if(t<strikes[2].at+.2)return 'cross';
        if(t<strikes[3].at+.26)return 'tumble';
        if(t<m.boxing.low.start)return 'rise';
        if(t<m.boxing.low.end)return 'low';
      }else{
        if(t<strikes[2].at+.2)return 'shoulder';
        if(t<strikes[3].at+.08)return 'hook';
        if(t<strikes[4].at+.31)return 'tail';
        if(t<m.recover)return 'kneel';
      }
      return t<m.recover?'recover':'rest';
    }
    if(m.surf){
      if(t<m.release)return 'raise';
      if(t<m.surf.peak)return 'outward';
      if(t<m.surf.reverse)return 'crest';
      if(t<m.surf.gather)return 'return';
      if(t<m.impact)return 'vortex';
      return t<m.impact+.55?'blast':t<m.recover?'recover':'rest';
    }
    if(m.iron){
      if(m.counter)return t<m.iron.open?'turn':t<m.signal?'brace':
        t<m.iron.cyclone?'wind':t<m.iron.settle?'cyclone':'unwind';
      if(t<m.release)return 'coil';
      if(t<m.impact)return 'bash';
      if(t<m.iron.slap)return 'slap';
      return t<m.recover?'recover':'rest';
    }
    if(m.hydro){
      if(t<m.hydro.open)return 'tell';
      if(t<m.hydro.close)return 'curtain';
      if(t+1e-9<m.signal)return 'charge';
      if(t<m.impact)return 'signal';
      if(t<m.hydro.stop)return 'pump';
      return t<m.recover?'recover':'rest';
    }
    if(t<m.signal)return 'tell';
    if(t<m.release)return 'signal';
    if(m.shell){
      if(t<m.impact)return 'sweep';
      if(t<m.shell.spin)return 'tuck';
      if(t<m.shell.kick)return 'spin';
      if(t<m.shell.launch)return 'kick';
      if(t<m.shell.apex)return 'rise';
      if(t<m.shell.crash)return 'dive';
    }
    if(t<m.impact)return m.effect==='barrage'?'rush':'flight';
    if(m.markers[this.cursor]?.event==='fall')return 'rain';
    if(t<m.slam)return 'slam';
    return t<m.recover?'recover':'rest';
  }
  get pose(){
    const t=this.time;
    if(t<0||t>=this.move.release)return 0;
    return this.move.poses.findLast(([at])=>at<=t)[1];
  }
  get boundary(){
    const t=this.time,m=this.move;
    // A thinking boss moves on as soon as the punish window has closed.
    const end=t<0?0:m.markers[this.cursor]?.at??(this.mind?Math.min(m.recover,m.next):m.next);
    return end-t;
  }
  advance(dt,emit,distance,angle=0){
    while(dt>1e-10){
      const left=this.boundary;
      if(dt<left-1e-10){this.time+=dt;return;}
      dt-=left;
      const m=this.move,mark=m.markers[this.cursor];
      if(this.mind&&(this.time<0||!mark)){
        const {mind}=this;
        const ready=this.time<0&&mind.ready(distance,angle);
        if(ready){
          this.selected=ready;
          this.time=0;
          this.cursor=0;
          emit('tell',ready);
        }else{
          this.time=this.time<0?-.08:-mind.rest(distance,Math.abs(angle)>2);
          this.selected=null;
          this.cursor=0;
        }
      }else if(this.time<0||!mark){
        // Insert a close punish only after a regular attack. Neither branch
        // consumes the queued beat or loops the shell attack at point blank.
        const regular=this.time>=0&&!this.selected;
        if(regular)this.index=(this.index+1)%this.score.sequence.length;
        const {range,close,middle,tide}=this.score;
        const melee=close&&distance<=close.max&&(regular||this.time<0&&(this.openWithShell||this.openWithIron||this.openWithBox));
        const pincer=middle&&distance>close.max&&distance<range.min&&
          (regular&&this.index===0||this.time<0&&(this.openWithHydro||this.openWithSurf));
        const surf=pincer&&tide&&(regular?this.surfNext:this.openWithSurf);
        if(pincer)this.surfNext=!surf;
        const basic=melee&&close.basic&&(regular?this.boxNext:!!this.openWithBox);
        const iron=melee&&!basic&&close.alternate&&(regular?this.ironNext:this.openWithIron);
        if(melee)this.boxNext=!basic;
        if(melee&&!basic)this.ironNext=!iron;
        if(this.time<0&&this.openWithDeluge){
          this.selected=this.score.catalog.get('deluge');
        }else if(basic){
          const kind=regular||this.openWithBox==='mix'?(this.random()<.5?'roll':'spin'):this.openWithBox;
          this.selected=close.basic[kind];
        }else this.selected=range&&distance>=range.min?range.move:melee?(iron?close.alternate:close.move):pincer?(surf?tide:middle):null;
        this.cursor=0;
        this.time=0;
        emit('tell',this.move);
      }else{
        this.time=mark.at;
        while(m.markers[this.cursor]?.at===this.time){
          const point=m.markers[this.cursor++];
          emit(point.event,m,point.i);
        }
      }
    }
  }
}
