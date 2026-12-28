# The Cloud Forest seen from the Cloud Dome Archive: a wrap-around picture for the windows (src/views.js) and the glass roof.
#   blender -b -P tools/blender/cloudforest.py -- out.png day|night|rain|snow width samples [roof]
import bpy, math, sys, random
from mathutils import Vector, Matrix, noise
out, cond, WD, SM = sys.argv[sys.argv.index('--') + 1:][:4]; WD, SM = int(WD), int(SM); ROOF = 'roof' in sys.argv
SPAN, UP, DOWN, PI = 240, .8, -.62, math.pi; rnd = random.Random(11)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)) + (1,)
def mat(name, col, rough=.6, emit=0, var=0, glow=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(col); b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = lin(col); b.inputs['Emission Strength'].default_value = emit
    if var: # every plant a little different, and leaves lighter towards the tip
        o = nt.nodes.new('ShaderNodeObjectInfo'); h = nt.nodes.new('ShaderNodeHueSaturation'); h.inputs['Color'].default_value = lin(col); r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value = 1 - var; r.inputs['To Max'].default_value = 1 + var
        q = nt.nodes.new('ShaderNodeMapRange'); q.inputs['To Min'].default_value = .5 - var * .09; q.inputs['To Max'].default_value = .5 + var * .09
        nt.links.new(o.outputs['Random'], r.inputs['Value']); nt.links.new(r.outputs[0], h.inputs['Value']); nt.links.new(o.outputs['Random'], q.inputs['Value']); nt.links.new(q.outputs[0], h.inputs['Hue']); nt.links.new(h.outputs[0], b.inputs['Base Color'])
        t = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(h.outputs[0], t.inputs[0]); x = nt.nodes.new('ShaderNodeMixShader'); x.inputs[0].default_value = .28; nt.links.new(b.outputs[0], x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], nt.nodes['Material Output'].inputs[0])
    return m
def obj(name, v, f, mats, idx=None, smooth=True, hide=False):
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); [me.materials.append(m) for m in (mats if isinstance(mats, list) else [mats])]
    if idx: me.polygons.foreach_set('material_index', idx)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(f))
    me.update(); o = bpy.data.objects.new(name, me)
    if not hide: sc.collection.objects.link(o)
    return o
def put(p, loc, s=1, up=None, spin=None, tilt=.12):
    o = bpy.data.objects.new('i', p.data); sc.collection.objects.link(o); n = Vector(up or (0, 0, 1)); n = (n + Vector((rnd.uniform(-tilt, tilt), rnd.uniform(-tilt, tilt), 0))).normalized()
    o.matrix_world = Matrix.Translation(loc) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rnd.uniform(0, 2 * PI) if spin is None else spin, 4, 'Z') @ Matrix.Scale(s, 4); return o

