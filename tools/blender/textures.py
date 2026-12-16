# Renders the game's surface textures in Blender (Cycles), all seamless:
# grass, stone pavers (+ two-tone mask), beach sand, asphalt, water ripples, kitty fur detail, kitty iris.
# Each surface also gets a height render that tools/art_post.py turns into a normal map.
# Run: blender -b --factory-startup -P tools/blender/textures.py -- art/raw [names...]
import bpy, math, random, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from common import *

OUT = outdir()
ONLY = [a for a in sys.argv[sys.argv.index('--') + 2:]] if '--' in sys.argv else []
want = lambda k: not ONLY or k in ONLY

def height_pass(sc, path, zmin, zmax):
    """render object height (z) as a grey value, for the normal map"""
    m = bpy.data.materials.new('h'); n = NT(m)
    geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); n.link(geo, 'Position', sep, 0)
    mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = zmin; mr.inputs[2].default_value = zmax; n.link(sep, 2, mr, 0)
    em = n.new('ShaderNodeEmission'); n.link(mr, 0, em, 0); out = n.new('ShaderNodeOutputMaterial'); n.link(em, 0, out, 0)
    vl = sc.view_layers[0]; vl.material_override = m
    s0 = sc.cycles.samples; sc.cycles.samples = 8; w = sc.world; sc.world = None
    render(sc, path, '16'); vl.material_override = None; sc.cycles.samples = s0; sc.world = w

def flat_plane(sc, mat):
    bpy.ops.mesh.primitive_plane_add(size=1); p = bpy.context.object; p.data.materials.append(mat); return p

def emission_out(n, sock):
    em = n.new('ShaderNodeEmission'); n.t.links.new(sock, em.inputs[0]); out = n.new('ShaderNodeOutputMaterial'); n.link(em, 0, out, 0)

def mesh_obj(sc, name, verts, faces, cols=None, mat=None):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if cols is not None:
        ca = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(cols): ca.data[i].color = (*c, 1)
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o

def attr_mat(name, rough=.6, spec=.3, sss=0.0):
    m = bpy.data.materials.new(name); n = NT(m)
    at = n.new('ShaderNodeAttribute', attribute_name='col'); b = n.new('ShaderNodeBsdfPrincipled')
    n.link(at, 'Color', b, 'Base Color'); b.inputs['Roughness'].default_value = rough; b.inputs['Specular IOR Level'].default_value = spec
    if sss: b.inputs['Subsurface Weight'].default_value = sss
    out = n.new('ShaderNodeOutputMaterial'); n.link(b, 0, out, 0); return m

def wrap_copies(x, y, pad):
    """positions to draw a strand at so it tiles: itself plus copies across any edge it is near"""
    xs = [x] + ([x + 1] if x < -.5 + pad else []) + ([x - 1] if x > .5 - pad else [])
    ys = [y] + ([y + 1] if y < -.5 + pad else []) + ([y - 1] if y > .5 - pad else [])
    return [(a, b) for a in xs for b in ys]

