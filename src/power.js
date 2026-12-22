// [start in ms, AGY sheet number, optional facing offset in eighth turns].
// Linked attacks start directly after the last contact, before the solo recovery.
function move(label,dur,link,points,damage,contacts,cels,next){
  const times=cels.map(([ms])=>ms);
  return {label,dur,cancelAt:link/dur,points,damage,contacts,cels,times,next,step:0,frames:times.length};
}
export const quickStart=.79;
export const powers={
  power1:move('할퀴기',1.5,1.1,5,15,[.8,1],[
    [0,0],[120,19],[260,1],[410,19,-1],[560,1,-1],
    [700,2],[755,25],[845,22,1],[905,17],[955,26],[1050,30,-1],
    [1100,31,-1],[1220,21],[1360,0]
  ],'power2'),
  power2:move('꼬리 휘두르기',2,1.3,10,40,[1.15],[
    // Keep the paws planted through the transfer from the second swipe.
    // Turn from the low crouch before opening the arms for the spin.
    [0,31,-1],[120,31],[265,13],[410,32],[560,32,1],[710,8,1],[855,7,1],
    ...Array.from({length:8},(_,i)=>[1000+Math.floor(i*37.5),24,-i]),
    [1300,10],[1420,11],[1550,6],[1700,16],[1850,0]
  ],'power3'),
  power3:move('전광석화',1.1,1.1,15,50,[quickStart],[
    [0,10],[100,11],[240,12],[370,22],[500,17],[620,20],
    [710,13],[quickStart*1000,14],[900,15],[1040,27],
    // The landing cels play after the active dash. They never extend its hitbox.
    [1100,23],[1150,29],[1370,28],[1440,16]
  ])
};
export function powerFrame(spec,u){
  const ms=u*spec.dur*1000;
  return spec.times.findLastIndex(t=>t<=ms+1e-6);
}

// Both axes start on the push-off cel. Accelerate through the first
// metre, then keep gaining speed until the slam at the end of the dash.
export function quickDistance(t){
  const u=Math.max(0,Math.min(1,(t-quickStart)/(powers.power3.dur-quickStart)));
  return 5*u*(.42+.58*u);
}
export function quickHeight(t){
  const progress=quickDistance(t)/5;
  return 4*.46*progress*(1-progress);
}
export const landingDuration=.39;
export function landingAge(player){
  return player.landing?player.combat.time-player.landing.time:Infinity;
}

// At the midpoint the delayed tip catches up with the root and reaches
// maximum extension. The electric filament uses the same path as the ink.
export function whipAngle(u,f){
  return Math.PI*(1-2*u)+f*f*.74*Math.sin(2*Math.PI*u);
}
export function whipRadius(u,f){
  return .18+(.53+1.29*Math.sin(Math.PI*u)**2)*f;
}
