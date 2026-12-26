// Compares the simulation between two displayed frames and lists what
// happened. Sound, hit holds, sparks and camera shake all read this one list,
// so none of them has to reach into the combat code.
import {heavyBlow} from './vitals.js';

const treadLength=1.16;
export const isBreaker=(move,at)=>!!move?.breaker&&Math.abs(at-move.breaker.hit)<1e-6;

function read(p,boss){
  const c=p.combat,w=boss?.water,k=w?.clock,m=w?.mind;
  const running=!!w?.active&&k.time>=0;
  return {combat:c,boss,strike:c.strike,powered:c.powered,charging:c.charging,
    hp:p.hp,miss:p.parryMiss,hit:p.hit,flasks:p.flasks,dead:!!p.dead,drink:!!p.drink,roll:p.roll,guarding:p.guarding,blockDelay:p.blockDelay,
    exhausted:!!p.exhausted,landing:p.landing,foot:Math.floor(p.step/Math.PI),locked:!!p.lockTarget,
    bossHp:boss?.hp??0,bossHits:boss?.hits??0,stun:!!boss?.stun,awake:!!m?.awake,enraged:!!m?.enraged,
    tread:Math.floor((m?.stride??0)/treadLength),move:running?k.move:null,time:running?k.time:0,
    wall:running&&w.flood?.wall,sheltered:running&&w.flood?.covered,
    ready:running&&w.parryLead(p)!==null};
}

// Contacts heavy enough to be felt through the ground, whoever they hit.
const heft={cyclone:.56,curtain:0,pump:0,wave:0,whirl:.12,fall:.22,slam:.62,crash:.85,slap:.45,jab:0,cross:.3,tumble:.5,shoulder:.25,hook:.12,tail:.3};
function weigh(move,event){
  if(move.deluge&&event==='impact')return .94;
  if(event==='impact')return move.surf?.95:move.hydro?.55:move.iron?.6:move.shell?.3:move.effect==='barrage'?.5:.28;
  return heft[event]??0;
}

export function battleEvents(){
  let last=null;
  return (p,boss)=>{
    const now=read(p,boss),was=last,list=[];
    last=now;
    // A reset swaps the combat state or the boss. Start over in silence.
    if(!was||was.combat!==now.combat||was.boss!==now.boss)return list;
    const add=(type,more)=>list.push({type,...more});
    if(now.miss>was.miss)add('whiff');
    if(p.atkEvent==='패링')add('parry',{tail:p.parrying});
    else if(p.atkEvent&&p.atk)add('swing',{action:p.atk,level:p._atkChainFrom||1});
    if(now.strike!==was.strike&&now.strike.hits.length)
      add('strike',{action:now.strike.action,point:now.strike.point,punch:now.strike.punch,level:p._atkChainFrom||1,boost:now.strike.boost,volts:now.strike.volts,target:now.strike.hits[0]});
    else if(now.bossHits>was.bossHits)add('strike',{action:'counter',level:1,boost:false,volts:0,target:boss});
    if(now.dead&&!was.dead)add('death');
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
    if(was.bossHp>0&&!now.bossHp)add('kill');
    else if(now.stun&&!was.stun)add('stagger');
    if(now.move){
      const fresh=now.move!==was.move||now.time<was.time;
      if(fresh&&was.move?.counter===now.move)add('clang');
      else if(fresh)add('tell',{move:now.move});
      const from=fresh?-1:was.time;
      if(now.wall&&!was.wall)add('rampart');
      if(now.move.deluge&&now.sheltered&&from<now.move.impact&&now.time>=now.move.impact)add('shelter');
      add('beat',{move:now.move,from,to:now.time});
      for(const {at,event} of now.move.markers){
        const force=at>from&&at<=now.time?weigh(now.move,event):0;
        if(force)add('rumble',{force});
      }
      if(now.ready&&!was.ready)add('cue');
    }
    return list;
  };
}
