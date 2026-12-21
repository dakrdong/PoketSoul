// A single skinned GLB supplies both the character and its light-facing shadow.
// Resolve the sixfold surface to the selected dot density after skinning.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {movementPose,pawClearance,poseSequence,diveHistory} from './tripo-motion.js';
import {viewPose} from './tripo-view.js';
import {guardPose} from './guard.js';
import {groundRoll} from './evasion-pose.js';
import {sheetRoll} from './movement.js';
import {pawTravel} from './paw-travel.js';
import {tripoInertia} from './tripo-inertia.js';
import {liveFlex} from './tripo-flex.js';
import {shapeControls} from './tripo-cage.js';
import model from '../models/pikachu-tripo-v2-motion.glb';

const width=144,height=104,ground=70,samples=6;
const nearest={minFilter:T.NearestFilter,magFilter:T.NearestFilter};
const vertexShader=`
  varying vec2 tex;
  varying vec3 n,viewNormal,point;
  varying float depth;
  varying float arm,leg,farSide;
  attribute vec4 limbs;
  #ifdef CAGE
    attribute vec4 nodes,influence;
    uniform vec3 shape[CAGE];
    uniform vec3 hipDelta[HIND_COUNT];
    uniform vec3 faceShift;
    uniform float frontRest;
    uniform float tailFollow;
    uniform mat3 basis;
    uniform float heightOffset;
    uniform float airHeight;
  #endif
  varying float torso;
  uniform float walk,profile,nape;
  #include <morphtarget_pars_vertex>
  #include <skinning_pars_vertex>
  void main(){
    tex=uv;
    #include <beginnormal_vertex>
    if(limbs.x+limbs.y>.5){
      #include <morphnormal_vertex>
    }
    point=position*UNITS;
    torso=limbs.w;
    // The original bands are embossed. Match their normals to the rounded
    // back before skinning so the old grooves don't catch the light.
    if(profile>0.&&torso>.5&&point.z< -12.){
      float back=smoothstep(35.,41.,point.y)*(1.-smoothstep(73.,79.,point.y))
        *(1.-smoothstep(-18.,-12.,point.z));
      vec3 rounded=(point-vec3(0.,37.,-4.))*vec3(.94,.43,1.);
      objectNormal=mix(objectNormal,normalize(rounded),back*profile);
    }
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    if(limbs.x+limbs.y>.5){
      #include <morphtarget_vertex>
    }
    #include <skinning_vertex>
    arm=limbs.x;
    leg=limbs.y;
    // On all fours, soften just the nape. The rig carries the entire back.
    if(nape>0.&&torso>.5&&point.z< -12.&&point.y>29.){
      vec3 p=transformed*UNITS;
      float top=nape*smoothstep(29.,43.,point.y)*(1.-smoothstep(-27.,-12.,point.z));
      const vec2 radius=vec2(28.,8.);
      vec2 fold=(p.xz-vec2(0.,1.))/radius;
      float dip=top*4.*exp(-dot(fold,fold));
      transformed.y-=dip/UNITS;
      objectNormal.xz-=objectNormal.y*2.*dip*fold/radius;
    }
    // Match normals across the overlapping rump and thigh, fading out
    // towards the knee so the folding leg stays readable under the belly.
    if(walk>0.&&limbs.z>.5){
      vec3 p=transformed*UNITS;
      float join=walk*smoothstep(22.,38.,p.y)*(1.-smoothstep(47.,63.,p.y))
        *(1.-smoothstep(-29.,-12.,p.z));
      vec3 roundNormal=(p-vec3(0.,38.,-16.))*vec3(.74,1.,1.);
      objectNormal=mix(objectNormal,normalize(roundNormal),join);
      leg*=1.-join;
    }
    #ifdef CAGE
      transformed=basis*transformed+vec3(0.,heightOffset,0.);
      objectNormal=basis*objectNormal;
      vec3 adjust=shape[int(nodes.x)]*influence.x+shape[int(nodes.y)]*influence.y
                 +shape[int(nodes.z)]*influence.z+shape[int(nodes.w)]*influence.w;
      // The idle fit is a displacement from the bound tail. Rotate it with
      // the same root/tip weights as the mesh, without adding translation.
      if(tailFollow>0.&&skinIndex.x==float(TAIL_BONE))
        adjust=mix(adjust,mat3(skinMatrix)*adjust,tailFollow);
      // Only the upper haunch follows the pelvis. Ankle and pad vertices
      // keep their separately authored reach and contact even in a blend.
      if(limbs.y>.5&&limbs.z>.5&&point.y>17.){
        ivec4 h=ivec4(nodes)-HIND_START;
        vec3 delta=hipDelta[h.x]*influence.x+hipDelta[h.y]*influence.y
                  +hipDelta[h.z]*influence.z+hipDelta[h.w]*influence.w;
        adjust+=delta*smoothstep(17.,31.,point.y);
      }
      // Move the eyes, cheeks and mouth as one rigid patch.
      float face=smoothstep(2.,22.,point.z)*smoothstep(77.,93.,point.y)
        *(1.-smoothstep(122.,140.,point.y));
      // Hands and shoulders share a centre line when the idle faces us.
      // Sub-dot changes of the mouth are especially visible at 144x104.
      adjust*=1.-frontRest;
      adjust=mix(adjust,faceShift,face);
      // Keep all three coordinates of the planted toe pads.
      adjust*=smoothstep(0.,10.,(transformed.y+airHeight)*UNITS);
      transformed+=adjust;
      transformed.y=max(-airHeight,transformed.y);
    #endif
    n=objectNormal;
    viewNormal=normalMatrix*objectNormal;
    farSide=smoothstep(.15,.75,-sign(point.x)*modelViewMatrix[0].z);
    vec4 eye=modelViewMatrix*vec4(transformed,1.);
    depth=.5+(eye.z*UNITS+400.)/330.;
    gl_Position=projectionMatrix*eye;
    #ifdef CAST
      gl_Position.y*=-1.;
    #endif
  }`;

