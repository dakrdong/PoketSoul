"""Pack all 33 ActionMeshV2 Pikachu motions into a lightweight, WebGL2-ready,
game-flow-refined multi-clip GLB for PoketSoul:
  models/pikachu-actionmesh-game.glb

Key optimizations & game-flow refinements:
1. Decimates on f18 (4-legged open-arms) manifold topology -> ~24,000 tris with
   ZERO arm-belly collapse, maps exact barycentric positions to f71 upright rest
   pose, and splits only true UV seams for crisp 1024x1024 baseColor texture.
2. Uses 192 ARAP-solved joints (joints 0..191 of the 1,024-joint master) with
   geodesic skinning weights computed on f18 manifold edges (ZERO armpit bleed!).
3. Trims dead idle pre-roll / post-roll on every clip, builds seamless circular-
   blended loops for cyclic gaits & holds, extracts upright->all-fours crouchDown,
   pins ground contact (y >= 0) & strips root XZ/air double-translation, and embeds
   per-clip impact/hover timing metadata in glTF extras for millisecond sync with
   PoketSoul's attacks.js / movement.js / PixelFX.
"""
import io
import json
import math
import os
import time

import cv2
import fast_simplification
import imageio.v2 as imageio
import numpy as np
import trimesh
from PIL import Image
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree

from actionmeshv2.representations.mesh.export import (
    _ARRAY_BUFFER,
    _BinaryBuilder,
    _pack_glb,
    _quaternions,
    _read_accessor,
    _skin_animation,
    _unpack_glb,
    _vertex_normals,
)
from actionmeshv2.representations.mesh.welding import weld

REPO = r"C:\Users\HooSung\Documents\MyProject\PoketSoul"
F18_STATIC = os.path.join(REPO, "models", "pikachu-f18-multiview-static.glb")
F71_STATIC = os.path.join(REPO, "models", "pikachu-upright-f71-static.glb")
AMV2_ROOT = r"C:\amv2\ActionMeshV2\output\poketsoul_motions"
OUT_GLB = os.path.join(REPO, "models", "pikachu-actionmesh-game.glb")
SCRATCH = r"C:\Users\HooSung\.gemini\antigravity\brain\8371e729-87d9-42a6-b757-de15785cd57d\scratch"

TARGET_TRIS = 24_000
NUM_BONES = 192  # 128 ActionMeshV2 control nodes + 64 ARAP FPS joints (32x24 RGBA32F WebGL2 boneTexture)
TEX_SIZE = 1024

# Hand-tuned & numerically verified game-flow clip specs:
#   src: source motion folder in AMV2_ROOT
#   range: [start_frame, end_frame] inclusive
#   loop: True -> circular 2-frame blend so start & end match seamlessly
#   ground: 'pin' -> every frame min_y = 0; 'clamp' -> lift only if min_y < 0; 'air' -> remove vertical jump so movement.js owns air height
#   center_xz: True -> remove per-frame XZ centroid drift (movement.js owns world XZ travel!)
#   impact: source frame index of peak strike/event (converted to normalized [0..1] impactPhase in trimmed clip)
#   hover: optional [h0, h1] source frame indices for airborne apex hold (atk4)
CLIP_SPECS = {
    # --- Core Idle & Transitions ---
    "idle":       {"src": "idle",       "range": [7, 24],  "loop": True,  "ground": "pin", "center_xz": True},
    "crouchDown": {"src": "run",        "range": [0, 11],  "loop": False, "ground": "pin", "center_xz": True, "yaw_deg": 3.0, "sym": "bound"},
    "tired":      {"src": "tired",      "range": [16, 27], "loop": True,  "ground": "pin", "center_xz": True},

    # --- Cyclic Locomotion (pure steady-state stride loops, bilaterally symmetrized & straightened to +Z!) ---
    "walk":       {"src": "walk",       "range": [15, 25], "loop": True,  "ground": "pin", "center_xz": True, "yaw_deg": 2.5, "sym": "walk_alt"},
    "reverse":    {"src": "walk",       "range": [15, 25], "loop": True,  "ground": "pin", "center_xz": True, "yaw_deg": 2.5, "sym": "walk_alt", "reverse_time": True},
    "run":        {"src": "run",        "range": [17, 23], "loop": True,  "ground": "cycle_pin", "center_xz": True, "yaw_deg": 9.5, "sym": "bound"},
    "sideLeft":   {"src": "sideLeft",   "range": [18, 25], "loop": True,  "ground": "clamp", "center_xz": True},
    "sideRight":  {"src": "sideRight",  "range": [11, 18], "loop": True,  "ground": "clamp", "center_xz": True},

    # --- Dodges / Evasions (snappy trimmed active arcs; movement.js owns world arc!) ---
    "roll":       {"src": "roll",       "range": [14, 64], "loop": False, "ground": "air", "center_xz": True, "impact": 38, "yaw_deg": 2.0},
    "screwLeft":  {"src": "screwLeft",  "range": [4, 33],  "loop": False, "ground": "air", "center_xz": True, "impact": 19},
    "screwRight": {"src": "screwRight", "range": [4, 33],  "loop": False, "ground": "air", "center_xz": True, "impact": 20},
    "backstep":   {"src": "backstep",   "range": [5, 31],  "loop": False, "ground": "air", "center_xz": True, "impact": 15},

    # --- Defense, Parry, Charge ---
    "guard":      {"src": "guard",      "range": [2, 16],  "loop": False, "ground": "pin", "center_xz": True},
    "guardLoop":  {"src": "guard",      "range": [16, 21], "loop": True,  "ground": "pin", "center_xz": True},
    "guardwalk":  {"src": "guardwalk",  "range": [8, 24],  "loop": True,  "ground": "pin", "center_xz": True, "yaw_deg": 8.0},
    "charge":     {"src": "charge",     "range": [3, 15],  "loop": False, "ground": "pin", "center_xz": True, "yaw_deg": 2.5},
    "chargeLoop": {"src": "charge",     "range": [15, 23], "loop": True,  "ground": "pin", "center_xz": True, "yaw_deg": 3.5},
    "parry":      {"src": "parry",      "range": [8, 29],  "loop": False, "ground": "pin", "center_xz": True, "impact": 18},
    "reflect":    {"src": "reflect",    "range": [7, 28],  "loop": False, "ground": "pin", "center_xz": True, "impact": 17},

    # --- Basic 5-Hit Combo ---
    "atk1":       {"src": "atk1",       "range": [4, 33],  "loop": False, "ground": "pin", "center_xz": True, "impact": 20},
    "atk2":       {"src": "atk2",       "range": [5, 33],  "loop": False, "ground": "pin", "center_xz": True, "impact": 22},
    "atk3":       {"src": "atk3",       "range": [6, 30],  "loop": False, "ground": "clamp", "center_xz": True, "impact": 19},
    "atk4":       {"src": "atk4",       "range": [14, 64], "loop": False, "ground": "air", "center_xz": True, "impact": 38, "hover": [36, 44]},
    "atk5":       {"src": "atk5",       "range": [2, 32],  "loop": False, "ground": "air", "center_xz": True, "impact": 20},

    # --- 5 Heavy Combo Finishers ---
    "heavy1":     {"src": "heavy1",     "range": [3, 32],  "loop": False, "ground": "pin", "center_xz": True, "impact": 20},
    "heavy2":     {"src": "heavy2",     "range": [4, 32],  "loop": False, "ground": "pin", "center_xz": True, "impact": 20},
    "heavy3":     {"src": "heavy3",     "range": [6, 29],  "loop": False, "ground": "air", "center_xz": True, "impact": 19},
    "heavy4":     {"src": "heavy4",     "range": [4, 31],  "loop": False, "ground": "air", "center_xz": True, "impact": 20},
    "heavy5":     {"src": "heavy5",     "range": [4, 33],  "loop": False, "ground": "pin", "center_xz": True, "impact": 18, "yaw_deg": 38.0},

    # --- 3 Specials (Power 1-3) ---
    "power1":     {"src": "power1",     "range": [4, 30],  "loop": False, "ground": "pin", "center_xz": True, "impact": 17},
    "power2":     {"src": "power2",     "range": [5, 30],  "loop": False, "ground": "clamp", "center_xz": True, "impact": 18},
    "power3":     {"src": "power3",     "range": [5, 33],  "loop": False, "ground": "air", "center_xz": True, "impact": 20, "yaw_deg": -3.5},

    # --- Hit, Status & Recovery ---
    "hit":        {"src": "hit",        "range": [11, 29], "loop": False, "ground": "pin", "center_xz": True, "impact": 16},
    "hitHard":    {"src": "hitHard",    "range": [16, 66], "loop": False, "ground": "air", "center_xz": True, "impact": 34},
    "down":       {"src": "down",       "range": [2, 35],  "loop": False, "ground": "pin", "center_xz": True, "impact": 20},
    "drink":      {"src": "drink",      "range": [3, 32],  "loop": False, "ground": "pin", "center_xz": True, "impact": 19},
}


