import * as T from 'three';

// 캐릭터의 윤곽과 명암은 원화에 들어 있어 별도 후처리가 필요 없다.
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
  return {resize,render,levels:heights.length,stats:renderer.info.render};
}
