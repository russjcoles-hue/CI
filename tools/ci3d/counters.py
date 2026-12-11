"""3D counters for the CI Game board: chunky toy pieces seen from above and to one side. Each counter has a body the
game tints to the team colour (rendered twice: plastic and metal) and fixed-colour details (tyres, glass, eyes).
Run with Blender's Python: counters.py [preview] [ids...]"""
import sys, os, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Vector
from sdf import *
import stage

WORK = os.environ.get("CI3D_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
RAW = os.path.join(WORK, "ctr_raw")
CACHE = os.path.join(WORK, "cache")
os.makedirs(RAW, exist_ok=True); os.makedirs(CACHE, exist_ok=True)

BLACK = (0.035, 0.035, 0.04); STEEL = (0.55, 0.57, 0.6); DARK = (0.12, 0.13, 0.15); GLASS = (0.05, 0.08, 0.12)
WHITE = (0.85, 0.86, 0.88); SILVER = (0.8, 0.82, 0.86); PINK = (0.9, 0.42, 0.5); WOOD = (0.45, 0.25, 0.1); GOLD = (1.0, 0.7, 0.2)


def rz(p, deg):
    return p.rot((0, 0, 0), rz=deg)


# ------------------------------------------------------------------ the counters
# each returns {"body": fn, "details": [(fn, colour, kind)]}, fitting inside x,y in [-0.62, 0.62], z in [0, 1.2]

def hardhat():
    def body(p):
        dome = ellipsoid(p, (0, 0, 0.1), (0.4, 0.45, 0.5))
        dome = smax(dome, -(p.z - 0.12), 0.02)
        brim = ellipsoid(p, (0, -0.07, 0.12), (0.54, 0.64, 0.055))
        brim = smax(brim, p.z - 0.15, 0.01)
        ridge = roundbox(p, (0, 0, 0.42), (0.06, 0.4, 0.2), 0.05)
        ridge = smax(ridge, ellipsoid(p, (0, 0, 0.1), (0.46, 0.5, 0.56)), 0.02)
        return smin(smin(dome, brim, 0.04), ridge, 0.03)
    def badge(p):
        q = p.rot((0, -0.38, 0.34), rx=-55)
        return cylinder(q, (0, -0.38, 0.34), 0.1, 0.018, 0.012, "y")
    return {"body": body, "details": [(badge, WHITE, "plastic")]}


def hivis():
    def vest(p):
        b = roundbox(p, (0, 0, 0.5), (0.34, 0.2, 0.42), 0.16)
        b = smin(b, ellipsoid(p, (0, 0, 0.86), (0.36, 0.2, 0.12)), 0.08)      # shoulders
        arm = lambda s: ellipsoid(p, (0.36 * s, 0, 0.7), (0.12, 0.3, 0.2))
        b = smax(b, -smin(arm(1), arm(-1), 0.01), 0.04)
        neck = ellipsoid(p, (0, -0.06, 0.98), (0.14, 0.24, 0.3))
        b = smax(b, -neck, 0.04)
        vee = roundbox(p.rot((0, -0.2, 0.9), ry=0), (0, -0.25, 0.86), (0.035, 0.1, 0.2), 0.03)
        b = smax(b, -vee, 0.02)
        return b
    def strips(p):
        shell = np.abs(vest(p)) - 0.016
        bands = np.minimum(np.abs(p.z - 0.3) - 0.045, np.abs(p.z - 0.5) - 0.045)
        straps = np.maximum(np.abs(np.abs(p.x) - 0.17) - 0.045, -(p.z - 0.5))
        return np.maximum(shell + 0.008, np.minimum(bands, straps))
    return {"body": vest, "details": [(strips, SILVER, "metal")]}


def hammer():
    def handle(p):
        h = capsule(p, (0, 0, 0.08), (0, 0, 0.92), 0.075)
        grip = capsule(p, (0, 0, 0.08), (0, 0, 0.5), 0.1)
        return smin(h, grip, 0.05)
    def head(p):
        body = roundbox(p, (0.02, 0, 1.0), (0.16, 0.1, 0.1), 0.04)
        face = cylinder(p, (0.24, 0, 1.0), 0.12, 0.1, 0.03, "x")
        claw_a = capsule(p, (-0.14, 0, 1.04), (-0.38, 0, 0.88), 0.055)
        claw = smax(claw_a, -(np.abs(p.y) - 0.012), 0.01)
        return smin(smin(body, face, 0.04), claw, 0.04)
    return {"body": handle, "details": [(head, STEEL, "metal")]}


def drill():
    def body(p):
        barrel = roundbox(p, (0.02, 0, 0.8), (0.3, 0.12, 0.15), 0.1)
        rear = sphere(p, (-0.24, 0, 0.82), 0.16)
        grip = capsule(p, (-0.08, 0, 0.66), (-0.16, 0, 0.24), 0.1)
        return smin(smin(barrel, rear, 0.06), grip, 0.06)
    def battery(p):
        return roundbox(p, (-0.12, 0, 0.12), (0.22, 0.16, 0.1), 0.05)
    def chuck(p):
        c = cylinder(p, (0.39, 0, 0.8), 0.085, 0.08, 0.02, "x")
        bit = cylinder(p, (0.6, 0, 0.8), 0.022, 0.16, 0.01, "x")
        trig = roundbox(p, (0.02, 0, 0.6), (0.05, 0.04, 0.06), 0.02)
        return np.minimum(np.minimum(c, bit), trig)
    return {"body": body, "details": [(battery, DARK, "plastic"), (chuck, STEEL, "metal")]}


def mixer():
    ax = np.array([0.62, 0.35, 0.7]); ax = ax / np.linalg.norm(ax)      # mouth up and to the right, tipped a little to the camera
    c0 = np.array([-0.06, 0.04, 0.6])
    def drum(p):
        a = c0 - ax * 0.36; b = c0 + ax * 0.04; c = c0 + ax * 0.4
        d = roundcone(p, tuple(a), tuple(b), 0.16, 0.33)
        d = smin(d, roundcone(p, tuple(b), tuple(c), 0.33, 0.17), 0.08)
        mouth = sphere(p, tuple(c0 + ax * 0.5), 0.17)
        return smax(d, -mouth, 0.03)
    def rings(p):   # the fins, shown as two raised bands round the drum, and the frame it sits in
        q = P(p.x - F(c0[0]), p.y - F(c0[1]), p.z - F(c0[2]))
        t = q.x * F(ax[0]) + q.y * F(ax[1]) + q.z * F(ax[2])
        band = np.minimum(np.abs(t + 0.12) - 0.03, np.abs(t - 0.18) - 0.03)
        fins = np.maximum(np.abs(drum(p) - 0.02) - 0.03, band)
        legs = np.minimum(capsule(p, (-0.1, 0.18, 0.4), (-0.34, 0.22, 0.13), 0.035), capsule(p, (-0.1, -0.18, 0.4), (-0.34, -0.22, 0.13), 0.035))
        stand = capsule(p, (-0.06, 0.0, 0.36), (0.26, 0.0, 0.04), 0.04)
        axle = capsule(p, (-0.34, -0.3, 0.13), (-0.34, 0.3, 0.13), 0.03)
        crank = torus(p, (0.02, -0.34, 0.42), 0.11, 0.022, "y")
        crank = np.minimum(crank, capsule(p, (0.02, -0.34, 0.42), (-0.04, -0.12, 0.5), 0.025))
        return np.minimum(np.minimum(fins, np.minimum(legs, stand)), np.minimum(axle, crank))
    def wheels(p):
        return np.minimum(cylinder(p, (-0.34, 0.31, 0.13), 0.13, 0.05, 0.03, "y"), cylinder(p, (-0.34, -0.31, 0.13), 0.13, 0.05, 0.03, "y"))
    return {"body": drum, "details": [(rings, DARK, "metal"), (wheels, BLACK, "rubber")]}


def wheel_set(p, xs, y, r, w=0.07):
    d = None
    for x in xs:
        for s in (1, -1):
            c = cylinder(p, (x, s * y, r), r, w, 0.03, "y")
            d = c if d is None else np.minimum(d, c)
    return d


def forklift():
    def body(p):
        chassis = roundbox(p, (-0.06, 0, 0.26), (0.36, 0.26, 0.13), 0.08)
        weight = roundbox(p, (-0.36, 0, 0.42), (0.12, 0.26, 0.2), 0.1)
        seat = roundbox(p, (-0.12, 0, 0.46), (0.1, 0.14, 0.08), 0.05)
        return smin(smin(chassis, weight, 0.06), seat, 0.04)
    def steel(p):
        posts = None
        for x in (-0.24, 0.12):
            for s in (1, -1):
                c = capsule(p, (x, s * 0.22, 0.36), (x, s * 0.22, 0.86), 0.025)
                posts = c if posts is None else np.minimum(posts, c)
        roof = roundbox(p, (-0.06, 0, 0.88), (0.22, 0.25, 0.025), 0.02)
        mast = np.minimum(roundbox(p, (0.34, 0.14, 0.58), (0.03, 0.03, 0.46), 0.01), roundbox(p, (0.34, -0.14, 0.58), (0.03, 0.03, 0.46), 0.01))
        carriage = roundbox(p, (0.38, 0, 0.26), (0.02, 0.2, 0.1), 0.01)
        forks = np.minimum(roundbox(p, (0.56, 0.12, 0.08), (0.2, 0.035, 0.012), 0.008), roundbox(p, (0.56, -0.12, 0.08), (0.2, 0.035, 0.012), 0.008))
        return np.minimum(np.minimum(np.minimum(posts, roof), np.minimum(mast, carriage)), forks)
    def tyres(p):
        return wheel_set(p, (-0.3, 0.2), 0.25, 0.12, 0.06)
    return {"body": body, "details": [(steel, DARK, "metal"), (tyres, BLACK, "rubber")]}


def digger():
    def body(p):
        cab = roundbox(p, (-0.12, 0, 0.42), (0.24, 0.24, 0.14), 0.08)
        top = roundbox(p, (-0.02, 0.08, 0.66), (0.12, 0.13, 0.13), 0.05)
        back = roundbox(p, (-0.34, 0, 0.44), (0.08, 0.24, 0.12), 0.08)
        boom = capsule(p, (0.06, -0.1, 0.48), (0.34, -0.1, 0.9), 0.06)
        stick = capsule(p, (0.34, -0.1, 0.9), (0.56, -0.1, 0.36), 0.05)
        return smin(smin(smin(cab, top, 0.04), back, 0.05), smin(boom, stick, 0.04), 0.04)
    def tracks(p):
        t = np.minimum(roundbox(p, (-0.08, 0.27, 0.11), (0.36, 0.09, 0.1), 0.09), roundbox(p, (-0.08, -0.27, 0.11), (0.36, 0.09, 0.1), 0.09))
        bucket = smax(roundbox(p.rot((0.56, -0.1, 0.26), ry=-25), (0.56, -0.1, 0.26), (0.1, 0.13, 0.1), 0.03), -sphere(p, (0.66, -0.1, 0.3), 0.13), 0.02)
        return np.minimum(t, bucket)
    def glass(p):   # the cab's windows: a band round the top box
        return np.maximum(roundbox(p, (-0.02, 0.08, 0.66), (0.125, 0.135, 0.135), 0.05) - 0.006, np.abs(p.z - 0.7) - 0.06)
    return {"body": body, "details": [(tracks, DARK, "rubber"), (glass, GLASS, "glass")]}


def lorry():
    def body(p):
        cab = roundbox(p, (0.38, 0, 0.36), (0.16, 0.25, 0.24), 0.08)
        box = roundbox(p, (-0.16, 0, 0.46), (0.4, 0.27, 0.3), 0.06)
        chassis = roundbox(p, (0.06, 0, 0.16), (0.52, 0.2, 0.05), 0.03)
        return smin(np.minimum(cab, box), chassis, 0.03)
    def glass(p):
        ws = roundbox(p, (0.5, 0, 0.46), (0.05, 0.2, 0.09), 0.04)
        side = roundbox(p, (0.4, 0, 0.47), (0.1, 0.255, 0.08), 0.03)
        return np.minimum(ws, side)
    def tyres(p):
        return wheel_set(p, (-0.38, -0.12, 0.38), 0.21, 0.11, 0.06)
    def grille(p):
        return np.minimum(roundbox(p, (0.54, 0, 0.22), (0.02, 0.2, 0.06), 0.02), roundbox(p, (0.53, 0, 0.12), (0.03, 0.25, 0.03), 0.02))
    return {"body": body, "details": [(glass, GLASS, "glass"), (tyres, BLACK, "rubber"), (grille, DARK, "metal")]}


def minivan():
    def shape(p):
        b = roundbox(p, (-0.04, 0, 0.42), (0.46, 0.27, 0.3), 0.17)
        nose = roundbox(p, (0.34, 0, 0.27), (0.2, 0.27, 0.14), 0.11)
        b = smax(b, (p.x - 0.3) * 0.9 + (p.z - 0.5), 0.14)            # sloped bonnet and windscreen
        return smin(b, nose, 0.1)
    def body(p):
        return shape(p)
    def glass(p):
        band = np.maximum(np.abs(p.z - 0.55) - 0.1, -(p.x + 0.4))
        return np.maximum(shape(p) - 0.008, np.maximum(band, -(shape(p) + 0.05)))
    def tyres(p):
        return wheel_set(p, (-0.3, 0.3), 0.22, 0.12, 0.06)
    def lights(p):
        return np.minimum(sphere(p, (0.52, 0.17, 0.3), 0.045), sphere(p, (0.52, -0.17, 0.3), 0.045))
    return {"body": body, "details": [(glass, GLASS, "glass"), (tyres, BLACK, "rubber"), (lights, (1.0, 0.92, 0.6), "plastic")]}


def eyes(p, pts, r):
    d = None
    for c in pts:
        s = sphere(p, c, r)
        d = s if d is None else np.minimum(d, s)
    return d


def dog():
    def body(p):
        torso = ellipsoid(p, (-0.04, 0, 0.36), (0.24, 0.2, 0.3))
        hips = ellipsoid(p, (-0.14, 0, 0.18), (0.26, 0.24, 0.18))
        head = sphere(p, (0.08, 0, 0.78), 0.2)
        snout = ellipsoid(p, (0.25, 0, 0.72), (0.13, 0.1, 0.09))
        ears = np.minimum(ellipsoid(p.rot((0.0, 0.17, 0.78), rx=20), (0.0, 0.19, 0.74), (0.08, 0.04, 0.16)), ellipsoid(p.rot((0.0, -0.17, 0.78), rx=-20), (0.0, -0.19, 0.74), (0.08, 0.04, 0.16)))
        legs = np.minimum(capsule(p, (0.1, 0.1, 0.4), (0.14, 0.11, 0.04), 0.06), capsule(p, (0.1, -0.1, 0.4), (0.14, -0.11, 0.04), 0.06))
        tail = capsule(p, (-0.36, 0, 0.18), (-0.5, 0, 0.42), 0.045)
        d = smin(torso, hips, 0.1); d = smin(d, head, 0.08); d = smin(d, snout, 0.05)
        return smin(smin(smin(d, ears, 0.02), legs, 0.05), tail, 0.04)
    def det(p):
        e = eyes(p, [(0.22, 0.09, 0.84), (0.22, -0.09, 0.84)], 0.032)
        nose = sphere(p, (0.38, 0, 0.75), 0.045)
        return np.minimum(e, nose)
    def collar(p):
        return torus(p.rot((0.06, 0, 0.6), ry=-18), (0.06, 0, 0.6), 0.155, 0.03, "z")
    return {"body": body, "details": [(det, BLACK, "plastic"), (collar, GOLD, "metal")]}


def cat():
    def body(p):
        torso = ellipsoid(p, (-0.08, 0, 0.3), (0.2, 0.19, 0.3))
        hips = ellipsoid(p, (-0.12, 0, 0.14), (0.24, 0.22, 0.14))
        head = ellipsoid(p, (0.06, 0, 0.74), (0.21, 0.24, 0.19))
        muzzle = ellipsoid(p, (0.22, 0, 0.69), (0.07, 0.1, 0.06))
        ear = lambda s: roundcone(p, (0.04, s * 0.13, 0.84), (0.02, s * 0.18, 1.04), 0.085, 0.012)
        paws = np.minimum(capsule(p, (0.08, 0.08, 0.34), (0.14, 0.08, 0.04), 0.05), capsule(p, (0.08, -0.08, 0.34), (0.14, -0.08, 0.04), 0.05))
        tail = smin(capsule(p, (-0.32, -0.08, 0.06), (-0.06, -0.3, 0.05), 0.05), capsule(p, (-0.06, -0.3, 0.05), (0.18, -0.24, 0.07), 0.05), 0.04)
        d = smin(torso, hips, 0.08); d = smin(d, head, 0.08); d = smin(d, muzzle, 0.04)
        return smin(smin(smin(d, np.minimum(ear(1), ear(-1)), 0.03), paws, 0.04), tail, 0.03)
    def det(p):
        return eyes(p, [(0.2, 0.1, 0.79), (0.2, -0.1, 0.79)], 0.045)
    def nose(p):
        whisk = None
        for s in (1, -1):
            for dz in (0.0, 0.035):
                w = capsule(p, (0.27, s * 0.06, 0.69 + dz), (0.3, s * 0.2, 0.7 + dz * 1.6), 0.006)
                whisk = w if whisk is None else np.minimum(whisk, w)
        return np.minimum(sphere(p, (0.28, 0, 0.71), 0.03), whisk)
    return {"body": body, "details": [(det, (0.28, 0.7, 0.32), "glass"), (nose, PINK, "plastic")]}


def rabbit():
    def body(p):
        torso = ellipsoid(p, (-0.08, 0, 0.26), (0.26, 0.22, 0.26))
        head = sphere(p, (0.1, 0, 0.58), 0.17)
        cheeks = ellipsoid(p, (0.18, 0, 0.53), (0.1, 0.13, 0.08))
        ear = lambda s: ellipsoid(p.rot((0.04, s * 0.07, 0.72), rx=s * 12, ry=-10), (0.02, s * 0.08, 0.94), (0.06, 0.04, 0.22))
        feet = np.minimum(ellipsoid(p, (0.1, 0.13, 0.04), (0.14, 0.06, 0.05)), ellipsoid(p, (0.1, -0.13, 0.04), (0.14, 0.06, 0.05)))
        tail = sphere(p, (-0.34, 0, 0.2), 0.08)
        d = smin(torso, head, 0.08); d = smin(d, cheeks, 0.05)
        return smin(smin(smin(d, np.minimum(ear(1), ear(-1)), 0.04), feet, 0.04), tail, 0.03)
    def det(p):
        return eyes(p, [(0.23, 0.09, 0.63), (0.23, -0.09, 0.63)], 0.03)
    def nose(p):
        return sphere(p, (0.27, 0, 0.55), 0.03)
    return {"body": body, "details": [(det, BLACK, "plastic"), (nose, PINK, "plastic")]}


COUNTERS = {"hardhat": hardhat, "hivis": hivis, "hammer": hammer, "drill": drill, "mixer": mixer, "forklift": forklift,
            "digger": digger, "lorry": lorry, "minivan": minivan, "dog": dog, "cat": cat, "rabbit": rabbit}
BOX = ((-0.72, -0.72, -0.02), (0.82, 0.72, 1.3))


# ------------------------------------------------------------------ rendering

def studio(px):
    sc = stage.reset()
    sc.render.resolution_x = px; sc.render.resolution_y = px
    sc.render.use_border = False
    cam = sc.camera
    cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.62
    az, el = np.radians(36), np.radians(30)            # from the front-right and above, so fronts and faces show
    d = Vector((np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)))
    target = Vector((0.04, 0.0, 0.46))
    for ob in sc.objects:                              # only the key light casts a shadow: a soft one, close in
        if ob.type == "LIGHT" and ob.name != "key":
            ob.data.use_shadow = False
        elif ob.type == "LIGHT":
            ob.rotation_euler = (-Vector((-0.4, -0.5, 1.15)).normalized()).to_track_quat("-Z", "Y").to_euler()
            ob.data.angle = np.radians(30)
    cam.location = target + d * 20
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    return sc


