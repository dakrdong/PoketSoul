// The shape of one attempt: approach, fight, then a fall or a win.
export const respawnAt=4.1,veilAt=2.6,fadeAt=1.5,fadeTime=2.4,encoreAt=5.4;
const smooth=(x,a,b)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u);};

export class Duel{
  constructor(rematchAt=encoreAt){
    this.rematchAt=rematchAt;
    this.reset();
  }
  reset(){
    this.state='fight';
    this.age=0;
  }
  react(events){
    for(const {type} of events){
      if(type==='death'&&this.state==='fight'){this.state='lost';this.age=0;}
      if(type==='kill'&&this.state==='fight'){this.state='won';this.age=0;}
    }
  }
  // Returns true once, when the next attempt should begin.
  advance(dt){
    const before=this.age;
    this.age+=dt;
    return this.state==='lost'&&before<respawnAt&&this.age>=respawnAt;
  }
  get words(){return this.state==='lost'&&this.age>.7?'쓰러졌다':this.state==='won'&&this.age>1.1&&this.age<this.rematchAt?'거북왕 격파':'';}
  // Black screen, closing over the fall and opening on the next attempt.
  get veil(){return this.state==='lost'?smooth(this.age,veilAt,respawnAt-.25):0;}
  // How much of the beaten shell is left standing. 1 is whole.
  get remains(){return this.state==='won'?1-smooth(this.age,fadeAt,fadeAt+fadeTime):1;}
  get encore(){return this.state==='won'&&this.age>=this.rematchAt;}
}
