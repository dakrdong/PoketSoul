"""
High-Craft 3D Pikachu Sculpt, Texture Bake & Rig Generator (Blender 5.2) — Pass 2
---------------------------------------------------------------------------------
Addresses every visual craft detail from Pass 1 audit:
  1. True Linear->sRGB color calibration for radiant sunny Nintendo Pikachu yellow
     (#ffd92b), vivid coral cheeks (#eb3222), warm amber crevice AO (zero olive mud).
  2. Smooth unified hip-up lower body + plush rounded thighs + cute sturdy ankles +
     classic elongated 3-toed Pikachu feet (zero protruding saddlebag spheres).
  3. Plump, compact, cute Pikachu arms & chubby 5-fingered paws (A-pose bind, posed
     via exact world-space target aiming so Idle folds gently over the chest!).
  4. Bright, lively Nintendo/Pixar eyes with large crisp dual catchlights & zero dark
     raccoon-eye AO ring; flush skin-conforming Blink (^^) & Squint (><) eyelids
     (zero bulging ping-pong balls!), plus crisp Open battle mouth with upper W-lip.
  5. Fuller ear roots flowing smoothly out of the cranium + thicker, sturdier brown
     tail root & natural 48° lightning sweep.
  6. Clean independent glTF Actions (`export_animation_mode='ACTIONS'`) so Idle, Run,
     Attack, and Roll each play cleanly and accurately!
"""

import math
import os
import sys
import time
import numpy as np
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler, Quaternion
from mathutils.bvhtree import BVHTree

T0 = time.time()
SCALE = 1.0 / 45.188  # Matches v58/idle.glb real-world scale (~1.15m tall)

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.join(SCRIPT_DIR, "..", "v60")
os.makedirs(OUT_DIR, exist_ok=True)


def bl(x, y, z):
    """Convert dot-unit Y-up (+Z forward) coordinates to Blender Z-up (-Y forward)."""
    return Vector((x * SCALE, -z * SCALE, y * SCALE))


def bl_dir(dx, dy, dz):
    """Convert dot-unit direction vector to Blender Z-up direction."""
    return Vector((dx, -dz, dy))


def to_dot(v):
    """Convert Blender Z-up Vector back to dot-unit Y-up (+Z forward) tuple."""
    return (v.x / SCALE, v.z / SCALE, -v.y / SCALE)


def clamp(v, lo=0.0, hi=1.0):
    return lo if v < lo else (hi if v > hi else v)


def smoothstep(t):
    t = clamp(t)
    return t * t * (3.0 - 2.0 * t)


def gauss(x):
    return math.exp(-(x * x))


def lerp(a, b, t):
    return a + (b - a) * t


def srgb_to_linear(c):
    """Exact sRGB -> Linear conversion for Blender float image buffers & Principled BSDF."""
    c = np.clip(c, 0.0, 1.0)
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def srgb_tuple_to_linear(rgba):
    r, g, b, a = rgba
    fn = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return (fn(r), fn(g), fn(b), a)


def sample_table(rows, y):
    if y <= rows[0][0]:
        return rows[0][1:]
    if y >= rows[-1][0]:
        return rows[-1][1:]
    for i in range(len(rows) - 1):
        y0, y1 = rows[i][0], rows[i + 1][0]
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0)
            return [lerp(rows[i][j], rows[i + 1][j], t) for j in range(1, len(rows[i]))]
    return rows[-1][1:]


# ---------------------------------------------------------------------------
# 1. Head & Torso Parametric Loft (Cute v58 Face + Sleek Neck + Unified Hip-Up Pelvis)
# ---------------------------------------------------------------------------

# [y, half_width_x, back_z, front_z, superellipse_exp]
HEAD_TORSO_SECTIONS = [
    [5.6,   4.6,  -6.5,  3.8, 2.05],
    [6.8,   7.8,  -9.6,  6.2, 2.05],
    [8.6,  10.2, -11.3,  7.6, 2.04],
    [10.8, 11.0, -11.7,  8.1, 2.04],  # Perked hip-up rear & plush haunch base
    [13.0, 10.3, -10.8,  8.1, 2.04],
    [15.2,  9.5,  -9.9,  8.0, 2.04],  # Athletic waist
    [17.6,  9.2,  -9.5,  8.0, 2.04],  # Chest
    [19.8,  9.0,  -9.2,  7.9, 2.04],  # Shoulders
    [21.6,  8.4,  -8.9,  7.6, 2.04],  # Upper chest tapering into neck
    [23.2,  8.0,  -8.9,  7.6, 2.04],  # Natural soft neck crease (not overly pinched)
    [24.5,  8.7,  -9.4,  8.6, 2.04],  # Slimmed jawline transition
    [25.9,  9.5,  -9.9, 10.1, 2.03],  # Clean chin line (no fat double-chin)
    [27.6, 10.25, -10.1, 11.4, 2.02],
    [29.5, 10.68, -10.1, 12.0, 2.02],  # Cheek height
    [31.6, 10.48, -10.0, 12.1, 2.03],
    [33.8, 10.18,  -9.7, 12.0, 2.05],  # Eye line
    [36.0,  9.98,  -9.1, 11.7, 2.05],
    [38.0,  9.58,  -8.3, 10.9, 2.04],
    [40.0,  8.68,  -7.0,  9.5, 2.02],
    [41.8,  7.08,  -5.3,  7.6, 2.01],
    [43.2,  4.78,  -3.2,  5.2, 2.00],
    [44.1,  2.18,  -1.0,  2.6, 2.00],
    [44.45, 0.06,   0.4,  0.5, 2.00],
]

# Expressive bright Nintendo Pikachu eyes (smoothly nestled into soft velvet sockets)
EYE_RADIUS = 3.30
EYE_BURIAL = 2.94


def head_cheek_pad(a, y):
    c = math.cos(a)
    s = math.sin(a)
    sigma = 1.98 if y < 29.7 else 2.45
    wy = gauss((y - 29.75) / sigma)
    w_front = smoothstep((c + 0.50) / 0.78)
    w_side = smoothstep((abs(s) - 0.22) / 0.54)
    return 0.78 * wy * w_front * w_side


def body_surface_raw(a, y):
    r, back, front, e = sample_table(HEAD_TORSO_SECTIONS, y)
    c = math.cos(a)
    s = math.sin(a)
    pad = head_cheek_pad(a, y) if y > 23.0 else 0.0
    sgn_s = 1.0 if s >= 0 else -1.0
    sgn_c = 1.0 if c >= 0 else -1.0
    x = (r + pad) * sgn_s * (abs(s) ** (2.0 / e))
    dome = lerp(back, front, 0.5 * (1.0 + sgn_c * (abs(c) ** (2.0 / e))))

    if y > 22.5:
        snout = 1.12 * gauss((y - 31.35) / 1.75) + 0.58 * gauss((y - 28.95) / 1.52)
        chin_bump = 0.24 * gauss((y - 26.85) / 1.35) * gauss(x / 3.5)
        muzzle = (snout * gauss(x / 2.60) + chin_bump) * smoothstep(c)
        corner = 0.30 * gauss((abs(x) - 3.65) / 1.8) * gauss((y - 29.35) / 1.5) * smoothstep(c) * smoothstep(abs(x) / 2.4)
        cheek_z = 0.44 * gauss((y - 29.85) / 2.35) * smoothstep((abs(x) - 2.3) / 4.8) * smoothstep(c / 0.75)
        neck_tuck = 0.72 * gauss((y - 23.3) / 1.35) * smoothstep((c + 0.15) / 0.85)
        z = dome + muzzle + cheek_z - corner - neck_tuck
    else:
        neck_tuck = 0.65 * gauss((y - 23.2) / 1.35) * smoothstep((c + 0.15) / 0.85)
        spine_dip = 0.25 * gauss(x / 3.0) * smoothstep((-c - 0.1) / 0.8) * gauss((y - 15.5) / 5.5)
        # Subtle outer-hip plushness integrated directly into pelvis (smooth, zero saddlebag lump!)
        hip_flare = 0.95 * gauss((y - 10.6) / 3.4) * smoothstep((abs(s) - 0.35) / 0.55) * smoothstep((-c + 0.55) / 1.1)
        x = x + sgn_s * hip_flare
        groin = 0.50 * (1.0 - smoothstep((y - 5.6) / 2.8)) * (1.0 - smoothstep((abs(x) - 2.0) / 3.8))
        z = dome - neck_tuck - spine_dip
        y = y + groin
    return Vector((x, y, z))


def _find_angle_for_x(target_x, y):
    lo, hi = 0.0, math.pi * 0.5
    for _ in range(24):
        mid = 0.5 * (lo + hi)
        if body_surface_raw(mid, y).x < target_x:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


EYE_SURFACE_L = body_surface_raw(_find_angle_for_x(5.65, 34.48), 34.48)
EYE_AXIS_L = Vector((0.520, 0.145, 0.842)).normalized()
EYE_CENTER_L = EYE_SURFACE_L - EYE_AXIS_L * EYE_BURIAL
EYE_CENTER_R = Vector((-EYE_CENTER_L.x, EYE_CENTER_L.y, EYE_CENTER_L.z))
EYE_AXIS_R = Vector((-EYE_AXIS_L.x, EYE_AXIS_L.y, EYE_AXIS_L.z))


def body_surface(a, y):
    p = body_surface_raw(a, y)
    # Gentle shallow socket bevel (NO deep sunken dark pocket!)
    if p.z > 4.5 and 30.2 < y < 38.8:
        u = Vector((abs(p.x) - EYE_SURFACE_L.x, p.y - EYE_SURFACE_L.y, p.z - EYE_SURFACE_L.z))
        t = math.sqrt((u.x * 0.94) ** 2 + u.y ** 2 + (u.z * 0.96) ** 2)
        if t < 3.65:
            k = -0.44 * (1.0 - smoothstep((t - 1.95) / 1.55)) + 0.04 * gauss((t - 3.10) / 0.45)
            sx = 1.0 if p.x >= 0 else -1.0
            p.x += sx * EYE_AXIS_L.x * k
            p.y += EYE_AXIS_L.y * k
            p.z += EYE_AXIS_L.z * k
    # Delicate cat-W mouth contour
    if p.z > 10.5 and 27.6 < y < 30.6 and abs(p.x) < 4.2:
        q = p.x / 3.45
        aq = abs(q)
        if aq < 1.08:
            w_y = 28.68 + 0.92 * (abs((aq - 0.48) / 0.52) ** 1.65) + 0.30 * (aq ** 6)
            dy = p.y - w_y
            groove = gauss(dy / 0.34) * smoothstep((1.08 - aq) / 0.18)
            p.z -= 0.18 * groove
    return p


