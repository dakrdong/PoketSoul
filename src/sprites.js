import * as T from 'three';
import idle from '../sprites/pikachu_idle_8dir_poketsoul.png';
import run from '../sprites/run.png';
import cheer from '../sprites/cheer.png';
import {columns,rows} from './animation.js';

export function sprites(scene,canvas) {
  const loader=new T.TextureLoader();
  const sheets={};
  for(const [name,url] of Object.entries({idle,run,cheer})){
    const texture=loader.load(url);
    texture.minFilter=texture.magFilter=T.NearestFilter;
    texture.generateMipmaps=false;
    texture.flipY=false;
    sheets[name]=texture;
  }
  const geometry=new T.PlaneGeometry(1,1);
  function create() {
    const uniforms={atlas:{value:sheets.idle},index:{value:new T.Vector4(0,0,4,8)},
      screenSize:{value:new T.Vector2()},turn:{value:0},charge:{value:0}};
    // 발바닥을 3D 좌표에 투영하고 화면 도트 하나에 고정한다.
    // 원근과 깊이 검사는 유지하되 그림 자체는 카메라를 향한다.
    const node=new T.Mesh(geometry,new T.ShaderMaterial({
      uniforms,
      vertexShader:`
        uniform vec4 index;
        uniform vec2 screenSize;
        uniform float turn;
        varying vec2 coord;
        void main(){
          vec4 foot=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
          vec4 center=projectionMatrix*modelViewMatrix*vec4(0.,.97,0.,1.);
          float ratio=screenSize.y/180.*6.32/max(.5,center.w);
          vec2 px=round((.5+foot.xy/foot.w*.5)*screenSize);
          vec2 p=position.xy*vec2(144.,104.);
          float sn=sin(turn),cs=cos(turn);
          p=mat2(cs,sn,-sn,cs)*p+vec2(0.,45.);
          foot.xy=(2.*(px+p*ratio)/screenSize-1.)*foot.w;
          gl_Position=foot;
          coord=(index.xy+vec2(uv.x,1.-uv.y))/index.zw;
        }`,
      fragmentShader:`
        varying vec2 coord;
        uniform sampler2D atlas;
        uniform float charge;
        void main(){
          vec4 pixel=texture2D(atlas,coord);
          if(pixel.a<.5)discard;
          gl_FragColor=vec4(pixel.rgb+charge*vec3(.074,.083,.18),1.);
        }`
    }));
    node.frustumCulled=false;
    node.renderOrder=4;
    scene.add(node);
    return node;
  }
  const root=create(),left=create(),right=create();
  left.visible=right.visible=false;
  function set(node,state,dir,charge) {
    const u=node.material.uniforms;
    u.screenSize.value.set(canvas.width,canvas.height);
    u.index.value.set(state.frame,dir,columns[state.action],rows);
    u.atlas.value=sheets[state.action];
    u.turn.value=state.angle;
    u.charge.value=charge;
  }
  function display(state,centers,charge) {
    left.visible=right.visible=!!centers;
    if(centers){
      left.position.x=centers.x;
      root.position.x=centers.y;
      right.position.x=centers.z;
      set(left,state,0,0);
      set(right,state,4,0);
    }
    set(root,state,centers?2:state.dir,charge);
  }
  return {root,display};
}
