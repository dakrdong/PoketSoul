import {MathUtils} from 'three';
import {Opponent} from './combat.js';
import {bossGaze} from './companion-look.js';
import {WaterCannon} from './water-cannon.js';
import {fistHold} from './shell-motion.js';

export class Blastoise extends Opponent {
  constructor(start){
    // Leave the central lamp and the player's initial silhouette clear.
    super(start.x-3.35,start.z-6.45,0);
    this.isBoss=true;
    this.gaze=bossGaze();
    this.water=new WaterCannon(this);
  }
  // Clear the floor in flight, then separate overlapping bodies over the
  // impact animation, after the hit has been resolved at the marked point.
  get clearance(){
    const w=this.water;
    if(w.airborne||w.rushing&&w.clock.phase==='chargeRun')return 0;
    if(w.giant)return 1.5+(w.scale-1)*.98;
    if(w.shell&&w.clock.time>=w.shell.crash)
      return 1.5*MathUtils.smoothstep(w.clock.time-w.shell.crash,0,.18);
    return 1.5;
  }
}

// Azimuth points from the opponent back to the camera. Once acquired,
// follow lateral travel exactly; limit the turn through a piercing dash.
export function bossCamera(){
  let mix=0,closeUp=0;
  return {
    reset(){mix=closeUp=0;},
    sample(az,player,boss,locked,dt,aspect){
      mix=MathUtils.clamp(mix+(locked?dt:-dt)/.32,0,1);
      if(!mix||!boss){closeUp=0;return null;}
      const w=boss.water,s=w?.shell,age=w?.clock.time;
      // Let the shell travel across the frame before recentring it. Otherwise
      // exact lock tracking makes the hero appear to slide in the other direction.
      const lag=s?w.slide*.84*(1-MathUtils.smoothstep(age,1.24,s.spin+.08)):0;
      const dx=player.position.x-boss.position.x+lag*Math.cos(boss.yaw);
      const dz=player.position.z-boss.position.z-lag*Math.sin(boss.yaw);
      const gap=Math.hypot(dx,dz);
      if(locked&&dt>0&&gap>.55){
        const delta=Math.atan2(dx,dz)-az;
        const shortest=Math.atan2(Math.sin(delta),Math.cos(delta));
        // A side roll under a committed dive can reverse the sightline
        // in a few frames. Keep the landing mark in view through contact.
        const rate=dt*(s&&age>=s.lock?1.2+5.8*MathUtils.smoothstep(age,s.crash,s.crash+.4):7);
        const weight=dt/(.32*(1-mix)+dt);
        az+=MathUtils.clamp(shortest*weight,-rate,rate);
      }
      // The 180-dot standing sprite projects to 6.32 / depth screen heights.
      // Make room for its shoulders at contact and on portrait screens.
      const near=1-MathUtils.smoothstep(gap,1.5,7);
      // The most asymmetric view reaches 111 dots from the foot anchor.
      // Reserve space for the raised fist and its charge below the HUD.
      const t=boss.water?.slamTime??-Infinity;
      const raise=MathUtils.smoothstep(t,-1.79,-1.07)*(1-MathUtils.smoothstep(t,-.12,.53));
      const overhead=s?MathUtils.smoothstep(age,1.04,1.8)*(1-MathUtils.smoothstep(age,s.kick+.15,s.launch+.4)):0;
      const flight=s?shellFraming(w):0;
      const jets=w?.hydro?MathUtils.smoothstep(age,0,w.hydro.open)*(1-MathUtils.smoothstep(age,w.hydro.stop,w.hydro.stop+.7)):0;
      const tide=w?.surf?MathUtils.smoothstep(age,0,.95)*(1-MathUtils.smoothstep(age,w.clock.move.impact+.45,w.clock.move.recover)):0;
      const zoom=w?.zoom??0;
      // A high three-quarter view separates the player from the planted tail.
      // Low-pass this extra lift so a rush past the lens cannot snap it up.
      const close=zoom*(1-MathUtils.smoothstep(gap,2.8,6.8));
      closeUp=MathUtils.damp(closeUp,close,5.6,dt);
      const distance=zoom*Math.max(13.25+1.43*near,16/aspect)+Math.max(7.05+near*1.85,8.6/aspect-gap*.96)+raise*1.85+overhead*1.5+flight*10+jets*2.8+tide*3.1;
      const pitch=closeUp*.18+zoom*.19+.025+.29/(1+Math.max(gap,1.5)*.4)+near*.055+.25*overhead-.09*flight+.19*jets+.33*tide;
      // On a close pass the player can cross the boss faster than the
      // camera turns. Orbit the boss until the player comes back in line.
      // Keep distant acquisitions local to the player.
      const orbit=1-MathUtils.smoothstep(gap,4,6);
      const x=player.position.x+orbit*(gap*Math.sin(az)-dx);
      const z=player.position.z+orbit*(gap*Math.cos(az)-dz);
      return {az,weight:MathUtils.smoothstep(mix,0,1),distance,pitch,gap,x,z,raise,flight,overhead,tide,zoom,closeUp};
    }
  };
}