# ---------- plants, each kind built once ----------
class B: # collects leaves into one mesh
    def __init__(s): s.v, s.f, s.i = [], [], []
    def leaf(s, base, d, up, L, w, droop=.5, m=0, seg=5, cup=.18):
        d = Vector(d).normalized(); side = d.cross(Vector(up)).normalized(); u = side.cross(d).normalized(); k = len(s.v); base = Vector(base)
        for j in range(seg + 1):
            t = j / seg; ww = w * math.sin(PI * min(1, t * .93 + .05)) ** .75 * (1 - t * .25); c = base + d * (L * t * (1 - droop * t * .35)) + u * (L * (.35 * t - droop * t * t)); s.v += [tuple(c - side * ww + u * ww * cup), tuple(c), tuple(c + side * ww + u * ww * cup)]
        for j in range(seg):
            a = k + j * 3; s.f += [(a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)]; s.i += [m, m]
    def tube(s, pts, r, m=1, n=6):
        k = len(s.v)
        for q, p in enumerate(pts): s.v += [(p[0] + math.cos(a * 2 * PI / n) * r, p[1] + math.sin(a * 2 * PI / n) * r, p[2]) for a in range(n)]
        for q in range(len(pts) - 1):
            for a in range(n): s.f.append((k + q * n + a, k + q * n + (a + 1) % n, k + q * n + n + (a + 1) % n, k + q * n + n + a)); s.i.append(m)
    def ball(s, c, r, m=2, n=8):
        k = len(s.v)
        for a in range(n // 2 + 1):
            for b in range(n): th = PI * a / (n // 2); s.v.append((c[0] + r * math.sin(th) * math.cos(b * 2 * PI / n), c[1] + r * math.sin(th) * math.sin(b * 2 * PI / n), c[2] + r * math.cos(th)))
        for a in range(n // 2):
            for b in range(n): s.f.append((k + a * n + b, k + a * n + (b + 1) % n, k + a * n + n + (b + 1) % n, k + a * n + n + b)); s.i.append(m)
    def make(s, name, mats): return obj(name, s.v, s.f, mats, s.i, True, True)
greens = [mat('g%d' % i, c, .5, var=.3) for i, c in enumerate(['#5fbf5a', '#3f9e5c', '#8bd05a', '#2f8a5e', '#a9dc72'])]
stem, bark = mat('stem', '#5a8a4a', .8), mat('bark', '#9a6f55', .9); petal = [mat('p%d' % i, c, .55, var=.12) for i, c in enumerate(['#ff8fc0', '#c99cf5', '#fff2f7', '#ffd166', '#ff7f9e'])]
def broad(m, n=16, seed=1):
    r = random.Random(seed); b = B()
    for i in range(n): a = i * 2.4 + r.uniform(-.2, .2); e = .25 + .95 * i / n; b.leaf((0, 0, 0), (math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e)), (0, 0, 1), r.uniform(.7, 1.05), .2, .65)
    return b.make('broad', [m])
def fern(m, n=13, seed=2):
    r = random.Random(seed); b = B()
    for i in range(n):
        a = i * 2.4 + r.uniform(-.2, .2); L = r.uniform(.95, 1.25); e = r.uniform(.5, .95); P = lambda t: Vector((math.cos(a) * L * t * math.cos(e * (1 - t * .5)), math.sin(a) * L * t * math.cos(e * (1 - t * .5)), L * (math.sin(e) * t - .95 * t * t)))
        for j in range(2, 17):
            t = j / 17; p = P(t); d = (P(t + .03) - p).normalized(); sd = d.cross(Vector((0, 0, 1))).normalized(); w = .3 * math.sin(PI * (t * .9 + .08)) ** .8
            for q in (-1, 1): b.leaf(p, sd * q + d * .45, (0, 0, 1), w, .034, .35, seg=2)
    return b.make('fern', [m])
def bush(m, n=230, seed=3, fl=None):
    r = random.Random(seed); b = B(); b.ball((0, 0, .45), .43, 1, 14)
    for i in range(n):
        z = r.uniform(-.55, 1); a = r.uniform(0, 2 * PI); q = math.sqrt(1 - z * z); d = Vector((q * math.cos(a), q * math.sin(a), z)); bump = 1 + .12 * math.sin(a * 3 + z * 4); t = d.cross(Vector((r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(-1, 1)))).normalized(); b.leaf(d * .42 * bump + Vector((0, 0, .45)), d * .75 + t * .6, d, .2, .065, .5, seg=3)
        if fl and i % 7 == 0: b.ball(d * .56 * bump + Vector((0, 0, .45)), .045, 2, 8)
    return b.make('bush', [m, greens[3]] + ([fl] if fl else []))
def orchid(pm, seed=4):
    r = random.Random(seed); b = B()
    for i in range(9): a = i * 2.4; b.leaf((0, 0, 0), (math.cos(a), math.sin(a), .5), (0, 0, 1), .5, .1, .6)
    for s in range(5):
        a = s * 1.3; pts = [(math.cos(a) * .4 * t * t, math.sin(a) * .4 * t * t, .95 * t - .2 * t ** 3) for t in [j / 6 for j in range(7)]]; b.tube(pts, .012, 1, 5)
        for j in range(3, 7):
            c = Vector(pts[j]) + Vector((r.uniform(-.03, .03), r.uniform(-.03, .03), 0)); f = Vector((math.cos(a), math.sin(a), .2)).normalized(); sx = f.cross(Vector((0, 0, 1))).normalized(); sz = sx.cross(f)
            for k in range(5): q = k * 2 * PI / 5 + PI / 2; b.leaf(c, sx * math.cos(q) + sz * math.sin(q) + f * .15, f, .12, .05, .1, 2, 3, .1)
            b.ball(c + f * .02, .022, 3, 6)
    return b.make('orchid', [greens[0], stem, pm, petal[3]])
def vine(m, L=3.2, seed=5):
    r = random.Random(seed); b = B(); pts = [(math.sin(t * 5) * .06, math.cos(t * 4) * .05, -L * t) for t in [j / 24 for j in range(25)]]; b.tube(pts, .014, 1, 4)
    for j in range(80): t = r.random(); a = r.uniform(0, 2 * PI); b.leaf((math.sin(t * 5) * .06, math.cos(t * 4) * .05, -L * t), (math.cos(a), math.sin(a), -.5), (0, 0, 1), .22 * (1.15 - t * .6), .07, .4, seg=3)
    return b.make('vine', [m, stem])
def treefern(m, seed=6):
    r = random.Random(seed); b = B(); b.tube([(math.sin(t * 2) * .1, 0, 3.2 * t) for t in [j / 8 for j in range(9)]], .13, 1, 10)
    for i in range(16):
        a = i * 2.4; L = r.uniform(1.7, 2.2); e = r.uniform(.45, .95); P = lambda t: Vector((math.cos(a) * L * t + .09, math.sin(a) * L * t, 3.2 + L * (math.sin(e) * t - .9 * t * t)))
        for j in range(1, 24):
            t = j / 24; p = P(t); d = (P(t + .02) - p).normalized(); sd = d.cross(Vector((0, 0, 1))).normalized(); w = .46 * math.sin(PI * (t * .88 + .1)) ** .8
            for q in (-1, 1): b.leaf(p, sd * q + d * .5, (0, 0, 1), w, .045, .4, seg=2)
    return b.make('treefern', [m, bark])
K = {'broad': [broad(greens[i], seed=i) for i in (0, 1, 2, 3)] + [broad(petal[4], 14, 9)], 'fern': [fern(greens[i], seed=20 + i) for i in (0, 2, 4)], 'bush': [bush(greens[i], seed=30 + i) for i in (0, 1, 2, 3)] + [bush(greens[1], 230, 40 + i, petal[i]) for i in (0, 1, 2)],
     'orchid': [orchid(p, 50 + i) for i, p in enumerate(petal[:3])], 'vine': [vine(greens[i], seed=60 + i) for i in (0, 2, 4)], 'treefern': [treefern(greens[i], 70 + i) for i in (0, 2)]}

# ---------- the mountain: a tall, soft, lumpy cloud mountain ----------
G = -5.8; MX, MY, TOP = -1.5, 25, 14.5
def rad(z, a): # its radius at a height, with lumps and ledges
    t = (z - G) / (TOP - G); base = 11.5 * (1 - t) ** .62 + 2.6 * (1 - t ** 5); q = Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, z * .16)); return max(.05, base * (1 + .2 * noise.noise(q) + .1 * noise.noise(q * 2.7)) + .45 * abs(math.sin(z * .9 + math.sin(a * 2) * 1.2)))