# ---------------------------------------------------------------- grass
if want('grass'):
    sc = reset(1024, 48); top_cam(sc); world(sc, (0.55, 0.7, 1.0), 0.9); sun(sc, (0.5, 0.15, 0.9), 3.2, 0.25)
    rnd = random.Random(11)
    soil = bpy.data.materials.new('soil'); n = NT(soil); b = n.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (*hexlin('#3b3a1e'), 1); b.inputs['Roughness'].default_value = 1
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; mix = n.new('ShaderNodeMix', data_type='RGBA'); mix.inputs['A'].default_value = (*hexlin('#2e3216'), 1); mix.inputs['B'].default_value = (*hexlin('#4a4424'), 1)
    n.link(nz, 0, mix, 'Factor'); n.link(mix, 'Result', b, 'Base Color'); out = n.new('ShaderNodeOutputMaterial'); n.link(b, 0, out, 0)
    bpy.ops.mesh.primitive_plane_add(size=3); bpy.context.object.data.materials.append(soil)
    V, F, C = [], [], []
    greens = [hexlin(h) for h in ('#5f9a33', '#4f8a2a', '#6aa83c', '#7cb244', '#4a7f2c', '#88b850', '#3f7426', '#9cc25a')]
    for i in range(70000):
        x, y = rnd.uniform(-.5, .5), rnd.uniform(-.5, .5)
        L = rnd.uniform(.022, .045); W = rnd.uniform(.0018, .0032); yaw = rnd.uniform(0, math.tau); pitch = rnd.uniform(.35, 1.15)
        base = list(greens[rnd.randrange(len(greens))]); k = rnd.uniform(.75, 1.15)
        if rnd.random() < .05: base = list(hexlin('#b7b25a'))  # a few dry blades
        col = tuple(min(1, c * k) for c in base)
        dx, dy = math.cos(yaw), math.sin(yaw); px, py = -dy, dx
        for (cx, cy) in wrap_copies(x, y, .05):
            s = len(V); pts = []
            for t in (0, .5, 1):
                bend = pitch * (1 - .55 * t)  # blades curve over
                h = L * t; zz = .002 + h * math.sin(bend) * .9; rr = h * math.cos(bend) + L * .25 * t * t
                w = W * (1 - t * .85)
                pts.append((cx + dx * rr, cy + dy * rr, zz, w))
            for (ax, ay, az, w) in pts: V += [(ax - px * w, ay - py * w, az), (ax + px * w, ay + py * w, az)]
            C += [col] * 6
            F += [(s, s + 1, s + 3, s + 2), (s + 2, s + 3, s + 5, s + 4)]
    mesh_obj(sc, 'blades', V, F, C, attr_mat('blade', .55, .35, .0))
    render(sc, f'{OUT}/grass_col.png'); height_pass(sc, f'{OUT}/grass_h.png', 0, .04)

