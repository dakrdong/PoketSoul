#!/usr/bin/env node
'use strict';

/**
 * draw-classic.cjs
 *
 * 프로젝트 제공 원본 도트 피카츄 시트(idle, run, charge - dir4 정후면)만 참조하여
 * 기존 픽셀(머리·귀·등·몸통·꼬리)을 1:1 무변형으로 유지한 정밀 부분 편집과
 * 원본 팔레트 기반 수작업 픽셀 패턴 팔다리 드로잉으로 4개 고도(00, m30, p30, p60)
 * 포즈 시트(1152x416, 8x4, 셀 144x104, 행 순서: side, back, raise, guard)를 생성한다.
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
const OUT_ROWS = 4;
const OUT_W = CELL_W * OUT_COLS; // 1152
const OUT_H = CELL_H * OUT_ROWS; // 416

// 모든 고도의 원본 시트에 100% 공통으로 존재하는 피카츄 원본 팔레트 (12색)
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
    idle:   { file: 'sprites/autosprite/idle.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_00.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/00/charge.png', count: 18 },
    out:    'sprites/autosprite/classic/poses_00.png',
  },
  'm30': {
    idle:   { file: 'sprites/autosprite/direct/idle_m30.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_m30.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/m30/charge.png', count: 18 },
    out:    'sprites/autosprite/classic/poses_m30.png',
  },
  'p30': {
    idle:   { file: 'sprites/autosprite/direct/idle_p30.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_p30.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/p30/charge.png', count: 18 },
    out:    'sprites/autosprite/classic/poses_p30.png',
  },
  'p60': {
    idle:   { file: 'sprites/autosprite/direct/idle_p60.png', count: 56 },
    run:    { file: 'sprites/autosprite/direct/run_p60.png', count: 38 },
    charge: { file: 'sprites/autosprite/combat/p60/charge.png', count: 18 },
    out:    'sprites/autosprite/classic/poses_p60.png',
  },
};

// ---------------------------------------------------------------------------
// 저수준 144x104 RGBA 셀 버퍼 유틸리티 (1:1 정수 픽셀, 리샘플/워핑 없음)
// ---------------------------------------------------------------------------

function makeCell() {
  return new Uint8Array(CELL_W * CELL_H * 4);
}

function cloneCell(buf) {
  return new Uint8Array(buf);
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

function getPx(cell, x, y) {
  if (x < 0 || x >= CELL_W || y < 0 || y >= CELL_H) return null;
  const i = (y * CELL_W + x) * 4;
  return [cell[i], cell[i + 1], cell[i + 2], cell[i + 3]];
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

function blitCell(dst, src, dx = 0, dy = 0, filterFn = null) {
  const ix = Math.round(dx);
  const iy = Math.round(dy);
  for (let y = 0; y < CELL_H; y++) {
    const ty = y + iy;
    if (ty < 0 || ty >= CELL_H) continue;
    for (let x = 0; x < CELL_W; x++) {
      const tx = x + ix;
      if (tx < 0 || tx >= CELL_W) continue;
      const si = (y * CELL_W + x) * 4;
      if (src[si + 3] === 0) continue;
      if (filterFn && !filterFn(x, y, src[si], src[si + 1], src[si + 2])) continue;
      const di = (ty * CELL_W + tx) * 4;
      dst[di]     = src[si];
      dst[di + 1] = src[si + 1];
      dst[di + 2] = src[si + 2];
      dst[di + 3] = 255;
    }
  }
}

// ---------------------------------------------------------------------------
// 수작업 픽셀 마스크 + 원본 스타일 셀-아웃라인/음영 셰이더
// ---------------------------------------------------------------------------

/**
 * mask 값:
 *   0 = 비어있음
 *   1 = 기본 노랑 몸체(팔/다리/발)
 *   2 = 강한 음영 영역(발바닥/안쪽 음영/접지 하단)
 *   3 = 하이라이트 강조(손등/어깨 윗면)
 *   4 = 강제 어두운 외곽/경계(발가락 틈, 발바닥 경계)
 *   5 = 중간 음영 노랑(SHD_YEL)
 *   6 = 깊은 발바닥 갈색(BRN_LGT / SHD_DP)
 */
function makeMask() {
  return new Uint8Array(CELL_W * CELL_H);
}

function maskSet(mask, x, y, val = 1) {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || xi >= CELL_W || yi < 0 || yi >= CELL_H) return;
  mask[yi * CELL_W + xi] = val;
}

function maskGet(mask, x, y) {
  if (x < 0 || x >= CELL_W || y < 0 || y >= CELL_H) return 0;
  return mask[y * CELL_W + x];
}

function maskDisc(mask, cx, cy, rx, ry, val = 1) {
  const x0 = Math.floor(cx - rx - 1);
  const x1 = Math.ceil(cx + rx + 1);
  const y0 = Math.floor(cy - ry - 1);
  const y1 = Math.ceil(cy + ry + 1);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / Math.max(0.5, rx);
      const ny = (y - cy) / Math.max(0.5, ry);
      if (nx * nx + ny * ny <= 1.0) {
        maskSet(mask, x, y, val);
      }
    }
  }
}

function maskCapsule(mask, x0, y0, x1, y1, r0, r1, val = 1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 3));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const cx = x0 + dx * t;
    const cy = y0 + dy * t;
    const r = r0 + (r1 - r0) * t;
    maskDisc(mask, cx, cy, r, r, val);
  }
}

/**
 * 수작업 아스키 도트 패턴 스탬프
 *   '.' = 무시
 *   'Y' = 기본(1)
 *   'S' = 주황 음영(2)
 *   'H' = 하이라이트(3)
 *   '#' = 강제 외곽선(4)
 *   'y' = 중간 노랑(5)
 *   'P' = 발바닥 깊은 음영(6)
 */
function maskStamp(mask, ox, oy, lines, flipX = false) {
  const h = lines.length;
  for (let r = 0; r < h; r++) {
    const line = lines[r];
    const w = line.length;
    for (let c = 0; c < w; c++) {
      const ch = line[flipX ? (w - 1 - c) : c];
      if (ch === '.' || ch === ' ') continue;
      let val = 1;
      if (ch === 'S') val = 2;
      else if (ch === 'H') val = 3;
      else if (ch === '#') val = 4;
      else if (ch === 'y') val = 5;
      else if (ch === 'P') val = 6;
      maskSet(mask, ox + c, oy + r, val);
    }
  }
}

/**
 * 마스크를 원본 피카츄 도트 스타일(1px 선택적 아웃라인 + 상단 광원 3단 음영)로 렌더링
 */
