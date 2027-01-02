// Compares the simulation between two displayed frames and lists what
// happened. Sound, hit holds, sparks and camera shake all read this one list,
// so none of them has to reach into the combat code.
import {heavyBlow} from './vitals.js';
import {Vector3} from 'three';
import {responsePoint} from './parry-feedback.js';

const treadLength=1.16;
export const isBreaker=(move,at)=>!!move?.breaker&&Math.abs(at-move.breaker.hit)<1e-6;

function read(p,boss){
  const c=p.combat,w=boss?.water,k=w?.clock,m=w?.mind;
  const running=!!w?.active&&k.time>=0;
  const jet=k?.move?.effect==='water'&&w.parry==='tail';
  const receipt=w?.strike?.answer?w.strike:null;
  // Cutting a side stream is reserved and paid immediately. Show the
  // collision when the uncut leading edge would have reached the tail.
  const contact=receipt&&(!receipt.answer.curtain||k.time+1e-8>=receipt.answer.at);
  return {combat:c,boss,strike:c.strike,powered:c.powered,charging:c.charging,
    jet,answer:w?.answer,receipt,reflection:contact||jet&&w.strike?.result==='parry'?w.strike:null,returned:w?.returnPoint,
    hp:p.hp,miss:p.parryMiss,hit:p.hit,down:p.knockdown,flasks:p.flasks,dead:!!p.dead,drink:!!p.drink,roll:p.roll,guarding:p.guarding,blockDelay:p.blockDelay,
    exhausted:!!p.exhausted,landing:p.landing,foot:Math.floor(p.step/Math.PI),locked:!!p.lockTarget,
    bossHp:boss?.hp??0,bossHits:boss?.hits??0,stun:!!boss?.stun,awake:!!m?.awake,enraged:!!m?.enraged,
    tread:Math.floor((m?.stride??0)/treadLength),move:running?k.move:null,time:running?k.time:0,
    raised:w?.field?.raised??0,sheltered:running&&w.flood?.covered};
}

// Contacts heavy enough to be felt through the ground, whoever they hit.
const heft={ignite:.74,extinguish:.3,burst:.18,shove:.82,roar:.96,dash:.48,stop:.74,knee:.41,cyclone:.56,curtain:0,pump:0,wave:0,whirl:.12,fall:.22,slam:.62,crash:.85,slap:.45,jab:0,cross:.3,tumble:.5,shoulder:.25,hook:.12,tail:.3};
function weigh(move,event){
  if(move.fortress&&event==='contact')return move.id==='echo'||move.id==='rally'?0:move.id==='march'?.27:.48;
  if(move.deluge&&event==='impact')return .94;
  if(event==='impact')return move.surf?.95:move.hydro?.55:move.iron?.6:move.shell?.3:move.effect==='barrage'?.5:.28;
  return heft[event]??0;
}