# ---------------------------------------------------------------- stone pavers with a two-tone mask
if want('pavers'):
    sc = reset(1024, 48); top_cam(sc); world(sc, (1, 1, 1), .45); sun(sc, (0.5, 0.15, 0.5), 1.1, 0.35)
    rnd = random.Random(5); N = 8; cell = 1 / N; gap = .006
    grout = bpy.data.materials.new('grout'); n = NT(grout); b = n.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = 1
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 300; ramp = n.new('ShaderNodeMapRange'); ramp.inputs[3].default_value = .42; ramp.inputs[4].default_value = .6
    n.link(nz, 0, ramp, 0); n.link(ramp, 0, b, 'Base Color'); out = n.new('ShaderNodeOutputMaterial'); n.link(b, 0, out, 0)
    bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, -.004)); bpy.context.object.data.materials.append(grout)
    def stone_mat(i):
        m = bpy.data.materials.new(f'st{i}'); n = NT(m); b = n.new('ShaderNodeBsdfPrincipled'); b.inputs['Roughness'].default_value = .78
        tc = n.new('ShaderNodeTexCoord'); nz = n.new('ShaderNodeTexNoise'); nz.noise_dimensions = '4D'; nz.inputs['Scale'].default_value = 90; nz.inputs['Detail'].default_value = 8
        [sk for sk in nz.inputs if sk.name == 'W'][0].default_value = i * 3.1; n.link(tc, 'Object', nz, 0)
        sp = n.new('ShaderNodeTexVoronoi'); sp.inputs['Scale'].default_value = 400; n.link(tc, 'Object', sp, 0)
        r1 = n.new('ShaderNodeMapRange'); r1.inputs[3].default_value = .8; r1.inputs[4].default_value = .97; n.link(nz, 0, r1, 0)
        r2 = n.new('ShaderNodeMapRange'); r2.inputs[1].default_value = 0; r2.inputs[2].default_value = .12; r2.inputs[3].default_value = .86; r2.inputs[4].default_value = 1; n.link(sp, 0, r2, 0)
        mul = n.math('MULTIPLY', r1, r2); k = rnd.uniform(.93, 1.0); mul2 = n.math('MULTIPLY', mul, bv=k)
        n.link(mul2, 0, b, 'Base Color'); out = n.new('ShaderNodeOutputMaterial'); n.link(b, 0, out, 0); return m
    mats = [stone_mat(i) for i in range(6)]
    masks = []
    for i in range(N):
        for j in range(N):
            x = -.5 + (i + .5) * cell; y = -.5 + (j + .5) * cell
            bpy.ops.mesh.primitive_cube_add(size=1, location=(x + rnd.uniform(-.0015, .0015), y + rnd.uniform(-.0015, .0015), -.004 + .003))
            o = bpy.context.object; o.scale = (cell - gap - rnd.uniform(0, .002), cell - gap - rnd.uniform(0, .002), .012)
            o.rotation_euler = (rnd.uniform(-.012, .012), rnd.uniform(-.012, .012), rnd.uniform(-.01, .01)); o.location.z = rnd.uniform(-.0012, .0006)
            bpy.ops.object.transform_apply(scale=True)
            bv = o.modifiers.new('bv', 'BEVEL'); bv.width = .0045; bv.segments = 4; bv.limit_method = 'NONE'
            o.data.materials.append(mats[rnd.randrange(6)]); o.pass_index = 1 + (i + j) % 2
            o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    render(sc, f'{OUT}/pavers_col.png'); height_pass(sc, f'{OUT}/pavers_h.png', -.01, .004)
    # mask: red = tile A, green = tile B, black = grout
    m = bpy.data.materials.new('mask'); n = NT(m); oi = n.new('ShaderNodeObjectInfo')
    a = n.new('ShaderNodeMath', operation='COMPARE'); a.inputs[1].default_value = 1; a.inputs[2].default_value = .1; n.link(oi, 'Object Index', a, 0)
    bb = n.new('ShaderNodeMath', operation='COMPARE'); bb.inputs[1].default_value = 2; bb.inputs[2].default_value = .1; n.link(oi, 'Object Index', bb, 0)
    cm = n.new('ShaderNodeCombineColor'); n.link(a, 0, cm, 0); n.link(bb, 0, cm, 1); emission_out(n, cm.outputs[0])
    sc.view_layers[0].material_override = m; sc.cycles.samples = 4; w = sc.world; sc.world = None; render(sc, f'{OUT}/pavers_mask.png'); sc.view_layers[0].material_override = None; sc.world = w

# ---------------------------------------------------------------- procedural flats (sand, asphalt, water): 4D noise on a torus, so they tile
def proc_flat(name, build, res=1024):
    sc = reset(res, 16); top_cam(sc)
    m = bpy.data.materials.new(name); n = NT(m); tc = n.new('ShaderNodeTexCoord')
    col, hgt = build(n, tc.outputs['UV'])
    emission_out(n, col); flat_plane(sc, m); render(sc, f'{OUT}/{name}_col.png')
    m2 = bpy.data.materials.new(name + 'h'); n2 = NT(m2); tc2 = n2.new('ShaderNodeTexCoord'); _, h2 = build(n2, tc2.outputs['UV'])
    emission_out(n2, h2); bpy.context.scene.objects['Plane'].data.materials[0] = m2
    render(sc, f'{OUT}/{name}_h.png', '16')

def noise4(n, uv, radius, detail=4, rough=.55, kind='ShaderNodeTexNoise'):
    v, w = seamless4d(n, uv, radius); nz = n.new(kind)
    if kind == 'ShaderNodeTexVoronoi': nz.voronoi_dimensions = '4D'
    else:
        nz.noise_dimensions = '4D'; nz.inputs['Detail'].default_value = detail; nz.inputs['Roughness'].default_value = rough
    nz.inputs['Scale'].default_value = 1; n.t.links.new(v, nz.inputs['Vector']); n.t.links.new(w, nz.inputs['W']); return nz

