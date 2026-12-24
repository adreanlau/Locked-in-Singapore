# The cinema hall seen from the projection booth, as a wrap-around picture for the booth's windows (src/views.js).
#   blender -b -P tools/blender/cinema.py -- film.png out.png width samples
import bpy, math, sys
film, out, W, S = sys.argv[sys.argv.index('--') + 1:]; W, S = int(W), int(S)
SPAN, UP, DOWN = 240, .8, -.62
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(name, col, rough=.7, emit=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; c = tuple(((int(col[i:i+2], 16) / 255) ** 2.2) for i in (1, 3, 5)) + (1,)
    b.inputs['Base Color'].default_value = c; b.inputs['Roughness'].default_value = rough
    if emit: b.inputs['Emission Color'].default_value = c; b.inputs['Emission Strength'].default_value = emit
    return m
def add(o, m, smooth=True, bevel=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 4
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def box(x, y, z, w, d, h, m, bevel=0, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, scale=True); o.rotation_euler.x = rot; return add(o, m, bool(bevel), bevel)
wall, dark, red, red2, gold, pink, lilac = mat('w', '#8a4a78'), mat('d', '#4a2a4c', .9), mat('r', '#ff6f9f', .8), mat('r2', '#f0558a', .8), mat('g', '#ffcf6a', .3, .25), mat('p', '#ffb3d0', .8), mat('l', '#b79af0', .8)
warm, exitm = mat('lamp', '#ffd9a0', .5, 9), mat('exit', '#63ffa6', .5, 5)
# hall: camera at the origin (the booth window), screen 26 m ahead (+y), floor sloping down to it
box(0, 13, 7.6, 30, 34, .3, dark); box(0, 27.4, 1, 30, .3, 14, wall)
for s in (-1, 1):
    box(s * 14.6, 12, 1, .3, 34, 14, wall)
    for i in range(6):
        y = 1 + i * 4.6; box(s * 14.3, y, 1.6, .3, 2.6, 7, lilac if i % 2 else pink, .12)       # padded wall panels
        bpy.ops.mesh.primitive_uv_sphere_add(radius=.34, location=(s * 13.9, y + 2.3, 2.4)); add(bpy.context.object, warm)
    box(s * 13.9, 22.5, -.4, .3, 1.8, .7, exitm, .08)
floor = box(0, 13, -6.0, 30, 34, .3, dark, rot=-.13)
# the screen with a gold frame, and swagged curtains
im = bpy.data.images.load(film); sm = bpy.data.materials.new('screen'); sm.use_nodes = True; nt = sm.node_tree; nt.nodes.clear(); t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; e = nt.nodes.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.5; o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(t.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 27, .6), rotation=(math.pi / 2, 0, 0)); p = bpy.context.object; p.scale = (18, 9.4, 1); p.data.materials.append(sm)
for x, z, w, h in ((0, 5.5, 18.8, .4), (0, -4.3, 18.8, .4), (-9.2, .6, .4, 10), (9.2, .6, .4, 10)): box(x, 26.95, z, w, .3, h, gold, .1)
def curtain(x0, x1, z0, z1, y, m, folds, amp=.28):
    n, v, f = folds * 10, [], []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; yy = y - abs(math.sin(i / n * folds * math.pi)) * amp * 2; v += [(x, yy, z0), (x, yy, z1)]
    for i in range(n): f.append((i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1))
    me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); ob = bpy.data.objects.new('c', me); sc.collection.objects.link(ob); add(ob, m)
for s in (-1, 1): curtain(s * 9.4, s * 14.4, -5, 7.4, 26.8, red, 9)
for i in range(6): # scalloped pelmet over the screen
    x = -12 + i * 4.8; bpy.ops.mesh.primitive_cylinder_add(radius=2.45, depth=.5, location=(x, 26.3, 7.2), rotation=(math.pi / 2, 0, 0), vertices=48); o = bpy.context.object; o.scale.y = .62; add(o, red2)
    bpy.ops.mesh.primitive_torus_add(major_radius=2.45, minor_radius=.09, location=(x, 26.0, 7.2), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale.y = .62; add(o, gold)
# rows of kitty-eared seats with kitties watching (each kind built once, then copied)
import random; random.seed(4)
def proto(build, m):
    before = set(bpy.data.objects); build(m); objs = [o for o in bpy.data.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.hide_render = True; return o
def put(o, x, y, z): c = o.copy(); c.hide_render = False; c.location = (x, y, z); sc.collection.objects.link(c)
def seat(m):
    box(0, 0, .55, 1.0, .28, 1.1, m, .13); box(0, .45, .2, 1.0, .8, .3, m, .1)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_cone_add(radius1=.2, radius2=.03, depth=.36, location=(s * .3, 0, 1.2), vertices=20); add(bpy.context.object, m)
        box(s * .56, .35, .35, .12, .8, .5, dark, .05)
def kitty(m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.42, location=(0, 0, 0), segments=32, ring_count=20); add(bpy.context.object, m)
    for s in (-1, 1): bpy.ops.mesh.primitive_cone_add(radius1=.17, radius2=.02, depth=.32, location=(s * .24, 0, .42), rotation=(0, s * .35, 0), vertices=20); add(bpy.context.object, m)
def bulb(m): bpy.ops.mesh.primitive_uv_sphere_add(radius=.07, segments=10, ring_count=6); add(bpy.context.object, m)
seats = [proto(seat, red), proto(seat, red2)]; star = proto(bulb, warm)
kit = [proto(kitty, mat('k%d' % i, c, .9)) for i, c in enumerate(['#fff3e0', '#ffcf9a', '#c9c2d8', '#8d86a0', '#ffd9e8'])]
for row in range(8):
    y = 5.2 + row * 2.2; z = -3.9 - row * .27
    for i in range(-9, 10):
        if abs(i) == 4: continue
        put(seats[row % 2], i * 1.25, y, z)
        if random.random() < .3: put(random.choice(kit), i * 1.25, y + .25, z + 1.35)
# star lights on the ceiling, and aisle lights
for i in range(60): put(star, random.uniform(-13, 13), random.uniform(1, 26), 7.4)
for row in range(8):
    for q in (-1, 1): put(star, q * 5, 5 + row * 2.2, -4.15 - row * .27)
def light(kind, loc, e, size, col, rot=(0, 0, 0)):
    bpy.ops.object.light_add(type=kind, location=loc, rotation=rot); l = bpy.context.object.data; l.energy = e; l.color = col
    if kind == 'AREA': l.size = size
light('AREA', (0, 12, 7.2), 380, 18, (1, .82, .92)); light('AREA', (0, 1, 5), 160, 8, (1, .85, .75), (.6, 0, 0))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.05, .03, .06, 1)
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
sc.render.engine = 'CYCLES'; cam.type = 'PANO'; c = cam.cycles if hasattr(cam, 'cycles') and hasattr(cam.cycles, 'panorama_type') else cam
c.panorama_type = 'EQUIRECTANGULAR'; c.latitude_min = -math.atan(-DOWN); c.latitude_max = math.atan(UP); c.longitude_min = -math.radians(SPAN / 2); c.longitude_max = math.radians(SPAN / 2)
sc.cycles.samples = S; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.device = 'CPU'
sc.render.resolution_x = W; sc.render.resolution_y = round(W * (UP - DOWN) / math.radians(SPAN)); sc.render.resolution_percentage = 100
sc.view_settings.view_transform = 'Standard'; sc.render.filepath = out; bpy.ops.render.render(write_still=True)
