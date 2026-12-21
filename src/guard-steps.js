// Foot offsets from the neutral stance, measured in field units.
// +X is the character's left, +Z is forward.
const foot=()=>({x:0,z:0,lift:0});
const ease=u=>u*u*(3-2*u);
export class GuardSteps{
  constructor(){
    this.feet=[foot(),foot()];
    this.swing=0;
    this.phase=this.length=0;
  }
  walk(distance,x,z){
    while(distance>1e-9){
      const stride=.28-.058*Math.abs(x);
      if(!this.length){
        // The first supporting foot starts under the hip, not ahead of it.
        this.swing=x<0?1:0;
        this.length=stride*.55;
        this.phase=0;
      }
      const u=this.phase;
      const planted=this.feet[1-this.swing];
      // After a reversal the supporting foot can already be behind the
      // body. Finish the swing earlier rather than dragging the support.
      const reach=.174+planted.x*x+planted.z*z;
      const remaining=Math.min((1-u)*this.length,Math.max(.064*(1-u),reach));
      const travel=Math.min(distance,remaining);
      const next=travel===remaining?1:u+(1-u)*travel/remaining;
      for(const f of this.feet){
        f.x-=travel*x;
        f.z-=travel*z;
      }
      // Only the airborne foot may chase a new landing when input changes.
      const f=this.feet[this.swing];
      const blend=(ease(next)-ease(u))/Math.max(1e-10,1-ease(u));
      const lead=remaining-travel+stride*.5;
      const widen=(this.swing?-1:1)*.043*Math.abs(x);
      const goal=x*lead+widen;
      // Keep a sole-width gap even when reversing during a side step.
      const safe=this.swing?Math.min(goal,planted.x+.136):Math.max(goal,planted.x-.136);
      f.x+=(safe-f.x)*blend;
      f.z+=(z*lead-f.z)*blend;
      f.lift=Math.sin(Math.PI*next)**2;
      distance-=travel;
      this.phase=next;
      if(next>1-1e-8){
        f.lift=0;
        this.swing=1-this.swing;
        this.phase=0;
        this.length=stride;
      }
    }
  }
  stop(dt){
    if(!this.length)return;
    // Finish the current step, then bring the trailing foot underneath.
    const f=this.feet[this.swing],u=this.phase;
    const next=Math.min(1,u+dt/.14);
    const keep=(1-ease(next))/Math.max(1e-10,1-ease(u));
    f.x*=keep;
    f.z*=keep;
    f.lift=Math.sin(Math.PI*next)**2;
    this.phase=next;
    if(next>=1){
      f.lift=0;
      this.swing=1-this.swing;
      this.phase=0;
      const other=this.feet[this.swing];
      if(Math.hypot(other.x,other.z)<1e-5)this.length=0;
    }
  }
}