def surf(z, a): r = rad(z, a); return Vector((MX + math.cos(a) * r, MY + math.sin(a) * r, z))
def norm(z, a): n = (surf(z, a + .04) - surf(z, a - .04)).cross(surf(min(TOP - .01, z + .15), a) - surf(z - .15, a)); return n.normalized()
rock = mat('rock', '#5f8f62', .95); nz, na = 90, 160; v = [tuple(surf(G - .5 + (TOP - .02 - G + .5) * j / nz, i * 2 * PI / na)) for j in range(nz + 1) for i in range(na)]
obj('mountain', v, [(j * na + i, j * na + (i + 1) % na, (j + 1) * na + (i + 1) % na, (j + 1) * na + i) for j in range(nz) for i in range(na)], rock)
FA = -PI / 2 + .1 # the waterfall faces the room, a touch to the right
fw = lambda z: 1.15 + .55 * (TOP - z) / (TOP - G) # half width of the water
falls = [(FA, .8, 11.9), (FA - .36, .3, 6.6), (FA + .4, .26, 8.4)]
def nearfall(z, a, pad=.35):
    return any(z < top + .3 and abs((a - fa + PI) % (2 * PI) - PI) * rad(z, a) < fw(z) * k + pad for fa, k, top in falls)
n = 0
while n < 3300: # plants all over it: ferns and leaves, flowers here and there, vines under the ledges
    a = rnd.uniform(-PI - .35, .35); z = G + (TOP - G) * rnd.random() ** .85
    if nearfall(z, a): continue
    p, u = surf(z, a), norm(z, a); up = (u * .75 + Vector((0, 0, .8))).normalized(); q = rnd.random(); n += 1
    if q < .34: put(rnd.choice(K['bush']), p - u * .15, rnd.uniform(.8, 1.5), up)
    elif q < .62: put(rnd.choice(K['fern']), p, rnd.uniform(.8, 1.4), up)
    elif q < .85: put(rnd.choice(K['broad'][:4] if q < .81 else K['broad'][4:]), p, rnd.uniform(.7, 1.3), up)
    elif q < .93: put(rnd.choice(K['orchid']), p + u * .3, rnd.uniform(1.1, 1.6), up)
    else: put(rnd.choice(K['vine']), p + u * .55, rnd.uniform(.6, 1.1), tilt=.03)
for i in range(9): a = rnd.uniform(-PI, 0); put(rnd.choice(K['treefern']), surf(TOP - rnd.uniform(.5, 3), a), rnd.uniform(.7, 1), tilt=.15) if not nearfall(TOP - 2, a, 1.2) else None

