# The vehicles of the game, modelled as real meshes: kart, car, taxi, bus, jet, luggage train and their wheel.
# blender -b --factory-startup -P tools/blender/vehicles.py -- src/gen/vehicles.js [names]
# Each part is built smooth and heavy, then made light for phones (fewer triangles, but the soft shading of the heavy one), with baked corner shadows.
# Only the right half is stored: vehicles.js in src/ mirrors it. Colours are slots, so one model comes in every colour.
import bpy, bmesh, math, sys, os, base64, struct, json, random
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; OUT = A[0]; ONLY = A[1:]
SLOTS = ['paint', 'cream', 'rose', 'dark', 'tyre', 'gold', 'inner', 'blush', 'white', 'lamp', 'tail', 'glass', 'shine', 'glow', 'pad', 'bagA', 'bagB', 'bagC', 'bagD', 'metal']
SC = None
V = lambda x, y, z: Vector((x, -z, y))                 # game axes (y up, front +z) -> Blender
def link(o, m=None):
    if o.name not in SC.collection.objects: SC.collection.objects.link(o)
    if m: o['slot'] = m
    for p in o.data.polygons: p.use_smooth = True
    return o
def obj(bm, name, m): me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return link(bpy.data.objects.new(name, me), m)
def ap(o, kind, **k):
    md = o.modifiers.new('m', kind)
    for a, v in k.items(): setattr(md, a, v)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='m'); return o
def ball(c, r, m, s=(1, 1, 1), rot=(0, 0, 0), seg=32):  # s and rot in game axes
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r); o = obj(bm, 'ball', m); M = Matrix.Translation(V(*c)) @ Euler((rot[0], -rot[2], rot[1]), 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((s[0], s[2], s[1], 1)); o.data.transform(M); return o
def rbox(c, d, r, m, rx=0, seg=5):                       # rounded box, tipped by rx
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, verts=bm.verts, vec=(d[0], d[2], d[1])); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=r, segments=seg, profile=.5, affect='EDGES'); o = obj(bm, 'rbox', m); o.data.transform(Matrix.Translation(V(*c)) @ Matrix.Rotation(rx, 4, 'X')); return o
def tube(pts, rs, m, seg=20, res=24):                    # a tube along a soft curve, radius per point, round ends
    cu = bpy.data.curves.new('c', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = seg // 4; cu.use_fill_caps = True; sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = 4 if len(pts) > 3 else len(pts); sp.resolution_u = res
    rs = rs if isinstance(rs, (list, tuple)) else [rs] * len(pts)
    for q, p, r in zip(sp.points, pts, rs): q.co = (*V(*p), 1); q.radius = r
    o = bpy.data.objects.new('t', cu); SC.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); o = link(bpy.data.objects.new('tube', me), m)
    a = ball(pts[0], rs[0], m, seg=16); b = ball(pts[-1], rs[-1], m, seg=16); return join([o, a, b], 'tube')
def join(os, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os: o.select_set(True)
    bpy.context.view_layer.objects.active = os[0]; bpy.ops.object.join(); os[0].name = name; return os[0]
def melt(os, name, vox=.022, it=14):                     # many pieces -> one soft skin, like a vinyl toy
    o = join(os, name); ap(o, 'REMESH', mode='VOXEL', voxel_size=vox, use_smooth_shade=True); ap(o, 'SMOOTH', factor=.5, iterations=it); return o
def cut(o, c):
    ap(o, 'BOOLEAN', operation='DIFFERENCE', object=c, solver='EXACT'); bpy.data.objects.remove(c); return o
def lathe(prof, c, m, n=48):                             # prof: (x across, radius); turns round the axle (x)
    bm = bmesh.new(); R = []
    for i in range(n): a = i / n * math.tau; R.append([bm.verts.new(V(c[0] + x, c[1] + r * math.cos(a), c[2] + r * math.sin(a))) for x, r in prof])
    for i in range(n):
        for j in range(len(prof) - 1): bm.faces.new((R[i][j], R[(i + 1) % n][j], R[(i + 1) % n][j + 1], R[i][j + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, 'lathe', m)
class On:                                                # put things exactly on a skin
    def __init__(s, o): s.t = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    def hit(s, x, y, z0=4, d=(0, 0, -1)): l, n, *_ = s.t.ray_cast(V(x, y, z0), V(*d)); return (Vector((l.x, l.z, -l.y)), Vector((n.x, n.z, -n.y))) if l else (None, None)
def decal(on, poly, m, lift=.006, th=.012, sub=3):       # a flat shape (x, y) laid onto the front of the skin
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in poly]); bmesh.ops.triangulate(bm, faces=[f]); 
    for _ in range(sub): bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > .02], cuts=1)
    for v in bm.verts:
        p, n = on.hit(v.co.x, v.co.y); p = p or Vector((v.co.x, v.co.y, 1.2)); v.co = V(p.x, p.y, p.z + lift)
    o = obj(bm, 'decal', m); ap(o, 'SOLIDIFY', thickness=th, offset=0); return o

def reset():
    global SC
    bpy.ops.wm.read_factory_settings(use_empty=True); SC = bpy.context.scene
def patch(skin, cutters, slot, lift=.012):               # a panel (window, stripe, door) that follows the skin exactly: the skin puffed up a little, cut to shape
    s = skin.copy(); s.data = skin.data.copy(); SC.collection.objects.link(s); ap(s, 'DISPLACE', strength=lift, mid_level=0); t = BVHTree.FromObject(s, bpy.context.evaluated_depsgraph_get()); res = []
    for c in cutters:
        o = s.copy(); o.data = s.data.copy(); SC.collection.objects.link(o); ap(o, 'BOOLEAN', operation='INTERSECT', object=c, solver='EXACT'); bpy.data.objects.remove(c); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        bad = [f for f in bm.faces if (t.find_nearest(f.calc_center_median())[3] or 0) > lift * .15 or max((t.find_nearest(v.co)[3] or 0) for v in f.verts) > lift * .3]; bmesh.ops.delete(bm, geom=bad, context='FACES')
        # a thin edge back into the skin, so the panel looks inset and never shows a gap
        ed = [e for e in bm.edges if e.is_boundary]; r = bmesh.ops.extrude_edge_only(bm, edges=ed); nv = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]
        for v in nv: h = t.find_nearest(v.co); v.co -= h[1] * lift * 1.6
        bm.to_mesh(o.data); bm.free(); link(o, slot); res.append(o)
    bpy.data.objects.remove(s); return res
def windows(skin, W, vox, slot='glass'):                 # W: (outline, axis, lo, hi, corner); a cream frame with the glass set in it
    big = lambda q, m: [(a + m * (1 if a > sum(p[0] for p in q) / len(q) else -1), b + m * (1 if b > sum(p[1] for p in q) / len(q) else -1)) for a, b in q]
    patch(skin, [prism(big(q, vox), ax, lo, hi, r + vox) for q, ax, lo, hi, r in W], 'cream', vox * .22); patch(skin, [prism(q, ax, lo, hi, r) for q, ax, lo, hi, r in W], slot, vox * .42)
def paw(on, slot, side, y, z, k=1):                      # a puffy paw print on the side of the skin
    def sd(a, b): h = on.t.ray_cast(V(side * 40, a, b), V(-side, 0, 0))[0]; return (h.x, h.z, -h.y) if h else (side, a, b)
    return [ball(sd(y + dy * k, z + dz * k), r * k, slot, (.22, t, 1.05 if t < 1 else .85), seg=20) for dy, dz, r, t in ((-.035, 0, .085, .8), (.075, -.105, .037, 1.2), (.105, -.036, .04, 1.2), (.105, .036, .04, 1.2), (.075, .105, .037, 1.2))]
def face(on, y, k, ex=.29, stripes=None, whisk=1):       # our kitty face on the front of a skin. y: height of the nose, k: size
    f = lambda x, yy: on.hit(x, yy, 40)[0]
    for e in (-1, 1):
        q = f(e * ex * k, y + .115 * k); 
        if not q: continue
        ball(q, .115 * k, 'dark', (1, 1.26, .5), (-.2, e * .28, 0)); ball(q + Vector((.035, .055, .052)) * k, .037 * k, 'white', (1, 1.1, .6), seg=16); ball(q + Vector((-.035, -.05, .06)) * k, .018 * k, 'white', seg=10)
        q = f(e * .098 * k, y - .06 * k); ball(q + Vector((0, 0, -.02)) * k, .125 * k, 'cream', (1.02, .8, .62)); q = f(e * (ex + .16) * k, y - .035 * k)
        if q: ball(q, .085 * k, 'blush', (1.15, .68, .26), (0, e * .55, 0), seg=20)
        p = f(e * (ex + .17) * k, y)
        if p and whisk:
            for dy in (.05, -.03): dy -= .055 * (whisk < 1); tube([(p.x - e * .02 * k, p.y + dy * k, p.z), (p.x + e * .16 * whisk * k, p.y + (dy * 1.8 + .02) * k, p.z + .03 * k), (p.x + e * .32 * whisk * k, p.y + dy * 2.6 * k, p.z - .03 * k)], [.014 * k, .012 * k, .006 * k], 'cream', seg=8, res=5)
        m = f(0, y - .06 * k); tube([(0, y - .065 * k, m.z + .1 * k), (e * .04 * k, y - .11 * k, m.z + .102 * k), (e * .09 * k, y - .115 * k, m.z + .09 * k), (e * .13 * k, y - .08 * k, m.z + .07 * k)], [.014 * k] * 4, 'dark', seg=8, res=5)
    m = f(0, y); ball((0, y + .005 * k, m.z + .075 * k), .05 * k, 'rose', (1.35, .85, .7), seg=20)
