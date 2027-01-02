import {pumpKeys} from './pump-motion.js';
// Layout in native pixels. Each column is [jaw x, jaw y, near socket x,
// near socket y, far socket x, far socket y] for a left-facing drawing.
const small=[
 [[128,90,185,115,71,115],[102,84,166,109,79,105],[65,77,100,115,89,110]],
 [[128,87,185,113,71,113],[102,82,166,107,79,101],[65,76,100,110,89,103]],
 [[128,81,185,103,71,103],[105,77,165,99,79,93],[66,73,100,105,89,97]],
 [[128,68,181,88,75,88],[108,67,161,89,83,82],[77,64,102,93,91,84]]
];
const large=[
 [[144,120,205,139,83,139],[103,107,184,131,77,124],[65,92,101,123,85,109]],
 [[144,120,205,139,83,139],[103,107,184,131,77,124],[65,92,101,123,85,109]],
 [[144,114,205,123,83,123],[105,102,183,116,77,110],[68,89,100,111,85,100]],
 [[144,104,203,109,85,109],[107,92,181,110,79,99],[73,84,103,102,87,93]]
];
export function pumpRig(name,giant,tier,dir){
  const [reach,lift,elbow,lean,squat,spread,face]=pumpKeys[name];
  const view=Math.min(dir,8-dir),profile=Math.sin(view*Math.PI/4),front=Math.cos(view*Math.PI/4);
  const mirror=dir>0&&dir<4;
  const cx=giant?144:128,ground=(giant?[252,252,232,204]:[220,220,201,174])[tier];
  const [mx,my,x,y,fx,fy]=(giant?large:small)[tier][Math.min(view,2)];
  const fallen=lean<=-18;
  const scale=giant?1.08:1;
  // Feet stay planted through the windup. The airborne cels revolve about
  // the belly, so their legs come off the ground before the shell hits.
  const cy=ground-(giant?102:93),a=-lean*profile*Math.PI/180;
  const roll=Math.max(0,(-lean-10)/68);
  const s=Math.sin(a),c=Math.cos(a);
  const drop=fallen?Math.round((giant?9:7)*roll*roll+squat*.42):squat;
  const dx=fallen?Math.round(10*profile*roll):0;
  const dy=drop+(fallen?0:Math.round(lean*.27*front));
  const xScale=1-.04*roll;
  const yScale=1-.41*roll*Math.abs(front);
  const px=cx+dx+c*xScale*(mx-cx)-s*yScale*(my-cy);
  const py=cy+dy+s*xScale*(mx-cx)+c*yScale*(my-cy);
  const behind=view>2;
  return {name,view,mirror,profile,front,cx,cy,ground,scale,giant,tier,behind,
    mx,my,x,y,fx,fy,a,dx,dy,xScale,yScale,reach,lift,elbow,lean,squat,spread,face,roll,fallen,
    mouthX:(mirror?-1:1)*(behind?(view===4?0:giant?-32:-23):Math.round(px-cx)),
    mouthHeight:behind?Math.round(ground-my-dy):Math.round(ground-py)};
}