# ---------- water: thin silky curtains that follow the rock, foam where they land, a pool ----------
def water(name, streak, strength):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    uv = N('ShaderNodeUVMap'); mp = N('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (streak, .55, 1); tx = N('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = 1; tx.inputs['Detail'].default_value = 5; L(uv.outputs[0], mp.inputs[0]); L(mp.outputs[0], tx.inputs[0])
    cr = N('ShaderNodeValToRGB'); cr.color_ramp.elements[0].position = .33; cr.color_ramp.elements[0].color = (.24, .52, .76, 1); cr.color_ramp.elements[1].position = .64; cr.color_ramp.elements[1].color = (.95, .985, 1, 1); L(tx.outputs[0], cr.inputs[0])
    sp = N('ShaderNodeSeparateXYZ'); L(uv.outputs[0], sp.inputs[0]); e = N('ShaderNodeMath'); e.operation = 'PINGPONG'; e.inputs[1].default_value = .5; L(sp.outputs[0], e.inputs[0]); er = N('ShaderNodeMapRange'); er.inputs['From Max'].default_value = .13; L(e.outputs[0], er.inputs[0])
    al = N('ShaderNodeMath'); al.operation = 'MULTIPLY'; ar = N('ShaderNodeMapRange'); ar.inputs['From Min'].default_value = .28; ar.inputs['From Max'].default_value = .5; ar.inputs['To Min'].default_value = .5; L(tx.outputs[0], ar.inputs[0]); L(ar.outputs[0], al.inputs[0]); L(er.outputs[0], al.inputs[1])
    df = N('ShaderNodeBsdfPrincipled'); df.inputs['Roughness'].default_value = .35; L(cr.outputs[0], df.inputs['Base Color']); L(cr.outputs[0], df.inputs['Emission Color']); df.inputs['Emission Strength'].default_value = strength; L(al.outputs[0], df.inputs['Alpha']); o = N('ShaderNodeOutputMaterial'); L(df.outputs[0], o.inputs[0]); return m
wm = water('water', 26, {'day': .1, 'snow': .1, 'rain': .08, 'night': .2}[cond])
for fa, k, top in falls:
    for lay in range(2 if k > .5 else 1):
        ns, nw = 90, 14; v, f, uvs = [], [], []; out_ = 0
        far = 0
        for j in range(ns + 1): # the water never goes back in: it falls from ledge to ledge
            z = top + (G - top) * j / ns; far = max(far, rad(z, fa)); 
            lip = 1.5 * max(0, 1 - j / 6) ** 2; zz = z - .55 * (max(0, 1 - j / 6) ** 2) * 0
            for i in range(nw + 1): x = (i / nw - .5) * 2 * fw(z) * k * (.93 if lay else 1); c = math.cos(fa) * (far + .3 + lay * .18 - lip), math.sin(fa) * (far + .3 + lay * .18 - lip); v.append((MX + c[0] - math.sin(fa) * x, MY + c[1] + math.cos(fa) * x - .25 * (1 - (2 * i / nw - 1) ** 2) * k, z + .25 * lip)); uvs.append((i / nw, j / ns * 3 + lay * 7.3 + k * 3))
        for j in range(ns):
            for i in range(nw): a = j * (nw + 1) + i; f.append((a, a + 1, a + nw + 2, a + nw + 1))
        o = obj('fall', v, f, wm); ul = o.data.uv_layers.new(name='UVMap'); [setattr(ul.data[lp.index], 'uv', uvs[lp.vertex_index]) for lp in o.data.loops]
        base = Vector((MX + math.cos(fa) * (far + .4), MY + math.sin(fa) * (far + .4), G))
        if not lay:
            pool = mat('pool', '#74cadd', .08); foam = mat('foam', '#f4fcff', .9, .15)
            if k > .5: POOL = (base.x, base.y - 1.2)
            if k > .5: bpy.ops.mesh.primitive_cylinder_add(radius=6.2, depth=.3, location=(base.x, base.y - 1.2, G + .12), vertices=72); o = bpy.context.object; o.scale.y = .62; o.data.materials.append(pool)
            for i in range(46 if k > .5 else 14): bpy.ops.mesh.primitive_uv_sphere_add(radius=rnd.uniform(.12, .42) * (1 if k > .5 else .7), location=(base.x + rnd.gauss(0, 1.1 * max(k, .5)), base.y + rnd.uniform(-.7, .3), G + .22 + rnd.uniform(0, .25)), segments=14, ring_count=8); o = bpy.context.object; o.data.materials.append(foam); bpy.ops.object.shade_smooth()

for fa, k, top in falls: # leaves lean over the lip and along both edges, so the water comes out of the green
    for i in range(int(150 * max(k, .45))):
        z = top + rnd.uniform(-.1, .9) if i % 5 == 0 else rnd.uniform(G + .8, top); sd = rnd.choice((-1, 1)); a = fa + (rnd.uniform(-1, 1) * fw(top) * k if i % 5 == 0 else sd * (fw(z) * k + rnd.uniform(.05, .75))) / max(1.5, rad(z, fa)); p, u = surf(min(z, TOP - .1), a), norm(min(z, TOP - .2), a); put(rnd.choice(K['fern'] + K['broad'][:4] + K['bush'][:3]), p + u * (.1 if i % 5 == 0 else .3), rnd.uniform(.7, 1.15), (u * .8 + Vector((0, 0, .8))).normalized())
# ---------- the valley floor, paths, skywalks ----------
lawn = mat('lawn', '#79b765', .95); bpy.ops.mesh.primitive_circle_add(radius=52, fill_type='NGON', location=(0, 8, G), vertices=96); bpy.context.object.data.materials.append(lawn)
def ribbon(pts, w, h, m, zoff=0): # a flat walkway along points
    v, f = [], []
    for i, p in enumerate(pts):
        d = (Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)])); d.z = 0; s = Vector((d.y, -d.x, 0)).normalized() * w / 2; p = Vector(p); v += [tuple(p - s + Vector((0, 0, zoff))), tuple(p + s + Vector((0, 0, zoff))), tuple(p + s + Vector((0, 0, zoff - h))), tuple(p - s + Vector((0, 0, zoff - h)))]
    for i in range(len(pts) - 1): a = i * 4; f += [(a, a + 1, a + 5, a + 4), (a + 1, a + 2, a + 6, a + 5), (a + 2, a + 3, a + 7, a + 6), (a + 3, a, a + 4, a + 7)]
    return obj('walk', v, f, m, smooth=False)
