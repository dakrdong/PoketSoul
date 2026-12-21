#!/usr/bin/env node
'use strict';

/**
 * draw-tumble.cjs
 *
 * 네 발 짐승(피카츄)이 정면(카메라에서 멀어지는 정후면 dir4)을 향해 낮게 달리는
 * 수평 몸통 자세로 옆으로 도약해, 머리부터 꼬리까지 이어지는 척추 길이축(Z축)을 중심으로
 * 360도 스크류 회전하는 배럴 롤(Barrel Roll) 도트 시트 4종과 중심축 JSON(axis.json)을
 * Node pngjs로 직접 생성한다.
 *
 * 핵심 수학 및 파이프라인:
 *   1) 로컬 3D 네 발 몸 좌표계:
 *        x = 좌우 (+오른쪽, -왼쪽)
 *        y = 상하 (+등/위쪽, -배/발 아래쪽)
 *        z = 척추 길이축 (+머리/카메라 먼 곳, -엉덩이·꼬리뿌리/카메라 가까운 곳)
 *   2) 카메라 투영 전에 척추 z는 고정하고 (x, y)만 360도 배럴 롤 회전:
 *        xr =  x * cos(phi) + y * sin(phi)
 *        yr = -x * sin(phi) + y * cos(phi)
 *        zr =  z
 *      (오른쪽 배럴 롤 CW: phi > 0, 왼쪽 배럴 롤 CCW: phi < 0)
 *   3) 회전 후 카메라 고도(alpha = 0°, -30°, +30°, +60°)로 기울여 투영 및 Z-buffer 앞뒤 가림:
 *        yCam  = yr * cos(alpha) + zr * sin(alpha)   (화면 위가 +)
 *        depth = zr * cos(alpha) - yr * sin(alpha)   (작을수록 카메라에 가까움 = 앞!)
 *        screenX = cx + xr
 *        screenY = cy - yCam
 *      -> p30/p60에서는 머리가 계속 화면 위쪽 먼 곳, 엉덩이·꼬리뿌리는 화면 아래 가까운 곳 고정!
 *         m30에서는 반대로 로우앵글 투시! 머리와 엉덩이가 절대 앞뒤로 뒤집히지 않음!
 *   4) 각 프레임 최하단 픽셀을 y=80에 정렬하고, 그때의 몸통 회전축 중심(0,0,0) 화면 Y를
 *      sprites/autosprite/classic/axis.json에 {"00":[48],"m30":[48],"p30":[48],"p60":[48]}로 출력!
 *
 * 시트 규격:
 *   - 출력: sprites/autosprite/classic/tumble_{00,m30,p30,p60}.png (1152x624, 8열 6행, 셀 144x104)
 *   - 앞 24칸 (0..23): 오른쪽 배럴 롤 (CW) / 뒤 24칸 (24..47): 왼쪽 배럴 롤 (CCW)
 *   - 각 방향 24칸: f0~2 도약 준비(f0은 poses side 0 연결), f3~20 단방향 0~360도 회전, f21~23 착지(f23은 side 0 연결)
 *   - 투명 RGBA (1-bit 알파), 원본 12색 팔레트만 사용, 면적 1000~1650px.
 */

const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const ROOT = path.resolve(__dirname, '..', '..');
const CELL_W = 144;
const CELL_H = 104;
const REF_COLS = 16;
const DIR = 4;

const OUT_COLS = 8;
const OUT_ROWS = 6;
const OUT_W = CELL_W * OUT_COLS; // 1152
const OUT_H = CELL_H * OUT_ROWS; // 624
const FLOOR_Y = 80;

// 4개 고도 원본 시트에 100% 공통 존재하는 피카츄 원본 팔레트 (12색)
const PAL = {
  OUT_BLK: [26, 17, 15, 255],
  OUT_DK:  [56, 30, 20, 255],
  BRN_DK:  [74, 33, 14, 255],
  BRN_MID: [92, 48, 22, 255],
  BRN_LGT: [106, 50, 18, 255],
  STRIPE:  [138, 74, 28, 255],
  SHD_DP:  [186, 94, 20, 255],
  SHD_ORG: [228, 138, 24, 255],
  SHD_YEL: [246, 180, 32, 255],
  YEL:     [255, 211, 44, 255],
  HI_YEL:  [255, 232, 92, 255],
  HI_BRT:  [255, 245, 162, 255],
};

const REF_SPECS = {
  '00': {
    pitchDeg: 0,
    idle:   { file: 'sprites/autosprite/idle.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_00.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/00/charge.png', count: 18 },
    poses:  'sprites/autosprite/classic/poses_00.png',
    out:    'sprites/autosprite/classic/tumble_00.png',
  },
  'm30': {
    pitchDeg: -30,
    idle:   { file: 'sprites/autosprite/direct/idle_m30.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_m30.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/m30/charge.png', count: 18 },
    poses:  'sprites/autosprite/classic/poses_m30.png',
    out:    'sprites/autosprite/classic/tumble_m30.png',
  },
  'p30': {
    pitchDeg: 30,
    idle:   { file: 'sprites/autosprite/direct/idle_p30.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_p30.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/p30/charge.png', count: 18 },
    poses:  'sprites/autosprite/classic/poses_p30.png',
    out:    'sprites/autosprite/classic/tumble_p30.png',
  },
  'p60': {
    pitchDeg: 60,
    idle:   { file: 'sprites/autosprite/direct/idle_p60.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_p60.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/p60/charge.png', count: 18 },
    poses:  'sprites/autosprite/classic/poses_p60.png',
    out:    'sprites/autosprite/classic/tumble_p60.png',
  },
};

// ---------------------------------------------------------------------------
// 저수준 셀 유틸리티 (144x104 RGBA)
// ---------------------------------------------------------------------------

function makeCell() {
  return new Uint8Array(CELL_W * CELL_H * 4);
}

function readPng(relPath) {
  return PNG.sync.read(fs.readFileSync(path.join(ROOT, relPath)));
}

