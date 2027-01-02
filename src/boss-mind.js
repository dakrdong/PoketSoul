import {fortressMenu} from './fortress.js';
import {linked} from './beam-clash.js';
import {bossLimit,normalBossLimit as arena,shellPadding,slide,between} from './giant-arena.js';
// Chooses what the boss does next, and walks it there. Every attack keeps its
// authored tell, contact and recovery; only the order, the pauses and the
// footwork between attacks belong to this file.
//
// near/far is the gap in metres at which the opening hit can connect.
// breaker attacks go through a held guard, wide ones cover the back.
export const menu={
  ...fortressMenu,
  salvo:   {near:0,far:Infinity,weight:1.55,giantOnly:true},
  radial:  {near:0,far:Infinity,weight:1.2,wide:true,giantOnly:true},
  laser:   {near:0,far:Infinity,weight:1.45,breaker:true,grand:true,giantOnly:true},
  stampede:{near:0,far:Infinity,weight:1.75,giantOnly:true},
  deluge:  {near:0,far:Infinity,grand:true,scripted:true},
  boxing:  {near:0,far:2.35,weight:3.2},
  shell:   {near:0,far:3.0,weight:2.0,breaker:true,wide:true},
  iron:    {near:0,far:2.6,weight:1.1,breaker:true,wide:true},
  twin:    {near:2.8,far:9,weight:2.1},
  drawback:{near:2.8,far:9,weight:1.7},
  hydro:   {near:3.0,far:8.6,weight:1.6,breaker:true,grand:true},
  surf:    {near:0,far:7.6,weight:1.0,breaker:true,grand:true,wide:true},
  barrage: {near:5.6,far:Infinity,weight:2.4}
};
export const wakeRange=6.4,enrageAt=.5;
// Health for a full duel, and how much harder the second half hits.
export const duelHealth=3200,enragedHarm=1.25;
const lampRadius=1.25;
const floodThresholds=[.70,.30];
const tempo=[
  null,
  {rest:[.75,1.35],speed:1.5,turn:2.1,patience:2.6,read:.62,chain:0},
  {rest:[.32,.80],speed:2.25,turn:3.0,patience:1.7,read:.88,chain:.38}
];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

