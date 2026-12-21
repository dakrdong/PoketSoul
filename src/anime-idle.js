// The same clock drives every camera angle, even during a view change.
export function idlePose(time,pose){
  const t=time%4, beat=Math.PI*t;
  const flick=Math.exp(-(((t-2.65)/.20)**2))*Math.sin((t-2.58)*16);
  pose.set(Math.sin(beat),Math.sin(beat-.7),flick,1-Math.min(1,Math.max(0,(Math.abs(t-1.35)-.045)/.075)));
  return pose;
}

// Joint pivots in the three 1024px drawings. Sample in local coordinates
// so the pixel grid stays fixed while the pose moves underneath it.
export const animeIdleGLSL=`
uniform vec4 pose;
uniform float viewSlot;
vec2 pivot(vec2 p,vec2 origin,float angle){
  float c=cos(angle),s=sin(angle);
  return origin+mat2(c,s,-s,c)*(p-origin);
}
vec4 idleInk(vec2 uv){
  bool side=viewSlot==1.,back=viewSlot==2.;
  bool dots=studyGrid>0.;
  vec2 p=(dots?(floor(uv*studyGrid)+.5)/studyGrid:uv)*1024.;
  float lift=1.-smoothstep(540.,885.,p.y);
  float center=side?633.:512.;
  float tailX=back?1024.-p.x:p.x;
  float tail=(1.-smoothstep(side?399.:222.,side?493.:333.,tailX))*smoothstep(223.,283.,p.y);
  float head=lift*(1.-tail);
  p.y+=13.*pose.x*head;
  p.x-=(p.x-center)*.022*pose.x*head*smoothstep(520.,685.,p.y);
  // The tips lag behind the chest. Blend into the base before the skull.
  float earSide=p.x<center?-1.:1.;
  float ear=(1.-smoothstep(151.,278.,p.y))*smoothstep(40.,120.,abs(p.x-center));
  vec2 base=vec2(side?595.:512.+earSide*127.,273.);
  p=pivot(p,base,ear*(earSide*.055*pose.y+(earSide<0.? .16:-.045)*pose.z));
  p=pivot(p,vec2(back?732.:side?453.:303.,side?790.:702.),tail*(back?-1.:1.)*.074*pose.y);
  // Close each eye against its local lid, keeping the cheek and nose still.
  vec2 eye=side?vec2(765.,401.):vec2(512.+earSide*97.5,398.);
  vec2 delta=p-eye;
  vec2 radius=side?vec2(26.,33.):vec2(32.,34.);
  bool lid=!back&&pose.w>0.&&all(lessThan(abs(delta),radius+vec2(3.,2.)));
  float curl=delta.y-5.+5.*pow(abs(delta.x)/radius.x,2.);
  if(lid)p.y=eye.y+curl/max(.04,1.-pose.w);
  float lod=dots?2.7:max(0.,log2(1024.*length(fwidth(uv))*.65));
  vec2 at=(clamp(p,vec2(1.),vec2(1023.))+vec2(1024.*viewSlot,0.))/vec2(3072.,1024.);
  vec4 ink=textureLod(atlas,at,lod);
  ink.rgb/=max(.001,ink.a);
  if(lid){
    vec3 fur=vec3(1.,.84,.216);
    if(abs(p.y-eye.y)>radius.y||pose.w>.95)ink=vec4(fur,1.);
    // Keep closed lids on one unbroken row even between grid centres.
    float line=dots?1.-step(512./studyGrid,abs(delta.y-4.)):1.-smoothstep(2.,4.,abs(curl));
    if(abs(delta.x)<radius.x)ink.rgb=mix(ink.rgb,vec3(.15,.09,.1),line*pose.w);
  }
  if(dots){
    // Sample just inside the neighbouring cells to preserve thin contour ink.
    vec2 stepUV=1.02/(studyGrid*vec2(3.,1.));
    float edge=min(min(textureLod(atlas,at+vec2(stepUV.x,0.),2.).a,textureLod(atlas,at-vec2(stepUV.x,0.),2.).a),
                   min(textureLod(atlas,at+vec2(0.,stepUV.y),2.).a,textureLod(atlas,at-vec2(0.,stepUV.y),2.).a));
    if(!lid&&(ink.a<.87||edge<.65))ink.rgb=vec3(.18,.11,.12);
    else if(!back&&(side?p.x>803.:abs(p.x-center)<65.)&&p.y>420.&&p.y<494.&&ink.r<.86)
      ink.rgb=mix(vec3(.16,.09,.11),ink.rgb,smoothstep(.55,.86,ink.r));
    if(!side&&!back&&abs(p.x-512.)<64.&&p.y>420.&&p.y<496.){
      float x=abs(p.x-512.);
      bool nose=x<12.&&abs(p.y-431.)<512./studyGrid;
      bool smile=x<60.&&abs(p.y-466.-11.*sin(x*.054))<512./studyGrid;
      ink.rgb=nose||smile?vec3(.16,.09,.11):vec3(1.,.84,.216);
    }
    ink.rgb=floor(ink.rgb*24.+.5)/24.;
  }
  return ink;
}`;