cream, white, glassm = mat('cream', '#f0dfd0', .8), mat('steel', '#ffffff', .35), mat('rail', '#ffd3e4', .3)
pathp = [(MX + math.cos(a) * 17.5 * (1 + .05 * math.sin(3 * a)), MY - 2 + math.sin(a) * 17.0, G + .1) for a in [-PI * 1.15 + 1.3 * PI * i / 120 for i in range(121)]]; ribbon(pathp, 2.4, .1, cream)
ribbon([(x, 9.5 - .012 * x * x + math.sin(x * .3) * .8, G + .09) for x in [-38 + i * 76 / 90 for i in range(91)]], 2.2, .1, cream)
def skywalk(pts):
    ribbon(pts, 1.5, .22, white); lamp = mat('bulb', '#ffe3a8', .5, 7 if cond == 'night' else .4)
    for sd in (-1, 1):
        ed = []
        for i, p in enumerate(pts): d = Vector(pts[min(i + 1, len(pts) - 1)]) - Vector(pts[max(i - 1, 0)]); s = Vector((d.y, -d.x, 0)).normalized() * .72 * sd; ed.append(Vector(p) + s)
        for h, r_, m in ((1.05, .05, glassm), (.7, .022, white), (.38, .022, white)):
            cu = bpy.data.curves.new('r', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r_; sp = cu.splines.new('POLY'); sp.points.add(len(ed) - 1); [setattr(sp.points[i], 'co', (e.x, e.y, e.z + h, 1)) for i, e in enumerate(ed)]; cu.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('r', cu))
        for i in range(0, len(ed), 3):
            bpy.ops.mesh.primitive_cylinder_add(radius=.03, depth=1.05, location=ed[i] + Vector((0, 0, .52)), vertices=8); bpy.context.object.data.materials.append(white)
            if i % 6 == 0: bpy.ops.mesh.primitive_uv_sphere_add(radius=.085, location=ed[i] + Vector((0, 0, 1.12)), segments=10, ring_count=6); bpy.context.object.data.materials.append(lamp)
arc = lambda r, z0, z1, a0, a1, n=90: [(MX + math.cos(a0 + (a1 - a0) * i / n) * r, MY + math.sin(a0 + (a1 - a0) * i / n) * r, z0 + (z1 - z0) * i / n) for i in range(n + 1)]
skywalk(arc(15.2, 5.4, 3.6, -PI * 1.1, FA - .62)); skywalk(arc(15.6, 1.6, 4.9, FA + .62, .25)) # one each side, ending at look-out points beside the water
for a, z, r in ((FA - .62, 3.6, 15.2), (FA + .62, 1.6, 15.6)): bpy.ops.mesh.primitive_cylinder_add(radius=1.35, depth=.24, location=(MX + math.cos(a) * r, MY + math.sin(a) * r, z - .12), vertices=40); bpy.context.object.data.materials.append(white)
for a, z, r in [(-PI * 1.02, 5.2, 15.2), (-PI * .86, 4.7, 15.2), (-PI * .75, 4.1, 15.2), (-PI * .24, 2.6, 15.6), (-PI * .14, 3.8, 15.6), (.1, 4.6, 15.6)]: bpy.ops.mesh.primitive_cone_add(radius1=.2, radius2=.42, depth=z - G, location=(MX + math.cos(a) * r, MY + math.sin(a) * r, (z + G) / 2 - .15), vertices=16); bpy.context.object.data.materials.append(white)

