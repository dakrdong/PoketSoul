// Replay controller input at a fixed display rate, including the real stop
// clock and buffered links. The reference and the actor advance separately.
import {Player} from '../../src/movement.js';
import {animation} from '../../src/animation.js';
import {motionClock} from '../../src/auto-motion.js';

export const trials=['idle','walk','run','roll','charge','combo','land','heavy1','heavy2','heavy3','heavy4','heavy5'];
export function* replay(trial,strides,rate=60){
  const models=[false,true].map(model=>({
    p:new Player(model?strides:undefined,{strafe:model}),clock:motionClock(),t:0
  }));
  const step=1/rate;
  const length={idle:56/24.003,run:1.24,walk:1.91,roll:.74,charge:1.78};
  const duration=length[trial]??4;
  const heavy=trial.startsWith('heavy'),level=heavy?Number(trial.at(-1)):trial==='land'?4:5;
  const target=trial==='combo'?'atk5':trial==='land'?'atk4':trial;
  let finished=-1;
  for(let i=-5;i<duration*rate;i++){
    const keys=new Set();
    const moving=trial==='walk'||trial==='run';
    if(i>=0&&moving&&i/rate<duration-.245){
      keys.add('KeyW');
      if(trial==='run')keys.add('ShiftLeft');
    }
    if(i>=0&&trial==='charge'&&i/rate<1.52)keys.add('KeyY');
    for(const m of models){
      const p=m.p;
      if(i===0){
        // Face along the spawn axis and use the actual forward input.
        if(trial==='roll')p.dodge(new Set(['KeyW']),-Math.PI);
        if(!length[trial])p.lightAttack(keys,0);
      }else if(i>0&&!length[trial]&&p.atk&&!p.queuedAtk&&p.comboStep){
        if(heavy&&p.comboStep===level)p.heavyAttack(keys,0);
        else if(p.comboStep<level)p.lightAttack(keys,0);
      }
      m.t+=p.advance(step,keys,0);
      m.state=animation(p,m.t,0,false);
      m.state.motion=m.clock(p,m.t,m.state);
    }
    const [ref,actor]=models;
    const {clip,index}=ref.state.motion;
    if(clip===target)finished=0;
    else if(finished>=0&&++finished>8&&!length[trial])break;
    let block=trial;
    if(trial==='combo')block=clip==='idle'?'recovery':clip;
    const include=i>=0&&(!heavy&&trial!=='land'||finished>=0);
    yield {i,block,include,clip,index,ref,actor};
  }
}