def create_loft_mesh(name, y_values, segs=96):
    bm = bmesh.new()
    rings = []
    for y in y_values:
        ring = []
        for i in range(segs):
            a = (i / segs) * math.tau
            p = body_surface(a, y)
            ring.append(bm.verts.new(bl(p.x, p.y, p.z)))
        rings.append(ring)
    for r_idx in range(len(rings) - 1):
        r0, r1 = rings[r_idx], rings[r_idx + 1]
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((r0[i], r0[j], r1[j], r1[i]))
    p_bot = body_surface(0.0, y_values[0])
    v_bot = bm.verts.new(bl(0.0, y_values[0] - 0.2, 0.5 * (p_bot.z + body_surface(math.pi, y_values[0]).z)))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((v_bot, rings[0][j], rings[0][i]))
    v_top = bm.verts.new(bl(0.0, y_values[-1] + 0.04, 0.45))
    for i in range(segs):
        j = (i + 1) % segs
        bm.faces.new((rings[-1][i], rings[-1][j], v_top))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# 2. Tube / Organic Limb & Digit Builder
# ---------------------------------------------------------------------------

def create_tube_mesh(name, stations, segs=32, cap_start=True, cap_end=True, up_hint=Vector((0, 1, 0))):
    bm = bmesh.new()
    pts = [s[0] for s in stations]
    n = len(pts)
    tangents = []
    for i in range(n):
        if i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        tangents.append(t)

    ref = up_hint.normalized()
    if abs(tangents[0].dot(ref)) > 0.92:
        ref = Vector((0, 0, 1))
    b0 = tangents[0].cross(ref).normalized()
    n0 = b0.cross(tangents[0]).normalized()
    frames = [(b0, n0)]
    for i in range(1, n):
        t_prev, t_curr = tangents[i - 1], tangents[i]
        b_prev, n_prev = frames[-1]
        axis = t_prev.cross(t_curr)
        if axis.length > 1e-6:
            ang = math.acos(clamp(t_prev.dot(t_curr), -1.0, 1.0))
            rot = Matrix.Rotation(ang, 3, axis.normalized())
            b_curr = (rot @ b_prev).normalized()
            n_curr = (rot @ n_prev).normalized()
        else:
            b_curr, n_curr = b_prev, n_prev
        frames.append((b_curr, n_curr))

    rings = []
    for i, (pt, rx, ry) in enumerate(stations):
        b, nv = frames[i]
        ring = []
        for k in range(segs):
            th = (k / segs) * math.tau
            p = pt + b * (math.cos(th) * rx) + nv * (math.sin(th) * ry)
            ring.append(bm.verts.new(bl(p.x, p.y, p.z)))
        rings.append(ring)

    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segs):
            k2 = (k + 1) % segs
            bm.faces.new((r0[k], r0[k2], r1[k2], r1[k]))

    if cap_start:
        pt0, rx0, ry0 = stations[0]
        p_cap = pt0 - tangents[0] * (0.45 * min(rx0, ry0))
        vc = bm.verts.new(bl(p_cap.x, p_cap.y, p_cap.z))
        for k in range(segs):
            k2 = (k + 1) % segs
            bm.faces.new((vc, rings[0][k2], rings[0][k]))
    if cap_end:
        pt1, rx1, ry1 = stations[-1]
        p_cap = pt1 + tangents[-1] * (0.55 * min(rx1, ry1))
        vc = bm.verts.new(bl(p_cap.x, p_cap.y, p_cap.z))
        for k in range(segs):
            k2 = (k + 1) % segs
            bm.faces.new((rings[-1][k], rings[-1][k2], vc))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def create_ellipsoid(name, center_dot, radii_dot, rot_euler_dot=(0, 0, 0), segs=32, rings=20):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    rot_m = Euler(rot_euler_dot, 'XYZ').to_matrix()
    for v in bm.verts:
        p = Vector((v.co.x * radii_dot[0], v.co.y * radii_dot[1], v.co.z * radii_dot[2]))
        p = rot_m @ p + Vector(center_dot)
        v.co = bl(p.x, p.y, p.z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


# ---------------------------------------------------------------------------
# 3. Sculpted Limbs: Seamless Hip-Up Thighs, Sturdy Cute Ankles, 3-Toed Feet,
#    Plump Cute Pikachu Arms & 5-Finger Paws, Seamless Plush Curved Ears
# ---------------------------------------------------------------------------

def build_body_parts():
    parts = []

    y_vals = [
        5.6, 6.2, 7.0, 7.8, 8.8, 9.8, 10.9, 12.0, 13.2, 14.4, 15.6, 16.9, 18.2,
        19.4, 20.6, 21.7, 22.7, 23.6, 24.5, 25.4, 26.4, 27.4, 28.4,
        29.3, 30.2, 31.0, 31.9, 32.8, 33.7, 34.6, 35.5, 36.4, 37.3, 38.2,
        39.2, 40.2, 41.2, 42.1, 42.9, 43.6, 44.1, 44.45
    ]
    parts.append(create_loft_mesh("Core_Body", y_vals, segs=96))

    # B. Lower Limbs: Smoothly blended plush Pikachu haunches -> cute sturdy calf/ankle -> 3-toed feet!
    for side in (1, -1):
        sfx = "L" if side > 0 else "R"

        # 1) Integrated plush thigh/haunch blending cleanly into the hip-up pelvis (NO protruding back spheres!)
        haunch = create_ellipsoid(
            f"Haunch_{sfx}",
            center_dot=(side * 6.5, 9.8, -2.4),
            radii_dot=(4.9, 4.4, 6.2),
            rot_euler_dot=(0.24, side * 0.10, side * -0.14),
            segs=36, rings=24
        )
        parts.append(haunch)

        # 2) Plush thigh -> compact knee -> sturdy cute calf/ankle (NO scrawny frog legs!)
        leg_stations = [
            (Vector((side * 6.6,  9.8, -1.8)), 4.5, 4.7),
            (Vector((side * 7.1,  7.6, -0.4)), 3.9, 4.0),
            (Vector((side * 7.2,  5.5,  0.2)), 3.3, 3.3),  # Soft rounded knee
            (Vector((side * 7.2,  3.7, -0.6)), 2.85, 2.85),  # Sturdy cute calf
            (Vector((side * 7.2,  2.2, -1.4)), 2.50, 2.55),  # Clean ankle
            (Vector((side * 7.2,  1.2, -1.8)), 2.35, 2.30),  # Heel anchor
        ]
        parts.append(create_tube_mesh(f"Leg_{sfx}", leg_stations, segs=28, up_hint=Vector((0, 0, 1))))

        # 3) Classic Nintendo Pikachu elongated hind foot (angled ~14° outward, clean flat sole at y=0)
        yaw = side * math.radians(14.0)
        fwd = Vector((math.sin(yaw), 0.0, math.cos(yaw)))
        lat = Vector((math.cos(yaw), 0.0, -math.sin(yaw))) * side
        foot_base = Vector((side * 7.2, 1.40, -1.7))

        foot_stations = [
            (foot_base - fwd * 2.5 + Vector((0, 0.15, 0)), 2.10, 1.48),  # Rounded heel
            (foot_base + fwd * 0.2 + Vector((0, 0.28, 0)), 2.38, 1.68),  # Arch / instep
            (foot_base + fwd * 3.0 + Vector((0, 0.08, 0)), 2.48, 1.50),  # Mid-foot
            (foot_base + fwd * 5.6 + Vector((0, -0.14, 0)), 2.55, 1.32),  # Forefoot pad
            (foot_base + fwd * 6.9 + Vector((0, -0.26, 0)), 2.18, 1.05),  # Toe base
        ]
        parts.append(create_tube_mesh(f"Foot_{sfx}", foot_stations, segs=28, up_hint=Vector((0, 1, 0))))

        # 4) 3 Sculpted Rounded Toes per foot with clean inter-toe grooves
        toe_specs = [
            (-1.38, 2.05, 0.80, -0.13),  # Inner toe
            ( 0.00, 2.45, 0.86,  0.00),  # Center toe
            ( 1.38, 1.98, 0.78,  0.13),  # Outer toe
        ]
        for idx, (lat_off, length, rad, splay) in enumerate(toe_specs):
            t_dir = (fwd * math.cos(splay) + lat * math.sin(splay)).normalized()
            t_root = foot_base + fwd * 6.2 + lat * lat_off + Vector((0, -0.44, 0))
            t_mid = t_root + t_dir * (length * 0.55) + Vector((0, -0.12, 0))
            t_tip = t_root + t_dir * length + Vector((0, -0.28, 0))
            toe_st = [
                (t_root, rad * 1.05, rad * 0.95),
                (t_mid,  rad * 0.92, rad * 0.82),
                (t_tip,  rad * 0.52, rad * 0.48),
            ]
            parts.append(create_tube_mesh(f"Toe_{sfx}_{idx}", toe_st, segs=18, up_hint=Vector((0, 1, 0))))

    # C. Compact, Plump, Cute Nintendo Pikachu Arms & Chubby 5-Finger Paws (A-Pose Bind!)
    # Shorter & plumper than Pass 1 so Pikachu NEVER looks human-armed!
    for side in (1, -1):
        sfx = "L" if side > 0 else "R"

        parts.append(create_ellipsoid(
            f"ShoulderCap_{sfx}",
            center_dot=(side * 7.8, 19.3, 1.6),
            radii_dot=(3.3, 3.2, 3.2),
            segs=24, rings=16
        ))

        # Relaxed downward-outward bind pose (~34° from torso) -> clean armpit separation
        # for Voxel Remesh AND minimal shoulder twist when tucked into Idle!
        arm_stations = [
            (Vector((side *  7.3, 19.2, 1.8)), 3.05, 2.95),  # Plump shoulder socket
            (Vector((side *  9.4, 17.1, 3.0)), 2.65, 2.55),  # Upper arm
            (Vector((side * 10.9, 15.1, 4.3)), 2.32, 2.24),  # Soft elbow
            (Vector((side * 12.2, 13.3, 5.6)), 2.02, 1.92),  # Plump forearm
            (Vector((side * 13.2, 12.1, 6.5)), 1.76, 1.54),  # Wrist
            (Vector((side * 13.9, 11.3, 7.1)), 1.82, 1.28),  # Chubby cute palm
        ]
        parts.append(create_tube_mesh(f"Arm_{sfx}", arm_stations, segs=28, up_hint=Vector((0, 1, 0))))

        wrist_pt = Vector((side * 13.2, 12.1, 6.5))
        palm_pt = Vector((side * 14.0, 11.2, 7.2))
        p_fwd = (palm_pt - wrist_pt).normalized()
        p_up = Vector((0, 1, 0))
        p_side = p_fwd.cross(p_up).normalized()
        p_up = p_side.cross(p_fwd).normalized()

        # 4 compact chubby little Pikachu finger-tufts + 1 cute inner thumb
        finger_specs = [
            (-1.02, 1.32, 0.45, -0.26),
            (-0.34, 1.56, 0.47, -0.08),
            ( 0.34, 1.52, 0.47,  0.08),
            ( 0.98, 1.26, 0.43,  0.26),
        ]
        for idx, (s_off, flen, frad, splay) in enumerate(finger_specs):
            f_dir = (p_fwd * math.cos(splay) + p_side * (side * math.sin(splay)) - p_up * 0.14).normalized()
            f_root = palm_pt + p_fwd * 0.55 + p_side * (side * s_off)
            f_mid = f_root + f_dir * (flen * 0.55)
            f_tip = f_root + f_dir * flen - p_up * 0.14
            parts.append(create_tube_mesh(
                f"Finger_{sfx}_{idx}",
                [(f_root, frad * 1.05, frad * 0.95), (f_mid, frad * 0.88, frad * 0.82), (f_tip, frad * 0.52, frad * 0.50)],
                segs=14, up_hint=p_up
            ))

        th_dir = (p_fwd * 0.68 - p_side * (side * 0.62) - p_up * 0.20).normalized()
        th_root = palm_pt - p_fwd * 0.10 - p_side * (side * 1.12)
        th_tip = th_root + th_dir * 1.15
        parts.append(create_tube_mesh(
            f"Thumb_{sfx}",
            [(th_root, 0.50, 0.46), (th_root + th_dir * 0.6, 0.44, 0.42), (th_tip, 0.30, 0.28)],
            segs=14, up_hint=p_up
        ))

    # D. Organic Sculpted Plush Ears (Deeply anchored wide root -> ZERO pinch crease!)
    for side in (1, -1):
        sfx = "L" if side > 0 else "R"
        ear_stations = []
        steps = 16
        # Start slightly inside the cranium so the ear flows seamlessly out of the head!
        root_p = Vector((side * 5.0, 38.2, -0.5))
        for i in range(steps + 1):
            t = i / steps
            x = root_p.x + side * (13.4 * t + 0.5 * (t ** 2))
            y = root_p.y + 14.8 * t - 1.15 * (t ** 2.1)
            z = root_p.z - (4.5 * t + 2.5 * (t ** 1.8))
            env = math.sin(min(1.0, t * 0.85 + 0.15) * math.pi)
            rx = 2.75 * (1.0 - t) + 1.55 * env + 0.22
            rz = 2.55 * (1.0 - t) + 1.48 * env + 0.20
            if t > 0.85:
                tip_t = (t - 0.85) / 0.15
                rx = lerp(rx, 0.34, smoothstep(tip_t))
                rz = lerp(rz, 0.32, smoothstep(tip_t))
            ear_stations.append((Vector((x, y, z)), rx, rz))
        parts.append(create_tube_mesh(f"Ear_{sfx}", ear_stations, segs=28, cap_start=True, cap_end=True, up_hint=Vector((0, 0, 1))))

    return parts


# ---------------------------------------------------------------------------
# 4. Seamless Voxel Remesh + Smooth + Ground-Clamp + Clean Decimate
# ---------------------------------------------------------------------------

def merge_and_remesh_body(parts):
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = "Body"

    rem = body.modifiers.new("VoxelRemesh", 'REMESH')
    rem.mode = 'VOXEL'
    rem.voxel_size = 0.0052
    rem.adaptivity = 0.0
    rem.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=rem.name)
    print(f"[Remesh] verts={len(body.data.vertices)}, polys={len(body.data.polygons)}")

    sm = body.modifiers.new("Smooth", 'SMOOTH')
    sm.factor = 0.5
    sm.iterations = 6
    bpy.ops.object.modifier_apply(modifier=sm.name)

    csm = body.modifiers.new("CorrectiveSmooth", 'CORRECTIVE_SMOOTH')
    csm.factor = 0.5
    csm.iterations = 4
    bpy.ops.object.modifier_apply(modifier=csm.name)

    dec = body.modifiers.new("Decimate", 'DECIMATE')
    dec.decimate_type = 'COLLAPSE'
    target_polys = 24000
    dec.ratio = clamp(target_polys / max(1, len(body.data.polygons)), 0.05, 1.0)
    dec.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=dec.name)

    mesh = body.data
    # Smooth any sharp voxel jitter around eye sockets cleanly before final ground clamp
    adj_b = [[] for _ in range(len(mesh.vertices))]
    for e in mesh.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj_b[a].append(b); adj_b[b].append(a)
    for _ in range(3):
        new_cos = {}
        for vi, v in enumerate(mesh.vertices):
            x, y, z = to_dot(v.co)
            if z > 4.5 and 30.0 < y < 38.8 and 1.5 < abs(x) < 9.5:
                nb = adj_b[vi]
                if nb:
                    avg = sum((mesh.vertices[j].co for j in nb), Vector()) / len(nb)
                    new_cos[vi] = v.co.lerp(avg, 0.45)
        for vi, co in new_cos.items():
            mesh.vertices[vi].co = co

    for v in mesh.vertices:
        x, y, z = to_dot(v.co)
        if y < 0.25 and abs(x) > 3.2:
            y = max(0.0, y * 0.35)
        if z > 4.5 and 30.2 < y < 38.8:
            ec = EYE_CENTER_L if x >= 0 else EYE_CENTER_R
            ea = EYE_AXIS_L if x >= 0 else EYE_AXIS_R
            dvec = Vector((x, y, z)) - ec
            if dvec.length < EYE_RADIUS - 0.08 and dvec.dot(ea) > 0.36:
                np_v = Vector((x, y, z)) - ea * 0.26
                x, y, z = np_v.x, np_v.y, np_v.z
        v.co = bl(x, y, z)

    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()
    print(f"[Final Body] verts={len(mesh.vertices)}, tris={len(mesh.polygons)}")
    return body


