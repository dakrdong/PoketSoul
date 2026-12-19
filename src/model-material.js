import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {motionCell,frameSize} from './auto-motion.js';
import {density,originX,originY,projectView,referenceSkin,middleProfile} from './model-views.js';

// Compute UVs once on a stationary copy of the skeleton. They never depend
// on the current bone transforms or on the fragment's screen coordinates.
export function fieldMaterial(scene,animations,sheets){
  const mesh=scene.getObjectByName('Pikachu');
  const base=mesh.material.map;
  base.colorSpace=T.NoColorSpace;
  const rig=clone(scene),mixer=new T.AnimationMixer(rig);
  mixer.clipAction(T.AnimationClip.findByName(animations,'Idle')).play();
  mixer.update(0);
  const reference=referenceSkin(rig),profiles=mesh.userData.fieldViews;
  const cache=new Map();
  function view(dir,tier){
    const key=tier*8+dir;
    if(!cache.has(key)){
      const {art,delta}=projectView(reference(dir,tier*30),profiles[key]);
      const [x,y]=motionCell({clip:'idle',index:0},dir);
      for(let i=0;i<art.length;i+=3){
        art[i]=x*frameSize[0]+originX+art[i];
        art[i+1]=y*frameSize[1]+originY-art[i+1];
      }
      cache.set(key,{art,delta});
    }
    return cache.get(key);
  }

  const geometry=mesh.geometry;
  const count=geometry.attributes.position.count;
  const attach=(name,width)=>{
    const a=new T.BufferAttribute(new Float32Array(count*width),width);
    geometry.setAttribute(name,a.setUsage(T.DynamicDrawUsage));
    return a;
  };
  const uv0=attach('paintA',3),uv1=attach('paintB',3),offset=attach('profile',2);
  const uniforms={
    base:{value:base},artA:{value:null},artB:{value:null},amount:{value:1},blink:{value:false}
  };
  mesh.material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec3 paintA,paintB;
      attribute vec2 profile;
      uniform float amount;
      varying vec3 a,b,rest,normalView;
      varying vec2 tex;
      varying float viewZ;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        a=paintA;
        b=paintB;
        tex=uv;
        rest=position;
        normalView=normalMatrix*objectNormal;
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        p.xy+=profile*amount/${density.toFixed(1)};
        viewZ=p.z+5.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D base,artA,artB;
      uniform float amount;
      uniform bool blink;
      varying vec3 a,b,rest,normalView;
      varying vec2 tex;
      varying float viewZ;
      vec4 pigment(sampler2D sheet,vec3 ref){
        if(ref.z<.36)return vec4(0.);
        ivec2 cell=ivec2(floor(ref.xy));
        vec4 color=texelFetch(sheet,cell,0);
        if(color.a<.5)return vec4(0.);
        // Outer ink is produced by the mesh silhouette. Do not bake it
        // into the fur when a previously hidden surface turns into view.
        float surrounded=min(min(texelFetch(sheet,cell+ivec2(1,0),0).a,texelFetch(sheet,cell-ivec2(1,0),0).a),
          min(texelFetch(sheet,cell+ivec2(0,1),0).a,texelFetch(sheet,cell-ivec2(0,1),0).a));
        if(surrounded<.5 && color.r<.62)return vec4(0.);
        return color;
      }
      void main(){
        vec3 normal=normalize(normalView);
        vec3 color=texture2D(base,tex).rgb;
        vec4 paint=vec4(0.);
        if(amount>.015){
          paint=pigment(artA,a);
          if(paint.a<.5)paint=pigment(artB,b);
        }
        if(color.r>.93 && color.b<.6 && rest.y>.05){
          float light=dot(normal,normalize(vec3(-.32,.73,.7)));
          if(light<-.25)color=vec3(228.,138.,24.)/255.;
          else if(light<.16)color=vec3(246.,180.,32.)/255.;
          else if(light>.93 && rest.y>.7)color=vec3(255.,232.,92.)/255.;
        }
        if(paint.a>.5 && rest.y>.072)color=mix(color,paint.rgb,smoothstep(.42,.78,amount));
        if(blink && rest.z>.066 && abs(rest.x)>.055 && abs(rest.x)<.18 &&
           rest.y>.60 && rest.y<.72 && (color.r<.32 || color.b>.87))
          color=abs(rest.y-.658)<.014?vec3(26.,17.,15.)/255.:vec3(255.,211.,44.)/255.;
        gl_FragColor=vec4(color,clamp(.4*viewZ,.05,1.));
      }`
  });
  let last=-1;
  return (dir,pitch,amount,blink)=>{
    const key=dir+pitch*8;
    if(last!==key){
      const lo=Math.floor(pitch/30),hi=Math.ceil(pitch/30);
      const l=view(dir,lo),h=view(dir,hi);
      uv0.array.set(l.art);
      uv1.array.set(h.art);
      if(lo!==hi)l.middle??=middleProfile(reference(dir,pitch),l.delta,h.delta);
      offset.array.set(lo===hi?l.delta:l.middle);
      uv0.needsUpdate=uv1.needsUpdate=offset.needsUpdate=true;
      uniforms.artA.value=sheets[lo+1];
      uniforms.artB.value=sheets[hi+1];
      last=key;
    }
    uniforms.amount.value=amount;
    uniforms.blink.value=blink;
  };
}

// Resolve coverage from the actual 3D render. Pick a centre texel so a
// one-pixel glint or mouth survives without averaging the original palette.
export function inkPass(texture){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{image:{value:texture},moving:{value:false}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=vec2(uv.x,1.-uv.y);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D image;
      uniform bool moving;
      vec4 sampleCell(ivec2 q){
        if(any(lessThan(q,ivec2(0))) || any(greaterThanEqual(q,textureSize(image,0))))return vec4(0.);
        vec4 color=vec4(0.);
        float score=100.,count=0.;
        for(int j=0;j<4;j++)for(int i=0;i<4;i++){
          vec4 p=texelFetch(image,q+ivec2(i,j),0);
          if(p.a<=.0)continue;
          count++;
          vec2 d=vec2(i,j)-vec2(1.48,1.48);
          float dist=dot(d,d);
          if(dist<score){color=p;score=dist;}
        }
        return count>=7.?color:vec4(0.);
      }
      void main(){
        ivec2 q=ivec2(floor(coord*vec2(textureSize(image,0))*.25))*4;
        ivec2 dx=ivec2(4,0),dy=ivec2(0,4);
        vec4 p=sampleCell(q);
        if(p.a==0.){
          if(sampleCell(q-dx).a+sampleCell(q+dx).a+sampleCell(q-dy).a+sampleCell(q+dy).a==0.)discard;
          p.rgb=vec3(26.,17.,15.)/255.;
        }else if(moving && p.r>.9 && p.b<.65){
          float nearZ=max(max(sampleCell(q-dx).a,sampleCell(q+dx).a),max(sampleCell(q-dy).a,sampleCell(q+dy).a));
          if(nearZ>p.a+.042)p.rgb=vec3(106.,50.,18.)/255.;
        }
        gl_FragColor=vec4(p.rgb,1.);
      }`
  }));
}