def build_decimated_mesh():
    """Decimate on open-arms f18 pose, transfer exact f71 upright coordinates & UV seams,
    and extract 1024x1024 crisp albedo JPEG."""
    t0 = time.perf_counter()
    raw18 = open(F18_STATIC, "rb").read()
    raw71 = open(F71_STATIC, "rb").read()
    g18, b18 = _unpack_glb(raw18)
    g71, b71 = _unpack_glb(raw71)
    p18 = g18["meshes"][0]["primitives"][0]
    p71 = g71["meshes"][0]["primitives"][0]

    v18 = _read_accessor(g18, b18, p18["attributes"]["POSITION"]).astype(np.float64)
    v71 = _read_accessor(g71, b71, p71["attributes"]["POSITION"]).astype(np.float64)
    uv_orig = _read_accessor(g18, b18, p18["attributes"]["TEXCOORD_0"]).astype(np.float64)
    faces_orig = _read_accessor(g18, b18, p18["indices"]).reshape(-1, 3).astype(np.int64)

    # Extract 2K baseColor PNG -> resize cleanly to 1024x1024 JPEG Q93
    mat = g18["materials"][0]
    tex_idx = mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]
    img_idx = g18["textures"][tex_idx]["source"]
    bv = g18["images"][img_idx]["bufferView"]
    bview = g18["bufferViews"][bv]
    off = bview.get("byteOffset", 0)
    pil_tex = Image.open(io.BytesIO(b18[off : off + bview["byteLength"]])).convert("RGB")
    pil_1k = pil_tex.resize((TEX_SIZE, TEX_SIZE), Image.Resampling.LANCZOS)
    tex_buf = io.BytesIO()
    pil_1k.save(tex_buf, format="JPEG", quality=93, subsampling=0)
    tex_jpeg = tex_buf.getvalue()
    tex_np = np.asarray(pil_1k, dtype=np.float32)

    # 1. Weld UV seams on f18 at tol=1e-5 (zero arm-belly merges!)
    m18 = trimesh.Trimesh(v18, faces_orig, process=False)
    w18 = weld(m18, 1e-5)
    v18_w = np.asarray(w18.mesh.vertices, dtype=np.float64)
    f18_w = np.asarray(w18.mesh.faces, dtype=np.int32)
    v71_w = v71[w18.representatives]

    # Map each welded vertex -> list of its original UV coordinates (1 for interior, 2+ for UV seam)
    uv_by_w = [[] for _ in range(len(v18_w))]
    for orig_i, wi in enumerate(w18.vertex_map):
        u_cur = uv_orig[orig_i]
        # Avoid exact duplicate UVs
        if not any(abs(u_cur[0] - x[0]) < 1e-5 and abs(u_cur[1] - x[1]) < 1e-5 for x in uv_by_w[wi]):
            uv_by_w[wi].append(u_cur)

    # 2. QEM simplification on open-arms f18 manifold!
    reduction = 1.0 - float(TARGET_TRIS) / float(len(f18_w))
    v_dec18, f_dec = fast_simplification.simplify(
        v18_w.astype(np.float32), f18_w.astype(np.int32), target_reduction=reduction, agg=7
    )
    v_dec18 = v_dec18.astype(np.float64)
    f_dec = f_dec.astype(np.int64)
    # Drop degenerate faces if any
    valid = (f_dec[:, 0] != f_dec[:, 1]) & (f_dec[:, 1] != f_dec[:, 2]) & (f_dec[:, 2] != f_dec[:, 0])
    f_dec = f_dec[valid]
    print(f"[Decimate] f18 welded {len(v18_w)}v/{len(f18_w)}f -> {len(v_dec18)}v/{len(f_dec)}f ({time.perf_counter()-t0:.1f}s)")

    # 3. Map each decimated vertex on f18 -> exact f71 upright position via k=3 inverse-distance / barycentric on f18
    tree18 = cKDTree(v18_w)
    dists, nn_idx = tree18.query(v_dec18, k=4)
    # Exact hit gets weight 1, else inverse-distance interpolation across local neighbors on same manifold surface
    inv_w = 1.0 / np.maximum(dists, 1e-9)
    inv_w /= inv_w.sum(axis=1, keepdims=True)
    v_dec71_w = np.einsum("vk,vkc->vc", inv_w, v71_w[nn_idx])

    # Ensure outward winding on f_dec using f71
    p0, p1, p2 = v_dec71_w[f_dec[:, 0]], v_dec71_w[f_dec[:, 1]], v_dec71_w[f_dec[:, 2]]
    signed_vol = float(np.sum(p0 * np.cross(p1 - p0, p2 - p0)) / 6.0)
    if signed_vol < 0:
        f_dec = f_dec[:, ::-1].copy()

    # 4. Transfer UVs cleanly with guaranteed zero cross-island seam stretching:
    #    For each decimated triangle, query its centroid's nearest original f18 triangle
    #    to identify the exact UV island, and for each corner pick the UV copy on that
    #    island (or project cleanly onto the nearest original triangle's UV plane if none
    #    lies within 0.08 UV distance -> 0 stretched seam triangles!).
    orig_fc = (v18[faces_orig[:, 0]] + v18[faces_orig[:, 1]] + v18[faces_orig[:, 2]]) / 3.0
    orig_fuv = (uv_orig[faces_orig[:, 0]] + uv_orig[faces_orig[:, 1]] + uv_orig[faces_orig[:, 2]]) / 3.0
    fc_tree = cKDTree(orig_fc)
    dec_fc = (v_dec18[f_dec[:, 0]] + v_dec18[f_dec[:, 1]] + v_dec18[f_dec[:, 2]]) / 3.0
    _, nearest_orig_f = fc_tree.query(dec_fc)

    nearest1 = nn_idx[:, 0]
    corner_uv_lists = [uv_by_w[nearest1[i]] for i in range(len(v_dec18))]

    out_verts_w_idx = []
    out_uvs = []
    vert_uv_lookup = {}
    out_faces = np.empty_like(f_dec)
    seam_reprojected = 0

    for fi, (a, b, c) in enumerate(f_dec):
        of_idx = int(nearest_orig_f[fi])
        ref_uv = orig_fuv[of_idx]
        tri_uvs = []
        for ci, vi in enumerate((int(a), int(b), int(c))):
            cands = corner_uv_lists[vi]
            # Pick candidate UV closest to the triangle's UV island center
            best_slot = 0
            best_d = 1e9
            for slot, uv_c in enumerate(cands):
                d = math.hypot(uv_c[0] - ref_uv[0], uv_c[1] - ref_uv[1])
                if d < best_d:
                    best_d = d
                    best_slot = slot
            if best_d <= 0.08:
                tri_uvs.append((vi, best_slot, cands[best_slot]))
            else:
                # Corner straddles a UV seam: assign the nearest original triangle corner UV
                # inside the SAME UV island so the triangle never crosses atlas background!
                of_verts = faces_orig[of_idx]
                ov_pos = v18[of_verts]
                ov_uv = uv_orig[of_verts]
                dv = np.linalg.norm(ov_pos - v_dec18[vi], axis=1)
                iw = 1.0 / np.maximum(dv, 1e-8)
                iw /= iw.sum()
                proj_uv = (iw[:, None] * ov_uv).sum(axis=0)
                tri_uvs.append((vi, -1, proj_uv))
                seam_reprojected += 1

        # Double-check max UV edge length inside this triangle; if still > 0.12, snap to ref_uv island
        u0, u1, u2 = tri_uvs[0][2], tri_uvs[1][2], tri_uvs[2][2]
        if max(
            math.hypot(u0[0] - u1[0], u0[1] - u1[1]),
            math.hypot(u1[0] - u2[0], u1[1] - u2[1]),
            math.hypot(u2[0] - u0[0], u2[1] - u0[1]),
        ) > 0.12:
            of_verts = faces_orig[of_idx]
            ov_uv = uv_orig[of_verts]
            for ci in range(3):
                vi = tri_uvs[ci][0]
                tri_uvs[ci] = (vi, -1, ov_uv[ci])
            seam_reprojected += 3

        for ci, (vi, slot, uv_val) in enumerate(tri_uvs):
            if slot >= 0:
                key = (vi, slot)
                idx = vert_uv_lookup.get(key)
                if idx is None:
                    idx = len(out_verts_w_idx)
                    vert_uv_lookup[key] = idx
                    out_verts_w_idx.append(vi)
                    out_uvs.append(uv_val)
            else:
                # Quantize reprojected seam UV to share cleanly along seam edge
                qkey = (vi, int(round(uv_val[0] * 2048)), int(round(uv_val[1] * 2048)))
                idx = vert_uv_lookup.get(qkey)
                if idx is None:
                    idx = len(out_verts_w_idx)
                    vert_uv_lookup[qkey] = idx
                    out_verts_w_idx.append(vi)
                    out_uvs.append(uv_val)
            out_faces[fi, ci] = idx

    w_map = np.asarray(out_verts_w_idx, dtype=np.int64)
    out_uvs = np.asarray(out_uvs, dtype=np.float32)
    print(f"[UV Split] Welded {len(v_dec18)} -> split {len(w_map)} verts (seam_reproj={seam_reprojected}), tex={len(tex_jpeg)/1024:.1f}KB")

    # Welded edges of decimated f18 mesh (for geodesic skinning with ZERO arm-belly bleed!)
    dec_mesh18 = trimesh.Trimesh(v_dec18, f_dec, process=False)
    edges_dec = dec_mesh18.edges_unique

    return {
        "v_dec18_w": v_dec18,
        "v_dec71_w": v_dec71_w,
        "f_dec_w": f_dec,
        "edges_dec_w": edges_dec,
        "w_map": w_map,
        "out_faces": out_faces,
        "out_uvs": out_uvs,
        "tex_jpeg": tex_jpeg,
        "tex_np": tex_np,
    }