# ---------------------------------------------------------------------------
# 5. Sculpted Pillowed 3D Lightning Tail (Sturdy Root + 48° Iconic Silhouette)
# ---------------------------------------------------------------------------

TAIL_YAW_DEG = 34.0


def create_sculpted_tail():
    top_edge = [
        (0.0,   12.0),  # Sturdy thick root anchored inside hip-up pelvis
        (4.6,   14.4),
        (8.8,   18.4),
        (7.4,   20.0),
        (14.0,  25.6),
        (12.2,  27.6),
        (28.0,  40.0),  # Broad iconic blade upper tip
    ]
    bot_edge = [
        (0.0,    8.8),  # Wide root base (3.2 dots tall!)
        (5.8,   11.2),
        (11.0,  15.6),
        (9.8,   17.2),
        (18.0,  21.4),
        (16.2,  23.4),
        (29.6,  25.8),  # Broad iconic blade lower tip
    ]

    top_pts, bot_pts, u_params = [], [], []
    seg_subs = [4, 4, 2, 5, 2, 8]
    total_steps = sum(seg_subs)
    cur = 0
    for si, sub in enumerate(seg_subs):
        t0, t1 = top_edge[si], top_edge[si + 1]
        b0, b1 = bot_edge[si], bot_edge[si + 1]
        start_k = 0 if si == 0 else 1
        for k in range(start_k, sub + 1):
            f = k / sub
            top_pts.append((lerp(t0[0], t1[0], f), lerp(t0[1], t1[1], f)))
            bot_pts.append((lerp(b0[0], b1[0], f), lerp(b0[1], b1[1], f)))
            u_params.append((cur + f) / total_steps)
        cur += sub

    tail_yaw = math.radians(TAIL_YAW_DEG)
    axis_u = Vector((-math.sin(tail_yaw), 0.0, -math.cos(tail_yaw)))
    axis_n = Vector((math.cos(tail_yaw), 0.0, -math.sin(tail_yaw)))
    origin = Vector((-0.6, 0.0, -9.2))

    ring_segs = 16
    bm = bmesh.new()
    rings = []
    for tp, bp, u in zip(top_pts, bot_pts, u_params):
        cx = 0.5 * (tp[0] + bp[0])
        cy = 0.5 * (tp[1] + bp[1])
        hx = 0.5 * (tp[0] - bp[0])
        hy = 0.5 * (tp[1] - bp[1])
        half_thick = lerp(1.75, 1.18, u ** 0.72)
        swave = 3.2 * math.sin(u * math.pi) + 0.14 * (cy - 22.0) * u
        ring = []
        for k in range(ring_segs):
            th = (k / ring_segs) * math.tau
            ct, st = math.cos(th), math.sin(th)
            sgn_c = 1.0 if ct >= 0 else -1.0
            sgn_s = 1.0 if st >= 0 else -1.0
            edge_v = sgn_c * (abs(ct) ** 0.85)
            thick_v = sgn_s * (abs(st) ** 0.65)
            lx = cx + hx * edge_v
            ly = cy + hy * edge_v
            lz = swave + half_thick * thick_v
            p = origin + axis_u * lx + Vector((0.0, ly, 0.0)) + axis_n * lz
            ring.append(bm.verts.new(bl(p.x, p.y, p.z)))
        rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(ring_segs):
            k2 = (k + 1) % ring_segs
            bm.faces.new((r0[k], r0[k2], r1[k2], r1[k]))

    c0 = sum((v.co for v in rings[0]), Vector()) / ring_segs
    v0 = bm.verts.new(c0)
    for k in range(ring_segs):
        k2 = (k + 1) % ring_segs
        bm.faces.new((v0, rings[0][k2], rings[0][k]))

    tip_out = axis_u * 0.45
    mid_co = sum((vv.co for vv in rings[-1]), Vector()) / ring_segs
    tip_ring = [bm.verts.new(v.co.lerp(mid_co, 0.35) + bl(tip_out.x, 0.0, tip_out.z)) for v in rings[-1]]
    for k in range(ring_segs):
        k2 = (k + 1) % ring_segs
        bm.faces.new((rings[-1][k], rings[-1][k2], tip_ring[k2], tip_ring[k]))
    c1 = sum((v.co for v in tip_ring), Vector()) / ring_segs
    v1 = bm.verts.new(c1)
    for k in range(ring_segs):
        k2 = (k + 1) % ring_segs
        bm.faces.new((tip_ring[k], tip_ring[k2], v1))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Tail")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("Tail", mesh)
    bpy.context.collection.objects.link(obj)

    sub = obj.modifiers.new("SubSurf", 'SUBSURF')
    sub.levels = 1
    sub.render_levels = 1
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=sub.name)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()
    return obj