const fragmentShader=`
  varying vec2 tex;
  varying vec3 n,viewNormal,point;
  varying float depth;
  varying float arm,leg,farSide;
  uniform sampler2D albedo;
  varying float torso;
  uniform float profile;
  uniform bool coarseSmile;
  uniform vec3 light;
  uniform bool toon;
  vec3 palette(vec3 c,float key){
    if(c.b>.72&&c.g>.72)return vec3(1.);
    if(c.r<.28&&c.g<.20)return vec3(.105,.067,.085);
    if(c.g<.51&&c.r<.74)return key<.08?vec3(.356,.151,.072):vec3(.463,.209,.075);
    if(c.r>c.g*1.85&&c.g<.48)return key<.06?vec3(.78,.095,.071):vec3(.965,.195,.113);
    if(key<-.52)return vec3(.834,.442,.056);
    if(key<-.18)return vec3(.969,.612,.063);
    if(key<.18)return vec3(1.,.724,.093);
    if(key>.94)return vec3(1.,.916,.414);
    return vec3(1.,.835,.147);
  }
  void main(){
    // GLTFLoader decodes the sRGB map in hardware. The field composites
    // palettes in display space, so convert once before choosing each ramp.
    vec3 color=sRGBTransferOETF(texture2D(albedo,tex)).rgb;
    // The neck hides the upper marking in profile. Keep both tapered bands
    // on the exposed back in bind space so they follow the flexing spine.
    if(profile>0.&&torso>.5&&point.z< -12.&&point.y>29.){
      vec2 bands=mix(vec2(47.,68.),vec2(39.,51.5),profile);
      float along=min(abs(point.y-bands.x),abs(point.y-bands.y));
      float edge=length(vec2(point.x/35.,along/mix(5.,3.85,profile)));
      float dye=1.-smoothstep(.92,1.04,edge);
      // Blend out both old bands including their filtered edges. Both
      // swatches come from this model's map. Leave the tail root intact.
      float oldInk=smoothstep(29.,35.,point.y)*(1.-smoothstep(74.,78.,point.y))
        *(1.-smoothstep(-16.,-12.,point.z));
      vec3 coat=mix(color,vec3(249.,227.,92.)/255.,oldInk);
      color=mix(color,mix(coat,vec3(126.,56.,10.)/255.,dye),smoothstep(0.,.15,profile));
    }
    vec3 normalLocal=normalize(n);
    vec3 view=normalize(viewNormal);
    float fill=dot(view,normalize(vec3(-.26,.44,.86)));
    float key=.66*dot(normalLocal,light)+.36*fill+.066;
    key-=.58*farSide*(arm+leg);
    float collar=1.-smoothstep(1.,9.,abs(point.y-72.));
    key-=.40*collar*smoothstep(9.,25.,point.z);
    key-=.20*(1.-smoothstep(7.,24.,point.y));
    // The lip line is narrower than the mip level picked for the cheek.
    // Sample the painted smile before filtering it down to a single dot.
    bool muzzle=abs(point.x)<14.&&point.y>91.&&point.y<106.&&point.z>41.;
    if(muzzle)color=sRGBTransferOETF(textureLod(albedo,tex,0.)).rgb;
    if(muzzle&&color.g<.52){
      // Mark the low points of the painted smile before they collapse
      // into a single horizontal row on the coarsest grid.
      bool bend=coarseSmile&&point.y<99.&&abs(abs(point.x)-7.)<3.5;
      color=vec3(.17,.07,bend?.35:.045);
    }
    else if(toon){
      color=palette(color,key);
      if(leg>.5&&view.z<.48&&point.y>9.&&point.y<31.)
        color=view.z<.28?vec3(.567,.25,.047):vec3(.911,.52,.053);
    }
    else color=clamp(color*(.83+.21*key)+.03*pow(max(0.,key),15.),0.,1.);
    // Alpha stores depth in three bands: body, upper arm, forearm/paw.
    // Start the inside stroke just above the bind-pose elbow (y=45).
    float z=clamp(depth,.01,.99);
    gl_FragColor=vec4(color,arm<.5 ? .5*z : .5+.25*(z+step(point.y,48.)));
  }`;

