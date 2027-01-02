// The simulation owns the contact, flight and landing clocks.
export const strikeAt=.29, dropAt=1.02, skipAt=1.29;
const unit=t=>Math.min(1,Math.max(0,t));
export function toss(boss,end,player,giant,finish,won){
  // The shell is already at the arena limit. Load the feet forward
  // against the stream, then return to the same safe mark on impact.
  const p=boss.position;
  const t=unit((finish+.58)/.77);
  const u=unit((finish-strikeAt-.085)/(dropAt-strikeAt-.085));
  const v=unit((finish-dropAt)/(skipAt-dropAt));
  const travel=won?(1-u)**1.6:1-unit((finish-.20)/.55);
  const step=(giant?2.9:1.65)*t*t*(3-2*t)*travel;
  p.lerpVectors(end,player.position,Math.min(.25,step/Math.max(1,end.distanceTo(player.position))));
  p.y=won?(giant?2.55:1.48)*4*(u*(1-u)+.165*v*(1-v)):0;
}
