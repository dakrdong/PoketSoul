// A second copy of the field renderer with drawn inside lines. The game
// keeps src/tripo-field.js as it is; every edit here must find its target.
import {readFile} from 'node:fs/promises';
const edits=[
  // Room for a part number beside the depth.
  ['new T.WebGLRenderTarget(width*samples,height*samples,nearest)',
   'new T.WebGLRenderTarget(width*samples,height*samples,{...nearest,type:T.FloatType})'],
  ['gl_FragColor=vec4(color,arm<.5 ? .5*z : .5+.25*(z+step(point.y,48.)));',
   'gl_FragColor=vec4(color,(arm>.5?(point.y<48.?3.:2.):leg>.5?1.:torso>.5?0.:4.)+z);'],
  ['float zOf(float a){return a<.5?2.*a:4.*a-2.-step(.75,a);}',
   `float zOf(float a){return fract(a);}
  // How far a neighbour stands in front, once it counts as another shape.
  float over(vec4 c,vec4 s){
    if(s.a<=0.)return 0.;
    float d=fract(s.a)-fract(c.a);
    // The neck is one surface with the body, so it needs a real overlap.
    float a=floor(s.a),b=floor(c.a);
    return d>(a==b||a+b==4.&&a*b==0.?.055:.016)?d:0.;
  }`],
  [/if\(c\.a==0\.&&closest>0\.\)c=[\s\S]*?smoothstep\(\.002,\.025,gap\)\);/,
   `if(c.a==0.&&closest>0.)c=vec4(.151,.082,.086,1.);
      else if(c.a>0.&&c.r>.7&&c.g>.32&&c.b<.7){
        float line=max(max(over(c,right),over(c,left)),max(over(c,above),over(c,below)));
        if(line>0.)c.rgb=vec3(.40,.175,.055);
        else{
          float shade=max(max(over(c,cell(q+2*x)),over(c,cell(q-2*x))),over(c,cell(q+2*y)));
          if(shade>0.)c.rgb=vec3(.905,.52,.056);
        }
      }`]
];
export const ink={name:'ink',setup(b){
  b.onResolve({filter:/tripo-field\.js\?ink$/},a=>({path:new URL('../../src/tripo-field.js',import.meta.url).pathname,namespace:'ink'}));
  b.onLoad({filter:/./,namespace:'ink'},async({path})=>{
    let s=await readFile(path,'utf8');
    for(const [from,to] of edits){
      const next=s.replace(from,()=>to);
      if(next===s)throw Error('ink: '+from);
      s=next;
    }
    return {contents:s,loader:'js',resolveDir:path.slice(0,path.lastIndexOf('/'))};
  });
}};
