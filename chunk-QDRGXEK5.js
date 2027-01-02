import{D as S,Ea as ao,Fd as So,G as C,I as Z,Ia as Co,Ja as qo,Jd as Fo,Kd as Io,L as mo,Md as Mo,Pc as X,Q as lo,Qc as J,Rc as oo,Rd as ho,S as B,Sd as fo,U as Wo,gd as No,hd as vo,id as D,jd as wo,la as eo,ld as _o,md as no,nd as io,p as Eo,rd as Ao,sa as ro,ud as Oo,va as M,y as T,z as Ko}from"./chunk-HEJCAILR.js";var _w=S.smoothstep,nw=new C(0,0,1),Ow=new C(.8,0,.6);function $o(_){let k=[],y=[],u;return(l,W)=>{let{duration:P,push:H,impact:to}=M.atk5,z=W&&l.atkT>=H[0]&&l.atkT<to,n=l.atkT*P;if(!z||n<u?.ms){for(;k.length;)y.push(k.pop().frame);if(u=null,!z)return k}return u&&n-u.ms>=23&&(k.length===3&&y.push(k.pop().frame),k.unshift({...u,frame:_[0]}),_[0]=y.pop(),u=null),u??(u={pos:new C,ms:n}),u.pos.copy(l.position).setY(l.height),k}}var Qo="./assets/pikachu-actionmesh-game.glb-ZKWVIHQL.pack";var f=144,b=104,$=70,Q=6,R=58,yo={minFilter:T,magFilter:T},jo=`
  varying vec2 tex;
  varying vec3 n,viewNormal;
  varying float depth;
  #include <skinning_pars_vertex>
  void main(){
    tex=uv;
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    n=normalize(objectNormal);
    viewNormal=normalize(normalMatrix*objectNormal);
    vec4 eye=modelViewMatrix*vec4(transformed,1.);
    // Camera sits at z=6 looking at origin; eye.z is centered around -6.0.
    depth=.5+(eye.z+6.)/2.4;
    gl_Position=projectionMatrix*eye;
    #ifdef CAST
      gl_Position.y*=-1.;
    #endif
  }`,Uo=`
  ${Oo}
  uniform bool spriteInk;
  varying vec2 tex;
  varying vec3 n,viewNormal;
  varying float depth;
  uniform sampler2D albedo;
  uniform vec3 light;
  uniform bool toon;

  // 5-band PoketSoul Pikachu cel palette (matches idle/meadow lighting tone).
  vec3 palette(vec3 c,float key){
    // Eye glints (bright neutral white)
    if(c.b>.72&&c.g>.72&&c.r>.72)return vec3(1.);
    // Black ear tips, pupils, nose, mouth
    if(c.r<.28&&c.g<.24&&c.b<.24)return vec3(.105,.067,.085);
    // Brown back stripes & tail base MUST come before red cheeks (brown has r < 0.72)
    if(c.g<.52&&c.r<.72)return key<.08?vec3(.356,.151,.072):vec3(.463,.209,.075);
    // Bright crimson cheeks (high r >= 0.72, low g)
    if(c.r>c.g*1.75&&c.g<.48)return key<.06?vec3(.78,.095,.071):vec3(.965,.195,.113);
    // Signature yellow fur 5-step ramp
    if(key<-.50)return vec3(.834,.442,.056);
    if(key<-.16)return vec3(.969,.612,.063);
    if(key<.20)return vec3(1.,.724,.093);
    if(key>.92)return vec3(1.,.916,.414);
    return vec3(1.,.835,.147);
  }

  void main(){
    vec3 color=sRGBTransferOETF(texture2D(albedo,tex)).rgb;
    vec3 nL=normalize(n);
    vec3 vN=normalize(viewNormal);
    float fill=dot(vN,normalize(vec3(-.26,.44,.86)));
    float key=.64*dot(nL,light)+.38*fill+.08;
    if(toon){
      color=spriteInk?spriteFill(color,spriteLight(vN),false):palette(color,key);
    }else{
      float rim=pow(1.-max(0.,vN.z),2.6)*.14;
      float spec=pow(max(0.,key),18.)*.05;
      color=clamp(color*(.82+.24*key)+vec3(1.,.97,.88)*(rim+spec),0.,1.);
    }
    gl_FragColor=vec4(color,clamp(depth,.02,.98));
  }`,To=`
  ${Oo}
  uniform bool spriteInk;
  uniform sampler2D surface;
  uniform int block;
  uniform bool toon;
  varying vec2 coord;

  vec4 cell(ivec2 q){
    ivec2 size=textureSize(surface,0);
    if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,size)))return vec4(0.);
    if(block==1)return texelFetch(surface,q,0);
    vec4 best=vec4(0.);
    float score=200.,cover=0.,glints=0.,dark=0.;
    for(int j=0;j<block;j++)for(int i=0;i<block;i++){
      vec4 s=texelFetch(surface,q+ivec2(i,j),0);
      if(s.a==0.)continue;
      cover++;
      if(s.b>.78&&s.g>.78&&s.r>.78)glints++;
      if(s.r<.26&&s.g<.22)dark++;
      vec2 d=vec2(i,j)+.52-float(block)*.5;
      if(dot(d,d)<score){best=s;score=dot(d,d);}
    }
    if(cover<.42*float(block*block))return vec4(0.);
    if(glints>=cover*.28)best.rgb=spriteInk?ink_white:vec3(1.);
    else if(dark>=cover*.24)best.rgb=spriteInk?ink_ink:vec3(.105,.067,.085);
    return best;
  }

  void main(){
    ivec2 q=ivec2(floor(coord*vec2(textureSize(surface,0))/float(block)))*block;
    vec4 c=cell(q);
    if(toon){
      int stepSize=max(2,block);
      ivec2 x=ivec2(stepSize,0),y=ivec2(0,stepSize);
      vec4 aR=cell(q+x),aL=cell(q-x),aU=cell(q+y),aD=cell(q-y);
      float closest=max(max(aR.a,aL.a),max(aU.a,aD.a));
      // Outer 1-dot ink silhouette
      if(c.a==0.&&closest>0.){
        gl_FragColor=vec4(spriteInk?(aD.a>aU.a?ink_warm:ink_ink):vec3(.151,.082,.086),1.);
        return;
      }
      // Subtle depth-step crease accent (arms/ears/tail crossing body)
      if(c.a>0.&&c.r>.65&&c.g>.32&&(closest-c.a)>.068){
        c.rgb=spriteInk?ink_ochre:mix(c.rgb,vec3(.506,.22,.054),.65);
      }
    }
    if(c.a==0.)discard;
    gl_FragColor=vec4(c.rgb,1.);
  }`,q=_=>_-Math.floor(_),G=_=>Math.max(0,Math.min(1,_)),hw=[["idle","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uB300\uAE30 (2\uBC1C)"],["crouchDown","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uB2EC\uB9AC\uAE30 \uC900\uBE44"],["walk","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uAC77\uAE30"],["reverse","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uB4B7\uAC78\uC74C"],["run","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 4\uC871 \uB2EC\uB9AC\uAE30"],["sideLeft","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC67C\uCABD \uC606\uAC78\uC74C"],["sideRight","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC624\uB978\uCABD \uC606\uAC78\uC74C"],["roll","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC55E\uAD6C\uB974\uAE30 (24fps)"],["screwLeft","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC67C\uCABD \uAD6C\uB974\uAE30"],["screwRight","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC624\uB978\uCABD \uAD6C\uB974\uAE30"],["backstep","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uBC31\uC2A4\uD15D"],["guard","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC30\uB9AC\uC5B4 \uBC29\uC5B4"],["guardLoop","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC29\uC5B4 \uC720\uC9C0"],["guardwalk","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC29\uC5B4 \uAC78\uC74C"],["charge","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uC804\uAE30 \uCDA9\uC804"],["chargeLoop","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uCDA9\uC804 \uC720\uC9C0"],["parry","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uAF2C\uB9AC \uD328\uB9C1"],["reflect","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC18\uC0AC \uD328\uB9C1"],["atk1","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 1\uD0C0 \uC67C\uC190 \uCE58\uAE30"],["atk2","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 2\uD0C0 \uC624\uB978\uC190 \uCE58\uAE30"],["atk3","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 3\uD0C0 \uAF2C\uB9AC \uD68C\uC804"],["atk4","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 4\uD0C0 \uACF5\uC911\uC81C\uBE44 (24fps)"],["atk5","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 5\uD0C0 \uCC29\uC9C0 \uACF5\uACA9"],["heavy1","\uAC15\uACF5\uACA9 5\uC885 \xB7 1\uD0C0 \uC804\uACA9 \uCC0C\uB974\uAE30"],["heavy2","\uAC15\uACF5\uACA9 5\uC885 \xB7 2\uD0C0 \uBD80\uCC44\uAF34 \uBC29\uC804"],["heavy3","\uAC15\uACF5\uACA9 5\uC885 \xB7 3\uD0C0 \uD68C\uC804 \uC804\uACA9"],["heavy4","\uAC15\uACF5\uACA9 5\uC885 \xB7 4\uD0C0 \uB099\uB8B0 \uAC15\uD558"],["heavy5","\uAC15\uACF5\uACA9 5\uC885 \xB7 5\uD0C0 \uB300\uC9C0 \uBC29\uC804"],["power1","\uD544\uC0B4\uAE30 3\uC885 \xB7 \uD560\uD034\uAE30"],["power2","\uD544\uC0B4\uAE30 3\uC885 \xB7 \uAF2C\uB9AC \uD718\uB450\uB974\uAE30"],["power3","\uD544\uC0B4\uAE30 3\uC885 \xB7 \uC804\uAD11\uC11D\uD654"],["hit","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uC57D\uD53C\uACA9"],["hitHard","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uAC15\uD55C \uD53C\uACA9 (24fps)"],["down","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uC4F0\uB7EC\uC9D0"],["drink","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uBB3C\uC57D \uD68C\uBCF5"],["tired","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uC9C0\uCE68"]];async function fw(_,k,y,u=null,l=null){let{scene:W,animations:P,parser:H}=await new vo().parseAsync(await No(Qo),""),z=(H.json.extras||{}).clips||{},n=W.getObjectByProperty("isSkinnedMesh",!0);n.frustumCulled=!1;let x=null,j=null;if(u&&l){let o=n.material.map;o&&(o.generateMipmaps=!1,o.minFilter=Ko,o.needsUpdate=!0),j=l.createCharacterMaterial("pikachu",o),n.material=j,Fo(n),n.castShadow=!0,n.receiveShadow=!0,x=new Wo,x.name="\uD53C\uCE74\uCE043D",x.scale.setScalar(1.284),x.renderOrder=4,x.add(W),u.add(x),l.registerOutlined(x,1,"pikachu")}let N={albedo:{value:n.material.map},light:{value:new C(.2,.85,.45).normalize()},toon:{value:!0},spriteInk:{value:!1}},Lo=new B({uniforms:N,vertexShader:jo,fragmentShader:Uo}),Yo=new B({uniforms:N,vertexShader:jo,defines:{CAST:1},side:Eo,fragmentShader:"void main(){gl_FragColor=vec4(1.);}"}),{applyPose:zo,blending:Zo,hasClip:Bo}=ho(W,n,P,y),e=new ro(-f/2/R,f/2/R,$/R,($-b)/R,.01,20),xo=new Z(f*Q,b*Q,yo),L={value:Q},go=new lo(new eo(2,2),new B({uniforms:{surface:{value:xo.texture},toon:N.toon,spriteInk:N.spriteInk,block:L},depthTest:!1,depthWrite:!1,vertexShader:`varying vec2 coord;
      void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:To}));go.frustumCulled=!1;let v=[],Go=new mo,ko=new Z(f,b,yo),Do=$o(v);k&&(k.ink.value=ko.texture,k.inkGrid.value.set(1,1),k.inkGround.value=$);let bo=new C(.71,-.82,0),V=0;function Ro(o,O,g,r,s){if(s?.clip&&Bo(s.clip)){if(s.clip==="roll"){let c=O%(oo+.48)/oo;return c<1?{clip:"roll",u:no(c),blend:.045}:{clip:"idle",u:q(O/z.idle.duration),blend:.08}}let w=z[s.clip],E=s.clip==="run"?F.strides.run/F.strides.pace.run:Math.max(.35,w?.duration||1.2),i=w?.loop?1:1.35,A=w?.loop?q(O*i/E):G(O*i%(E+.45)/E);return{clip:s.clip,u:A,blend:.1}}if(o.dead>0)return{clip:"down",u:G(o.dead/.55),blend:.08};if(o.knockdown>0){let w=o.knockdown;return{clip:"down",u:w<.52?.75*S.smoothstep(w,0,.52):w<.72?.75+.25*S.smoothstep(w,.52,.72):1-S.smoothstep(w,.72,1),fallTime:w,blend:.06}}if(o.hit>0)return{clip:o.hitForce?"hitHard":"hit",u:G(o.hit),blend:.045};if(o.drink>0){let w=z.drink;return{clip:"drink",u:D(o.drink,.58,w?.impactPhase??.55),blend:.09}}if(o.parrying&&o.atk){let w=z.parry;return{clip:"parry",u:D(o.atkT,M.atk3.impact,w?.impactPhase??.48),blend:.04}}if(o.atk&&ao[o.atk]){let w=o.atk;return{clip:w,u:io(w,o.atkT,z[w]),blend:w==="power3"?.05:.06}}if(o.landing?.pose){let w=G(qo(o)/Co);return{clip:"power3",u:_o+(1-_o)*w,blend:.05}}if(o.parryMiss>X-J&&!o.busy()&&!o.jump&&o.speed<.2){let w=(X-o.parryMiss)/J;return{clip:"guard",u:.62*Math.sin(Math.PI*w),blend:.045}}if(o.atk){let w=o.atk==="atk_heavy"?"heavy"+(o._atkChainFrom||1):o.atk,E=M[o.atk]||M.atk_heavy,i=z[w];return w==="atk3"||w==="atk4"||w==="atk5"?{clip:w,u:wo(w,o,i),blend:.06}:{clip:w,u:D(o.atkT,E.impact,i?.impactPhase??.55),blend:.05}}if(o.comboStep===4&&o.comboWindow>0)return{clip:"atk4",u:wo("atk4",o,z.atk4),blend:.06};if(o.roll>0)return o.backstep?{clip:"backstep",u:G(o.roll),blend:.045}:o.rollSide<0?{clip:"screwLeft",u:G(o.roll),blend:.045}:o.rollSide>0?{clip:"screwRight",u:G(o.roll),blend:.045}:{clip:"roll",u:no(o.roll),blend:.045};if(o.dashSide>0)return{clip:o.sideDir>=0?"screwLeft":"screwRight",u:G(o.dashSide),blend:.045};if(o.dashFwd>0)return{clip:"power3",u:G(o.dashFwd),blend:.045};if(o.guardWeight>.05){if(o.blockDelay>0)return{clip:"reflect",u:G(1-o.blockDelay/.25),blend:.04};if(o.orbs?.burst)return{clip:"reflect",u:G(1-o.orbs.burst/.25),blend:.04};if(!o.guarding)return{clip:"guard",u:Math.min(o.guardBlend,o.guardAge/.24),blend:.07};if(o.velocity.lengthSq()>.001)return{clip:"guardwalk",u:q(o.step/(2*Math.PI)),blend:.09};if(o.guardAge<.24)return{clip:"guard",u:G(o.guardAge/.24),blend:.07};let E=z.guardLoop?.duration||.42;return{clip:"guardLoop",u:q((o.guardAge-.24)/E),blend:.08}}let p=o.combat;if(p?.charging||p?.release>0){if(!p.charging)return{clip:"charge",u:G(p.release/.18)*V,blend:.08};if(V=G(p.chargeTime/.24),p.chargeTime<.24)return{clip:"charge",u:V,blend:.08};let w=z.chargeLoop?.duration||.67;return{clip:"chargeLoop",u:q((p.chargeTime-.24)/w),blend:.08}}if(o.stance>0)return fo(o);if(o.exhausted>0){let w=z.tired?.duration||.92;return{clip:"tired",u:q(O/w),blend:.12}}let I=o.afterFifth??O,h=z.idle?.duration||1.42;return{clip:"idle",u:q(I/h),blend:.11}}let po="";function U(o,O,g){let r=f*Q/L.value,s=b*Q/L.value,p=v[o]??(v[o]=new Z(r,s,{...yo,depthBuffer:!1}));p.setSize(r,s),p.texture.userData.contactRow=$,e.rotation.x=-g*Math.PI/180,e.position.set(0,0,6).applyQuaternion(e.quaternion),W.rotation.y=O*Math.PI/4,_.setRenderTarget(xo),_.render(W,e),_.setRenderTarget(p),_.render(go,e)}function F(o,O,g,r,s,p,I,h,w,E,i,A){let c=A?.contest,t;if(c){let K=c.release+.21,a=K<0?"chargeLoop":K<.24?"guard":"guardLoop",m=a==="guard"?K/.24:q((K<0?c.age:K-.24)/(z[a]?.duration||.6));t={clip:a,u:m,blend:.07},!c.won&&c.finish>=.29&&(t={clip:"hit",u:.26*S.smoothstep(c.finish,.29,.29+.22),blend:.065})}else t=Ro(o,O,I,h,w);if(x&&j){Io(t,z[t.clip]),zo(t,O,o.hitStop>0),Ao(n,t,O,null,1/0,c),x.visible=!0,x.userData.activeVisible=!0,x.position.set(o.position.x+(I==="sidestep"&&h.motion.x||0),t.clip==="roll"?0:A?.y??o.height,o.position.z+(I==="sidestep"&&h.motion.z||0));let K=s?Math.PI/2:o.yaw,a=c||s||o.atk?K:So(K,A?.az,y.angleStep);x.rotation.set(0,a,0,"YXZ"),(t.clip==="down"||t.clip==="hitHard")&&Mo(x,n,a,t);let m=j.userData.extra;return m.uToon.value=y.toon,m.uSpriteInk.value=y.dots&&y.spriteInk!==!1,m.uCharge.value=A?.charge??0,m.uBoost.value=A?.boost?1:0,m.uFade.value=o.fade??0,t}let d=k?.shadowSlope?.value||bo,Y=o.yaw-Math.atan2(-d.x,-d.y),Po=Do(o,!s&&I==="atk5"),uo=y.dots?[6,4,3][y.density]:1,co=[t.clip,Math.round(t.u*120),Zo(t)||t.layers?Math.round(O*60):0,g,r,s,y.toon,y.spriteInk,uo,Math.round(Y*64)].join("/");if(co!==po){let K=_.getRenderTarget(),a=_.getClearAlpha();_.getClearColor(Go);try{_.setClearColor(0,0),N.toon.value=y.toon,N.spriteInk.value=y.toon&&y.dots&&y.spriteInk!==!1,L.value=uo,zo(t,O);let m=Math.hypot(d.x,d.y);N.light.value.set(-m*Math.sin(Y),1,m*Math.cos(Y)).normalize(),e.rotation.x=0,e.position.set(0,0,6),n.material=Yo,W.rotation.y=Y,_.setRenderTarget(ko),_.render(W,e),n.material=Lo,U(0,s?2:g,r),s&&(U(1,0,r),U(2,4,r)),po=co}finally{_.setRenderTarget(K),_.setClearColor(Go,a)}}p(v[0],$,s?v[1]:null,s?v[2]:null,Po)}if(x){let o=n.geometry.attributes.position,O=0;for(let g=1;g<o.count;g++)o.getZ(g)<o.getZ(O)&&(O=g);F.pulse=g=>x.localToWorld(g.set(0,.48,.36)),F.tailTip=g=>(x.updateMatrixWorld(!0),n.getVertexPosition(O,g).applyMatrix4(n.matrixWorld))}return F.strides={walk:.56,run:1.44,sideWalk:.56,sheetClock:!1,sheetRoll:!0,pace:{walk:2.35,run:4.75}},F}export{hw as a,fw as b};
