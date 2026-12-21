"""Fit the existing AGY-skinned Tripo surface to the second three-view sheet.
Run from the repository root with NumPy, SciPy and Pillow. No remote jobs.
"""
import json
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial.transform import Rotation

SOURCE = Path('models/pikachu-tripo-agy.glb')
OUTPUT = Path('models/pikachu-tripo-v2.glb')
VIEWS = Path('raw/pikachu/smooth-v2')
UNITS = 143.
HEIGHT = 178.
# Projected silhouettes are sampled numerically at twice the sculpt resolution.
RES = 2
SIZE = 432
CENTER = 216
BASE = 393


class Skin:
    def __init__(self, path):
        data = path.read_bytes()
        length = struct.unpack_from('<I', data, 12)[0]
        self.doc = json.loads(data[20:20+length])
        self.bin = bytearray(data[28+length:])
        prim, = self.doc['meshes'][0]['primitives']
        self.faces = self.array(prim['indices']).reshape(-1, 3).astype(int)
        for name, index in prim['attributes'].items():
            setattr(self, name, self.array(index))
        self.bones = self.doc['skins'][0]['joints']
        self.names = [self.doc['nodes'][i]['name'] for i in self.bones]

    def array(self, index):
        a = self.doc['accessors'][index]
        v = self.doc['bufferViews'][a['bufferView']]
        size = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)[a['type']]
        dtype = {5126:'<f4', 5125:'<u4', 5123:'<u2', 5121:'u1'}[a['componentType']]
        assert 'byteStride' not in v
        return np.frombuffer(self.bin, dtype, a['count'] * size,
                             v.get('byteOffset', 0)+a.get('byteOffset', 0)).reshape(-1, size)

    def influence(self, *prefix):
        match = np.array([name.startswith(prefix) for name in self.names])
        return (match[self.JOINTS_0] * self.WEIGHTS_0).sum(1)

    def save(self, path):
        p = self.POSITION
        attr = self.doc['meshes'][0]['primitives'][0]['attributes']
        self.doc['accessors'][attr['POSITION']].update(min=p.min(0).tolist(), max=p.max(0).tolist())
        self.doc['asset']['generator'] = 'PoketSoul / local three-view fit / AGY rig'
        text = json.dumps(self.doc, separators=(',',':')).encode()
        text += b' ' * (-len(text) % 4)
        header = struct.pack('<4sIII4s', b'glTF', 2, 28+len(text)+len(self.bin), len(text), b'JSON')
        path.write_bytes(header+text+struct.pack('<II', len(self.bin), 0x004e4942)+self.bin)


def camera(yaw, pitch=0):
    a, b = np.deg2rad([yaw, pitch])
    c, s, u, v = np.cos(a), np.sin(a), np.cos(b), np.sin(b)
    return np.array([[c, 0, s], [s*v, u, -c*v], [-s*u, v, c*u]])


def coverage(points, faces):
    # Intersect projected triangles with horizontal scan lines and integrate
    # the union of the resulting intervals, including UV seam duplicates.
    xy = points[:, :2]*[RES, -RES]+[CENTER, BASE]
    t = xy[faces]
    left, right = t[:, 1]-t[:, 0], t[:, 2]-t[:, 0]
    t = t[left[:, 0]*right[:, 1] < left[:, 1]*right[:, 0]]
    t = t[np.arange(len(t))[:, None], np.argsort(t[:, :, 1], axis=1)]
    first = np.ceil(t[:, 0, 1]).astype(int)
    steps = np.ceil(t[:, 2, 1]).astype(int)-first
    ids = np.repeat(np.arange(len(t)), steps)
    row = np.arange(len(ids))+(first+steps-np.cumsum(steps))[ids]
    a, b, c = t[ids].transpose(1, 0, 2)
    def cross(p, q):
        return p[:, 0]+(row-p[:, 1])*(q[:, 0]-p[:, 0])/np.maximum(q[:, 1]-p[:, 1], 1e-8)
    x = cross(a, c)
    y = np.where(row < b[:, 1], cross(a, b), cross(b, c))
    out = np.zeros((SIZE, SIZE), dtype=np.int32)
    np.add.at(out, (row, np.ceil(np.minimum(x, y)).astype(int)), 1)
    np.add.at(out, (row, np.ceil(np.maximum(x, y)).astype(int)), -1)
    return np.cumsum(out, axis=1) > 0