export function shellFraming(w,free=false){
  const {launch,crash}=w.shell,t=w.clock.time;
  // In a side view, finish pulling back before lift-off. Panning across
  // the field during the rise makes a vertical launch look diagonal.
  if(free){
    // Hold the same framing through compression so the camera does not
    // pull the point of contact sideways while the knuckles are planted.
    const release=crash+fistHold;
    return MathUtils.smoothstep(t,launch-.75,launch)*(1-MathUtils.smoothstep(t,release,release+.52));
  }
  return MathUtils.smoothstep(t,launch-.34,launch+.77)*(1-MathUtils.smoothstep(t,crash-.38,crash+.27));
}

// In free orbit keep the lens outside a foreground shell without steering
// the player's yaw. Blend away before the boss leaves the camera corridor.
export function freeBossFrame(eye,boss,az,pitch,distance,aspect,weight=1){
  const dx=boss.x-eye.x,dz=boss.z-eye.z,s=Math.sin(az),c=Math.cos(az);
  const along=dx*s+dz*c,side=Math.abs(dx*c-dz*s);
  const k=weight*MathUtils.smoothstep(along,0,1.4)*(1-MathUtils.smoothstep(side,1.2,4.4))
    *(1-MathUtils.smoothstep(along,distance+1,distance+5))*(1-MathUtils.smoothstep(pitch,.74,1.17));
  if(k<=0)return null;
  distance+=k*Math.max(0,along+Math.max(9.85,5.8/aspect)-distance);
  pitch+=k*Math.max(0,.48-pitch);
  // Project the boss's feet separately. The nearer actor can extend much
  // lower in the picture than the player, especially on a high camera.
  const sin=Math.sin(pitch),cos=Math.cos(pitch);
  const depth=Math.max(.1,distance+eye.y*sin-along*cos);
  return {distance,pitch,weight:k,footSlope:(eye.y*cos+along*sin)/depth};
}

// Fraction of the camera-to-player corridor occupied by the boss. This
// is an occlusion hint, never the opacity of the whole 3D character.
export function bossCover(hero,boss,az,pitch,distance){
  const dx=boss.x-hero.x,dz=boss.z-hero.z;
  const along=dx*Math.sin(az)+dz*Math.cos(az);
  if(along<=0)return 0;
  const side=Math.abs(dx*Math.cos(az)-dz*Math.sin(az));
  const height=.7+along*Math.tan(pitch);
  const cover=MathUtils.smoothstep(along,0,.55)*(1-MathUtils.smoothstep(side,1,2.55))
    *(1-MathUtils.smoothstep(height,3.65,4.65));
  return cover*(1-.16*MathUtils.smoothstep(distance-along*Math.cos(pitch),.8,2.6));
}

// Use the actual foot projection, not a fixed pitch offset. Keep the
// boss's torso on the same sightline as the distance to the player changes.
export function lockOffset(frame,tanHalfFov){
  const {distance,pitch,gap}=frame;
  const c=Math.cos(pitch),s=Math.sin(pitch),depth=distance+gap*c;
  const foot=.5+(.97*c-gap*s)/(2*tanHalfFov*(depth+.97*s));
  return foot-(.435-(frame.closeUp??0)*.038+3.16*(1+1.69*(frame.zoom??0))/depth+.044*(frame.raise??0)+.184*(frame.flight??0)-.06*(frame.overhead??0)-.14*(frame.tide??0));
}