# ---------- the garden round the valley ----------
import bisect
def onpath(x, y): return any((x - p[0]) ** 2 + (y - p[1]) ** 2 < 2.6 for p in pathp[::3]) or abs(y - (9.5 - .012 * x * x + math.sin(x * .3) * .8)) < 1.5
n = 0
while n < 4200:
    a = rnd.uniform(-.75, PI + .75); d = 9 + 34 * rnd.random() ** .8; x, y = math.cos(a) * d, math.sin(a) * d
    if (x - MX) ** 2 + (y - MY) ** 2 < 12.5 ** 2 and abs(x - MX) > 6.5 or (x - 0) ** 2 / 46 + (y - 13) ** 2 / 16 < 1 or onpath(x, y) or math.hypot(x, y - 8) > 41: n += .1; continue
    if math.hypot(x - MX, y - MY) < 9: continue
    n += 1; q = rnd.random(); s = 1 + d * .012; k = noise.noise(Vector((x * .13, y * .13, 0)))
    if q < .07 and d > 12: put(rnd.choice(K['treefern']), (x, y, G), rnd.uniform(1, 1.9))
    elif q < .45: put(K['bush'][int((k + 1) * 3.4) % 7], (x, y, G), rnd.uniform(1.0, 2.3) * s)
    elif q < .68: put(rnd.choice(K['fern']), (x, y, G), rnd.uniform(1.1, 1.9))
    elif q < .88: put(rnd.choice(K['broad'] if k > 0 else K['broad'][:4]), (x, y, G), rnd.uniform(1, 1.9))
    else: put(rnd.choice(K['orchid']), (x, y, G), rnd.uniform(1.2, 2))
for i in range(420): # low flowers and ferns on the lawn in front of the pool
    x, y = rnd.uniform(-13, 13), rnd.uniform(-3.5, 9)
    if x * x / 46 + (y - 13) ** 2 / 16 < 1.35 or onpath(x, y) or noise.noise(Vector((x * .3, y * .3, 4))) < -.12: continue
    o = put(rnd.choice(K['orchid'] + K['orchid'] + K['fern'] + K['broad'][:3] + K['bush'][4:]), (x, y, G), rnd.uniform(.45, .95)); o.hide_render = ((x - POOL[0]) / 6.9) ** 2 + ((y - POOL[1]) / 4.5) ** 2 < 1 or (cond == 'night' and (x - 1) ** 2 + (y - 5) ** 2 < 1.7) # none in the water, none right on the spotlight
for x, y, s in ((-10.5, 5.5, 2.0), (-7.4, 8.8, 1.75), (10.6, 6.0, 2.05), (13.5, 1.5, 1.9), (-13.5, .5, 2.1), (8.2, 10.5, 1.6), (-12, -4.5, 1.9), (12, -5, 2)): put(K['treefern'][int(s * 100) % 2], (x, y, G), s) # tall tree ferns close to the windows
for i in range(150): # a hedge of trees all round hides the foot of the dome
    a = i / 150 * 2 * PI; put(rnd.choice(K['bush'][:4]), (math.cos(a) * 43, 8 + math.sin(a) * 43, G), rnd.uniform(4, 7.5))