def ref(view):
    rgb = np.asarray(Image.open(VIEWS/(view+'.png')).convert('RGB'))
    fg = (rgb[:, :, 2] < 176) | (rgb[:, :, 0] < 179)
    y, x = np.where(fg)
    floor = y.max()+1
    scale = (floor-y.min())/HEIGHT
    axis = {'front':304, 'right':337.5, 'back':304}[view]
    line, col = np.indices((SIZE, SIZE))
    grid = [floor-.5+(line-BASE)/RES*scale, axis-.5+(col-CENTER)/RES*scale]
    return nd.map_coordinates(fg, grid, order=0, mode='constant')


def iou(a, b):
    return round(100*np.sum(a & b)/np.sum(a | b), 2)


def match(mask, target):
    # Locate the horizontal camera offset by correlation. Keep foot height fixed.
    ids = np.arange(-28, 29)
    corr = np.fft.irfft((np.fft.rfft(mask).conj()*np.fft.rfft(target)).sum(0))
    shift = ids[corr[ids].argmax()]
    return iou(np.roll(mask, shift, axis=1), target), shift/RES


def project(p, rotation, offset):
    return p@rotation.T + [offset, 0, 0]

def normalise(a):
    return a/np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-10)


def transfer_normals(old, new, faces, normal):
    # Transport the original fine shading by the change in the area-weighted
    # surface normal. Weld coincident points for this calculation only.
    _, vertex = np.unique(old, axis=0, return_inverse=True)
    vertex = vertex.ravel()
    indices = vertex[faces.ravel()]
    def average(p):
        a, b, c = p[faces].transpose(1, 0, 2)
        v = np.cross(b-a, c-a)
        return normalise(np.stack([np.bincount(indices, np.repeat(f, 3),
                         minlength=vertex.max()+1)[vertex] for f in v.T], axis=1))
    a, b = average(old), average(new)
    v = np.cross(a, b)
    dot = (a*b).sum(1, keepdims=True)
    n = normal + np.cross(v, normal)
    return normalise(n + np.cross(v, np.cross(v, normal))/np.maximum(.1, 1+dot))


def field(p, delta, confidence, radius):
    # Fit a smooth three-dimensional displacement field. Source vertices
    # duplicated across UV islands receive exactly the same displacement.
    grid = 88
    cell = 2.6
    xyz = (p+[110, 20, 110])/cell
    voxel = np.ravel_multi_index(np.rint(xyz).astype(int).T, (grid,)*3)
    def diffuse(samples):
        u = np.bincount(voxel, weights=samples, minlength=grid**3).reshape((grid,)*3)
        u = nd.gaussian_filter(u, radius/cell, mode='constant')
        return nd.map_coordinates(u, xyz.T, order=3)
    mass = diffuse(confidence)
    return np.column_stack([diffuse(shift*confidence)/(mass+.003) for shift in delta.T])


def bands(d, a, b):
    u = np.clip((d-a)/(b-a), 0, 1)
    return u*u*(3-2*u)


def profile(target):
    d = (nd.distance_transform_edt(~target)-nd.distance_transform_edt(target))/RES
    d = nd.gaussian_filter(d, .8*RES)
    gy, gx = np.gradient(d)
    return (d, gx*RES, -gy*RES)


