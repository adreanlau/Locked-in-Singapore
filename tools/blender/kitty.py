# Sculpts the kitty's head in Blender: a round skull with soft fluffy cheeks, little whisker pads and a gentle chin,
# made from metaballs and wrapped onto the same sphere the game uses (so the fur, hoods, hats and glasses still fit).
# Writes src/gen/kittyhead.js: the moved sphere points, packed as base64 16-bit numbers.
# Run: blender -b --factory-startup -P tools/blender/kitty.py -- src/gen
import bpy, bmesh, math, sys, os, struct, base64
sys.path.insert(0, os.path.dirname(__file__))
from common import *
OUT = outdir()
W, H, R = 40, 30, .4   # sphere segments (match avatar.js) and radius
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene

# --- the target shape, in Blender axes (x right, -y forward/face, z up) ---
mb = bpy.data.metaballs.new('head'); mb.resolution = .012; mb.threshold = .6
def ball(x, y, z, r, s=2.0, kind='BALL', size=None):
    e = mb.elements.new(); e.type = kind; e.co = (x, y, z); e.radius = r; e.stiffness = s
    if size: e.size_x, e.size_y, e.size_z = size
    return e
ball(0, 0, 0, .62)                                   # skull
for sx in (-1, 1):
    ball(sx * .27, -.16, -.13, .2, 1.4)               # fluffy cheeks, low and to the side
    ball(sx * .31, -.05, -.17, .15, 1.2)              # cheek fluff sweeping back
    ball(sx * .068, -.33, -.135, .085, 1.6)           # whisker pads beside the nose
ball(0, -.3, -.21, .09, 1.2)                          # little chin
mo = bpy.data.objects.new('meta', mb); sc.collection.objects.link(mo)
bpy.context.view_layer.objects.active = mo; mo.select_set(True)
bpy.ops.object.convert(target='MESH'); target = bpy.context.object
sm = target.modifiers.new('sm', 'SMOOTH'); sm.factor = .5; sm.iterations = 6
bpy.ops.object.modifier_apply(modifier='sm')

# --- a sphere laid out exactly like THREE.SphereGeometry(R, W, H) (rows top to bottom, seam duplicated) ---
def three_dir(ix, iy):
    u, v = ix / W, iy / H; phi, th = u * 2 * math.pi, v * math.pi
    return (-math.cos(phi) * math.sin(th), math.cos(th), math.sin(phi) * math.sin(th))   # three axes
b2t = lambda x, y, z: (x, z, -y); t2b = lambda x, y, z: (x, -z, y)
verts = [t2b(*[c * R for c in three_dir(ix, iy)]) for iy in range(H + 1) for ix in range(W + 1)]
faces = []
for iy in range(H):
    for ix in range(W):
        a, b = iy * (W + 1) + ix + 1, iy * (W + 1) + ix; c, d = (iy + 1) * (W + 1) + ix, (iy + 1) * (W + 1) + ix + 1
        faces.append((a, b, c, d))
me = bpy.data.meshes.new('sph'); me.from_pydata(verts, [], faces); me.update()
sph = bpy.data.objects.new('sph', me); sc.collection.objects.link(sph)

# wrap the sphere onto the sculpt along each point's own direction from the centre
from mathutils import Vector
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get(); tree = BVHTree.FromObject(target, dg)
pts = []
for v in me.vertices:
    d = v.co.normalized(); hit = tree.ray_cast(Vector((0, 0, 0)), d, 2.0)
    pts.append(hit[0] if hit[0] is not None else v.co.copy())
# keep the top and back of the skull exactly the game's sphere (hoods and hats sit there); only the face area may move
top = [p.length for p, v in zip(pts, me.vertices) if v.co.normalized().z > .9]
k = R / (sum(top) / len(top))
out = []
for p, v in zip(pts, me.vertices):
    d = v.co.normalized(); r = p.length * k
    face = max(0.0, min(1.0, (-d.y + .15) / .6)) * max(0.0, min(1.0, (.35 - d.z) / .5))   # front and lower half
    dr = (r - R) * face * .55; dr = .05 * math.tanh(dr / .05)   # gentle: at most about 5 cm of extra fluff
    r = R + dr
    out.append(d * r)
# soften: two passes of neighbour averaging on the radius only
rad = [p.length for p in out]
nbr = [[] for _ in out]
for f in faces:
    for i in range(4): a, b = f[i], f[(i + 1) % 4]; nbr[a].append(b); nbr[b].append(a)
for _ in range(2):
    rad = [.5 * rad[i] + .5 * sum(rad[j] for j in nbr[i]) / len(nbr[i]) for i in range(len(rad))]
out = [p.normalized() * r for p, r in zip(out, rad)]
# seam and poles: the duplicated points must sit on the same spot
for iy in range(H + 1):
    a, b = iy * (W + 1), iy * (W + 1) + W; m = (out[a] + out[b]) / 2; out[a] = out[b] = m
for iy in (0, H):
    row = [out[iy * (W + 1) + ix] for ix in range(W + 1)]; m = sum(row, Vector()) / len(row)
    for ix in range(W + 1): out[iy * (W + 1) + ix] = m
# pack the radius per point (the direction is the sphere's own), 16-bit: r / R * 32768
vals = [max(0, min(65535, round(p.length / R * 32768))) for p in out]
blob = base64.b64encode(struct.pack('<%dH' % len(vals), *vals)).decode()
print('radius range', min(p.length for p in out), max(p.length for p in out))
os.makedirs(OUT, exist_ok=True)
open(f'{OUT}/kittyhead.js', 'w').write(
    '// Made by tools/blender/kitty.py (Blender sculpt of the kitty head). Do not edit by hand.\n'
    f'export const HEAD = {{ w: {W}, h: {H}, r: {R}, data: \'{blob}\' }};\n')
# a preview render of the sculpt
for o in (target,): o.hide_render = True
me.update(); 
for i, p in enumerate(out): me.vertices[i].co = p
for poly in me.polygons: poly.use_smooth = True
mat = bpy.data.materials.new('m'); n = NT(mat); bs = n.new('ShaderNodeBsdfPrincipled'); bs.inputs['Base Color'].default_value = (*hexlin('#f7b25c'), 1); bs.inputs['Roughness'].default_value = .8; o_ = n.new('ShaderNodeOutputMaterial'); n.link(bs, 0, o_, 0)
me.materials.append(mat); sph.scale = (1.12, 1, .95)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x = sc.render.resolution_y = 400
sc.view_settings.view_transform = 'Standard'
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (.7, -1.6, .05); cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
world(sc, (1, .95, .97), .8); sun(sc, (.6, .2, .5), 3)
sc.render.filepath = f'{OUT}/../../art/raw/head_preview.png'; bpy.ops.render.render(write_still=True)
print('KITTY DONE')
