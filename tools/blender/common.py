# Shared helpers for the Blender art scripts (run headless: blender -b --factory-startup -P script.py -- outdir)
import bpy, math, sys, os

def outdir():
    a = sys.argv; d = a[a.index('--') + 1] if '--' in a else '/tmp/art'
    os.makedirs(d, exist_ok=True); return d

def reset(res=1024, samples=32):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = False
    sc.cycles.max_bounces = 4
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'
    sc.render.resolution_x = sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; sc.render.image_settings.color_depth = '8'
    sc.render.film_transparent = False
    return sc

def top_cam(sc, size=1.0):
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = size
    cam = bpy.data.objects.new('cam', cd); cam.location = (0, 0, 10); sc.collection.objects.link(cam); sc.camera = cam
    cd.clip_end = 100
    return cam

def world(sc, col=(1, 1, 1), strength=1.0):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (*col, 1); bg.inputs['Strength'].default_value = strength
    return w

def sun(sc, rot=(0.35, 0.2, 0.6), energy=3.0, angle=0.2):
    ld = bpy.data.lights.new('sun', 'SUN'); ld.energy = energy; ld.angle = angle
    o = bpy.data.objects.new('sun', ld); o.rotation_euler = rot; sc.collection.objects.link(o); return o

def render(sc, path, depth='8'):
    sc.render.image_settings.color_mode = 'BW' if depth == '16' else 'RGB'; sc.render.image_settings.color_depth = depth
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def srgb2lin(c):
    return tuple(((v / 255) / 12.92 if v / 255 <= .04045 else (((v / 255) + .055) / 1.055) ** 2.4) for v in c)

def hexlin(h):
    h = h.lstrip('#'); return srgb2lin((int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)))

class NT:
    """tiny node-tree builder: n = NT(material); n.new('ShaderNodeMath', operation='SINE'); n.link(a, 0, b, 0)"""
    def __init__(self, mat):
        mat.use_nodes = True; self.t = mat.node_tree; self.t.nodes.clear()
    def new(self, kind, **kw):
        nd = self.t.nodes.new(kind)
        for k, v in kw.items():
            if hasattr(nd, k): setattr(nd, k, v)
            else: nd.inputs[k].default_value = v
        return nd
    def link(self, a, ao, b, bi):
        self.t.links.new(a.outputs[ao], b.inputs[bi]); return b
    def math(self, op, a, b=None, av=None, bv=None):
        m = self.new('ShaderNodeMath', operation=op)
        for i, (src, val) in enumerate(((a, av), (b, bv))):
            if src is not None: self.t.links.new(src if not hasattr(src, 'outputs') else src.outputs[0], m.inputs[i])
            elif val is not None: m.inputs[i].default_value = val
        return m

def seamless4d(n, uvsock, radius):
    """UV in 0..1 -> (vector, w) on a 4D torus so noise/voronoi tiles perfectly"""
    sep = n.new('ShaderNodeSeparateXYZ'); n.t.links.new(uvsock, sep.inputs[0])
    tau = 2 * math.pi
    au = n.math('MULTIPLY', sep.outputs[0], bv=tau); av = n.math('MULTIPLY', sep.outputs[1], bv=tau)
    cu = n.math('MULTIPLY', n.math('COSINE', au), bv=radius); su = n.math('MULTIPLY', n.math('SINE', au), bv=radius)
    cv = n.math('MULTIPLY', n.math('COSINE', av), bv=radius); sv = n.math('MULTIPLY', n.math('SINE', av), bv=radius)
    comb = n.new('ShaderNodeCombineXYZ')
    n.link(cu, 0, comb, 0); n.link(su, 0, comb, 1); n.link(cv, 0, comb, 2)
    return comb.outputs[0], sv.outputs[0]