def contour(p, faces, rotation, offset, goal):
    screen = project(p, rotation, offset)
    actual = coverage(screen, faces)
    xy = np.stack([BASE-screen[:, 1]*RES, CENTER+screen[:, 0]*RES])
    def sample(a):
        return nd.map_coordinates(a, xy, order=1)
    gap = nd.distance_transform_edt(actual)/RES
    # Only points on the visible outer contour vote for a displacement.
    confidence = np.exp(-np.square(sample(gap)/1.15))
    d, gx, gy = [sample(m) for m in goal]
    length = np.maximum(.5, np.hypot(gx, gy))
    change = np.column_stack([gx, gy]) * (-np.clip(d, -6, 6)/length)[:, None]
    shift = change@rotation[:2]
    confidence *= 1/(1+np.square(d/7))
    return shift, confidence


def correct_rest(s, p, views):
    x, y, z = p.T
    tail = s.influence('Tail')
    paws = s.influence('Shoulder', 'ForePaw')
    # The profile shows the near forepaw ahead of the belly. Preserve the
    # shoulder attachment and the separate wrist motion on the existing rig.
    lift = paws*bands(y, 70, 42)
    delta = np.zeros_like(p)
    delta[:, 0] = np.sign(x)*(1.1*lift + .9*bands(y, 78, 99)*bands(y, 140, 115)*
                             bands(z, 18, 36)*bands(abs(x), 6, 21))
    delta[:, 1] = 2.35*lift + 1.35*tail*bands(y, 54, 120)
    delta[:, 2] = 4.7*lift - 2.7*tail*bands(y, 31, 100)
    q = p + field(p, delta, np.ones(len(p)), 2.9)
    paired = 1-bands(tail, 0, .45)
    paired *= bands(z, -47, -34)
    for radius in [10., 7.5, 6., 5.]:
        movement = np.zeros_like(p)
        total = np.zeros_like(p)
        for key, (rot, offset, target) in views.items():
            move, w = contour(q, s.faces, rot, offset, target)
            if key=='right':
                # The drawing is slightly turned. Preserve bilateral symmetry
                # instead of pushing the far-side ear above its partner.
                strength = np.array([0., .43, 1.])
                w *= 1-.8*bands(y, 139, 166)
            else:
                strength = np.array([1., 1., 0.])
            part = w[:, None]*strength
            movement += move*part
            total += part
        updates = []
        for k in [0, 1, 2]:
            a = movement[:, k]/np.maximum(total[:, k], 1e-6)
            sign = -1 if k==0 else 1
            both = np.vstack([p, p*[-1, 1, 1]])
            weights = np.r_[total[:, k], total[:, k]*paired]
            updates.append(field(both, np.r_[a, sign*a][:, None], weights, radius)[:len(p), 0])
        update = np.array(updates).T
        # Keep the paw pads, floor and limb lengths stable in motion.
        update *= (.72*bands(y, 2, 16))[:, None]
        update[:, 1] *= bands(y, 178, 166)
        q += update
    return refine_body(p, q, paired)


def refine_body(p, fitted, paired):
    """Keep the source's smooth belly and eye shape under the outline fit."""
    x, y, z = p.T
    # In the oblique view the near arm hides the belly. Spreading that
    # contour's *local* correction to the trunk creates a crease. Filter
    # the displacement, never the skin itself, so fingers and knees survive.
    mirror = np.array([-1., 1., 1.])
    delta = fitted-p
    offset = field(np.vstack([p, p*mirror]), np.vstack([delta, delta*mirror]),
                   np.tile(paired, 2), 12.)[:len(p)]

    # The drawing widens both eyes and shoulders. Constrain width to the
    # undistorted rig, tapering the body slightly toward its centre line.
    torso = bands(y, 97, 58)
    offset[:, 0] = -.026*x*torso
    # Keep a rounded abdomen from the lower chest to the top of the thighs.
    # A single broad depth adjustment preserves its original convex section.
    belly = bands(z, 5, 27)*bands(y, 6, 26)*bands(y, 76, 53)
    offset[:, 2] += belly*(-1.9-offset[:, 2])

    # Blend out before the ear and tail tips. The feet can move inwards
    # with the hips but must keep their height and contact patch.
    blend = bands(y, 150, 122)*bands(z, -44, -28)
    offset[:, 1:] *= bands(y, 4, 18)[:, None]
    return fitted + (offset-delta)*blend[:, None]


