#!/usr/bin/env python3
"""
PoketSoul HD-2D 도트 스프라이트 후처리 파이프라인
=================================================
생성형 AI(ComfyUI Qwen-Image-Edit-2511 Multi-Angle LoRA 또는 생성형 스트립 이미지)로 만든
5개 기본 방향(S, SE, E, NE, N) 원화를 게임용 무손실 8방향 도트 스프라이트 시트로 변환합니다.

핵심 기능:
  1. 외곽 플러드필 + 몸통–꼬리 사이 갇힌 배경 포켓 자동 제거 (눈 하이라이트 보존)
  2. 서브픽셀 도트 격자 위상 복원 및 단일 프레임 클램핑 (믹셀·인접 프레임 간섭 제거)
  3. 17색 HD-2D 피카츄 마스터 팔레트 통일 (메도이드/다수결 샘플링)
  4. 발바닥 중심 X · 발바닥 기준선 Y 정밀 고정 (애니메이션 흔들림 0px)
  5. 외곽 고아 픽셀 제거 · 눈 하이라이트 1px 정규화 · 발바닥 외곽선 보정
  6. 5방향 -> 8방향 좌우 미러링 (S, SE, E, NE, N, NW, W, SW)
  7. 무손실 8-bit 인덱스 PNG 출력 (표준 64x64/80x64 + PoketSoul 144x104 + JSON + 4x 검수 시트 + GIF)

필요 패키지:
  pip install pillow

사용 예시:
  # 1) 5개 방향의 4프레임 가로 스트립(S.jpg, SE.jpg, E.jpg, NE.jpg, N.jpg) 폴더 변환
  python tools/pixelize_sprites.py --mode strip --input-dir raw/idle_p30 --cols 4 --name pikachu_idle_p30 --out-dir sprites --poketsoul --preview --gif

  # 2) ComfyUI Qwen Multi-Angle 단컷 출력(S_0.png..S_3.png, SE_0.png..N_3.png) 변환
  python tools/pixelize_sprites.py --mode frames --input-dir raw/comfy_idle_m30 --cols 4 --name pikachu_idle_m30 --out-dir sprites --poketsoul --preview

  # 3) 방향별 5x2(10프레임) 네 발 질주 그리드 변환 (셀 크기 80x64)
  python tools/pixelize_sprites.py --mode strip --input-dir raw/run_00 --cols 5 --grid-rows 2 --cell-width 80 --cell-height 64 --target-height 44 --name pikachu_run_00 --out-dir sprites --poketsoul --preview
"""

from __future__ import annotations

import argparse
import json
import math
import os
import struct
import zlib
from collections import Counter, deque
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

from PIL import Image, ImageDraw

# 17색 HD-2D 피카츄 마스터 팔레트 (참고 원화 및 PoketSoul Idle 기준)
PALETTE: List[Tuple[int, int, int]] = [
    (26, 17, 15),     # 0: 깊은 에스프레소 외곽선 / 동공
    (56, 30, 20),     # 1: 따뜻한 암갈색 내부 외곽선 / 발바닥선
    (92, 48, 22),     # 2: 갈색 중간선 / 주름 음영
    (52, 46, 52),     # 3: 귀 끝 차콜 하이라이트
    (255, 253, 242),  # 4: 눈 하이라이트 전용 웜화이트
    (255, 245, 162),  # 5: 정수리 / 꼬리 상단 밝은 크림 하이라이트
    (255, 232, 92),   # 6: 밝은 노랑 하이라이트
    (255, 211, 44),   # 7: 메인 피카츄 골든 옐로우
    (246, 180, 32),   # 8: 중간 골드 그림자
    (228, 138, 24),   # 9: 따뜻한 앰버-오렌지 하부 음영
    (186, 94, 20),    # 10: 깊은 황토색 코어 음영
    (138, 74, 28),    # 11: 밝은 밤색
    (106, 50, 18),    # 12: 등 줄무늬 / 꼬리 뿌리 밤색
    (74, 33, 14),     # 13: 등 줄무늬 어두운 그림자
    (250, 96, 72),    # 14: 볼 하이라이트 코랄 레드
    (224, 46, 32),    # 15: 볼 메인 크림슨 레드
    (166, 26, 22),    # 16: 볼 깊은 음영 레드
]

WHITE_IDX = 4
DARK_INDICES = {0, 1, 3}
CANONICAL_DIRS = ("S", "SE", "E", "NE", "N")
ALL_DIRS_ORDER = ("S", "SE", "E", "NE", "N", "NW", "W", "SW")
EYES_VISIBLE_DIRS = {"S", "SE", "E"}
IMAGE_EXTS = (".png", ".jpg", ".jpeg", ".webp")


