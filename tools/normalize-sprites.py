#!/usr/bin/env python3
"""
Deterministic 2D sprite consistency normalizer for PoketSoul (edition/2d).
Fixes across ALL motions, directions, and camera elevation angles:
  1. Pikachu (52 combat + 12 power sheets) -> locked to canonical idle.png
     palette, crisp 1px #18100c outer outline, and foot-anchored body scale.
  2. Normal Blastoise (12 attack families x 4 pitches = 48 sheets) -> locked
     to canonical look/atlas 1px #142030 outline and bright steel-blue / warm-brown /
     cream-belly ramp (eliminating the 2.5px chunky outline & darkening jump).
  3. Gigantamax Blastoise (4 pitches x 17 poses x 8 dirs = 544 cells) ->
     removes residual steel cannon needles, unifies purple-vs-blue skin & belly
     brightness across all 17 poses, peels chunky 3px outline down to crisp 1.5px
     #142030, and stabilizes per-direction/per-pose scale wobble around foot pivot.
"""
import os, sys, json, math
import numpy as np
from PIL import Image

# ---------------------------------------------------------------------------
# Shared pixel-art helpers
# ---------------------------------------------------------------------------

def erode4(mask):
    p = np.pad(mask, 1, mode='constant', constant_values=False)
    return p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]

def dilate4(mask):
    p = np.pad(mask, 1, mode='constant', constant_values=False)
    return p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]

def dilate8(mask):
    p = np.pad(mask, 1, mode='constant', constant_values=False)
    out = np.zeros_like(mask)
    for dy in range(3):
        for dx in range(3):
            out |= p[dy:dy+mask.shape[0], dx:dx+mask.shape[1]]
    return out

def nearest_palette_snap(rgb, palette):
    """Snap (N, 3) float32 RGB array to nearest color in (K, 3) palette with perceptual weights."""
    # Redmean-like perceptual weights (2, 4, 3) preserve hue accuracy cleanly
    diff = rgb[:, None, :] - palette[None, :, :]
    dist = 2.0 * diff[..., 0]**2 + 4.0 * diff[..., 1]**2 + 3.0 * diff[..., 2]**2
    idx = np.argmin(dist, axis=1)
    return palette[idx]

def scale_cell_foot_anchored(cell, scale, foot_margin=0):
    """Nearest-neighbor scale a single RGBA cell cleanly around its grounded foot center."""
    if abs(scale - 1.0) < 0.018:
        return cell
    h, w = cell.shape[:2]
    a = cell[..., 3] >= 128
    if a.sum() < 20:
        return cell
    ys, xs = np.where(a)
    y0, y1 = int(ys.min()), int(ys.max())
    x0, x1 = int(xs.min()), int(xs.max())
    bw, bh = x1 - x0 + 1, y1 - y0 + 1
    # Never let upward scaling push grounded bottom foot y1 downward!
    max_scale_y = max(1.0, (y1 - 2) / max(1, bh))
    if scale > max_scale_y:
        scale = max_scale_y
    if abs(scale - 1.0) < 0.015:
        return cell
    nw = max(4, int(round(bw * scale)))
    nh = min(y1 - 1, max(4, int(round(bh * scale))))
    crop = Image.fromarray(cell[y0:y1+1, x0:x1+1])
    resized = np.array(crop.resize((nw, nh), Image.NEAREST))
    out = np.zeros_like(cell)
    # Anchor exact horizontal center of mass and exact bottom foot row y1!
    cx_orig = float(xs.mean())
    r_a = resized[..., 3] >= 128
    if r_a.sum() < 10:
        return cell
    _, rxs = np.where(r_a)
    cx_new = float(rxs.mean())
    dx = int(round(cx_orig - cx_new))
    dy = y1 - (nh - 1)
    if dy < 1: dy = 1
    if dy + nh > y1 + 1: nh = y1 + 1 - dy; resized = resized[:nh]
    if dx < 1: dx = 1
    if dx + nw > w - 1: dx = w - 1 - nw
    sy0 = max(0, -dy); sx0 = max(0, -dx)
    sy1 = min(nh, y1 + 1 - dy); sx1 = min(nw, w - dx)
    out[dy+sy0:dy+sy1, dx+sx0:dx+sx1] = resized[sy0:sy1, sx0:sx1]
    return out

