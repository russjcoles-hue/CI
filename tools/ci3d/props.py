"""Board pieces for the CI Game, rendered in Blender: dice faces, banknotes, a coin, note bundles, the tile bevel and
the dice tray. Run with Blender's Python: props.py [dice|notes|tile|tray]"""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.environ.get("CI3D_WORK", _os.path.join(HERE, "work"))   # renders and caches (not kept in git)
GAME = _os.path.normpath(_os.path.join(HERE, "..", ".."))
import sys, os, time
sys.path.insert(0, HERE)
import numpy as np
import bpy, addon_utils
from mathutils import Vector
from sdf import *
import stage

OUT = _os.path.join(WORK, "props")
os.makedirs(OUT, exist_ok=True)


def studio(w, h, ortho, cam_loc=(0, -20, 0), cam_rot=(np.pi / 2, 0, 0), lens=None):
    stage.reset()
    sc = bpy.context.scene
    sc.render.resolution_x = w
    sc.render.resolution_y = h
    sc.render.use_border = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    cam = sc.camera
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.type = "PERSP"
        cam.data.lens = lens or 80
    cam.location = cam_loc
    cam.rotation_euler = cam_rot
    return sc


def mesh_obj(name, fn, box, mat, step=0.01):
    r = mesh(fn, box[0], box[1], step)
    o = stage.add_mesh(name, r, mat)
    o.hide_render = False
    return o


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


# ---------------------------------------------------------------- dice

PIPS = {1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8]}


def dice():
    cells = [(-0.52, 0.52), (0, 0.52), (0.52, 0.52), (-0.52, 0), (0, 0), (0.52, 0), (-0.52, -0.52), (0, -0.52), (0.52, -0.52)]
    for n in range(0, 7):
        sc = studio(256, 256, 2.0, cam_loc=(0, -20, 0))
        ivory = stage.material("ivory", colour=(0.97, 0.95, 0.90), rough=0.3, coat=0.55, sss=0.12)
        ink = stage.material("pip", colour=(0.05, 0.06, 0.13), rough=0.35, coat=0.6)
        red = stage.material("red", colour=(0.62, 0.03, 0.05), rough=0.35, coat=0.6)
        big = n == 1
        R = 0.3 if big else 0.2
        pts = [cells[k] for k in PIPS.get(n, [])]
        def die(p):
            d = roundbox(p, (0, 0, 0), (1.0, 1.0, 1.0), 0.2)
            for x, z in pts:
                d = smax(d, -sphere(p, (x, -1.0 - R * 0.55, z), R * 1.05), 0.025)
            return d
        mesh_obj("die", die, ((-1.1, -1.1, -1.1), (1.1, 1.1, 1.1)), ivory, 0.01)
        if pts:
            def pips(p):
                d = None
                for x, z in pts:
                    c = (x, -1.0 - R * 0.55, z)
                    s = smax(sphere(p, c, R * 1.12), -sphere(p, c, R * 0.98), 0.0)   # a lining in the dimple
                    s = np.maximum(s, -(p.y + 0.985))                                  # kept just under the face
                    d = s if d is None else np.minimum(d, s)
                return d
            mesh_obj("pips", pips, ((-1.1, -1.05, -1.1), (1.1, -0.6, 1.1)), red if big else ink, 0.006)
        render(f"{OUT}/die{n}.png")


# ---------------------------------------------------------------- money

NOTES = {"green": (0.04, 0.36, 0.14), "purple": (0.24, 0.12, 0.62), "orange": (0.85, 0.27, 0.05), "red": (0.66, 0.06, 0.04)}


def note_fn(bend=0.12):
    def fn(p):
        # a bank note: thin, curled a little towards the camera, with a raised frame, a medallion on the left and
        # a few printed bars on the right
        y = p.y + bend * (1 - (p.x / 2.4) ** 2)
        q = P(p.x, y, p.z)
        d = roundbox(q, (0, 0, 0), (2.4, 0.02, 1.2), 0.012)
        face = np.abs(q.y + 0.02) - 0.018
        frame = np.maximum(np.abs(roundbox(q, (0, 0, 0), (2.16, 0.05, 0.96), 0.12)) - 0.035, face)
        med = np.maximum(np.abs(np.sqrt((q.x + 1.15) ** 2 + q.z ** 2) - 0.56) - 0.03, face)
        dot = np.maximum(np.sqrt((q.x + 1.15) ** 2 + q.z ** 2) - 0.42, face)
        bars = None
        for i, (z, w) in enumerate([(0.42, 0.9), (0.14, 0.7), (-0.14, 0.9), (-0.42, 0.5)]):
            b = np.maximum(roundbox(q, (0.55 + w / 2 - 0.45, 0, z), (w / 2, 0.06, 0.07), 0.06), face)
            bars = b if bars is None else np.minimum(bars, b)
        d = smin(d, frame, 0.008)
        d = smin(d, med, 0.008)
        d = smin(d, bars, 0.008)
        d = smax(d, -np.maximum(dot, -(q.y + 0.005)), 0.006)   # a shallow dish inside the medallion
        return d
    return fn


