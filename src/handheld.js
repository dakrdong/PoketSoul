// Whole scene, ink and emission share the same nearest-neighbour grid.
// A width-only minimum squeezes circular FX in portrait. Increase the
// shared grid height instead, bounded for very narrow split-screen views.
export function dotHeight(style,aspect=1){
  const base=[192,240,320][style.density];
  return Math.max(base,Math.min(480,Math.ceil(160/aspect)));
}

export const handheldGLSL=`
  uniform bool uHandheld;
  vec3 fxInk(vec3 c){
    float l=dot(c,vec3(.24,.64,.12));
    vec3 hot;
    if(min(c.r,min(c.g,c.b))>.86)hot=vec3(31,31,30);
    // Keep the violet tracking line distinct from the gold parry window.
    else if(c.b>c.g+.15&&c.r>c.g+.14&&c.b>=c.r)
      hot=l<.24?vec3(7,4,12):l<.55?vec3(19,8,29):l<.73?vec3(28,14,31):vec3(31,23,31);
    else if(c.g>c.b+.095&&c.b>c.r+.17)
      hot=l<.36?vec3(2,9,10):l<.66?vec3(3,21,16):vec3(11,31,24);
    else if(c.b>c.r+.08)
      hot=l<.18?vec3(2,3,7):l<.33?vec3(3,7,13):l<.49?vec3(4,12,19):
        l<.68?vec3(6,19,25):l<.84?vec3(13,26,29):vec3(25,31,31);
    else if(c.g>c.r+.1)
      hot=l<.37?vec3(3,9,8):l<.68?vec3(8,20,16):vec3(23,31,23);
    else if(c.r>c.g*1.65&&c.b>c.g)
      hot=l<.25?vec3(9,3,7):l<.43?vec3(24,4,8):vec3(31,9,10);
    else hot=l<.22?vec3(5,3,5):l<.42?vec3(14,6,4):l<.65?vec3(26,12,4):
        l<.86?vec3(31,22,9):vec3(31,29,20);
    return mix(c,hot/31.,uHandheld?1.:.68);
  }
`;