def earin(on, C, y0, y1, w, grp='ears'):                  # the pink inside of an ear, laid neatly onto its front. C: the middle line (x, y)
    def cx(y):
        for (a, b), (c, d) in zip(C, C[1:]):
            if y <= d or (c, d) == C[-1]: return a + (c - a) * (y - b) / (d - b)
    for e in (-1, 1):
        nj, ni = 9, 8; bm = bmesh.new(); G = []
        for j in range(-1, nj + 2):
            t = min(1, max(0, j / nj)); y = y0 + (y1 - y0) * (t + (-.05 if j < 0 else .04 if j > nj else 0)); hw = w * max(.04, (1 - t ** 1.7)) ** .75 * min(1, (t * 5 + .35)) ** .5; row = []
            for i in range(-1, ni + 2):
                q = max(-1, min(1, -1 + 2 * i / ni)); out = i < 0 or i > ni or j < 0 or j > nj; x = e * cx(y) + hw * q * (1.14 if out else 1); p, n = on.hit(x, y, 40)
                if p is None: p, n = on.hit(e * cx(y), min(y, y1), 40)
                row.append(bm.verts.new(V(*(p + Vector((0, 0, 1)) * (-.06 * w if out else w * (.1 + .1 * (1 - q * q) * math.sin(math.pi * min(1, t + .12))))))))
            G.append(row)
        for a, b in zip(G, G[1:]):
            for i in range(len(a) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.faces.ensure_lookup_table()
        if sum(f.normal.y for f in bm.faces) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        obj(bm, 'earin', 'inner')['grp'] = grp
def lines(on, L, slot, r, d=(0, -1, 0)):                 # soft raised stripes laid on the skin, seen from above (x0, z0, x1, z1) or from the front (x0, y0, x1, y1)
    for a, b, c, e in L:
        P = []
        for i in range(6):
            u = i / 5; x, w = a + (c - a) * u, b + (e - b) * u; h, nn, *_ = on.t.ray_cast(V(x, 40, w) if d[1] else V(x, w, 40), V(*d))
            if h: h = h + nn * r * .02; P.append((h.x, h.z, -h.y))
        if len(P) > 3: tube(P, [r * .5] + [r] * (len(P) - 2) + [r * .5], slot, seg=8, res=3)['grp'] = 'str'
def bs(TP, t):                                           # a point on the soft curve that tube() makes
    n = len(TP) - 1; K = [0] * 4 + list(range(1, n - 2)) + [n - 2] * 4; t = min(t * (n - 2), n - 2 - 1e-6); N = [1.0 if K[i] <= t < K[i + 1] else 0.0 for i in range(len(K) - 1)]
    for d in range(1, 4): N = [((t - K[i]) / (K[i + d] - K[i]) * N[i] if K[i + d] > K[i] else 0) + ((K[i + d + 1] - t) / (K[i + d + 1] - K[i + 1]) * N[i + 1] if K[i + d + 1] > K[i + 1] else 0) for i in range(len(N) - 1)]
    return sum((Vector(p) * w for p, w in zip(TP, N)), Vector())
FACES = {}
def ktail(TP, r, rings=((.2, .26), (.34, .4), (.48, .54), (.62, .68)), tip=.82, n=26, sd=10):   # a curled tabby tail, its rings and cream tip painted on band by band
    T = sorted(set([i / n for i in range(n + 1)] + [q for a in rings for q in a] + [tip])); E = [q for a in rings for q in a] + [tip]; T = [t for t in T if t in E or min(abs(t - q) for q in E) > .012]
    C = [bs(TP, t) for t in T]; bm = bmesh.new(); up = Vector((1, 0, 0)); L = []; rad = [r * (1.18 - .18 * min(1, t * 4)) * (1 if t < .9 else 1 - (t - .9) * 1.2) for t in T]
    d = (C[-1] - C[-2]).normalized(); T2 = list(T)
    for a in (35, 65): C.append(C[len(T) - 1] + d * rad[len(T) - 1] * math.sin(math.radians(a))); rad.append(rad[len(T) - 1] * math.cos(math.radians(a))); T2.append(1)
    for i, c in enumerate(C):
        d = (C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]).normalized(); up = (up - d * up.dot(d)).normalized(); w = d.cross(up)
        L.append([bm.verts.new(V(*(c + (up * math.cos(q / sd * math.tau) + w * math.sin(q / sd * math.tau)) * rad[i]))) for q in range(sd)])
    K = []; end = bm.verts.new(V(*(C[-1] + d * rad[-1] * .35)))
    for i in range(len(C) - 1):
        m = (T2[i] + T2[min(i + 1, len(T2) - 1)]) / 2; k = 'cream' if m > tip else 'rose' if any(a < m < b for a, b in rings) else 'paint'
        for q in range(sd): bm.faces.new((L[i][q], L[i][(q + 1) % sd], L[i + 1][(q + 1) % sd], L[i + 1][q])); K.append(SLOTS.index(k))
    for q in range(sd): bm.faces.new((L[-1][q], L[-1][(q + 1) % sd], end)); K.append(SLOTS.index('cream'))
    bm.faces.ensure_lookup_table(); f = bm.faces[0]; f.normal_update(); out = f.calc_center_median() - V(*((C[0] + C[1]) / 2))
    if f.normal.dot(out) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    o = obj(bm, 'tail', 'paint'); o['whole'] = 1; o['grp'] = 'tail'; FACES[o.name] = K; return o
