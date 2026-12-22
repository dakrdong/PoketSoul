// AGY poses in model dots and degrees. The leading right arm is at negative X.
// name, ms, crouch, pelvis, lean, shoulder drop, twist, chin tuck, drive, elbow, feet, tail
export const SHOULDER=[
  ['set',60,5,-2,6,3,8,4,2,20, [0, 0, 0],[0, 0, 0],1],
  ['coil',70,13,-6,15,7,14,9,3,48, [0, 0, 0],[0, 0, 0],2],
  ['load',80,19,-8,21,10,18,13,2,68, [0, 0, 0],[0, 0, 0],3],
  ['push',40,14,-2,26,12,34,16,8,74, [8, 10, -8],[-12, 0, 12],2],
  ['drive',40,11,5,31,14,47,19,14,78, [18, 8, -6],[-18, 0, 18],0],
  ['impact',50,17,9,35,16,55,21,17,80, [6.5, 0, 0],[-14, 0, 10],-4],
  ['crunch',80,21,8,36,17,57,22,18,80, [4.5, 0, 0],[-11, 0, 6],-6],
  ['hold',80,19,7,34,16,53,20,16,74, [3, 0, 0],[-8, 0, 3],-4],
  ['rise',70,13,4,24,11,38,14,11,54, [1.5, 0, 0],[-5, 0, 0],-2],
  ['recover',70,7,1,13,6,20,8,5,30, [0.5, 0, 0],[-2, 0, 0],-1],
  ['settle',60,2,0,4,2,6,2,1,10, [0, 0, 0],[-1, 0, 0],0],
  ['stand',60,0,0,0,0,0,0,0,0, [0, 0, 0],[0, 0, 0],0]
].map(([name,ms,crouch,pelvis,pitch,roll,twist,tuck,drive,elbow,front,back,tail])=>
  ({name,ms,crouch,pelvis,pitch,roll,twist,tuck,drive,elbow,front,back,tail}));

// Offset from ground contact in ms. Raise the right fist during the rain.
// time, crouch, lean, shoulder drop, twist, arm elevation, elbow, free arm
export const HAMMER=[
  [-1650, 18,24,11,32,22,54,10],
  [-1540, 14,14,5,18,52,46,18],
  [-1430, 9,5,-1,4,86,38,26],
  [-1300, 5,-2,-6,-8,118,32,34],
  [-1140, 2,-7,-10,-15,142,28,40],
  [-960, 1,-10,-12,-19,155,30,44],
  [-780, 0,-12,-14,-21,163,36,47],
  [-620, 2,-13,-15,-23,167,44,49],
  [-500, 5,-13,-15,-24,170,50,50],
  [-360, 9,-13,-15,-24,170,56,50],
  [-250, 12,-12,-14,-23,169,60,48],
  [-170, 15,-3,-6,-10,158,54,42],
  [-110, 18,12,3,8,122,38,34],
  [-60, 22,28,11,24,72,22,38],
  [-20, 26,40,17,35,26,12,42],
  [0, 29,44,19,38,0,6,44],
  [80, 32,47,20,40,0,12,46],
  [230, 30,44,18,37,2,16,40],
  [370, 24,35,14,29,8,22,30],
  [520, 16,23,9,19,10,20,20],
  [700, 8,12,4,10,6,12,11],
  [870, 3,4,1,3,2,4,4],
  [1050, 0,0,0,0,0,0,0]
].map(([at,crouch,pitch,roll,twist,lift,elbow,spread])=>
  ({at,crouch,pitch,roll,twist,lift,elbow,spread,pelvis:0,drive:0,tuck:0,tail:0}));

// Cumulative root advance (dots) at the END of each frame. The game moves
// the root; the sprite stays in place. Planted feet above are consistent
// with this track (front foot local x = final - root after impact).
export const ROOT_DOTS = [0, 0, 0, 20, 58, 64, 66, 67.5, 69, 70, 70.5, 70.5];
export const IMPACT = 5;