# ---------- the glass dome ----------
def dome(R, sq, nu, nv, r1, r2, cx, cy, z0):
    P = lambda i, j: (cx + math.cos(i * 2 * PI / nu) * R * math.cos(j / nv * PI / 2), cy + math.sin(i * 2 * PI / nu) * R * math.cos(j / nv * PI / 2), z0 + R * sq * math.sin(j / nv * PI / 2))
    def cu(pts, r, cyc=False):
        c = bpy.data.curves.new('d', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 2; s = c.splines.new('POLY'); s.points.add(len(pts) - 1); [setattr(s.points[i], 'co', (*p, 1)) for i, p in enumerate(pts)]; s.use_cyclic_u = cyc; c.materials.append(domem); sc.collection.objects.link(bpy.data.objects.new('d', c))
    for i in range(nu): cu([P(i, j / 4) for j in range(nv * 4 - 1)], r1 if i % 2 == 0 else r2)
    for j in range(1, nv): cu([P(i / 2, j) for i in range(nu * 2)], r2, True)
    for i in range(nu): # slim diagonals between the rings
        for j in range(0, nv - 1): cu([P(i, j), P(i + (1 if j % 2 else -1), j + 1)], r2 * .7)
domem = mat('dome', '#fbfcff' if cond != 'night' else '#8f9ad0', .4, .45 if cond != 'night' else .12); dome(46, .72, 40, 11, .2, .11, 0, 8, G)

if cond == 'snow': # soft drifts of snow lying on the glass, thicker towards the top
    m = bpy.data.materials.new('drift'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.96, .98, 1, 1); b.inputs['Emission Color'].default_value = (.9, .95, 1, 1); b.inputs['Emission Strength'].default_value = .75
    g = nt.nodes.new('ShaderNodeNewGeometry'); tx = nt.nodes.new('ShaderNodeTexNoise'); tx.inputs['Scale'].default_value = .16; tx.inputs['Detail'].default_value = 3; nt.links.new(g.outputs['Position'], tx.inputs[0]); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], sp.inputs[0])
    hi = nt.nodes.new('ShaderNodeMapRange'); hi.inputs['From Min'].default_value = 4; hi.inputs['From Max'].default_value = 26; hi.inputs['To Min'].default_value = -.22; hi.inputs['To Max'].default_value = .12; nt.links.new(sp.outputs[2], hi.inputs[0]); ad = nt.nodes.new('ShaderNodeMath'); nt.links.new(hi.outputs[0], ad.inputs[0]); nt.links.new(tx.outputs[0], ad.inputs[1])
    st = nt.nodes.new('ShaderNodeMapRange'); st.interpolation_type = 'SMOOTHSTEP'; st.inputs['From Min'].default_value = .5; st.inputs['From Max'].default_value = .68; st.inputs['To Max'].default_value = .85; nt.links.new(ad.outputs[0], st.inputs[0]); nt.links.new(st.outputs[0], b.inputs['Alpha'])
    bpy.ops.mesh.primitive_uv_sphere_add(radius=46.6, location=(0, 8, G), segments=96, ring_count=48); o = bpy.context.object; o.scale.z = .72; o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.visible_shadow = False

