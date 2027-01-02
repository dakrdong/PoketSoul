// Keep physical keys independent of touch. Pointer cancellation never releases
// a real key and keyboard keyup never cancels a held virtual control.
export class DriveKeys extends Set{
  stick=null;
  charging=false;
  clear(){
    super.clear();
    this.stick=null;
    this.charging=false;
  }
  steer(x,y){
    const r=Math.hypot(x,y);
    if(r<.16){this.stick=null;return;}
    // Keep straight steps and backsteps easy even with a slightly off-axis thumb.
    if(Math.abs(x)<r*.16)x=0;
    if(Math.abs(y)<r*.16)y=0;
    const n=Math.hypot(x,y);
    this.stick={x:x/n,y:y/n,run:r>=(this.stick?.run ? .59 : .73)};
  }
  has(code){
    if(super.has(code))return true;
    if(code==='KeyY')return this.charging;
    const s=this.stick;
    if(!s)return false;
    switch(code){
      case 'ShiftLeft':return s.run;
      case 'KeyW':return s.y<0;
      case 'KeyA':return s.x<0;
      case 'KeyS':return s.y>0;
      case 'KeyD':return s.x>0;
      default:return false;
    }
  }
}

export function axes(keys){
  return keys.stick??{
    x:Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft')),
    y:Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))
  };
}

export function travelAngle(keys,x,y){
  const a=Math.atan2(x,y),step=Math.PI/4;
  return keys.stick?a:Math.round(a/step)*step;
}