def rgb_dist2(a: Tuple[int, int, int], b: Tuple[int, int, int]) -> float:
    """인간 시각 가중치 기반 RGB 거리 제곱."""
    dr = a[0] - b[0]
    dg = a[1] - b[1]
    db = a[2] - b[2]
    rmean = (a[0] + b[0]) * 0.5
    return (2.0 + rmean / 256.0) * dr * dr + 4.0 * dg * dg + (2.0 + (255.0 - rmean) / 256.0) * db * db


def nearest_palette_idx(rgb: Tuple[int, int, int], allow_white: bool = True) -> int:
    best_i = 0
    best_d = 1e18
    for i, p in enumerate(PALETTE):
        if not allow_white and i == WHITE_IDX:
            continue
        d = rgb_dist2(rgb, p)
        if d < best_d:
            best_d = d
            best_i = i
    return best_i


def detect_corner_bg(im_rgb: Image.Image) -> Tuple[int, int, int]:
    """네 모서리 픽셀의 중앙값으로 배경색을 자동 추정한다."""
    w, h = im_rgb.size
    px = im_rgb.load()
    samples = [
        px[x, y]
        for x in (0, 1, w - 2, w - 1)
        for y in (0, 1, h - 2, h - 1)
        if 0 <= x < w and 0 <= y < h
    ]
    r = sorted(c[0] for c in samples)[len(samples) // 2]
    g = sorted(c[1] for c in samples)[len(samples) // 2]
    b = sorted(c[2] for c in samples)[len(samples) // 2]
    return (r, g, b)


def make_bg_predicate(bg_rgb: Tuple[int, int, int], tol: int = 34):
    br, bg_g, bb = bg_rgb
    is_white_bg = min(br, bg_g, bb) > 235

    def is_bg(rgb: Tuple[int, int, int]) -> bool:
        r, g, b = rgb
        if is_white_bg:
            mn, mx = min(r, g, b), max(r, g, b)
            return mn > 224 and (mx - mn) < 26
        return abs(r - br) <= tol and abs(g - bg_g) <= tol and abs(b - bb) <= tol

    return is_bg


def peel_halo(im_rgb: Image.Image, bg: List[List[bool]], bg_rgb: Tuple[int, int, int], iterations: int = 2) -> None:
    """외곽선 바깥쪽 JPEG/안티앨리어싱 밝은 회색 헤일로 픽셀을 벗겨낸다."""
    w, h = im_rgb.size
    px = im_rgb.load()
    is_light_bg = (0.299 * bg_rgb[0] + 0.587 * bg_rgb[1] + 0.114 * bg_rgb[2]) > 200
    for _ in range(iterations):
        to_bg: List[Tuple[int, int]] = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                if bg[y][x]:
                    continue
                if bg[y - 1][x] or bg[y + 1][x] or bg[y][x - 1] or bg[y][x + 1]:
                    r, g, b = px[x, y]
                    lum = 0.299 * r + 0.587 * g + 0.114 * b
                    sat = max(r, g, b) - min(r, g, b)
                    if is_light_bg:
                        if lum > 175 and sat < 48:
                            to_bg.append((x, y))
                    else:
                        if rgb_dist2((r, g, b), bg_rgb) < 4200 and lum > 90:
                            to_bg.append((x, y))
        for x, y in to_bg:
            bg[y][x] = True


def remove_background_smart(
    im_rgb: Image.Image,
    bg_tol: int = 34,
    eye_preserve: bool = True,
) -> Tuple[List[List[bool]], int]:
    """외곽 플러드필 + 몸통/꼬리 사이 갇힌 배경 포켓 제거 (눈 하이라이트 보존)."""
    w, h = im_rgb.size
    px = im_rgb.load()
    bg_rgb = detect_corner_bg(im_rgb)
    is_bg = make_bg_predicate(bg_rgb, tol=bg_tol)

    bg = [[False] * w for _ in range(h)]
    q: deque[Tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_bg(px[x, y]) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if is_bg(px[x, y]) and not bg[y][x]:
                bg[y][x] = True
                q.append((x, y))
    while q:
        x, y = q.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx] and is_bg(px[nx, ny]):
                bg[ny][nx] = True
                q.append((nx, ny))

    # 내부 갇힌 배경 포켓 제거 (예: 번개 꼬리와 몸통 사이 삼각형 틈)
    vis = [[False] * w for _ in range(h)]
    removed_pockets = 0
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            if not bg[y][x] and not vis[y][x] and is_bg(px[x, y]):
                comp: List[Tuple[int, int]] = []
                border_lums: List[float] = []
                cq: deque[Tuple[int, int]] = deque([(x, y)])
                vis[y][x] = True
                while cq:
                    cx, cy = cq.popleft()
                    comp.append((cx, cy))
                    for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                        if 0 <= nx < w and 0 <= ny < h:
                            if not bg[ny][nx] and not vis[ny][nx] and is_bg(px[nx, ny]):
                                vis[ny][nx] = True
                                cq.append((nx, ny))
                            elif not is_bg(px[nx, ny]) and not bg[ny][nx]:
                                r, g, b = px[nx, ny]
                                border_lums.append(0.299 * r + 0.587 * g + 0.114 * b)
                area = len(comp)
                dark_ratio = sum(1 for l in border_lums if l < 95) / max(1, len(border_lums))
                # 눈 하이라이트는 작고 어두운 동공 픽셀에 둘러싸여 있음
                max_eye_area = max(85, int((w * h) / 11000))
                is_eye_shine = eye_preserve and area <= max_eye_area and dark_ratio >= 0.30
                if not is_eye_shine:
                    for cx, cy in comp:
                        bg[cy][cx] = True
                    removed_pockets += 1

    peel_halo(im_rgb, bg, bg_rgb, iterations=2)
    return bg, removed_pockets


def segment_grid_boxes(
    im_rgb: Image.Image,
    bg: List[List[bool]],
    expected_cols: int,
    expected_rows: int = 1,
) -> List[Tuple[int, int, int, int]]:
    """가로 스트립 또는 (cols x rows) 그리드에서 각 프레임의 정확한 바운딩 박스를 추출한다."""
    w, h = im_rgb.size

    def find_segments(flags: Sequence[bool], min_span: int) -> List[Tuple[int, int]]:
        segs: List[Tuple[int, int]] = []
        in_s, st = False, 0
        for i, v in enumerate(flags):
            if v and not in_s:
                st, in_s = i, True
            elif not v and in_s:
                if i - st >= min_span:
                    segs.append((st, i))
                in_s = False
        if in_s and len(flags) - st >= min_span:
            segs.append((st, len(flags)))
        return segs

    if expected_rows == 1:
        row_bands = [(0, h)]
    else:
        row_has = [sum(1 for x in range(w) if not bg[y][x]) > 4 for y in range(h)]
        row_bands = find_segments(row_has, max(20, h // (expected_rows * 4)))
        if len(row_bands) != expected_rows:
            step_y = h // expected_rows
            row_bands = [(r * step_y, h if r == expected_rows - 1 else (r + 1) * step_y) for r in range(expected_rows)]

    boxes: List[Tuple[int, int, int, int]] = []
    for ry0, ry1 in row_bands:
        col_has = [sum(1 for y in range(ry0, ry1) if not bg[y][x]) > 3 for x in range(w)]
        col_segs = find_segments(col_has, max(20, w // (expected_cols * 5)))
        if len(col_segs) != expected_cols:
            step_x = w // expected_cols
            col_segs = [(c * step_x, w if c == expected_cols - 1 else (c + 1) * step_x) for c in range(expected_cols)]
        for x0, x1 in col_segs:
            y0, y1 = ry1, ry0
            tx0, tx1 = x1, x0
            for y in range(ry0, ry1):
                for x in range(x0, x1):
                    if not bg[y][x]:
                        if y < y0:
                            y0 = y
                        if y > y1:
                            y1 = y
                        if x < tx0:
                            tx0 = x
                        if x > tx1:
                            tx1 = x
            if tx0 < tx1 and y0 <= y1:
                boxes.append((tx0, y0, tx1 + 1, y1 + 1))
    return boxes


def find_single_bbox(bg: List[List[bool]]) -> Tuple[int, int, int, int]:
    h = len(bg)
    w = len(bg[0])
    x0, y0, x1, y1 = w, h, 0, 0
    for y in range(h):
        for x in range(w):
            if not bg[y][x]:
                if x < x0:
                    x0 = x
                if x > x1:
                    x1 = x
                if y < y0:
                    y0 = y
                if y > y1:
                    y1 = y
    if x1 < x0 or y1 < y0:
        raise ValueError("전경 픽셀을 찾을 수 없습니다. 배경색 허용치(--bg-tol)를 확인해 주세요.")
    return (x0, y0, x1 + 1, y1 + 1)


def find_foot_anchor(bg: List[List[bool]], box: Tuple[int, int, int, int]) -> Tuple[float, int]:
    """하단 8% 발 영역의 가로 중심과 최하단 Y를 계산해 꼬리 흔들림에 영향받지 않도록 한다."""
    x0, y0, x1, y1 = box
    h = y1 - y0
    band_top = max(y0, y1 - max(8, int(h * 0.08)))
    xs = [x for y in range(band_top, y1) for x in range(x0, x1) if not bg[y][x]]
    foot_cx = (min(xs) + max(xs)) * 0.5 if xs else (x0 + x1) * 0.5
    return foot_cx, y1


def estimate_optimal_phase(
    im_rgb: Image.Image,
    bg: List[List[bool]],
    box: Tuple[int, int, int, int],
    step: float,
) -> Tuple[float, float]:
    """각 논리 도트 셀 중앙의 색 변화량이 최소가 되는 서브픽셀 위상(ox, oy)을 탐색한다."""
    px = im_rgb.load()
    x0, y0, x1, y1 = box

    best_ox, best_sx = 0.0, 1e18
    for k in range(16):
        ox = step * k / 16.0
        intra, cnt = 0.0, 0
        gx0 = int(math.floor((x0 - ox) / step))
        gx1 = int(math.ceil((x1 - ox) / step))
        for y in range(y0 + 8, max(y0 + 9, y1 - 8), 4):
            for gx in range(gx0, gx1):
                ix = int(round(ox + (gx + 0.5) * step))
                if x0 + 2 <= ix <= x1 - 3 and not bg[y][ix]:
                    c1, c2 = px[ix - 1, y], px[ix + 1, y]
                    intra += abs(c1[0] - c2[0]) + abs(c1[1] - c2[1]) + abs(c1[2] - c2[2])
                    cnt += 1
        score = intra / max(1, cnt)
        if score < best_sx:
            best_sx, best_ox = score, ox

    best_oy, best_sy = 0.0, 1e18
    for k in range(16):
        oy = step * k / 16.0
        intra, cnt = 0.0, 0
        gy0 = int(math.floor((y0 - oy) / step))
        gy1 = int(math.ceil((y1 - oy) / step))
        for x in range(x0 + 8, max(x0 + 9, x1 - 8), 4):
            for gy in range(gy0, gy1):
                iy = int(round(oy + (gy + 0.5) * step))
                if y0 + 2 <= iy <= y1 - 3 and not bg[iy][x]:
                    c1, c2 = px[x, iy - 1], px[x, iy + 1]
                    intra += abs(c1[0] - c2[0]) + abs(c1[1] - c2[1]) + abs(c1[2] - c2[2])
                    cnt += 1
        score = intra / max(1, cnt)
        if score < best_sy:
            best_sy, best_oy = score, oy

    return best_ox, best_oy


def downsample_frame_to_cell(
    im_rgb: Image.Image,
    bg: List[List[bool]],
    box: Tuple[int, int, int, int],
    step: float,
    foot_cx: float,
    foot_y: int,
    target_foot_x: float,
    target_foot_y: int,
    cell_w: int = 64,
    cell_h: int = 64,
    allow_eyes: bool = True,
    pin_foot_y: bool = True,
) -> Image.Image:
    """단일 프레임 클램핑 + 위상 스냅 + 17색 팔레트 다수결 + 눈/발바닥/고아픽셀 보정."""
    px = im_rgb.load()
    x0, y0, x1, y1 = box
    box_h = max(1, y1 - y0)
    ox, oy = estimate_optimal_phase(im_rgb, bg, box, step)

    base_x = foot_cx - target_foot_x * step
    dx_phase = ((ox - base_x + 0.5 * step) % step) - 0.5 * step
    origin_x = base_x + dx_phase

    base_y = foot_y - target_foot_y * step
    dy_phase = ((oy - base_y + 0.5 * step) % step) - 0.5 * step
    origin_y = base_y + dy_phase

    grid = [[-1] * cell_w for _ in range(cell_h)]
    raw_fg: List[List[Optional[List[Tuple[int, int, int]]]]] = [[None] * cell_w for _ in range(cell_h)]

    for gy in range(cell_h):
        sy_start = origin_y + (gy + 0.22) * step
        sy_end = origin_y + (gy + 0.78) * step
        iy0 = max(y0, int(math.floor(sy_start)))
        iy1 = min(y1, int(math.ceil(sy_end)))
        if iy0 >= iy1:
            continue
        y_center = 0.5 * (sy_start + sy_end)
        in_eye_band = allow_eyes and (y0 + 0.28 * box_h <= y_center <= y0 + 0.58 * box_h)

        for gx in range(cell_w):
            sx_start = origin_x + (gx + 0.22) * step
            sx_end = origin_x + (gx + 0.78) * step
            ix0 = max(x0, int(math.floor(sx_start)))
            ix1 = min(x1, int(math.ceil(sx_end)))
            if ix0 >= ix1:
                continue

            nom_w = max(1, int(math.ceil(sx_end)) - int(math.floor(sx_start)))
            nom_h = max(1, int(math.ceil(sy_end)) - int(math.floor(sy_start)))
            total = nom_w * nom_h
            fg_colors = [px[sx, sy] for sy in range(iy0, iy1) for sx in range(ix0, ix1) if not bg[sy][sx]]

            if len(fg_colors) >= total * 0.45 and fg_colors:
                snapped = [nearest_palette_idx(c, allow_white=in_eye_band) for c in fg_colors]
                counts = Counter(snapped)
                if in_eye_band and WHITE_IDX in counts and counts[WHITE_IDX] >= max(2, len(snapped) * 0.22):
                    chosen = WHITE_IDX
                else:
                    chosen = counts.most_common(1)[0][0]
                grid[gy][gx] = chosen
                raw_fg[gy][gx] = fg_colors

    # 1) 외곽에 잘못 튄 흰색 픽셀 제거 (눈 내부 동공 인접 하이라이트만 허용)
    for gy in range(cell_h):
        for gx in range(cell_w):
            if grid[gy][gx] == WHITE_IDX:
                touches_bg = False
                dark_neighbors = 0
                for nx, ny in (
                    (gx - 1, gy), (gx + 1, gy), (gx, gy - 1), (gx, gy + 1),
                    (gx - 1, gy - 1), (gx + 1, gy - 1), (gx - 1, gy + 1), (gx + 1, gy + 1),
                ):
                    if not (0 <= nx < cell_w and 0 <= ny < cell_h) or grid[ny][nx] == -1:
                        touches_bg = True
                    elif grid[ny][nx] in DARK_INDICES:
                        dark_neighbors += 1
                if touches_bg or dark_neighbors < 1:
                    fg = raw_fg[gy][gx] or []
                    snapped = [nearest_palette_idx(c, allow_white=False) for c in fg]
                    grid[gy][gx] = Counter(snapped).most_common(1)[0][0] if snapped else 1

    # 2) 떨어진 미세 잡티 컴포넌트(<10px) 제거
    visited = [[False] * cell_w for _ in range(cell_h)]
    for y in range(cell_h):
        for x in range(cell_w):
            if grid[y][x] != -1 and not visited[y][x]:
                comp: List[Tuple[int, int]] = []
                q = deque([(x, y)])
                visited[y][x] = True
                while q:
                    cx, cy = q.popleft()
                    comp.append((cx, cy))
                    for nx, ny in (
                        (cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1),
                        (cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1), (cx + 1, cy + 1),
                    ):
                        if 0 <= nx < cell_w and 0 <= ny < cell_h and not visited[ny][nx] and grid[ny][nx] != -1:
                            visited[ny][nx] = True
                            q.append((nx, ny))
                if len(comp) < 10:
                    for cx, cy in comp:
                        grid[cy][cx] = -1

    # 3) 발바닥 최하단 밝은 헤일로 정리 및 암갈색 접지 외곽선 보장
    fg_ys = [y for y in range(cell_h) for x in range(cell_w) if grid[y][x] != -1]
    if fg_ys:
        max_y = max(fg_ys)
        bottom_xs = [x for x in range(cell_w) if grid[max_y][x] != -1]
        if len(bottom_xs) <= 4 and all(grid[max_y][x] in (4, 5, 6, 14) for x in bottom_xs):
            for x in bottom_xs:
                grid[max_y][x] = -1
            fg_ys = [y for y in range(cell_h) for x in range(cell_w) if grid[y][x] != -1]
            if fg_ys:
                max_y = max(fg_ys)
        for x in range(cell_w):
            if grid[max_y][x] in (4, 5, 6, 14) and max_y > 0 and grid[max_y - 1][x] in (0, 1, 2):
                grid[max_y][x] = -1
        for x in range(cell_w):
            if grid[max_y][x] in (4, 5, 6, 7, 8, 9, 10, 14):
                if max_y + 1 >= cell_h or grid[max_y + 1][x] == -1:
                    grid[max_y][x] = 1

    # 4) 눈 하이라이트를 1px 점으로 정규화 (프레임 간 2px 깜빡임 방지)
    white_coords = [(x, y) for y in range(cell_h) for x in range(cell_w) if grid[y][x] == WHITE_IDX]
    seen_w = set()
    for wx, wy in white_coords:
        if (wx, wy) in seen_w:
            continue
        wcomp: List[Tuple[int, int]] = []
        wq = deque([(wx, wy)])
        seen_w.add((wx, wy))
        while wq:
            cx, cy = wq.popleft()
            wcomp.append((cx, cy))
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if (nx, ny) not in seen_w and 0 <= nx < cell_w and 0 <= ny < cell_h and grid[ny][nx] == WHITE_IDX:
                    seen_w.add((nx, ny))
                    wq.append((nx, ny))
        if len(wcomp) > 1:
            wcomp.sort(key=lambda p: (p[1], p[0]))
            for cx, cy in wcomp[1:]:
                grid[cy][cx] = 0

    out = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
    opx = out.load()
    for y in range(cell_h):
        for x in range(cell_w):
            idx = grid[y][x]
            if idx != -1:
                c = PALETTE[idx]
                opx[x, y] = (c[0], c[1], c[2], 255)

    if pin_foot_y:
        bbox = out.getbbox()
        if bbox:
            shift_y = target_foot_y - bbox[3]
            if shift_y != 0:
                shifted = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
                shifted.paste(out, (0, shift_y))
                out = shifted

    return out


def save_lossless_indexed_png(im_rgba: Image.Image, out_path: Path) -> int:
    """RGBA 이미지를 17색+투명 무손실 8-bit 인덱스 PNG(PLTE+tRNS)로 저장한다."""
    im = im_rgba.convert("RGBA")
    w, h = im.size
    data = list(im.get_flattened_data()) if hasattr(im, "get_flattened_data") else list(im.getdata())
    color_to_idx: Dict[Tuple[int, int, int], int] = {}
    palette_rgb: List[Tuple[int, int, int]] = [(0, 0, 0)]
    indices = bytearray()
    for r, g, b, a in data:
        if a == 0:
            indices.append(0)
        else:
            rgb = (r, g, b)
            if rgb not in color_to_idx:
                color_to_idx[rgb] = len(palette_rgb)
                palette_rgb.append(rgb)
            indices.append(color_to_idx[rgb])
    if len(palette_rgb) > 256:
        raise ValueError(f"팔레트 색상이 256개를 초과했습니다: {len(palette_rgb)}")

    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw.extend(indices[y * w : (y + 1) * w])

    def chunk(ctype: bytes, cdata: bytes) -> bytes:
        return struct.pack(">I", len(cdata)) + ctype + cdata + struct.pack(">I", zlib.crc32(ctype + cdata) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 3, 0, 0, 0)
    plte = b"".join(bytes(c) for c in palette_rgb)
    trns = b"\x00"
    idat = zlib.compress(bytes(raw), 9)
    png_bytes = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"PLTE", plte) + chunk(b"tRNS", trns) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_bytes(png_bytes)
    return len(png_bytes)


def find_image_for_key(input_dir: Path, key: str) -> Path:
    """폴더 안에서 방향 키(S, SE, E, NE, N 또는 S_0 등)에 해당하는 이미지 파일을 찾는다."""
    for ext in IMAGE_EXTS:
        cand = input_dir / f"{key}{ext}"
        if cand.exists():
            return cand
    # 접두/접미어 허용 (예: 0_S.jpg, pikachu_idle_strip_0_s_12345.jpg)
    lower_key = key.lower()
    matches = sorted(
        p for p in input_dir.iterdir()
        if p.is_file() and p.suffix.lower() in IMAGE_EXTS
        and (p.stem.lower() == lower_key or p.stem.lower().endswith(f"_{lower_key}") or f"_{lower_key}_" in p.stem.lower())
    )
    if matches:
        return matches[0]
    raise FileNotFoundError(f"'{input_dir}'에서 '{key}' 이미지를 찾지 못했습니다.")


def default_foot_x(code: str, cell_w: int) -> float:
    """꼬리 방향을 고려한 방향별 기본 발바닥 가로 기준 위치."""
    mid = cell_w * 0.5
    if code == "S":
        return mid + 3.0
    if code in ("SE", "E", "NE"):
        return mid + 5.0
    if code == "N":
        return mid - 3.0
    return cell_w - (mid + 5.0)


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="생성형 피카츄 원화를 8방향 무손실 도트 스프라이트 시트로 변환")
    p.add_argument("--mode", choices=("strip", "frames"), default="strip", help="strip: 방향당 1장 스트립/그리드, frames: ComfyUI 단컷 프레임들(S_0.png 등)")
    p.add_argument("--input-dir", type=Path, help="입력 이미지 폴더 (S, SE, E, NE, N 자동 탐색)")
    p.add_argument("--S", type=Path, help="정면(S) 스트립 경로 (개별 지정 시)")
    p.add_argument("--SE", type=Path, help="앞대각(SE) 스트립 경로")
    p.add_argument("--E", type=Path, help="우측면(E) 스트립 경로")
    p.add_argument("--NE", type=Path, help="뒤대각(NE) 스트립 경로")
    p.add_argument("--N", type=Path, help="후면(N) 스트립 경로")
    p.add_argument("--cols", type=int, default=4, help="한 행의 프레임 수 (기본 4, 5x2 그리드면 5)")
    p.add_argument("--grid-rows", type=int, default=1, help="strip 모드에서 입력 이미지의 행 수 (기본 1, 5x2=10프레임이면 2)")
    p.add_argument("--cell-width", type=int, default=64, help="출력 표준 셀 가로 크기 (기본 64, 4족 질주는 80 권장)")
    p.add_argument("--cell-height", type=int, default=64, help="출력 표준 셀 세로 크기 (기본 64)")
    p.add_argument("--foot-y", type=int, default=60, help="셀 내부 발바닥 기준 Y (기본 60)")
    p.add_argument("--target-height", type=float, default=54.0, help="기준 포즈(F0) 목표 도트 키(px). --step 미지정 시 자동 비율 계산")
    p.add_argument("--step", type=float, default=None, help="고정 도트 격자 크기(px). 생략 시 target-height로 자동 계산")
    p.add_argument("--blink-frame", type=int, default=3, help="눈 감는 프레임 인덱스 (없으면 -1)")
    p.add_argument("--bg-tol", type=int, default=34, help="배경색 허용 오차")
    p.add_argument("--name", default="pikachu_idle_8dir", help="출력 파일 접두 이름")
    p.add_argument("--out-dir", type=Path, default=Path("sprites"), help="출력 디렉터리 (기본 sprites)")
    p.add_argument("--poketsoul", action="store_true", help="PoketSoul 규격(144x104 셀, 발바닥 72,97) 시트도 함께 생성")
    p.add_argument("--preview", action="store_true", help="4배 확대 검수용 체크보드 시트 생성")
    p.add_argument("--gif", action="store_true", help="8방향 동시 재생 GIF 생성")
    p.add_argument("--meta", action="store_true", help="JSON 메타데이터 함께 생성")
    return p.parse_args()


def main() -> None:
    args = parse_args()
    total_frames = args.cols * args.grid_rows
    cell_w, cell_h = args.cell_width, args.cell_height
    foot_y = args.foot_y

    rows_5: Dict[str, List[Image.Image]] = {}

    if args.mode == "strip":
        explicit = {d: getattr(args, d) for d in CANONICAL_DIRS}
        for d in CANONICAL_DIRS:
            src_path = explicit[d] if explicit[d] else find_image_for_key(args.input_dir, d)
            im = Image.open(src_path).convert("RGB")
            bg, pockets = remove_background_smart(im, bg_tol=args.bg_tol, eye_preserve=(d in EYES_VISIBLE_DIRS))
            boxes = segment_grid_boxes(im, bg, expected_cols=args.cols, expected_rows=args.grid_rows)
            if len(boxes) != total_frames:
                raise RuntimeError(f"{d} ({src_path.name}): 프레임 {total_frames}개 기대했으나 {len(boxes)}개 감지됨")
            f0_h = boxes[0][3] - boxes[0][1]
            step = args.step if args.step is not None else (f0_h / args.target_height)
            tfx = default_foot_x(d, cell_w)
            print(f"[{d}] {src_path.name} -> {len(boxes)} frames, pockets={pockets}, step={step:.2f}")
            frames: List[Image.Image] = []
            for fi, box in enumerate(boxes):
                fcx, fy = find_foot_anchor(bg, box)
                allow_eyes = (d in EYES_VISIBLE_DIRS) and (fi != args.blink_frame)
                cel = downsample_frame_to_cell(
                    im, bg, box, step, fcx, fy, tfx, foot_y,
                    cell_w=cell_w, cell_h=cell_h, allow_eyes=allow_eyes,
                )
                frames.append(cel)
            rows_5[d] = frames
    else:
        if not args.input_dir:
            raise ValueError("--mode frames 사용 시 --input-dir을 지정해야 합니다.")
        for d in CANONICAL_DIRS:
            frames = []
            ref_step: Optional[float] = args.step
            tfx = default_foot_x(d, cell_w)
            for fi in range(total_frames):
                key = d if total_frames == 1 else f"{d}_{fi}"
                src_path = find_image_for_key(args.input_dir, key)
                im = Image.open(src_path).convert("RGB")
                allow_eyes = (d in EYES_VISIBLE_DIRS) and (fi != args.blink_frame)
                bg, _ = remove_background_smart(im, bg_tol=args.bg_tol, eye_preserve=allow_eyes)
                box = find_single_bbox(bg)
                if ref_step is None:
                    ref_step = (box[3] - box[1]) / args.target_height
                fcx, fy = find_foot_anchor(bg, box)
                cel = downsample_frame_to_cell(
                    im, bg, box, ref_step, fcx, fy, tfx, foot_y,
                    cell_w=cell_w, cell_h=cell_h, allow_eyes=allow_eyes,
                )
                frames.append(cel)
            print(f"[{d}] {len(frames)} individual frames, step={ref_step:.2f}")
            rows_5[d] = frames

    def mirror(frames: List[Image.Image]) -> List[Image.Image]:
        return [f.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for f in frames]

    all_rows: List[Tuple[str, List[Image.Image]]] = [
        ("S",  rows_5["S"]),
        ("SE", rows_5["SE"]),
        ("E",  rows_5["E"]),
        ("NE", rows_5["NE"]),
        ("N",  rows_5["N"]),
        ("NW", mirror(rows_5["NE"])),
        ("W",  mirror(rows_5["E"])),
        ("SW", mirror(rows_5["SE"])),
    ]

    args.out_dir.mkdir(parents=True, exist_ok=True)

    # 1) 표준 셀 스프라이트 시트 저장
    sheet = Image.new("RGBA", (cell_w * total_frames, cell_h * 8), (0, 0, 0, 0))
    for r, (_, frames) in enumerate(all_rows):
        for c, cel in enumerate(frames):
            sheet.paste(cel, (c * cell_w, r * cell_h))
    std_path = args.out_dir / f"{args.name}_{cell_w}x{cell_h}.png"
    std_bytes = save_lossless_indexed_png(sheet, std_path)
    print(f"저장 완료: {std_path} ({sheet.size[0]}x{sheet.size[1]}, {std_bytes} bytes)")

    # 2) PoketSoul 규격(144x104, 발바닥 72,97) 시트 저장
    if args.poketsoul:
        ps_w, ps_h = 144, 104
        ps_sheet = Image.new("RGBA", (ps_w * total_frames, ps_h * 8), (0, 0, 0, 0))
        for r, (code, frames) in enumerate(all_rows):
            fx = int(round(default_foot_x(code, cell_w)))
            paste_x = 72 - fx
            paste_y = 97 - foot_y
            for c, cel in enumerate(frames):
                ps_sheet.paste(cel, (c * ps_w + paste_x, r * ps_h + paste_y))
        ps_path = args.out_dir / f"{args.name}_poketsoul.png"
        ps_bytes = save_lossless_indexed_png(ps_sheet, ps_path)
        print(f"저장 완료: {ps_path} ({ps_sheet.size[0]}x{ps_sheet.size[1]}, {ps_bytes} bytes)")

    # 3) 4x 확대 검수용 시트
    if args.preview:
        scale = 4
        ml, mt = 120, 36
        pw, ph = ml + cell_w * total_frames * scale, mt + cell_h * 8 * scale
        prev = Image.new("RGBA", (pw, ph), (26, 28, 36, 255))
        draw = ImageDraw.Draw(prev)
        tile = 16
        for y in range(mt, ph, tile):
            for x in range(ml, pw, tile):
                col = (44, 48, 60, 255) if ((x // tile + y // tile) % 2 == 0) else (36, 40, 50, 255)
                draw.rectangle([x, y, min(x + tile - 1, pw), min(y + tile - 1, ph)], fill=col)
        for c in range(total_frames):
            draw.text((ml + c * cell_w * scale + 12, 10), f"F{c}", fill=(230, 235, 245, 255))
        for r, (code, frames) in enumerate(all_rows):
            ry = mt + r * cell_h * scale
            draw.text((14, ry + cell_h * scale // 2 - 6), f"Row {r}: {code}", fill=(255, 220, 120, 255))
            draw.line([(ml, ry + foot_y * scale), (pw, ry + foot_y * scale)], fill=(90, 180, 130, 120), width=1)
            for c, cel in enumerate(frames):
                cx = ml + c * cell_w * scale
                prev.alpha_composite(cel.resize((cell_w * scale, cell_h * scale), Image.Resampling.NEAREST), (cx, ry))
                draw.rectangle([cx, ry, cx + cell_w * scale - 1, ry + cell_h * scale - 1], outline=(70, 76, 94, 150))
        prev_path = args.out_dir / f"{args.name}_preview4x.png"
        prev.save(prev_path)
        print(f"저장 완료: {prev_path}")

    # 4) 8방향 동시 애니메이션 GIF
    if args.gif:
        seq = [0, 1, 0, 2, 0, 1, 0, 2, 3] if total_frames == 4 else list(range(total_frames))
        durs = [175, 175, 175, 175, 175, 175, 175, 175, 130] if total_frames == 4 else [110] * total_frames
        g_scale = 3
        gw, gh = cell_w * 4 * g_scale, cell_h * 2 * g_scale
        gif_frames = []
        for fi in seq:
            fr = Image.new("RGBA", (gw, gh), (30, 34, 44, 255))
            d = ImageDraw.Draw(fr)
            for idx, (code, frames) in enumerate(all_rows):
                gx, gy = (idx % 4) * cell_w * g_scale, (idx // 4) * cell_h * g_scale
                fx = int(round(default_foot_x(code, cell_w)))
                sh_cx, sh_y = gx + fx * g_scale, gy + (foot_y - 1) * g_scale
                d.ellipse([sh_cx - 38, sh_y - 9, sh_cx + 38, sh_y + 9], fill=(18, 20, 28, 255))
                fr.alpha_composite(frames[fi].resize((cell_w * g_scale, cell_h * g_scale), Image.Resampling.NEAREST), (gx, gy))
                d.text((gx + 10, gy + 8), code, fill=(185, 195, 215, 255))
            gif_frames.append(fr.convert("RGB").quantize(colors=64, dither=Image.Dither.NONE))
        gif_path = args.out_dir / f"{args.name}_anim.gif"
        gif_frames[0].save(gif_path, save_all=True, append_images=gif_frames[1:], duration=durs, loop=0, disposal=2)
        print(f"저장 완료: {gif_path}")

    # 5) 메타데이터 JSON
    if args.meta:
        meta = {
            "name": args.name,
            "cellWidth": cell_w,
            "cellHeight": cell_h,
            "columns": total_frames,
            "rows": 8,
            "footBaselineY": foot_y,
            "directions": list(ALL_DIRS_ORDER),
            "paletteHex": [f"#{r:02x}{g:02x}{b:02x}" for r, g, b in PALETTE],
        }
        meta_path = args.out_dir / f"{args.name}.json"
        meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"저장 완료: {meta_path}")


if __name__ == "__main__":
    main()