const resolveShader=`
  uniform sampler2D surface;
  uniform int block;
  uniform bool toon;
  uniform bool coarseSmile;
  varying vec2 coord;
  float zOf(float a){return a<.5?2.*a:4.*a-2.-step(.75,a);}
  // Keep the nearest covered sample for the bands. Tiny painted marks are
  // resolved separately so the nose, mouth and eye glints survive a reduction.
  vec4 cell(ivec2 q){
    ivec2 size=textureSize(surface,0);
    if(any(lessThan(q,ivec2(0)))||any(greaterThanEqual(q,size)))return vec4(0.);
    if(block==1)return texelFetch(surface,q,0);
    vec4 best=vec4(0.);
    float score=200.,cover=0.,glints=0.,dark=0.,lip=0.,bend=0.,seam=0.;
    for(int j=0;j<block;j++)for(int i=0;i<block;i++){
      vec4 s=texelFetch(surface,q+ivec2(i,j),0);
      if(s.a==0.)continue;
      cover++;
      if(s.b>.78&&s.g>.78)glints++;
      if(s.r<.26&&s.g<.2)dark++;
      if(abs(s.r-.17)<.01&&s.g<.09){lip++;if(s.b>.3)bend++;}
      if(abs(s.r-.567)<.01&&abs(s.g-.25)<.01)seam++;
      vec2 d=vec2(i,j)+.52-float(block)*.5;
      if(dot(d,d)<score){best=s;score=dot(d,d);}
    }
    if(cover<.45*float(block*block))return vec4(0.);
    if(glints>=cover*.31)best.rgb=vec3(1.);
    else if(bend>lip*.5&&lip>=cover*.11)best.r=-1.;
    else if(lip>=cover*.11||dark>=cover*.22)best.rgb=vec3(.105,.067,.085);
    else if(toon&&seam>=cover*.31)best.rgb=vec3(.567,.25,.047);
    return best;
  }
  void main(){
    ivec2 q=ivec2(floor(coord*vec2(textureSize(surface,0))/float(block)))*block;
    vec4 c=cell(q);
    if(toon){
      int stepSize=max(2,block);
      ivec2 x=ivec2(stepSize,0),y=ivec2(0,stepSize);
      vec4 above=cell(q+y);
      // A negative red channel requests a one-dot drop, reusing the upper
      // neighbour already needed for the outline.
      if(c.r<0.)c.rgb=above.r>.7?above.rgb:vec3(1.,.835,.147);
      if(above.r<0.&&c.a>0.)c.rgb=vec3(.105,.067,.085);
      vec4 below=cell(q-y),right=cell(q+x),left=cell(q-x);
      // Keep one white dot inside the pupil when the moving highlight
      // straddles a grid boundary. Reuse the four outline samples.
      if(coarseSmile&&c.b>.78&&(below.b>.78||(coord.x<.5?left.b:right.b)>.78))
        c.rgb=vec3(.105,.067,.085);
      vec4 taps=vec4(right.a,left.a,above.a,below.a);
      float closest=0.,gap=-1.;
      for(int i=0;i<4;i++){
        if(zOf(taps[i])>zOf(closest))closest=taps[i];
        if(taps[i]>0.&&taps[i]<.5)gap=max(gap,zOf(c.a)-zOf(taps[i]));
      }
      if(c.a==0.&&closest>0.)c=vec4(closest>.5?vec3(.41,.20,.075):vec3(.151,.082,.086),1.);
      else if(closest<.5&&c.r>.7&&c.g>.32&&zOf(closest)-zOf(c.a)>.061)
        c.rgb=vec3(.506,.22,.054);
      else if(c.a>=.75&&gap>=-.012)
        c.rgb=mix(c.rgb,vec3(.67,.321,.068),.48+.47*smoothstep(.002,.025,gap));
    }
    if(c.a==0.)discard;
    gl_FragColor=vec4(c.rgb,1.);
  }`;