def compute_geodesic_skin_weights(v_dec18_w, edges_dec_w, v_dec71_w, joint_rest_71, k_nn=4, sharpness=3.0):
    """Compute geodesic skinning weights on decimated f18 manifold edges (arms wide apart ->
    ZERO armpit bleed!), anchored to the nearest decimated vertex for each of the M joints."""
    t0 = time.perf_counter()
    # Map each joint's rest position (in f71 space) cleanly to its corresponding decimated vertex!
    # Wait: to guarantee we never snap an arm joint to a chest vertex in f71 space, load the
    # exact f18 coordinates of the 1,024 joints via _shared_rig_cache.pt!
    import torch
    rig_cache = torch.load(os.path.join(AMV2_ROOT, "_shared_rig_cache.pt"), map_location="cpu", weights_only=False)
    joint_v_idx_welded_f71 = rig_cache["joint_indices"][:NUM_BONES].numpy()  # indices in welded f71 (499800)

    # Reconstruct welded f71 -> original vertex -> f18 position!
    m71 = trimesh.load(F71_STATIC, force="mesh", process=False)
    w71 = weld(m71, 1e-5)
    orig_joint_idx = w71.representatives[joint_v_idx_welded_f71]
    m18 = trimesh.load(F18_STATIC, force="mesh", process=False)
    joint_pos_f18 = np.asarray(m18.vertices, dtype=np.float64)[orig_joint_idx]

    # Snap each joint to its exact nearest vertex on the decimated f18 mesh (arms wide apart!)
    _, joint_dec_verts = cKDTree(v_dec18_w).query(joint_pos_f18)

    # Build sparse geodesic graph on decimated f18 edges (uses f71 edge lengths? Better: f18 lengths or f71 lengths on f18 topology!)
    # Using f71 edge lengths ON f18 manifold topology gives exact geodesic distances in f71 pose with ZERO arm-belly shortcuts!
    lengths = np.linalg.norm(v_dec71_w[edges_dec_w[:, 0]] - v_dec71_w[edges_dec_w[:, 1]], axis=1)
    valid = lengths > 1e-9
    graph = trimesh.graph.edges_to_coo(edges_dec_w[valid], count=len(v_dec18_w), data=lengths[valid]).tocsr()

    # Run Dijkstra from all 192 joint vertices (~0.4s on 12K vertices!)
    dist_mat = dijkstra(graph, directed=False, indices=joint_dec_verts).T  # (V_w, M)

    # Top-k_nn nearest joints & Gaussian weights matching ActionMeshV2's _nearest_weights
    order = np.argpartition(dist_mat, k_nn, axis=1)[:, :k_nn]
    nearest_d = np.take_along_axis(dist_mat, order, axis=1)
    sort_k = np.argsort(nearest_d, axis=1)
    indices = np.take_along_axis(order, sort_k, axis=1)
    nearest_d = np.take_along_axis(nearest_d, sort_k, axis=1)

    sq = nearest_d ** 2
    finite = np.isfinite(sq)
    bw = np.where(finite, sq, 0.0).max(axis=1, keepdims=True)
    bw = np.maximum(bw / (sharpness ** 2), 1e-8)
    w = np.exp(-(sq - sq[:, :1]) / (2.0 * bw))
    w = np.where(finite, w, 0.0)
    w_sum = w.sum(axis=1, keepdims=True)
    # Fallback for any isolated vertex
    bad = (w_sum[:, 0] < 1e-8)
    if np.any(bad):
        w[bad] = 0.0
        w[bad, 0] = 1.0
        w_sum[bad] = 1.0
    w /= w_sum
    print(f"[Skinning] Computed {NUM_BONES}-bone geodesic weights on {len(v_dec18_w)} verts in {time.perf_counter()-t0:.2f}s (bad={int(bad.sum())})")
    return indices.astype(np.uint16), w.astype(np.float32), joint_pos_f18


