// Sampled from sprites/autosprite/idle.png and direct/run_00.png.
// This palette is in display bytes. Don't run it through scene exposure again.
export const spriteColors = {
  ink: '1a110f', warm: '381e14', dark: '4a210e', seam: '5c3016', charcoal: '342e34',
  bark: '6a3212', ochre: '8a4a1c', umber: 'ba5e14', amber: 'e48a18',
  gold: 'f6b420', yellow: 'ffd32c', light: 'ffe85c', shine: 'fff5a2',
  cheekShade: 'a61a16', cheek: 'e02e20', blush: 'fa6048', white: 'fffdf2',
};

export function paletteGLSL(prefix,colors){
  return Object.entries(colors).map(([name,hex])=>{
    const rgb=hex.match(/../g).map(b=>parseInt(b,16)+'.0');
    return 'const vec3 '+prefix+'_'+name+' = vec3('+rgb.join(',')+')/255.0;';
  }).join('\n');
}

export const spriteInkGLSL = paletteGLSL('ink',spriteColors);

export const spriteLightGLSL = spriteInkGLSL + `
  // The cells are painted from the upper left. Turning in world space must
  // not move a specular spot across the forehead or change the local yellow.
  float spriteLight(vec3 n) {
    return .77*n.y-.29*n.x+.23*n.z;
  }

  vec3 spriteFill(vec3 c, float k, bool clean) {
    vec3 result=ink_yellow;
    if (!clean && min(min(c.r,c.g),c.b)>.72) result=ink_white;
    else if (!clean && c.r<.28 && c.g<.24 && c.b<.24)
      result=ink_ink;
    else if (!clean && c.r>.70 && c.g<.48 && c.r>1.75*c.g)
      result=k<-.10 ? ink_cheekShade : ink_cheek;
    else if (!clean && c.g<.52 && c.r<.72)
      result=k<-.05 ? ink_dark : k<.40 ? ink_bark : ink_ochre;
    else if (k<-.60) result=ink_umber;
    else if (k<-.35) result=ink_amber;
    else if (k<-.12) result=ink_gold;
    return result;
  }`;
