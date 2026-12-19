import * as T from 'three';

// Use the sculpt's own colours throughout the animation. All markings
// are skinned surfaces, so changing the view never moves them on the model.
export function fieldMaterial(){
  return new T.ShaderMaterial({
    vertexColors:true,
    uniforms:{blink:{value:false},moving:{value:0}},
    vertexShader:`
      #include <common>
      #include <morphtarget_pars_vertex>
      #include <skinning_pars_vertex>
      attribute float _part;
      varying vec3 pigment,normalView,surfaceView;
      varying float part,restY,viewZ,shade;
      varying vec2 thigh;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        #include <skinning_vertex>
        pigment=color;
        part=_part;
        restY=position.y;
        // The cheek and thigh cast soft shadows on the tucked torso.
        float side=smoothstep(.08,.16,abs(position.x));
        float belly=smoothstep(.055,.17,position.z)*(1.-smoothstep(.24,.34,restY));
        float collar=side*(1.-smoothstep(.015,.085,abs(restY-.415)));
        shade=.54*belly+.40*collar;
        // The crease follows the front rim of the thigh in the bind pose.
        float arc=restY-.16;
        thigh=vec2(restY+1.13*position.z-.195+9.*arc*arc,side);
        normalView=normalMatrix*objectNormal;
        vec4 p=modelViewMatrix*vec4(transformed,1.);
        surfaceView=p.xyz;
        viewZ=p.z+4.;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 pigment,normalView,surfaceView;
      varying float part,restY,viewZ,shade;
      varying vec2 thigh;
      uniform bool blink;
      uniform float moving;
      void main(){
        vec3 surface=cross(dFdx(surfaceView),dFdy(surfaceView));
        vec3 color=sRGBTransferOETF(vec4(pigment,1.)).rgb;
        if(blink && part>3.5){
          if(abs(restY-.637)>.011)discard;
          color=vec3(26.,17.,15.)/255.;
        }
        vec3 normal=normalize(normalView);
        // Let the moving belly and collar shade from the corrected surface.
        if(part==0. && moving>0.){
          float body=smoothstep(.025,.06,restY)*(1.-smoothstep(.47,.54,restY));
          normal=normalize(mix(normal,normalize(surface),moving*body));
        }
        float light=dot(normal,normalize(vec3(-.35,.68,.82)));
        // Separate the tucked feet from the haunch using the same yellow ramp.
        float crease=0.;
        if(part==0.){
          float fold=thigh.y*smoothstep(.046,.099,restY)*(1.-smoothstep(.20,.25,restY));
          crease=moving*fold*(1.-smoothstep(.008,.032,abs(thigh.x)));
          light-=moving*(shade+.85*(1.-smoothstep(.025,.091,restY)))+1.35*crease;
        }
        if(color.r>.96 && color.b<.4){
          if(crease>.6 && light<-.9)color=vec3(174.,91.,20.)/255.;
          else if(light<-.28)color=vec3(224.,142.,23.)/255.;
          else if(light<.12)color=vec3(247.,185.,31.)/255.;
          else if(light>.91)color=vec3(255.,231.,90.)/255.;
        }
        // Store a part id and local depth in the otherwise unused alpha.
        gl_FragColor=vec4(color,(part+clamp(.5+.32*viewZ,.03,.97))*.2);
      }`
  });
}

// Resolve coverage from the actual 3D render. Pick a centre texel so a
// one-pixel glint or mouth survives without averaging the original palette.
export function inkPass(texture){
  return new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{image:{value:texture}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=vec2(uv.x,1.-uv.y);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D image;
      vec4 sampleCell(ivec2 q){
        if(any(lessThan(q,ivec2(0))) || any(greaterThanEqual(q,textureSize(image,0))))return vec4(0.);
        vec4 color=vec4(0.);
        float score=100.,count=0.,marks=0.,glints=0.;
        vec4 mark=vec4(0.);
        for(int j=0;j<4;j++)for(int i=0;i<4;i++){
          vec4 p=texelFetch(image,q+ivec2(i,j),0);
          if(p.a<=.0)continue;
          count++;
          if(floor(p.a*5.)==3.){mark=p;marks++;}
          if(p.b>.95)glints++;
          vec2 d=vec2(i,j)-vec2(1.48,1.48);
          float dist=dot(d,d);
          if(dist<score){color=p;score=dist;}
        }
        if(count<7.)return vec4(0.);
        if(glints>=4.)color.rgb=vec3(1.);
        // The black nose is smaller than the brown smile at this scale.
        return marks>=(mark.r<.13?2.:4.)?mark:color;
      }
      bool line(float current,float other){
        if(other==0.)return false;
        float id=floor(current*5.),next=floor(other*5.);
        float d=fract(other*5.)-fract(current*5.);
        return d>.042 || (id==0. && (next==1. || next==2.) && d>0.);
      }
      void main(){
        ivec2 q=ivec2(floor(coord*vec2(textureSize(image,0))*.25))*4;
        ivec2 dx=ivec2(4,0),dy=ivec2(0,4);
        vec4 p=sampleCell(q);
        if(p.a==0.){
          if(sampleCell(q-dx).a+sampleCell(q+dx).a+sampleCell(q-dy).a+sampleCell(q+dy).a==0.)discard;
          p.rgb=vec3(26.,17.,15.)/255.;
        }else if(p.r>.85 && p.b<.5){
          if(line(p.a,sampleCell(q-dx).a)||line(p.a,sampleCell(q+dx).a)||
             line(p.a,sampleCell(q-dy).a)||line(p.a,sampleCell(q+dy).a))
            p.rgb=vec3(106.,50.,18.)/255.;
        }
        gl_FragColor=vec4(p.rgb,1.);
      }`
  }));
}