def fill_from_interior(cell, replace_mask, valid_src_mask):
    """Vectorized NumPy fill: replace pixels in replace_mask with nearest valid interior pixel color."""
    out = cell.copy()
    rem = replace_mask.copy()
    src = valid_src_mask.copy()
    H, W = rem.shape
    shifts = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    for _ in range(4):
        if not rem.any():
            break
        # Prefer first valid 4-neighbor, else 8-neighbor; accumulate average RGB of valid neighbors
        # and snap to actual valid neighbor closest to mean (preserves exact pixel-art colors cleanly!)
        sum_rgb = np.zeros((H, W, 3), dtype=np.float32)
        cnt = np.zeros((H, W), dtype=np.float32)
        for dy, dx in shifts:
            w_n = 2.0 if (dy == 0 or dx == 0) else 1.0
            sy0, sy1 = max(0, -dy), min(H, H - dy)
            sx0, sx1 = max(0, -dx), min(W, W - dx)
            dy0, dy1 = max(0, dy), min(H, H + dy)
            dx0, dx1 = max(0, dx), min(W, W + dx)
            m = src[sy0:sy1, sx0:sx1]
            if not m.any():
                continue
            sum_rgb[dy0:dy1, dx0:dx1] += out[sy0:sy1, sx0:sx1, :3] * (m[..., None] * w_n)
            cnt[dy0:dy1, dx0:dx1] += m * w_n
        hit = rem & (cnt > 0)
        if not hit.any():
            break
        mean_rgb = sum_rgb[hit] / cnt[hit, None]
        out[hit, :3] = np.clip(np.round(mean_rgb), 0, 255).astype(np.uint8)
        out[hit, 3] = 255
        rem[hit] = False
        src[hit] = True
    return out

# ---------------------------------------------------------------------------
# STAGE 1: PIKACHU NORMALIZATION (52 combat + 12 power sheets)
# ---------------------------------------------------------------------------

def extract_pikachu_canonical_palette():
    """Extract canonical crisp cel palette directly from idle.png + direct/run_00.png."""
    colors = {}
    for p in ["sprites/autosprite/idle.png", "sprites/autosprite/direct/run_00.png"]:
        arr = np.array(Image.open(p).convert("RGBA"))
        px = arr[arr[..., 3] >= 128, :3]
        uniq, cnt = np.unique(px.reshape(-1, 3), axis=0, return_counts=True)
        for u, c in zip(uniq, cnt):
            k = tuple(int(v) for v in u)
            colors[k] = colors.get(k, 0) + int(c)
    # Keep colors with >= 60 occurrences (exact canonical hand-crafted palette)
    pal = [k for k, c in sorted(colors.items(), key=lambda kv: -kv[1]) if c >= 60]
    # Ensure exact red cheek & pure white glint & crisp ink are present
    must = [(24, 16, 12), (252, 208, 44), (244, 180, 32), (228, 136, 24),
            (252, 232, 92), (252, 244, 160), (224, 60, 40), (192, 44, 32), (252, 248, 240)]
    for m in must:
        if all(sum((a-b)**2 for a, b in zip(m, x)) > 150 for x in pal):
            pal.append(m)
    return np.array(pal, dtype=np.float32)

