# Renders real-sky light maps (Blender's physical Nishita sky) as small panoramas.
# The game uses them for reflections and soft sky light on every shiny or rough surface.
# Run: blender -b --factory-startup -P tools/blender/skies.py -- art/raw
import bpy, math, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from common import *
OUT = outdir()
SKIES = {  # name: sun elevation (deg), sun rotation (deg), air, dust, ozone, exposure, sun size
    'day': (48, 120, 1.0, 1.2, 1.0, -3.2, 1.5),
    'sunset': (4, 250, 1.6, 3.0, 1.0, -0.6, 2.5),
    'night': (-4, 250, 1.0, 1.0, 1.0, 3.2, 2.0),
}
for name, (el, rot, air, dust, ozone, k, size) in SKIES.items():
    sc = reset(512, 16); sc.render.resolution_y = 256
    cd = bpy.data.cameras.new('cam'); cd.type = 'PANO'; cd.panorama_type = 'EQUIRECTANGULAR'
    cam = bpy.data.objects.new('cam', cd); cam.rotation_euler = (math.pi / 2, 0, -math.pi / 2); sc.collection.objects.link(cam); sc.camera = cam
    w = bpy.data.worlds.new('w'); sc.world = w; n = NT(w)
    sky = n.new('ShaderNodeTexSky', sky_type='NISHITA'); sky.sun_elevation = math.radians(el); sky.sun_rotation = math.radians(rot)
    sky.air_density = air; sky.dust_density = dust; sky.ozone_density = ozone; sky.sun_size = math.radians(size); sky.sun_intensity = .25
    bg = n.new('ShaderNodeBackground'); bg.inputs['Strength'].default_value = 1; sc.view_settings.exposure = k
    cam.location = (0, 0, 1.7)
    # a soft park-coloured ground under the horizon, lit by the same sky, so reflections from below are not black
    bpy.ops.mesh.primitive_plane_add(size=4000); gm = bpy.data.materials.new('g'); gn = NT(gm); gb = gn.new('ShaderNodeBsdfPrincipled')
    gb.inputs['Base Color'].default_value = (*hexlin('#6f7d5a'), 1); gb.inputs['Roughness'].default_value = 1; go = gn.new('ShaderNodeOutputMaterial'); gn.link(gb, 0, go, 0)
    bpy.context.object.data.materials.append(gm)
    n.link(sky, 0, bg, 0); out = n.new('ShaderNodeOutputWorld'); n.link(bg, 0, out, 0)
    sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{OUT}/sky_{name}.png'
    bpy.ops.render.render(write_still=True)
print('SKIES DONE')
