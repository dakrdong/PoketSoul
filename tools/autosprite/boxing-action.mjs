// Coordinates in the untwisted chest frame. Both arms use the same two-link
// solver. X is distance from the midline on the arm's own side.
const loose=[75,82,68],lead=[49,126,73];
const chamber=[86,84,4],low=[72,72,48],cover=[55,114,62],down=[58,60,55];
const frames=[];
function pose(at,bend,lean,twist,bank,right,left,options={}){
  const {yaw=0,tip=0,tuck=0,feet=0,knee=0,spread=.28,...box}=options;
  frames.push({at,yaw,tip,tuck,feet,knee,spread,box:{left,...box},
    stance:[at,bend,lean,twist,bank,-right[0],right[1],right[2],0]});
}
// Set the weight on bent knees before extending the glove. The fists
// are solved in the ground frame so the trunk can turn independently.
pose(   0, 2, 2,  0, 0,loose,loose,{spread:0});
pose( 100, 7,10, -2, 0,[71,100,65],[70,101,67],{crouch:.15,spread:.18,step:[0,0,4,6]});
pose( 200,11,22, -4, 0,[57,119,64],[55,120,67],{crouch:.43,spread:.46,step:[-3,4,9,0]});
pose( 300,12,34, -6, 0,[49,71,57],[44,58,58],{crouch:.74,guard:true,spread:.72,step:[-10,2,9,0]});
function jabPose(at,u){
  pose(at,10,41,-6-13*u,0,[42,61,53],[40-38*u,43,48+39*u],
    {crouch:1,punch:u,spread:.82,step:[-10,0,9,0]});
}
jabPose( 425,0);
jabPose( 645,0);
jabPose( 685,.24);
jabPose( 720,.70);
jabPose( 750,1);
jabPose( 785,.83);
jabPose( 820,.41);
jabPose( 870,0);
jabPose(1145,0);
jabPose(1185,.24);
jabPose(1220,.70);
jabPose(1250,1);
jabPose(1285,.83);
jabPose(1320,.41);
jabPose(1370,0);
// The hips start to rise together. Branch only once the jab is home.
pose(1400,12,34, -6, 0,[45,73,55],[43,59,55],{crouch:.77,guard:true,spread:.75,step:[-10,0,9,0]});
export const split=frames.length;
// Leave the quick shoulder beat empty. Draw the right fist over the ear,
// punch low then let the leading shoulder, back and heels roll through.
const high=[66,155,43];
pose(1450,13,22,-13, 3,[56,100,55],[42,87,63],{crouch:.51,guard:true,spread:.6,step:[-10,0,9,0]});
pose(1590,12, 2,-23, 8,high,[54,106,72]);
pose(1770,15,-3,-27,10,[64,157,36],cover,{step:[-10,0,12,3]});
pose(2040,11,-5,-29, 9,[67,154,29],lead);
pose(2250,15, 2,-23, 7,high,[63,105,71]);
pose(2390,13,13, -5, 0,[70,123,73],[78,87,49],{step:[5,11,3,0]});
pose(2460,11,25, 20, 5,[51,96,79],chamber,{step:[16,5,0,0]});
pose(2500,13,32, 30, 8,[40,83,77],chamber,{step:[20,0,-8,0]});
pose(2620,16,39, 29,11,[39,74,68],low,{step:[19,0,-8,5]});
pose(2740,18,45, 19,10,down,low,{tip:12,tuck:.17,fold:.38});
pose(2820,13,34,  9, 7,down,cover,{tip:43,tuck:.5,feet:.12,fold:.83});
pose(2890, 8,18,  4, 4,cover,cover,{tip:89,tuck:.77,feet:.3,fold:1});
pose(2960, 5, 7,  0, 1,cover,cover,{tip:141,tuck:.85,feet:.38,fold:1});
pose(3020, 6, 2,  0, 0,cover,cover,{tip:190,tuck:.84,feet:.3,fold:1});
pose(3090, 7, 1,  0, 0,cover,cover,{tip:237,tuck:.75,feet:.12,fold:1,step:[-6,0,15,10]});
pose(3170, 5, 3,  0, 0,low,cover,{tip:282,tuck:.51,fold:.91,step:[-15,0,14,14]});
pose(3250, 4, 4,  0, 0,low,low,{tip:320,tuck:.27,fold:.65,step:[8,0,4,15]});
pose(3350,19,23,  4, 3,down,down,{tip:359,fold:.4,step:[12,0,-9,3]});
pose(3510,17,29,  5, 4,down,low,{fold:.15,step:[10,0,-5,0]});
pose(3780,13,17,  4, 3,low,low);
pose(4140, 7, 8,  0, 0,loose,loose,{spread:.12});
// Stand back up and let both hands relax. The planted lead foot and
// dipping hips are the only wind-up for the low, clockwise sweep.
pose(4270, 3, 3,  0, 0,loose,loose,{spread:.03});
pose(4410, 4, 4,  0, 0,loose,loose,{spread:.04});
pose(4520, 8, 7, -6,-2,loose,low,{spread:.13});
pose(4610,15,14,-14,-4,[80,80,35],cover,{step:[-6,6,9,0]});
pose(4680,18,18,-18,-5,[84,85,27],cover,{step:[-13,0,7,0],lash:.09});
// The tail passes the front at 5000 ms, 3.5 beats after the tumble.
// Small, alternating steps keep the weight over the turning foot.
for(let i=0;i<=14;i++){
  const u=i/14,turn=360*u;
  const step=Math.sin(4*Math.PI*u),drive=Math.sin(Math.PI*u);
  pose(4720+40*i,16-4*drive,16-5*drive,-13+24*u,-5+9*u,
    [69,82,40],[52,104,61],{yaw:turn,lash:.16+.08*drive,
      step:[-10*Math.cos(4*Math.PI*u),11*Math.max(0,step),
         10*Math.cos(4*Math.PI*u),11*Math.max(0,-step)]});
}
pose(5370,19,22,15, 6,low,down,{yaw:371,lash:.08,step:[-8,0,11,4]});
pose(5510,18,24, 8, 5,low,down,{yaw:368,step:[-8,0,9,0]});
pose(5720,14,16, 4, 3,low,low,{yaw:363});
pose(5970, 8, 8, 1, 1,loose,loose,{yaw:360,spread:.15});
export const shoulderStart=frames.length;
// No upward fake. Keep the right hand below its shoulder. Draw the left
// elbow back, then use the same negative yaw through the hook and tail.
pose(1450,14,28, -4, 3,[46,63,54],[63,74,44],{crouch:.55,guard:true,spread:.6,step:[-4,6,10,0]});
pose(1560,16,22,  7, 7,[52,85,61],[78,97,32],{step:[4,10,8,0]});
pose(1670,15,28, 19,12,[61,74,53],chamber,{yaw:11,step:[12,9,5,0]});
pose(1750,14,33, 21,15,[66,72,41],chamber,{yaw:29,step:[19,0,-10,0]});
pose(1970,13,19, 17, 7,low,[94,88,24],{yaw:29,step:[10,0,-4,4]});
pose(2080,11,14,  8, 4,cover,[98,96,43],{yaw:19});
pose(2160,12,17, -7, 0,cover,[88,93,65],{yaw:3});
pose(2210,13,20,-18,-4,cover,[67,85,77],{yaw:-11});
pose(2250,14,22,-24,-7,low,[43,79,73],{yaw:-22});
pose(2300,15,20,-25,-9,low,[19,78,65],{yaw:-35,step:[-2,6,8,0]});
pose(2370,16,17,-21,-8,low,[12,82,57],{yaw:-61,step:[1,13,2,0],lash:.3});
pose(2450,14,15,-16,-5,low,[45,111,59],{yaw:-96,step:[12,8,0,0],lash:.6});
pose(2520,11,10,-13,-3,low,[45,111,59],{yaw:-131,step:[10,0,-7,8],lash:.9});
pose(2580, 9, 6,-10, 1,low,[45,111,59],{yaw:-157,step:[6,0,-3,12],lash:1});
pose(2625, 8, 5, -8, 3,low,[45,111,59],{yaw:-181,step:[0,0,8,13],lash:1});
pose(2680,10, 8, -8, 7,low,[45,111,59],{yaw:-217,step:[-4,0,11,6],lash:1});
pose(2750,13,14, -7,11,low,[47,114,59],{yaw:-265,step:[-7,5,10,0],lash:.85});
pose(2830,15,20, -8,14,low,[47,114,59],{yaw:-313,step:[-5,10,6,0],lash:.51});
pose(2930,17,27,-11,13,down,low,{yaw:-350,knee:.47,lash:.15});
pose(3040,29,47,-14,10,down,low,{yaw:-368,knee:1});
pose(3440,24,32, -7, 6,down,low,{yaw:-365,knee:.98});
pose(3790,27,40, -7, 7,down,low,{yaw:-364,knee:1});
pose(4140,21,29, -5, 5,down,low,{yaw:-362,knee:.85});
pose(4510,13,14, -3, 2,low,loose,{knee:.39,spread:.17});
pose(4770, 6, 6,  0, 0,loose,loose,{spread:.07});
export {frames};