function renderLimbMask(cell, mask, opts = {}) {
  const shadeBias = opts.shadeBias || 0;
  const topOut = opts.topOutline || PAL.STRIPE;
  const sideOut = opts.sideOutline || PAL.OUT_DK;
  const botOut = opts.bottomOutline || PAL.OUT_BLK;
  const clipMaxY = opts.clipMaxY !== undefined ? opts.clipMaxY : CELL_H - 1;
  const skipOutlineAt = opts.skipOutlineAt || null;

  let minX = CELL_W, maxX = -1, minY = CELL_H, maxY = -1;
  for (let y = 0; y <= clipMaxY; y++) {
    for (let x = 0; x < CELL_W; x++) {
      if (maskGet(mask, x, y) > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX) return;
  const spanY = Math.max(1, maxY - minY);

  const outLayer = makeCell();
  // 1) 1px 선택적 외곽선
  for (let y = Math.max(0, minY - 1); y <= Math.min(clipMaxY, maxY + 1); y++) {
    for (let x = Math.max(0, minX - 1); x <= Math.min(CELL_W - 1, maxX + 1); x++) {
      if (maskGet(mask, x, y) > 0) continue;
      const up = maskGet(mask, x, y - 1) > 0;
      const dn = maskGet(mask, x, y + 1) > 0;
      const lt = maskGet(mask, x - 1, y) > 0;
      const rt = maskGet(mask, x + 1, y) > 0;
      if (!up && !dn && !lt && !rt) continue;
      if (skipOutlineAt && skipOutlineAt(x, y)) continue;

      let col = sideOut;
      if (up && !dn) {
        col = botOut;
      } else if (dn && !up && !lt && !rt) {
        col = topOut;
      } else if (up && (lt || rt)) {
        col = botOut;
      } else {
        col = sideOut;
      }
      setPx(outLayer, x, y, col);
    }
  }

  // 2) 내부 음영 채우기 (원본 팔레트만)
  for (let y = minY; y <= Math.min(clipMaxY, maxY); y++) {
    for (let x = minX; x <= maxX; x++) {
      const m = maskGet(mask, x, y);
      if (m === 0) continue;
      if (m === 4) {
        setPx(outLayer, x, y, botOut);
        continue;
      }
      const upEmpty = maskGet(mask, x, y - 1) === 0;
      const dnEmpty = maskGet(mask, x, y + 1) === 0;
      const dn2Empty = maskGet(mask, x, y + 2) === 0;
      const relY = (y - minY) / spanY;

      let col = PAL.YEL;
      if (m === 6) {
        col = dnEmpty ? PAL.BRN_LGT : PAL.SHD_DP;
      } else if (m === 2) {
        col = dnEmpty ? PAL.SHD_DP : PAL.SHD_ORG;
      } else if (m === 5) {
        col = PAL.SHD_YEL;
      } else if (m === 3) {
        col = shadeBias > 0.35 ? PAL.YEL : PAL.HI_YEL;
      } else {
        if (dnEmpty) {
          col = shadeBias > 0.15 ? PAL.SHD_DP : PAL.SHD_ORG;
        } else if (dn2Empty || relY > 0.65) {
          col = shadeBias > 0.25 ? PAL.SHD_ORG : PAL.SHD_YEL;
        } else if (upEmpty && shadeBias <= 0.1 && relY < 0.35) {
          col = PAL.HI_YEL;
        } else {
          col = shadeBias > 0.45 ? PAL.SHD_YEL : PAL.YEL;
        }
      }
      setPx(outLayer, x, y, col);
    }
  }

  blitCell(cell, outLayer, 0, 0);
}

// ---------------------------------------------------------------------------
// 고도별 1:1 원본 파츠 추출 (곡선 엉덩이·옆구리 보존, 기존 발끝만 외과 제거)
// ---------------------------------------------------------------------------

function sealBottomEdge(cell, xMin, xMax, yMin, yMax) {
  for (let x = xMin; x <= xMax; x++) {
    let botY = -1;
    for (let y = yMax; y >= yMin; y--) {
      if (isOpaque(cell, x, y)) {
        botY = y;
        break;
      }
    }
    if (botY < 0) continue;
    if (!isOpaque(cell, x, botY + 1)) {
      const px = getPx(cell, x, botY);
      if (px[0] >= 140) {
        setPx(cell, x, botY, PAL.OUT_DK);
        if (isOpaque(cell, x, botY - 1)) {
          const up = getPx(cell, x, botY - 1);
          if (up[0] >= 240) setPx(cell, x, botY - 1, PAL.SHD_ORG);
        }
      }
    }
  }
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

function buildPitchAssets(pitch) {
  const spec = REF_SPECS[pitch];
  const idlePng = readPng(spec.idle.file);
  const chargePng = readPng(spec.charge.file);

  // 머리/귀 비율이 완전히 일관된 호흡 프레임 선택 (실측 검증 완료)
  const idle0 = extractRefFrame(idlePng, spec.idle.count, 0);
  const idleBreathIdx = (pitch === 'p60') ? 24 : 4;
  const idleBreath = extractRefFrame(idlePng, spec.idle.count, idleBreathIdx);

  // 고도별 일관된 높이의 네 발 기준 프레임 선택 (p30/p60에서 높이 튀는 ch6 회피)
  const chUpIdx   = 2;
  const chMidIdx  = (pitch === 'p60') ? 3 : 4;
  const chLowIdx  = (pitch === '00') ? 6 : (pitch === 'm30' ? 8 : 4);
  const chWideIdx = (pitch === 'p60') ? 2 : 9;

  const chUp   = extractRefFrame(chargePng, spec.charge.count, chUpIdx);
  const chMid  = extractRefFrame(chargePng, spec.charge.count, chMidIdx);
  const chLow  = extractRefFrame(chargePng, spec.charge.count, chLowIdx);
  const chWide = extractRefFrame(chargePng, spec.charge.count, chWideIdx);

  // 1) 직립 베이스(biped): 둥근 엉덩이·허리 윤곽을 보존하며 기존 발끝만 정밀 제거
  function makeBiped(src) {
    const c = cloneCell(src);
    if (pitch === '00') {
      // y>=78 전체 발 제거 + y=77의 좌우 발목 끝만 곡선 제거 (중앙 아치 y=77 보존!)
      for (let y = 78; y <= 82; y++) {
        for (let x = 50; x <= 98; x++) clearPx(c, x, y);
      }
      for (let x = 50; x <= 63; x++) clearPx(c, x, 77);
      for (let x = 81; x <= 98; x++) clearPx(c, x, 77);
      sealBottomEdge(c, 58, 86, 73, 77);
    } else if (pitch === 'm30') {
      // 둥근 엉덩이 아치(y=72..74, x=64..79)를 살리고, 좌우 발(y>=75 전체, y=74 바깥)만 제거!
      for (let y = 75; y <= 82; y++) {
        for (let x = 50; x <= 98; x++) clearPx(c, x, y);
      }
      for (let x = 50; x <= 63; x++) clearPx(c, x, 74);
      for (let x = 80; x <= 98; x++) clearPx(c, x, 74);

      // m30 idle0 양옆의 작은 처진 팔 돌출부만 둥근 옆구리 곡선을 따라 제거 (네모 직선 방지!)
      const leftCut = { 57: 56, 58: 55, 59: 55, 60: 55, 61: 55, 62: 55, 63: 56, 64: 56, 65: 57 };
      for (const [ys, maxCutX] of Object.entries(leftCut)) {
        const y = Number(ys);
        for (let x = 50; x <= maxCutX; x++) clearPx(c, x, y);
        // 둥근 옆구리 외곽선 복구
        const ex = maxCutX + 1;
        if (isOpaque(c, ex, y)) setPx(c, ex, y, PAL.OUT_DK);
      }
      const rightCut = { 59: 86, 60: 86, 61: 86, 62: 86, 63: 86, 64: 85, 65: 85 };
      for (const [ys, minCutX] of Object.entries(rightCut)) {
        const y = Number(ys);
        for (let x = minCutX; x <= 92; x++) clearPx(c, x, y);
        const ex = minCutX - 1;
        if (isOpaque(c, ex, y)) setPx(c, ex, y, PAL.OUT_DK);
      }
      sealBottomEdge(c, 58, 85, 71, 74);
    } else if (pitch === 'p30') {
      // 기존 작은 발끝만 제거 (중앙 꼬리 뿌리 보존)
      for (let y = 78; y <= 82; y++) {
        for (let x = 50; x <= 69; x++) clearPx(c, x, y);
        for (let x = 80; x <= 96; x++) clearPx(c, x, y);
      }
      for (let x = 70; x <= 79; x++) clearPx(c, x, 80);
      sealBottomEdge(c, 58, 84, 74, 78);
    } else if (pitch === 'p60') {
      // p60 idle0은 발이 숨어 있고 몸통·머리·꼬리가 완벽 -> 1:1 보존
    }
    cleanIsolatedDots(c);
    return c;
  }

  // 2) 네 발 베이스(quad): 둥근 엉덩이 곡선을 보존하며 기존 하단 발끝만 정밀 제거
  function makeQuad(src) {
    const c = cloneCell(src);
    if (pitch === '00') {
      // y>=78 전체 발 제거 + y=77의 좌우 발목 바깥쪽만 제거 (중앙 엉덩이 굴곡 보존)
      for (let y = 78; y <= 82; y++) {
        for (let x = 46; x <= 98; x++) clearPx(c, x, y);
      }
      for (let x = 46; x <= 63; x++) clearPx(c, x, 77);
      for (let x = 81; x <= 98; x++) clearPx(c, x, 77);
      sealBottomEdge(c, 57, 87, 73, 77);
    } else if (pitch === 'm30') {
      for (let y = 78; y <= 82; y++) {
        for (let x = 46; x <= 98; x++) clearPx(c, x, y);
      }
      for (let x = 46; x <= 63; x++) clearPx(c, x, 77);
      for (let x = 80; x <= 98; x++) clearPx(c, x, 77);
      sealBottomEdge(c, 57, 87, 73, 77);
    } else if (pitch === 'p30') {
      // 중앙 x=70..74의 꼬리는 완벽 보존, 좌우 발끝만 제거
      for (let y = 77; y <= 82; y++) {
        for (let x = 46; x <= 69; x++) clearPx(c, x, y);
        for (let x = 75; x <= 98; x++) clearPx(c, x, y);
      }
      sealBottomEdge(c, 57, 69, 73, 76);
      sealBottomEdge(c, 75, 87, 73, 76);
    } else if (pitch === 'p60') {
      // 중앙 x=68..75의 꼬리는 완벽 보존, 좌우 발끝만 제거
      for (let y = 74; y <= 82; y++) {
        for (let x = 46; x <= 67; x++) clearPx(c, x, y);
        for (let x = 76; x <= 98; x++) clearPx(c, x, y);
      }
      sealBottomEdge(c, 57, 67, 70, 74);
      sealBottomEdge(c, 76, 86, 70, 74);
    }
    cleanIsolatedDots(c);
    return c;
  }

  // 최전면 꼬리 오버레이 (앞 레이어에 그린 뒷다리나 팔이 꼬리를 덮지 않게)
  function extractQuadTailOverlay(src) {
    const t = makeCell();
    if (pitch === '00' || pitch === 'm30') {
      // 00/m30 charge는 등 중앙 세로 꼬리(x=68..76, y=55..75)를 최전면 보호
      blitCell(t, src, 0, 0, (x, y) => x >= 68 && x <= 76 && y >= 55 && y <= 76);
    } else if (pitch === 'p30') {
      blitCell(t, src, 0, 0, (x, y) => x >= 69 && x <= 75 && y >= 68 && y <= 81);
    } else if (pitch === 'p60') {
      blitCell(t, src, 0, 0, (x, y) => x >= 68 && x <= 75 && y >= 66 && y <= 81);
    }
    return t;
  }

  function extractBipedTailOverlay(src) {
    const t = makeCell();
    if (pitch === '00') {
      blitCell(t, src, 0, 0, (x, y) => x >= 80 && y >= 42 && y <= 62);
    } else if (pitch === 'm30') {
      blitCell(t, src, 0, 0, (x, y) => x >= 80 && y >= 36 && y <= 59);
    } else if (pitch === 'p30') {
      blitCell(t, src, 0, 0, (x, y) => x >= 78 && y >= 60 && y <= 76);
    } else if (pitch === 'p60') {
      blitCell(t, src, 0, 0, (x, y) => x >= 73 && y >= 69 && y <= 82);
    }
    return t;
  }

  return {
    pitch,
    biped: makeBiped(idle0),
    bipedBreath: makeBiped(idleBreath),
    bipedTail: extractBipedTailOverlay(idle0),
    bipedBreathTail: extractBipedTailOverlay(idleBreath),
    quadUp: makeQuad(chUp),
    quadMid: makeQuad(chMid),
    quadLow: makeQuad(chLow),
    quadWide: makeQuad(chWide),
    quadTailUp: extractQuadTailOverlay(chUp),
    quadTailMid: extractQuadTailOverlay(chMid),
    quadTailLow: extractQuadTailOverlay(chLow),
    quadTailWide: extractQuadTailOverlay(chWide),
  };
}

// ---------------------------------------------------------------------------
// 수작업 픽셀 팔다리 드로잉 파츠 (짧고 통통한 피카츄 고유 비율!)
// ---------------------------------------------------------------------------

/**
 * 네 발 옆걸음 / 백스텝용 뒷다리+발 그리기
 * - 00/m30에서는 통통한 허벅지 + 작은 둥근 발 (앞 레이어에서 몸통과 자연스럽게 연결!)
 * - 들린 발(lifted) / 체공(tucked)은 발바닥 깊은 음영(P)으로 공중에 뜬 느낌을 확실히 표현!
 */
function drawQuadHindLeg(cell, hipX, hipY, footX, footY, opts = {}) {
  const {
    side = -1,        // -1: 왼쪽, +1: 오른쪽
    lifted = false,
    stretched = false,
    tucked = false,
    pitch = '00',
    floorY = 80,
    blendTop = true,
  } = opts;

  const mask = makeMask();
  const isTop = (pitch === 'p60');
  const isHigh = (pitch === 'p30');

    if (tucked) {
      // 체공 정점: 엉덩이 아래로 접혀 발바닥이 카메라 쪽을 향해 뚜렷하게 보임!
      // 상단에 1px 둥근 접힘 경계(y/S)로 엉덩이와 명확히 분리
      maskCapsule(mask, hipX, hipY, footX, footY - 1, 2.5, 2.1, 1);
      maskStamp(mask, Math.round(footX - 3), Math.round(footY - 2), [
        '.SSSS.',
        'YYPPYY',
        'YPPPPY',
        '.#PP#.',
      ], side > 0);
    } else if (isTop) {
      // p60 탑다운: 통통하고 짧은 4족 뒷다리
      maskCapsule(mask, hipX, hipY, footX, footY, 2.5, 1.9, 1);
      const pat = lifted ? [
        '.SSS.',
        'YPPPY',
        '.PPP.',
      ] : [
        '.YYYY.',
        'YYYYYY',
        '.YSSY.',
      ];
      maskStamp(mask, Math.round(footX - 3), Math.round(footY - 1), pat, side > 0);
    } else {
      // 00, m30, p30: 통통한 피카츄 뒷다리 + 발
      const rHip = isHigh ? 2.5 : (stretched ? 2.8 : 2.9);
      const rAnkle = stretched ? 2.0 : 2.1;
      const midX = (hipX + footX) * 0.5 + side * (lifted ? 1.2 : 0.4);
      const midY = (hipY + footY) * 0.5 - (lifted ? 1.0 : 0);

      maskCapsule(mask, hipX, hipY, midX, midY, rHip, (rHip + rAnkle) * 0.5, 1);
      maskCapsule(mask, midX, midY, footX, footY - 1, (rHip + rAnkle) * 0.5, rAnkle, 1);

      if (lifted) {
        // 공중에 들어올린 뒷발: 상단 접힘선(S) + 선명한 발바닥(P)으로 몸통과 확실히 구분!
        maskStamp(mask, Math.round(footX - 3), Math.round(footY - 2), [
          '.SSSS.',
          'YYPPYY',
          'YPPPP.',
          '.#PP..',
        ], side > 0);
      } else if (stretched) {
        // 발차기 뻗은 뒷다리: 힘차게 땅을 미는 두툼한 종아리 + 발끝
        maskStamp(mask, Math.round(footX - 2), Math.round(footY - 2), [
          'YYYYY',
          'YYSSY',
          '.PPP.',
        ], side > 0);
      } else {
        // 접지 발: 바닥선에 평평하게 붙고 바깥으로 살짝 뾰족한 피카츄 발
        const pat = isHigh ? [
          '.YYYY.',
          'YYYYYY',
          'YSSSSY',
        ] : [
          '..YYYY.',
          '.YYYYYY',
          'YYSSSSY',
        ];
        maskStamp(mask, Math.round(footX - (side < 0 ? 4 : 2)), Math.round(footY - 2), pat, side > 0);
      }
    }

  renderLimbMask(cell, mask, {
    shadeBias: lifted ? 0.12 : (tucked ? 0.18 : 0.02),
    topOutline: PAL.STRIPE,
    sideOutline: PAL.OUT_DK,
    bottomOutline: PAL.OUT_BLK,
    clipMaxY: floorY,
    skipOutlineAt: (x, y) => {
      if (!blendTop) return false;
      // 엉덩이/허벅지 상단 연결부는 외곽선을 생략해 몸통 노랑과 100% 자연스럽게 융합!
      return y <= hipY + 1 && Math.abs(x - hipX) <= 3.5;
    },
  });
}

/**
 * 네 발 옆걸음 / 백스텝용 앞다리+앞발 그리기 (짧고 통통한 피카츄 앞발)
 */
function drawQuadForeLeg(cell, shX, shY, pawX, pawY, opts = {}) {
  const {
    side = -1,
    lifted = false,
    pitch = '00',
    floorY = 80,
  } = opts;

  const mask = makeMask();
  const isTop = (pitch === 'p60');
  const isHigh = (pitch === 'p30');

  const rSh = isTop ? 2.4 : 2.2;
  const rPaw = 1.8;
  maskCapsule(mask, shX, shY, pawX, pawY - (isTop ? 0 : 1), rSh, rPaw, 1);

  if (isTop || isHigh) {
    const pat = lifted ? [
      '.HYY.',
      'YYPPY',
      '.PP..',
    ] : [
      '.HYYY.',
      'YYYYYY',
      '.YSSY.',
    ];
    maskStamp(mask, Math.round(pawX - 3), Math.round(pawY - 1), pat, side > 0);
  } else {
    const pat = lifted ? [
      '.YYY.',
      'YPPY.',
    ] : [
      '.YYYY.',
      'YSSSSY',
    ];
    maskStamp(mask, Math.round(pawX - 3), Math.round(pawY - 1), pat, side > 0);
  }

  renderLimbMask(cell, mask, {
    shadeBias: (pitch === '00' || pitch === 'm30') ? 0.22 : 0.0,
    topOutline: PAL.STRIPE,
    sideOutline: PAL.OUT_DK,
    bottomOutline: PAL.OUT_BLK,
    clipMaxY: floorY,
    skipOutlineAt: (x, y) => Math.hypot(x - shX, y - shY) <= 2.6,
  });
}

/**
 * 두 발 직립 방어 자세(`raise`, `guard`) 및 `back` 회복용 짧고 통통한 피카츄 양팔·양손!
 * - 만세/막대기 절대 금지! 몸통 양옆에 짧고 통통하게 붙어 앞으로 뻗어나가며,
 *   작은 양손 끝이 몸 양옆에 선명히 보이게!
 */
function drawGuardArm(cell, shX, shY, handX, handY, opts = {}) {
  const {
    side = -1,       // -1: 왼팔, +1: 오른팔
    openHand = true, // 방어 전개/유지 시 앞쪽으로 편 작은 손끝
    pitch = '00',
  } = opts;

  const mask = makeMask();

  // 어깨 -> 짧고 통통한 팔뚝 -> 손목
  const midX = (shX + handX) * 0.5;
  const midY = (shY + handY) * 0.5 + 0.5;
  const rSh = 2.5;
  const rMid = 2.2;
  const rWr = 1.9;

  maskCapsule(mask, shX, shY, midX, midY, rSh, rMid, 1);
  maskCapsule(mask, midX, midY, handX, handY, rMid, rWr, 1);

  // 작은 피카츄 손끝(앞쪽으로 뻗어 방어막을 미는 통통하고 귀여운 손!)
  if (openHand) {
    if (pitch === 'p60' || pitch === 'p30') {
      // 위에서 내려다볼 때: 앞쪽(-Y)을 향해 작게 뻗은 통통한 손끝
      const pat = [
        '.H.H.',
        'HYYYH',
        'YYYYY',
        '.YSS.',
      ];
      maskStamp(mask, Math.round(handX - 2), Math.round(handY - 2), pat, side > 0);
    } else if (pitch === 'm30') {
      // 로우앵글: 살짝 위쪽/앞쪽을 향한 작은 손바닥 + 아래 음영
      const pat = [
        '.HYY.',
        'HYYYY',
        'YYSSS',
        '.SSS.',
      ];
      maskStamp(mask, Math.round(handX - (side < 0 ? 3 : 1)), Math.round(handY - 2), pat, side > 0);
    } else {
      // 00 수평 정후면: 어깨 옆에서 앞으로 뻗어 작은 손끝(3가락 느낌)이 몸 양옆에 선명히 보임
      const pat = [
        '.HYY.',
        'HYYYY',
        'YYYSS',
        '.YSS.',
      ];
      maskStamp(mask, Math.round(handX - (side < 0 ? 3 : 1)), Math.round(handY - 2), pat, side > 0);
    }
  } else {
    // 준비/회복 단계의 몸 옆에 살짝 내린 작은 팔·손
    const pat = [
      '.YYY.',
      'YYYSS',
      '.YSS.',
    ];
    maskStamp(mask, Math.round(handX - 2), Math.round(handY - 1), pat, side > 0);
  }

  renderLimbMask(cell, mask, {
    shadeBias: pitch === 'm30' ? 0.12 : -0.05,
    topOutline: PAL.STRIPE,
    sideOutline: PAL.OUT_DK,
    bottomOutline: PAL.OUT_BLK,
    skipOutlineAt: (x, y) => Math.hypot(x - shX, y - shY) <= 2.6,
  });
}

/**
 * 두 발 직립 대기/걷기용 통통한 피카츄 발 그리기 (`raise`, `guard`, `back` 회복)
 * - 접지 발은 몸통 하단과 자연스럽게 이어지는 두툼하고 짧은 삼각 발 (원본 idle 비율!)
 * - 들린 발(lifted)/밀기 발(pushing)은 앞 레이어에서 발바닥 음영(P)이 선명히 보여 걷기가 직관적!
 */
function drawBipedFoot(cell, hipX, hipY, footX, footY, opts = {}) {
  const {
    side = -1,
    lifted = false,
    pushing = false,
    forward = false,
    pitch = '00',
    floorY = 80,
    blendTop = true,
  } = opts;

  const mask = makeMask();

  if (pitch === 'p60') {
    // 탑다운: 뒤로 찬 발은 엉덩이 아래로 통통하게 삐져나오고, 앞발은 몸통 아래 숨음
    if (forward) {
      maskStamp(mask, Math.round(footX - 1), Math.round(footY - 1), [
        'YYY',
        'SSS',
      ], side > 0);
    } else {
      maskCapsule(mask, hipX, hipY, footX, footY, 2.3, 1.9, 1);
      maskStamp(mask, Math.round(footX - 2), Math.round(footY - 1), lifted ? [
        '.YYY.',
        'YPPPY',
        '.PPP.',
      ] : [
        '.YYYY.',
        'YYYYYY',
        '.YSSY.',
      ], side > 0);
    }
  } else if (pitch === 'p30') {
    maskCapsule(mask, hipX, hipY, footX, footY - 1, 2.3, 1.8, 1);
    if (lifted) {
      maskStamp(mask, Math.round(footX - 2), Math.round(footY - 2), [
        '.SSS.',
        'YPPPY',
        '.PPP.',
      ], side > 0);
    } else if (pushing) {
      maskStamp(mask, Math.round(footX - 2), Math.round(footY - 2), [
        '.SSSS.',
        'YYPPPY',
        '.YPPY.',
      ], side > 0);
    } else if (forward) {
      maskStamp(mask, Math.round(footX - 2), Math.round(footY - 1), [
        '.YYYY.',
        'YSSSSY',
      ], side > 0);
    } else {
      maskStamp(mask, Math.round(footX - (side < 0 ? 3 : 2)), Math.round(footY - 1), [
        '.YYYY.',
        'YYSSSY',
      ], side > 0);
    }
  } else {
    // 00, m30: 원본 idle의 통통하고 짧은 피카츄 두 발 비율 완벽 유지!
    const rLeg = (pitch === 'm30') ? 2.8 : 2.7;
    maskCapsule(mask, hipX, hipY, footX, footY - 1, rLeg, 2.1, 1);
    if (lifted) {
      // 공중에 들어올린 발 — 상단 접힘선(S) + 선명한 발바닥(P)으로 몸통과 명확히 분리!
      maskStamp(mask, Math.round(footX - 3), Math.round(footY - 2), [
        '.SSSS.',
        'YYPPYY',
        'YPPPPY',
        '.#PP#.',
      ], side > 0);
    } else if (pushing) {
      // 뒤로 밀며 뒤꿈치가 살짝 들려 발바닥이 보임
      maskStamp(mask, Math.round(footX - 3), Math.round(footY - 2), [
        '.SSSS.',
        'YYPPYY',
        '.YPPY.',
      ], side > 0);
    } else if (forward) {
      // 앞으로 내디딘 발 (살짝 안쪽·작게 접지)
      maskStamp(mask, Math.round(footX - (side < 0 ? 3 : 2)), Math.round(footY - 1), [
        '.YYYY.',
        'YSSSSY',
      ], side > 0);
    } else {
      // 단단히 접지한 통통한 직립 발 (원본 idle0 발 형태 그대로!)
      const pat = (pitch === 'm30') ? [
        '..YYYY.',
        '.YYYYYY',
        'YYSSSSY',
      ] : [
        '..YYYY.',
        '.YYYYYY',
        'YYSSSSY',
      ];
      maskStamp(mask, Math.round(footX - (side < 0 ? 4 : 2)), Math.round(footY - 2), pat, side > 0);
    }
  }

  renderLimbMask(cell, mask, {
    shadeBias: lifted ? 0.14 : (pushing ? 0.12 : (forward ? 0.14 : 0.02)),
    topOutline: PAL.STRIPE,
    sideOutline: PAL.OUT_DK,
    bottomOutline: PAL.OUT_BLK,
    clipMaxY: floorY,
    skipOutlineAt: (x, y) => {
      if (!blendTop) return false;
      return y <= hipY + 1 && Math.abs(x - hipX) <= 3.5;
    },
  });
}

// ---------------------------------------------------------------------------
// 고도별 정밀 해부 좌표 테이블
// ---------------------------------------------------------------------------

const ANATOMY = {
  '00': {
    cx: 72, floorY: 80,
    quadHipX: 8, quadHipY: 73,
    quadShX: 11, quadShY: 64, foreFloorY: 77,
    bipedHipX: 8, bipedHipY: 74,
    // 00: 오른손 끝이 꼬리(y=42..57) 바로 아래(y=59..64)로 좌우 대칭 100% 선명히 보이도록!
    bipedShX: 12, bipedShY: 61,
    armOutX: 6, armOutY: 1,
  },
  'm30': {
    cx: 72, floorY: 80,
    quadHipX: 8, quadHipY: 73,
    quadShX: 11, quadShY: 66, foreFloorY: 77,
    bipedHipX: 8, bipedHipY: 72,
    bipedShX: 12, bipedShY: 58,
    armOutX: 5, armOutY: -2,
  },
  'p30': {
    cx: 72, floorY: 80,
    quadHipX: 8, quadHipY: 73,
    quadShX: 11, quadShY: 61, foreFloorY: 67,
    bipedHipX: 7, bipedHipY: 74,
    bipedShX: 11, bipedShY: 59,
    armOutX: 5, armOutY: -3,
  },
  'p60': {
    cx: 72, floorY: 80,
    quadHipX: 8, quadHipY: 70,
    // p60 quad 중심 x=71.5..72 맞춰 좌우 앞발 완벽 대칭 노출!
    quadShX: 12, quadShY: 55, foreFloorY: 59,
    bipedHipX: 7, bipedHipY: 71,
    bipedShX: 11, bipedShY: 57,
    armOutX: 5, armOutY: -5,
  },
};

// ---------------------------------------------------------------------------
// 행 0: side — 네 발 오른쪽 옆걸음 한 주기 (8프레임)
// - 발을 벌리고 모으면서 접지한 발은 왼쪽으로 이동, 복귀하는 발은 들어올린다.
// - 왼쪽은 엔진이 순서 반전.
// ---------------------------------------------------------------------------

function renderSideRow(assets) {
  const { pitch } = assets;
  const a = ANATOMY[pitch];
  const frames = [];

  // 접지(lift=0) 중 X는 매 프레임 정확히 왼쪽(-X)으로 이동!
  // 복귀(lift>0) 중 발은 확실히 공중으로 들어올려 오른쪽(+X)으로 스윙!
  // (벌림 최대 폭 ~24px, 모임 최소 폭 ~9px — 피카츄 고유 비율에 맞춘 통통한 옆걸음!)
  const spec = [
    // f0: 모임에서 오른발 들기 시작, 왼발 접지 왼쪽 밀기 시작 (전 프레임 quadMid 유지로 귀 출렁임 방지)
    { bodyDx:  0, bodyDy:  0, quad: 'Mid', blX:  -6, blLift: 0, brX:  +5, brLift: 3, flX:  -9, flLift: 0, frX:  +9, frLift: 4 },
    // f1: 오른발 높이 들어 오른쪽 스윙, 왼발 접지 왼쪽(-2px)으로 이동
    { bodyDx: +1, bodyDy: -1, quad: 'Mid', blX:  -8, blLift: 0, brX:  +9, brLift: 5, flX: -12, flLift: 0, frX: +14, frLift: 5 },
    // f2: 오른발 오른쪽 최대로 뻗어 하강, 왼발 접지 왼쪽(-2px)으로 이동 (벌어짐!)
    { bodyDx: +1, bodyDy:  0, quad: 'Mid', blX: -10, blLift: 0, brX: +12, brLift: 2, flX: -14, flLift: 0, frX: +15, frLift: 2 },
    // f3: 최대 벌림! 오른발 오른쪽 최대 착지/접지, 왼발 왼쪽 끝 밀기 완료·들기 직전
    { bodyDx: +1, bodyDy: +1, quad: 'Mid', blX: -12, blLift: 1, brX: +12, brLift: 0, flX: -15, flLift: 2, frX: +15, frLift: 0 },
    // f4: 오른발 접지 상태로 왼쪽(-2px) 끌어당김, 왼발 공중 들어 오른쪽 복귀 스윙!
    { bodyDx:  0, bodyDy:  0, quad: 'Mid', blX: -10, blLift: 4, brX: +10, brLift: 0, flX: -13, flLift: 5, frX: +13, frLift: 0 },
    // f5: 오른발 접지 왼쪽(-2px) 이동, 왼발 높이 들어 중앙으로 모아짐
    { bodyDx: -1, bodyDy: -1, quad: 'Mid', blX:  -7, blLift: 5, brX:  +8, brLift: 0, flX: -11, flLift: 4, frX: +11, frLift: 0 },
    // f6: 최대 모임! 오른발 접지 왼쪽(-2px) 이동, 왼발 안쪽 착지 하강
    { bodyDx: -1, bodyDy:  0, quad: 'Mid', blX:  -5, blLift: 2, brX:  +6, brLift: 0, flX:  -9, flLift: 2, frX:  +9, frLift: 0 },
    // f7: 왼발 안쪽 착지/접지, 오른발 접지 끝(-2px)·들기 직전 -> f0으로 완벽 루프!
    { bodyDx:  0, bodyDy: +1, quad: 'Mid', blX:  -5, blLift: 0, brX:  +4, brLift: 1, flX:  -8, flLift: 0, frX:  +8, frLift: 2 },
  ];

  const hindFloor = (pitch === 'p60') ? 78 : a.floorY;
  const foreFloor = a.foreFloorY;
  const liftScale = (pitch === 'p60') ? 0.7 : (pitch === 'p30' ? 0.85 : 1.0);
  // p30/p60에서는 바닥선(80~81) 초과 방지를 위해 bodyDy 상한을 0으로 제한
  const clampBodyDy = (dy) => (pitch === 'p30' || pitch === 'p60') ? Math.min(0, dy) : dy;

  for (let f = 0; f < 8; f++) {
    const s = spec[f];
    const cell = makeCell();
    const bdy = clampBodyDy(s.bodyDy);
    const cx = a.cx + s.bodyDx;
    const bodyBase = assets['quad' + s.quad];
    const tailBase = assets['quadTail' + s.quad];

    // 1) 앞다리 레이어 (몸통 뒤/양옆 바깥)
    drawQuadForeLeg(
      cell,
      cx - a.quadShX, a.quadShY + bdy,
      a.cx + s.flX, foreFloor - Math.round(s.flLift * liftScale),
      { side: -1, lifted: s.flLift >= 2, pitch, floorY: a.floorY }
    );
    drawQuadForeLeg(
      cell,
      cx + a.quadShX, a.quadShY + bdy,
      a.cx + s.frX, foreFloor - Math.round(s.frLift * liftScale),
      { side: +1, lifted: s.frLift >= 2, pitch, floorY: a.floorY }
    );

    // 2) 접지 뒷다리는 몸통 아래에 먼저 깔아 자연스럽게 연결
    if (s.blLift < 2) {
      drawQuadHindLeg(
        cell,
        cx - a.quadHipX, a.quadHipY + bdy,
        a.cx + s.blX, hindFloor - Math.round(s.blLift * liftScale),
        { side: -1, lifted: false, pitch, floorY: a.floorY }
      );
    }
    if (s.brLift < 2) {
      drawQuadHindLeg(
        cell,
        cx + a.quadHipX, a.quadHipY + bdy,
        a.cx + s.brX, hindFloor - Math.round(s.brLift * liftScale),
        { side: +1, lifted: false, pitch, floorY: a.floorY }
      );
    }

    // 3) 1:1 원본 네 발 몸통·머리·귀 블릿
    blitCell(cell, bodyBase, s.bodyDx, bdy);

    // 4) 공중에 들어올린 뒷발은 앞(카메라 쪽) 레이어에 그려 사라지지 않고 발바닥까지 선명히!
    if (s.blLift >= 2) {
      drawQuadHindLeg(
        cell,
        cx - a.quadHipX, a.quadHipY + bdy,
        a.cx + s.blX, hindFloor - Math.round(s.blLift * liftScale),
        { side: -1, lifted: true, pitch, floorY: a.floorY, blendTop: true }
      );
    }
    if (s.brLift >= 2) {
      drawQuadHindLeg(
        cell,
        cx + a.quadHipX, a.quadHipY + bdy,
        a.cx + s.brX, hindFloor - Math.round(s.brLift * liftScale),
        { side: +1, lifted: true, pitch, floorY: a.floorY, blendTop: true }
      );
    }

    // 5) 최전면 꼬리 오버레이 (등 중앙 꼬리가 다리에 가리지 않게 100% 보호)
    blitCell(cell, tailBase, s.bodyDx, bdy);

    frames.push(cell);
  }
  return frames;
}

// ---------------------------------------------------------------------------
// 행 1: back — 카메라 쪽으로 물러나는 백스텝 (8프레임)
// 웅크림(0~1), 발차기(2), 체공(3~4), 착지(5), 회복(6~7)
// 실제 위치와 높이는 엔진 담당.
// ---------------------------------------------------------------------------

function renderBackRow(assets) {
  const { pitch } = assets;
  const a = ANATOMY[pitch];
  const frames = [];
  const isTop = (pitch === 'p60');
  const isHigh = (pitch === 'p30');
  const hindFloor = isTop ? 79 : a.floorY;
  // p30/p60은 꼬리가 y=80까지 내려오므로 웅크림 dy를 0으로 제어해 바닥선 준수
  const crouchDy1 = (isTop || isHigh) ? 0 : 1;
  const crouchDy2 = (isTop || isHigh) ? 0 : 2;

  for (let f = 0; f < 8; f++) {
    const cell = makeCell();

    if (f === 0) {
      // f0: 웅크림 시작 (Anticipation)
      const dy = crouchDy1;
      drawQuadForeLeg(cell, a.cx - a.quadShX, a.quadShY + dy, a.cx - 13, a.foreFloorY, { side: -1, pitch, floorY: a.floorY });
      drawQuadForeLeg(cell, a.cx + a.quadShX, a.quadShY + dy, a.cx + 13, a.foreFloorY, { side: +1, pitch, floorY: a.floorY });
      drawQuadHindLeg(cell, a.cx - a.quadHipX, a.quadHipY + dy, a.cx - 10, hindFloor, { side: -1, pitch, floorY: a.floorY });
      drawQuadHindLeg(cell, a.cx + a.quadHipX, a.quadHipY + dy, a.cx + 10, hindFloor, { side: +1, pitch, floorY: a.floorY });
      blitCell(cell, assets.quadMid, 0, dy);
      blitCell(cell, assets.quadTailMid, 0, dy);
    } else if (f === 1) {
      // f1: 깊은 웅크림 (Deep Crouch) — 낮고 넓게 버팀
      const dy = crouchDy2;
      drawQuadForeLeg(cell, a.cx - a.quadShX, a.quadShY + dy, a.cx - 15, a.foreFloorY + (isTop ? 1 : 0), { side: -1, pitch, floorY: a.floorY });
      drawQuadForeLeg(cell, a.cx + a.quadShX, a.quadShY + dy, a.cx + 15, a.foreFloorY + (isTop ? 1 : 0), { side: +1, pitch, floorY: a.floorY });
      drawQuadHindLeg(cell, a.cx - a.quadHipX, a.quadHipY + dy, a.cx - 12, hindFloor, { side: -1, pitch, floorY: a.floorY });
      drawQuadHindLeg(cell, a.cx + a.quadHipX, a.quadHipY + dy, a.cx + 12, hindFloor, { side: +1, pitch, floorY: a.floorY });
      blitCell(cell, assets.quadLow, 0, dy);
      blitCell(cell, assets.quadTailLow, 0, dy);
    } else if (f === 2) {
      // f2: 발차기 (Push-off Kick) — 통통하고 힘찬 뒷다리가 바닥선까지 길게 뻗어 차고, 앞발 이륙!
      const dy = -2;
      const foreLiftY = isTop ? a.foreFloorY - 5 : a.foreFloorY - 6;
      drawQuadForeLeg(cell, a.cx - a.quadShX, a.quadShY + dy, a.cx - 14, foreLiftY, { side: -1, lifted: true, pitch, floorY: a.floorY });
      drawQuadForeLeg(cell, a.cx + a.quadShX, a.quadShY + dy, a.cx + 14, foreLiftY, { side: +1, lifted: true, pitch, floorY: a.floorY });
      blitCell(cell, assets.quadUp, 0, dy);
      // 힘차게 뻗어 차는 뒷다리 두 개 (앞 레이어에서 엉덩이와 자연 융합!)
      drawQuadHindLeg(cell, a.cx - a.quadHipX, a.quadHipY + dy, a.cx - 9, a.floorY, { side: -1, stretched: true, pitch, floorY: a.floorY, blendTop: true });
      drawQuadHindLeg(cell, a.cx + a.quadHipX, a.quadHipY + dy, a.cx + 9, a.floorY, { side: +1, stretched: true, pitch, floorY: a.floorY, blendTop: true });
      blitCell(cell, assets.quadTailUp, 0, dy);
    } else if (f === 3) {
      // f3: 체공 1 (Airborne Peak) — 네 발 모두 확실히 공중! 접힌 두 뒷발(발바닥 보임!)이 앞 레이어에 선명!
      const dy = -4;
      const foreAirY = isTop ? a.foreFloorY - 6 : a.foreFloorY - 7;
      const hindAirY = isTop ? 72 : 74;
      drawQuadForeLeg(cell, a.cx - a.quadShX, a.quadShY + dy, a.cx - 15, foreAirY, { side: -1, lifted: true, pitch, floorY: a.floorY });
      drawQuadForeLeg(cell, a.cx + a.quadShX, a.quadShY + dy, a.cx + 15, foreAirY, { side: +1, lifted: true, pitch, floorY: a.floorY });
      blitCell(cell, assets.quadMid, 0, dy);
      drawQuadHindLeg(cell, a.cx - a.quadHipX, a.quadHipY + dy, a.cx - 8, hindAirY, { side: -1, tucked: true, pitch, floorY: a.floorY, blendTop: false });
      drawQuadHindLeg(cell, a.cx + a.quadHipX, a.quadHipY + dy, a.cx + 8, hindAirY, { side: +1, tucked: true, pitch, floorY: a.floorY, blendTop: false });
      blitCell(cell, assets.quadTailMid, 0, dy);
    } else if (f === 4) {
      // f4: 체공 2 (Airborne Descent) — 착지 준비로 뒷발을 아래 바깥으로 뻗어 내림(바닥선 위 4px!)
      const dy = -2;
      const foreDescY = isTop ? a.foreFloorY - 3 : a.foreFloorY - 4;
      const hindDescY = isTop ? 75 : 76;
      drawQuadForeLeg(cell, a.cx - a.quadShX, a.quadShY + dy, a.cx - 14, foreDescY, { side: -1, lifted: true, pitch, floorY: a.floorY });
      drawQuadForeLeg(cell, a.cx + a.quadShX, a.quadShY + dy, a.cx + 14, foreDescY, { side: +1, lifted: true, pitch, floorY: a.floorY });
      blitCell(cell, assets.quadUp, 0, dy);
      drawQuadHindLeg(cell, a.cx - a.quadHipX, a.quadHipY + dy, a.cx - 10, hindDescY, { side: -1, lifted: true, pitch, floorY: a.floorY, blendTop: true });
      drawQuadHindLeg(cell, a.cx + a.quadHipX, a.quadHipY + dy, a.cx + 10, hindDescY, { side: +1, lifted: true, pitch, floorY: a.floorY, blendTop: true });
      blitCell(cell, assets.quadTailUp, 0, dy);
    } else if (f === 5) {
      // f5: 착지 충격 (Landing Impact) — 바닥선에 넓게 착지하며 충격 흡수!
      const dy = crouchDy2;
      drawQuadForeLeg(cell, a.cx - a.quadShX, a.quadShY + dy, a.cx - 15, a.foreFloorY + (isTop ? 1 : 0), { side: -1, pitch, floorY: a.floorY });
      drawQuadForeLeg(cell, a.cx + a.quadShX, a.quadShY + dy, a.cx + 15, a.foreFloorY + (isTop ? 1 : 0), { side: +1, pitch, floorY: a.floorY });
      drawQuadHindLeg(cell, a.cx - a.quadHipX, a.quadHipY + dy, a.cx - 13, hindFloor, { side: -1, pitch, floorY: a.floorY });
      drawQuadHindLeg(cell, a.cx + a.quadHipX, a.quadHipY + dy, a.cx + 13, hindFloor, { side: +1, pitch, floorY: a.floorY });
      blitCell(cell, assets.quadLow, 0, dy);
      blitCell(cell, assets.quadTailLow, 0, dy);
    } else if (f === 6) {
      // f6: 회복 1 (Stand-up Recovery) — 두 발로 일어나는 중
      const dy = isTop ? 0 : 1;
      drawGuardArm(cell, a.cx - a.bipedShX, a.bipedShY + dy, a.cx - a.bipedShX - 3, a.bipedShY + dy + (isTop ? -1 : 3), { side: -1, openHand: false, pitch });
      drawGuardArm(cell, a.cx + a.bipedShX, a.bipedShY + dy, a.cx + a.bipedShX + 3, a.bipedShY + dy + (isTop ? -1 : 3), { side: +1, openHand: false, pitch });
      drawBipedFoot(cell, a.cx - a.bipedHipX, a.bipedHipY + dy, a.cx - 9, isTop ? 76 : a.floorY, { side: -1, pitch, floorY: a.floorY });
      drawBipedFoot(cell, a.cx + a.bipedHipX, a.bipedHipY + dy, a.cx + 9, isTop ? 76 : a.floorY, { side: +1, pitch, floorY: a.floorY });
      blitCell(cell, assets.biped, 0, dy);
      blitCell(cell, assets.bipedTail, 0, dy);
    } else {
      // f7: 회복 2 (Ready Stance) — 안정된 두 발 대기 자세 회복 완료
      const dy = 0;
      drawGuardArm(cell, a.cx - a.bipedShX, a.bipedShY + dy, a.cx - a.bipedShX - 2, a.bipedShY + dy + (isTop ? 0 : 4), { side: -1, openHand: false, pitch });
      drawGuardArm(cell, a.cx + a.bipedShX, a.bipedShY + dy, a.cx + a.bipedShX + 2, a.bipedShY + dy + (isTop ? 0 : 4), { side: +1, openHand: false, pitch });
      const recStance = (pitch === 'm30') ? 9 : 8;
      drawBipedFoot(cell, a.cx - a.bipedHipX, a.bipedHipY + dy, a.cx - recStance, isTop ? 75 : a.floorY, { side: -1, pitch, floorY: a.floorY });
      drawBipedFoot(cell, a.cx + a.bipedHipX, a.bipedHipY + dy, a.cx + recStance, isTop ? 75 : a.floorY, { side: +1, pitch, floorY: a.floorY });
      blitCell(cell, assets.bipedBreath, 0, dy);
      blitCell(cell, assets.bipedBreathTail, 0, dy);
    }

    frames.push(cell);
  }
  return frames;
}

// ---------------------------------------------------------------------------
// 행 2: raise — 두 발 대기 자세부터 양팔을 들어 앞쪽으로 뻗어 방어
// 0~3 전개, 4~7 유지 호흡. 양손 끝이 몸 양옆에 선명히 보이게!
// ---------------------------------------------------------------------------

function renderRaiseRow(assets) {
  const { pitch } = assets;
  const a = ANATOMY[pitch];
  const frames = [];
  const isTop = (pitch === 'p60');

  const spec = [
    // 0~3 전개:
    // f0: 대기 자세에서 방어 시작 — 작은 팔이 몸 양옆 아래에서 바깥으로 들리기 시작
    { dy: 0, stance: 8,  armX: 2, armY: (isTop ? -1 : 3), open: false, breath: false },
    // f1: 팔을 어깨 옆→앞으로 들어 올리는 중
    { dy: isTop ? 0 : 1, stance: 9, armX: 4, armY: (isTop ? -3 : (pitch === 'p30' ? -1 : 1)), open: true, breath: false },
    // f2: 최대 전개 오버슈트 — 양팔을 앞으로 뻗어 양손 끝이 몸 양옆에 가장 선명하게 돌출!
    { dy: 0, stance: 10, armX: a.armOutX + 1, armY: a.armOutY - 1, open: true, breath: false },
    // f3: 방어 자세 정착!
    { dy: isTop ? 0 : 1, stance: 10, armX: a.armOutX, armY: a.armOutY, open: true, breath: false },

    // 4~7 유지 호흡 루프 (guard 행과 상체·양팔 완벽 일관! 8/8 고유 프레임 보장!):
    // f4: 들숨 (상체 0, 양팔 살짝 앞으로 뻗어 호흡)
    { dy: 0, stance: 10, armX: a.armOutX, armY: a.armOutY - 1, open: true, breath: false },
    // f5: 들숨 유지
    { dy: 0, stance: 10, armX: a.armOutX, armY: a.armOutY, open: true, breath: true },
    // f6: 날숨 (상체 안정 하강 + 팔 1px 미세 수축 호흡)
    { dy: isTop ? 0 : 1, stance: 10, armX: a.armOutX - (isTop ? 1 : 0), armY: a.armOutY + (isTop ? 1 : 0), open: true, breath: true },
    // f7: 날숨 끝 -> f4 및 guard f0과 매끄럽게 연결!
    { dy: isTop ? 0 : 1, stance: 10, armX: a.armOutX, armY: a.armOutY + 1, open: true, breath: false },
  ];

  for (let f = 0; f < 8; f++) {
    const s = spec[f];
    const cell = makeCell();
    const body = s.breath ? assets.bipedBreath : assets.biped;
    const tail = s.breath ? assets.bipedBreathTail : assets.bipedTail;

    // 1) 앞쪽으로 뻗은 짧고 통통한 양팔 + 양손 끝 (몸 양옆에 선명히!)
    const shY = a.bipedShY + s.dy;
    drawGuardArm(cell, a.cx - a.bipedShX, shY, a.cx - a.bipedShX - s.armX, shY + s.armY, {
      side: -1, openHand: s.open, pitch,
    });
    drawGuardArm(cell, a.cx + a.bipedShX, shY, a.cx + a.bipedShX + s.armX, shY + s.armY, {
      side: +1, openHand: s.open, pitch,
    });

    // 2) 두 발 (바닥선에 단단히 접지)
    const footY = isTop ? 76 : a.floorY;
    drawBipedFoot(cell, a.cx - a.bipedHipX, a.bipedHipY + s.dy, a.cx - s.stance, footY, {
      side: -1, pitch, floorY: a.floorY,
    });
    drawBipedFoot(cell, a.cx + a.bipedHipX, a.bipedHipY + s.dy, a.cx + s.stance, footY, {
      side: +1, pitch, floorY: a.floorY,
    });

    // 3) 1:1 원본 직립 몸통·머리·귀
    blitCell(cell, body, 0, s.dy);

    // 4) 최전면 꼬리 레이어
    blitCell(cell, tail, 0, s.dy);

    frames.push(cell);
  }
  return frames;
}

// ---------------------------------------------------------------------------
// 행 3: guard — 양팔을 내밀고 두 발로 번갈아 걷는 한 주기 (8프레임)
// 방어 유지 자세(raise 4~7)와 상체·양팔 완벽 연결!
// ---------------------------------------------------------------------------

function renderGuardRow(assets) {
  const { pitch } = assets;
  const a = ANATOMY[pitch];
  const frames = [];
  const isTop = (pitch === 'p60');
  const isHigh = (pitch === 'p30');

  // 8프레임 두 발 교대 보행 주기:
  // 들린 발(lift)과 뒤로 찬 발(push)은 앞 레이어에 그려 발바닥이 뚜렷하게 보이게!
  const spec = [
    // f0: 왼발 접지, 오른발 뒤로 밀며 뒤꿈치 들림
    { dx: -1, dy:  0, lf: { x: -8, lift: 0, state: 'plant' }, rf: { x: +9, lift: 2, state: 'push'  }, breath: false },
    // f1: 왼발 지지, 오른발 공중 들기 (앞 레이어에서 발바닥 선명!)
    { dx: -1, dy: -1, lf: { x: -8, lift: 0, state: 'plant' }, rf: { x: +9, lift: 5, state: 'lift'  }, breath: false },
    // f2: 왼발 지지, 오른발 앞으로 내딛기 하강
    { dx:  0, dy:  0, lf: { x: -9, lift: 0, state: 'plant' }, rf: { x: +8, lift: 2, state: 'fwd'   }, breath: true },
    // f3: 양발 교차 착지 (오른발 앞 착지, 왼발 뒤 밀기 시작)
    { dx: +1, dy: isTop ? 0 : 1, lf: { x: -9, lift: 0, state: 'push'  }, rf: { x: +8, lift: 0, state: 'fwd'   }, breath: true, armDy: isTop ? 1 : 0 },
    // f4: 오른발 접지, 왼발 뒤로 밀며 뒤꿈치 들림 (f0 대칭)
    { dx: +1, dy:  0, lf: { x: -9, lift: 2, state: 'push'  }, rf: { x: +8, lift: 0, state: 'plant' }, breath: true },
    // f5: 오른발 지지, 왼발 공중 들기 (f1 대칭)
    { dx: +1, dy: -1, lf: { x: -9, lift: 5, state: 'lift'  }, rf: { x: +8, lift: 0, state: 'plant' }, breath: false },
    // f6: 오른발 지지, 왼발 앞으로 내딛기 하강 (f2 대칭)
    { dx:  0, dy:  0, lf: { x: -8, lift: 2, state: 'fwd'   }, rf: { x: +9, lift: 0, state: 'plant' }, breath: false },
    // f7: 양발 교차 착지 (왼발 앞 착지, 오른발 뒤 밀기 시작 — f3 대칭 -> f0 루프!)
    { dx: -1, dy: isTop ? 0 : 1, lf: { x: -8, lift: 0, state: 'fwd'   }, rf: { x: +9, lift: 0, state: 'push'  }, breath: false, armDy: isTop ? 1 : 0 },
  ];

  function computeFootY(fSpec) {
    if (isTop) {
      if (fSpec.state === 'push') return 79;
      if (fSpec.state === 'lift') return 77;
      if (fSpec.state === 'fwd')  return 72;
      return 75;
    }
    if (isHigh) {
      if (fSpec.state === 'push') return a.floorY;
      if (fSpec.state === 'lift') return a.floorY - 4;
      if (fSpec.state === 'fwd')  return a.floorY - 2;
      return a.floorY;
    }
    return a.floorY - fSpec.lift;
  }

  for (let f = 0; f < 8; f++) {
    const s = spec[f];
    const cell = makeCell();
    const cx = a.cx + s.dx;
    const body = s.breath ? assets.bipedBreath : assets.biped;
    const tail = s.breath ? assets.bipedBreathTail : assets.bipedTail;

    // 1) 방어 유지 자세 양팔 (raise 4~7과 완벽 연결!)
    const shY = a.bipedShY + s.dy + (s.armDy || 0);
    drawGuardArm(cell, cx - a.bipedShX, shY, cx - a.bipedShX - a.armOutX, shY + a.armOutY, {
      side: -1, openHand: true, pitch,
    });
    drawGuardArm(cell, cx + a.bipedShX, shY, cx + a.bipedShX + a.armOutX, shY + a.armOutY, {
      side: +1, openHand: true, pitch,
    });

    const lfY = computeFootY(s.lf);
    const rfY = computeFootY(s.rf);
    const lfFront = (s.lf.state === 'lift' || s.lf.state === 'push') && !isTop;
    const rfFront = (s.rf.state === 'lift' || s.rf.state === 'push') && !isTop;

    // 2) 접지/앞쪽 발은 몸통 뒤/하단 레이어
    if (!lfFront) {
      drawBipedFoot(cell, cx - a.bipedHipX, a.bipedHipY + s.dy, a.cx + s.lf.x, lfY, {
        side: -1,
        lifted: s.lf.state === 'lift',
        pushing: s.lf.state === 'push',
        forward: s.lf.state === 'fwd',
        pitch,
        floorY: a.floorY,
      });
    }
    if (!rfFront) {
      drawBipedFoot(cell, cx + a.bipedHipX, a.bipedHipY + s.dy, a.cx + s.rf.x, rfY, {
        side: +1,
        lifted: s.rf.state === 'lift',
        pushing: s.rf.state === 'push',
        forward: s.rf.state === 'fwd',
        pitch,
        floorY: a.floorY,
      });
    }

    // 3) 1:1 원본 직립 몸통·머리·귀
    blitCell(cell, body, s.dx, s.dy);

    // 4) 뒤로 차거나 공중에 들린 발은 앞(카메라 쪽) 레이어에 발바닥 선명히 표시!
    if (lfFront) {
      drawBipedFoot(cell, cx - a.bipedHipX, a.bipedHipY + s.dy, a.cx + s.lf.x, lfY, {
        side: -1,
        lifted: s.lf.state === 'lift',
        pushing: s.lf.state === 'push',
        forward: false,
        pitch,
        floorY: a.floorY,
        blendTop: true,
      });
    }
    if (rfFront) {
      drawBipedFoot(cell, cx + a.bipedHipX, a.bipedHipY + s.dy, a.cx + s.rf.x, rfY, {
        side: +1,
        lifted: s.rf.state === 'lift',
        pushing: s.rf.state === 'push',
        forward: false,
        pitch,
        floorY: a.floorY,
        blendTop: true,
      });
    }

    // 5) 최전면 꼬리 레이어
    blitCell(cell, tail, s.dx, s.dy);

    frames.push(cell);
  }
  return frames;
}

// ---------------------------------------------------------------------------
// 시트 조립 & 엄격한 팔레트/투명도/단순복사/규격 자동 검증
// ---------------------------------------------------------------------------

function collectRefData(pitch) {
  const spec = REF_SPECS[pitch];
  const palette = new Set();
  const refHashes = new Set();
  for (const key of ['idle', 'run', 'charge']) {
    const png = readPng(spec[key].file);
    for (let f = 0; f < spec[key].count; f++) {
      const cell = extractRefFrame(png, spec[key].count, f);
      let hash = 2166136261;
      for (let i = 0; i < cell.length; i += 4) {
        const a = cell[i + 3];
        if (a > 0) {
          palette.add(`${cell[i]},${cell[i + 1]},${cell[i + 2]},${a}`);
        }
        hash ^= cell[i]; hash = Math.imul(hash, 16777619);
        hash ^= cell[i + 1]; hash = Math.imul(hash, 16777619);
        hash ^= cell[i + 2]; hash = Math.imul(hash, 16777619);
        hash ^= a; hash = Math.imul(hash, 16777619);
      }
      refHashes.add(hash >>> 0);
    }
  }
  return { palette, refHashes };
}

function hashCell(cell) {
  let hash = 2166136261;
  for (let i = 0; i < cell.length; i++) {
    hash ^= cell[i];
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function generatePitchSheet(pitch) {
  const assets = buildPitchAssets(pitch);
  const rows = [
    renderSideRow(assets),
    renderBackRow(assets),
    renderRaiseRow(assets),
    renderGuardRow(assets),
  ];

  const outPng = new PNG({ width: OUT_W, height: OUT_H });
  outPng.data.fill(0); // 완전 투명 RGBA 초기화 (배경 잔상 0)

  const { palette: refPal, refHashes } = collectRefData(pitch);
  let badPalettePx = 0;
  let semiAlphaPx = 0;
  let reusedRefFrames = 0;
  const rowStats = [];

  for (let r = 0; r < OUT_ROWS; r++) {
    let minMaxY = 999, maxMaxY = -1;
    const rowHashes = new Set();
    for (let c = 0; c < OUT_COLS; c++) {
      const cell = rows[r][c];
      const h = hashCell(cell);
      if (refHashes.has(h)) reusedRefFrames++;
      rowHashes.add(h);

      let cellMaxY = -1;
      for (let y = 0; y < CELL_H; y++) {
        for (let x = 0; x < CELL_W; x++) {
          const si = (y * CELL_W + x) * 4;
          const a = cell[si + 3];
          if (a === 0) continue;
          if (a !== 255) semiAlphaPx++;
          const key = `${cell[si]},${cell[si + 1]},${cell[si + 2]},${a}`;
          if (!refPal.has(key)) badPalettePx++;
          if (y > cellMaxY) cellMaxY = y;

          const dx = c * CELL_W + x;
          const dy = r * CELL_H + y;
          const di = (dy * OUT_W + dx) * 4;
          outPng.data[di]     = cell[si];
          outPng.data[di + 1] = cell[si + 1];
          outPng.data[di + 2] = cell[si + 2];
          outPng.data[di + 3] = a;
        }
      }
      if (cellMaxY < minMaxY) minMaxY = cellMaxY;
      if (cellMaxY > maxMaxY) maxMaxY = cellMaxY;
    }
    rowStats.push(`${['side', 'back', 'raise', 'guard'][r]}(maxY:${minMaxY}..${maxMaxY},uniq:${rowHashes.size}/8)`);
  }

  const outPath = path.join(ROOT, REF_SPECS[pitch].out);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, PNG.sync.write(outPng));

  console.log(`[${pitch}] ${REF_SPECS[pitch].out} (${OUT_W}x${OUT_H}) | badPal=${badPalettePx}, semiA=${semiAlphaPx}, reusedRef=${reusedRefFrames} | ${rowStats.join(', ')}`);
  if (badPalettePx > 0 || semiAlphaPx > 0 || reusedRefFrames > 0) {
    throw new Error(`Validation failed in ${pitch}: badPal=${badPalettePx}, semiA=${semiAlphaPx}, reusedRef=${reusedRefFrames}`);
  }
}

function main() {
  for (const pitch of ['00', 'm30', 'p30', 'p60']) {
    generatePitchSheet(pitch);
  }
  console.log('All 4 classic pose sheets generated and verified cleanly.');
}

main();