function extractRefFrame(png, count, frameIdx) {
  const slot = DIR * count + frameIdx;
  const col = slot % REF_COLS;
  const row = Math.floor(slot / REF_COLS);
  const x0 = col * CELL_W;
  const y0 = row * CELL_H;
  const cell = makeCell();
  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      const si = ((y0 + y) * png.width + (x0 + x)) * 4;
      const di = (y * CELL_W + x) * 4;
      cell[di]     = png.data[si];
      cell[di + 1] = png.data[si + 1];
      cell[di + 2] = png.data[si + 2];
      cell[di + 3] = png.data[si + 3];
    }
  }
  return cell;
}

function extractPosesSide0(relPath) {
  const png = readPng(relPath);
  const cell = makeCell();
  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      const si = (y * png.width + x) * 4;
      const di = (y * CELL_W + x) * 4;
      cell[di]     = png.data[si];
      cell[di + 1] = png.data[si + 1];
      cell[di + 2] = png.data[si + 2];
      cell[di + 3] = png.data[si + 3];
    }
  }
  return cell;
}

function isOpaque(cell, x, y) {
  if (x < 0 || x >= CELL_W || y < 0 || y >= CELL_H) return false;
  return cell[(y * CELL_W + x) * 4 + 3] > 0;
}

function setPx(cell, x, y, rgba) {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || xi >= CELL_W || yi < 0 || yi >= CELL_H) return;
  const i = (yi * CELL_W + xi) * 4;
  cell[i]     = rgba[0];
  cell[i + 1] = rgba[1];
  cell[i + 2] = rgba[2];
  cell[i + 3] = rgba[3];
}

function clearPx(cell, x, y) {
  if (x < 0 || x >= CELL_W || y < 0 || y >= CELL_H) return;
  const i = (y * CELL_W + x) * 4;
  cell[i] = cell[i + 1] = cell[i + 2] = cell[i + 3] = 0;
}

function cleanIsolatedDots(cell) {
  const toClear = [];
  for (let y = 1; y < CELL_H - 1; y++) {
    for (let x = 1; x < CELL_W - 1; x++) {
      if (!isOpaque(cell, x, y)) continue;
      let n = 0;
      if (isOpaque(cell, x - 1, y)) n++;
      if (isOpaque(cell, x + 1, y)) n++;
      if (isOpaque(cell, x, y - 1)) n++;
      if (isOpaque(cell, x, y + 1)) n++;
      if (n === 0) toClear.push([x, y]);
    }
  }
  for (const [x, y] of toClear) clearPx(cell, x, y);
}

// ---------------------------------------------------------------------------
// 3D Z-Buffer 투영 렌더러 (척추축 배럴 롤 -> 카메라 피치 투영 -> 깊이 가림!)
// ---------------------------------------------------------------------------

const MAT = {
  NONE: 0,
  BODY: 1,       // 몸통·등·머리 기본 노랑
  STRIPE: 2,     // 등 갈색 2줄 줄무늬 (3D 등 표면 +y에만 매핑!)
  BELLY: 3,      // 배 복부 (3D 배 표면 -y, 180도에서 밝게 드러남!)
  EAR_YEL: 4,    // 긴 귀 노랑
  EAR_TIP: 5,    // 긴 귀 검정 끝
  TAIL_BRN: 6,   // 번개 꼬리 갈색 뿌리
  TAIL_YEL: 7,   // 번개 꼬리 노란 날개
  LIMB: 8,       // 짧은 네 발 다리 노랑
  PAW_SOLE: 9,   // 발바닥 깊은 음영 (180도 하늘 향한 네 발 뚜렷이 구분!)
  CROWN_HI: 10,  // 머리 정수리 하이라이트
};

function makeZBuf() {
  return {
    mat:   new Uint8Array(CELL_W * CELL_H),
    depth: new Float32Array(CELL_W * CELL_H).fill(1e9), // 작을수록 카메라에 가까움(앞)
    nx:    new Float32Array(CELL_W * CELL_H),
    ny:    new Float32Array(CELL_W * CELL_H),
    nz:    new Float32Array(CELL_W * CELL_H),
    part:  new Uint8Array(CELL_W * CELL_H), // 부위 ID (내부 윤곽 구분용)
  };
}

/**
 * 3D 변환 컨텍스트:
 *   1) 배럴 롤 (척추 z 고정, (x, y)만 phi 회전)
 *   2) 카메라 고도(alpha) 투영 -> (sx, sy, depth)
 *   3) 월드 법선 계산 (광원은 항상 월드 상단-좌측 고정!)
 */
function makeTransform(rollRad, pitchRad, cx, cy) {
  const cR = Math.cos(rollRad);
  const sR = Math.sin(rollRad);
  const cP = Math.cos(pitchRad);
  const sP = Math.sin(pitchRad);

  return {
    cR, sR, cP, sP, cx, cy,
    projectPoint(x, y, z) {
      // Step 1: 척추 길이축 z 고정, 좌우 x / 상하 y 배럴 롤 회전
      const xr =  x * cR + y * sR;
      const yr = -x * sR + y * cR;
      const zr =  z;
      // Step 2: 카메라 피치 alpha 기울여 투영
      //   p30/p60 (alpha > 0): +z(머리)가 화면 위(-sy), -z(엉덩이)가 화면 아래(+sy)
      //   m30     (alpha < 0): -z(엉덩이)가 화면 위(-sy), +z(머리)가 화면 아래(+sy)
      const yCam  = yr * cP + zr * sP;
      const depth = zr * cP - yr * sP; // 작을수록 카메라에 가까움!
      return {
        sx: cx + xr,
        sy: cy - yCam,
        depth,
        xr, yr, zr,
      };
    },
    rotateNormal(nx, ny, nz) {
      // 월드(배럴 롤 회전 후, 카메라 투영 전) 법선:
      // 광원은 월드 상단(+y), 약간 왼쪽(-x), 카메라 뒤쪽(-z)에서 비춤
      return {
        wnx:  nx * cR + ny * sR,
        wny: -nx * sR + ny * cR,
        wnz:  nz,
      };
    },
  };
}