MATS = {}


def mat(kind, colour):
    key = (kind, colour)
    if key not in MATS:
        if kind == "metal":
            m = stage.material(f"m{len(MATS)}", rough=0.25, coat=0.1, metallic=1.0, colour=colour)
        elif kind == "glass":
            m = stage.material(f"m{len(MATS)}", rough=0.08, coat=0.8, colour=colour, spec=0.8)
        elif kind == "rubber":
            m = stage.material(f"m{len(MATS)}", rough=0.75, coat=0.0, colour=colour, spec=0.3)
        else:
            m = stage.material(f"m{len(MATS)}", rough=0.35, coat=0.35, colour=colour)
        MATS[key] = m
    return MATS[key]


def build(cid, step):
    import hashlib
    spec = COUNTERS[cid]()
    objs = {}
    def mk(name, fn):
        path = f"{CACHE}/ctr_{name}_{int(step * 1000)}.npz"
        if os.path.exists(path):
            z = np.load(path); vf = (z["v"], z["f"])
        else:
            vf = mesh(fn, BOX[0], BOX[1], step)
            np.savez(path, v=vf[0], f=vf[1])
        return vf
    plastic = stage.material("plastic", rough=0.32, coat=0.45, colour=(0.8, 0.8, 0.8))
    objs["body"] = stage.add_mesh("body", mk(f"{cid}_body", spec["body"]), plastic)
    objs["details"] = []
    for i, (fn, col, kind) in enumerate(spec["details"]):
        objs["details"].append(stage.add_mesh(f"d{i}", mk(f"{cid}_d{i}", fn), mat(kind, col)))
    return objs