def mixc(n, fac, a, b):
    mx = n.new('ShaderNodeMix', data_type='RGBA'); mx.inputs['A'].default_value = (*a, 1); mx.inputs['B'].default_value = (*b, 1)
    n.t.links.new(fac if not hasattr(fac, 'outputs') else fac.outputs[0], mx.inputs['Factor']); return mx

def sand(n, uv):
    sep = n.new('ShaderNodeSeparateXYZ'); n.t.links.new(uv, sep.inputs[0])
    warp = noise4(n, uv, .9, 3)
    ph = n.math('ADD', n.math('MULTIPLY', sep.outputs[1], bv=2 * math.pi * 9), n.math('MULTIPLY', warp, bv=7))
    rip = n.math('MULTIPLY', n.math('ADD', n.math('SINE', ph), bv=1), bv=.5)
    grain = noise4(n, uv, 60, 2, .8); speck = noise4(n, uv, 25, 0, kind='ShaderNodeTexVoronoi')
    big = noise4(n, uv, 2.2, 4)
    f = n.math('ADD', n.math('MULTIPLY', grain, bv=.7), n.math('MULTIPLY', rip, bv=.12)); f = n.math('ADD', f, n.math('MULTIPLY', big, bv=.35))
    c = mixc(n, n.new('ShaderNodeMapRange'), hexlin('#c9a873'), hexlin('#efd9ab'))
    mr = c.inputs['Factor'].links[0].from_node; n.t.links.new(f.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .35; mr.inputs[2].default_value = 1.0
    dots = n.math('LESS_THAN', speck.outputs['Distance'], bv=.07)
    c2 = n.new('ShaderNodeMix', data_type='RGBA'); n.t.links.new(dots.outputs[0], c2.inputs['Factor']); n.t.links.new(c.outputs['Result'], c2.inputs['A']); c2.inputs['B'].default_value = (*hexlin('#8a7a66'), 1)
    h = n.math('ADD', n.math('MULTIPLY', rip, bv=.6), n.math('MULTIPLY', grain, bv=.4))
    return c2.outputs['Result'], h.outputs[0]

def asphalt(n, uv):
    vo = noise4(n, uv, 26, kind='ShaderNodeTexVoronoi'); gr = noise4(n, uv, 90, 2, .7); big = noise4(n, uv, 2.5, 5)
    chip = n.new('ShaderNodeMapRange'); n.t.links.new(vo.outputs['Distance'], chip.inputs[0]); chip.inputs[1].default_value = .1; chip.inputs[2].default_value = .45
    f = n.math('ADD', n.math('MULTIPLY', chip, bv=.55), n.math('MULTIPLY', gr, bv=.3)); f = n.math('ADD', f, n.math('MULTIPLY', big, bv=.3))
    c = mixc(n, f, hexlin('#2b2b2e'), hexlin('#7d7b78'))
    return c.outputs['Result'], chip.outputs[0]

def water(n, uv):
    a = noise4(n, uv, 1.6, 3, .5); b = noise4(n, uv, 4.5, 3, .5); c = noise4(n, uv, 11, 2, .5)
    h = n.math('ADD', n.math('ADD', n.math('MULTIPLY', a, bv=.55), n.math('MULTIPLY', b, bv=.3)), n.math('MULTIPLY', c, bv=.15))
    return h.outputs[0], h.outputs[0]

if want('sand'): proc_flat('sand', sand)
if want('asphalt'): proc_flat('asphalt', asphalt)
if want('water'): proc_flat('water', water, 512)

# ---------------------------------------------------------------- kitty fur detail: thousands of fine hairs lying downward, rendered from above
if want('fur'):
    sc = reset(512, 32); top_cam(sc); world(sc, (1, 1, 1), .35); sun(sc, (0.55, -0.25, 0.3), 1.2, .3)
    bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, -.003)); under = bpy.data.materials.new('u'); nn = NT(under); bb = nn.new('ShaderNodeBsdfPrincipled'); bb.inputs['Base Color'].default_value = (.32, .32, .32, 1); o2 = nn.new('ShaderNodeOutputMaterial'); nn.link(bb, 0, o2, 0); bpy.context.object.data.materials.append(under)
    rnd = random.Random(3); V, F, C = [], [], []
    for i in range(16000):
        x, y = rnd.uniform(-.5, .5), rnd.uniform(-.5, .5); L = rnd.uniform(.06, .12); W = rnd.uniform(.0012, .0022)
        ang = -math.pi / 2 + rnd.gauss(0, .16); dx, dy = math.cos(ang), math.sin(ang); px, py = -dy, dx; z0 = rnd.uniform(0, .004)
        k = rnd.uniform(.72, 1.0); curl = rnd.gauss(0, .25)
        for (cx, cy) in wrap_copies(x, y, .14):
            s = len(V)
            for t in (0, .33, .66, 1):
                a2 = ang + curl * t; ex, ey = math.cos(a2) * L * t, math.sin(a2) * L * t; w = W * (1 - .8 * t)
                V += [(cx + ex - px * w, cy + ey - py * w, z0 + .004 * t), (cx + ex + px * w, cy + ey + py * w, z0 + .004 * t)]
                C += [(k * (.75 + .25 * t),) * 3] * 2
            F += [(s, s + 1, s + 3, s + 2), (s + 2, s + 3, s + 5, s + 4), (s + 4, s + 5, s + 7, s + 6)]
    mesh_obj(sc, 'hairs', V, F, C, attr_mat('hair', .45, .5))
    render(sc, f'{OUT}/fur_col.png')