# ---------- light ----------
WORLD = {'day': ((.36, .62, .95), (.80, .91, 1.0), 1.25), 'rain': ((.46, .53, .63), (.70, .76, .83), .85), 'snow': ((.34, .48, .74), (.62, .76, .92), 1.15), 'night': ((.022, .035, .12), (.12, .11, .27), 1.0)}[cond]
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']; tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Max'].default_value = .75; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
nt.links.new(tc.outputs['Generated'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = (*WORLD[1], 1); mx.inputs[7].default_value = (*WORLD[0], 1)
cl = nt.nodes.new('ShaderNodeTexNoise'); cl.inputs['Scale'].default_value = 3.2; cl.inputs['Detail'].default_value = 7; mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, 1, 2.6); nt.links.new(tc.outputs['Generated'], mp.inputs[0]); nt.links.new(mp.outputs[0], cl.inputs[0])
cr = nt.nodes.new('ShaderNodeMapRange'); cr.interpolation_type = 'SMOOTHSTEP'; cr.inputs['From Min'].default_value = .5; cr.inputs['From Max'].default_value = .72; cr.inputs['To Max'].default_value = {'day': .95, 'rain': .5, 'snow': .45, 'night': .25}[cond]; nt.links.new(cl.outputs[0], cr.inputs[0])
m2 = nt.nodes.new('ShaderNodeMix'); m2.data_type = 'RGBA'; nt.links.new(cr.outputs[0], m2.inputs[0]); nt.links.new(mx.outputs[2], m2.inputs[6]); m2.inputs[7].default_value = {'day': (1, 1, 1, 1), 'rain': (.5, .56, .64, 1), 'snow': (1, 1, 1, 1), 'night': (.2, .2, .42, 1)}[cond]; nt.links.new(m2.outputs[2], bg.inputs[0]); bg.inputs[1].default_value = WORLD[2]
if cond != 'night':
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = {'day': 4.2, 'snow': 2.2, 'rain': .7}[cond]; l.angle = .12 if cond == 'day' else .6; l.color = (1, .95, .84) if cond == 'day' else (.95, .97, 1); o = bpy.data.objects.new('sun', l); o.rotation_euler = (.75, .1, -.55); sc.collection.objects.link(o)
def lamp(kind, loc, e, col, r=.6, to=None):
    l = bpy.data.lights.new('l', kind); l.energy = e; l.color = col; l.shadow_soft_size = r; o = bpy.data.objects.new('l', l); o.location = loc; o.visible_camera = o.visible_glossy = False; sc.collection.objects.link(o)
    if to: o.rotation_euler = (Vector(to) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); l.spot_size = 1.3; l.spot_blend = .8
if cond == 'night':
    for x, y, c, e in ((-13, 9, (1, .45, .75), 5200), (11, 9, (.55, .5, 1), 5200), (1, 5, (.45, .85, 1), 3600), (-19, 20, (.4, 1, .75), 3000), (17, 20, (1, .7, .4), 3000)): lamp('SPOT', (x, y, G + (.3 if x == 1 else .6)), e, c, .08 if x == 1 else .5, (MX, MY, 5))
    for x, y, z, q in ((.93, 4.35, .12, .62), (1.5, 4.5, .02, .4), (.35, 4.45, 0, .34)): bpy.ops.mesh.primitive_uv_sphere_add(radius=q, location=(x, y, G + z), segments=32, ring_count=18); o = bpy.context.object; o.scale = (1.1, .8, .85); o.data.materials.append(mat('stone', '#b9b4c6', .9)); bpy.ops.object.shade_smooth() # stones that hide the lamp
    for i in range(22): a = rnd.uniform(-.5, PI + .5); d = rnd.uniform(12, 32); lamp('POINT', (math.cos(a) * d, math.sin(a) * d, G + 2.6), 130, rnd.choice([(1, .8, .5), (1, .6, .8), (.6, .8, 1)]), .4)

# ---------- camera, and mist by distance ----------
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 300
R = sc.render; R.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SM; cy.use_denoising = False; cy.max_bounces = 5; cy.transparent_max_bounces = 10; cy.device = 'CPU'; cy.sample_clamp_indirect = 3; cy.use_adaptive_sampling = True; cy.adaptive_threshold = .03
if ROOF: # straight up from the middle of the room: the roof panel is 9 x 7.6 m at most, 1.75 m above the eyes
    cam.type = 'PERSP'; cam.sensor_fit = 'HORIZONTAL'; cam.angle = 2 * math.atan(4.5 / 2.6); co.rotation_euler = (PI, 0, 0); co.location = (0, 0, 0); R.resolution_x = WD; R.resolution_y = round(WD * .86)
else:
    co.location = (0, -6.5, .6); co.rotation_euler = (PI / 2, 0, 0); cam.type = 'PANO'; c = cam.cycles if hasattr(cam, 'cycles') and hasattr(cam.cycles, 'panorama_type') else cam
    c.panorama_type = 'EQUIRECTANGULAR'; c.latitude_min = -math.atan(-DOWN); c.latitude_max = math.atan(UP); c.longitude_min = -math.radians(SPAN / 2); c.longitude_max = math.radians(SPAN / 2)
    R.resolution_x = WD; R.resolution_y = round(WD * (UP - DOWN) / math.radians(SPAN))
for q in sys.argv: # patch=x0,x1,y0,y1 (0 to 1, from the bottom left): only draws that part again
    if q.startswith('patch='): R.use_border = True; R.use_crop_to_border = False; R.border_min_x, R.border_max_x, R.border_min_y, R.border_max_y = map(float, q[6:].split(','))
R.resolution_percentage = 100; sc.view_settings.view_transform = 'Standard'
if 'mask' in sys.argv: # only where the falling water shows: white water, everything else black
    def flat(name, col, src=None):
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = col; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0]); return m
    bl, wh = flat('bl', (0, 0, 0, 1)), flat('wh', (1, 1, 1, 1))
    for me in list(bpy.data.meshes) + list(bpy.data.curves):
        for i, q in enumerate(me.materials): me.materials[i] = wh if q == wm else bl
    bg.inputs[1].default_value = 0; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type == 'LIGHT']
vl = sc.view_layers[0]; vl.use_pass_mist = True; vl.use_pass_position = True; vl.use_pass_diffuse_color = True; vl.use_pass_normal = True; w.mist_settings.start = 9; w.mist_settings.depth = 60; w.mist_settings.falloff = 'LINEAR'
sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); rl = nt.nodes.new('CompositorNodeRLayers'); fo = nt.nodes.new('CompositorNodeOutputFile'); import os; fo.base_path = os.path.dirname(out); fo.format.file_format = 'OPEN_EXR'; fo.format.color_depth = '16'; b0 = os.path.basename(out)[:-4]; fo.file_slots.clear()
for nme, sck in (('rgb', 'Image'), ('pos', 'Position'), ('alb', 'DiffCol'), ('nor', 'Normal')): fo.file_slots.new(b0 + '_' + nme + '_'); nt.links.new(rl.outputs[sck], fo.inputs[-1])
cp = nt.nodes.new('CompositorNodeComposite'); nt.links.new(rl.outputs[0], cp.inputs[0]); R.filepath = out; bpy.ops.render.render(write_still=True)
