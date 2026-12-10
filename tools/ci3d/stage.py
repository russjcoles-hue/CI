"""Blender studio for the CI Game: an orthographic front view of a full standing character, in the game's own
200 x 320 drawing space (viewBox -6 -24 212 344). World units: 1 svg unit = 0.02."""
import os
import numpy as np
import bpy, addon_utils
from mathutils import Vector

S = 0.02
VB = (-6.0, -24.0, 212.0, 344.0)      # the full-figure viewBox
PX = float(os.environ.get("PX", "2.5"))  # pixels per svg unit
RX, RY = int(VB[2] * PX), int(VB[3] * PX)
SAMPLES = int(os.environ.get("SAMPLES", "32"))


def svg_to_world(x, y):
    return ((x - 100) * S, (160 - y) * S)


def world_to_svg(x, z):
    return (100 + x / S, 160 - z / S)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable("cycles", default_set=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = SAMPLES
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 3
    sc.cycles.transmission_bounces = 6
    sc.render.resolution_x = RX
    sc.render.resolution_y = RY
    sc.render.film_transparent = True
    sc.cycles.film_transparent_glass = True
    sc.cycles.film_transparent_roughness = 0.1
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "16"
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(VB[2], VB[3]) * S
    cx, cz = svg_to_world(VB[0] + VB[2] / 2, VB[1] + VB[3] / 2)
    cam.location = (cx, -40, cz)
    cam.rotation_euler = (np.pi / 2, 0, 0)
    cam.data.clip_end = 100
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.62, 0.68, 0.80, 1)
    bg.inputs["Strength"].default_value = 0.42
    def sun(name, direction, strength, colour, angle):
        l = bpy.data.objects.new(name, bpy.data.lights.new(name, "SUN"))
        l.data.energy = strength
        l.data.color = colour
        l.data.angle = np.radians(angle)
        d = Vector(direction).normalized()
        l.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(l)
    sun("key", (-0.55, -0.75, 0.62), 3.4, (1.0, 0.95, 0.88), 22)
    sun("fill", (0.85, -0.5, 0.05), 0.75, (0.80, 0.88, 1.0), 40)
    sun("rim", (0.55, 0.75, 0.45), 4.2, (1.0, 0.97, 0.92), 8)
    sun("rim2", (-0.7, 0.6, 0.2), 1.6, (0.85, 0.9, 1.0), 12)
    return sc


def material(name, rough=0.42, coat=0.25, sss=0.0, metallic=0.0, colour=(1, 1, 1), emission=None, glass=False, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*colour, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = 0.08
    if sss > 0:
        b.inputs["Subsurface Weight"].default_value = sss
        b.inputs["Subsurface Radius"].default_value = (1.0, 0.45, 0.3)
        b.inputs["Subsurface Scale"].default_value = 0.08
    if emission is not None:
        b.inputs["Emission Color"].default_value = (*emission[0], 1)
        b.inputs["Emission Strength"].default_value = emission[1]
    if glass:
        b.inputs["Transmission Weight"].default_value = 1.0
        b.inputs["Roughness"].default_value = 0.02
        b.inputs["IOR"].default_value = 1.25
        b.inputs["Coat Weight"].default_value = 0.0
    return m


def set_base(obj, rgb):
    for slot in obj.material_slots:
        slot.material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*rgb, 1)


def add_mesh(name, vf, mat):
    v, f = vf
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v))
    me.vertices.foreach_set("co", v.astype(np.float32).ravel())
    me.loops.add(len(f) * 3)
    me.loops.foreach_set("vertex_index", f.astype(np.int32).ravel())
    me.polygons.add(len(f))
    me.polygons.foreach_set("loop_start", np.arange(0, len(f) * 3, 3, dtype=np.int32))
    me.polygons.foreach_set("use_smooth", np.ones(len(f), dtype=bool))
    me.update(calc_edges=True)
    me.validate()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    o.hide_render = True
    return o


def set_border(show, catch):
    """Only render the part of the picture the objects (and their shadows) can cover."""
    sc = bpy.context.scene
    xs, zs = [], []
    for o in show:
        n = len(o.data.vertices)
        co = np.empty(n * 3, np.float32)
        o.data.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3)
        xs += [co[:, 0].min(), co[:, 0].max()]
        zs += [co[:, 2].min(), co[:, 2].max()]
    pad = 0.15 if catch else 0.05
    x0, x1 = min(xs) - pad, max(xs) + pad
    z0, z1 = min(zs) - (0.5 if catch else pad), max(zs) + pad
    vx0, vy0 = VB[0], VB[1]
    def fx(x): return ((100 + x / S) - vx0) / VB[2]
    def fy(z): return 1 - ((160 - z / S) - vy0) / VB[3]
    sc.render.use_border = True
    sc.render.use_crop_to_border = False
    sc.render.border_min_x = max(0, fx(x0)); sc.render.border_max_x = min(1, fx(x1))
    sc.render.border_min_y = max(0, fy(z0)); sc.render.border_max_y = min(1, fy(z1))


def render_to(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def render_layer(show, hold=(), catch=(), tint=True, out="x"):
    set_border(show, catch)
    for o in bpy.context.scene.objects:
        if o.type != "MESH":
            continue
        o.hide_render = not (o in show or o in hold or o in catch)
        o.is_holdout = o in hold
        o.is_shadow_catcher = o in catch
    if tint:
        keep = {}
        for o in show:
            for s in o.material_slots:
                keep[s.material.name] = tuple(s.material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value)[:3]
        for o in show:
            set_base(o, (1, 1, 1))
        render_to(out + "_W.exr")
        for o in show:
            set_base(o, (0, 0, 0))
        render_to(out + "_B.exr")
        for o in show:
            for s in o.material_slots:
                s.material.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*keep[s.material.name], 1)
    else:
        render_to(out + "_C.exr")