def ground():
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0))
    g = bpy.context.active_object
    g.data.materials.append(stage.material("ground"))
    return g


def render_counter(cid, px, step):
    sc = studio(px)
    MATS.clear()
    o = build(cid, step)
    g = ground()
    body, det = o["body"], o["details"]
    metal = stage.material("metal", rough=0.2, coat=0.15, metallic=1.0, colour=(0.8, 0.8, 0.8))
    plastic = body.material_slots[0].material
    out = f"{RAW}/ctr_{cid}"
    def layer(show, hold, catch, tint, name):
        for ob in sc.objects:
            if ob.type != "MESH":
                continue
            ob.hide_render = not (ob in show or ob in hold or ob in catch)
            ob.is_holdout = ob in hold
            ob.is_shadow_catcher = ob in catch
        if tint:
            for v, suf in ((1, "W"), (0, "B")):
                stage.set_base(body, (v, v, v))
                stage.render_to(f"{out}_{name}_{suf}.exr")
        else:
            stage.render_to(f"{out}_{name}_C.exr")
    layer([body], det, [g], True, "p")
    body.material_slots[0].material = metal
    layer([body], det, [g], True, "m")
    body.material_slots[0].material = plastic
    stage.set_base(body, (0.8, 0.8, 0.8))
    if det:
        layer(det, [body], [g], False, "d")


