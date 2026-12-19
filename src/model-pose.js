// Angle-specific joint offsets in radians for the eight field views.
// The two ears in the source mesh have different lengths and rest angles.
export function fieldPose(scene){
  const joints=['Spine','Head','EarR','EarL','TailTip','Tail'].map(name=>scene.getObjectByName(name));
  const [spine,head,right,left,blade,tail]=joints;
  const saved=joints.map(joint=>joint.quaternion.clone());
  // Each pair is local pitch and yaw for the blade at a measured view.
  // Keep the first joint centred. Swing it away from the head in side views.
  const fan=[
    [[0,0],[0,.88],[0,0],[0,-1.4],[0,0],[.33,-.65],[0,0],[0,-1.12]],
    [[0,0],[.29,-.84],[-.33,.08],[.32,-1.13],[0,0],[0,-.84],[.33,.08],[-.32,-1.45]],
    [[0,0],[-.33,-1.12],[-.33,.08],[0,-1.13],[0,-.28],[0,-1.13],[0,-.48],[-.66,-1.78]]
  ];

  function apply(dir,pitch,amount){
    const front=dir===1 || dir===7,side=dir===2 || dir===6;
    const overhead=Math.max(0,Math.min(1,pitch/60));
    const lean=amount*(1-.85*overhead);
    if(front){
      const sign=dir===1?1:-1;
      spine.rotateZ(-sign*.21*lean);
      spine.rotateX(.18*lean);
      head.rotateX(-.14*lean);
      head.rotateY(-sign*.045*lean);
      head.rotateZ(sign*.34*lean);
      if(dir===1){
        right.rotateX(-.23*amount);
        right.rotateZ(-.08*amount);
        left.rotateZ(1.22*amount);
        left.rotateX(-.91*amount);
      }else{
        left.rotateX(-.65*amount);
        right.rotateZ(-.48*amount);
        right.rotateX(-.13*amount);
      }
    }else if(side){
      right.rotateX(-.21*amount);
      left.rotateX(.07*amount);
    }else if(dir===3 || dir===5){
      // Show the edge of the near eye and cheek from behind.
      head.rotateY((dir===3 ? -.37 : .37)*amount);
    }
    // Lift the gaze as the stepped camera rises. Leave the hips and feet alone.
    if(overhead>0 && (front || dir===0)){
      spine.rotateX(-.19*overhead*amount);
      head.rotateX(-.23*overhead*amount);
    }
    const low=fan[Math.floor(2*overhead)][dir],high=fan[Math.ceil(2*overhead)][dir];
    if(side){
      const swing=1.28*Math.min(1,overhead*2)-(dir===6 ? .60*Math.max(0,overhead*2-1) : 0);
      tail.rotateY(-swing*amount);
    }
    blade.rotateX((low[0]+high[0])*.5*amount);
    blade.rotateY((low[1]+high[1])*.5*amount);
  }

  return (dir,pitch,amount,render)=>{
    if(!amount)return render();
    for(let i=0;i<joints.length;i++)saved[i].copy(joints[i].quaternion);
    try{
      apply(dir,pitch,amount);
      return render();
    }finally{
      for(let i=0;i<joints.length;i++)joints[i].quaternion.copy(saved[i]);
    }
  };
}
