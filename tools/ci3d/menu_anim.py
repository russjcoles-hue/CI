"""The moving parts of the main menu rooms. Each board's room (menu_rooms.py) is a still; this renders the things that
move over it as cut-out sprites from the same camera, so they sit in the room properly:
  - forklifts that drive across (CI: a pallet of stock; HSEQ: a crate, a beacon, and it stays behind the barrier),
  - what the people hold: a broom, a hoover, a dustpan, a mug, a clipboard, a spare hard hat,
  - the HSEQ barrier and cones again on their own, drawn over the forklift so it really passes behind them,
and writes menu/anim.json: where each sprite sits on the 1600 x 900 menu, plus the screens and boards the menu draws
live over the stills (the CI desk monitor, the HSEQ days-safe counter, the Senior Leadership screen and whiteboard).
Run with Blender's Python: menu_anim.py [preview] [names...]"""
import sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
import menu_rooms as M
import scenes as K
from scenes import box, cyl, sph, cone

OUT = os.path.join(K.WORK, "menu", "anim"); os.makedirs(OUT, exist_ok=True)
GEO = os.path.join(K.WORK, "menu", "anim.json")
VW, VH = 1600, 900
FEET = 830           # where the menu's people stand (svg y)
HANDS = 776          # their hands (svg y)
LANE_CI, LANE_HS = 0.2, 0.45


def proj(p):
    sc = bpy.context.scene
    u = w2c(sc, sc.camera, Vector(p))
    return (u.x * VW, (1 - u.y) * VH)


def cast_depth():
    """The world y the menu's people stand at: where the floor projects to their feet."""
    lo, hi = -6.0, 2.0
    for _ in range(60):
        mid = (lo + hi) / 2
        if proj((0.6, mid, 0))[1] > FEET:
            lo = mid
        else:
            hi = mid
    y = (lo + hi) / 2
    s = proj((1.6, y, 0))[0] - proj((0.6, y, 0))[0]          # svg px per metre there
    return y, s


def svg_to_floor(x, y_world, s):
    """World x at the cast's depth for an svg x."""
    x0 = proj((0.6, y_world, 0))[0]
    return 0.6 + (x - x0) / s


def rod(p0, p1, r, col, kind="plastic", verts=16):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.active_object
    o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    return K._finish(o, col, kind, min(0.004, r / 3))


def catcher():
    o = box(0, 0, -0.1, 30, 30, 0.1, "#808080", bevel=0)
    o.is_shadow_catcher = True
    return o


# ------------------------------------------------------------------ models

def driver(x, y, z, face=1, top="#FF8A1E", hat="#F2C94C"):
    """A seated figure in the menu's toy style, about the size of the forklift's cab."""
    sph(x, y, z + 0.28, 0.2, top, scale=(0.9, 0.8, 1.15))
    cyl(x, y, z, 0.18, 0.2, top, verts=20)
    box(x + 0.16 * face, y, z + 0.0, 0.32, 0.3, 0.14, "#2F3A56", bevel=0.04)          # lap
    sph(x, y, z + 0.66, 0.16, "#E8B48A")
    sph(x, y, z + 0.73, 0.165, hat, scale=(1, 1, 0.72)); cyl(x, y, z + 0.7, 0.2, 0.025, hat, verts=24)
    for dy in (-0.07, 0.07):
        sph(x + 0.14 * face, y + dy, z + 0.68, 0.025, "#14161C")


FORK_K = 0.7


def shrink(before, pivot, k):
    for o in bpy.context.scene.objects:
        if o in before:
            continue
        o.location = pivot + (o.location - pivot) * k
        o.scale = tuple(c * k for c in o.scale)


def forklift(x, y, face=1, beacon=False, load="stock"):
    before = set(bpy.context.scene.objects)
    top = _forklift(x, y, face, beacon, load)
    shrink(before, Vector((x, y, 0)), FORK_K)
    return None if top is None else (x + (top[0] - x) * FORK_K, y, top[2] * FORK_K)