export class BossMind{
  constructor(moves,random=Math.random){
    this.moves=moves;
    this.random=random;
    this.restart();
  }
  restart(){
    this.awake=false;
    this.phase=1;
    this.enraged=false;
    this.giant=false;
    this.plan=null;
    this.recent=[];
    this.waited=0;
    this.guard=0;
    this.pressure=0;
    this.hits=0;
    this.noticed=false;
    this.speed=0;
    this.stride=0;
    this.pivoting=false;
    this.obstructed=false;
    this.deluges=0;
    this.pendingFlood=false;
    this.chained=false;
  }
  get tempo(){return tempo[this.phase];}
  // Short memory of how the hero is playing. Nothing here reads a button.
  watch(boss,player,dt){
    const ease=1-Math.exp(-dt/2.2);
    this.guard+=((player.guarding?1:0)-this.guard)*ease;
    this.pressure=Math.max(0,this.pressure-dt*.55);
    if(boss.hits>this.hits)this.pressure=Math.min(6,this.pressure+boss.hits-this.hits);
    this.hits=boss.hits;
    if(!this.awake&&(boss.hp<boss.maxHp||boss.position.distanceTo(player.position)<=wakeRange))this.awake=true;
    if(this.phase===1&&boss.hp>0&&boss.hp<=boss.maxHp*enrageAt)this.phase=2;
    this.pendingFlood=boss.hp>0&&(this.giant
      ?!!boss.water?.field&&linked(boss.water.field,true)
      :this.deluges<floodThresholds.length&&boss.hp<=boss.maxHp*floodThresholds[this.deluges]);
  }
  weigh(id,gap,behind){
    const m=menu[id];
    let w=m.weight;
    if(gap>m.far)w*=Math.max(0,1-(gap-m.far)/5.5)*.85;
    if(gap<m.near)w*=.12;
    // The same attack twice in a row reads as a machine, not as an animal.
    if(this.recent[0]===id)w*=.06;
    else if(this.recent[1]===id)w*=.45;
    if(m.grand&&this.recent.slice(0,2).some(v=>menu[v].grand))w*=.1;
    if(m.breaker)w*=1+2.4*this.guard;
    if(behind&&gap<3.4)w*=m.wide?2.2:.5;
    if(id==='iron')w*=.4+.55*this.pressure;
    if(id==='shell')w*=1+.16*this.pressure;
    if(this.phase===2&&(m.breaker||id==='boxing'))w*=1.3;
    return w;
  }
  choose(gap,behind=false,only=null){
    const ids=Object.keys(menu).filter(id=>(this.giant?(menu[id].giantOnly||id==='boxing'||id==='iron'):!menu[id].giantOnly)&&!menu[id].scripted&&this.moves[id]&&(!only||only(menu[id])));
    const weights=ids.map(id=>this.weigh(id,gap,behind));
    let roll=this.random()*weights.reduce((a,b)=>a+b,0);
    const i=weights.findIndex(w=>(roll-=w)<0);
    return ids[i<0?weights.indexOf(Math.max(...weights)):i];
  }
  take(id){
    this.plan={id,...menu[id]};
    if(this.giant&&!menu[id].giantOnly)this.plan.far*=2;
    this.waited=0;
    this.noticed=false;
  }
  // Called the moment an attack has fully recovered, or after a stagger.
  // Returns the length of the pause in seconds.
  rest(gap,behind){
    const {rest:[low,high],chain}=this.tempo;
    if(this.giant){
      // A linked triad is the only route to the giant's mouth jet.
      const next=this.practice?.shift()??(this.pendingFlood&&this.recent[0]!=='deluge'?'deluge':!this.recent.length?'stampede':this.choose(gap*.5,behind));
      this.take(next);
      return this.recent.length?.48:.1;
    }
    if(this.phase===2&&!this.enraged){
      this.enraged=true;
      this.take('surf');
      return 1.5;
    }
    if(this.pendingFlood&&this.moves.deluge&&this.recent[0]!=='deluge'){
      this.take('deluge');
      return .88;
    }
    // Open with the plainest question in the book.
    this.take(this.recent.length?this.choose(gap,behind):'twin');
    this.chained=!this.chained&&this.recent.length>0&&this.random()<chain;
    return this.chained?.14:low+(high-low)*this.random();
  }
  // The pause has run out. Start, keep closing in, or change our mind.
  // Returns the move to start, or null to keep waiting.
  ready(gap,angle){
    if(!this.awake)return null;
    if(this.giant&&!this.plan)this.rest(gap,false);
    if(!this.plan)this.rest(gap,Math.abs(angle)>2);
    const {far}=this.plan;
    const late=this.waited>this.tempo.patience;
    if(this.giant&&this.plan.id==='rally'&&(gap<this.plan.near||this.obstructed)){
      this.take(gap<=menu.gauntlet.far?'gauntlet':'echo');
      return null;
    }
    const reachable=gap<=far,facing=Math.abs(angle)<.38;
    if(!reachable&&late){
      // They keep running. Answer with something that crosses the field.
      this.take(this.choose(gap,false,m=>gap<=m.far&&gap>=m.near));
      return null;
    }
    if(!reachable||!facing)return null;
    const {id}=this.plan;
    this.recent.unshift(id);
    this.recent.length=Math.min(this.recent.length,3);
    this.speed=0;
    return this.moves[id];
  }
  // Footwork while no attack is running. The caller owns the clock.
  roam(boss,player,clock,dt){
    this.waited+=this.awake?dt:0;
    const dx=player.position.x-boss.position.x,dz=player.position.z-boss.position.z;
    const gap=Math.hypot(dx,dz);
    const angle=gap>1e-6?wrap(Math.atan2(dx,dz)-boss.yaw):0;
    const {speed,turn,read}=this.tempo;
    // Take short in-place steps to reacquire the player. Never rotate
    // a committed hitbox. This path only runs outside authored attacks.
    const off=Math.abs(angle);
    this.pivoting=off>(this.pivoting?.19:1.12);
    if(!this.awake&&!this.pivoting){this.speed=0;return;}
    const rate=this.pivoting?5.7:turn;
    const rotation=Math.max(-rate*dt,Math.min(rate*dt,angle));
    boss.yaw+=rotation;
    if(this.pivoting){
      this.stride+=Math.abs(rotation)*.93;
      this.speed=0;
      return;
    }
    // An open bottle is an invitation. Decide once per swallow.
    if(!this.giant&&player.drink&&!this.noticed&&!this.plan?.scripted){
      this.noticed=true;
      if(this.random()<read){
        const id=gap<3.2?'boxing':'twin';
        if(id!==this.plan?.id)this.take(id);
        this.noticed=true;
        clock.time=Math.max(clock.time,-.2);
      }
    }else if(!player.drink)this.noticed=false;
    const plan=this.plan??menu.twin;
    if(this.giant){
      this.obstructed=!!between(boss.position,player.position);
      if(plan.giantOnly&&plan.far===Infinity){this.speed=0;return;}
    }
    const close=Math.max(boss.clearance+.12,plan.far===Infinity?0:plan.far-.35);
    let want=0;
    if(gap>close&&Math.abs(angle)<.9)want=speed*Math.min(1,(gap-close)/.5+.25);
    else if(gap<plan.near-.6&&this.waited<1.1)want=-speed*.55;
    const step=5.5*dt;
    this.speed+=Math.max(-step,Math.min(step,want-this.speed));
    if(Math.abs(this.speed)<.02&&!want)this.speed=0;
    const d=this.speed*dt;
    if(this.giant){
      const p=boss.position,x=p.x,z=p.z;
      slide(p,d*Math.sin(boss.yaw),d*Math.cos(boss.yaw),shellPadding);
      p.clampLength(0,bossLimit);
      this.stride+=Math.sign(d)*Math.hypot(p.x-x,p.z-z);
      return;
    }
    if(!d&&boss.position.length()<=arena)return;
    const x=boss.position.x,z=boss.position.z;
    boss.position.x+=d*Math.sin(boss.yaw);
    boss.position.z+=d*Math.cos(boss.yaw);
    // Stay inside the clearing and walk around the lamp post.
    // A committed charge may overshoot, so ease back instead of snapping.
    const r=boss.position.length(),ease=2.2*dt;
    if(r>arena)boss.position.multiplyScalar(Math.max(arena,r-ease-Math.abs(d))/r);
    else if(r<lampRadius&&r>1e-6)boss.position.multiplyScalar(Math.min(lampRadius,r+ease+Math.abs(d))/r);
    this.stride+=Math.sign(d)*Math.hypot(boss.position.x-x,boss.position.z-z);
  }
  get walking(){return this.pivoting||Math.abs(this.speed)>.12;}
}

export function gapTo(boss,player){return boss.position.distanceTo(player.position);}
export function bearing(boss,player){
  return wrap(Math.atan2(player.position.x-boss.position.x,player.position.z-boss.position.z)-boss.yaw);
}