// The rig comparison renders both files with these exact same passes.
export const tripoShaders={vertexShader,fragmentShader,resolveShader};

export async function tripoField(renderer,caster,style){
  const {scene,animations,parser}=await new GLTFLoader().parseAsync(
    model.buffer.slice(model.byteOffset,model.byteOffset+model.byteLength),'');
  const {units,strides}=parser.json.extras;
  const mesh=scene.getObjectByProperty('isSkinnedMesh',true),head=scene.getObjectByName('Head');
  const earL=scene.getObjectByName('EarL'),earR=scene.getObjectByName('EarR');
  const joints=mesh.geometry.getAttribute('skinIndex');
  const parts=mesh.skeleton.bones.map(({name})=>[
    +/^(Arm|Fore|PawF)/.test(name),
    +/^(Thigh|Shin|Hock|PawH)/.test(name),
    +/^(Belly|Thigh)/.test(name),
    +/^(Belly|Ribcage)$/.test(name)
  ]);
  const limbs=new Float32Array(joints.count*4);
  for(let i=0;i<joints.count;i++){
    limbs.set(parts[joints.getX(i)],4*i);
  }
  mesh.geometry.setAttribute('limbs',new T.BufferAttribute(limbs,4));
  const uniforms={albedo:{value:mesh.material.map},light:{value:new T.Vector3()},coarseSmile:{value:false},
    toon:{value:true},walk:{value:0},profile:{value:0},nape:{value:0},frontRest:{value:0},airHeight:{value:0}};
  const mixer=new T.AnimationMixer(scene);
  const guard=guardPose(scene);
  const paws=pawTravel(scene,true),rollPose=groundRoll(scene);
  const inertia=tripoInertia(scene,units);
  const flex=liveFlex(mesh,units);
  const clearance=pawClearance(scene,mesh);
  const actions=new Map(animations.map(clip=>{
    const action=mixer.clipAction(clip).setEffectiveWeight(0).play();
    action.paused=true;
    action.setLoop(T.LoopOnce,1);
    action.clampWhenFinished=true;
    return [clip.name,action];
  }));
  const defines={UNITS:units.toFixed(1)};
  const fit=style.corrections===0?()=>ground:await shapeControls(parser,mesh,uniforms,defines);
  const ink=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines});
  mesh.frustumCulled=false;
  const scale=.316*units;
  const camera=new T.OrthographicCamera(-width/2/scale,width/2/scale,ground/scale,(ground-height)/scale,.01,800/units);
  const surface=new T.WebGLRenderTarget(width*samples,height*samples,nearest);
  const block={value:samples};
  const resolve=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{surface:{value:surface.texture},toon:uniforms.toon,coarseSmile:uniforms.coarseSmile,block},depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;
      void main(){coord=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:resolveShader
  }));
  resolve.frustumCulled=false;
  const targets=[],clear=new T.Color();
  const sequence=poseSequence(),history=diveHistory(targets);
  const shadow=new T.WebGLRenderTarget(width,height,nearest);
  const cast=new T.ShaderMaterial({
    uniforms,vertexShader,defines:{...defines,CAST:1},
    side:T.DoubleSide,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'
  });
  caster.ink.value=shadow.texture;
  caster.inkGrid.value.set(1,1);
  caster.inkGround.value=ground;
  const sun=new T.Vector3(.71,-.82,0);
  // At +60° the near side of a swinging tail can project more than 34
  // dots below the feet. Move only the render window, never the world pivot.
  function frameAt(row){
    if(camera.top===row/scale)return;
    camera.top=row/scale;
    camera.bottom=(row-height)/scale;
    camera.updateProjectionMatrix();
  }
  function draw(slot,dir,pitch){
    const w=width*samples/block.value,h=height*samples/block.value;
    const target=targets[slot]??=new T.WebGLRenderTarget(w,h,{...nearest,depthBuffer:false});
    target.setSize(w,h);
    target.texture.userData.contactRow=contact;
    camera.rotation.x=-pitch*Math.PI/180;
    camera.position.set(0,0,400/units).applyQuaternion(camera.quaternion);
    scene.rotation.y=dir*Math.PI/4;
    renderer.setRenderTarget(surface);
    renderer.render(scene,camera);
    renderer.setRenderTarget(target);
    renderer.render(resolve,camera);
  }
  const baseHead=new T.Vector3(),baseGaze=new T.Quaternion();
  const baseL=new T.Quaternion(),baseR=new T.Quaternion();
  let last,contact=ground;
  function render(player,t,dir,pitch,compare,show,action,state,preview,continuing){
    const slope=caster.shadowSlope?.value||sun;
    const az=player.yaw-Math.atan2(-slope.x,-slope.y);
    const layers=sequence(preview?.layers??movementPose(player,t,continuing,state),t);
    const rolling=preview?.pose??(!preview&&player.roll&&!player.backstep&&!sheetRoll(player)?player:null);
    const trail=history(player,!compare&&action==='atk5');
    const roll=layers.find(([name])=>name.startsWith('Roll'))?.[1]??0;
    const attacking=/^(atk|heavy|charge)/.test(layers[0][0]);
    const gaze=attacking?0:1-T.MathUtils.smoothstep(Math.min(roll,1-roll),0,.17);
    const moving=layers.reduce((sum,[name,u,w])=>sum+(name==='Down'?u*w:/^(Walk|Run|RollLow)$/.test(name)?w:0),0);
    // P cycles through the native 144×104 grid, then 216×156 and 288×208.
    const size=style.dots?[6,4,3][style.density]:1;
    const fitPitch=state?.lowView?-30:pitch;
    const key=[t,dir,fitPitch,compare,style.toon,size,layers,Math.round(az*64),Math.round(slope.length()*32)].join('/');
    if(last!==key){
      const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
      renderer.getClearColor(clear);
      try{
        renderer.setClearColor(0,0);
        uniforms.toon.value=style.toon;
        uniforms.airHeight.value=preview?.height??player.height??0;
        block.value=size;
        for(const a of actions.values())a.setEffectiveWeight(0);
        let walk=0,run=0,upright=0;
        for(const [name,phase,weight] of layers){
          const a=actions.get(name);
          a.time=phase*a.getClip().duration;
          a.setEffectiveWeight(weight);
          if(name==='Walk')walk+=weight;
          if(name==='Run')run+=weight;
          if(name==='Idle')upright+=weight;
          if(name==='Roll')upright+=weight*gaze;
          if(name==='Down'){
            walk+=weight*T.MathUtils.smoothstep(phase,0,1);
            upright+=weight*(1-T.MathUtils.smoothstep(phase,0,.55));
          }
        }
        uniforms.walk.value=walk;
        // The gallop already rounds the spine on landing. Use the same
        // correction for the visible mesh and the light-facing shadow.
        uniforms.nape.value=T.MathUtils.smoothstep(walk+run,.35,1)*(1-.28*run);
        mixer.update(0);
        inertia.apply(t,layers);
        if((!preview&&player.strafe)||player.guardWeight)flex.capture();
        if(!preview)paws.apply(player,layers);
        scene.position.y=0;
        guard.apply(player);
        flex.apply();
        scene.position.y=clearance(layers);
        if(rolling)rollPose.apply(rolling);
        const r=Math.hypot(slope.x,slope.y);
        uniforms.light.value.set(-r*Math.sin(az),1,r*Math.cos(az)).normalize();
        camera.rotation.x=0;
        camera.position.set(0,0,400/units);
        const correct=d=>{
          const lock=d===0?upright*(1-T.MathUtils.smoothstep(pitch,0,30)):0;
          uniforms.frontRest.value=lock;
          const row=fit(d,fitPitch,rolling?[]:layers);
          if(lock&&uniforms.faceShift)uniforms.faceShift.value.multiplyScalar(1-lock);
          return row;
        };
        contact=correct(compare?2:dir);
        frameAt(ground);
        mesh.material=cast;
        scene.rotation.y=az;
        renderer.setRenderTarget(shadow);
        renderer.render(scene,camera);
        mesh.material=ink;
        frameAt(contact);
        // Keep view-specific posing out of the light pass. Inertia restores
        // the head and both ears to their sampled transforms after drawing.
        baseHead.copy(head.position);
        baseGaze.copy(head.quaternion);
        baseL.copy(earL.quaternion);
        baseR.copy(earR.quaternion);
        const stride=walk+run;
        const view=(slot,d)=>{
          head.position.copy(baseHead);
          head.quaternion.copy(baseGaze);
          earL.quaternion.copy(baseL);
          earR.quaternion.copy(baseR);
          const side=d===2||d===6;
          uniforms.profile.value=side?stride:0;
          uniforms.coarseSmile.value=size===6&&style.toon&&d===0&&pitch<=15&&upright>.5;
          if(!rolling)viewPose(head,earL,earR,units,d,pitch,walk,run,moving,upright,gaze);
          if(slot)correct(d);
          draw(slot,d,pitch);
        };
        view(0,compare?2:dir);
        if(compare){view(1,0);view(2,4);}
        last=key;
      }finally{
        flex.restore();
        guard.restore();
        rollPose.restore();
        paws.restore();
        inertia.restore();
        renderer.setRenderTarget(target);
        renderer.setClearColor(clear,alpha);
      }
    }
    show(targets[0],contact,compare?targets[1]:null,compare?targets[2]:null,trail);
  }
  // Match the distance travelled to a full cycle at the authored cadence.
  render.strides={...strides,sheetClock:true,sheetRoll:!style.shoulderRoll,sideWalk:.72,pace:{
    walk:strides.walk/actions.get('Walk').getClip().duration,
    run:strides.run/actions.get('Run').getClip().duration
  }};
  return render;
}
