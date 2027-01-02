// All coordinates used by the renderer and HUD are in the same landscape space.
export let width=0,height=0,turned=false,handheld=false;

export function viewport(w,h,touch){
  const rotate=touch&&h>w;
  return {width:rotate?h:w,height:rotate?w:h,turned:rotate};
}

export function sizeView(){
  const forced=new URLSearchParams(location.search).get('touch');
  const before=handheld;
  handheld=forced==='1'||(forced!=='0'&&(matchMedia('(pointer:coarse)').matches||
    navigator.maxTouchPoints>0&&(navigator.userAgentData?.mobile||matchMedia('(hover:none)').matches)));
  const view=viewport(window.innerWidth,window.innerHeight,handheld);
  const changed=before!==handheld||width!==view.width||height!==view.height||turned!==view.turned;
  ({width,height,turned}=view);
  const body=document.body;
  body.classList.toggle('handheld',handheld);
  body.classList.toggle('turned',turned);
  if(handheld){
    body.style.setProperty('--wide',width+'px');
    body.style.setProperty('--high',height+'px');
  }
  return changed;
}

export function localDelta(dx,dy,rotate=turned){
  return rotate?{x:dy,y:-dx}:{x:dx,y:dy};
}

export function viewPoint(e){
  return turned?{x:e.clientY,y:height-e.clientX}:{x:e.clientX,y:e.clientY};
}

// Only attempt the native lock on a phone's start gesture. Safari and embedded
// browsers can refuse both calls. The CSS rotation also works without either.
export async function preferLandscape(){
  if(!handheld||!navigator.maxTouchPoints||!screen.orientation?.lock)return;
  try{
    if(!document.fullscreenElement&&document.fullscreenEnabled)
      await document.documentElement.requestFullscreen({navigationUI:'hide'});
    await screen.orientation.lock('landscape');
  }catch{}
}
