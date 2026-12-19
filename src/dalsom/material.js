// Indexed-colour pixel rendering for 달솜. The model pass writes a palette
// index, depth and part id. Two small passes reduce 4×4 samples to one field
// dot and draw the outline, so every frame uses the fixed palette only.
import * as T from 'three';
import {palette,outline,decalList,TONE} from './rig.js';

const toneNames=Object.keys(TONE);
const colours=toneNames.flatMap(name=>palette[name].map(hex=>new T.Color().setStyle(hex,T.NoColorSpace)));
const light=new T.Vector3(-.35,.68,.82).normalize();

export function surfaceMaterial(){
  const list=decalList();
  const inverse=list.map(d=>{
    // Rows map a rest-space point into the unit sphere of the painted region.
    const rows=d.axes.map((axis,i)=>axis.map(v=>v/d.r[i]));
    const shift=rows.map(row=>-(row[0]*d.c[0]+row[1]*d.c[1]+row[2]*d.c[2]));
    return new T.Matrix4().set(...rows[0],shift[0],...rows[1],shift[1],...rows[2],shift[2],0,0,0,1);
  });
  const info=list.map(d=>new T.Vector3(d.tone,d.parts?d.parts.reduce((n,p)=>n|1<<p,0):65535,
    d.kind==='eye'?1:d.kind==='glint'?2:0));
  return new T.ShaderMaterial({
    uniforms:{decalInverse:{value:inverse},decalInfo:{value:info},blink:{value:false},light:{value:light}},
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      attribute float _tone;
      attribute float _part;
      flat varying float tone;
      flat varying float part;
      varying vec3 rest,normalView;
      varying float depth;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        rest=position;
        tone=_tone;
        part=_part;
        normalView=normalMatrix*objectNormal;
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        depth=p.z+4.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      const int regions=${list.length};
      uniform mat4 decalInverse[regions];
      uniform vec3 decalInfo[regions];
      uniform bool blink;
      uniform vec3 light;
      flat varying float tone;
      flat varying float part;
      varying vec3 rest,normalView;
      varying float depth;
      void main(){
        float painted=tone;
        int id=int(part+.5);
        for(int i=0;i<regions;i++){
          if(((int(decalInfo[i].y)>>id)&1)==0)continue;
          vec3 q=(decalInverse[i]*vec4(rest,1.)).xyz;
          float kind=decalInfo[i].z;
          // A closed eye is the same region squeezed to a line.
          if(blink){
            if(kind==2.)continue;
            if(kind==1.)q.y*=7.;
          }
          if(dot(q,q)<1.)painted=decalInfo[i].x;
        }
        float lit=dot(normalize(normalView),light);
        float level=lit>.86?0.:lit>.02?1.:lit>-.56?2.:3.;
        // Whole steps of 1/255 survive the 8-bit target exactly.
        gl_FragColor=vec4((painted*4.+level)/255.,clamp(.5+depth*.38,0.,1.),float(id)/255.,1.);
      }`
  });
}

const quad=new T.PlaneGeometry(2,2);
function screenPass(uniforms,fragmentShader){
  const mesh=new T.Mesh(quad,new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader}));
  mesh.frustumCulled=false;
  return mesh;
}

// 4×4 samples → one dot. The part covering most of the dot wins, then the
// most common colour inside that part. Eye glints outvote their surroundings.
export function resolvePass(samples){
  return screenPass({samples:{value:samples}},`
    uniform sampler2D samples;
    void main(){
      ivec2 origin=ivec2(gl_FragCoord.xy)*4;
      int index[16],part[16];
      float depth[16];
      int count=0;
      for(int j=0;j<4;j++)for(int i=0;i<4;i++){
        vec4 s=texelFetch(samples,origin+ivec2(i,j),0);
        if(s.a<.5)continue;
        index[count]=int(s.r*255.+.5);
        part[count]=int(s.b*255.+.5);
        depth[count]=s.g;
        count++;
      }
      if(count<6){gl_FragColor=vec4(0.);return;}
      int owner=part[0],most=0;
      for(int a=0;a<count;a++){
        int votes=0;
        for(int b=0;b<count;b++)if(part[b]==part[a])votes++;
        if(votes>most){most=votes;owner=part[a];}
      }
      int colour=index[0];
      float best=0.,sum=0.,members=0.;
      for(int a=0;a<count;a++){
        if(part[a]!=owner)continue;
        sum+=depth[a];members++;
        float votes=0.;
        for(int b=0;b<count;b++)if(part[b]==owner&&index[b]==index[a])votes++;
        int ramp=index[a]/4;
        if(ramp==${TONE.glint})votes*=4.;
        else if(ramp==${TONE.eye})votes*=1.5;
        if(votes>best){best=votes;colour=index[a];}
      }
      gl_FragColor=vec4(float(colour)/255.,sum/members,float(owner)/255.,1.);
    }`);
}

// Dots → final frame: fixed palette, one-dot outer outline, and inner lines
// where a nearer part overlaps. Rows are written top first, like the atlases.
export function inkPass(cells,height){
  return screenPass({cells:{value:cells},palette:{value:colours},
    outline:{value:new T.Color().setStyle(outline,T.NoColorSpace)}},`
    uniform sampler2D cells;
    uniform vec3 palette[${colours.length}];
    uniform vec3 outline;
    vec4 cell(ivec2 p){
      ivec2 size=textureSize(cells,0);
      if(p.x<0||p.y<0||p.x>=size.x||p.y>=size.y)return vec4(0.);
      return texelFetch(cells,p,0);
    }
    bool overlap(vec4 here,vec4 near,vec4 far){
      if(near.a<.5)return false;
      float step=near.g-here.g;
      float limit=near.b==here.b?.034:.013;
      // Ignore a steady slope. Only a break in depth is an edge.
      float slope=far.a>.5&&far.b==here.b?max(0.,here.g-far.g):0.;
      return step>limit&&step-slope>limit*.6;
    }
    void main(){
      ivec2 p=ivec2(int(gl_FragCoord.x),${height}-1-int(gl_FragCoord.y));
      ivec2 dx=ivec2(1,0),dy=ivec2(0,1);
      vec4 c=cell(p),l=cell(p-dx),r=cell(p+dx),d=cell(p-dy),u=cell(p+dy);
      if(c.a<.5){
        if(l.a+r.a+d.a+u.a<.5)discard;
        gl_FragColor=vec4(outline,1.);
        return;
      }
      int index=int(c.r*255.+.5);
      if(overlap(c,l,r)||overlap(c,r,l)||overlap(c,d,u)||overlap(c,u,d))index=index/4*4+3;
      gl_FragColor=vec4(palette[index],1.);
    }`);
}