# ---------------------------------------------------------------------------
# 6. Bright Lively Eyes, Flush Nose, Sculpted Smile & Flush Eyelid Expressions
# ---------------------------------------------------------------------------

def create_eye_texture(size=512):
    """Radiant, lively Nintendo Pikachu eyes: deep warm espresso, chestnut lower iris & big sparkling catchlight!"""
    img = bpy.data.images.new("EyeTex", width=size, height=size, alpha=False)
    arr = np.zeros((size, size, 4), dtype=np.float32)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    u = (xx + 0.5) / size * 2.0 - 1.0  # -1..1
    v = (yy + 0.5) / size * 2.0 - 1.0  # -1..1 (+1 is top)

    r = np.sqrt(u * u + v * v)
    # Rich espresso-brown base (sRGB, then converted cleanly to linear!)
    cr = np.full_like(r, 0.105)
    cg = np.full_like(r, 0.055)
    cb = np.full_like(r, 0.048)

    # Warm honey-chestnut lower iris crescent (gives soul and warmth!)
    iris_ring = np.clip((0.86 - r) / 0.24, 0.0, 1.0) * np.clip((r - 0.14) / 0.28, 0.0, 1.0)
    lower_glow = np.clip((-v + 0.06) / 0.68, 0.0, 1.0) ** 1.25
    iris_w = iris_ring * lower_glow * 0.92
    cr += iris_w * 0.44
    cg += iris_w * 0.19
    cb += iris_w * 0.045

    # Soft sky upper rim bounce
    sky_w = np.clip((v - 0.16) / 0.65, 0.0, 1.0) * np.clip((0.85 - r) / 0.3, 0.0, 1.0) * 0.11
    cr += sky_w * 0.72
    cg += sky_w * 0.80
    cb += sky_w * 0.98

    # Single iconic crisp upper-left Nintendo catchlight (clean, NO distracting extra dots!)
    d1 = np.sqrt(((u + 0.22) / 0.30) ** 2 + ((v - 0.24) / 0.31) ** 2)
    h1 = np.clip((1.0 - d1) / 0.11, 0.0, 1.0)
    h1 = h1 * h1 * (3.0 - 2.0 * h1)

    hi = np.clip(h1, 0.0, 1.0)
    cr = cr * (1.0 - hi) + 1.00 * hi
    cg = cg * (1.0 - hi) + 0.995 * hi
    cb = cb * (1.0 - hi) + 0.96 * hi

    # Store in Linear space so Blender PNG export produces exact sRGB!
    arr[:, :, 0] = srgb_to_linear(cr)
    arr[:, :, 1] = srgb_to_linear(cg)
    arr[:, :, 2] = srgb_to_linear(cb)
    arr[:, :, 3] = 1.0
    img.pixels.foreach_set(arr.ravel())
    img.pack()
    return img


def make_eye_material(eye_img):
    mat = bpy.data.materials.new("Mat_Eye")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.09
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
        bsdf.inputs["Coat Roughness"].default_value = 0.04
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = eye_img
    tex.extension = 'EXTEND'
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.26
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_eye_mesh(name, center_dot, axis_dot, radius_dot, mat):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1.0)
    uv_layer = bm.loops.layers.uv.new("UVMap")

    fwd = axis_dot.normalized()
    right_v = Vector((1, 0, 0))
    right_v = (right_v - fwd * right_v.dot(fwd)).normalized()
    up_v = fwd.cross(right_v).normalized()
    if up_v.y < 0:
        up_v = -up_v

    for f in bm.faces:
        for loop in f.loops:
            n = loop.vert.co.normalized()
            u_local = n.dot(right_v)
            v_local = n.dot(up_v)
            if n.dot(fwd) < 0.0:
                u_uv, v_uv = 0.02, 0.02
            else:
                u_uv = clamp(0.5 + u_local * 0.78, 0.01, 0.99)
                v_uv = clamp(0.5 + v_local * 0.78, 0.01, 0.99)
            loop[uv_layer].uv = (u_uv, v_uv)

    for v in bm.verts:
        p = center_dot + v.co * radius_dot
        v.co = bl(p.x, p.y, p.z)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.data.materials.append(mat)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    bpy.context.collection.objects.link(obj)
    return obj


def make_solid_material(name, srgb_rgba, roughness=0.55, sheen=0.0):
    mat = bpy.data.materials.new(name)
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = srgb_tuple_to_linear(srgb_rgba)
    bsdf.inputs["Roughness"].default_value = roughness
    if sheen > 0 and "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
        bsdf.inputs["Sheen Roughness"].default_value = 0.65
    return mat