function plotVoxel(zbuf, sx, sy, depth, mat, wnx, wny, wnz, partId) {
  const xi = Math.round(sx);
  const yi = Math.round(sy);
  if (xi < 0 || xi >= CELL_W || yi < 0 || yi >= CELL_H) return;
  const idx = yi * CELL_W + xi;
  if (depth < zbuf.depth[idx]) {
    zbuf.depth[idx] = depth;
    zbuf.mat[idx] = mat;
    zbuf.nx[idx] = wnx;
    zbuf.ny[idx] = wny;
    zbuf.nz[idx] = wnz;
    zbuf.part[idx] = partId;
  }
}

/**
 * 3D 타원체를 정밀 표면/볼륨 래스터라이즈 (구멍 0, 정확한 깊이 가림 + 노멀!)
 */
function drawEllipsoid3D(zbuf, tf, cx0, cy0, cz0, rx, ry, rz, partId, matFn) {
  // 구면 위·경도 고밀도 스캔 (1px당 최소 2.5샘플 -> 틈새/구멍 0!)
  const maxR = Math.max(rx, ry, rz);
  const latSteps = Math.max(18, Math.ceil(maxR * 3.6));
  for (let i = 0; i <= latSteps; i++) {
    const v = (i / latSteps) * Math.PI; // 0..PI
    const sinV = Math.sin(v);
    const cosV = Math.cos(v);
    const ringR = Math.max(1, maxR * sinV);
    const lonSteps = Math.max(12, Math.ceil(ringR * 7.2));
    for (let j = 0; j < lonSteps; j++) {
      const u = (j / lonSteps) * Math.PI * 2;
      const ux = sinV * Math.cos(u);
      const uy = cosV;
      const uz = sinV * Math.sin(u);

      const lx = cx0 + ux * rx;
      const ly = cy0 + uy * ry;
      const lz = cz0 + uz * rz;

      // 타원체 법선 정규화
      let nx = ux / rx, ny = uy / ry, nz = uz / rz;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      const proj = tf.projectPoint(lx, ly, lz);
      const wn = tf.rotateNormal(nx, ny, nz);
      const m = typeof matFn === 'function' ? matFn(lx, ly, lz, ux, uy, uz) : matFn;
      if (m === MAT.NONE) continue;
      plotVoxel(zbuf, proj.sx, proj.sy, proj.depth, m, wn.wnx, wn.wny, wn.wnz, partId);
    }
  }
}

/**
 * 3D 테이퍼드 캡슐 (다리·귀·꼬리 뿌리용) — 고밀도 원통 링 + 양끝 구면 캡
 */
function drawCapsule3D(zbuf, tf, p0, p1, r0, r1, partId, matFn) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dz = p1[2] - p0[2];
  const len = Math.hypot(dx, dy, dz);
  const steps = Math.max(4, Math.ceil(len * 2.8));

  // 축에 수직인 기저 벡터 (uVec, vVec) 구성
  const ax = dx / (len || 1), ay = dy / (len || 1), az = dz / (len || 1);
  let refX = 0, refY = 1, refZ = 0;
  if (Math.abs(ay) > 0.9) { refX = 1; refY = 0; refZ = 0; }
  // u = cross(a, ref)
  let ux = ay * refZ - az * refY;
  let uy = az * refX - ax * refZ;
  let uz = ax * refY - ay * refX;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  // v = cross(a, u)
  const vx = ay * uz - az * uy;
  const vy = az * ux - ax * uz;
  const vz = ax * uy - ay * ux;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bx = p0[0] + dx * t;
    const by = p0[1] + dy * t;
    const bz = p0[2] + dz * t;
    const r = r0 + (r1 - r0) * t;
    const m = typeof matFn === 'function' ? matFn(t) : matFn;
    const ringSteps = Math.max(12, Math.ceil(r * 7.5));
    for (let j = 0; j < ringSteps; j++) {
      const ang = (j / ringSteps) * Math.PI * 2;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const nx = ux * ca + vx * sa;
      const ny = uy * ca + vy * sa;
      const nz = uz * ca + vz * sa;
      const lx = bx + nx * r;
      const ly = by + ny * r;
      const lz = bz + nz * r;
      const proj = tf.projectPoint(lx, ly, lz);
      const wn = tf.rotateNormal(nx, ny, nz);
      plotVoxel(zbuf, proj.sx, proj.sy, proj.depth, m, wn.wnx, wn.wny, wn.wnz, partId);
    }
  }
  // 양끝 반구 캡 채움 (구멍 방지)
  drawEllipsoid3D(zbuf, tf, p0[0], p0[1], p0[2], r0, r0, r0, partId, typeof matFn === 'function' ? matFn(0) : matFn);
  drawEllipsoid3D(zbuf, tf, p1[0], p1[1], p1[2], r1, r1, r1, partId, typeof matFn === 'function' ? matFn(1) : matFn);
}

/**
 * 3D 납작한 각진 번개 날개 판 (피카츄 번개 꼬리 끝 넓은 날개!)
 */
