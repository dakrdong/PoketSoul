// Shoulder poses and one-step root track from the AGY companion study.
export const SHOULDER = [
  { name: 'set', ms: 60, crouch: 4, pelvis: -1, pitch: 2, roll: 2, yaw: 4, head: [1, 1, -2, 2], lead: [1, 1, 0, 6, 10], rear: [0, 1, 0, 5, 6], front: [0, 0, 0], back: [0, 0, 0], tail: 1 },
  { name: 'coil', ms: 70, crouch: 8, pelvis: -3, pitch: 5, roll: 5, yaw: 10, head: [2, 3, -6, 5], lead: [3, 3, 1, 14, 26], rear: [-3, 2, 0, 12, 14], front: [0, 0, 0], back: [0, 0, 0], tail: 2 },
  { name: 'load', ms: 80, crouch: 10, pelvis: -4, pitch: 6, roll: 7, yaw: 14, head: [3, 4, -8, 7], lead: [4, 4, 1, 18, 34], rear: [-4, 3, 0, 15, 18], front: [0, 0, 0], back: [0, 0, 0], tail: 3 },
  { name: 'push', ms: 40, crouch: 7, pelvis: 3, pitch: 10, roll: 7, yaw: 16, head: [4, 4, -8, 7], lead: [6, 4, 1, 18, 34], rear: [-5, 3, 0, 17, 20], front: [8, 10, -8], back: [-12, 0, 12], tail: 2 },
  { name: 'drive', ms: 40, crouch: 5, pelvis: 6, pitch: 13, roll: 6, yaw: 18, head: [5, 4, -8, 8], lead: [8, 4, 0, 16, 32], rear: [-6, 3, 0, 18, 22], front: [18, 8, -6], back: [-18, 0, 18], tail: 0 },
  { name: 'impact', ms: 50, crouch: 9, pelvis: 6.5, pitch: 14, roll: 8, yaw: 18, head: [6, 5, -9, 9], lead: [11, 3, 1, 12, 28], rear: [-6, 3, 0, 18, 22], front: [6.5, 0, 0], back: [-14, 0, 10], tail: -4 },
  { name: 'crunch', ms: 80, crouch: 10, pelvis: 4.5, pitch: 13, roll: 8, yaw: 17, head: [6, 5, -10, 9], lead: [10, 3, 2, 12, 28], rear: [-6, 3, 1, 18, 22], front: [4.5, 0, 0], back: [-11, 0, 6], tail: -6 },
  { name: 'hold', ms: 80, crouch: 9, pelvis: 3, pitch: 11, roll: 7, yaw: 15, head: [5, 5, -9, 8], lead: [8, 3, 2, 13, 28], rear: [-5, 3, 1, 16, 20], front: [3, 0, 0], back: [-8, 0, 3], tail: -4 },
  { name: 'rise', ms: 70, crouch: 6, pelvis: 1.5, pitch: 6, roll: 4, yaw: 9, head: [3, 3, -5, 5], lead: [5, 2, 1, 9, 18], rear: [-3, 2, 0, 10, 12], front: [1.5, 0, 0], back: [-5, 0, 0], tail: -2 },
  { name: 'recover', ms: 70, crouch: 3, pelvis: 0.5, pitch: 3, roll: 2, yaw: 4, head: [1, 1, -2, 2], lead: [2, 1, 0, 4, 8], rear: [-1, 1, 0, 4, 5], front: [0.5, 0, 0], back: [-2, 0, 0], tail: -1 },
  { name: 'settle', ms: 60, crouch: 1.5, pelvis: 0, pitch: 1, roll: 1, yaw: 1, head: [0, 0, -1, 1], lead: [1, 0, 0, 2, 3], rear: [0, 0, 0, 2, 2], front: [0, 0, 0], back: [-1, 0, 0], tail: 0 },
  { name: 'stand', ms: 60, crouch: 0.5, pelvis: 0, pitch: 0, roll: 0, yaw: 0, head: [0, 0, 0, 0], lead: [0, 0, 0, 1, 1], rear: [0, 0, 0, 0, 0], front: [0, 0, 0], back: [0, 0, 0], tail: 0 },
];
// Cumulative root advance (dots) at the END of each frame. The game moves
// the root; the sprite stays in place. Planted feet above are consistent
// with this track (front foot local x = final - root after impact).
export const ROOT_DOTS = [0, 0, 0, 20, 58, 64, 66, 67.5, 69, 70, 70.5, 70.5];
export const IMPACT = 5;