def _forklift(x, y, face=1, beacon=False, load="stock"):
    f = face
    body = "#F2C94C"
    for dx in (-0.32, 0.36):
        for dy in (-0.36, 0.36):
            cyl(x + dx * f, y + dy, 0.16, 0.16, 0.14, "#2B2F3A", axis="y", verts=24)
            cyl(x + dx * f, y + dy + (0.075 if dy > 0 else -0.075), 0.16, 0.07, 0.01, "#AEB6C2", axis="y", kind="metal", verts=16)
    box(x, y, 0.12, 0.95, 0.62, 0.38, body, bevel=0.05)
    box(x - 0.46 * f, y, 0.12, 0.22, 0.64, 0.56, "#3A3F4A", bevel=0.06)                   # counterweight
    box(x - 0.2 * f, y, 0.5, 0.3, 0.36, 0.06, "#2B2F3A", bevel=0.02)                       # seat
    box(x - 0.34 * f, y, 0.5, 0.06, 0.36, 0.34, "#2B2F3A", bevel=0.02)
    rod((x + 0.2 * f, y, 0.5), (x + 0.1 * f, y, 0.85), 0.018, "#2B2F3A")                  # steering column
    cyl(x + 0.1 * f, y, 0.85, 0.09, 0.02, "#2B2F3A", verts=20)
    for dx in (-0.36, 0.3):
        for dy in (-0.27, 0.27):
            rod((x + dx * f, y + dy, 0.48), (x + (dx + 0.05) * f, y + dy, 1.62), 0.025, "#2B2F3A")
    box(x - 0.02 * f, y, 1.6, 0.78, 0.62, 0.05, "#2B2F3A", bevel=0.015)                   # guard
    for dy in (-0.22, 0.22):
        box(x + 0.56 * f, y + dy, 0.1, 0.07, 0.07, 1.75, "#5B6170", kind="metal", bevel=0.01)  # mast
    box(x + 0.56 * f, y, 1.8, 0.07, 0.52, 0.06, "#5B6170", kind="metal", bevel=0.01)
    box(x + 0.62 * f, y, 0.16, 0.05, 0.5, 0.42, "#5B6170", kind="metal", bevel=0.01)       # carriage
    for dy in (-0.16, 0.16):
        box(x + 0.9 * f, y + dy, 0.14, 0.58, 0.08, 0.035, "#AEB6C2", kind="metal", bevel=0.005)
    driver(x - 0.18 * f, y, 0.56, face=f)
    # the load on the forks
    px = x + 0.9 * f
    for k in range(3):
        box(px, y - 0.25 + k * 0.25, 0.19, 0.62, 0.1, 0.03, "#C9A46A", kind="matte", bevel=0.004)
    box(px, y, 0.22, 0.62, 0.6, 0.03, "#B58F55", kind="matte", bevel=0.004)
    for dx in (-0.27, 0, 0.27):
        box(px + dx, y, 0.15, 0.08, 0.6, 0.07, "#B58F55", kind="matte", bevel=0.004)
    if load == "stock":
        for (dx, dy, z, w, h, c) in [(-0.15, -0.14, 0.25, 0.28, 0.26, "#C98E4E"), (0.15, -0.14, 0.25, 0.28, 0.26, "#D69B5A"),
                                     (-0.15, 0.14, 0.25, 0.28, 0.26, "#D69B5A"), (0.15, 0.14, 0.25, 0.28, 0.26, "#C98E4E"),
                                     (0.0, 0.0, 0.51, 0.34, 0.24, "#C98E4E")]:
            box(px + dx, y + dy, z, w, w, h, c, kind="matte", bevel=0.01)
            box(px + dx, y + dy - w / 2 - 0.002, z + h * 0.45, w * 0.8, 0.004, 0.04, "#E8DCC6", bevel=0)   # tape
    else:
        box(px, y, 0.25, 0.56, 0.56, 0.42, "#2F80ED", bevel=0.02)                          # a crate
        box(px, y - 0.282, 0.38, 0.3, 0.004, 0.16, "#FFFFFF", bevel=0)
    if beacon:
        cyl(x - 0.02 * f, y, 1.65, 0.07, 0.03, "#2B2F3A", verts=16)
        sph(x - 0.02 * f, y, 1.69, 0.075, "#FF9F1C", kind="glow", scale=(1, 1, 0.9))
        return (x - 0.02 * f, y, 1.71)
    return None


def broom(gx, gz, y):
    """Head on the floor at x 0, handle up to the grip (gx, gz)."""
    box(0, y, 0.035, 0.42, 0.1, 0.06, "#C9564E", bevel=0.015)
    for k in range(12):
        box(-0.19 + k * 0.035, y, 0, 0.02, 0.07, 0.04, "#6B4A2E", kind="matte", bevel=0.003)
    rod((0.02, y, 0.09), (gx, y, gz), 0.022, "#B88655", kind="matte")
    rod((gx - 0.02, y, gz - 0.02), (gx + 0.05, y, gz + 0.06), 0.03, "#2B2F3A")


def dustpan(y):
    box(0, y, 0, 0.34, 0.24, 0.012, "#3E7CB1", bevel=0.004)
    box(0, y + 0.12, 0, 0.34, 0.02, 0.08, "#3E7CB1", bevel=0.006)
    for dx in (-0.17, 0.17):
        box(dx, y + 0.02, 0, 0.012, 0.2, 0.07, "#3E7CB1", bevel=0.004)
    rod((0, y + 0.13, 0.06), (0.03, y + 0.28, 0.14), 0.018, "#2B2F3A")


