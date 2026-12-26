import {paletteGLSL} from './sprite-ink.js';

// Opaque entries in tools/autosprite/companion-camera.mjs, in sheet order.
// All are display colors, shared by the actor and the final ink pass.
export const blastoiseColors={
  ink:'172031', navy:'293653', deepBlue:'37507a', shade:'4d6a96',
  mid:'6489bb', skin:'7aa2ce', sky:'a5c6e0',
  seam:'412d25', bark:'60412f', umber:'815538', shell:'a5734e', ochre:'c99965',
  sand:'ad8e64', tan:'d4b888', belly:'efd59d', cream:'ffe6af',
  steel:'535c65', pewter:'849096', silver:'abb8ba', rim:'d6dfd9', ivory:'fff8df',
};

export const blastoiseInkGLSL=paletteGLSL('bt',blastoiseColors)+`
  vec3 blastoiseLine(vec3 c){
    return c.r>c.b+.12 && c.r>c.g+.05 ? bt_seam : bt_ink;
  }`;

// Same screen-space key and byte thresholds as the offline sprite camera.
// The texture carries the painted occlusion and panel lines. Only nudge the
// ramp with the normal, so a camera turn cannot relight a whole limb.
export const blastoiseFillGLSL=blastoiseInkGLSL+`
  uniform bool uSpriteInk;
  vec3 blastoiseFill(vec3 srgb,vec3 viewNormal){
    vec3 c=255.*srgb;
    float k=(c.r+c.g+c.b)/3.;
    if(k<65.)return bt_ink;
    if(k>245.)return bt_ivory;
    float l=dot(viewNormal,vec3(-.36,.72,.59));
    if(c.b-c.r>13. && c.b-c.g>6.){
      float z=.55*c.g+.45*c.b+21.*(l-.5);
      return z<65.?bt_navy:z<92.?bt_deepBlue:z<132.?bt_shade:
             z<162.?bt_mid:z<202.?bt_skin:bt_sky;
    }
    if(c.r-c.b>25. && c.r-c.g>8.){
      if((c.g-c.b>c.r-1.04*c.g && c.r>167.) || c.r>211.){
        float z=.44*c.r+.56*c.g+17.*(l-.5);
        return z<164.?bt_sand:z<200.?bt_tan:z<236.?bt_belly:bt_cream;
      }
      float z=.68*c.r+.32*c.g+22.*(l-.5);
      return z<80.?bt_seam:z<101.?bt_bark:z<131.?bt_umber:z<171.?bt_shell:bt_ochre;
    }
    float v=k+24.*(l-.6);
    return v<71.?bt_ink:v<107.?bt_steel:v<156.?bt_pewter:
           v<201.?bt_silver:v<240.?bt_rim:bt_ivory;
  }

  bool brownScute(vec3 c){
    return all(equal(c,bt_bark))||all(equal(c,bt_umber))||
           all(equal(c,bt_shell))||all(equal(c,bt_ochre));
  }`;