export function battleEvents(){
  let last=null,recoil=null;
  return (p,boss,elapsed)=>{
    const now=read(p,boss),was=last,list=[];
    last=now;
    // A reset swaps the combat state or the boss. Start over in silence.
    if(!was||was.combat!==now.combat||was.boss!==now.boss){recoil=null;return list;}
    const add=(type,more)=>list.push({type,...more});
    if(recoil){
      recoil.age+=elapsed??Math.max(0,now.time-was.time);
      if(!now.bossHp||now.dead||now.move!==recoil.move)recoil=null;
      else if((recoil.profile.kind==='orb'?now.time-recoil.profile.at:recoil.age)+1e-8>=recoil.profile.delay){
        const {start,profile}=recoil;
        add('recoil',{profile,start,point:responsePoint(boss,start,profile)});
        recoil=null;
      }
    }
    if(now.miss>was.miss)add('whiff');
    // A successful key edge reserves this shot. Its collision and the damage
    // from the return trip are separate, one-shot simulation records.
    if(p.atkEvent==='패링'){
      if(now.answer&&now.answer!==was.answer){
        const lead=now.answer.at-now.time;
        if(lead>1e-8&&now.reflection?.answer!==now.answer)
          add('tailCharge',{lead,profile:now.answer});
      }else if(!now.jet)add('parry',{tail:p.parrying});
      else if(now.move&&!now.reflection&&now.move.impact>now.time)
        add('tailCharge',{lead:now.move.impact-now.time});
    }
    else if(p.atkEvent&&p.atk)add('swing',{action:p.atk,level:p._atkChainFrom||1});
    if(now.reflection&&now.reflection!==was.reflection){
      const {answer:profile,x,y,z}=now.reflection;
      add('parry',{tail:true,reflection:now.reflection,profile});
      // The simulation has already awarded this hit. Its follow-through
      // must not deal damage or put a second hit stop on the next beat.
      if(profile&&now.bossHp)recoil={profile,start:new Vector3(x,y,z),move:now.move,age:0};
    }
    const landed=now.returned&&now.returned!==was.returned;
    const down=boss?.water?.fort?.down;
    const overdrive=now.move?.fortress&&down&&was.time<down&&now.time>=down;
    if(overdrive)add('backfire',{move:now.move});
    if(now.strike!==was.strike&&now.strike.hits.length)
      add('strike',{action:now.strike.action,point:now.strike.point,punch:now.strike.punch,level:p._atkChainFrom||1,boost:now.strike.boost,volts:now.strike.volts,target:now.strike.hits[0]});
    else if(now.bossHits>was.bossHits&&!overdrive&&!landed&&!(now.receipt&&now.receipt!==was.receipt))
      add('strike',{action:'counter',level:1,boost:false,volts:0,target:boss});
    if(landed)
      add('strike',{action:'counter',level:1,boost:false,volts:0,target:boss,point:now.returned,waterReturn:true});
    if(now.dead&&!was.dead)add('death');
    else if(now.down&&!was.down&&now.hp<was.hp)add('hurt',{amount:p.lastHurt,heavy:true});
    else if(now.hit&&(!was.hit||now.hit<was.hit))add('hurt',{amount:p.lastHurt,heavy:!!p.hitForce||p.lastHurt>=heavyBlow});
    if(now.drink&&!was.drink)add('drink');
    if(now.flasks<was.flasks)add('heal');
    if(now.blockDelay>was.blockDelay+1e-6)add('block');
    if(now.guarding&&!was.guarding)add('guard');
    if(now.exhausted&&!was.exhausted)add(was.guarding?'shatter':'tired');
    if(now.roll&&(!was.roll||now.roll<was.roll))add(p.backstep?'hop':'roll');
    if(now.foot!==was.foot&&p.speed>.3&&!p.busy())add('step',{run:p.runningForward});
    if(now.landing&&now.landing!==was.landing)add('land');
    if(now.powered&&!was.powered)add('burst');
    if(now.locked&&!was.locked)add('lock');
    if(now.awake&&!was.awake)add('wake');
    if(now.enraged&&!was.enraged)add('enrage');
    if(now.tread!==was.tread)add('tread');
    if(now.raised>was.raised)add('rampart');
    if(was.bossHp>0&&!now.bossHp)add('kill');
    else if(now.stun&&!was.stun)add('stagger');
    if(now.move){
      const fresh=now.move!==was.move||now.time<was.time;
      if(fresh&&was.move?.counter===now.move)add('clang');
      else if(fresh)add('tell',{move:now.move});
      const from=fresh?-1:was.time;
      if(now.move.deluge&&now.sheltered&&from<now.move.impact&&now.time>=now.move.impact)add('shelter');
      add('beat',{move:now.move,from,to:now.time,reflected:now.jet&&!!now.reflection,
        deflected:now.receipt?.at});
      for(const {at,event} of now.move.markers){
        const force=at>from&&at<=now.time?weigh(now.move,event):0;
        if(force)add('rumble',{force});
      }
    }
    return list;
  };
}
