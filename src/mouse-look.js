// Pointer lock is asynchronous. Only the current play session may accept it.
export function createMouseLook(canvas,{turn,onUnlock,onFallback}){
  const doc=canvas.ownerDocument;
  let state='free',generation=0;
  function set(next){
    state=next;
    canvas.dataset.mouseLook=next;
  }
  set('free');
  function denied(id){
    if(id!==generation||state!=='pending')return;
    set('fallback');
    onFallback();
  }
  function request(){
    if(state!=='free')return;
    const id=++generation;
    set('pending');
    try{
      if(!canvas.requestPointerLock)return denied(id);
      // Older browsers report the result only via document events.
      canvas.requestPointerLock()?.catch(()=>denied(id));
    }catch{denied(id);}
  }
  function release(){
    ++generation;
    set('free');
    if(doc.pointerLockElement===canvas)doc.exitPointerLock();
  }
  doc.addEventListener('pointerlockerror',()=>denied(generation));
  doc.addEventListener('pointerlockchange',()=>{
    if(doc.pointerLockElement===canvas){
      if(state==='free')doc.exitPointerLock();
      else set('locked');
    }else if(state==='locked'){
      set('free');
      onUnlock();
    }
  });
  // Locked mouse events carry relative movement even at the screen edges.
  // Read just one event stream, never both pointermove and mousemove.
  doc.addEventListener('mousemove',e=>{
    const captured=state==='locked'&&doc.pointerLockElement===canvas;
    const inView=state==='fallback'&&e.target===canvas;
    if(captured||inView)turn(e.movementX,e.movementY);
  });
  return {request,release,get active(){return state!=='free';}};
}