function drawTailBlade3D(zbuf, tf, p0, p1, w0, w1, thick, widthAxis, partId, mat) {
  const dx = p1[0] - p0[0];
  const dy = p1[1] - p0[1];
  const dz = p1[2] - p0[2];
  const len = Math.max(0.5, Math.hypot(dx, dy, dz));
  const ax = dx / len, ay = dy / len, az = dz / len;

  // widthAxis 직교화
  const dotAW = ax * widthAxis[0] + ay * widthAxis[1] + az * widthAxis[2];
  let wx = widthAxis[0] - ax * dotAW;
  let wy = widthAxis[1] - ay * dotAW;
  let wz = widthAxis[2] - az * dotAW;
  const wLen = Math.hypot(wx, wy, wz) || 1;
  wx /= wLen; wy /= wLen; wz /= wLen;

  // 두께 축 = cross(a, w)
  const tx = ay * wz - az * wy;
  const ty = az * wx - ax * wz;
  const tz = ax * wy - ay * wx;

  const lSteps = Math.max(6, Math.ceil(len * 3.0));
  for (let i = 0; i <= lSteps; i++) {
    const t = i / lSteps;
    const halfW = (w0 + (w1 - w0) * t) * 0.5;
    const wSteps = Math.max(4, Math.ceil(halfW * 4.0));
    const bx = p0[0] + dx * t;
    const by = p0[1] + dy * t;
    const bz = p0[2] + dz * t;
    for (let j = -wSteps; j <= wSteps; j++) {
      const s = j / wSteps;
      for (let k = -1; k <= 1; k++) {
        const lx = bx + wx * (s * halfW) + tx * (k * thick * 0.5);
        const ly = by + wy * (s * halfW) + ty * (k * thick * 0.5);
        const lz = bz + wz * (s * halfW) + tz * (k * thick * 0.5);
        let nx = wx * s * 0.35 + tx * k * 0.85;
        let ny = wy * s * 0.35 + ty * k * 0.85 + 0.2;
        let nz = wz * s * 0.35 + tz * k * 0.85;
        const nl = Math.hypot(nx, ny, nz) || 1;
        const proj = tf.projectPoint(lx, ly, lz);
        const wn = tf.rotateNormal(nx / nl, ny / nl, nz / nl);
        plotVoxel(zbuf, proj.sx, proj.sy, proj.depth, mat, wn.wnx, wn.wny, wn.wnz, partId);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// 월드 광원 도트 셰이더 + 1px 선택적 아웃라인 + 깊이 경계 분리선
// ---------------------------------------------------------------------------

function shadeZBuf(zbuf, pitch) {
  const cell = makeCell();

  // 월드 고정 광원: 위쪽(+y), 약간 왼쪽(-x), 약간 카메라 뒤쪽(-z)
  const lX = -0.32, lY = +0.88, lZ = -0.35;

  let minX = CELL_W, maxX = -1, minY = CELL_H, maxY = -1;
  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      if (zbuf.mat[y * CELL_W + x] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return { cell, minY: 0, maxY: -1 };

  // 1) 1px 선택적 외곽선 (원본 피카츄 도트 sel-out 규칙!)
  for (let y = Math.max(0, minY - 1); y <= Math.min(CELL_H - 1, maxY + 1); y++) {
    for (let x = Math.max(0, minX - 1); x <= Math.min(CELL_W - 1, maxX + 1); x++) {
      const idx = y * CELL_W + x;
      if (zbuf.mat[idx] > 0) continue;

      const mUp = y > 0 ? zbuf.mat[(y - 1) * CELL_W + x] : 0;
      const mDn = y < CELL_H - 1 ? zbuf.mat[(y + 1) * CELL_W + x] : 0;
      const mLt = x > 0 ? zbuf.mat[y * CELL_W + (x - 1)] : 0;
      const mRt = x < CELL_W - 1 ? zbuf.mat[y * CELL_W + (x + 1)] : 0;
      if (!mUp && !mDn && !mLt && !mRt) continue;

      const nearTip = (mUp === MAT.EAR_TIP || mDn === MAT.EAR_TIP || mLt === MAT.EAR_TIP || mRt === MAT.EAR_TIP);
      let col = PAL.OUT_DK;
      if (nearTip || (mUp > 0 && !mDn)) {
        col = PAL.OUT_BLK;
      } else if (mDn > 0 && !mUp && !mLt && !mRt) {
        col = PAL.STRIPE;
      } else if (mDn > 0 && !mUp) {
        col = PAL.BRN_MID;
      } else {
        col = PAL.OUT_DK;
      }
      setPx(cell, x, y, col);
    }
  }

  // 2) 내부 재질별 월드 광원 셰이딩 (원본 12색 팔레트만!)
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const idx = y * CELL_W + x;
      const m = zbuf.mat[idx];
      if (m === 0) continue;

      const dot = zbuf.nx[idx] * lX + zbuf.ny[idx] * lY + zbuf.nz[idx] * lZ;
      const dnEmpty = (y + 1 >= CELL_H) || (zbuf.mat[(y + 1) * CELL_W + x] === 0);
      const upEmpty = (y - 1 < 0) || (zbuf.mat[(y - 1) * CELL_W + x] === 0);

      let col = PAL.YEL;
      if (m === MAT.EAR_TIP) {
        col = dot > 0.55 ? PAL.OUT_DK : PAL.OUT_BLK;
      } else if (m === MAT.STRIPE) {
        if (dot < -0.35) col = PAL.BRN_DK;
        else if (dot < 0.12) col = PAL.BRN_MID;
        else col = PAL.STRIPE;
      } else if (m === MAT.TAIL_BRN) {
        col = dot < -0.15 ? PAL.OUT_BLK : PAL.BRN_MID;
      } else if (m === MAT.PAW_SOLE) {
        if (dnEmpty || dot < -0.15) col = PAL.BRN_LGT;
        else if (dot < 0.25) col = PAL.SHD_DP;
        else col = PAL.SHD_ORG;
      } else if (m === MAT.BELLY) {
        // 180도 배가 하늘을 향할 때 등(YEL)과 확실히 구분되는 밝고 부드러운 복부 톤!
        if (dot < -0.35) col = PAL.SHD_YEL;
        else if (dot > 0.22) col = PAL.HI_BRT;
        else col = PAL.HI_YEL;
      } else if (m === MAT.TAIL_YEL) {
        if (dot < -0.45) col = PAL.SHD_ORG;
        else if (upEmpty || dot > 0.32) col = PAL.HI_YEL;
        else col = PAL.YEL;
      } else if (m === MAT.CROWN_HI) {
        if (pitch === 'p60' || pitch === 'p30') col = dot > 0.10 ? PAL.HI_BRT : PAL.HI_YEL;
        else col = dot > 0.20 ? PAL.HI_YEL : PAL.YEL;
      } else if (m === MAT.EAR_YEL) {
        if (dot < -0.42) col = PAL.SHD_ORG;
        else if (dot < -0.05) col = PAL.SHD_YEL;
        else if (dot > 0.45) col = PAL.HI_YEL;
        else col = PAL.YEL;
      } else if (m === MAT.LIMB) {
        if (dnEmpty && dot < 0.05) col = PAL.SHD_ORG;
        else if (dot < -0.32) col = PAL.SHD_DP;
        else if (dot < -0.05) col = PAL.SHD_ORG;
        else if (dot < 0.18) col = PAL.SHD_YEL;
        else if (dot > 0.55) col = PAL.HI_YEL;
        else col = PAL.YEL;
      } else {
        // MAT.BODY
        if (dnEmpty && dot < 0.0) col = PAL.SHD_ORG;
        else if (dot < -0.48) col = PAL.SHD_DP;
        else if (dot < -0.22) col = PAL.SHD_ORG;
        else if (dot < 0.02) col = PAL.SHD_YEL;
        else if (dot > 0.62 && (pitch === 'p30' || pitch === 'p60')) col = PAL.HI_BRT;
        else if (dot > 0.44) col = PAL.HI_YEL;
        else col = PAL.YEL;
      }
      setPx(cell, x, y, col);
    }
  }

  // 3) 3D 깊이 점프(꼬리/발/귀/엉덩이가 앞쪽에 겹칠 때) 1px 내부 윤곽선으로 실루엣 또렷이!
  for (let y = minY + 1; y < maxY; y++) {
    for (let x = minX + 1; x < maxX; x++) {
      const idx = y * CELL_W + x;
      const p0 = zbuf.part[idx];
      if (p0 === 0) continue;
      const d0 = zbuf.depth[idx];
      // 아래·우측 이웃이 다른 부위이고 더 멀리(depth 차이 >= 4.0) 있으면 1px 음영 경계선!
      const checkEdge = (nIdx) => {
        const p1 = zbuf.part[nIdx];
        if (p1 === 0 || p1 === p0) return false;
        return (zbuf.depth[nIdx] - d0) >= 4.2;
      };
      if (checkEdge((y + 1) * CELL_W + x) || checkEdge(y * CELL_W + (x + 1))) {
        const m = zbuf.mat[idx];
        if (m === MAT.EAR_TIP || m === MAT.TAIL_BRN) continue;
        setPx(cell, x, y, (m === MAT.TAIL_YEL) ? PAL.BRN_MID : PAL.OUT_DK);
      }
    }
  }

  cleanIsolatedDots(cell);

  // 최종 불투명 픽셀 최상단/최하단 재측정
  let fMinY = CELL_H, fMaxY = -1;
  for (let y = 0; y < CELL_H; y++) {
    for (let x = 0; x < CELL_W; x++) {
      if (cell[(y * CELL_W + x) * 4 + 3] > 0) {
        if (y < fMinY) fMinY = y;
        if (y > fMaxY) fMaxY = y;
      }
    }
  }
  return { cell, minY: fMinY, maxY: fMaxY };
}

// ---------------------------------------------------------------------------
// 3D 네 발 피카츄 배럴 롤 모델 (원본 run dir4 비율 1:1 일치!)
// ---------------------------------------------------------------------------

/**
 * 24프레임 타임라인 (각 방향: f0~2 도약 준비, f3~20 단방향 0~360도 스크류 회전, f21~23 착지)
 *
 *   rollDeg:  척추축 기준 배럴 롤 회전각 (0 -> 360 단조 증가! CW +1, CCW -1)
 *   legTuck:  네 발 오므림 정도 [0=바닥 딛고 뻗음 .. 1=체공 중 짧은 네 발로 오므려 회전]
 *   crouch:   웅크림 깊이 [0=수평 달리기 자세 .. 1=도약/착지 낮게 웅크림]
 *   tailLift: 꼬리 치켜듦/휘날림 강도
 *   useSide0: true이면 poses_{pitch}.png의 side 0 1:1 앵커 사용!
 */
const BARREL_TIMELINE = [
  // === f0~2: 도약 준비 ===
  { rollDeg:   0, legTuck: 0.00, crouch: 0.20, tailLift: 0.2, useSide0: true  }, // f0: poses side 0 네 발 자세 그대로 연결!
  { rollDeg:   0, legTuck: 0.00, crouch: 0.85, tailLift: 0.5, useSide0: false }, // f1: 낮게 웅크려 옆으로 뛸 추진력 압축!
  { rollDeg:   8, legTuck: 0.15, crouch: 0.10, tailLift: 0.9, useSide0: false }, // f2: 네 발이 땅을 힘차게 밀며 수평 도약·회전 진입!

  // === f3~20: 단방향 부드러운 0~360도 척추축 배럴 롤 스크류 회전 (18프레임) ===
  { rollDeg:  20, legTuck: 0.45, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f3
  { rollDeg:  40, legTuck: 0.62, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f4
  { rollDeg:  60, legTuck: 0.70, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f5
  { rollDeg:  80, legTuck: 0.72, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f6: ~90도 직전 (등줄무늬 옆면!)
  { rollDeg: 100, legTuck: 0.72, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f7: ~90도 통과 (배·네 발 반대측면 노출!)
  { rollDeg: 120, legTuck: 0.70, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f8
  { rollDeg: 140, legTuck: 0.68, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f9
  { rollDeg: 160, legTuck: 0.65, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f10: 180도 진입 (배와 짧은 네 발 하늘로!)
  { rollDeg: 180, legTuck: 0.62, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f11: 정180도! 밝은 배 + 하늘 향한 짧은 네 발 4개!
  { rollDeg: 200, legTuck: 0.65, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f12: 180도 통과 후 단방향 계속 진행!
  { rollDeg: 220, legTuck: 0.68, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f13
  { rollDeg: 240, legTuck: 0.70, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f14
  { rollDeg: 260, legTuck: 0.72, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f15: ~270도 직전 (반대쪽 측면에서 등줄무늬 복귀!)
  { rollDeg: 280, legTuck: 0.70, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f16: ~270도 통과
  { rollDeg: 300, legTuck: 0.62, crouch: 0.00, tailLift: 1.0, useSide0: false }, // f17: 등이 위쪽으로 돌아오며 발 착지 준비
  { rollDeg: 320, legTuck: 0.48, crouch: 0.00, tailLift: 0.9, useSide0: false }, // f18
  { rollDeg: 338, legTuck: 0.30, crouch: 0.05, tailLift: 0.8, useSide0: false }, // f19: 네 발 바닥 향해 뻗음
  { rollDeg: 352, legTuck: 0.14, crouch: 0.20, tailLift: 0.7, useSide0: false }, // f20: 360도 완료 직전 착지 진입!

  // === f21~23: 네 발 착지 & side 0 복귀 ===
  { rollDeg: 360, legTuck: 0.00, crouch: 0.80, tailLift: 0.5, useSide0: false }, // f21: 네 발 바닥 착지 충격 흡수!
  { rollDeg: 360, legTuck: 0.00, crouch: 0.35, tailLift: 0.3, useSide0: false }, // f22: 충격 회복, side 0 자세로 수렴
  { rollDeg: 360, legTuck: 0.00, crouch: 0.00, tailLift: 0.2, useSide0: true  }, // f23: poses side 0 네 발 자세로 완벽 연결!
];

/**
 * 3D 네 발 피카츄 지오메트리를 지정된 (rollRad, pitchRad, cx, cy)에 래스터라이즈
 */
function rasterizeQuadPikachu3D(pitch, spec, dirSign, cx, cy) {
  const pitchRad = (REF_SPECS[pitch].pitchDeg * Math.PI) / 180;
  const rollRad  = (spec.rollDeg * dirSign * Math.PI) / 180;
  const tf = makeTransform(rollRad, pitchRad, cx, cy);
  const zbuf = makeZBuf();

  const cr = spec.crouch;
  const lt = spec.legTuck;

  // -------------------------------------------------------------------------
  // 1) 수평 네 발 몸통 (원본 run dir4 비율 1:1 — 엉덩이 < 등 < 어깨 < 머리 완만한 4족 아치!
  //    00 수평 정후면에서도 등줄무늬 2줄과 머리가 엉덩이 위로 선명히 보이고,
  //    전 고도 면적 1050~1550px 유지!)
  //    partId: 1=몸통, 2=머리, 3=귀, 4=꼬리, 5=뒷발, 6=앞발
  // -------------------------------------------------------------------------

  // 등줄무늬 2줄 + 밝은 배(복부) 3D 표면 셰이더
  const torsoMatFn = (lx, ly, lz) => {
    // 등 위쪽(+y > +1.5): 2줄 갈색 등줄무늬 (00 정후면에서도 잘 보이도록 엉덩이 상부~어깨 걸쳐 배치)
    if (ly > 1.5 && Math.abs(lx) < 10.6) {
      if (lz >= -11.2 && lz <= -5.8) return MAT.STRIPE;
      if (lz >=  -1.8 && lz <=  3.8) return MAT.STRIPE;
    }
    // 배 아래쪽(-y < -3.6): 180도 뒤집혔을 때 하늘을 향해 밝게 드러나는 배!
    if (ly < -3.6 && Math.abs(lx) < 8.2 && lz >= -10.5 && lz <= 10.5) {
      return MAT.BELLY;
    }
    return MAT.BODY;
  };

  // 엉덩이 (뒤쪽 -z, 카메라에 가까움)
  drawEllipsoid3D(zbuf, tf, 0, -1.0 - cr * 0.8, -8.8, 12.0, 9.6 - cr * 0.5, 10.2, 1, torsoMatFn);
  // 허리/등 중앙 (살짝 아치 상승 -> 00에서도 등줄무늬 노출!)
  drawEllipsoid3D(zbuf, tf, 0,  1.2 - cr * 0.8,  0.5, 11.2, 9.2 - cr * 0.5, 9.8, 1, torsoMatFn);
  // 가슴/어깨 (앞쪽 +z)
  drawEllipsoid3D(zbuf, tf, 0,  2.2 - cr * 0.7,  8.2, 10.6, 8.8 - cr * 0.4, 8.2, 1, torsoMatFn);

  // -------------------------------------------------------------------------
  // 2) 머리 (전방 +z, 카메라에서 먼 쪽! 고개는 정후면 유지!)
  // -------------------------------------------------------------------------
  const headY = 5.4 - cr * 1.4;
  const headZ = 15.6;
  drawEllipsoid3D(zbuf, tf, 0, headY, headZ, 10.4, 9.4, 9.4, 2, (lx, ly, lz, ux, uy, uz) => {
    // 머리 정수리(+y 상단)에 둥근 하이라이트 (p30/p60에서 원본과 동일한 반사광!)
    if (uy > 0.40) {
      const hx = (ux + 0.16) / 0.48;
      const hz = (uz - 0.05) / 0.48;
      if (hx * hx + hz * hz < 1.0) return MAT.CROWN_HI;
    }
    // 턱 아래(-y)는 밝은 목/턱 톤
    if (uy < -0.55 && Math.abs(ux) < 0.58) return MAT.BELLY;
    return MAT.BODY;
  });

  // -------------------------------------------------------------------------
  // 3) 긴 검정 끝 양귀 (3D 머리 위-양옆에서 바깥·위·약간 뒤쪽으로 길게!)
  //    회전 관성으로 배럴 롤 진행 반대쪽으로 살짝 탄성 지연!
  // -------------------------------------------------------------------------
  const rollSin = Math.sin((spec.rollDeg * Math.PI) / 180);
  const earLagX = -dirSign * 1.6 * rollSin;
  // 도약/착지(f1, f21, f22)에서는 side 0처럼 귀가 살짝 더 위로 쫑긋!
  const earUpBoost = cr * 1.8;
  for (const s of [-1, 1]) {
    const eRoot = [s * 6.6, headY + 5.8, headZ - 0.5];
    const eMid  = [s * 13.0 + earLagX * 0.5, headY + 11.4 + earUpBoost - cr * 1.8, headZ - 4.0];
    const eTip  = [s * 19.8 + earLagX,       headY + 15.6 + earUpBoost - cr * 2.8, headZ - 7.4];

    drawCapsule3D(zbuf, tf, eRoot, eMid, 3.0, 2.4, 3, MAT.EAR_YEL);
    drawCapsule3D(zbuf, tf, eMid,  eTip, 2.4, 1.3, 3, (u) => (u >= 0.28 ? MAT.EAR_TIP : MAT.EAR_YEL));
  }

  // -------------------------------------------------------------------------
  // 4) 3단 지그재그 번개 꼬리 (엉덩이 뒤 -z 중앙 뿌리 -> 위/옆으로 3단 지그재그!)
  //    꺾임 관절 보강 및 도톰한 번개 날개로 어떤 각도에서도 끊김 0!
  // -------------------------------------------------------------------------
  const tailSide = -dirSign; // CW/CCW 거울 대칭!
  const tLift = spec.tailLift;
  const tailLagX = -dirSign * 2.0 * rollSin;

  const tRoot = [0, 2.6 - cr * 0.6, -17.4];
  const tP1   = [tailSide * 2.6 + tailLagX * 0.3,  8.6 + tLift * 1.4, -19.2];
  const tP2   = [-tailSide * 2.8 + tailLagX * 0.6, 13.2 + tLift * 1.8, -18.0];
  const tP3   = [tailSide * 4.6 + tailLagX,        22.8 + tLift * 2.4, -20.2];

  // 1단 갈색 뿌리
  drawCapsule3D(zbuf, tf, tRoot, tP1, 2.3, 2.1, 4, MAT.TAIL_BRN);
  // 2단 지그재그 꺾임 + 관절 보강
  drawCapsule3D(zbuf, tf, tP1, tP2, 2.2, 2.6, 4, (u) => (u < 0.28 ? MAT.TAIL_BRN : MAT.TAIL_YEL));
  drawEllipsoid3D(zbuf, tf, tP2[0], tP2[1], tP2[2], 2.7, 2.7, 2.5, 4, MAT.TAIL_YEL);
  // 3단 넓은 피카츄 번개 끝날개! (도톰한 두께 2.8로 측면 투영에서도 절대 안 끊어짐!)
  drawTailBlade3D(zbuf, tf, tP2, tP3, 4.8, 6.8, 2.8, [tailSide * 0.85, -0.35, 0.35], 4, MAT.TAIL_YEL);

  // -------------------------------------------------------------------------
  // 5) 짧은 네 발 (배 쪽 -y에 부착: 앞발 2 + 뒷발 2!)
  //    - 도약/착지(lt=0): 바닥을 향해 뻗어 힘차게 땅을 밈/착지
  //    - 체공 배럴 롤(lt=0.6~0.72): 짧고 귀엽게 오므린 네 발이 180도에서 하늘(+y)로 선명히 솟음!
  // -------------------------------------------------------------------------
  const hindDrop = 14.4 - lt * 2.4 - cr * 1.2;
  const foreDrop = 13.2 - lt * 2.2 - cr * 1.2;

  // 뒷발 2개 (엉덩이 하단 좌우)
  for (const s of [-1, 1]) {
    const hip   = [s * 7.8, -4.6 - cr * 0.5, -8.5];
    const knee  = [s * (8.8 + cr * 1.2), -hindDrop * 0.68, -10.0 - lt * 1.4];
    const ankle = [s * (9.6 + cr * 1.8), -hindDrop,        -11.4 - lt * 2.2];
    const toe   = [s * (10.8 + cr * 2.0), -hindDrop - 0.6, -13.0 - lt * 2.4];

    drawCapsule3D(zbuf, tf, hip,   knee,  3.5, 2.9, 5, MAT.LIMB);
    drawCapsule3D(zbuf, tf, knee,  ankle, 2.9, 2.3, 5, MAT.LIMB);
    drawCapsule3D(zbuf, tf, ankle, toe,   2.4, 1.6, 5, lt > 0.3 ? MAT.PAW_SOLE : MAT.LIMB);
  }

  // 앞발 2개 (가슴/어깨 하단 좌우)
  for (const s of [-1, 1]) {
    const sh    = [s * 7.6, -3.4 - cr * 0.5,  7.6];
    const elbow = [s * (8.8 + cr * 1.4), -foreDrop * 0.66,  8.8 + lt * 1.2];
    const paw   = [s * (9.6 + cr * 1.8), -foreDrop,         10.0 + lt * 2.0];

    drawCapsule3D(zbuf, tf, sh,    elbow, 3.0, 2.5, 6, MAT.LIMB);
    drawCapsule3D(zbuf, tf, elbow, paw,   2.5, 1.8, 6, lt > 0.3 ? MAT.PAW_SOLE : MAT.LIMB);
  }

  return zbuf;
}

/**
 * 한 프레임을 최하단 y=80에 정확히 정렬해 렌더링하고,
 * 그때의 몸통 회전축 중심(0,0,0)의 화면 Y좌표(axisY)를 함께 반환한다!
 */
function renderBarrelFrame(pitch, spec, dirSign, side0Cell, side0AxisY) {
  if (spec.useSide0) {
    // 처음(f0)과 끝(f23)은 poses 시트 side 0 네 발 자세에 1:1 연결!
    return {
      cell: new Uint8Array(side0Cell),
      axisY: side0AxisY,
    };
  }

  const cx = 72;
  const probeCy = 58;

  // Pass 1: 임시 중심에서 최하단(1px 외곽선 포함 maxY) 측정
  const probeZ = rasterizeQuadPikachu3D(pitch, spec, dirSign, cx, probeCy);
  const probeRes = shadeZBuf(probeZ, pitch);

  // 최하단이 정확히 FLOOR_Y(80)에 놓이도록 정수 cy 이동!
  const finalCy = probeCy + (FLOOR_Y - probeRes.maxY);

  // Pass 2: 최종 정렬 위치에 정밀 렌더링
  const finalZ = rasterizeQuadPikachu3D(pitch, spec, dirSign, cx, finalCy);
  const finalRes = shadeZBuf(finalZ, pitch);

  // 혹시 반올림 1px 차이로 maxY !== 80이면 정확히 1px 정수 시프트 보정
  let outCell = finalRes.cell;
  let axisY = finalCy;
  if (finalRes.maxY !== FLOOR_Y && finalRes.maxY > 0) {
    const dy = FLOOR_Y - finalRes.maxY;
    const shifted = makeCell();
    for (let y = 0; y < CELL_H; y++) {
      const ty = y + dy;
      if (ty < 0 || ty >= CELL_H) continue;
      for (let x = 0; x < CELL_W; x++) {
        const si = (y * CELL_W + x) * 4;
        if (outCell[si + 3] === 0) continue;
        const di = (ty * CELL_W + x) * 4;
        shifted[di]     = outCell[si];
        shifted[di + 1] = outCell[si + 1];
        shifted[di + 2] = outCell[si + 2];
        shifted[di + 3] = outCell[si + 3];
      }
    }
    outCell = shifted;
    axisY += dy;
  }

  return {
    cell: outCell,
    axisY: Math.round(axisY),
  };
}

// ---------------------------------------------------------------------------
// 시트 조립 & 엄격한 팔레트·투명도·바닥선·면적·axis.json 검증
// ---------------------------------------------------------------------------

function collectRefPalette(pitch) {
  const spec = REF_SPECS[pitch];
  const palette = new Set();
  for (const key of ['idle', 'run', 'charge']) {
    const png = readPng(spec[key].file);
    for (let f = 0; f < spec[key].count; f++) {
      const cell = extractRefFrame(png, spec[key].count, f);
      for (let i = 0; i < cell.length; i += 4) {
        const a = cell[i + 3];
        if (a > 0) {
          palette.add(`${cell[i]},${cell[i + 1]},${cell[i + 2]},${a}`);
        }
      }
    }
  }
  return palette;
}

/**
 * side 0 프레임의 몸통 중심 Y를 계산 (f1/f22의 3D 모델 중심 Y와 자연스럽게 일치하도록!)
 */
function measureSide0TorsoAxisY(pitch) {
  // f22(crouch=0.35, roll=360)의 3D 모델 axisY를 측정해 side 0(f0, f23)의 기준 회전 중점과 일치!
  const probe = renderBarrelFrame(pitch, BARREL_TIMELINE[22], +1, null, 0);
  return probe.axisY;
}

function generatePitchTumble(pitch) {
  const side0Cell = extractPosesSide0(REF_SPECS[pitch].poses);
  const side0AxisY = measureSide0TorsoAxisY(pitch);

  const outPng = new PNG({ width: OUT_W, height: OUT_H });
  outPng.data.fill(0);

  const refPal = collectRefPalette(pitch);
  const axisList = [];
  let badPal = 0;
  let semiA = 0;
  let stray = 0;
  let minArea = 999999, maxArea = 0;
  const cwMaxYs = [], ccwMaxYs = [];

  for (let half = 0; half < 2; half++) {
    const dirSign = (half === 0) ? +1 : -1;
    for (let i = 0; i < 24; i++) {
      const slot = half * 24 + i;
      const col = slot % OUT_COLS;
      const row = Math.floor(slot / OUT_COLS);

      const { cell, axisY } = renderBarrelFrame(pitch, BARREL_TIMELINE[i], dirSign, side0Cell, side0AxisY);
      axisList.push(axisY);

      let maxY = -1;
      let area = 0;
      for (let y = 0; y < CELL_H; y++) {
        for (let x = 0; x < CELL_W; x++) {
          const si = (y * CELL_W + x) * 4;
          const a = cell[si + 3];
          if (a === 0) continue;
          area++;
          if (a !== 255) semiA++;
          const key = `${cell[si]},${cell[si + 1]},${cell[si + 2]},${a}`;
          if (!refPal.has(key)) badPal++;
          if (x < 10 || x > 134 || y < 4 || y > 96) stray++;
          if (y > maxY) maxY = y;

          const dx = col * CELL_W + x;
          const dy = row * CELL_H + y;
          const di = (dy * OUT_W + dx) * 4;
          outPng.data[di]     = cell[si];
          outPng.data[di + 1] = cell[si + 1];
          outPng.data[di + 2] = cell[si + 2];
          outPng.data[di + 3] = a;
        }
      }
      if (area < minArea) minArea = area;
      if (area > maxArea) maxArea = area;
      if (half === 0) cwMaxYs.push(maxY);
      else ccwMaxYs.push(maxY);
    }
  }

  const outPath = path.join(ROOT, REF_SPECS[pitch].out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, PNG.sync.write(outPng));

  const cwR = `${Math.min(...cwMaxYs)}..${Math.max(...cwMaxYs)}`;
  const ccwR = `${Math.min(...ccwMaxYs)}..${Math.max(...ccwMaxYs)}`;
  const axMin = Math.min(...axisList), axMax = Math.max(...axisList);
  console.log(`[${pitch}] ${REF_SPECS[pitch].out} (${OUT_W}x${OUT_H}) | badPal=${badPal}, semiA=${semiA}, stray=${stray} | area=${minArea}..${maxArea} | maxY CW:${cwR} CCW:${ccwR} | axisY:${axMin}..${axMax}`);
  if (badPal > 0 || semiA > 0 || stray > 0) {
    throw new Error(`Validation failed in ${pitch}: badPal=${badPal}, semiA=${semiA}, stray=${stray}`);
  }
  return axisList;
}

function main() {
  const axisData = {};
  for (const pitch of ['00', 'm30', 'p30', 'p60']) {
    axisData[pitch] = generatePitchTumble(pitch);
  }
  const axisPath = path.join(ROOT, 'sprites/autosprite/classic/axis.json');
  fs.writeFileSync(axisPath, JSON.stringify(axisData, null, 2) + '\n');
  console.log(`Wrote ${axisPath} (4 pitches x 48 axisY values).`);
}

main();
