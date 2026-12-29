# The burning rock of a shooting star: lumpy, chipped, rough dark crust with glowing cracks, worn round in front (+z = the way it flies).
import sys
from mathutils import noise
A0 = sys.argv[sys.argv.index('--') + 1:]
src = open('/home/user/escape-room/tools/blender/vehicles.py').read().split("if __name__ == '__main__':")[0]; exec(compile(src, 'vehicles.py', 'exec'))
def meteor():
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1); R = random.Random(4); pits = []
    for i in range(16): d = Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))).normalized(); pits.append((d, R.uniform(.16, .36)))
    for v in bm.verts:
        d = v.co.normalized(); r = 1 + .3 * noise.noise(d * 1.3 + Vector((3, 1, 7))) + .13 * noise.noise(d * 3.1) + .035 * noise.noise(d * 8)
        c = noise.voronoi(d * 1.7, distance_metric='DISTANCE')[0]; r -= .16 * max(0, .5 - c[0]) * .8                 # flat chipped faces
        for q, w in pits:
            a = (d - q).length
            if a < w: r -= .1 * w / .3 * (1 - (a / w) ** 2) ** 1.0
            elif a < w * 1.3: r += .022 * math.sin((a - w) / (w * .3) * math.pi)
        front = max(0, -d.y); r -= .1 * front ** 2; v.co = Vector((d.x * .84, d.y * 1.12, d.z * .8)) * r            # Blender -y is the game's +z (forward)
    o = obj(bm, 'rock', 'tyre'); K = []
    for p in o.data.polygons:
        d = p.center.normalized(); q = d * 2.2 + Vector((5, 2, 1)) + noise.noise_vector(d * 4) * .18; f = noise.voronoi(q, distance_metric='DISTANCE')[0]; crack = f[1] - f[0]; hot = -d.y
        K.append(SLOTS.index('white' if hot > .86 else 'lamp' if crack < .035 + .1 * max(0, hot) or hot > .7 else 'tail' if crack < .075 + .16 * max(0, hot) else 'dark' if noise.noise(d * 5) > .12 else 'tyre'))
    FACES[o.name] = K; finish('meteor', {'body': 2600}, half=False, ground=False, aod=.5)
reset(); meteor(); open(A0[0], 'w').write('export const VEH = ' + json.dumps(OUTJ, separators=(',', ':')) + ';\n'); print('ALLDONE')