def exhaust(x, y, z, r, l, rx=0):                         # a chrome-gold pipe with a rolled lip and a dark inside: z is its open end, l how far it runs into the body
    o = lathe([(-l, 0), (-l, r * .72), (-r * .9, r * .74), (-r * .45, r * .98), (-r * .12, r * 1.06), (0, r * .98), (-r * .02, r * .8), (-r * .5, r * .7), (-r * .5, 0)], (0, 0, 0), 'gold', 28); o.data.transform(Matrix.Translation(V(x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')); o['grp'] = 'pipe'
    q = lathe([(-r * .4, 0), (-r * .4, r * .76)], (0, 0, 0), 'dark', 20); q.data.transform(Matrix.Translation(V(x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')); q['grp'] = 'pipe'
def lit(o): o['grp'] = 'lit'; return o

# ---------- heavy model -> light data for the game
import mathutils
OUTJ = {}
def tag(f, grp):
    b = set(SC.objects); f()
    for o in set(SC.objects) - b: o['grp'] = grp
def mats():
    return [bpy.data.materials.get(s) or bpy.data.materials.new(s) for s in SLOTS]
FAR = .2
def finish(name, budget, ground=True, half=True, aod=.55, rays=36):
    if name in ('kart', 'car', 'bus', 'wheel', 'jet', 'signal', 'signal2', 'treatcart', 'scoops', 'cups', 'gacha'):         # the far-away twin first, from copies
        keep = [(o, o.data.copy()) for o in SC.objects if o.type == 'MESH']; C = []
        for o, me in keep: q = o.copy(); q.data = me; C.append((q, list(FACES[o.name]) if o.name in FACES else None))
        finish1(name + '~', budget, ground, half, aod, 16, FAR)
        for o in list(SC.objects): bpy.data.objects.remove(o)
        for q, k in C:
            SC.collection.objects.link(q)
            if k: FACES[q.name] = k
    finish1(name, budget, ground, half, aod, rays, 1)
def finish1(name, budget, ground, half, aod, rays, share):
    os_ = [o for o in SC.objects if o.type == 'MESH']; MS = mats(); groups = {}
    for o in os_:
        me = o.data; me.materials.clear(); [me.materials.append(m) for m in MS]; k = SLOTS.index(o['slot'])
        K = FACES.pop(o.name, None)
        for i, p in enumerate(me.polygons): p.material_index = K[i] if K else k; p.use_smooth = True
        groups.setdefault((o.get('grp') or 'body', bool(o.get('whole')) or not half), []).append(o)
    bpy.context.view_layer.update()
    # everything together, for the soft corner shadows
    VV, FF = [], []
    for o in os_:
        if o['slot'] in ('glow', 'shine') or o.get('grp') == 'whisk': continue
        b = len(VV); VV += [v.co.copy() for v in o.data.vertices]; FF += [[b + i for i in p.vertices] for p in o.data.polygons]
    if ground: b = len(VV); VV += [Vector(q) for q in ((-40, -40, 0), (40, -40, 0), (40, 40, 0), (-40, 40, 0))]; FF.append([b, b + 1, b + 2, b + 3])
    ALL = BVHTree.FromPolygons(VV, FF); RND = []
    for i in range(rays): z = (i + .5) / rays; a = i * 2.399963; r = math.sqrt(1 - z * z); RND.append((r * math.cos(a), r * math.sin(a), math.sqrt(z)))
    parts, tris = {}, 0
    for (grp, whole), L in sorted(groups.items()):
        # soft shading of the heavy model, per slot
        near = {}
        for o in L:
            me = o.data; [near.setdefault(SLOTS[k], []).append(o) for k in {p.material_index for p in me.polygons}]
        tr = {}
        for s, l in near.items():
            v, f, n = [], [], []
            for o in l: b = len(v); v += [q.co.copy() for q in o.data.vertices]; n += [q.normal.copy() for q in o.data.vertices]; o.data.calc_loop_triangles(); f += [[b + i for i in t.vertices] for t in o.data.loop_triangles]
            tr[s] = (BVHTree.FromPolygons(v, f), v, f, n)
        o = join([o.copy() if False else o for o in L], grp); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.triangulate(bm, faces=bm.faces[:])
        if not whole: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True)
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.to_mesh(o.data); bm.free(); n0 = len(o.data.polygons); want = 1e9 if grp == 'tail' and share == 1 else share * budget.get(grp + ('W' if whole and half else ''), budget.get(grp, 400) if grp != 'tail' else 520) if share == 1 or name != 'wheel~' else 190
        if n0 > want: ap(o, 'DECIMATE', decimate_type='COLLAPSE', ratio=want / n0, use_collapse_triangulate=True)
        me = o.data; me.calc_loop_triangles(); m2 = len(me.loop_triangles); vs = {}; order = []; tl = []
        for t in me.loop_triangles:
            k = me.polygons[t.polygon_index].material_index; tl.append((k, [vs.setdefault((k, i), (k, i)) for i in t.vertices]))
        keys = sorted(vs); idx = {q: i for i, q in enumerate(keys)}; P, N, AO, runs = [], [], [], []
        for k, i in keys:
            v = me.vertices[i]; co = v.co.copy()
            if not whole and abs(co.x) < .004: co.x = 0
            bv, hv, hf, hn = tr[SLOTS[k]]; h = bv.find_nearest(co); n = v.normal.copy()
            if h[2] is not None and h[1].dot(n) > .1:
                f = hf[h[2]]; w = mathutils.interpolate.poly_3d_calc([hv[q] for q in f], h[0]); m = sum((hn[q] * a for q, a in zip(f, w)), Vector())
                if m.length > .1: n = m.normalized()
            if not whole and co.x == 0: n.x = 0; n.normalize()
            z = n; x = z.orthogonal().normalized(); y = z.cross(x); s = 0; org = co + n * .012
            for a, b, c in RND:
                h = ALL.ray_cast(org, x * a + y * b + z * c, aod)
                if h[0] is not None: s += 1 - (h[3] / aod) ** 1.0 * .8
            P.append((co.x, co.z, -co.y)); N.append((n.x, n.z, -n.y)); AO.append(1 - s / rays)
            if runs and runs[-1][0] == k: runs[-1][1] += 1
            else: runs.append([k, 1])
        big = max(max(abs(c) for c in p) for p in P); I = [idx[q] for k, t in tl for q in t]
        raw = b''.join(struct.pack('<3h', *[round(c / big * 32767) for c in p]) for p in P) + b''.join(struct.pack('<3b', *[round(max(-1, min(1, c)) * 127) for c in n]) for n in N) + bytes([round(max(0, min(1, a)) * 255) for a in AO]) + struct.pack(f'<{len(I)}H', *I)
        parts[grp + ('W' if whole and half else '')] = dict(n=len(P), m=len(I), k=round(big, 5), h=int(not whole), s=runs, d=base64.b64encode(raw).decode()); tris += m2 * (1 if whole else 2)
        print('PART', name, grp, whole, n0, '->', m2, 'verts', len(P))
    OUTJ[name] = parts; print('MODEL', name, 'triangles', tris)
def prism(poly, axis, lo, hi, r, slot='glass'):          # a rounded outline pushed through along x or z: (a, b) = (z, y) or (x, y)
    bm = bmesh.new(); mk = (lambda a, b, t: V(t, b, a)) if axis == 'x' else (lambda a, b, t: V(a, t, b)) if axis == 'y' else (lambda a, b, t: V(a, b, t)); L = [bm.verts.new(mk(a, b, lo)) for a, b in poly]; f = bm.faces.new(L); g = bmesh.ops.extrude_face_region(bm, geom=[f]); d = mk(0, 0, hi) - mk(0, 0, lo)
    bmesh.ops.translate(bm, verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)], vec=d); ax = d.normalized()
    e = [e for e in bm.edges if abs((e.verts[1].co - e.verts[0].co).normalized().dot(ax)) > .99]; bmesh.ops.bevel(bm, geom=e, offset=r, segments=6, profile=.5, affect='EDGES'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(bm, 'prism', slot)
def smooth(o, vox, it): ap(o, 'REMESH', mode='VOXEL', voxel_size=vox, use_smooth_shade=True); ap(o, 'SMOOTH', factor=.5, iterations=it); return o
def guards(x, zs, r, w, out=.1, a0=14, slot='paint'):    # rounded mudguards over the wheels
    P = []
    for e in (-1, 1):
        for z in zs: R = r + out; P.append(tube([(e * x, r + R * math.sin(a), z + R * math.cos(a)) for a in [math.radians(a0 + (180 - 2 * a0) * i / 8) for i in range(9)]], [w * k for k in (.4, .8, 1, 1.02, 1.02, 1.02, 1, .8, .4)], slot))
    return P
def lamps(on, x, y, r, tilt=(-.3, .12)):                 # gold ring and a warm lamp on the front
    for e in (-1, 1):
        q = on.hit(e * x, y, 40)[0]; g = ball(q, r * 1.25, 'gold', (1, 1, .55), (tilt[0], e * tilt[1], 0), seg=20); g['grp'] = 'lit'; o = ball(q + Vector((0, r * .12, r * .42)), r, 'lamp', (1, 1, .55), (tilt[0], e * tilt[1], 0), seg=24); o['grp'] = 'lit'
def bumper(on, w, y, r, z1, slot='cream', out=.03, front=1, n=9):
    P = []
    for i in range(n):
        x = -w + 2 * w * i / (n - 1); h = on.hit(x, y, 40 * front, (0, 0, -front))[0]; P.append((x, y, (h.z if h else z1) + out * front))
    tube([(-w - r * 1.3, y + r * .4, z1)] + P + [(w + r * 1.3, y + r * .4, z1)], r, slot, res=6)

# ---------- one chunky wheel (radius 1, the outside faces +x); every vehicle uses it
def wheel():
    n = 40; bm = bmesh.new(); prof = [(-.34, .6), (-.37, .8), (-.24, .97), (.24, .97), (.37, .8), (.35, .6)]; R = []
    for i in range(n):
        a = i / n * math.tau; g = 1.006 if i % 4 < 2 else .992; R.append([bm.verts.new(V(x, r * (g if r > .9 else 1) * math.cos(a), r * (g if r > .9 else 1) * math.sin(a))) for x, r in prof])
    for i in range(n):
        for j in range(len(prof) - 1): bm.faces.new((R[i][j], R[i][j + 1], R[(i + 1) % n][j + 1], R[(i + 1) % n][j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj(bm, 'tyre', 'tyre')
    lathe([(.24, 0), (.27, .4), (.385, .58), (.35, .66)], (0, 0, 0), 'cream', 28); lathe([(-.33, 0), (-.33, .62)], (0, 0, 0), 'cream', 14)
    for dy, dz, q, t in ((-.13, 0, .2, .82), (.12, -.25, .088, 1.2), (.26, -.095, .098, 1.2), (.26, .095, .098, 1.2), (.12, .25, .088, 1.2)): ball((.26, dy, dz), q, 'rose', (.4, t, 1.08 if t < 1 else .88), seg=10 if t < 1 else 8)
    finish('wheel', {'body': 5000}, ground=False, half=False)

# ---------- the kart
def kart():
    P = [ball((0, .53, .98), .62, 'paint', (1.1, .76, .96)), rbox((0, .4, -.05), (1.12, .42, 2.0), .18, 'paint'), ball((0, .52, -1.0), .5, 'paint', (1.2, .72, .74)), rbox((0, .8, -.92), (.88, .82, .3), .14, 'paint', rx=.12)]
    for e in (-1, 1): P += [ball((e * .66, .43, -.08), .36, 'paint', (.76, .74, 1.7)), tube([(e * .36, .8, .84), (e * .41, 1.04, .82), (e * .47, 1.24, .8)], [.25, .16, .045], 'paint')]
    P += guards(.76, [.82], .33, .13) + guards(.78, [-.82], .39, .13)
    body = melt(P, 'body', it=30); cut(body, rbox((0, 1.0, -.16), (.84, 1.2, 1.06), .24, 'paint', seg=8)); smooth(body, .018, 7); on = On(body); f = lambda x, y: on.hit(x, y)[0]; rim = []
    for i in range(33):
        a = math.radians(-38 + i * 256 / 32); c, s = math.cos(a), math.sin(a); x = .47 * math.copysign(abs(c) ** .55, c); z = -.16 + .58 * math.copysign(abs(s) ** .55, s); h = on.t.ray_cast(V(x, 3, z), V(0, -1, 0))[0]
        if h: rim.append((x, h.z + .005, z))
    tube(rim, .042, 'cream', res=6); rbox((0, .19, 0), (1.26, .15, 2.3), .07, 'cream'); bumper(on, .56, .28, .072, 1.12, out=.035)
    tag(lambda: face(on, .5, 1), 'face'); lamps(on, .77, .66, .08)
    for e in (-1, 1): tag(lambda: paw(on, 'cream', e, .47, 0), 'paws')
    earin(on, ((.36, .8), (.41, 1.04), (.47, 1.24)), .98, 1.185, .085); lines(on, ((0, .76, 0, .93), (-.14, .77, -.17, .91), (.14, .77, .17, .91)), 'rose', .045, (0, 0, -1))
    for x in (-.23, 0, .23): tube([(x, .5, -.62), (x, .8, -.66), (x, 1.1, -.71)], .13, 'pad')
    for z in (-.42, -.2, .02): tube([(-.24, .4, z), (0, .39, z), (.24, .4, z)], .115, 'pad')
    tube([(0, .86, .36), (0, .76, .46), (0, .62, .62)], .035, 'dark', seg=12)
    rbox((0, 1.13, -1.2), (1.46, .085, .4), .042, 'cream', rx=-.12)
    for e in (-1, 1):
        ball((e * .74, 1.15, -1.2), .15, 'rose', (.34, 1, 1.55), seg=20)['grp'] = 'paws'; tube([(e * .4, .72, -1.12), (e * .42, .95, -1.17), (e * .42, 1.12, -1.19)], .035, 'cream', seg=12)
        exhaust(e * .3, .42, -1.44, .1, .5)
    ktail([(0, .66, -1.3), (0, .78, -1.64), (-.08, 1.0, -1.88), (-.3, 1.24, -1.92), (-.52, 1.46, -1.84), (-.66, 1.7, -1.72), (-.84, 1.84, -1.62), (-1.02, 1.72, -1.58), (-.96, 1.54, -1.6)], .1)
    def fish():
        tube([(.52, .7, -1.05), (.53, 1.2, -1.07), (.54, 1.72, -1.09)], .013, 'cream', seg=8, res=4); ball((.54, 1.76, -1.02), .1, 'gold', (.55, .78, 1.25), seg=16); ball((.54, 1.8, -1.17), .055, 'gold', (.35, 1.1, .8), (.7, 0, 0), seg=10); ball((.54, 1.72, -1.17), .055, 'gold', (.35, 1.1, .8), (-.7, 0, 0), seg=10)
        for e in (-1, 1): ball((.54 + e * .048, 1.785, -.945), .016, 'dark', seg=8)
    b = set(SC.objects); fish(); 
    for o in set(SC.objects) - b: o['whole'] = 1
    finish('kart', {'str': 90, 'body': 2100, 'bodyW': 210, 'face': 560, 'lit': 260, 'pipe': 330, 'paws': 290, 'ears': 900})
    # the steering wheel: a kitty head shape, in its own flat space (faces the driver)
    reset(); bpy.ops.mesh.primitive_torus_add(major_radius=.185, minor_radius=.036, major_segments=36, minor_segments=12); o = bpy.context.object; link(o, 'rose'); o.data.transform(Matrix.Rotation(math.pi / 2, 4, 'X'))
    for a in (90, 210, 330): tube([(0, 0, 0), (math.cos(math.radians(a)) * .09, math.sin(math.radians(a)) * .09, 0), (math.cos(math.radians(a)) * .17, math.sin(math.radians(a)) * .17, 0)], .02, 'cream', seg=8, res=4)
    ball((0, 0, 0), .062, 'gold', (1, 1, .6), seg=20); finish('steer', {'body': 420}, ground=False, half=False)

# ---------- the car (and taxi)
def car():
    P = [rbox((0, .7, 0), (1.84, .78, 3.5), .32, 'paint', seg=8), ball((0, .74, 1.3), .84, 'paint', (1.12, .7, 1.0)), ball((0, .76, -1.38), .82, 'paint', (1.13, .72, .94)), ball((0, 1.14, -.24), .86, 'paint', (1.0, .86, 1.42))]
    for e in (-1, 1): P.append(tube([(e * .44, 1.6, .1), (e * .53, 1.88, .06), (e * .63, 2.16, .04)], [.29, .2, .05], 'paint'))
    P += guards(.84, [1.32, -1.32], .38, .15, .1)
    body = melt(P, 'body', .03, 34)
    for e in (-1, 1):
        for z in (1.32, -1.32): c = lathe([(-.3, 0), (-.3, .455), (.4, .455), (.4, 0)], (e * .96, .38, z), 'paint', 40); cut(body, c)
    smooth(body, .026, 10); on = On(body)
    windows(body, [([(-.64, 1.3), (.64, 1.3), (.5, 1.68), (-.5, 1.68)], 'z', .1, 1.0, .12), ([(-.6, 1.32), (.6, 1.32), (.48, 1.66), (-.48, 1.66)], 'z', -1.5, -.5, .12)]
            + [([(-.2, 1.28), (.62, 1.28), (.36, 1.66), (-.2, 1.7)], 'x', *q, .1) for q in ((.3, 2), (-2, -.3))] + [([(-1.06, 1.28), (-.34, 1.28), (-.34, 1.7), (-.76, 1.64)], 'x', *q, .1) for q in ((.3, 2), (-2, -.3))], .05)
    # two soft shine marks on the windscreen
    for a in ((-.38, 1.38, -.26, 1.6), (-.22, 1.38, -.15, 1.5)):
        L = []
        for i in range(5): u = i / 4; q = on.hit(a[0] + (a[2] - a[0]) * u, a[1] + (a[3] - a[1]) * u, 40)[0]; L.append((q.x, q.y, q.z + .022))
        o = tube(L, [.008, .02, .022, .02, .008], 'shine', seg=8, res=4); o['whole'] = 1
    bumper(on, .6, .4, .085, 1.78, out=.03); bumper(on, .6, .42, .085, -1.8, out=.03, front=-1)
    tag(lambda: face(on, .8, 1.18, ex=.33, whisk=.8), 'face'); lamps(on, .78, .92, .1)
    earin(on, ((.44, 1.6), (.53, 1.88), (.63, 2.16)), 1.75, 2.08, .115); lines(on, ((0, 1.86, 0, 1.36), (-.2, 1.78, -.23, 1.4), (.2, 1.78, .23, 1.4)), 'rose', .064); lines(on, ((0, -.28, 0, -.78), (-.23, -.32, -.27, -.7), (.23, -.32, .27, -.7)), 'rose', .064)
    for e in (-1, 1):
        tag(lambda: paw(on, 'cream', e, .72, -.12, 1.3), 'paws')
        ball((e * .99, 1.24, .74), .12, 'paint', (1.1, .9, .75), seg=20); tube([(e * .76, 1.12, .72), (e * .88, 1.17, .73), (e * .98, 1.22, .74)], .035, 'paint', seg=8, res=4); ball((e * .99, 1.24, .68), .095, 'glass', (1.05, .85, .5), seg=16)
        tube([(e * .87, .27, -.82), (e * .9, .26, 0), (e * .87, .27, .82)], .07, 'cream', seg=12); o = tube([(e * .955, .27, -.78), (e * .975, .26, 0), (e * .955, .27, .78)], .026, 'glow', seg=8, res=6); o['grp'] = 'lit'
        q = on.hit(e * .56, .92, -40, (0, 0, 1))[0]; ball(q, .13, 'cream', (1.35, .95, .4), (0, e * .2, 0), seg=20)['grp'] = 'lit'; o = ball(q + Vector((0, 0, -.03)), .1, 'tail', (1.35, .95, .4), (0, e * .2, 0), seg=20); o['grp'] = 'lit'
        h = on.t.ray_cast(V(e * 9, 1.08, -.44), V(-e, 0, 0))[0]; ball((h.x, 1.08, -.44), .05, 'cream', (.5, .7, 1.7), seg=14)
    for e in (-1, 1): exhaust(e * .4, .33, -2.06, .1, .75); ball((e * .4, .4, -1.72), .2, 'cream', (1, .6, 1.2), seg=20)     # pipes run back under the body, held by a cream bracket
    ktail([(0, 1.0, -1.9), (0, 1.08, -2.18), (0, 1.3, -2.32), (0, 1.62, -2.24), (.04, 1.9, -2.08), (.2, 2.0, -1.96), (.38, 1.86, -1.9), (.34, 1.68, -1.9), (.22, 1.68, -1.9)], .095)
    finish('car', {'str': 170, 'body': 1700, 'bodyW': 40, 'face': 440, 'lit': 620, 'pipe': 330, 'paws': 180, 'ears': 900}, aod=.7)

def taxisign():
    rbox((0, 1.86, -.36), (.62, .12, .2), .05, 'dark'); rbox((0, 2.03, -.36), (.86, .34, .235), .1, 'cream', seg=6); 
    for e in (-1, 1): ball((e * .43, 2.03, -.36), .07, 'gold', (.6, 1, 1), seg=14)
    finish('taxisign', {'body': 170}, ground=False)

# ---------- the city bus
def bus():
    P = [rbox((0, 1.87, 0), (2.54, 2.9, 10.9), .62, 'paint', seg=10), ball((0, 1.42, 4.72), 1.28, 'paint', (.98, .78, .72)), rbox((0, 3.34, -.6), (1.9, .5, 7.6), .22, 'paint', seg=6)]
    for e in (-1, 1): P.append(tube([(e * .72, 3.1, 4.25), (e * .82, 3.6, 4.2), (e * .95, 4.12, 4.15)], [.5, .34, .09], 'paint'))
    P += guards(1.2, [3.6, -3.4], .5, .2, .13)
    body = melt(P, 'body', .07, 12)
    for e in (-1, 1):
        for z in (3.6, -3.4): cut(body, lathe([(-.45, 0), (-.45, .6), (.5, .6), (.5, 0)], (e * 1.3, .5, z), 'paint', 40))
    smooth(body, .055, 4); on = On(body); hb = .98
    patch(body, [prism([(-9, .2), (9, .2), (9, hb), (-9, hb)], 'z', -9, 9, .01)], 'cream', .022)
    W = lambda a, b, y0=1.78, y1=2.84: [([(a, y0), (b, y0), (b, y1), (a, y1)], 'x', *q, .2) for q in ((.6, 3), (-3, -.6))]
    windows(body, [([(-.98, 2.02), (.98, 2.02), (.92, 2.76), (-.92, 2.76)], 'z', 3, 8, .22), ([(-.82, 2.0), (.82, 2.0), (.78, 2.8), (-.78, 2.8)], 'z', -8, -3, .22)] + W(2.4, 4.3) + W(1.32, 2.15) + W(-2.7, -1.0) + W(-4.7, -3.0) + W(-.72, 1.06, 1.12), .09)
    for e in (-1, 1): tube([(e * 1.3, 1.1, .17), (e * 1.3, 1.9, .17), (e * 1.3, 2.86, .17)], .045, 'cream', seg=8, res=2); tube([(e * 1.32, 1.55, .32), (e * 1.37, 1.8, .32), (e * 1.32, 2.05, .32)], .03, 'gold', seg=8, res=3)
    for a in ((-.68, 2.2, -.48, 2.62), (-.42, 2.2, -.31, 2.44)):
        L = []
        for i in range(5): u = i / 4; q = on.hit(a[0] + (a[2] - a[0]) * u, a[1] + (a[3] - a[1]) * u, 40)[0]; L.append((q.x, q.y, q.z + .05))
        o = tube(L, [.015, .035, .04, .035, .015], 'shine', seg=8, res=4); o['whole'] = 1
    bumper(on, 1.0, .5, .13, 5.1, out=.03); bumper(on, 1.0, .5, .13, -5.1, out=.02, front=-1)
    tag(lambda: face(on, 1.42, 1.75, ex=.34), 'face'); lamps(on, 1.0, .86, .15, (0, .25))
    rbox((0, 3.12, 5.2), (1.75, .4, .3), .14, 'dark', rx=.0)      # the destination sign
    lines(on, ((0, 3.9, 0, 3.0), (-.3, 3.85, -.36, 3.1), (.3, 3.85, .36, 3.1)), 'rose', .08); lines(on, ((0, -2, 0, -3), (-.4, -2.06, -.46, -2.9), (.4, -2.06, .46, -2.9), (0, .6, 0, -.4), (-.4, .54, -.46, -.3), (.4, .54, .46, -.3)), 'rose', .08)
    for e in (-1, 1):
        if e > 0: earin(on, ((.72, 3.1), (.82, 3.6), (.95, 4.12)), 3.44, 3.97, .19)
        tube([(e * 1.15, 2.95, 5.0), (e * 1.45, 2.9, 5.35), (e * 1.5, 2.6, 5.45)], .04, 'dark', seg=8, res=5); ball((e * 1.5, 2.45, 5.45), .2, 'paint', (.6, 1.2, .5), seg=20); ball((e * 1.5, 2.45, 5.4), .17, 'glass', (.55, 1.15, .4), seg=16)
        q = on.hit(e * .95, 1.35, -40, (0, 0, 1))[0]; ball(q, .24, 'cream', (.7, 1.35, .35), seg=20)['grp'] = 'lit'; o = ball(q + Vector((0, .02, -.05)), .19, 'tail', (.7, 1.35, .35), seg=20); o['grp'] = 'lit'
    ktail([(0, 3.0, -4.3), (0, 3.25, -4.85), (0, 3.55, -5.3), (0, 4.1, -5.55), (.04, 4.75, -5.4), (.28, 5.1, -5.15), (.66, 4.95, -5.0), (.62, 4.6, -4.95), (.4, 4.58, -4.95)], .18)
    finish('bus', {'str': 230, 'body': 2700, 'bodyW': 40, 'face': 460, 'lit': 420, 'ears': 900}, aod=1.0)

# ---------- the kitty jet (parked and flying)
def slab(poly, axis, lo, hi, r, soft):                   # a soft-edged board: a prism with every edge rounded
    o = prism(poly, axis, lo, hi, r, 'paint'); ap(o, 'BEVEL', width=soft, segments=4, limit_method='ANGLE', angle_limit=.6); return o
def ring(c, R0, r): bpy.ops.mesh.primitive_torus_add(major_radius=R0, minor_radius=r, major_segments=20, minor_segments=8); o = bpy.context.object; link(o, 'cream'); o.data.transform(Matrix.Translation(V(*c)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')); return o
def jet():
    Y = 4.4; P = [tube([(0, Y + .5, -12.4), (0, Y + .25, -10.5), (0, Y, -7), (0, Y, -3), (0, Y, 1), (0, Y, 5)], [.9, 1.9, 2.8, 3.05, 3.08, 3.08], 'paint', seg=48), ball((0, Y + .15, 6.4), 3.3, 'paint', (1, .97, 1.06), seg=48)]
    for e in (-1, 1):
        P.append(tube([(e * 1.6, Y + 2.2, 6.1), (e * 1.95, Y + 3.7, 6.0), (e * 2.35, Y + 5.0, 5.9)], [1.35, .9, .22], 'paint'))
        P.append(slab([(e * 1.4, 2.4), (e * 9.8, -1.0), (e * 11.3, -2.0), (e * 11.0, -3.3), (e * 1.4, -4.0)], 'y', Y - 1.75, Y - .85, .5, .34)); P.append(ball((e * 11, Y - .9, -2.6), .62, 'paint', (.8, 1.6, 1.2)))
        P.append(rbox((e * 6, Y - 1.75, .1), (.5, 1.2, 2.2), .2, 'paint')); P.append(slab([(e * .6, -8.6), (e * 4.6, -9.8), (e * 5.1, -10.6), (e * 4.7, -11.3), (e * .6, -11.2)], 'y', Y + .3, Y + .95, .35, .25))
    P.append(slab([(-6.4, Y + 1.6), (-8.4, Y + 5.6), (-9.3, Y + 7.6), (-11.2, Y + 7.6), (-11.5, Y + 1.2)], 'x', -.38, .38, .9, .28))
    body = melt(P, 'body', .15, 10); on = On(body)
    c = rbox((0, Y - 3.0, 0), (5.2, 3.6, 40), .8, 'cream', seg=6); patch(body, [c], 'cream', .05)
    windows(body, [([(-1.45, Y + 1.75), (1.45, Y + 1.75), (1.05, Y + 2.65), (-1.05, Y + 2.65)], 'z', 4, 14, .3)], .16)
    for a in ((-.95, Y + 1.95, -.65, Y + 2.45), (-.5, Y + 1.95, -.33, Y + 2.25)):
        L = []
        for i in range(5): u = i / 4; q = on.hit(a[0] + (a[2] - a[0]) * u, a[1] + (a[3] - a[1]) * u, 40)[0]; L.append((q.x, q.y + .04, q.z + .09))
        o = tube(L, [.03, .06, .07, .06, .03], 'shine', seg=8, res=4); o['whole'] = 1
    tag(lambda: face(on, Y - .35, 5.0, ex=.345), 'face')
    lines(on, ((0, 8.7, 0, 5.4), (-.75, 8.5, -.85, 5.9), (.75, 8.5, .85, 5.9), (0, 1.4, 0, -1.2), (-1.0, 1.2, -1.1, -.9), (1.0, 1.2, 1.1, -.9), (0, -3, 0, -5.6), (-1.0, -3.2, -1.1, -5.3), (1.0, -3.2, 1.1, -5.3)), 'rose', .2)
    for e in (-1, 1):
        if e > 0: earin(on, ((1.6, Y + 2.2), (1.95, Y + 3.7), (2.35, Y + 5.0)), Y + 3.2, Y + 4.6, .5)
        for i in range(4):
            z = 2.4 - i * 2.3; h = on.t.ray_cast(V(e * 40, Y + .7, z), V(-e, 0, 0))[0]; X = h.x
            tag(lambda: (ring((X, Y + .7, z), .62, .15), ball((X, Y + .7, z), .56, 'glass', (.16, 1, 1), seg=16)), 'rings')
        tag(lambda: paw(on, 'cream', e, Y + .3, -6.5, 8), 'paws'); h = on.t.ray_cast(V(e * 40, Y + 5.6, -9.9), V(-e, 0, 0))[0]; tag(lambda: paw(on, 'cream', e, Y + 4.9, -9.75, 8), 'paws')
        # engines: a chubby pot with a cream lip and a paw-pink spinner
        EY = Y - 2.65; M = Matrix.Translation(V(e * 6, EY, .4)) @ Matrix.Rotation(-math.pi / 2, 4, 'Z')
        def eng():
            for pr, sl in (([(-2.0, .62), (-1.7, 1.0), (-.4, 1.3), (1.2, 1.3), (1.75, 1.2)], 'paint'), ([(1.72, 1.24), (1.95, 1.26), (2.05, 1.12), (1.9, .98), (1.6, .98)], 'cream'), ([(1.62, 1.0), (.9, .98), (.88, 0)], 'dark'), ([(-1.9, .7), (-2.5, .4), (-2.75, 0)], 'gold')): o = lathe(pr, (0, 0, 0), sl, 28); o.data.transform(M)
            for k in range(7): a = k / 7 * math.tau; o = rbox((0, .62, 0), (.05, .62, .26), .02, 'metal', seg=1); o.data.transform(M @ Matrix.Rotation(a, 4, 'X') @ Matrix.Translation(V(1.05, 0, 0)))
            ball((e * 6, EY, 1.6), .34, 'rose', (1, 1, 1.2), seg=16)
        tag(eng, 'eng')
        for z in (-1.0,): tube([(e * 2.3, 2.6, z), (e * 2.3, 1.6, z), (e * 2.3, .55, z)], .16, 'metal', seg=8, res=2)
        o = ball((e * 11.25, Y - 1.2, -1.6), .24, 'lamp', seg=14); o['grp'] = 'lit'
    tube([(0, 2.6, 7.2), (0, 1.6, 7.2), (0, .55, 7.2)], .16, 'metal', seg=8, res=2)
    ktail([(0, Y + .6, -11.9), (0, Y + .9, -13.6), (0, Y + 2.2, -15.2), (0, Y + 4.4, -15.8), (.2, Y + 6.6, -15.0), (.9, Y + 7.4, -13.7), (1.9, Y + 6.5, -13.0), (1.7, Y + 5.3, -13.0), (1.0, Y + 5.3, -13.0)], .58)
    finish('jet', {'str': 230, 'body': 2300, 'bodyW': 40, 'face': 460, 'lit': 40, 'rings': 1000, 'paws': 380, 'eng': 520, 'ears': 900}, aod=3.0)

# ---------- airport: a little tug and its luggage carts
def tug():
    P = [rbox((0, .66, 0), (1.36, .7, 2.0), .26, 'paint'), ball((0, .7, .72), .62, 'paint', (1.08, .72, .8))]
    for e in (-1, 1): P.append(tube([(e * .34, 1.0, .72), (e * .4, 1.3, .7), (e * .48, 1.56, .68)], [.24, .16, .045], 'paint'))
    P += guards(.6, [.62, -.62], .3, .1, .08); body = melt(P, 'body', .024, 22); cut(body, rbox((0, 1.15, -.3), (.86, .9, .9), .18, 'paint', seg=6)); smooth(body, .022, 6); on = On(body)
    tag(lambda: face(on, .72, .9, ex=.31), 'face'); bumper(on, .56, .36, .07, .95, out=.03); lamps(on, .54, .82, .07); lines(on, ((0, 1.1, 0, .7), (-.12, 1.06, -.14, .74), (.12, 1.06, .14, .74)), 'rose', .035)
    earin(on, ((.34, 1.0), (.4, 1.3), (.48, 1.56)), 1.2, 1.48, .085)
    for x in (-.18, .18): tube([(x, .75, -.62), (x, 1.0, -.66), (x, 1.22, -.7)], .13, 'pad')
    for z in (-.42, -.2): tube([(-.2, .78, z), (0, .77, z), (.2, .78, z)], .11, 'pad')
    for e in (-1, 1): tag(lambda: paw(on, 'cream', e, .72, 0, .9), 'paws'); tube([(e * .5, 1.0, -.86), (e * .52, 1.5, -.84), (e * .5, 2.0, -.8)], .04, 'cream', seg=8, res=3); tube([(e * .4, 1.1, .42), (e * .5, 1.6, .36), (e * .5, 2.0, .3)], .04, 'cream', seg=8, res=3)
    ball((0, 2.08, -.25), .8, 'rose', (.82, .17, .97), seg=40)['grp'] = 'roof'; rbox((0, 1.99, -.25), (1.42, .1, 1.66), .05, 'cream'); o = ball((0, 2.28, -.25), .09, 'lamp', seg=14); o['grp'] = 'lit'
    T = Matrix.Translation(V(0, 1.12, .28)) @ Matrix.Rotation(1.0, 4, 'X'); bpy.ops.mesh.primitive_torus_add(major_radius=.15, minor_radius=.03, major_segments=24, minor_segments=8); o = bpy.context.object; link(o, 'dark'); o.data.transform(T @ Matrix.Rotation(math.pi / 2, 4, 'X'))
    finish('tug', {'str': 90, 'body': 1100, 'face': 300, 'lit': 130, 'paws': 120, 'ears': 900, 'roof': 200}, aod=.6)
def cart():
    rbox((0, .5, 0), (1.36, .16, 1.9), .07, 'paint'); rbox((0, .4, 0), (1.0, .12, 1.6), .05, 'cream'); tube([(0, .42, .9), (0, .4, 1.15), (0, .4, 1.4)], .045, 'metal', seg=8, res=3)
    for e in (-1, 1): tube([(e * .62, .56, -.88), (e * .62, 1.15, -.9), (e * .55, 1.3, -.9), (0, 1.32, -.9)], .045, 'cream', seg=8, res=4)
    def bag(x, y, z, w, h, d, s, soft=.1):
        rbox((x, y + h / 2, z), (w, h, d), soft, s); tube([(x - w * .2, y + h - .01, z), (x - w * .18, y + h + .09, z), (x + w * .18, y + h + .09, z), (x + w * .2, y + h - .01, z)], .022, 'cream', seg=6, res=4)
        for q in (-.26, .26): rbox((x + w * q, y + h / 2, z), (w * .1, h + .03, d + .03), .015, 'cream', seg=2)
    bag(-.3, .58, .5, .56, .62, .62, 'bagA'); bag(.34, .58, .42, .5, .8, .46, 'bagB'); bag(-.28, .58, -.35, .6, .46, .7, 'bagC'); bag(.34, .58, -.36, .52, .56, .62, 'bagD'); bag(-.28, 1.08, -.35, .44, .34, .5, 'bagB', .08)
    b = ball((.34, 1.27, -.36), .16, 'bagA', (1.1, .95, .9), seg=18)      # a plush kitty riding on top
    for e in (-1, 1): tube([(.34 + e * .09, 1.38, -.36), (.34 + e * .11, 1.46, -.36), (.34 + e * .13, 1.52, -.36)], [.06, .04, .012], 'bagA', seg=8, res=3); ball((.34 + e * .06, 1.29, -.22), .022, 'dark', seg=8)
    finish('cart', {'body': 1500}, half=False, aod=.5)

# ---------- things on the pavement
def post(prof, c, m, n=32):                              # turned on a lathe, standing up: prof = (radius, height)
    o = lathe([(y, r) for r, y in prof], (0, 0, 0), m, n); o.data.transform(Matrix.Translation(V(*c)) @ Matrix.Rotation(-math.pi / 2, 4, 'Y')); return o
def ears(x, y, z, h, r, lean, slot='paint', inner=1, back=0):
    L = []
    for e in (-1, 1):
        L.append(tube([(e * x, y - h * .25, z), (e * (x + lean * .45), y + h * .4, z), (e * (x + lean), y + h, z)], [r, r * .64, r * .16], slot, seg=16, res=6))
        for f in ((1, -1) if back else (1,)):
            if inner: ball((e * (x + lean * .4), y + h * .34, z + f * r * .62), r * .5, 'inner', (.75, 1.3, .3), (-f * .12, 0, -e * .3), seg=14)
    return L
def loop(pts, r, m, seg=8, grp='ring'):                  # a neat closed ring through the points, light enough to keep whole
    bm = bmesh.new(); P = [Vector(V(*p)) for p in pts]; n = len(P); c = sum(P, Vector()) / n; nz = (P[0] - c).cross(P[n // 4] - c).normalized(); R = []
    for i in range(n):
        t = (P[(i + 1) % n] - P[i - 1]).normalized(); u = t.cross(nz).normalized(); R.append([bm.verts.new(P[i] + r * (u * math.cos(a) + nz * math.sin(a))) for a in [q / seg * math.tau for q in range(seg)]])
    for i in range(n):
        for q in range(seg): bm.faces.new((R[i][q], R[i][(q + 1) % seg], R[(i + 1) % n][(q + 1) % seg], R[(i + 1) % n][q]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); o = obj(bm, 'loop', m); o['grp'] = grp; return o
def capsule(c, r, m, tilt=(0, 0)):                       # a gacha ball: white lid, coloured cup, front half only
    bm = bmesh.new(); W, H = 7, 6; M = Euler((tilt[0], tilt[1], 0)).to_matrix(); K = []; G = []
    for j in range(H + 1):
        t = j / H * math.pi; G.append([bm.verts.new(Vector(V(*c)) + M @ (Vector((math.sin(t) * math.cos(a), -math.sin(t) * math.sin(a), math.cos(t))) * r)) for a in [(-.12 + 1.24 * i / W) * math.pi for i in range(W + 1)]])
    for j in range(H):
        for i in range(W): bm.faces.new((G[j][i], G[j + 1][i], G[j + 1][i + 1], G[j][i + 1])); K.append(SLOTS.index('cream' if j < H // 2 else m))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bm.faces.ensure_lookup_table(); q = bm.faces[W * (H // 2) + W // 2]
    if q.normal.dot(q.calc_center_median() - Vector(V(*c))) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    o = obj(bm, 'capsule', m); o['grp'] = 'cap'; o['whole'] = 1; FACES[o.name] = K; return o
def visor(y, f):                                        # the little curved hood over a lamp
    bm = bmesh.new(); n = 12; R = []
    for i in range(n + 1):
        a = math.radians(12 + 156 * i / n); d = .03 + .1 * math.sin(a) ** .8; R.append([bm.verts.new(V(r * math.cos(a), y + r * math.sin(a), f * z)) for r, z in ((.15, .13), (.15, .15 + d), (.165, .16 + d), (.178, .15 + d), (.182, .13))])
    for i in range(n):
        for q in range(4): bm.faces.new((R[i][q], R[i][q + 1], R[i + 1][q + 1], R[i + 1][q]))
    for e in (R[0], R[-1]): bm.faces.new(e)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); o = obj(bm, 'visor', 'paint'); o['grp'] = 'ring'; return o
def signal(ped=0):                                       # traffic light: the lamps themselves belong to the game
    post([(0, .0), (.22, .0), (.23, .07), (.15, .14), (.095, .24), (.082, .5), (.075, 2.9), (0, 2.9)], (0, 0, 0), 'rose', 20)
    for y in (.62, 1.0, 1.38): post([(.076, -.06), (.094, -.045), (.094, .045), (.076, .06)], (0, y, 0), 'cream', 14)['grp'] = 'ring'
    rbox((0, 3.4, 0), (.62, 1.22, .2), .1, 'cream', seg=4); melt([rbox((0, 3.4, 0), (.5, 1.1, .3), .13, 'paint')] + ears(.15, 3.95, 0, .3, .13, .06, back=1), 'head', .018, 6)
    for f in (1, -1):
        for k in range(3):
            y = 3.7 - k * .3
            loop([(.132 * math.cos(a), y + .132 * math.sin(a), f * .155) for a in [math.radians(q) for q in range(0, 360, 24)]], .022, 'cream', 5); visor(y, f)
    if ped: rbox((0, 2.35, 0), (.5, .68, .2), .09, 'cream', seg=4); rbox((0, 2.35, 0), (.42, .6, .236), .07, 'paint', seg=4)
    finish('signal2' if ped else 'signal', {'body': 760 if ped else 700, 'ring': 2000}, aod=.5)
def signal2(): signal(1)
def umbrella(c, r, h, n=12):                             # a puffy striped umbrella with scallops
    bm = bmesh.new(); m = 4; K = []; R = []
    for i in range(n * m):
        a = i / (n * m) * math.tau; u = (i % m) / m; puff = math.sin(u * math.pi); R.append([bm.verts.new(V(c[0] + r * q * (1 - .06 * (1 - puff) * q) * math.cos(a), c[1] + h * (1 - q * q) + .05 * puff * q - (.13 * puff if q == 1 else 0), c[2] + r * q * (1 - .06 * (1 - puff) * q) * math.sin(a))) for q in (.12, .4, .7, .92, 1)])
    top = bm.verts.new(V(c[0], c[1] + h, c[2]))
    for i in range(n * m):
        A, B = R[i], R[(i + 1) % (n * m)]; k = SLOTS.index('paint' if (i // m) % 2 else 'cream'); bm.faces.new((top, B[0], A[0])); K.append(k)
        for j in range(4): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1])); K.append(k)
    under = bm.verts.new(V(c[0], c[1] + h - .1, c[2]))
    for i in range(n * m): bm.faces.new((under, R[i][4], R[(i + 1) % (n * m)][4])); K.append(SLOTS.index('cream'))
    bm.normal_update(); bm.faces.ensure_lookup_table()
    if bm.faces[0].normal.z < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    o = obj(bm, 'umbrella', 'paint'); o['grp'] = 'umb'; FACES[o.name] = K; return o
def treatcart():
    b = rbox((0, .78, 0), (1.76, .84, .96), .2, 'paint', seg=6); on = On(b); rbox((0, .4, 0), (1.6, .1, .86), .045, 'cream'); rbox((0, 1.24, 0), (1.98, .12, 1.16), .055, 'cream')
    for i in range(10): ball((-.855 + i * .19, 1.17, .52), .1, 'rose' if i % 2 else 'cream', (1, .95, .4), seg=14)
    for e in (-1, 1): tag(lambda: paw(on, 'cream', e, .8, 0, 1.5), 'body')
    tube([(-.86, .95, -.2), (-1.12, 1.0, -.2), (-1.16, 1.0, 0), (-1.12, 1.0, .2), (-.86, .95, .2)], .035, 'gold', seg=10, res=6)
    post([(.05, 1.28), (.05, 1.34), (.034, 1.36), (.034, 3.5)], (.6, 0, -.3), 'cream', 12); umbrella((.6, 3.18, -.3), 1.5, .72)
    # a kitty head on the very top
    ball((.6, 4.0, -.3), .15, 'rose', (1.12, .92, .95), seg=20)
    for e in (-1, 1): tube([(.6 + e * .08, 4.06, -.3), (.6 + e * .11, 4.16, -.3), (.6 + e * .13, 4.24, -.3)], [.06, .04, .01], 'rose', seg=8, res=4); ball((.6 + e * .055, 4.02, -.165), .02, 'dark', (1, 1.25, .6), seg=10)
    ball((.6, 3.985, -.155), .012, 'cream', (1.3, .8, .6), seg=8)
    finish('treatcart', {'body': 1500, 'umb': 900}, half=False, aod=.8)
def scoops():                                            # tubs of ice cream on the counter, and a stack of cones
    for i, c in enumerate(('bagA', 'bagC', 'bagB')):
        x = .16 + i * .3; rbox((x, 1.35, .22), (.27, .12, .42), .04, 'metal', seg=3)
        for dx, dz, r in ((-.055, .1, .09), (.06, .02, .095), (-.04, -.1, .09), (.05, -.13, .07)): ball((x + dx, 1.41, .22 + dz), r, c, (1, .8, 1), seg=14)
    for k in range(3): post([(0, 0), (.088, 0), (.09, .025), (.074, .03), (.012, .2), (0, .205)], (-.72, 1.3 + k * .055, .25), 'bagD', 14)['grp'] = 'cone'
    finish('scoops', {'body': 760, 'cone': 900}, half=False, aod=.4)
def cups():                                              # ready bubble teas on the counter
    for i, c in enumerate(('bagB', 'bagA', 'bagC', 'bagD')):
        x = .1 + i * .22; z = .28 - (i % 2) * .16; post([(0, 1.3), (.062, 1.3), (.082, 1.52), (0, 1.52)], (x, 0, z), c, 16); post([(.088, 1.515), (.09, 1.535), (.07, 1.57), (0, 1.58)], (x, 0, z), 'cream', 16); tube([(x + .01, 1.5, z), (x + .025, 1.64, z), (x + .04, 1.76, z)], .014, 'rose', seg=6, res=2)
        for q in range(5): a = q * 1.25; ball((x + .058 * math.cos(a), 1.335 + (q % 2) * .03, z + .058 * math.sin(a)), .018, 'dark', seg=8)
    finish('cups', {'body': 760}, half=False, aod=.4)
def gacha():
    P = [rbox((0, .98, 0), (1.04, 1.86, .78), .2, 'paint', seg=6)] + ears(.3, 1.86, 0, .42, .2, .08, inner=0); body = melt(P, 'body', .03, 10); cut(body, rbox((0, 1.36, .4), (.78, .74, .5), .14, 'paint', seg=5)); cut(body, rbox((0, .3, .4), (.4, .26, .4), .09, 'paint', seg=4)); smooth(body, .02, 4)
    for e in (-1, 1): ball((e * .335, 2.03, .125), .1, 'inner', (.75, 1.3, .3), (-.12, 0, -e * .3), seg=16)
    rbox((0, 1.36, .14), (.8, .76, .03), .01, 'cream', seg=1); rbox((0, .3, .2), (.42, .28, .03), .01, 'dark', seg=1)
    f = lambda w, h, y, r, t, sl: loop([(w * math.copysign(abs(math.cos(a)) ** .5, math.cos(a)), y + h * math.copysign(abs(math.sin(a)) ** .5, math.sin(a)), .39) for a in [i / 36 * math.tau for i in range(32)]], t, sl)
    f(.4, .38, 1.36, 0, .045, 'cream'); f(.21, .14, .3, 0, .035, 'cream')
    random.seed(5); cs = ['bagA', 'bagB', 'bagC', 'bagD']; n = 0
    for r in range(5):
        for k in range(4 if r % 2 else 5):
            x = (k - (1.5 if r % 2 else 2)) * .165; y = 1.075 + r * .118
            if r > 3 and k in (0, 3): continue
            capsule((x, y, .27 + random.uniform(-.02, .02)), .09, cs[(n * 3 + r) % 4], (random.uniform(-.1, .45), random.uniform(-.55, .55))); n += 1
    for a in ((-.27, 1.2, -.2, 1.6), (-.17, 1.4, -.13, 1.62)): o = tube([(a[0], a[1], .4), ((a[0] + a[2]) / 2, (a[1] + a[3]) / 2, .4), (a[2], a[3], .4)], [.008, .02, .008], 'shine', seg=6, res=3)
    post([(.0, .0), (.15, .0), (.15, .05), (.12, .07), (0, .07)], (0, 0, 0), 'cream', 28).data.transform(Matrix.Translation(V(0, .72, .37)) @ Matrix.Rotation(math.pi / 2, 4, 'X')); rbox((0, .72, .47), (.24, .07, .06), .028, 'rose', seg=4); ball((0, .72, .45), .06, 'rose', seg=16)
    for e in (-1, 1): rbox((e * .36, .72, .4), (.12, .16, .05), .022, 'rose', seg=3); rbox((e * .36, .74, .425), (.02, .08, .02), .006, 'dark', seg=1)
    rbox((0, .06, 0), (1.1, .12, .84), .05, 'cream', seg=4)
    for e in (-1, 1): tag(lambda: paw(On(body), 'cream', e, .95, 0, 1.6), 'body')
    finish('gacha', {'body': 1700, 'ring': 3000, 'cap': 6000, 'capW': 6000}, aod=.5)

# ---------- the grown-up cat: ears, paws and feet for avatar.js, and the sleepy town cats
def earshape(W, H, kind='', M=None, sl=('paint', 'inner'), g=('body', 'in'), fine=1):  # a cupped cat ear with a soft rolled rim, base at 0, facing +z
    nb, nf, nv = 8 * fine, 12 * fine, 9 * fine; R = []; bm = [bmesh.new(), bmesh.new()]
    def pt(s, v, front):
        vv = max(v, 0); w = W * ((1 - vv ** 2) ** .5 if kind == 'R' else (1 - vv ** 1.7) ** .72 * (1 + .12 * math.sin(math.pi * min(1, vv * 1.6)))) * (1 + min(0, v) * 2.6) + .0001; t = W * .62 * (1 - vv) ** .7 + .012 * (1 - vv ** 4); q = 1 - s * s
        z = (-.42 * t * q + .016 * math.exp(-((abs(s) - .86) / .16) ** 2)) if front else -.85 * t * max(0, q) ** .5
        x, y = w * s, H * v; z += -.16 * W * vv * vv
        if kind == 'F' and v > .4:                       # the tip folds over to the front, round a soft roll
            r, A = .03, 2.55; L = H * (v - .4); a = min(A, L / r); m = max(0, L - r * A); cy, cz = H * .4 + r * math.sin(a) + m * math.cos(A), r * (1 - math.cos(a)) + m * math.sin(A); y, z = cy - z * math.sin(a), cz + z * math.cos(a)
        p = Vector(V(x, y, z)); return M @ p if M else p
    vs = [-.22, -.1] + ([math.sin(j / nv * math.pi / 2) for j in range(nv + 1)] if kind != 'F' else [j / 16 for j in range(16)] + [.97, 1])
    ss = [math.cos(i / nb * math.pi) for i in range(nb + 1)]; fs = [-1 + 2 * i / nf for i in range(nf + 1)]
    for k, (L, front) in enumerate(((ss, 0), (fs, 1))):
        for j in range(len(vs) - 1):
            for i in range(len(L) - 1):
                m = (L[i] + L[i + 1]) / 2; inn = front and abs(m) < .74 and vs[j + 1] < .93; c = [pt(L[i], vs[j], front), pt(L[i + 1], vs[j], front), pt(L[i + 1], vs[j + 1], front), pt(L[i], vs[j + 1], front)]
                b = bm[1 if inn else 0]
                try: b.faces.new([b.verts.new(p) for p in c])
                except ValueError: pass
    out = []
    for b, slot, gr in zip(bm, sl, g):
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0006); bmesh.ops.dissolve_degenerate(b, edges=b.edges, dist=.0003); b.normal_update(); o = obj(b, 'ear', slot); o['grp'] = gr; o['whole'] = 1; out.append(o)
    return out
BIG = {'bodyW': 9e5, 'inW': 9e5}
def catear(): earshape(.128, .265); finish('catear', BIG, ground=False, aod=.03)
def catearR(): earshape(.118, .2, 'R'); finish('catearR', BIG, ground=False, aod=.03)
def catearF(): earshape(.132, .27, 'F'); finish('catearF', BIG, ground=False, aod=.03)
def beans(P, k, slot='inner'):                           # P(x, y) -> place and way out: one big pad and three toes
    for x, y, r, sx in ((0, -.02, .038, 1.25), (-.048, .034, .0185, 1), (0, .05, .0195, 1), (.048, .034, .0185, 1)):
        c = P(x * k, y * k); o = ball((0, 0, 0), r * k, slot, (sx, 1, .42), seg=12); o.data.transform(c); o['grp'] = 'bean'
def catfoot():                                           # leg and foot, the way avatar.js hangs them (sole at y = -.285)
    P = [tube([(0, .03, 0), (0, -.08, .005), (0, -.19, .02)], [.105, .115, .118], 'paint', seg=24), ball((0, -.2, .055), .122, 'paint', (1.04, .68, 1.12))]
    P += [ball((e * .068, -.212, .148), .052, 'paint', (.95, 1, 1.05), seg=20) for e in (-1, 1)] + [ball((0, -.206, .165), .055, 'paint', (.95, 1, 1.05), seg=20)]
    o = melt(P, 'body', .0062, 4); b = rbox((0, -.385, 0), (1, .2, 1), .001, 'paint', seg=1); cut(o, b); ap(o, 'SMOOTH', factor=.4, iterations=2)
    beans(lambda x, y: Matrix.Translation(V(x, -.284, .05 + y * 1.3)) @ Matrix.Rotation(math.pi / 2, 4, 'X'), 1.25)
    finish('catfoot', {'body': 330, 'bean': 200}, ground=False, aod=.06)
def cathand():                                           # an arm that hangs down, its paw turned to the front (the pads face +z once avatar.js lifts it by 1.05)
    T = lambda x, y, z: (x, -.18 + y * math.cos(1.05) - z * math.sin(1.05), y * math.sin(1.05) + z * math.cos(1.05))
    P = [tube([(0, .04, 0), (0, -.06, 0), (0, -.16, 0)], [.078, .086, .094], 'paint', seg=24), ball(T(0, -.005, .012), .104, 'paint', (1, 1, 1), seg=28)]
    P += [ball(T(x, y, .04), .041, 'paint', seg=18) for x, y in ((-.062, .05), (-.022, .078), (.022, .078), (.062, .05))]
    melt(P, 'body', .0055, 3); R = Matrix.Rotation(1.05, 4, 'X')
    beans(lambda x, y: Matrix.Translation(V(*T(x, y - .004, .108 if y < 0 else .1))) @ R, 1.08)
    finish('cathand', {'body': 330, 'bean': 220}, ground=False, aod=.06)
def nap():                                               # a town cat asleep: body, with the paws tucked under the chin
    P = [tube([(0, .17, -.3), (0, .205, -.12), (0, .195, .08), (0, .18, .2)], [.19, .225, .205, .165], 'paint', seg=36)] + [ball((e * .17, .13, -.2), .15, 'paint', (.8, 1, 1.25)) for e in (-1, 1)] + [ball((e * .15, .08, .16), .1, 'paint', (.9, .85, 1.3)) for e in (-1, 1)]
    o = melt(P, 'body', .012, 8); on = On(o)
    for e in (-1, 1):
        tag(lambda: [ball((e * .1, .05, .36), .066, 'cream', (1, .72, 1.25), seg=18)] + [ball((e * .1 + dx, .05, .435), .026, 'cream', seg=10) for dx in (-.03, 0, .03)] + [ball((e * .2, .035, -.06), .06, 'cream', (.95, .62, 1.4), seg=16)], 'paws')
    q = ball((0, .13, .2), .15, 'cream', (.95, .8, .8)); q['grp'] = 'paws'
    finish('nap', {'body': 700, 'paws': 760}, aod=.25)
def ribbon(on, ray, w, grp, lift, nu=18, nv=6):          # a painted-on stripe: ray(u, v) -> (from, towards) for u, v in -1..1; the edges sink into the skin, so it never looks stuck on
    bm = bmesh.new(); G = []
    for i in range(nu + 1):
        u = -1 + 2 * i / nu; row = []; hw = w * max(.03, 1 - abs(u) ** 2.4) ** .8
        for k in range(nv + 1):
            v = -1 + 2 * k / nv; a, d = ray(u, v * hw); p, n, *_ = on.t.ray_cast(V(*a), V(*d)); e = 1 - max(abs(v), abs(u) ** 6) ** 2
            row.append(bm.verts.new(p + n * (lift * (1.7 * e ** .5 - .7))))
        G.append(row)
    for a, b in zip(G, G[1:]):
        for k in range(nv): bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); m = sum(((f.calc_center_median() - Vector((0, 0, .02))).dot(f.normal) for f in bm.faces), 0.0)
    if m < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    o = obj(bm, 'ribbon', 'rose'); o['grp'] = grp; o['whole'] = 1; return o
def napstr():
    P = [tube([(0, .17, -.3), (0, .205, -.12), (0, .195, .08), (0, .18, .2)], [.19, .225, .205, .165], 'paint', seg=36)] + [ball((e * .17, .13, -.2), .15, 'paint', (.8, 1, 1.25)) for e in (-1, 1)] + [ball((e * .15, .08, .16), .1, 'paint', (.9, .85, 1.3)) for e in (-1, 1)]
    o = melt(P, 'body', .012, 8); on = On(o)
    for z, th, w in ((-.34, .8, .02), (-.215, 1.12, .024), (-.085, 1.15, .024), (.045, 1.0, .021)):
        ribbon(on, lambda u, v: ((math.sin(u * th) * 2, .16 + math.cos(u * th) * 2, z + v + .045 * u * u), (-math.sin(u * th), -math.cos(u * th), 0)), w, 'str', .0032)
    bpy.data.objects.remove(o); finish('napstr', {'str': 520}, half=False, aod=.1)
def napcal():
    P = [tube([(0, .17, -.3), (0, .205, -.12), (0, .195, .08), (0, .18, .2)], [.19, .225, .205, .165], 'paint', seg=36)] + [ball((e * .17, .13, -.2), .15, 'paint', (.8, 1, 1.25)) for e in (-1, 1)] + [ball((e * .15, .08, .16), .1, 'paint', (.9, .85, 1.3)) for e in (-1, 1)]
    o = melt(P, 'body', .012, 8)
    for c, r, sl in (((.17, .3, -.18), .15, 'bagA'), ((-.16, .32, .02), .13, 'bagB'), ((-.1, .3, -.38), .1, 'bagA')): patch(o, [ball(c, r, sl, (1, 1, 1.15))], sl, .0085)
    bpy.data.objects.remove(o); finish('napcal', {'body': 420}, half=False, aod=.1)
def naphead():                                           # the pivot (0, 0, 0) is where avatar and town.js nod the head
    o = melt([ball((0, 0, 0), .2, 'paint', (1.13, .95, .98))] + [ball((e * .11, -.06, .06), .11, 'paint') for e in (-1, 1)], 'body', .009, 6); on = On(o); f = lambda x, y: on.hit(x, y, 40)[0]
    for e in (-1, 1): earshape(.082, .15, '', Matrix.Translation(V(e * .125, .125, -.01)) @ Matrix.Rotation(e * .36, 4, 'Y') @ Matrix.Rotation(e * .22, 4, 'Z'), g=('ear', 'ear'))
    for e in (-1, 1):
        q = f(e * .034, -.062); tag(lambda: ball(q + Vector((0, 0, -.012)), .044, 'cream', (1.05, .8, .7), seg=18), 'face')
        P = []
        for i in range(7): a = math.pi * (i / 6); x, y = e * .1 + .04 * math.cos(a), .012 - .026 * math.sin(a); p = f(x, y); P.append((p.x, p.y, p.z + .001))
        tube(P, [.004, .0065, .0075, .0078, .0075, .0065, .004], 'dark', seg=6, res=2)['grp'] = 'eyes'; q = f(e * .142, -.045); b = ball(q, .03, 'blush', (1.2, .7, .26), (0, e * .55, 0), seg=14); b['grp'] = 'face'
        for k, (dy, l) in enumerate(((.02, .15), (-.005, .16), (-.03, .14))): p = f(e * .062, -.062 + dy * .4); t = tube([tuple(p), (p.x + e * l * .5, p.y + dy * .8 + .006, p.z + .012), (p.x + e * l, p.y + dy * 1.5 - .006, p.z - .03)], [.0024, .002, .0007], 'cream', seg=4, res=2); t['grp'] = 'whisk'
        M = [f(e * .001, -.078), f(e * .012, -.09), f(e * .026, -.09), f(e * .036, -.08)]; tube([(p.x, p.y, p.z + .018 - .3 * abs(abs(p.x) - .02)) for p in M], .0038, 'dark', seg=5, res=2)['grp'] = 'eyes'
    q = f(0, -.04); b = ball(q + Vector((0, 0, .006)), .0165, 'rose', (1.35, .85, .8), seg=14); b['grp'] = 'face'
    finish('naphead', {'body': 460, 'face': 330, 'ear': 9e5, 'earW': 9e5, 'eyes': 260, 'whisk': 160}, ground=False, aod=.035)
def naphstr():
    o = melt([ball((0, 0, 0), .2, 'paint', (1.13, .95, .98))] + [ball((e * .11, -.06, .06), .11, 'paint') for e in (-1, 1)], 'body', .009, 6)
    on = On(o)
    for x0, y0, y1, sl, w in ((0, .062, .16, 0, .0115), (-.046, .078, .152, -.12, .01), (.046, .078, .152, .12, .01)):
        ribbon(on, lambda u, v: ((x0 + v + sl * (y1 - y0) * .5 * u, y0 + (y1 - y0) * (u * .5 + .5) + .35, 1), (0, -.35, -1)), w, 'body', .0028, 14, 6)
    bpy.data.objects.remove(o); finish('naphstr', {'body': 330}, half=False, ground=False, aod=.05)
def naptail(): tube([(0, .02, .03), (.14, 0, -.09), (.33, -.015, -.02), (.4, -.02, .2), (.36, -.02, .42), (.27, -.01, .5)], [.05, .056, .058, .058, .055, .045], 'paint', seg=14, res=6); finish('naptail', {'body': 420}, half=False, ground=False, aod=.05)

if __name__ == '__main__':
    M = {k: v for k, v in globals().items() if k in ('wheel', 'kart', 'car', 'taxisign', 'signal', 'signal2', 'treatcart', 'scoops', 'cups', 'gacha', 'bus', 'jet', 'tug', 'cart', 'catear', 'catearR', 'catearF', 'catfoot', 'cathand', 'nap', 'napstr', 'napcal', 'naphead', 'naphstr', 'naptail')}
    for k in ONLY or list(M): reset(); M[k]()
    old = {}
    if os.path.exists(OUT): t = open(OUT).read(); old = json.loads(t[t.index('{'):t.rindex('}') + 1]) if '{' in t else {}
    old.update(OUTJ); open(OUT, 'w').write('// Made by tools/blender/vehicles.py (Blender models of the kart, cars, buses and planes). Do not edit by hand.\nexport const VEH = ' + json.dumps(old, separators=(',', ':')) + ';\n'); print('ALLDONE', os.path.getsize(OUT))