def render_plinth(px, step):
    sc = studio(px)
    def plinth(p):
        base = cylinder(p, (0, 0, -0.07), 0.6, 0.07, 0.03, "z")
        trim = torus(p, (0, 0, -0.035), 0.6, 0.022, "z")
        return smin(base, trim, 0.01)
    vf = mesh(plinth, (-0.7, -0.7, -0.2), (0.7, 0.7, 0.05), step)
    o = stage.add_mesh("plinth", vf, stage.material("marble", rough=0.18, coat=0.6, colour=(0.08, 0.09, 0.12)))
    t = mesh(lambda p: torus(p, (0, 0, -0.005), 0.6, 0.024, "z"), (-0.7, -0.7, -0.1), (0.7, 0.7, 0.05), step)
    o2 = stage.add_mesh("trim", t, stage.material("gold", rough=0.22, metallic=1.0, colour=GOLD))
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, -0.14))
    g = bpy.context.active_object; g.data.materials.append(stage.material("ground"))
    for ob in sc.objects:
        if ob.type == "MESH":
            ob.hide_render = False; ob.is_shadow_catcher = ob is g
    stage.render_to(f"{RAW}/ctr_plinth_C.exr")


if __name__ == "__main__":
    args = sys.argv[1:]
    preview = "preview" in args
    ids = [a for a in args if a in COUNTERS] or list(COUNTERS)
    px = 160 if preview else 320
    step = 0.016 if preview else 0.008
    for cid in ids:
        t = time.time()
        render_counter(cid, px, step)
        print(f"== {cid} {time.time() - t:.0f}s", flush=True)
    if "plinth" in args:
        render_plinth(px, step)
        print("== plinth", flush=True)
