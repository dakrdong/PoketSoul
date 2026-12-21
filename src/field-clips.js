import {pilot} from './attacks.js';

export const strides={walk:.74,run:1.44};
const uniform=(name,duration,count)=>({name,duration,ms:Array(count).fill(duration*1000/count)});
function strike(name){
  const track=pilot[name.startsWith('heavy')?'atk_heavy':name];
  return {name,duration:track.duration/1000,ms:track.ms};
}
export const clips=[
  uniform('Idle',2.4,16),uniform('Walk',strides.walk/2.55,8),uniform('Run',strides.run/4.75,8),
  {name:'Roll',duration:.465,ms:[38,34,32,30,30,30,30,30,30,32,34,36,38,41]},
  ...['atk1','atk2','atk3','atk4'].map(strike),uniform('Hover',.14,4),strike('atk5'),
  ...['heavy1','heavy2','heavy3','heavy4','heavy5'].map(strike),
  {name:'Charge',duration:1.047,ms:[...Array(4).fill(50),...Array(10).fill(1000/15),...Array(4).fill(45)]}
];

export function celStart(clip,index){
  let sum=0,before=0;
  clip.ms.forEach((ms,i)=>{sum+=ms;if(i<index)before+=ms;});
  return before/sum;
}
export function celIndex(clip,progress){
  const total=clip.ms.reduce((n,ms)=>n+ms,0);
  let sum=0;
  for(let i=0;i<clip.ms.length;i++){
    sum+=clip.ms[i];
    if(progress*total<sum-1e-6)return i;
  }
  return clip.ms.length-1;
}