def create_nose_mesh(mat):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1.0)
    for v in bm.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        w = 0.80 * (1.0 + 0.34 * ny)
        h = 0.48
        d = 0.42
        x = nx * w
        y = 31.42 + ny * h
        ang = _find_angle_for_x(abs(x), y) * (1.0 if x >= 0 else -1.0)
        surf = body_surface(ang, y)
        z = surf.z + nz * d + 0.06
        v.co = bl(x, y, z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Nose")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new("Nose", mesh)
    obj.data.materials.append(mat)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    bpy.context.collection.objects.link(obj)
    return obj


def create_smile_mesh(mat):
    stations = []
    steps = 36
    for i in range(steps + 1):
        u = i / steps
        q = 2.0 * u - 1.0
        aq = abs(q)
        x = 3.45 * q
        y = 28.68 + 0.92 * (abs((aq - 0.48) / 0.52) ** 1.65) + 0.30 * (aq ** 6)
        ang = _find_angle_for_x(abs(x), y) * (1.0 if x >= 0 else -1.0)
        surf = body_surface(ang, y)
        taper = math.sqrt(max(0.06, 1.0 - (aq ** 10)))
        rad = 0.24 * taper
        stations.append((Vector((x, y, surf.z + 0.05)), rad, rad * 0.85))
    obj = create_tube_mesh("Mouth_Smile", stations, segs=12, up_hint=Vector((0, 0, 1)))
    obj.data.materials.append(mat)
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    return obj


def create_open_mouth_meshes(mat_inside, mat_tongue, mat_lip):
    """Crisp battle/happy open mouth ('아!') with upper W-lip rim, dark-red cavity & cute pink tongue."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=20, radius=1.0)
    for v in bm.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        # Classic rounded Pikachu shout/laugh D-shape (wider at top, softly rounded bottom)
        w = 2.45 * (1.0 + 0.16 * ny)
        h = 1.85
        x = nx * w
        y = 28.45 + ny * h
        ang = _find_angle_for_x(abs(x), y) * (1.0 if x >= 0 else -1.0)
        surf = body_surface(ang, y)
        z = surf.z + 0.09 + nz * 0.24
        v.co = bl(x, y, z)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Mouth_Open")
    bm.to_mesh(mesh)
    bm.free()
    mouth_obj = bpy.data.objects.new("Mouth_Open", mesh)
    mouth_obj.data.materials.append(mat_inside)
    mouth_obj.data.polygons.foreach_set("use_smooth", [True] * len(mouth_obj.data.polygons))
    bpy.context.collection.objects.link(mouth_obj)

    bm2 = bmesh.new()
    bmesh.ops.create_uvsphere(bm2, u_segments=24, v_segments=16, radius=1.0)
    for v in bm2.verts:
        nx, ny, nz = v.co.x, v.co.y, v.co.z
        x = nx * 1.55
        y = 27.62 + ny * 0.88
        ang = _find_angle_for_x(abs(x), y) * (1.0 if x >= 0 else -1.0)
        surf = body_surface(ang, y)
        z = surf.z + 0.23 + nz * 0.18
        v.co = bl(x, y, z)
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    mesh2 = bpy.data.meshes.new("Mouth_Tongue")
    bm2.to_mesh(mesh2)
    bm2.free()
    tongue_obj = bpy.data.objects.new("Mouth_Tongue", mesh2)
    tongue_obj.data.materials.append(mat_tongue)
    tongue_obj.data.polygons.foreach_set("use_smooth", [True] * len(tongue_obj.data.polygons))
    bpy.context.collection.objects.link(tongue_obj)

    # Crisp dark upper-lip arc framing the open mouth cleanly
    lip_stations = []
    for k in range(25):
        q = (k / 24.0) * 2.0 - 1.0
        aq = abs(q)
        x = 2.85 * q
        y = 29.75 + 0.42 * (abs((aq - 0.5) / 0.5) ** 1.5) - 0.35 * (aq ** 3)
        ang = _find_angle_for_x(abs(x), y) * (1.0 if x >= 0 else -1.0)
        surf = body_surface(ang, y)
        rad = 0.22 * math.sqrt(max(0.12, 1.0 - aq ** 8))
        lip_stations.append((Vector((x, y, surf.z + 0.18)), rad, rad * 0.85))
    lip_obj = create_tube_mesh("Mouth_OpenLip", lip_stations, segs=10, up_hint=Vector((0, 0, 1)))
    lip_obj.data.materials.append(mat_lip)
    lip_obj.data.polygons.foreach_set("use_smooth", [True] * len(lip_obj.data.polygons))

    return mouth_obj, tongue_obj, lip_obj


def create_eyelid_expressions(mat_yellow, mat_dark):
    """
    Build FLUSH face-conforming eyelid patches (zero ping-pong ball bulge!) + crisp
    dark-brown >< squint chevrons & ^^ happy blink arcs!
    """
    squint_objs = []
    blink_objs = []
    for side in (1, -1):
        sfx = "L" if side > 0 else "R"
        ea = EYE_AXIS_L if side > 0 else EYE_AXIS_R
        # Compute eye surface center angle & height directly on the smooth raw head surface!
        a_center = _find_angle_for_x(5.65, 34.48) * side
        y_center = 34.48

        def make_flush_lid(name):
            """Elliptical patch conforming cleanly to body_surface_raw (hides the shallow eye socket flush!)."""
            bm = bmesh.new()
            u_segs, r_rings = 32, 10
            p_c = body_surface_raw(a_center, y_center) + ea * 0.08
            vc = bm.verts.new(bl(p_c.x, p_c.y, p_c.z))
            rings = []
            for ri in range(1, r_rings + 1):
                rf = ri / r_rings
                ring = []
                for ui in range(u_segs):
                    th = (ui / u_segs) * math.tau
                    da = math.cos(th) * 0.30 * rf
                    dy = math.sin(th) * 2.45 * rf
                    # Feather outer edge smoothly INTO the cheek surface so zero visible rim!
                    offset = 0.10 * (1.0 - rf * rf) - 0.18 * (rf ** 3)
                    p = body_surface_raw(a_center + da, y_center + dy) + ea * offset
                    ring.append(bm.verts.new(bl(p.x, p.y, p.z)))
                rings.append(ring)
            for ui in range(u_segs):
                u2 = (ui + 1) % u_segs
                bm.faces.new((vc, rings[0][ui], rings[0][u2]))
            for ri in range(r_rings - 1):
                r0, r1 = rings[ri], rings[ri + 1]
                for ui in range(u_segs):
                    u2 = (ui + 1) % u_segs
                    bm.faces.new((r0[ui], r1[ui], r1[u2], r0[u2]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            m = bpy.data.meshes.new(name)
            bm.to_mesh(m)
            bm.free()
            o = bpy.data.objects.new(name, m)
            o.data.materials.append(mat_yellow)
            o.data.polygons.foreach_set("use_smooth", [True] * len(o.data.polygons))
            bpy.context.collection.objects.link(o)
            return o

        lid_sq = make_flush_lid(f"LidSquint_{sfx}")
        lid_bl = make_flush_lid(f"LidBlink_{sfx}")

        # Cute >< chevron squint built as TWO crisp clean tubes (upper & lower stroke)
        # so there is zero sharp-corner normal flip!
        v_top = (side *  0.15,  1.15)
        v_mid = (side * -0.14,  0.00)
        v_bot = (side *  0.15, -1.12)
        for seg_idx, (p0, p1) in enumerate([(v_top, v_mid), (v_mid, v_bot)]):
            seg_st = []
            for k in range(8):
                f = k / 7.0
                da = lerp(p0[0], p1[0], f)
                dy = lerp(p0[1], p1[1], f)
                pt = body_surface_raw(a_center + da, y_center + dy) + ea * 0.34
                rad = 0.28 * (0.85 + 0.15 * math.sin(f * math.pi))
                seg_st.append((pt, rad, rad * 0.85))
            arc_sq = create_tube_mesh(f"ArcSquint_{sfx}_{seg_idx}", seg_st, segs=12, up_hint=ea)
            arc_sq.data.materials.append(mat_dark)
            arc_sq.data.polygons.foreach_set("use_smooth", [True] * len(arc_sq.data.polygons))
            squint_objs.append(arc_sq)

        # Cute happy curved ^^ blink arc cleanly proud of the flush lid surface!
        bl_stations = []
        for k in range(15):
            t = (k / 14.0) * 2.0 - 1.0
            da = t * 0.175
            dy = -0.30 + 0.88 * (1.0 - t * t)
            pt = body_surface_raw(a_center + da, y_center + dy) + ea * 0.34
            rad = 0.28 * math.sqrt(max(0.18, 1.0 - t * t * 0.76))
            bl_stations.append((pt, rad, rad * 0.84))
        arc_bl = create_tube_mesh(f"ArcBlink_{sfx}", bl_stations, segs=12, up_hint=ea)
        arc_bl.data.materials.append(mat_dark)
        arc_bl.data.polygons.foreach_set("use_smooth", [True] * len(arc_bl.data.polygons))

        squint_objs.append(lid_sq)
        blink_objs.extend([lid_bl, arc_bl])

    return squint_objs, blink_objs


# ---------------------------------------------------------------------------
# 7. BVHTree Geometric Crevice AO + High-Res Linear-Correct UV Texture Baker
# ---------------------------------------------------------------------------

def compute_vertex_ao(obj, extra_occluders=(), num_rays=20, max_dist_dot=8.5):
    t_ao = time.time()
    bm = bmesh.new()
    for o in [obj, *extra_occluders]:
        bm.from_mesh(o.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bvh = BVHTree.FromBMesh(bm)
    bm.free()

    golden = math.pi * (3.0 - math.sqrt(5.0))
    hemi_dirs = []
    for i in range(num_rays):
        z = 0.15 + 0.85 * ((i + 0.5) / num_rays)
        r = math.sqrt(max(0.0, 1.0 - z * z))
        th = golden * i
        hemi_dirs.append((r * math.cos(th), r * math.sin(th), z))

    max_dist = max_dist_dot * SCALE
    eps = 0.08 * SCALE
    mesh = obj.data
    n_verts = len(mesh.vertices)
    ao = np.ones(n_verts, dtype=np.float32)

    for i, v in enumerate(mesh.vertices):
        n = v.normal.normalized()
        up = Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))
        t1 = n.cross(up).normalized()
        t2 = n.cross(t1).normalized()
        origin = v.co + n * eps
        occ = 0.0
        for dx, dy, dz in hemi_dirs:
            ray_d = t1 * dx + t2 * dy + n * dz
            loc, _nrm, _idx, dist = bvh.ray_cast(origin, ray_d, max_dist)
            if loc is not None:
                occ += (1.0 - dist / max_dist) ** 1.25
        # Keep AO gentle & clean (0.45..1.0) so Pikachu stays bright, sunny & fresh!
        ao[i] = clamp(1.0 - (occ / num_rays) * 0.78, 0.42, 1.0)

    adj = [[] for _ in range(n_verts)]
    for e in mesh.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj[a].append(b)
        adj[b].append(a)
    for _ in range(2):
        nxt = ao.copy()
        for i in range(n_verts):
            nb = adj[i]
            if nb:
                nxt[i] = 0.55 * ao[i] + 0.45 * float(np.mean(ao[nb]))
        ao = nxt

    print(f"[AO] {obj.name}: {n_verts} verts in {time.time() - t_ao:.2f}s (min={ao.min():.2f}, mean={ao.mean():.2f})")
    return ao


def smart_unwrap(obj):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.012)
    bpy.ops.object.mode_set(mode='OBJECT')


def bake_procedural_texture(obj, ao_verts, tex_size=1024, kind="body"):
    t_bk = time.time()
    smart_unwrap(obj)
    mesh = obj.data
    mesh.calc_loop_triangles()
    uv_layer = mesh.uv_layers.active.data

    pos_x = np.zeros((tex_size, tex_size), dtype=np.float32)
    pos_y = np.zeros((tex_size, tex_size), dtype=np.float32)
    pos_z = np.zeros((tex_size, tex_size), dtype=np.float32)
    ao_map = np.ones((tex_size, tex_size), dtype=np.float32)
    mask = np.zeros((tex_size, tex_size), dtype=np.bool_)

    verts_dot = np.array([to_dot(v.co) for v in mesh.vertices], dtype=np.float32)

    for tri in mesh.loop_triangles:
        vi0, vi1, vi2 = tri.vertices[0], tri.vertices[1], tri.vertices[2]
        li0, li1, li2 = tri.loops[0], tri.loops[1], tri.loops[2]
        u0, v0 = uv_layer[li0].uv.x * (tex_size - 1), uv_layer[li0].uv.y * (tex_size - 1)
        u1, v1 = uv_layer[li1].uv.x * (tex_size - 1), uv_layer[li1].uv.y * (tex_size - 1)
        u2, v2 = uv_layer[li2].uv.x * (tex_size - 1), uv_layer[li2].uv.y * (tex_size - 1)

        min_x = max(0, int(math.floor(min(u0, u1, u2))))
        max_x = min(tex_size - 1, int(math.ceil(max(u0, u1, u2))))
        min_y = max(0, int(math.floor(min(v0, v1, v2))))
        max_y = min(tex_size - 1, int(math.ceil(max(v0, v1, v2))))
        if max_x < min_x or max_y < min_y:
            continue

        denom = (v1 - v2) * (u0 - u2) + (u2 - u1) * (v0 - v2)
        if abs(denom) < 1e-8:
            continue

        xs = np.arange(min_x, max_x + 1, dtype=np.float32) + 0.5
        ys = np.arange(min_y, max_y + 1, dtype=np.float32) + 0.5
        gx, gy = np.meshgrid(xs, ys)

        w0 = ((v1 - v2) * (gx - u2) + (u2 - u1) * (gy - v2)) / denom
        w1 = ((v2 - v0) * (gx - u2) + (u0 - u2) * (gy - v2)) / denom
        w2 = 1.0 - w0 - w1

        inside = (w0 >= -0.02) & (w1 >= -0.02) & (w2 >= -0.02)
        if not np.any(inside):
            continue

        p0, p1, p2 = verts_dot[vi0], verts_dot[vi1], verts_dot[vi2]
        a0, a1, a2 = ao_verts[vi0], ao_verts[vi1], ao_verts[vi2]

        mask[min_y:max_y + 1, min_x:max_x + 1] |= inside
        pos_x[min_y:max_y + 1, min_x:max_x + 1][inside] = (w0 * p0[0] + w1 * p1[0] + w2 * p2[0])[inside]
        pos_y[min_y:max_y + 1, min_x:max_x + 1][inside] = (w0 * p0[1] + w1 * p1[1] + w2 * p2[1])[inside]
        pos_z[min_y:max_y + 1, min_x:max_x + 1][inside] = (w0 * p0[2] + w1 * p1[2] + w2 * p2[2])[inside]
        ao_map[min_y:max_y + 1, min_x:max_x + 1][inside] = (w0 * a0 + w1 * a1 + w2 * a2)[inside]

    # Compose in clean sRGB space first, then convert exact sRGB -> Linear before writing to img.pixels!
    # Radiant, bright, cheerful canary-lemon Pikachu yellow (#ffe338 — matches Nintendo / v58!)
    R = np.full((tex_size, tex_size), 1.000, dtype=np.float32)
    G = np.full((tex_size, tex_size), 0.898, dtype=np.float32)
    B = np.full((tex_size, tex_size), 0.220, dtype=np.float32)

    if kind == "body":
        ax = np.abs(pos_x)

        # Gentle sunny crown highlight tint (very soft, NO harsh plastic spot!)
        crown = np.clip((pos_y - 35.0) / 9.5, 0.0, 1.0) * 0.045
        G = np.clip(G + crown * 0.65, 0.0, 1.0)
        B = np.clip(B + crown * 1.15, 0.0, 1.0)

        # Flush Red Cheeks right diagonally below the eyes (vivid coral-red #ee3220)
        cheek_c = body_surface(0.91, 29.75)
        dcx = ax - abs(cheek_c.x)
        dcy = pos_y - 29.75
        dcz = pos_z - cheek_c.z
        dist_cheek = np.sqrt((dcx * 0.92) ** 2 + (dcy * 1.02) ** 2 + (dcz * 0.92) ** 2)
        cheek_mask = np.clip((2.58 - dist_cheek) / 0.30, 0.0, 1.0) * (pos_z > 4.5)
        cheek_mask = cheek_mask * cheek_mask * (3.0 - 2.0 * cheek_mask)
        R = R * (1.0 - cheek_mask) + 0.935 * cheek_mask
        G = G * (1.0 - cheek_mask) + 0.190 * cheek_mask
        B = B * (1.0 - cheek_mask) + 0.120 * cheek_mask

        # Crisp Diagonal Black Ear Tips (#1c1210)
        ear_proj = (pos_y - 38.2) * 0.72 + (ax - 5.0) * 0.66 - (pos_z + 0.5) * 0.22
        ear_region = (pos_y > 41.5) & (ax > 7.5)
        tip_mask = np.clip((ear_proj - 12.60) / 0.28, 0.0, 1.0) * ear_region
        tip_mask = tip_mask * tip_mask * (3.0 - 2.0 * tip_mask)
        R = R * (1.0 - tip_mask) + 0.115 * tip_mask
        G = G * (1.0 - tip_mask) + 0.072 * tip_mask
        B = B * (1.0 - tip_mask) + 0.065 * tip_mask

        # Two Graceful Curved Cocoa-Brown Back Stripes (#7f3b18)
        back_side = (pos_z < -3.5) & (pos_y > 8.0) & (pos_y < 23.0)
        stripe_x_fade = np.clip((9.8 - ax) / 1.35, 0.0, 1.0)
        stripe_x_fade = stripe_x_fade * stripe_x_fade * (3.0 - 2.0 * stripe_x_fade)
        y_s1 = 17.5 + 0.018 * (ax ** 2)
        h_s1 = 1.45 * (0.45 + 0.55 * stripe_x_fade)
        m_s1 = np.clip((h_s1 - np.abs(pos_y - y_s1)) / 0.25, 0.0, 1.0) * stripe_x_fade * back_side
        y_s2 = 11.8 + 0.015 * (ax ** 2)
        h_s2 = 1.60 * (0.45 + 0.55 * stripe_x_fade)
        m_s2 = np.clip((h_s2 - np.abs(pos_y - y_s2)) / 0.25, 0.0, 1.0) * stripe_x_fade * back_side
        stripe_mask = np.clip(m_s1 + m_s2, 0.0, 1.0)
        stripe_mask = stripe_mask * stripe_mask * (3.0 - 2.0 * stripe_mask)
        R = R * (1.0 - stripe_mask) + 0.500 * stripe_mask
        G = G * (1.0 - stripe_mask) + 0.230 * stripe_mask
        B = B * (1.0 - stripe_mask) + 0.095 * stripe_mask

        # Gentle warm neck shadow under the chin
        neck_sh = np.exp(-(((pos_y - 23.2) / 1.25) ** 2)) * np.exp(-((ax / 6.2) ** 2)) * np.clip((pos_z - 2.2) / 5.0, 0.0, 1.0)
        ao_map = np.clip(ao_map - 0.14 * neck_sh, 0.38, 1.0)

    elif kind == "tail":
        tail_yaw = math.radians(TAIL_YAW_DEG)
        ux, uz = -math.sin(tail_yaw), -math.cos(tail_yaw)
        along = (pos_x + 0.6) * ux + (pos_z + 9.2) * uz
        zig = 0.72 * np.sin((pos_y - 12.0) * 1.35)
        brown_mask = np.clip((9.15 + zig - along) / 0.26, 0.0, 1.0)
        brown_mask = brown_mask * brown_mask * (3.0 - 2.0 * brown_mask)
        R = R * (1.0 - brown_mask) + 0.490 * brown_mask
        G = G * (1.0 - brown_mask) + 0.225 * brown_mask
        B = B * (1.0 - brown_mask) + 0.092 * brown_mask

    # Warm Sunny Apricot Crevice AO (gentle, clean, bright — NEVER dark butterscotch or olive!)
    ao_inv = np.clip(1.0 - ao_map, 0.0, 1.0) * 0.50
    R = R * (1.0 - ao_inv * 0.05)
    G = G * (1.0 - ao_inv * 0.30)
    B = B * (1.0 - ao_inv * 0.65)

    # Dilate painted islands 6px into UV gutter (zero seam bleeding!)
    for _ in range(6):
        inv = ~mask
        if not np.any(inv):
            break
        sum_r = np.zeros_like(R)
        sum_g = np.zeros_like(G)
        sum_b = np.zeros_like(B)
        cnt = np.zeros((tex_size, tex_size), dtype=np.float32)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            sm = np.roll(mask, (dy, dx), axis=(0, 1))
            if dy == 1: sm[0, :] = False
            if dy == -1: sm[-1, :] = False
            if dx == 1: sm[:, 0] = False
            if dx == -1: sm[:, -1] = False
            add = inv & sm
            sum_r[add] += np.roll(R, (dy, dx), axis=(0, 1))[add]
            sum_g[add] += np.roll(G, (dy, dx), axis=(0, 1))[add]
            sum_b[add] += np.roll(B, (dy, dx), axis=(0, 1))[add]
            cnt[add] += 1.0
        upd = cnt > 0
        R[upd] = sum_r[upd] / cnt[upd]
        G[upd] = sum_g[upd] / cnt[upd]
        B[upd] = sum_b[upd] / cnt[upd]
        mask |= upd

    unused = ~mask
    R[unused], G[unused], B[unused] = 1.000, 0.898, 0.220

    # Convert exact sRGB -> Linear for Blender's float pixel buffer so exported PNG is vibrant sRGB!
    img = bpy.data.images.new(f"Tex_{obj.name}", width=tex_size, height=tex_size, alpha=False)
    arr = np.empty((tex_size, tex_size, 4), dtype=np.float32)
    arr[:, :, 0] = srgb_to_linear(R)
    arr[:, :, 1] = srgb_to_linear(G)
    arr[:, :, 2] = srgb_to_linear(B)
    arr[:, :, 3] = 1.0
    img.pixels.foreach_set(arr.ravel())
    img.pack()

    mat = bpy.data.materials.new(f"Mat_{obj.name}")
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.72
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.22
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = 0.45
        bsdf.inputs["Sheen Roughness"].default_value = 0.62
        bsdf.inputs["Sheen Tint"].default_value = srgb_tuple_to_linear((1.0, 0.96, 0.78, 1.0))
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    obj.data.materials.clear()
    obj.data.materials.append(mat)
    print(f"[Bake] {obj.name} ({tex_size}x{tex_size}) in {time.time() - t_bk:.2f}s")
    return mat


# ---------------------------------------------------------------------------
# 8. Clean Game-Ready Armature + Smooth Capsule Weight Painting + World-Aimed Poses
# ---------------------------------------------------------------------------

BONE_DEFS = [
    ("Root",       None,        ( 0.0,  0.0,  0.0), ( 0.0,  4.5,  0.0)),
    ("Pelvis",     "Root",      ( 0.0,  9.5, -1.5), ( 0.0, 14.2, -1.0)),
    ("Spine",      "Pelvis",    ( 0.0, 14.2, -1.0), ( 0.0, 18.8, -0.3)),
    ("Chest",      "Spine",     ( 0.0, 18.8, -0.3), ( 0.0, 23.0,  0.2)),
    ("Neck",       "Chest",     ( 0.0, 23.0,  0.2), ( 0.0, 25.8,  0.6)),
    ("Head",       "Neck",      ( 0.0, 25.8,  0.6), ( 0.0, 42.0,  1.0)),

    ("EarBase.L",  "Head",      ( 5.5, 38.6, -0.5), (12.0, 46.2, -3.5)),
    ("EarTip.L",   "EarBase.L", (12.0, 46.2, -3.5), (18.8, 51.8, -7.2)),
    ("EarBase.R",  "Head",      (-5.5, 38.6, -0.5), (-12.0, 46.2, -3.5)),
    ("EarTip.R",   "EarBase.R", (-12.0, 46.2, -3.5), (-18.8, 51.8, -7.2)),

    # Compact cute Pikachu arms (matching relaxed downward-outward bind pose!)
    ("UpperArm.L", "Chest",     ( 7.3, 19.2,  1.8), (10.9, 15.1,  4.3)),
    ("Forearm.L",  "UpperArm.L",(10.9, 15.1,  4.3), (13.2, 12.1,  6.5)),
    ("Hand.L",     "Forearm.L", (13.2, 12.1,  6.5), (15.1, 10.2,  7.9)),
    ("UpperArm.R", "Chest",     (-7.3, 19.2,  1.8), (-10.9, 15.1,  4.3)),
    ("Forearm.R",  "UpperArm.R",(-10.9, 15.1,  4.3), (-13.2, 12.1,  6.5)),
    ("Hand.R",     "Forearm.R", (-13.2, 12.1,  6.5), (-15.1, 10.2,  7.9)),

    # Legs & Feet
    ("Thigh.L",    "Pelvis",    ( 6.6,  9.8, -1.8), ( 7.2,  5.5,  0.2)),
    ("Shin.L",     "Thigh.L",   ( 7.2,  5.5,  0.2), ( 7.2,  2.2, -1.4)),
    ("Foot.L",     "Shin.L",    ( 7.2,  2.2, -1.4), ( 8.9,  1.0,  5.6)),
    ("Thigh.R",    "Pelvis",    (-6.6,  9.8, -1.8), (-7.2,  5.5,  0.2)),
    ("Shin.R",     "Thigh.R",   (-7.2,  5.5,  0.2), (-7.2,  2.2, -1.4)),
    ("Foot.R",     "Shin.R",    (-7.2,  2.2, -1.4), (-8.9,  1.0,  5.6)),

    # Tail (3-bone chain aligned to TAIL_YAW_DEG=34° sturdy hip pivot)
    ("Tail.001",   "Pelvis",    (-0.6, 10.4, -9.2), (-4.9, 16.6, -16.4)),
    ("Tail.002",   "Tail.001",  (-4.9, 16.6, -16.4), (-10.0, 24.4, -24.0)),
    ("Tail.003",   "Tail.002",  (-10.0, 24.4, -24.0), (-16.5, 33.0, -33.5)),
]


def create_armature():
    arm_data = bpy.data.armatures.new("PikachuRig")
    arm_obj = bpy.data.objects.new("PikachuRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)

    bpy.ops.object.select_all(action='DESELECT')
    arm_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')

    ebones = {}
    for name, parent, h_dot, t_dot in BONE_DEFS:
        eb = arm_data.edit_bones.new(name)
        eb.head = bl(*h_dot)
        eb.tail = bl(*t_dot)
        eb.use_deform = (name != "Root")
        if parent:
            eb.parent = ebones[parent]
        ebones[name] = eb

    bpy.ops.object.mode_set(mode='OBJECT')
    return arm_obj


def dist_point_to_segment(p, a, b):
    ab = b - a
    l2 = ab.length_squared
    if l2 < 1e-10:
        return (p - a).length, 0.0
    t = clamp((p - a).dot(ab) / l2, 0.0, 1.0)
    proj = a + ab * t
    return (p - proj).length, t


def bind_body_weights(body_obj, arm_obj):
    mesh = body_obj.data
    n_verts = len(mesh.vertices)
    deform_bones = [b for b in BONE_DEFS if b[0] != "Root" and not b[0].startswith("Tail.")]
    b_names = [b[0] for b in deform_bones]
    b_segs = [(Vector(b[2]), Vector(b[3])) for b in deform_bones]
    name_to_idx = {n: i for i, n in enumerate(b_names)}

    bone_soft = {
        "Pelvis": 4.2, "Spine": 4.0, "Chest": 4.2, "Neck": 2.6, "Head": 6.5,
        "EarBase.L": 2.3, "EarTip.L": 2.0, "EarBase.R": 2.3, "EarTip.R": 2.0,
        "UpperArm.L": 2.2, "Forearm.L": 1.9, "Hand.L": 1.7,
        "UpperArm.R": 2.2, "Forearm.R": 1.9, "Hand.R": 1.7,
        "Thigh.L": 3.5, "Shin.L": 2.5, "Foot.L": 2.6,
        "Thigh.R": 3.5, "Shin.R": 2.5, "Foot.R": 2.6,
    }

    W = np.zeros((n_verts, len(b_names)), dtype=np.float32)

    for vi, v in enumerate(mesh.vertices):
        x, y, z = to_dot(v.co)
        p = Vector((x, y, z))
        ax = abs(x)

        is_ear = (y > 39.2 and ax > 5.8 and (y - 39.2) + (ax - 5.8) * 0.7 > 1.9)
        is_arm = (ax > 8.6 and 10.5 < y < 22.5 and z > -1.5)

        for bi, bname in enumerate(b_names):
            if bname.endswith(".L") and x < -0.5:
                continue
            if bname.endswith(".R") and x > 0.5:
                continue
            if bname.startswith("Ear") and not is_ear and y < 38.0:
                continue
            if bname.startswith(("UpperArm", "Forearm", "Hand")):
                if y > 24.0 or y < 9.5 or ax < 6.2:
                    continue
            if bname in ("Head", "Neck") and is_arm:
                continue
            if bname == "Head" and y < 22.5:
                continue
            if bname.startswith(("Thigh", "Shin", "Foot")) and y > 16.0:
                continue
            if bname.startswith(("Shin", "Foot")) and y > 9.5:
                continue
            if bname in ("Pelvis", "Spine", "Chest") and (ax > 10.2 and 11.5 < y < 22.8):
                continue
            if bname in ("Pelvis", "Spine") and y < 4.5:
                continue

            a, b = b_segs[bi]
            d, _t = dist_point_to_segment(p, a, b)
            s = bone_soft[bname]
            w = math.exp(-((d / s) ** 2.35))
            if is_ear and bname.startswith("Ear"):
                w *= 4.0
            if is_arm and bname.startswith(("UpperArm", "Forearm", "Hand")):
                w *= 5.5
            if y > 26.5 and not is_ear and bname == "Head":
                w *= 8.0
            if y < 5.5 and bname.startswith(("Shin", "Foot")):
                w *= 4.5
            W[vi, bi] = w

        s_tot = W[vi].sum()
        if s_tot > 1e-8:
            W[vi] /= s_tot
        else:
            W[vi, name_to_idx["Chest"]] = 1.0

    adj = [[] for _ in range(n_verts)]
    for e in mesh.edges:
        a, b = e.vertices[0], e.vertices[1]
        adj[a].append(b)
        adj[b].append(a)
    for _ in range(3):
        W_next = W.copy()
        for i in range(n_verts):
            nb = adj[i]
            if nb:
                W_next[i] = 0.55 * W[i] + 0.45 * W[nb].mean(axis=0)
        for i in range(n_verts):
            row = W_next[i]
            top4 = np.argpartition(row, -4)[-4:]
            mask4 = np.zeros_like(row)
            mask4[top4] = row[top4]
            s_tot = mask4.sum()
            W_next[i] = mask4 / s_tot if s_tot > 1e-8 else row
        W = W_next

    body_obj.vertex_groups.clear()
    vgs = [body_obj.vertex_groups.new(name=n) for n in b_names]
    for vi in range(n_verts):
        row = W[vi]
        for bi in np.where(row > 0.005)[0]:
            vgs[bi].add([vi], float(row[bi]), 'REPLACE')

    body_obj.parent = arm_obj
    mod = body_obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm_obj


def bind_rigid_to_bone(obj, arm_obj, bone_name):
    obj.vertex_groups.clear()
    vg = obj.vertex_groups.new(name=bone_name)
    vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    obj.parent = arm_obj
    mod = obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm_obj


def bind_tail_weights(tail_obj, arm_obj):
    tail_bones = [b for b in BONE_DEFS if b[0].startswith("Tail.")]
    b_names = [b[0] for b in tail_bones]
    b_segs = [(Vector(b[2]), Vector(b[3])) for b in tail_bones]
    tail_obj.vertex_groups.clear()
    vgs = [tail_obj.vertex_groups.new(name=n) for n in b_names]
    for vi, v in enumerate(tail_obj.data.vertices):
        p = Vector(to_dot(v.co))
        ws = []
        for a, b in b_segs:
            d, _ = dist_point_to_segment(p, a, b)
            ws.append(math.exp(-((d / 4.4) ** 2.0)))
        tot = sum(ws) or 1.0
        for bi, w in enumerate(ws):
            if w / tot > 0.01:
                vgs[bi].add([vi], w / tot, 'REPLACE')
    tail_obj.parent = arm_obj
    mod = tail_obj.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm_obj


def aim_bone_world(arm_obj, bname, target_dir_dot):
    """
    Rotate pose bone so its length axis (+Y) points along target_dir_dot (in dot-unit Y-up world space)
    using shortest-arc quaternion! Zero Euler-sign guesswork!
    """
    bpy.context.view_layer.update()
    pb = arm_obj.pose.bones[bname]
    pb.rotation_mode = 'QUATERNION'
    # Current bone direction in armature space (Blender Z-up)
    cur_dir = (pb.tail - pb.head).normalized()
    tgt_dir = bl_dir(*target_dir_dot).normalized()
    q_delta = cur_dir.rotation_difference(tgt_dir)
    # Convert world delta into bone-local delta: new_mat = q_delta @ cur_mat
    bone_rot_arm = pb.matrix.to_quaternion()
    q_local = bone_rot_arm.inverted() @ q_delta @ bone_rot_arm
    pb.rotation_quaternion = (pb.rotation_quaternion @ q_local).normalized()
    bpy.context.view_layer.update()


def rotate_bone_world_axis(arm_obj, bname, axis_dot, angle_deg):
    """Apply an intuitive world-space (dot-unit Y-up) axis-angle rotation to a pose bone."""
    bpy.context.view_layer.update()
    pb = arm_obj.pose.bones[bname]
    pb.rotation_mode = 'QUATERNION'
    q_delta = Quaternion(bl_dir(*axis_dot).normalized(), math.radians(angle_deg))
    bone_rot_arm = pb.matrix.to_quaternion()
    q_local = bone_rot_arm.inverted() @ q_delta @ bone_rot_arm
    pb.rotation_quaternion = (pb.rotation_quaternion @ q_local).normalized()
    bpy.context.view_layer.update()


def build_pose_action(arm_obj, action_name, pose_fn):
    """Build an independent Action clip (with use_fake_user=True) so glTF exports every pose cleanly!"""
    act = bpy.data.actions.new(name=action_name)
    act.use_fake_user = True
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = act

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='POSE')

    for pb in arm_obj.pose.bones:
        pb.rotation_mode = 'QUATERNION'
        pb.location = (0, 0, 0)
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.scale = (1, 1, 1)
    bpy.context.view_layer.update()

    # Apply procedural world-space posing function
    pose_fn(arm_obj)
    bpy.context.view_layer.update()

    for frame in (1, 20):
        bpy.context.scene.frame_set(frame)
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="location", frame=frame)
            pb.keyframe_insert(data_path="rotation_quaternion", frame=frame)

    bpy.ops.object.mode_set(mode='OBJECT')
    return act


def setup_poses(arm_obj):
    # Note on dot-unit world axes: +X = Pikachu's Left (viewer's Right), +Y = Up, +Z = Forward!
    # Right-hand rule around +X: positive angle pitches FORWARD (+Y -> +Z)!
    # Right-hand rule around +Y: positive angle turns LEFT (+Z -> +X)!

    def pose_idle(arm):
        # Adorable v58 / 2D-original bipedal idle:
        # Arms gently tucked downward & inward across the chest with cute paws pointing softly inward-down!
        aim_bone_world(arm, "UpperArm.L", ( 0.12, -0.78,  0.62))
        aim_bone_world(arm, "Forearm.L",  (-0.56, -0.45,  0.69))
        aim_bone_world(arm, "Hand.L",     (-0.72, -0.50,  0.48))

        aim_bone_world(arm, "UpperArm.R", (-0.12, -0.78,  0.62))
        aim_bone_world(arm, "Forearm.R",  ( 0.56, -0.45,  0.69))
        aim_bone_world(arm, "Hand.R",     ( 0.72, -0.50,  0.48))

        # Slight charming ear asymmetry (Right ear angled slightly further back, matching v58!)
        rotate_bone_world_axis(arm, "EarBase.R", (1, 0, 0), -11)
        rotate_bone_world_axis(arm, "EarTip.R",  (1, 0, 0), -6)
        rotate_bone_world_axis(arm, "EarBase.L", (1, 0, 0), 3)

    def pose_run(arm):
        # Dynamic stretched 4-leg quadruped run (matching 2D original 'run'!)
        arm.pose.bones["Root"].location = (0, -2.6 * SCALE, 0)
        rotate_bone_world_axis(arm, "Pelvis", (1, 0, 0), 54)
        rotate_bone_world_axis(arm, "Spine",  (1, 0, 0), 14)
        rotate_bone_world_axis(arm, "Chest",  (1, 0, 0),  8)
        rotate_bone_world_axis(arm, "Neck",   (1, 0, 0), -34)
        rotate_bone_world_axis(arm, "Head",   (1, 0, 0), -34)
        # Ears streaming sleekly backward with speed!
        rotate_bone_world_axis(arm, "EarBase.L", (1, 0, 0), -34)
        rotate_bone_world_axis(arm, "EarBase.R", (1, 0, 0), -38)
        # Front legs striding forward-down!
        aim_bone_world(arm, "UpperArm.L", ( 0.08, -0.62,  0.78))
        aim_bone_world(arm, "Forearm.L",  ( 0.02, -0.75,  0.66))
        aim_bone_world(arm, "Hand.L",     ( 0.00, -0.25,  0.97))

        aim_bone_world(arm, "UpperArm.R", (-0.12, -0.92,  0.38))
        aim_bone_world(arm, "Forearm.R",  (-0.05, -0.96, -0.26))
        aim_bone_world(arm, "Hand.R",     ( 0.00, -0.35,  0.93))
        # Hind legs kicking dynamically back!
        aim_bone_world(arm, "Thigh.L",    ( 0.08, -0.60, -0.80))
        aim_bone_world(arm, "Shin.L",     ( 0.04, -0.75, -0.66))
        aim_bone_world(arm, "Foot.L",     ( 0.04, -0.92, -0.38))

        aim_bone_world(arm, "Thigh.R",    (-0.08, -0.86,  0.50))
        aim_bone_world(arm, "Shin.R",     (-0.04, -0.70, -0.70))
        aim_bone_world(arm, "Foot.R",     (-0.04, -0.25,  0.97))
        # Tail streaming back dynamically!
        rotate_bone_world_axis(arm, "Tail.001", (1, 0, 0), -42)
        rotate_bone_world_axis(arm, "Tail.002", (1, 0, 0), -18)

    def pose_attack(arm):
        # Energetic paw swipe attack (matching 2D 'atk1'/'power1'!)
        arm.pose.bones["Root"].location = (0, -0.6 * SCALE, 0)
        rotate_bone_world_axis(arm, "Pelvis", (0, 1, 0), -20)
        rotate_bone_world_axis(arm, "Pelvis", (1, 0, 0), 10)
        rotate_bone_world_axis(arm, "Spine",  (0, 1, 0), -16)
        rotate_bone_world_axis(arm, "Chest",  (0, 1, 0), -12)
        rotate_bone_world_axis(arm, "Head",   (0, 1, 0), 38)
        rotate_bone_world_axis(arm, "Head",   (1, 0, 0), -8)
        rotate_bone_world_axis(arm, "EarBase.L", (1, 0, 0), -16)
        rotate_bone_world_axis(arm, "EarBase.R", (1, 0, 0), -22)
        # Right paw slashing wide forward & up!
        aim_bone_world(arm, "UpperArm.R", (-0.30,  0.18,  0.94))
        aim_bone_world(arm, "Forearm.R",  ( 0.15,  0.22,  0.96))
        aim_bone_world(arm, "Hand.R",     ( 0.25,  0.10,  0.96))
        # Left arm pulled back for dynamic counterbalance!
        aim_bone_world(arm, "UpperArm.L", ( 0.78, -0.35, -0.52))
        aim_bone_world(arm, "Forearm.L",  ( 0.55, -0.25,  0.80))
        # Dynamic wide action stance
        aim_bone_world(arm, "Thigh.L",    ( 0.25, -0.82,  0.52))
        aim_bone_world(arm, "Shin.L",     ( 0.12, -0.96, -0.25))
        aim_bone_world(arm, "Thigh.R",    (-0.22, -0.85, -0.48))
        aim_bone_world(arm, "Shin.R",     (-0.12, -0.92, -0.36))
        rotate_bone_world_axis(arm, "Tail.001", (0, 1, 0), 35)

    def pose_roll(arm):
        # Dynamic mid-air curled tumble (face clearly readable with cute >< squint!)
        arm.pose.bones["Root"].location = (0, 6.2 * SCALE, 0)
        rotate_bone_world_axis(arm, "Pelvis", (1, 0, 0), 44)
        rotate_bone_world_axis(arm, "Pelvis", (0, 0, 1), -12)
        rotate_bone_world_axis(arm, "Spine",  (1, 0, 0), 16)
        rotate_bone_world_axis(arm, "Chest",  (1, 0, 0), 14)
        rotate_bone_world_axis(arm, "Head",   (1, 0, 0), -26)
        rotate_bone_world_axis(arm, "EarBase.L", (1, 0, 0), -44)
        rotate_bone_world_axis(arm, "EarBase.R", (1, 0, 0), -44)
        aim_bone_world(arm, "UpperArm.L", ( 0.08, -0.50,  0.86))
        aim_bone_world(arm, "Forearm.L",  (-0.68, -0.15,  0.72))
        aim_bone_world(arm, "UpperArm.R", (-0.08, -0.50,  0.86))
        aim_bone_world(arm, "Forearm.R",  ( 0.68, -0.15,  0.72))
        aim_bone_world(arm, "Thigh.L",    ( 0.16, -0.20,  0.96))
        aim_bone_world(arm, "Shin.L",     ( 0.10, -0.78, -0.62))
        aim_bone_world(arm, "Thigh.R",    (-0.16, -0.20,  0.96))
        aim_bone_world(arm, "Shin.R",     (-0.10, -0.78, -0.62))
        rotate_bone_world_axis(arm, "Tail.001", (1, 0, 0), 32)

    idle_act = build_pose_action(arm_obj, "Idle", pose_idle)
    build_pose_action(arm_obj, "Run", pose_run)
    build_pose_action(arm_obj, "Attack", pose_attack)
    build_pose_action(arm_obj, "Roll", pose_roll)

    # Set Idle as default active action
    arm_obj.animation_data.action = idle_act


# ---------------------------------------------------------------------------
# 9. Main Build & Export Pipeline
# ---------------------------------------------------------------------------

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    parts = build_body_parts()
    body = merge_and_remesh_body(parts)
    tail = create_sculpted_tail()

    eye_img = create_eye_texture(512)
    mat_eye = make_eye_material(eye_img)
    mat_dark = make_solid_material("Mat_Dark", (0.145, 0.075, 0.055, 1.0), roughness=0.36)
    mat_inside = make_solid_material("Mat_MouthIn", (0.45, 0.09, 0.09, 1.0), roughness=0.62)
    mat_tongue = make_solid_material("Mat_Tongue", (0.95, 0.46, 0.53, 1.0), roughness=0.50)
    mat_lid_y = make_solid_material("Mat_LidYellow", (1.000, 0.898, 0.220, 1.0), roughness=0.72, sheen=0.45)

    eye_l = create_eye_mesh("Eye.L", EYE_CENTER_L, EYE_AXIS_L, EYE_RADIUS, mat_eye)
    eye_r = create_eye_mesh("Eye.R", EYE_CENTER_R, EYE_AXIS_R, EYE_RADIUS, mat_eye)
    nose = create_nose_mesh(mat_dark)
    smile = create_smile_mesh(mat_dark)
    mouth_open, mouth_tongue, mouth_lip = create_open_mouth_meshes(mat_inside, mat_tongue, mat_dark)
    squint_objs, blink_objs = create_eyelid_expressions(mat_lid_y, mat_dark)

    # NOTE: Exclude eye_l, eye_r from body AO occluders so there's ZERO dark raccoon-eye ring!
    ao_body = compute_vertex_ao(body, extra_occluders=(tail,), num_rays=20, max_dist_dot=8.5)
    bake_procedural_texture(body, ao_body, tex_size=1024, kind="body")

    ao_tail = compute_vertex_ao(tail, extra_occluders=(body,), num_rays=16, max_dist_dot=7.5)
    bake_procedural_texture(tail, ao_tail, tex_size=512, kind="tail")

    arm = create_armature()
    bind_body_weights(body, arm)
    bind_tail_weights(tail, arm)
    for o in [eye_l, eye_r, nose, smile, mouth_open, mouth_tongue, mouth_lip, *squint_objs, *blink_objs]:
        bind_rigid_to_bone(o, arm, "Head")
    setup_poses(arm)

    xs, ys, zs = [], [], []
    for o in [body, tail, eye_l, eye_r]:
        for v in o.data.vertices:
            dx, dy, dz = to_dot(v.co)
            xs.append(dx); ys.append(dy); zs.append(dz)
    print(f"[Bounds dot] X=[{min(xs):.2f},{max(xs):.2f}] Y=[{min(ys):.2f},{max(ys):.2f}] Z=[{min(zs):.2f},{max(zs):.2f}]")

    blend_path = os.path.join(SCRIPT_DIR, "hq_pikachu.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)

    glb_path = os.path.join(OUT_DIR, "idle.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_texcoords=True,
        export_normals=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_skins=True,
        export_animations=True,
        export_animation_mode='ACTIONS',
        export_yup=True,
    )
    size_kb = os.path.getsize(glb_path) / 1024.0
    print(f"[Done] Exported {glb_path} ({size_kb:.1f} KiB) in {time.time() - T0:.2f}s")


if __name__ == "__main__":
    main()
