import {MathUtils,Vector3} from 'three';
const facing=new Vector3();
// Use the same parent-local camera pose for the field and offline fitting.
export function viewPose(head,earL,earR,units,d,pitch,walk,run,moving,upright,gaze){
  const stride=walk+run,side=d===2||d===6,front=d===1||d===7;
  const lowView=1-.6*MathUtils.smoothstep(pitch,15,60);
  // Read the animated forward vector before turning towards the camera.
  // Ease off as the nose dips on landing, keeping the original head pivot.
  const noseY=run>0?head.getWorldDirection(facing).y:0;
  const nod=8*stride+5*run*MathUtils.clamp(noseY*5,-1,1);
  const sign=d<4?-1:1;
  // On all fours the spine's +Y points at the nose and +Z down.
  // Frame the cheek like the 2D gait without changing the paw pivot.
  let lift=0;
  if(side){
    lift=.65*stride;
    head.position.y-=(9*walk+10*run)*lowView/units;
    head.position.z-=1.6*walk*lowView/units;
  }else if(front){
    lift=walk+.5*run;
    head.position.x+=sign*6.5*stride*lowView/units;
    head.position.z+=5*stride*lowView/units;
  }else if(d===3||d===5){
    lift=walk;
    head.position.x-=sign*5.5*walk*lowView/units;
    head.position.z-=4*walk*lowView/units;
  }
  // Keep the ear tips readable above the silhouette of the back.
  lift*=lowView;
  earL.rotateX(.16*lift).rotateZ(.22*lift);
  earR.rotateX(.16*lift).rotateZ(-.22*lift);
  if(gaze){
    head.rotateX(-.45*MathUtils.smoothstep(pitch,25,60)*gaze);
    // Straight from behind the foreshortened ears point down across the
    // back if they inherit the same head lift as the front-facing view.
    // Release this with the upper body as it lowers onto the forepaws.
    if(d===4&&upright){
      const up=MathUtils.smoothstep(pitch,30,60)*upright*gaze;
      head.rotateX(.56*up);
      earL.rotateX(.96*up).rotateZ(-.42*up);
      earR.rotateX(.96*up).rotateZ(.42*up);
    }
    const turn=side?14*upright+10*moving+15*stride:front?4*stride:0;
    head.rotateY(sign*MathUtils.degToRad(turn)*Math.cos(pitch*Math.PI/180)*gaze);
    if(side&&nod)head.rotateX(MathUtils.degToRad(nod)*lowView*gaze);
  }
}