def hoover(gx, gz, y):
    box(0, y, 0, 0.36, 0.18, 0.05, "#3A3A44", bevel=0.02)
    box(0, y - 0.092, 0.015, 0.3, 0.004, 0.016, "#F2C94C", bevel=0)
    sph(-0.04, y + 0.02, 0.085, 0.07, "#C9564E", scale=(1.3, 0.9, 0.8))                         # the motor
    cyl(-0.04, y - 0.05, 0.085, 0.025, 0.02, "#2B2F3A", axis="y", verts=16)
    rod((0.12, y, 0.05), (gx, y, gz), 0.016, "#9AA0B4", kind="metal")
    rod((gx - 0.03, y, gz), (gx + 0.06, y, gz + 0.03), 0.03, "#2B2F3A")


def mug(y):
    cyl(0, y, 0, 0.055, 0.12, "#3E7CB1", verts=24)
    cyl(0, y, 0.112, 0.047, 0.006, "#5A3A22", verts=24, bevel=0)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.034, minor_radius=0.01, location=(0.064, y, 0.06), rotation=(math.radians(90), 0, 0))
    K._finish(bpy.context.active_object, "#3E7CB1", "plastic", 0)


def clipboard(y):
    k = 0.66
    box(0, y, 0, 0.3 * k, 0.02, 0.4 * k, "#B98B5E", bevel=0.008, tilt=(-12, 0))
    box(0, y - 0.015, 0.02 * k, 0.25 * k, 0.005, 0.32 * k, "#F7F3EA", bevel=0, tilt=(-12, 0))
    box(0, y - 0.03, 0.36 * k, 0.12 * k, 0.03, 0.05 * k, "#AEB6C2", kind="metal", bevel=0.006, tilt=(-12, 0))
    for j in range(4):
        box(-0.03 * k, y - 0.022, (0.08 + j * 0.06) * k, 0.15 * k, 0.003, 0.012 * k, "#5B6170", bevel=0, tilt=(-12, 0))
        box(0.09 * k, y - 0.022, (0.08 + j * 0.06) * k, 0.025 * k, 0.003, 0.025 * k, "#27AE60" if j < 3 else "#E5484D", bevel=0, tilt=(-12, 0))


def hardhat(y, r, col="#FFFFFF"):
    import bmesh
    o = sph(0, y, 0, r, col, scale=(1, 1.05, 0.8))
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    bm.to_mesh(o.data); bm.free()
    cyl(0, y, -0.004, r * 1.18, r * 0.06, col, verts=40)
    box(0, y - r * 1.0, -0.004, r * 1.1, r * 0.5, r * 0.06, col, bevel=r * 0.03)            # the peak
    for dx in (-0.35, 0, 0.35):
        box(dx * r, y, 0, r * 0.12, r * 2.0, r * 0.62 * (1 - abs(dx)) + r * 0.2, col, bevel=r * 0.05)   # ribs


# ------------------------------------------------------------------ rendering

def bounds(objs, shadow):
    us, vs = [], []
    sc = bpy.context.scene
    for o in objs:
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            pts = [p]
            if shadow and p.z > 0.02:
                pts.append(Vector((p.x + p.z * 0.35, p.y + p.z * 0.9, 0)))
            for q in pts:
                u = w2c(sc, sc.camera, q); us.append(u.x); vs.append(u.y)
    return min(us), max(us), min(vs), max(vs)


def render_sprite(name, build, scale, shadow=True, preview=False):
    sc = M.studio(VW * scale, VH * scale); K.MATS.clear()
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    before = set(sc.objects)
    anchors = build() or {}
    objs = [o for o in sc.objects if o not in before and o.type == "MESH"]
    if shadow:
        catcher()
    bpy.context.view_layer.update()
    u0, u1, v0, v1 = bounds(objs, shadow)
    pad = 6 / VW
    u0, u1, v0, v1 = max(0, u0 - pad), min(1, u1 + pad), max(0, v0 - pad), min(1, v1 + pad)
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = u0, u1, v0, v1
    if preview:
        sc.cycles.samples = min(sc.cycles.samples, 12)
    sc.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)
    box_svg = [round(u0 * VW, 1), round((1 - v1) * VH, 1), round((u1 - u0) * VW, 1), round((v1 - v0) * VH, 1)]
    return {"box": box_svg, **{k: [round(c, 1) for c in proj(p)] for k, p in anchors.items()}}