def restore_motion(s, old):
    # Match the original floor and flight trajectories at the actual skin
    # surface. A shoulder correction moves its child paw with the same delta.
    doc = s.doc
    nodes = doc['nodes']
    parent = {c:i for i,n in enumerate(nodes) for c in n.get('children', [])}
    inverse = s.array(doc['skins'][0]['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    ids, weights = s.JOINTS_0, s.WEIGHTS_0
    pos = s.POSITION.astype(float)
    def bound(part):
        return s.bones[s.names.index(part)]
    paws = []
    for side in ['L','R']:
        name = 'Shoulder_'+side
        influence = s.influence(name, 'ForePaw_'+side)
        paws.append((bound(name), np.flatnonzero(influence>.55), influence))
    for clip in doc['animations']:
        if clip['name']=='Idle':
            continue
        channels = {(c['target']['node'],c['target']['path']):
                    s.array(clip['samplers'][c['sampler']]['output']) for c in clip['channels']}
        hips = channels[bound('Pelvis'), 'translation']
        for k in range(len(hips)):
            world = {}
            for i in s.bones:
                def attr(key, default):
                    keys = channels.get((i, key))
                    return keys[k] if keys is not None else nodes[i].get(key, default)
                matrix = np.eye(4)
                matrix[:3, :3] = Rotation.from_quat(attr('rotation',[0,0,0,1])).as_matrix()*attr('scale',[1,1,1])
                matrix[:3, 3] = attr('translation',[0,0,0])
                world[i] = world[parent[i]]@matrix if i in parent else matrix
            row = (np.stack([world[i] for i in s.bones])@inverse)[:,1,:]
            skin_y = np.einsum('ij,ijk->ik', weights, row[ids])
            def height(vertices):
                return np.einsum('ij,ij->i', skin_y[:, :3], vertices)+skin_y[:, 3]
            before, after = height(old), height(pos)
            if clip['name'] in ('Walk','Run'):
                for i, mask, influence in paws:
                    ground = before[mask].min()
                    # Find the downward correction that restores the lowest
                    # point, taking partial weights at the wrist into account.
                    delta = np.max((ground-after[mask])/influence[mask])
                    channels[i,'translation'][k] += np.linalg.solve(world[parent[i]][:3,:3], [0,delta,0])
                    after += influence*delta
            hips[k,1] += before.min()-after.min()


def build():
    s = Skin(SOURCE)
    p = s.POSITION.astype(float)*UNITS
    targets = {k:ref(k) for k in ('front', 'right', 'back')}
    def evaluate(angle):
        return match(coverage(p@camera(angle).T, s.faces), targets['right'])
    angles = {a:evaluate(a) for a in range(60, 91)}
    angle = max(angles, key=lambda k:angles[k][0])
    print('Right view yaw', angle, 'offset', angles[angle][1])
    views = {k:(camera(yaw), off, profile(targets[k]))
             for k, yaw, off in [('front', 0, 0), ('right', angle, angles[angle][1]), ('back', 180, 0)]}
    q = correct_rest(s, p, views)
    for key, (rot, off, _) in views.items():
        print(key, 'old/new silhouette IoU', *(iou(coverage(project(x, rot, off), s.faces), targets[key])
                                               for x in [p, q]))
    print('Displacement p50, p95, max', np.percentile(np.linalg.norm(q-p, axis=1), [50,95,100]))
    s.NORMAL[:] = transfer_normals(p, q, s.faces, s.NORMAL.astype(float))
    s.POSITION[:] = q/UNITS
    restore_motion(s, p/UNITS)
    s.doc['extras'] = {'turnaround':'smooth-v2', 'profileYaw':angle, 'profileOffset':float(angles[angle][1])/UNITS}
    s.save(OUTPUT)


if __name__ == '__main__':
    build()
