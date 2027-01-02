// Bend the normal, never the sprite. Use only texels of the current cel,
// including the alternate arm cel during a punch. UV.y increases downwards.
export const panelLightGLSL=`
  uniform vec3 panelSun;
  vec4 panelSides(vec2 uv,vec2 d,vec2 lo,vec2 hi){
    vec2 a=max(lo,uv-d), b=min(hi,uv+d);
    return vec4(texture2D(atlas,vec2(a.x,uv.y)).a,
                texture2D(atlas,vec2(b.x,uv.y)).a,
                texture2D(atlas,vec2(uv.x,b.y)).a,
                texture2D(atlas,vec2(uv.x,a.y)).a);
  }
  vec3 lightCel(vec3 ink,vec2 uv,float mirror,bool shell){
    vec2 px=1./vec2(textureSize(atlas,0));
    vec2 base=floor(uv*index.zw)/index.zw;
    vec2 lo=base+.5*px, hi=base+1./index.zw-.5*px;
    vec4 nearInk=panelSides(uv,px,lo,hi);
    vec4 body=panelSides(uv,px*(shell?5.:3.),lo,hi);
    vec4 mask=mix(body,nearInk,.32);
    vec2 slope=vec2((mask.x-mask.y)*mirror,mask.z-mask.w);
    vec3 right=vec3(vPanelNorm.z,0.,-vPanelNorm.x);
    vec3 n=normalize(vPanelNorm*.78+right*slope.x+vec3(0.,.22+slope.y,0.));
    float edge=1.-min(min(nearInk.x,nearInk.y),min(nearInk.z,nearInk.w));
    float limit=smoothstep(.12,.38,max(ink.r,max(ink.g,ink.b)));
    if(shell){
      float blue=smoothstep(.09,.27,ink.b-ink.r);
      ink=mix(ink,ink*vec3(.85,.93,1.03),blue);
      ink=mix(ink,vec3(.06,.055,.13),.75*edge);
    }
    // Preserve dark facial features, ink and flat colour ramps. Resolve
    // moonlight in discrete bands on exposed side and top planes only.
    float width=min(1.,dot(slope,slope)*2.4)*(1.-edge);
    float sun=dot(n,panelSun);
    float rim=width*(.46*step(.2,n.y)+.34*step(.04,sun)+.2*step(.42,sun));
    vec3 bounce=courtLight(vWorldPos,n);
    float fire=fireLight(vWorldPos);
    vec3 key=mix(vec3(.905,.906,.965),vec3(1.,.995,1.015),rim);
    vec3 lit=ink*key+limit*(rim*vec3(.17,.22,.25)+bounce*(.45+width*.46)
                      +fire*vec3(.48,.19,.046)*(.86+.63*width))*(1.-edge*.80);
    // Ambient occlusion at the stone plane, with slate bounce on the
    // lower edge. High feet lose the contact tint during a leap.
    float ankle=1.-smoothstep(.025,shell?.51:.16,vWorldPos.y);
    lit*=1.-ankle*vec3(.28,.23,.15);
    lit+=ankle*limit*(1.-edge)*vec3(.016,.027,.049);
    return lit;
  }`;