def normalize_pikachu_cell(cell, pal, is_power=False, ref_sa=37.0):
    a = cell[..., 3] >= 128
    if a.sum() < 20:
        return cell
    out = cell.copy()
    out[~a] = 0
    out[a, 3] = 255
    rgb = out[a, :3].astype(np.float32)
    r, g, b = rgb[:, 0], rgb[:, 1], rgb[:, 2]

    if is_power:
        # Lift dull muddy orange-yellow fur in power1/2/3 to match canonical idle gold-yellow!
        fur = (r > 125) & (g > 90) & (b < 115) & ((r - g) < 82) & ((r - b) > 35)
        rgb[fur, 0] = np.clip(rgb[fur, 0] * 1.042 + 2.0, 0, 255)
        rgb[fur, 1] = np.clip(rgb[fur, 1] * 1.068 + 3.0, 0, 255)
        rgb[fur, 2] = np.clip(rgb[fur, 2] * 1.095 + 2.0, 0, 255)
        # Snap all opaque pixels strictly to canonical idle palette (kills blurry AA shades!)
        snapped = nearest_palette_snap(rgb, pal)
        out[a, :3] = snapped.astype(np.uint8)
    else:
        # Combat sheets: remove non-palette purple-grey (#342c34) & snap cleanly to canonical idle palette
        # First calm broad washed-out pale highlights (#fce85c -> #fcd02c) except small upper glints
        snapped = nearest_palette_snap(rgb, pal)
        out[a, :3] = snapped.astype(np.uint8)
        # Replace broad interior #fce85c patches (surrounded by 4+ yellow/light pixels) with #fcd02c
        rr, gg, bb = out[..., 0], out[..., 1], out[..., 2]
        pale = a & (rr >= 245) & (gg >= 225) & (bb >= 80) & (bb < 150)
        if pale.sum() > 8:
            # Keep top-most 2px of crown/tail glints, convert broad interior pale yellow to primary #fcd02c
            er_pale = erode4(pale)
            # Also convert pale yellow in lower 70% of sprite where idle never puts pale highlight
            ys, _ = np.where(a)
            cut_y = int(ys.min() + (ys.max() - ys.min()) * 0.34)
            yy = np.arange(out.shape[0])[:, None]
            calm_mask = pale & (er_pale | (yy > cut_y))
            out[calm_mask, :3] = [252, 208, 44]
        # Soften overly harsh broad #e48818 shadow patches bordering #fcd02c into #f4b420
        rr, gg, bb = out[..., 0], out[..., 1], out[..., 2]
        deep_orange = a & (rr >= 215) & (rr <= 238) & (gg >= 125) & (gg <= 150) & (bb <= 35)
        gold_mid = a & (rr >= 245) & (gg >= 200) & (bb >= 35) & (bb <= 65)
        touch_gold = deep_orange & dilate4(gold_mid) & erode4(a)
        if touch_gold.sum() > 4:
            # Keep bottom-most shadow row dark orange, soften upper transition into #f4b420
            ys, _ = np.where(a)
            low_y = int(ys.max() - (ys.max() - ys.min()) * 0.28)
            yy = np.arange(out.shape[0])[:, None]
            out[touch_gold & (yy < low_y), :3] = [244, 180, 32]

    # Step P2: Foot-anchored gentle scale normalization for oversized/undersized cells
    sa = math.sqrt(float(a.sum()))
    if sa > ref_sa * 1.045:
        scale = max(0.92, (ref_sa * 1.02) / sa)
        out = scale_cell_foot_anchored(out, scale)
    elif sa < ref_sa * 0.935:
        scale = min(1.06, (ref_sa * 0.96) / sa)
        out = scale_cell_foot_anchored(out, scale)

    # Step P3: Restore uniform crisp 1px #18100c / #381c14 outer outline matching idle/run/roll!
    a = out[..., 3] >= 128
    er1 = erode4(a)
    border1 = a & ~er1
    rr, gg, bb = out[..., 0].astype(np.float32), out[..., 1].astype(np.float32), out[..., 2].astype(np.float32)
    lum = 0.299 * rr + 0.587 * gg + 0.114 * bb
    # Any outer border pixel that is bright yellow/orange/pale-brown (lum >= 85) becomes crisp dark ink!
    # Protect pure white eye glints (>235 all channels) and bright red cheeks on border
    is_white = (rr > 230) & (gg > 225) & (bb > 215)
    is_red = (rr > 175) & ((rr - gg) > 75) & (gg < 105)
    weak_border = border1 & (lum >= 78) & ~is_white & ~is_red
    if weak_border.any():
        # Sunlit top-facing edge (sky directly above, body below) -> warm dark brown #381c14;
        # Side & bottom edges -> crisp #18100c (matches idle.png's exact outline feel!)
        pad_a = np.pad(a, 1, mode='constant', constant_values=False)
        sky_above = ~pad_a[:-2, 1:-1] & pad_a[2:, 1:-1]
        top_edge = weak_border & sky_above
        side_bot = weak_border & ~sky_above
        out[top_edge, :3] = [56, 28, 20]   # #381c14 warm dark brown top rim
        out[side_bot, :3] = [24, 16, 12]   # #18100c crisp dark ink contour
    # Also darken mid-brown #88481c on border1 to #381c14 so contour stays unbroken
    mid_brn_border = border1 & (lum >= 62) & (lum < 95) & ~is_red
    out[mid_brn_border, :3] = [56, 28, 20]
    return out