def render_mask(name, room, keep, preview=False):
    """The room again, with only the objects keep() picks visible and the rest cut out: drawn over moving sprites."""
    sc = M.studio(VW, VH); K.MATS.clear()
    room()
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    bpy.context.view_layer.update()
    show = []
    for o in sc.objects:
        if o.type != "MESH":
            continue
        if keep(o):
            show.append(o)
        else:
            o.is_holdout = True
    u0, u1, v0, v1 = bounds(show, False)
    pad = 3 / VW
    u0, u1, v0, v1 = max(0, u0 - pad), min(1, u1 + pad), max(0, v0 - pad), min(1, v1 + pad)
    sc.render.use_border = True; sc.render.use_crop_to_border = True
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = u0, u1, v0, v1
    if preview:
        sc.cycles.samples = min(sc.cycles.samples, 12)
    sc.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)
    return {"box": [round(u0 * VW, 1), round((1 - v1) * VH, 1), round((u1 - u0) * VW, 1), round((v1 - v0) * VH, 1)]}


def barrier_bits(o):
    c = o.matrix_world.translation
    d = o.dimensions
    return -0.6 < c.y < 0.05 and c.z < 1.0 and -2.2 < c.x < 4.2 and max(d.x, d.y) < 1.0


def quad(pts):
    return [[round(c, 1) for c in proj(p)] for p in pts]


if __name__ == "__main__":
    args = sys.argv[1:]
    preview = "preview" in args
    only = [a for a in args if a != "preview"]
    geo = json.load(open(GEO)) if os.path.exists(GEO) else {}

    M.studio(VW, VH); bpy.context.view_layer.update()
    yc, s = cast_depth()
    geo["cast"] = {"y": round(yc, 3), "pxm": round(s, 2)}
    lane = {}
    for nm, ly in (("ci", LANE_CI), ("hs", LANE_HS)):
        lane[nm] = {"y": round(proj((0.6, ly, 0))[1], 1), "pxm": round(proj((1.6, ly, 0))[0] - proj((0.6, ly, 0))[0], 2), "x0": round(proj((0, ly, 0))[0], 1)}
    geo["lane"] = lane
    W = M.W_Y
    geo["ci_monitor"] = quad([(2.63, W - 0.885, 1.18), (3.17, W - 0.885, 1.18), (3.17, W - 0.885, 0.88), (2.63, W - 0.885, 0.88)])
    geo["hs_days"] = quad([(1.75, W - 0.075, 1.98), (2.25, W - 0.075, 1.98), (2.25, W - 0.075, 1.62), (1.75, W - 0.075, 1.62)])
    geo["lead_screen"] = quad([(0.05, W - 0.1, 2.35), (1.95, W - 0.1, 2.35), (1.95, W - 0.1, 1.3), (0.05, W - 0.1, 1.3)])
    geo["lead_board"] = quad([(4.05, W - 0.06, 2.19), (5.15, W - 0.06, 2.19), (5.15, W - 0.06, 1.39), (4.05, W - 0.06, 1.39)])

    # the props the people hold are built at the people's own depth, sized off the menu's drawing
    hx = lambda dx: dx / s                          # svg px -> metres at the cast's depth
    grip_z = (FEET - HANDS) / s
    jobs = {
        "fork_ci_r": lambda: (forklift(0, LANE_CI, 1), None)[1],
        "fork_ci_l": lambda: (forklift(0, LANE_CI, -1), None)[1],
        "fork_hs_r": lambda: {"beacon": forklift(0, LANE_HS, 1, beacon=True, load="crate")},
        "fork_hs_l": lambda: {"beacon": forklift(0, LANE_HS, -1, beacon=True, load="crate")},
        "broom": lambda: (broom(hx(72), grip_z, yc), {"grip": (hx(72), yc, grip_z), "head": (0, yc, 0)})[1],
        "hoover": lambda: (hoover(hx(64), grip_z, yc), {"grip": (hx(64), yc, grip_z), "head": (0, yc, 0)})[1],
        "dustpan": lambda: (dustpan(yc), {"pan": (0, yc, 0)})[1],
        "mug": lambda: (mug(yc), {"grip": (0, yc, 0.06)})[1],
        "clipboard": lambda: (clipboard(yc), {"grip": (0, yc, 0.12)})[1],
        "hardhat": lambda: (hardhat(yc, hx(50)), {"crown": (0, yc, 0)})[1],
    }
    scale = {}
    noshadow = {"mug", "clipboard", "hardhat"}
    for name, fn in jobs.items():
        if only and name not in only:
            continue
        geo[name] = render_sprite(name, fn, scale.get(name, 2), shadow=name not in noshadow, preview=preview)
        print("==", name, geo[name], flush=True)
    if not only or "hs_fg" in only:
        geo["hs_fg"] = render_mask("hs_fg", M.room_hs, barrier_bits, preview=preview)
        print("== hs_fg", geo["hs_fg"], flush=True)
    json.dump(geo, open(GEO, "w"), indent=1)
    print(json.dumps({k: geo[k] for k in ("cast", "lane", "ci_monitor", "hs_days", "lead_screen", "lead_board")}))
