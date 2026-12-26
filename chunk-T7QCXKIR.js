import{$a as B,Ab as Ot,B as F,D as Vt,O as wt,V as ht,Y as T,ab as M,c as lt,eb as Ct,fa as At,fb as Lt,gb as Z,hb as Q,j as _,ja as It,jb as X,k as mt,ka as gt,kb as Y,lb as dt,o as bt,q as h,s as k,tb as tt,u as ct,xb as Rt,z as Et,zb as Tt}from"./chunk-G4S3G6DH.js";var Dt=bt.smoothstep,_t=new h(0,0,1),Bt=new h(.8,0,.6);function Nt(n){let u=[],p=[],l;return(b,c)=>{let{duration:J,push:S,impact:nt}=T.atk5,r=c&&b.atkT>=S[0]&&b.atkT<nt,i=b.atkT*J;if(!r||i<l?.ms){for(;u.length;)p.push(u.pop().frame);if(l=null,!r)return u}return l&&i-l.ms>=23&&(u.length===3&&p.push(u.pop().frame),u.unshift({...l,frame:n[0]}),n[0]=p.pop(),l=null),l??(l={pos:new h,ms:i}),l.pos.copy(b.position).setY(b.height),u}}var zt="./assets/pikachu-actionmesh-game-BMYOZZKG.glb";var z=144,K=104,x=70,v=6,H=58,et={minFilter:_,magFilter:_},xt=`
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
  }`,Kt=`
  ${tt}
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
  }`,Ht=`
  ${tt}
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
  }`,L=n=>n-Math.floor(n),a=n=>Math.max(0,Math.min(1,n)),Ie=[["idle","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uB300\uAE30 (2\uBC1C)"],["crouchDown","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uB2EC\uB9AC\uAE30 \uC900\uBE44"],["walk","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uAC77\uAE30"],["reverse","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uB4B7\uAC78\uC74C"],["run","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 4\uC871 \uB2EC\uB9AC\uAE30"],["sideLeft","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC67C\uCABD \uC606\uAC78\uC74C"],["sideRight","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC624\uB978\uCABD \uC606\uAC78\uC74C"],["roll","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC55E\uAD6C\uB974\uAE30 (24fps)"],["screwLeft","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC67C\uCABD \uAD6C\uB974\uAE30"],["screwRight","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uC624\uB978\uCABD \uAD6C\uB974\uAE30"],["backstep","\uAE30\uBCF8 \uC774\uB3D9\xB7\uD68C\uD53C \xB7 \uBC31\uC2A4\uD15D"],["guard","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC30\uB9AC\uC5B4 \uBC29\uC5B4"],["guardLoop","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC29\uC5B4 \uC720\uC9C0"],["guardwalk","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC29\uC5B4 \uAC78\uC74C"],["charge","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uC804\uAE30 \uCDA9\uC804"],["chargeLoop","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uCDA9\uC804 \uC720\uC9C0"],["parry","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uAF2C\uB9AC \uD328\uB9C1"],["reflect","\uBC29\uC5B4\xB7\uD328\uB9C1\xB7\uCDA9\uC804 \xB7 \uBC18\uC0AC \uD328\uB9C1"],["atk1","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 1\uD0C0 \uC67C\uC190 \uCE58\uAE30"],["atk2","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 2\uD0C0 \uC624\uB978\uC190 \uCE58\uAE30"],["atk3","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 3\uD0C0 \uAF2C\uB9AC \uD68C\uC804"],["atk4","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 4\uD0C0 \uACF5\uC911\uC81C\uBE44 (24fps)"],["atk5","\uAE30\uBCF8 \uACF5\uACA9 5\uC5F0\uD0C0 \xB7 5\uD0C0 \uCC29\uC9C0 \uACF5\uACA9"],["heavy1","\uAC15\uACF5\uACA9 5\uC885 \xB7 1\uD0C0 \uC804\uACA9 \uCC0C\uB974\uAE30"],["heavy2","\uAC15\uACF5\uACA9 5\uC885 \xB7 2\uD0C0 \uBD80\uCC44\uAF34 \uBC29\uC804"],["heavy3","\uAC15\uACF5\uACA9 5\uC885 \xB7 3\uD0C0 \uD68C\uC804 \uC804\uACA9"],["heavy4","\uAC15\uACF5\uACA9 5\uC885 \xB7 4\uD0C0 \uB099\uB8B0 \uAC15\uD558"],["heavy5","\uAC15\uACF5\uACA9 5\uC885 \xB7 5\uD0C0 \uB300\uC9C0 \uBC29\uC804"],["power1","\uD544\uC0B4\uAE30 3\uC885 \xB7 \uD560\uD034\uAE30"],["power2","\uD544\uC0B4\uAE30 3\uC885 \xB7 \uAF2C\uB9AC \uD718\uB450\uB974\uAE30"],["power3","\uD544\uC0B4\uAE30 3\uC885 \xB7 \uC804\uAD11\uC11D\uD654"],["hit","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uC57D\uD53C\uACA9"],["hitHard","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uAC15\uD55C \uD53C\uACA9 (24fps)"],["down","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uC4F0\uB7EC\uC9D0"],["drink","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uBB3C\uC57D \uD68C\uBCF5"],["tired","\uD53C\uACA9\xB7\uC0C1\uD0DC\xB7\uD68C\uBCF5 \xB7 \uC9C0\uCE68"]];async function ge(n,u,p,l=null,b=null){let{scene:c,animations:J,parser:S}=await new Lt().parseAsync(await Ct(zt),""),r=(S.json.extras||{}).clips||{},i=c.getObjectByProperty("isSkinnedMesh",!0);i.frustumCulled=!1;let s=null,$=null;if(l&&b){let t=i.material.map;t&&(t.generateMipmaps=!1,t.minFilter=mt,t.needsUpdate=!0),$=b.createCharacterMaterial("pikachu",t),i.material=$,i.castShadow=!0,i.receiveShadow=!0,s=new Vt,s.name="\uD53C\uCE74\uCE043D",s.scale.setScalar(1.284),s.renderOrder=4,s.add(c),l.add(s),b.registerOutlined(s,1,"pikachu")}let A={albedo:{value:i.material.map},light:{value:new h(.2,.85,.45).normalize()},toon:{value:!0},spriteInk:{value:!1}},vt=new F({uniforms:A,vertexShader:xt,fragmentShader:Kt}),$t=new F({uniforms:A,vertexShader:xt,defines:{CAST:1},side:lt,fragmentShader:"void main(){gl_FragColor=vec4(1.);}"}),{applyPose:ot,blending:Pt,hasClip:jt}=Tt(c,i,J,p),V=new ht(-z/2/H,z/2/H,x/H,(x-K)/H,.01,20),pt=new k(z*v,K*v,et),P={value:v},at=new Et(new wt(2,2),new F({uniforms:{surface:{value:pt.texture},toon:A.toon,spriteInk:A.spriteInk,block:P},depthTest:!1,depthWrite:!1,vertexShader:`varying vec2 coord;
      void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:Ht}));at.frustumCulled=!1;let I=[],rt=new ct,ut=new k(z,K,et),Gt=Nt(I);u&&(u.ink.value=ut.texture,u.inkGrid.value.set(1,1),u.inkGround.value=x);let qt=new h(.71,-.82,0),W=0;function Ut(t,f,O,w,o){if(o?.clip&&jt(o.clip)){if(o.clip==="roll"){let m=f%(M+.48)/M;return m<1?{clip:"roll",u:Y(m),blend:.045}:{clip:"idle",u:L(f/r.idle.duration),blend:.08}}let e=r[o.clip],E=o.clip==="run"?j.strides.run/j.strides.pace.run:Math.max(.35,e?.duration||1.2),g=e?.loop?1:1.35,R=e?.loop?L(f*g/E):a(f*g%(E+.45)/E);return{clip:o.clip,u:R,blend:.1}}if(t.dead>0)return{clip:"down",u:a(t.dead/.55),blend:.08};if(t.knockdown>0){let e=t.knockdown<.72?t.knockdown/.72:(1-t.knockdown)/.28;return{clip:"down",u:a(e),blend:.07}}if(t.hit>0)return{clip:t.hitForce?"hitHard":"hit",u:a(t.hit),blend:.045};if(t.drink>0){let e=r.drink;return{clip:"drink",u:Z(t.drink,.58,e?.impactPhase??.55),blend:.09}}if(t.parrying&&t.atk){let e=r.parry;return{clip:"parry",u:Z(t.atkT,T.atk3.impact,e?.impactPhase??.48),blend:.04}}if(t.atk&&At[t.atk]){let e=t.atk;return{clip:e,u:dt(e,t.atkT,r[e]),blend:e==="power3"?.05:.06}}if(t.landing?.pose){let e=a(gt(t)/It);return{clip:"power3",u:X+(1-X)*e,blend:.05}}if(t.parryMiss>B-.27&&!t.busy()&&!t.jump&&t.speed<.2){let e=(B-t.parryMiss)/.27;return{clip:"guard",u:.62*Math.sin(Math.PI*e),blend:.045}}if(t.atk){let e=t.atk==="atk_heavy"?"heavy"+(t._atkChainFrom||1):t.atk,E=T[t.atk]||T.atk_heavy,g=r[e];return e==="atk3"||e==="atk4"||e==="atk5"?{clip:e,u:Q(e,t,g),blend:.06}:{clip:e,u:Z(t.atkT,E.impact,g?.impactPhase??.55),blend:.05}}if(t.comboStep===4&&t.comboWindow>0)return{clip:"atk4",u:Q("atk4",t,r.atk4),blend:.06};if(t.roll>0)return t.backstep?{clip:"backstep",u:a(t.roll),blend:.045}:t.rollSide<0?{clip:"screwLeft",u:a(t.roll),blend:.045}:t.rollSide>0?{clip:"screwRight",u:a(t.roll),blend:.045}:{clip:"roll",u:Y(t.roll),blend:.045};if(t.dashSide>0)return{clip:t.sideDir>=0?"screwLeft":"screwRight",u:a(t.dashSide),blend:.045};if(t.dashFwd>0)return{clip:"power3",u:a(t.dashFwd),blend:.045};if(t.guardWeight>.05){if(t.blockDelay>0)return{clip:"reflect",u:a(1-t.blockDelay/.25),blend:.04};if(t.orbs?.burst)return{clip:"reflect",u:a(1-t.orbs.burst/.25),blend:.04};if(!t.guarding)return{clip:"guard",u:Math.min(t.guardBlend,t.guardAge/.24),blend:.07};if(t.velocity.lengthSq()>.001)return{clip:"guardwalk",u:L(t.step/(2*Math.PI)),blend:.09};if(t.guardAge<.24)return{clip:"guard",u:a(t.guardAge/.24),blend:.07};let E=r.guardLoop?.duration||.42;return{clip:"guardLoop",u:L((t.guardAge-.24)/E),blend:.08}}let y=t.combat;if(y?.charging||y?.release>0){if(!y.charging)return{clip:"charge",u:a(y.release/.18)*W,blend:.08};if(W=a(y.chargeTime/.24),y.chargeTime<.24)return{clip:"charge",u:W,blend:.08};let e=r.chargeLoop?.duration||.67;return{clip:"chargeLoop",u:L((y.chargeTime-.24)/e),blend:.08}}if(t.stance>0)return Ot(t);if(t.exhausted>0){let e=r.tired?.duration||.92;return{clip:"tired",u:L(f/e),blend:.12}}let d=t.afterFifth??f,N=r.idle?.duration||1.42;return{clip:"idle",u:L(d/N),blend:.11}}let it="";function D(t,f,O){let w=z*v/P.value,o=K*v/P.value,y=I[t]??(I[t]=new k(w,o,{...et,depthBuffer:!1}));y.setSize(w,o),y.texture.userData.contactRow=x,V.rotation.x=-O*Math.PI/180,V.position.set(0,0,6).applyQuaternion(V.quaternion),c.rotation.y=f*Math.PI/4,n.setRenderTarget(pt),n.render(c,V),n.setRenderTarget(y),n.render(at,V)}function j(t,f,O,w,o,y,d,N,e,E,g,R){let m=Ut(t,f,d,N,e);if(s&&$){ot(m,f,t.hitStop>0),s.visible=!0,s.userData.activeVisible=!0,s.position.set(t.position.x+(d==="sidestep"&&N.motion.x||0),m.clip==="roll"?0:R?.y??t.height,t.position.z+(d==="sidestep"&&N.motion.z||0));let U=o?Math.PI/2:t.yaw;s.rotation.y=o||t.atk?U:Rt(U,R?.az,p.angleStep);let C=$.userData.extra;C.uToon.value=p.toon,C.uSpriteInk.value=p.dots&&p.spriteInk!==!1,C.uCharge.value=R?.charge??0,C.uBoost.value=R?.boost?1:0,C.uFade.value=t.fade??0;return}let G=u?.shadowSlope?.value||qt,q=t.yaw-Math.atan2(-G.x,-G.y),kt=Gt(t,!o&&d==="atk5"),ft=p.dots?[6,4,3][p.density]:1,yt=[m.clip,Math.round(m.u*120),Pt(m)||m.layers?Math.round(f*60):0,O,w,o,p.toon,p.spriteInk,ft,Math.round(q*64)].join("/");if(yt!==it){let U=n.getRenderTarget(),C=n.getClearAlpha();n.getClearColor(rt);try{n.setClearColor(0,0),A.toon.value=p.toon,A.spriteInk.value=p.toon&&p.dots&&p.spriteInk!==!1,P.value=ft,ot(m,f);let st=Math.hypot(G.x,G.y);A.light.value.set(-st*Math.sin(q),1,st*Math.cos(q)).normalize(),V.rotation.x=0,V.position.set(0,0,6),i.material=$t,c.rotation.y=q,n.setRenderTarget(ut),n.render(c,V),i.material=vt,D(0,o?2:O,w),o&&(D(1,0,w),D(2,4,w)),it=yt}finally{n.setRenderTarget(U),n.setClearColor(rt,C)}}y(I[0],x,o?I[1]:null,o?I[2]:null,kt)}return j.strides={walk:.56,run:1.44,sideWalk:.56,sheetClock:!1,sheetRoll:!0,pace:{walk:2.35,run:4.75}},j}export{Ie as a,ge as b};