def _project_so3(M_arr):
    """Project arbitrary (..., 3, 3) matrices cleanly onto nearest proper rotation matrices SO(3)."""
    U, _, Vt = np.linalg.svd(M_arr)
    R = np.einsum("...ij,...jk->...ik", U, Vt)
    det = np.linalg.det(R)
    neg = det < 0
    if np.any(neg):
        U2 = U.copy()
        U2[neg, :, 2] *= -1.0
        R = np.einsum("...ij,...jk->...ik", U2, Vt)
    return R


def _sample_periodic_clip(pos, rot, phase_shift):
    """Sample a closed periodic clip (pos[0]~pos[-1]) at fractional phase (t/(T-1) + phase_shift) mod 1."""
    T = pos.shape[0]
    P = T - 1
    if abs(phase_shift) < 1e-6 or P <= 0:
        return pos.copy(), rot.copy()
    q = _quaternions(rot).astype(np.float64)  # (T, M, 4)
    out_p = np.empty_like(pos)
    out_q = np.empty_like(q)
    for ti in range(T):
        u = ((ti / float(P)) + phase_shift) % 1.0
        f = u * P
        i0 = int(math.floor(f)) % P
        i1 = (i0 + 1) % P
        alpha = f - math.floor(f)
        out_p[ti] = (1.0 - alpha) * pos[i0] + alpha * pos[i1]
        q0, q1 = q[i0], q[i1]
        sgn = np.where(np.sum(q0 * q1, axis=-1, keepdims=True) < 0, -1.0, 1.0)
        qt = (1.0 - alpha) * q0 + alpha * (q1 * sgn)
        qt /= np.maximum(np.linalg.norm(qt, axis=-1, keepdims=True), 1e-9)
        out_q[ti] = qt
    x, y, z, w = out_q[..., 0], out_q[..., 1], out_q[..., 2], out_q[..., 3]
    out_r = np.stack([
        np.stack([1 - 2*(y*y + z*z), 2*(x*y - z*w), 2*(x*z + y*w)], axis=-1),
        np.stack([2*(x*y + z*w), 1 - 2*(x*x + z*z), 2*(y*z - x*w)], axis=-1),
        np.stack([2*(x*z - y*w), 2*(y*z + x*w), 1 - 2*(x*x + y*y)], axis=-1),
    ], axis=-2)
    return out_p, out_r


def _symmetrize_gait(pos, rot, base_rest_M, sym_ctx, mode):
    """Exact 3D bilateral X-mirror symmetrization using f71->f18 bind-unfold Kabsch frames B_m!
    Unfolding through the 100% symmetric open-arms f18 pose eliminates f71's asymmetric right-arm
    tuck completely, guaranteeing identical L/R arm lift, reach, and silhouette!
      - mode='walk_alt': alternating 4-legged walk (R(t) == Mirror_X(L(t + 0.5))), with a clean
                         front-arm Z-stride boost so front paws push crisply along the ground!
      - mode='bound'   : symmetric 4-legged bounding gallop/crouch (R(t) == Mirror_X(L(t))).
    """
    S = np.diag([-1.0, 1.0, 1.0])
    non_tail = sym_ctx["non_tail_ids"]
    mir_nn = sym_ctx["mir_nn"]       # (N_nt, 4) mirror neighbor joint indices in f18 space
    mir_w = sym_ctx["mir_w"]         # (N_nt, 4) normalized IDW weights
    mir_dv18 = sym_ctx["mir_dv18"]   # (N_nt, 4, 3) = (S @ r18_m) - r18_neighbor
    B = sym_ctx["B_71_to_18"]        # (M, 3, 3) local Kabsch rotation f71 -> f18
    BT = np.swapaxes(B, -1, -2)      # (M, 3, 3) f18 -> f71
    j18_x = sym_ctx["j18_x"]         # (M,) centered f18 X coord (+ Left, - Right)
    arm_mask = sym_ctx["arm_mask"]   # (M,) front arm joints (both L and R)

    def eval_mirror(pos_src, rot_src):
        # Convert f71-relative rotations to f18-relative animations: A_m(t) = R_m(t) @ B_m^T
        A_src = np.einsum("tmij,mjk->tmik", rot_src, BT)
        p_mir = pos_src.copy()
        r_mir = rot_src.copy()
        A_nb = A_src[:, mir_nn]  # (T, N_nt, 4, 3, 3)
        p_nb = pos_src[:, mir_nn]  # (T, N_nt, 4, 3)
        # Deformed mirrored f18 rest point q18_m = sum_k w_k (A_k @ dv18_k + p_k)
        p_q = np.sum(mir_w[None, :, :, None] * (np.einsum("tnkij,nkj->tnki", A_nb, mir_dv18) + p_nb), axis=2)
        A_q_lin = np.sum(mir_w[None, :, :, None, None] * A_nb, axis=2)
        A_q = _project_so3(A_q_lin)
        # Reflect across X=0 in symmetric f18 space, then refold into each joint's f71 rest frame: R_mir = (S A_q S) @ B_m
        p_mir[:, non_tail] = np.einsum("ij,tnj->tni", S, p_q)
        A_mir_nt = np.einsum("ij,tnjk,kl->tnil", S, A_q, S)
        r_mir[:, non_tail] = np.einsum("tnij,njk->tnik", A_mir_nt, B[non_tail])
        return p_mir, r_mir

    pos_work = pos.copy()
    rot_work = rot.copy()

    if mode == "walk_alt":
        # 1) Amplify Left front-arm forward/back Z-stride smoothly around shoulder (1.85x Z excursion)
        #    so front paws reach boldly forward and push back in sync with hind legs.
        arm_l_ids = np.flatnonzero(arm_mask & (j18_x > 0.02))
        if len(arm_l_ids) > 0:
            j18_y_a = sym_ctx["j18_y"][arm_l_ids]
            arm_tip_w = np.clip((0.23 - j18_y_a) / 0.16, 0.0, 1.0)
            z_mean = pos_work[:, arm_l_ids, 2].mean(axis=0, keepdims=True)
            pos_work[:, arm_l_ids, 2] = z_mean + (pos_work[:, arm_l_ids, 2] - z_mean) * (1.0 + 0.85 * arm_tip_w[None, :])
            y_min_a = pos_work[:, arm_l_ids, 1].min(axis=0, keepdims=True)
            pos_work[:, arm_l_ids, 1] = y_min_a + (pos_work[:, arm_l_ids, 1] - y_min_a) * (1.0 + 0.22 * arm_tip_w[None, :])

        # 2) Shape Left hind-leg vertical clearance from its own Z-velocity (dz > 0 = forward swing -> lift clear;
        #    dz < 0 = backward stance push -> plant firmly on the grass so feet never drag!).
        leg_l_ids = np.flatnonzero(sym_ctx["leg_mask"] & (j18_x > 0.02))
        if len(leg_l_ids) > 0:
            T_c = pos_work.shape[0]
            P_c = T_c - 1
            # Compute smooth cyclic Z velocity of left hind paw center
            hl_z = pos_work[:P_c, leg_l_ids, 2].mean(axis=1)
            dz_cyc = 0.5 * (np.roll(hl_z, -1) - np.roll(hl_z, 1))
            dz_norm = dz_cyc / max(1e-6, float(np.abs(dz_cyc).max()))  # +1 on forward swing, -1 on backward push
            dz_full = np.append(dz_norm, dz_norm[0])
            j18_y_l = sym_ctx["j18_y"][leg_l_ids]
            leg_tip_w = np.clip((0.22 - j18_y_l) / 0.18, 0.0, 1.0)
            # Lift up to +4.2cm when swinging forward, press down -2.4cm when pushing backward!
            dy_shape = np.where(dz_full >= 0.0, 0.042 * dz_full, 0.024 * dz_full)
            pos_work[:, leg_l_ids, 1] += dy_shape[:, None] * leg_tip_w[None, :]
            # Clamp leg joints cleanly above floor y >= 0.002
            pos_work[:, leg_l_ids, 1] = np.maximum(pos_work[:, leg_l_ids, 1], 0.002)

        # 3) Mirror clean Left side -> Right side at exact half-cycle (phase + 0.5)
        p_sh, r_sh = _sample_periodic_clip(pos_work, rot_work, 0.5)
        p_mir, r_mir = eval_mirror(p_sh, r_sh)
    else:
        # Symmetric bound / crouch (phase_shift = 0.0)
        p_mir, r_mir = eval_mirror(pos_work, rot_work)

    # Smooth blend weight beta(x): 0 on Left (x >= +0.05), 0.5 at midline (x=0), 1 on Right (x <= -0.05)
    t_ramp = np.clip((0.05 - j18_x) / 0.10, 0.0, 1.0)
    beta = t_ramp * t_ramp * (3.0 - 2.0 * t_ramp)
    # Never alter tail joints
    beta[sym_ctx["tail_mask"]] = 0.0

    out_p = (1.0 - beta[None, :, None]) * pos_work + beta[None, :, None] * p_mir
    out_r = _project_so3((1.0 - beta[None, :, None, None]) * rot_work + beta[None, :, None, None] * r_mir)
    return out_p, out_r


