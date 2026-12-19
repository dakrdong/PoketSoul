import * as T from 'three';

export function pixelRenderer(canvas) {
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'low-power',stencil:false});
  const heights=[180,144,270,360];
  function resize(index){
    const h=heights[index];
    renderer.setSize(Math.round(h*innerWidth/innerHeight),h,false);
  }
  function render(scene,camera){
    renderer.render(scene,camera);
  }
  return {renderer,resize,render,levels:heights.length,stats:renderer.info.render};
}