def normalize_pikachu():
    print("=== STAGE 1: NORMALIZING PIKACHU (52 COMBAT + 12 POWER SHEETS) ===")
    pal = extract_pikachu_canonical_palette()
    print(f"  Canonical idle palette: {len(pal)} colors")
    # Measure exact canonical sqrt(area) per pitch from idle sheets
    ref_sa_map = {}
    for pkey, path in [
        ("m30", "sprites/autosprite/direct/idle_m30.png"),
        ("00",  "sprites/autosprite/idle.png"),
        ("p30", "sprites/autosprite/direct/idle_p30.png"),
        ("p60", "sprites/autosprite/direct/idle_p60.png"),
    ]:
        im = np.array(Image.open(path).convert("RGBA"))
        sas = []
        for r in range(min(4, im.shape[0] // 104)):
            for c in range(8):
                a = im[r*104:(r+1)*104, c*144:(c+1)*144, 3] >= 128
                if a.sum() >= 20: sas.append(math.sqrt(float(a.sum())))
        ref_sa_map[pkey] = float(np.median(sas))
    print("  Canonical idle sqrt(area) by pitch:", {k: round(v, 1) for k, v in ref_sa_map.items()})

    # 1a) Combat sheets (13 clips x 4 pitches = 52 PNGs)
    cmeta = json.load(open("sprites/autosprite/combat/clips.json"))
    n_combat = 0
    for pitch in ["m30", "00", "p30", "p60"]:
        ref_sa = ref_sa_map[pitch]
        for clip, info in cmeta.items():
            path = f"sprites/autosprite/combat/{pitch}/{clip}.png"
            im = np.array(Image.open(path).convert("RGBA"))
            cols, rows = info["cols"], info["rows"]
            for r in range(rows):
                for c in range(cols):
                    y0, y1 = r * 104, (r + 1) * 104
                    x0, x1 = c * 144, (c + 1) * 144
                    im[y0:y1, x0:x1] = normalize_pikachu_cell(im[y0:y1, x0:x1], pal, is_power=False, ref_sa=ref_sa)
            Image.fromarray(im, 'RGBA').save(path)
            n_combat += 1
    print(f"  Normalized {n_combat} Pikachu combat sheets.")

    # 1b) Power sheets (3 clips x 4 pitches = 12 PNGs)
    pitch_to_key = {"-30": "m30", "0": "00", "30": "p30", "60": "p60"}
    n_power = 0
    for pwr in ["power1", "power2", "power3"]:
        for pitch, pkey in pitch_to_key.items():
            path = f"sprites/autosprite/power/{pwr}_{pitch}.png"
            im = np.array(Image.open(path).convert("RGBA"))
            cols = im.shape[1] // 144
            rows = im.shape[0] // 104
            ref_sa = ref_sa_map[pkey]
            for r in range(rows):
                for c in range(cols):
                    y0, y1 = r * 104, (r + 1) * 104
                    x0, x1 = c * 144, (c + 1) * 144
                    im[y0:y1, x0:x1] = normalize_pikachu_cell(im[y0:y1, x0:x1], pal, is_power=True, ref_sa=ref_sa)
            Image.fromarray(im, 'RGBA').save(path)
            n_power += 1
    print(f"  Normalized {n_power} Pikachu power sheets.")

# ---------------------------------------------------------------------------
# STAGE 2: NORMAL BLASTOISE NORMALIZATION (12 attack families x 4 pitches = 48 PNGs)
# ---------------------------------------------------------------------------

def peel_blastoise_outline_and_lift_colors(cell, target_outline=(20, 32, 48)):
    """Peel chunky 2.5px dark outer rim down to crisp 1px #142030 & lift darkened body ramps to canonical look/atlas."""
    a = cell[..., 3] >= 128
    if a.sum() < 40:
        return cell
    out = cell.copy()
    out[~a] = 0
    out[a, 3] = 255

    # Distance rings from transparent silhouette edge
    er1 = erode4(a)
    er2 = erode4(er1)
    er3 = erode4(er2)
    ring1 = a & ~er1
    ring2 = er1 & ~er2
    ring3 = er2 & ~er3

    rgb = out[..., :3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    # Dark outline/rim ink in attack sheets: #142030 (lum~30) & #283450 (lum~53)
    dark_rim = a & (lum < 72) & (b >= r - 6)
    # Excess chunky rim on ring2 & ring3 directly behind ring1 (never touch deep interior eyes/mouth!)
    excess_r2 = ring2 & dark_rim
    excess_r3 = ring3 & dark_rim & dilate4(excess_r2)
    excess = excess_r2 | excess_r3
    valid_interior = er1 & ~dark_rim

    # Fill excess 2nd/3rd dark rim pixels from nearest clean interior body pixel!
    if excess.any() and valid_interior.any():
        out = fill_from_interior(out, excess, valid_interior)

    # Now harmonize body colors on interior pixels (er1) to match canonical look/atlas!
    rgb = out[..., :3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    # 1) Blue skin (and deep blue #283450 interior overshading on limbs):
    #    lift (98,128,167) -> canonical (110,145,186)
    is_blue_body = er1 & (b > r + 14) & (lum >= 45) & (r < 175)
    # Protect dark eyes/mouth (lum < 45 stays dark)
    rgb[is_blue_body, 0] = np.clip(rgb[is_blue_body, 0] * 1.115 + 1.0, 0, 210)
    rgb[is_blue_body, 1] = np.clip(rgb[is_blue_body, 1] * 1.132 + 1.5, 0, 232)
    rgb[is_blue_body, 2] = np.clip(rgb[is_blue_body, 2] * 1.112 + 2.0, 0, 245)

    # 2) Brown carapace: lift (126,86,60) -> canonical (140,96,65)
    is_brown = er1 & (r > g + 14) & (g > b + 5) & (r > 52) & (r < 175) & (b < 92)
    rgb[is_brown, 0] = np.clip(rgb[is_brown, 0] * 1.110 + 1.0, 0, 195)
    rgb[is_brown, 1] = np.clip(rgb[is_brown, 1] * 1.115 + 0.5, 0, 145)
    rgb[is_brown, 2] = np.clip(rgb[is_brown, 2] * 1.085 + 0.5, 0, 102)

    # 3) Belly cream/tan: lift (210,185,142) -> canonical (228,207,164)
    is_tan = er1 & (r > 145) & (g > 118) & (b > 75) & ((r - b) > 16) & ((r - b) < 98) & ~is_brown
    rgb[is_tan, 0] = np.clip(rgb[is_tan, 0] * 1.082 + 2.0, 0, 246)
    rgb[is_tan, 1] = np.clip(rgb[is_tan, 1] * 1.115 + 2.0, 0, 226)
    rgb[is_tan, 2] = np.clip(rgb[is_tan, 2] * 1.148 + 2.0, 0, 185)

    out[..., :3] = rgb.astype(np.uint8)

    # 4) Lock Ring 1 strictly to crisp canonical #142030 outline!
    out[ring1, :3] = target_outline
    return out

def normalize_normal_blastoise():
    print("=== STAGE 2: NORMALIZING NORMAL BLASTOISE (12 ATTACK FAMILIES x 4 PITCHES = 48 SHEETS) ===")
    families = ["water", "barrage", "march", "hammer", "hydro", "surf", "iron",
                "boxing0", "boxing1", "boxing2", "shell0", "shell1"]
    count = 0
    for fam in families:
        for pitch in ["-30", "0", "30", "60"]:
            path = f"sprites/companion/tripo/{fam}_{pitch}.png"
            if not os.path.exists(path):
                continue
            im = np.array(Image.open(path).convert("RGBA"))
            cols = im.shape[1] // 256
            rows = im.shape[0] // 264
            for r in range(rows):
                for c in range(cols):
                    y0, y1 = r * 264, (r + 1) * 264
                    x0, x1 = c * 256, (c + 1) * 256
                    im[y0:y1, x0:x1] = peel_blastoise_outline_and_lift_colors(im[y0:y1, x0:x1])
            Image.fromarray(im, 'RGBA').save(path)
            count += 1
    print(f"  Normalized {count} Normal Blastoise attack sheets.")

# ---------------------------------------------------------------------------
# STAGE 3: GIGANTAMAX BLASTOISE NORMALIZATION (4 pitches x 17 poses x 8 dirs = 544 cells)
# ---------------------------------------------------------------------------

def trim_residual_cannon_needles(cell):
    """Remove any thin 1-4px protruding grey/steel/outline cannon needles above lower claw zone."""
    out = cell.copy()
    a = out[..., 3] >= 128
    if a.sum() < 100:
        return out
    ys, _ = np.where(a)
    min_y, max_y = int(ys.min()), int(ys.max())
    bh = max(1, max_y - min_y)
    # Protect lower 32% (feet/claws) and interior body; only trim thin spires protruding into sky above cut_y
    cut_y = int(max_y - bh * 0.34)
    upper_cut_y = int(max_y - bh * 0.44)
    yy = np.arange(out.shape[0])[:, None]
    xx = np.arange(out.shape[1])[None, :]
    cx_mid = out.shape[1] // 2

    # Classify steel/grey/outline/pale-wisp pixels (NOT brown shell, NOT red veins)
    for _ in range(6):
        a = out[..., 3] >= 128
        rgb = out[..., :3].astype(np.float32)
        r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        lum = 0.299 * r + 0.587 * g + 0.114 * b
        chroma = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
        is_brown = (r > g + 10) & (g > b + 3) & (r > 48)
        # Grey steel, pale blue-grey cannon reflection, or dark outline ink
        is_steel_or_ink = a & ~is_brown & ((chroma < 42) | (lum < 68))
        # Count opaque neighbors in 5x5 window — a thin needle/stub has <= 12 opaque neighbors (out of 25)
        pad = np.pad(a.astype(np.int32), 2, mode='constant', constant_values=0)
        nb5 = np.zeros_like(a, dtype=np.int32)
        for dy in range(5):
            for dx in range(5):
                nb5 += pad[dy:dy+a.shape[0], dx:dx+a.shape[1]]
        # Protect head ears near center (|x - cx| < 26)
        away_head = np.abs(xx - cx_mid) >= 26
        needle = is_steel_or_ink & (yy < cut_y) & (nb5 <= 10)
        needle |= is_steel_or_ink & away_head & (yy < upper_cut_y) & (nb5 <= 13)
        # Also trim 1px-thin tips (<= 1 4-neighbor) of any steel/ink above cut_y
        pad1 = np.pad(a.astype(np.int32), 1, mode='constant', constant_values=0)
        nb4 = pad1[:-2, 1:-1] + pad1[2:, 1:-1] + pad1[1:-1, :-2] + pad1[1:-1, 2:]
        needle |= is_steel_or_ink & (yy < cut_y) & (nb4 <= 1)
        if not needle.any():
            break
        out[needle] = 0

    # Keep only largest connected component (+ any valid claw/foot clusters near bottom)
    a = out[..., 3] >= 128
    H, W = a.shape
    visited = np.zeros((H, W), dtype=bool)
    comps = []
    for y in range(H):
        for x in range(W):
            if not a[y, x] or visited[y, x]:
                continue
            stack = [(y, x)]
            visited[y, x] = True
            pts = []
            while stack:
                cy, cx = stack.pop()
                pts.append((cy, cx))
                for ny, nx in ((cy-1, cx), (cy+1, cx), (cy, cx-1), (cy, cx+1),
                               (cy-1, cx-1), (cy-1, cx+1), (cy+1, cx-1), (cy+1, cx+1)):
                    if 0 <= ny < H and 0 <= nx < W and a[ny, nx] and not visited[ny, nx]:
                        visited[ny, nx] = True
                        stack.append((ny, nx))
            comps.append(pts)
    if len(comps) > 1:
        comps.sort(key=len, reverse=True)
        for comp in comps[1:]:
            if len(comp) < 400:
                cmax_y = max(py for py, _ in comp)
                if cmax_y < cut_y:
                    for py, px in comp:
                        out[py, px] = 0
    return out

def normalize_gmax_cell(cell, target_sa=None):
    """Clean needles, peel 3px outline to crisp 1.5px #142030, unify blue/brown/tan palette, and lock scale."""
    out = trim_residual_cannon_needles(cell)
    a = out[..., 3] >= 128
    if a.sum() < 100:
        return out

    # Step G1: Peel excess chunky dark rim (rings 2 & 3) down to crisp 1px #142030!
    er1 = erode4(a)
    er2 = erode4(er1)
    er3 = erode4(er2)
    ring1 = a & ~er1
    ring2 = er1 & ~er2
    ring3 = er2 & ~er3

    rgb = out[..., :3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b
    dark_rim = a & (lum < 72) & (b >= r - 8)
    excess_r2 = ring2 & dark_rim
    excess_r3 = ring3 & dark_rim & dilate4(excess_r2)
    excess = excess_r2 | excess_r3
    valid_interior = er1 & ~dark_rim
    if excess.any() and valid_interior.any():
        out = fill_from_interior(out, excess, valid_interior)

    # Step G2: Unified Gigantamax Palette across ALL 17 poses x 8 dirs x 4 pitches!
    rgb = out[..., :3].astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = 0.299 * r + 0.587 * g + 0.114 * b

    # Protect vivid red Gigantamax veins (r > g + 35 and r > 110) and bright white rim/eyes/claws
    is_red_vein = er1 & (r > g + 35) & (r > 105) & (b < r * 0.72)
    is_white = er1 & (r > 185) & (g > 185) & (b > 175) & (np.abs(r - b) < 28)

    # (a) Unify ALL blue & purple-lavender skin pixels onto ONE canonical Blastoise steel-blue ramp!
    #     Catches both purple-lavender (#4a528f, #616cb3, #828fd4) and steel-blue (#4d6a96, #6489bb, #7aa2ce)!
    is_skin = er1 & (b > r + 12) & (b > g + 4) & (lum >= 48) & (r < 185) & ~is_red_vein & ~is_white
    if is_skin.sum() > 25:
        # Compute cell-specific luminance so we normalize pose-to-pose brightness drift cleanly
        # Map every skin pixel's luminance L into exact canonical Blastoise steel-blue hue vector!
        skin_lum = lum[is_skin]
        med_l = float(np.median(skin_lum))
        # Target canonical Blastoise skin median luminance ~132 (matching look_0 / normalized attack sheets!)
        gain = np.clip(134.0 / max(80.0, med_l), 0.96, 1.24)
        l_norm = np.clip(skin_lum * gain, 46.0, 215.0)
        # Canonical Blastoise steel-blue chroma ratios from look_0 (110, 145, 186) -> L=139.2:
        # r/L = 0.790, g/L = 1.042, b/L = 1.336 (with subtle deeper hue in shadows!)
        t_hi = np.clip((l_norm - 60.0) / 115.0, 0.0, 1.0)
        nr = l_norm * (0.72 + 0.08 * t_hi)
        ng = l_norm * (0.98 + 0.07 * t_hi)
        nb = l_norm * (1.36 - 0.03 * t_hi)
        rgb[is_skin, 0] = np.clip(nr, 34, 178)
        rgb[is_skin, 1] = np.clip(ng, 50, 206)
        rgb[is_skin, 2] = np.clip(nb, 78, 232)

    # (b) Unify brown carapace across ALL 17 poses to rich warm brown matching turret_main/med/small collar!
    #     Target median (122, 83, 56) (L ~ 91) — rich, clearly distinct from shadow, matches turret brown domes 1:1!
    is_brown = er1 & (r > g + 10) & (g > b + 3) & (r > 48) & (r < 178) & (b < 96) & ~is_red_vein & ~is_white
    if is_brown.sum() > 25:
        brn_lum = lum[is_brown]
        med_b = float(np.median(brn_lum))
        gain_b = np.clip(90.0 / max(52.0, med_b), 1.00, 1.32)
        lb = np.clip(brn_lum * gain_b, 42.0, 148.0)
        # Canonical warm carapace brown ratios matching turret collar (122, 82, 55 -> L=90.9):
        rgb[is_brown, 0] = np.clip(lb * 1.345, 58, 178)
        rgb[is_brown, 1] = np.clip(lb * 0.905, 39, 122)
        rgb[is_brown, 2] = np.clip(lb * 0.608, 28, 84)

    # (c) Unify belly cream/tan across ALL 17 poses (eliminating the +42 RGB flashing between roar and headbutt!)
    is_tan = er1 & (r > 135) & (g > 110) & (b > 72) & ((r - b) > 16) & ((r - b) < 105) & ~is_brown & ~is_red_vein & ~is_white
    if is_tan.sum() > 20:
        tan_lum = lum[is_tan]
        med_t = float(np.median(tan_lum))
        # Target canonical Blastoise belly luminance ~200 (RGB ~ 222, 199, 155)
        gain_t = np.clip(200.0 / max(135.0, med_t), 0.94, 1.18)
        lt = np.clip(tan_lum * gain_t, 125.0, 232.0)
        rgb[is_tan, 0] = np.clip(lt * 1.112, 148, 244)
        rgb[is_tan, 1] = np.clip(lt * 0.996, 126, 224)
        rgb[is_tan, 2] = np.clip(lt * 0.778, 92, 182)

    out[..., :3] = rgb.astype(np.uint8)
    out[ring1, :3] = [20, 32, 48]  # crisp canonical #142030 outer contour!

    # Step G3: Foot-anchored per-direction / per-pose scale wobble normalization
    if target_sa is not None:
        sa = math.sqrt(float(a.sum()))
        if abs(sa - target_sa) / target_sa > 0.025:
            scale = float(np.clip(target_sa / sa, 0.91, 1.09))
            out = scale_cell_foot_anchored(out, scale)
            # Re-verify crisp 1px #142030 outer outline after nearest-neighbor scale
            a2 = out[..., 3] >= 128
            r1_2 = a2 & ~erode4(a2)
            out[r1_2, :3] = [20, 32, 48]

    return out

def normalize_gmax():
    print("=== STAGE 3: NORMALIZING GIGANTAMAX BLASTOISE (4 PITCHES x 17 POSES x 8 DIRS = 544 CELLS) ===")
    gm = json.load(open("sprites/companion/gmax/gmax.json"))
    cw, ch, cols = gm["w"], gm["h"], gm["cols"]
    for pitch in ["-30", "0", "30", "60"]:
        path = f"sprites/companion/gmax/gmax_{pitch}.png"
        im = np.array(Image.open(path).convert("RGBA"))
        # First measure cleaned median sqrt(area) for idle, salvo_seat, radial_spin on this pitch
        pose_sas = {}
        for pose, pi in gm["poses"].items():
            sas = []
            for d in range(8):
                ci = pi * 8 + d
                r, c = ci // cols, ci % cols
                a = im[r*ch:(r+1)*ch, c*cw:(c+1)*cw, 3] >= 128
                if a.sum() >= 100: sas.append(math.sqrt(float(a.sum())))
            pose_sas[pose] = float(np.median(sas)) if sas else 155.0
        idle_sa = pose_sas["idle"]
        # Assign consistent target sqrt(area) per pose group (eliminating 8-dir wobble & pose bloat!)
        targets = {}
        for pose in gm["poses"]:
            if pose == "radial_spin":
                targets[pose] = pose_sas["radial_spin"]
            elif pose == "salvo_seat":
                targets[pose] = pose_sas["salvo_seat"]
            elif pose == "gauntlet_raise":
                targets[pose] = min(pose_sas["gauntlet_raise"], idle_sa * 1.03)
            else:
                targets[pose] = idle_sa
        for pose, pi in gm["poses"].items():
            t_sa = targets[pose]
            for d in range(8):
                ci = pi * 8 + d
                r, c = ci // cols, ci % cols
                y0, y1 = r * ch, (r + 1) * ch
                x0, x1 = c * cw, (c + 1) * cw
                im[y0:y1, x0:x1] = normalize_gmax_cell(im[y0:y1, x0:x1], target_sa=t_sa)
        Image.fromarray(im, 'RGBA').save(path)
        print(f"  Normalized gmax_{pitch}.png (idle target sA={idle_sa:.1f}, radial={targets['radial_spin']:.1f}, salvo={targets['salvo_seat']:.1f})")

if __name__ == "__main__":
    only = sys.argv[1] if len(sys.argv) > 1 else "all"
    if only in ("all", "pika"): normalize_pikachu()
    if only in ("all", "blastoise"): normalize_normal_blastoise()
    if only in ("all", "gmax"): normalize_gmax()
    print("ALL SPRITE CONSISTENCY NORMALIZATION COMPLETE!")