def notes():
    for name, col in NOTES.items():
        sc = studio(480, 240, 5.2, cam_loc=(0, -20, 0))
        paper = stage.material("paper", colour=col, rough=0.62, coat=0.08, spec=0.35)
        mesh_obj("note", note_fn(), ((-2.5, -0.3, -1.4), (2.5, 0.2, 1.4)), paper, 0.01)
        render(f"{OUT}/note_{name}.png")
    # a coin, face on
    sc = studio(160, 160, 2.3, cam_loc=(0, -20, 0))
    gold = stage.material("gold", colour=(1.0, 0.62, 0.12), metallic=0.85, rough=0.3, coat=0.3)
    def coin(p):
        d = cylinder(p, (0, 0, 0), 1.0, 0.1, 0.05, "y")
        d = smax(d, -cylinder(p, (0, -0.12, 0), 0.8, 0.04, 0.02, "y"), 0.02)
        d = smin(d, cylinder(p, (0, -0.06, 0), 0.5, 0.04, 0.03, "y"), 0.01)
        return d
    mesh_obj("coin", coin, ((-1.1, -0.2, -1.1), (1.1, 0.2, 1.1)), gold, 0.01)
    render(f"{OUT}/coin.png")
    # a wad of notes (for the cash chips) and a banded bundle (for the pot), at a gentle angle
    for kind in ("wad", "bundle"):
        sc = studio(300, 200, 6.2, cam_loc=(0, -9.75, 13.9), cam_rot=(np.radians(35), 0, 0))
        objs = []
        stack = [("green", 0.0, -0.1, 0), ("purple", 0.25, 0.08, 9), ("green", -0.2, 0.24, -6)] if kind == "wad" else [("green", 0, i * 0.07, 0) for i in range(6)]
        for i, (c, dx, dz, rot) in enumerate(stack):
            m = stage.material(f"p{i}", colour=NOTES[c], rough=0.62, coat=0.08, spec=0.35)
            fn = note_fn(0.0)
            def placed(p, fn=fn, dx=dx, dz=dz, rot=rot):
                q = p.rot((dx, 0, 0), rz=rot)
                q = P(q.x - F(dx), F(dz) - q.z, q.y)      # lie flat, printed side up
                return fn(q)
            objs.append(mesh_obj(f"n{i}", placed, ((-2.8, -1.6, -0.3), (2.8, 1.6, 0.8)), m, 0.016))
        if kind == "bundle":
            band = stage.material("band", colour=(1.0, 0.82, 0.25), rough=0.4, coat=0.2)
            mesh_obj("band", lambda p: np.maximum(np.abs(roundbox(p, (0, 0, 0.18), (0.42, 1.27, 0.3), 0.05)) - 0.02, np.abs(p.x) - 0.4),
                     ((-0.6, -1.5, -0.3), (0.6, 1.5, 0.7)), band, 0.01)
        render(f"{OUT}/{kind}.png")


# ---------------------------------------------------------------- tile bevel and the dice tray

def tile():
    sc = studio(240, 240, 2.2, cam_loc=(0, -20, 0))
    white = stage.material("tile", colour=(0.8, 0.8, 0.8), rough=0.35, coat=0.4)
    mesh_obj("tile", lambda p: roundbox(p, (0, 0, 0), (1.0, 0.12, 1.0), 0.11), ((-1.1, -0.3, -1.1), (1.1, 0.3, 1.1)), white, 0.008)
    render(f"{OUT}/tile_raw.png")


def tray():
    sc = studio(1024, 640, 6.6, cam_loc=(0, -20, 0))
    # wood with a grain, and green baize with a little fuzz
    wood = stage.material("wood", colour=(0.42, 0.24, 0.12), rough=0.35, coat=0.5)
    nt = wood.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    wave = nt.nodes.new("ShaderNodeTexWave"); wave.inputs["Scale"].default_value = 1.4; wave.inputs["Distortion"].default_value = 2.5; wave.inputs["Detail"].default_value = 4.0; wave.bands_direction = "Y"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.10, 0.04, 0.015, 1); ramp.color_ramp.elements[1].color = (0.26, 0.11, 0.04, 1)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"]); nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    felt = stage.material("felt", colour=(0.02, 0.2, 0.07), rough=0.95, coat=0.0, spec=0.1)
    nt2 = felt.node_tree
    noise = nt2.nodes.new("ShaderNodeTexNoise"); noise.inputs["Scale"].default_value = 180.0
    bump = nt2.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.25
    nt2.links.new(noise.outputs["Fac"], bump.inputs["Height"]); nt2.links.new(bump.outputs["Normal"], nt2.nodes["Principled BSDF"].inputs["Normal"])
    W2, H2 = 3.2, 2.0
    def frame(p):
        outer = roundbox(p, (0, 0, 0), (W2, 0.3, H2), 0.42)
        inner = roundbox(p, (0, -0.6, 0), (W2 - 0.32, 0.62, H2 - 0.32), 0.3)
        return smax(outer, -inner, 0.06)
    mesh_obj("frame", frame, ((-W2 - 0.1, -0.4, -H2 - 0.1), (W2 + 0.1, 0.4, H2 + 0.1)), wood, 0.012)
    mesh_obj("felt", lambda p: roundbox(p, (0, -0.03, 0), (W2 - 0.3, 0.04, H2 - 0.3), 0.03), ((-W2, -0.2, -H2), (W2, 0.1, H2)), felt, 0.012)
    render(f"{OUT}/tray.png")


if __name__ == "__main__":
    for j in sys.argv[1:]:
        t = time.time()
        {"dice": dice, "notes": notes, "tile": tile, "tray": tray}[j]()
        print(f"== {j} {time.time() - t:.0f}s", flush=True)