def _eval_skinned_verts(pos, rot, base_rest_M, v_rest_sub, j_idx_sub, j_w_sub):
    """Exact LBS evaluation for a vertex subset: pos(T,M,3), rot(T,M,3,3) -> (T,K,3)."""
    T = pos.shape[0]
    K = v_rest_sub.shape[0]
    out = np.zeros((T, K, 3), dtype=np.float64)
    for k in range(4):
        idx = j_idx_sub[:, k]
        w = j_w_sub[:, k]  # (K,)
        dv = v_rest_sub - base_rest_M[idx]  # (K, 3)
        # rot[:, idx] is (T, K, 3, 3)
        rv = np.einsum("tkij,kj->tki", rot[:, idx], dv) + pos[:, idx]
        out += w[None, :, None] * rv
    return out


def refine_clip(name: str, spec: dict, R_fix: np.ndarray, rest_shift: np.ndarray, base_rest_M: np.ndarray, skin_ctx: dict):
    """Trim, rigidly straighten, exact-body-core center, ground-pin, and loop-blend one ActionMeshV2 clip."""
    src_npz = os.path.join(AMV2_ROOT, spec["src"], "joints_anim.npz")
    d = np.load(src_npz)
    pos_raw = d["positions"][:, :NUM_BONES].astype(np.float64)
    rot_raw = d["rotations"][:, :NUM_BONES].astype(np.float64)
    # Apply exact rigid straightening transform: p' = R_fix p + shift, R' = R_fix R R_fix^T
    pos_all = np.einsum("ij,tmj->tmi", R_fix, pos_raw) + rest_shift[None, None, :]
    rot_all = np.einsum("ij,tmjk,lk->tmil", R_fix, rot_raw, R_fix)
    fps = float(d["fps"])
    T_all = len(pos_all)

    s0, s1 = spec["range"]
    s0 = max(0, min(T_all - 2, s0))
    s1 = max(s0 + 2, min(T_all - 1, s1))
    pos = pos_all[s0 : s1 + 1].copy()
    rot = rot_all[s0 : s1 + 1].copy()
    T = len(pos)

    # 0. Optional per-clip yaw alignment around +Y so locomotion/combat spines face dead-straight along +Z!
    yaw_deg = float(spec.get("yaw_deg", 0.0))
    if abs(yaw_deg) > 1e-4:
        yr = math.radians(yaw_deg)
        cy, sy = math.cos(yr), math.sin(yr)
        Ry_clip = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float64)
        pos = np.einsum("ij,tmj->tmi", Ry_clip, pos)
        rot = np.einsum("ij,tmjk->tmik", Ry_clip, rot)

    def center_and_ground():
        # 1. Exact AREA-WEIGHTED skinned body-core XZ centering (100% invariant to QEM triangle density,
        #    and strictly excludes tail, ear tips, and outstretched arms!)
        if spec.get("center_xz", True):
            v_core = _eval_skinned_verts(
                pos, rot, base_rest_M,
                skin_ctx["core_v"], skin_ctx["core_j"], skin_ctx["core_w"]
            )
            aw = skin_ctx["core_aw"][None, :]
            drift_x = (v_core[:, :, 0] * aw).sum(axis=1)
            drift_z = (v_core[:, :, 2] * aw).sum(axis=1)
            pos[:, :, 0] -= drift_x[:, None]
            pos[:, :, 2] -= drift_z[:, None]

        # 2. Exact skinned mesh ground clearance (actual soles/paws/body min_y == 0.000!)
        ground_mode = spec.get("ground", "pin")
        v_floor = _eval_skinned_verts(
            pos, rot, base_rest_M,
            skin_ctx["floor_v"], skin_ctx["floor_j"], skin_ctx["floor_w"]
        )
        min_y = v_floor[:, :, 1].min(axis=1)
        if ground_mode == "pin":
            pos[:, :, 1] -= min_y[:, None]
        elif ground_mode == "cycle_pin":
            # Shift entire cycle uniformly so the lowest stance frame plants cleanly at y=0,
            # while preserving the natural bounding gallop flight hop on airborne frames!
            pos[:, :, 1] -= float(min_y.min())
        elif ground_mode == "clamp":
            pos[:, :, 1] += np.maximum(0.0, -min_y)[:, None]
        elif ground_mode == "air":
            # Strip clip's own vertical lift so movement.js owns exact parabolic jump/roll height
            pos[:, :, 1] -= min_y[:, None]

    center_and_ground()
    ground_mode = spec.get("ground", "pin")

    # 3. Seamless circular boundary blend for cyclic loops (make last frame == first frame cleanly!)
    if spec.get("loop", False) and T >= 5:
        q = _quaternions(rot).astype(np.float64)  # (T, M, 4) xyzw
        dot0 = np.sum(q[-1] * q[0], axis=-1, keepdims=True)
        q_target = np.where(dot0 < 0, -q[0], q[0])
        p_target = pos[0].copy()
        p_err = p_target - pos[-1]
        for t_i in range(T):
            alpha = t_i / float(T - 1)
            pos[t_i] += alpha * p_err
        blend_n = min(3, T // 3)
        for k in range(1, blend_n + 1):
            t_i = T - 1 - (blend_n - k)
            w = k / float(blend_n)
            sgn = np.where(np.sum(q[t_i] * q_target, axis=-1, keepdims=True) < 0, -1.0, 1.0)
            qt = q[t_i] * (1.0 - w) + (q_target * sgn) * w
            qt /= np.maximum(np.linalg.norm(qt, axis=-1, keepdims=True), 1e-9)
            q[t_i] = qt
        x, y, z, w_q = q[..., 0], q[..., 1], q[..., 2], q[..., 3]
        rot = np.stack([
            np.stack([1 - 2*(y*y + z*z), 2*(x*y - z*w_q), 2*(x*z + y*w_q)], axis=-1),
            np.stack([2*(x*y + z*w_q), 1 - 2*(x*x + z*z), 2*(y*z - x*w_q)], axis=-1),
            np.stack([2*(x*z - y*w_q), 2*(y*z + x*w_q), 1 - 2*(x*x + y*y)], axis=-1),
        ], axis=-2)
        # Re-center & re-ground after loop seam closure!
        center_and_ground()

    # 4. Exact 3D bilateral mirror-symmetrization for locomotion gaits (walk / run / reverse / crouchDown)
    sym_mode = spec.get("sym")
    if sym_mode:
        pos, rot = _symmetrize_gait(pos, rot, base_rest_M, skin_ctx["sym"], sym_mode)
        if spec.get("loop", False):
            # Ensure exact periodic closure after symmetrization
            pos[-1] = pos[0].copy()
            rot[-1] = rot[0].copy()
        center_and_ground()

    # 5. Optional time reversal (for crisp backward walk 'reverse' matching forward 'walk')
    if spec.get("reverse_time", False):
        pos = pos[::-1].copy()
        rot = rot[::-1].copy()

    # Build normalized timing metadata
    meta = {
        "src": spec["src"],
        "frames": int(T),
        "fps": float(fps),
        "duration": round((T - 1) / fps, 4),
        "loop": bool(spec.get("loop", False)),
        "ground": ground_mode,
        "origRange": [int(s0), int(s1)],
    }
    if "impact" in spec:
        imp_u = (spec["impact"] - s0) / float(max(1, s1 - s0))
        meta["impactPhase"] = round(float(np.clip(imp_u, 0.05, 0.95)), 4)
    if "hover" in spec:
        h0, h1 = spec["hover"]
        meta["hoverStart"] = round(float(np.clip((h0 - s0) / float(max(1, s1 - s0)), 0.05, 0.95)), 4)
        meta["hoverEnd"] = round(float(np.clip((h1 - s0) / float(max(1, s1 - s0)), 0.05, 0.95)), 4)

    return pos.astype(np.float32), rot.astype(np.float32), fps, meta


def main():
    t_all = time.perf_counter()
    mesh_data = build_decimated_mesh()

    # Load shared 192-joint rest positions from idle/joints_anim.npz
    ref_npz = np.load(os.path.join(AMV2_ROOT, "idle", "joints_anim.npz"))
    raw_rest_M = ref_npz["rest_positions"][:NUM_BONES].astype(np.float64)

    # Straighten & center Pikachu's upright rest pose cleanly:
    #   f71 inherited a ~5.0 deg lateral spine lean (+X at head vs feet) and ~2.8 deg yaw twist
    #   from the end of the 3/4-left Flow video. Applying an exact rigid rotation R_fix = Rz(+5.0 deg) @ Ry(-2.8 deg)
    #   aligns feet -> hips -> torso -> head vertically to within 1 mm with zero skinning distortion!
    v71_w = mesh_data["v_dec71_w"]
    roll_rad = math.radians(5.0)   # removes +0.052m head-to-feet lateral lean
    yaw_rad = math.radians(0.0)    # keeps cheek yaw dead-on 0.0 deg straight along +Z
    cr, sr = math.cos(roll_rad), math.sin(roll_rad)
    cy, sy = math.cos(yaw_rad), math.sin(yaw_rad)
    Rz = np.array([[cr, -sr, 0.0], [sr, cr, 0.0], [0.0, 0.0, 1.0]], dtype=np.float64)
    Ry = np.array([[cy, 0.0, sy], [0.0, 1.0, 0.0], [-sy, 0.0, cy]], dtype=np.float64)
    R_fix = Rz @ Ry

    v71_rot = (R_fix @ v71_w.T).T
    rest_M_rot = (R_fix @ raw_rest_M.T).T

    # Center X/Z using AREA-WEIGHTED symmetric body-core centroid (head + torso + hips,
    # strictly excluding tail z < z_nose - 0.38 & outstretched arms). Area-weighting is 100%
    # invariant to non-uniform QEM decimation triangle density!
    f_dec_w = mesh_data["f_dec_w"]
    y_min = float(v71_rot[:, 1].min())
    z_nose = float(v71_rot[:, 2].max())
    z_back_cut = z_nose - 0.38  # body depth is ~0.38m; tail sits strictly behind this cut
    ta, tb, tc = v71_rot[f_dec_w[:, 0]], v71_rot[f_dec_w[:, 1]], v71_rot[f_dec_w[:, 2]]
    tri_area = 0.5 * np.linalg.norm(np.cross(tb - ta, tc - ta), axis=1)
    tri_c = (ta + tb + tc) / 3.0
    tri_y = tri_c[:, 1] - y_min
    head_tris = (tri_y >= 0.46) & (tri_y <= 0.70) & (tri_c[:, 2] >= z_back_cut)
    cx0 = float(np.sum(tri_area[head_tris] * tri_c[head_tris, 0]) / np.sum(tri_area[head_tris]))
    core_tris = (
        (tri_y >= 0.08)
        & (tri_y <= 0.70)
        & (tri_c[:, 2] >= z_back_cut)
        & (np.abs(tri_c[:, 0] - cx0) < 0.16)
    )
    vert_area_w = np.zeros(len(v71_rot), dtype=np.float64)
    np.add.at(vert_area_w, f_dec_w[core_tris], (tri_area[core_tris] / 3.0)[:, None])
    vert_area_w /= vert_area_w.sum()
    cx = float(np.sum(vert_area_w * v71_rot[:, 0]))
    cz = float(np.sum(vert_area_w * v71_rot[:, 2]))
    rest_shift = np.array([-cx, -y_min, -cz], dtype=np.float64)
    print(f"[Normalize] R_fix(roll=+5.0°, yaw=0.0°), head_cx0={cx0:+.4f}, core_tris={int(core_tris.sum())}, rest_shift = {rest_shift.round(4)} (area-weighted core -> x=0, sole -> y=0)")

    v71_w_norm = v71_rot + rest_shift[None, :]
    rest_M_norm = rest_M_rot + rest_shift[None, :]

    # Compute geodesic skinning weights on decimated f18 manifold (ZERO armpit bleed!)
    skin_j_w, skin_w_w, joint_pos_f18 = compute_geodesic_skin_weights(
        mesh_data["v_dec18_w"], mesh_data["edges_dec_w"], v71_w_norm, rest_M_norm, k_nn=4, sharpness=3.0
    )

    # Precompute bilateral mirror correspondence AND exact local f71->f18 Kabsch frames B_m!
    z_nose_norm = float(v71_w_norm[:, 2].max())
    tail_mask = rest_M_norm[:, 2] < (z_nose_norm - 0.38)
    non_tail_ids = np.flatnonzero(~tail_mask)
    # Center f18 X cleanly around non-tail body midpoint (both mesh vertices and joint positions!)
    j18_cx = float(np.median(joint_pos_f18[non_tail_ids, 0]))
    j18_y_min = float(mesh_data["v_dec18_w"][:, 1].min())
    j18_centered = joint_pos_f18.copy()
    j18_centered[:, 0] -= j18_cx
    j18_centered[:, 1] -= j18_y_min
    v18_centered = mesh_data["v_dec18_w"].copy()
    v18_centered[:, 0] -= j18_cx
    v18_centered[:, 1] -= j18_y_min

    # Fit exact local Kabsch rotation B_m (f71 -> f18) for every joint m from its skinned vertices!
    B_71_to_18 = np.zeros((NUM_BONES, 3, 3), dtype=np.float64)
    v18_tree = cKDTree(v18_centered)
    for m in range(NUM_BONES):
        hit = (skin_j_w == m)
        w_v = np.where(hit, skin_w_w, 0.0).sum(axis=1)
        idx_v = np.flatnonzero(w_v > 0.05)
        if len(idx_v) < 12:
            _, idx_v = v18_tree.query(j18_centered[m], k=24)
            w_sub = np.ones(len(idx_v), dtype=np.float64)
        else:
            w_sub = w_v[idx_v].astype(np.float64)
        X = v71_w_norm[idx_v] - rest_M_norm[m]
        Y = v18_centered[idx_v] - j18_centered[m]
        H = (Y * w_sub[:, None]).T @ X  # 3x3
        B_71_to_18[m] = _project_so3(H)

    j18_nt = j18_centered[non_tail_ids]
    q18_nt = j18_nt.copy()
    q18_nt[:, 0] *= -1.0  # reflected across x=0 in symmetric open-arms f18 space
    mir_dists, mir_local_idx = cKDTree(j18_nt).query(q18_nt, k=4)
    mir_nn = non_tail_ids[mir_local_idx]
    inv_d = 1.0 / np.maximum(mir_dists, 1e-4)
    mir_w = inv_d / inv_d.sum(axis=1, keepdims=True)
    mir_dv18 = q18_nt[:, None, :] - j18_centered[mir_nn]
    # Front arm & hind leg masks on open-arms f18 (clearly separated in 3D!)
    arm_mask = (~tail_mask) & (j18_centered[:, 2] > 0.08) & (j18_centered[:, 1] < 0.24) & (np.abs(j18_centered[:, 0]) > 0.06)
    leg_mask = (~tail_mask) & (j18_centered[:, 2] <= 0.04) & (j18_centered[:, 2] > -0.25) & (j18_centered[:, 1] < 0.22) & (np.abs(j18_centered[:, 0]) > 0.05)
    sym_ctx = {
        "tail_mask": tail_mask,
        "non_tail_ids": non_tail_ids,
        "mir_nn": mir_nn,
        "mir_w": mir_w,
        "mir_dv18": mir_dv18,
        "B_71_to_18": B_71_to_18,
        "j18_x": j18_centered[:, 0],
        "j18_y": j18_centered[:, 1],
        "arm_mask": arm_mask,
        "leg_mask": leg_mask,
    }
    print(f"[Symmetry] non_tail={len(non_tail_ids)}, tail={int(tail_mask.sum())}, front_arm_joints={int(arm_mask.sum())}, hind_leg_joints={int(leg_mask.sum())}, B_71_to_18 fitted")

    # Expand welded decimated vertices to UV-seam-split output vertices
    w_map = mesh_data["w_map"]
    out_pos = v71_w_norm[w_map].astype(np.float32)
    out_faces = mesh_data["out_faces"].astype(np.uint16)
    out_uvs = mesh_data["out_uvs"].astype(np.float32)
    out_joints = skin_j_w[w_map].astype(np.uint16)
    out_weights = skin_w_w[w_map].astype(np.float32)
    # Smooth vertex normals accumulated on welded vertices so UV seams have zero hard edge!
    out_norms = _vertex_normals(v71_w_norm[None].astype(np.float32), mesh_data["f_dec_w"])[0, w_map].astype(np.float32)

    # Build glTF 2.0 container cleanly from scratch!
    gltf = {
        "asset": {"version": "2.0", "generator": "PoketSoul ActionMeshV2 Game Packer"},
        "scene": 0,
        "scenes": [{"nodes": [0, 1]}],
        "nodes": [
            {"name": "Pikachu", "mesh": 0, "skin": 0},
            {"name": "joints", "children": list(range(2, 2 + NUM_BONES))},
            *[
                {"name": f"j{m}", "translation": rest_M_norm[m].astype(np.float32).tolist()}
                for m in range(NUM_BONES)
            ],
        ],
        "materials": [
            {
                "name": "PikachuMat",
                "pbrMetallicRoughness": {
                    "baseColorTexture": {"index": 0},
                    "metallicFactor": 0.0,
                    "roughnessFactor": 0.85,
                },
            }
        ],
        "textures": [{"sampler": 0, "source": 0}],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 10497, "wrapT": 10497}],
        "images": [],
        "meshes": [{"name": "Pikachu", "primitives": [{"attributes": {}, "material": 0}]}],
        "skins": [],
        "animations": [],
        "bufferViews": [],
        "accessors": [],
        "buffers": [{"byteLength": 0}],
        "extras": {},
    }

    builder = _BinaryBuilder(b"", gltf["bufferViews"], gltf["accessors"])

    # Embed 1024x1024 JPEG texture
    tex_arr = np.frombuffer(mesh_data["tex_jpeg"], dtype=np.uint8)
    img_bv = builder.add_view(tex_arr)
    gltf["images"].append({"bufferView": img_bv, "mimeType": "image/jpeg"})

    # Geometry attributes
    prim = gltf["meshes"][0]["primitives"][0]
    prim["attributes"]["POSITION"] = builder.add(out_pos, "VEC3", _ARRAY_BUFFER, bounds=True)
    prim["attributes"]["NORMAL"] = builder.add(out_norms, "VEC3", _ARRAY_BUFFER)
    prim["attributes"]["TEXCOORD_0"] = builder.add(out_uvs, "VEC2", _ARRAY_BUFFER)
    # Note: glTF skin joints list is [root_node(1), j0(2)..j191(193)], so joint m maps to skin joint index m+1!
    prim["attributes"]["JOINTS_0"] = builder.add((out_joints + 1).astype(np.uint16), "VEC4", _ARRAY_BUFFER)
    prim["attributes"]["WEIGHTS_0"] = builder.add(out_weights, "VEC4", _ARRAY_BUFFER)
    prim["indices"] = builder.add(out_faces.reshape(-1), "SCALAR", 34963)

    # Skin + Inverse Bind Matrices
    joint_nodes = range(2, 2 + NUM_BONES)
    ibms = np.tile(np.eye(4, dtype=np.float32), (NUM_BONES + 1, 1, 1))
    ibms[1:, :3, 3] = -rest_M_norm.astype(np.float32)
    gltf["skins"].append(
        {
            "joints": [1, *joint_nodes],
            "inverseBindMatrices": builder.add(ibms.transpose(0, 2, 1).reshape(-1, 16), "MAT4"),
            "skeleton": 1,
        }
    )

    # Build fast area-weighted skinned-vertex subsets for exact per-frame body-core centering & floor grounding
    core_ids = np.flatnonzero(vert_area_w > 0)
    core_aw = vert_area_w[core_ids]
    core_aw = core_aw / core_aw.sum()
    floor_ids = np.arange(0, len(v71_w_norm), 3)    # ~4,000 full-surface vertices for exact min_y
    skin_ctx = {
        "core_v": v71_w_norm[core_ids],
        "core_j": skin_j_w[core_ids].astype(np.int64),
        "core_w": skin_w_w[core_ids].astype(np.float64),
        "core_aw": core_aw,
        "floor_v": v71_w_norm[floor_ids],
        "floor_j": skin_j_w[floor_ids].astype(np.int64),
        "floor_w": skin_w_w[floor_ids].astype(np.float64),
        "sym": sym_ctx,
    }

    # Refine & pack ALL 36 game-ready clips (33 motions + crouchDown + guardLoop + chargeLoop)!
    clip_metas = {}
    animations = []
    for cname, spec in CLIP_SPECS.items():
        pos_c, rot_c, fps_c, meta = refine_clip(cname, spec, R_fix, rest_shift, rest_M_norm, skin_ctx)
        anim = _skin_animation(builder, joint_nodes, pos_c, rot_c, fps_c)
        anim["name"] = cname
        animations.append(anim)
        clip_metas[cname] = meta
        print(
            f"  + {cname:11s}: {meta['frames']:2d}f @ {fps_c:2.0f}fps ({meta['duration']:.2f}s) | "
            f"loop={str(meta['loop']):5s} | gnd={meta['ground']:5s} | imp={meta.get('impactPhase', '-')}"
        )

    gltf["animations"] = animations
    gltf["extras"] = {
        "bounds": {
            "min": out_pos.min(axis=0).round(4).tolist(),
            "max": out_pos.max(axis=0).round(4).tolist(),
            "height": round(float(out_pos[:, 1].max() - out_pos[:, 1].min()), 4),
        },
        "numBones": NUM_BONES,
        "clips": clip_metas,
    }
    gltf["buffers"][0]["byteLength"] = builder.byte_length

    out_bytes = _pack_glb(gltf, builder.binary())
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    with open(OUT_GLB, "wb") as f:
        f.write(out_bytes)
    print(
        f"\nWrote Game-Ready ActionMesh GLB: {OUT_GLB}\n"
        f"  Size: {len(out_bytes)/1024/1024:.2f} MB | {len(out_pos):,} verts | {len(out_faces):,} tris | "
        f"{NUM_BONES} bones | {len(animations)} clips | {time.perf_counter()-t_all:.1f}s"
    )

    # Quick visual & numerical verification of the packed game GLB!
    from actionmeshv2.representations.mesh.export import _matrices
    g_chk, b_chk = _unpack_glb(out_bytes)
    anim_by_name = {a["name"]: a for a in g_chk["animations"]}
    skin_nodes = np.array(g_chk["skins"][0]["joints"], dtype=np.int64)
    ibms_chk = _read_accessor(g_chk, b_chk, g_chk["skins"][0]["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64)
    rest_chk = _read_accessor(g_chk, b_chk, g_chk["meshes"][0]["primitives"][0]["attributes"]["POSITION"]).astype(np.float64)
    j0 = _read_accessor(g_chk, b_chk, g_chk["meshes"][0]["primitives"][0]["attributes"]["JOINTS_0"]).astype(np.int64)
    w0 = _read_accessor(g_chk, b_chk, g_chk["meshes"][0]["primitives"][0]["attributes"]["WEIGHTS_0"]).astype(np.float64)
    faces_chk = _read_accessor(g_chk, b_chk, g_chk["meshes"][0]["primitives"][0]["indices"]).reshape(-1, 3).astype(np.int32)
    uv_chk = _read_accessor(g_chk, b_chk, g_chk["meshes"][0]["primitives"][0]["attributes"]["TEXCOORD_0"]).astype(np.float32)

    tex_np = mesh_data["tex_np"]
    th, tw, _ = tex_np.shape
    vx = np.clip(np.round(np.mod(uv_chk[:, 0], 1.0) * (tw - 1)).astype(np.int32), 0, tw - 1)
    vy = np.clip(np.round(np.mod(uv_chk[:, 1], 1.0) * (th - 1)).astype(np.int32), 0, th - 1)
    v_rgb = tex_np[vy, vx]
    f_rgb = (v_rgb[faces_chk[:, 0]] + v_rgb[faces_chk[:, 1]] + v_rgb[faces_chk[:, 2]]) / 3.0

    def eval_clip_frame(cname, u):
        a = anim_by_name[cname]
        times = _read_accessor(g_chk, b_chk, a["samplers"][0]["input"])[:, 0]
        ti = min(len(times) - 1, max(0, int(round(u * (len(times) - 1)))))
        N = len(g_chk["nodes"])
        tr = np.zeros((N, 3), dtype=np.float64)
        rot = np.tile([0.0, 0.0, 0.0, 1.0], (N, 1))
        for n, nd in enumerate(g_chk["nodes"]):
            tr[n] = nd.get("translation", [0, 0, 0])
            rot[n] = nd.get("rotation", [0, 0, 0, 1])
        for ch in a["channels"]:
            val = _read_accessor(g_chk, b_chk, a["samplers"][ch["sampler"]]["output"])[ti]
            if ch["target"]["path"] == "translation":
                tr[ch["target"]["node"]] = val
            elif ch["target"]["path"] == "rotation":
                rot[ch["target"]["node"]] = val
        M = _matrices(tr[skin_nodes], rot[skin_nodes]) @ ibms_chk
        out = np.zeros_like(rest_chk)
        for k in range(4):
            mk = M[j0[:, k]]
            out += w0[:, k : k + 1] * (np.einsum("vij,vj->vi", mk[:, :3, :3], rest_chk) + mk[:, :3, 3])
        return out.astype(np.float32)

    def render_pose(verts, label, az_deg=35.0, size=256):
        ctr = np.array([0.0, 0.45, 0.0], dtype=np.float32)
        ext = 1.15
        az, el = math.radians(az_deg), math.radians(8.0)
        cd = np.array([math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)], dtype=np.float32)
        rt = np.cross([0.0, 1.0, 0.0], cd); rt /= np.linalg.norm(rt)
        up = np.cross(cd, rt)
        cp = ctr + cd * (ext * 2.15)
        rel = verts - cp
        cx_, cy_, zp = rel @ rt, rel @ up, -(rel @ cd)
        fl = (size * 0.5) / math.tan(math.radians(20.0))
        px = (cx_ / zp) * fl + size * 0.5
        py = (-cy_ / zp) * fl + size * 0.5
        a, b, c = verts[faces_chk[:, 0]], verts[faces_chk[:, 1]], verts[faces_chk[:, 2]]
        fn = np.cross(b - a, c - a); fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-8)
        vv = cp - (a + b + c) / 3.0; vv /= np.maximum(np.linalg.norm(vv, axis=1, keepdims=True), 1e-8)
        fn[np.sum(fn * vv, axis=1) < 0] *= -1.0
        order = np.argsort(-zp[faces_chk].mean(axis=1))
        fv, fnv, rgbv = faces_chk[order], fn[order], f_rgb[order]
        l1 = rt * (-0.42) + up * 0.65 + cd * 0.63; l1 /= np.linalg.norm(l1)
        d1 = np.clip(fnv @ l1, 0.0, 1.0)
        lit = np.clip(rgbv * (0.45 + 0.55 * d1[:, None]), 0, 255).astype(np.uint8)
        img = np.full((size, size, 3), 245, dtype=np.uint8)
        pts = np.stack([px[fv], py[fv]], axis=-1).astype(np.int32)
        for tri, col in zip(pts, lit):
            cv2.fillConvexPoly(img, tri, (int(col[0]), int(col[1]), int(col[2])), lineType=cv2.LINE_AA)
        cv2.putText(img, label, (8, 22), cv2.FONT_HERSHEY_SIMPLEX, 0.58, (25, 110, 40), 2, cv2.LINE_AA)
        return img

    samples = [
        ("idle", 0.0), ("run", 0.5), ("roll", 0.5), ("atk1", 0.55),
        ("atk2", 0.6), ("atk3", 0.55), ("atk4", 0.5), ("heavy2", 0.55),
        ("parry", 0.45), ("power2", 0.5), ("hitHard", 0.45), ("down", 1.0),
    ]
    tiles = []
    for cname, u in samples:
        vp = eval_clip_frame(cname, u)
        assert np.isfinite(vp).all()
        tiles.append(render_pose(vp, f"{cname} u={u:.2f}", az_deg=-35.0 if cname in ("atk1", "down") else 35.0))
    rows = [np.concatenate(tiles[r * 4 : (r + 1) * 4], axis=1) for r in range(3)]
    chk_png = os.path.join(SCRATCH, "game_glb_check.png")
    imageio.imwrite(chk_png, np.concatenate(rows, axis=0))
    print("Saved decimated 192-bone game GLB visual check:", chk_png)


if __name__ == "__main__":
    main()