# ---------------------------------------------------------------- kitty iris: radial fibres, a darker limbal ring and a bright collarette
if want('iris'):
    sc = reset(512, 16); top_cam(sc)
    m = bpy.data.materials.new('iris'); n = NT(m); tc = n.new('ShaderNodeTexCoord'); sep = n.new('ShaderNodeSeparateXYZ'); n.link(tc, 'UV', sep, 0)
    x = n.math('SUBTRACT', sep.outputs[0], bv=.5); y = n.math('SUBTRACT', sep.outputs[1], bv=.5)
    r = n.math('MULTIPLY', n.math('SQRT', n.math('ADD', n.math('MULTIPLY', x, x), n.math('MULTIPLY', y, y))), bv=2)
    a = n.math('ARCTAN2', y, x)
    def ring_noise(R1, R2, det):
        comb = n.new('ShaderNodeCombineXYZ'); n.link(n.math('MULTIPLY', n.math('COSINE', a), bv=R1), 0, comb, 0); n.link(n.math('MULTIPLY', n.math('SINE', a), bv=R1), 0, comb, 1); n.link(n.math('MULTIPLY', r, bv=R2), 0, comb, 2)
        nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1; nz.inputs['Detail'].default_value = det; n.link(comb, 0, nz, 0); return nz
    fib = ring_noise(28, 2.5, 6); fib2 = ring_noise(9, 6, 3)
    def sstep(src, e0, e1):
        mr = n.new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); n.t.links.new(src.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = e0; mr.inputs[2].default_value = e1; return mr
    v = n.math('ADD', n.math('MULTIPLY', fib, bv=.7), n.math('MULTIPLY', fib2, bv=.35))
    v = n.math('MULTIPLY', v, bv=1.15)
    coll = n.math('MULTIPLY', n.math('SUBTRACT', sstep(r, .3, .42), sstep(r, .5, .62)), bv=.25)  # bright collarette ring
    v = n.math('ADD', v, coll)
    limb = n.math('SUBTRACT', n.math('ADD', v, bv=0), n.math('MULTIPLY', sstep(r, .74, .97), bv=.55))
    inner = n.math('SUBTRACT', limb, n.math('MULTIPLY', sstep(r, .34, .18), bv=.15))
    out = n.math('MAXIMUM', inner, bv=0)
    emission_out(n, out.outputs[0]); flat_plane(sc, m); render(sc, f'{OUT}/iris_col.png')
print('TEXTURES DONE')
