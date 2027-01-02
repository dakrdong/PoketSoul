// Same keys for the regular jet, the deluge and the in-field beam contest.
// Palm and elbow coordinates are measured from the shoulder in sprite dots.
// Different depths for each wrist are resolved in the cel painter.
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
const keys={
  //          reach, lift, elbow, chest pitch, squat, hand, face
  ready:     [13,-46, 20,  0,  0,0,0],
  plant:     [24,-48, 28,  6, 11,0,0],
  dip:       [32,-41, 31, 11, 18,0,0],
  scoop:     [39,-18, 34,  9, 17,1,0],
  open:      [41,  6, 32,  3, 11,1,1],
  inhale:    [39, 20, 30, -4,  6,1,1],
  high:      [26, 28, 31, -8,  2,1,1],
  curl:      [ 3, 17, 24, -6,  3,0,1],
  brace:     [-17, 7, 16, -4,  5,0,1],
  tighten:   [-27, 3, 10, -2,  9,0,1],
  lock:      [-31,-1,  7,  0, 13,0,1],
  arch:      [-8, 15, 26,-10,  2,0,2],
  breath:    [20, 22, 33,-12,  0,1,2],
  snap:      [39, -4, 34, 11, 15,1,2],
  recoil:    [41, 12, 34, -3,  8,1,2],
  lean:      [31,-25, 31,  8, 13,1,2],
  press:     [24,-33, 25, 10, 15,1,2],
  drive:     [21,-35, 22, 11, 16,1,2],
  fight:     [18,-33, 20,  9, 14,0,2],
  falter:    [27,-21, 28,  3, 10,0,2],
  buck:      [30,-12, 30,  0,  7,1,2],
  collapse:  [-6,-16, 21, 13, 21,0,3],
  struck:    [27, 15, 28, -9,  9,1,3],
  flung:     [34, 30, 31,-18,  0,1,4],
  rising:    [23, 43, 23,-35,  0,1,4],
  topple:    [12, 50, 12,-53,  0,1,4],
  tumble:    [ 0, 52,  9,-69,  0,1,4],
  land:      [37, 17, 28,-78, 14,1,3],
  bounce:    [24, 30, 25,-65,  3,1,4],
  flat:      [40,  8, 31,-75,  7,1,3],
  rest:      [36,  6, 28,-74,  4,0,3],
  rock:      [32, 14, 25,-62,  1,0,3],
  sit:       [ 3, -5, 14,-34, 14,0,3],
  pushUp:    [-9,-39, 15, -8, 26,0,3],
  catch:     [ 4,-43, 18,  8, 22,0,0],
};
export const pumpKeys=keys;
const pull=['ready','plant','dip','scoop','open','inhale','high','curl','brace','tighten','lock','tighten','brace','curl','arch','breath'];
const recoil=['lean','press','drive','press','lean','fight','lean','press'];
const endure=['press','fight','falter','buck','falter','fight','press','drive'];
const impact=[
  [0,'collapse'],[.047,'struck'],[.13,'flung'],[.205,'rising'],[.33,'topple'],
  [.50,'tumble'],[dropAt-strikeAt,'land'],[.81,'bounce'],[skipAt-strikeAt,'flat'],[1.10,'rest']
];
function channel(t){
  const u=Math.max(0,Math.min(.999,t));
  return pull[Math.floor(u*pull.length)];
}
function spout(t,losing){
  if(t<.07)return 'snap';
  if(t<.16)return 'recoil';
  if(t<.24)return 'lean';
  return (losing?endure:recoil)[Math.floor((t-.24)*12)%8];
}
export function contestKey(c){
  const t=c.release;
  if(t<0)return channel(c.age/(c.age-t));
  const hit=c.finish-strikeAt;
  if(c.won&&hit>=-1e-7)return impact.findLast(row=>row[0]<=hit+1e-7)[1];
  if(!c.won&&c.finish>.32)return c.finish>.58?'catch':'lean';
  // The losing turtle crumples just before contact. On the last drive
  // keep both fists open so the forearms do not strobe across the face.
  if(c.finish>-.58&&c.finish<strikeAt&&c.won)return c.finish<-.29?'lean':c.finish<-.11?'press':'drive';
  return spout(t,c.share>.55);
}
export function pumpKey(w,contest){
  if(contest?.active)return contestKey(contest);
  if(!w?.active||!(w.flood||w.hydro))return;
  const {time:t,move:m}=w.clock,start=w.flood?0:w.hydro.close;
  if(t<start||t>=m.recover||w.outcome==='parry')return;
  const stop=(w.flood||w.hydro).stop;
  if(t>=stop){
    const i=Math.floor(6*(t-stop)/Math.max(.001,m.recover-stop));
    return ['press','lean','plant','catch','plant','ready'][i];
  }
  if(t<m.impact)return channel((t-start)/(m.impact-start));
  return spout(t-m.impact,false);
}
export function getUp(time){
  if(time>.85)return Math.floor(time*2)%2===0?'rest':'flat';
  return time>.66?'rock':time>.49?'sit':time>.31?'pushUp':time>.13?'catch':'ready';
}
