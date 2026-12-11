"""Improvement scenes for the CI Game board: a little diorama for each process square on the CI board, in five stages.
Stage 0 is how it is; stages 1-4 add each improvement on the square's ladder (Places: red tag, 5S, visual management,
error-proofing; Paperwork: process map, SOP, user guide, automated; Leadership: agenda, SQDCP board, gemba routine,
leader standard work). Built from bevelled Blender primitives. Run with Blender's Python: scenes.py [preview] [ids...]"""
import sys, os, time, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Vector
import stage

WORK = os.environ.get("CI3D_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
OUT = os.path.join(WORK, "scenes")
os.makedirs(OUT, exist_ok=True)


# ------------------------------------------------------------------ building blocks

def lin(h):
    h = h.lstrip("#"); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


MATS = {}


def mat(col, kind="plastic"):
    key = (col, kind)
    if key not in MATS:
        c = lin(col)
        if kind == "metal":
            m = stage.material(f"m{len(MATS)}", rough=0.3, coat=0.1, metallic=1.0, colour=c)
        elif kind == "glass":
            m = stage.material(f"m{len(MATS)}", rough=0.06, coat=0.9, colour=c, spec=0.9)
        elif kind == "matte":
            m = stage.material(f"m{len(MATS)}", rough=0.85, coat=0.0, colour=c, spec=0.25)
        elif kind == "glow":
            m = stage.material(f"m{len(MATS)}", rough=0.3, coat=0.3, colour=c, emission=(c, 2.5))
        else:
            m = stage.material(f"m{len(MATS)}", rough=0.45, coat=0.2, colour=c)
        MATS[key] = m
    return MATS[key]


def _finish(o, col, kind, bevel, segs=2):
    o.data.materials.append(mat(col, kind))
    if bevel:
        b = o.modifiers.new("b", "BEVEL"); b.width = bevel; b.segments = segs; b.limit_method = "ANGLE"
    for f in o.data.polygons:
        f.use_smooth = bool(bevel)
    return o


def box(x, y, z, sx, sy, sz, col, rot=0, bevel=0.012, kind="plastic", tilt=(0, 0)):
    """A box with its bottom centre at (x, y, z), full size sx, sy, sz, turned rot degrees about z."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z + sz / 2))
    o = bpy.context.active_object
    o.scale = (sx, sy, sz); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = (math.radians(tilt[0]), math.radians(tilt[1]), math.radians(rot))
    return _finish(o, col, kind, min(bevel, sx / 3, sy / 3, sz / 3))


def cyl(x, y, z, r, h, col, axis="z", rot=0, kind="plastic", verts=24, bevel=0.006, tilt=None):
    """A cylinder standing on (x, y, z) (axis z) or lying centred there (axis x / y), turned rot about z."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=h, location=(x, y, z + (h / 2 if axis == "z" else 0)))
    o = bpy.context.active_object
    if axis == "x":
        o.rotation_euler = (0, math.radians(90), math.radians(rot))
    elif axis == "y":
        o.rotation_euler = (math.radians(90), 0, math.radians(rot))
    if tilt:
        o.rotation_euler = tuple(math.radians(a) for a in tilt)
    return _finish(o, col, kind, min(bevel, r / 3, h / 3))


def sph(x, y, z, r, col, kind="plastic", scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=24, ring_count=12)
    o = bpy.context.active_object; o.scale = scale
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.materials.append(mat(col, kind))
    return o


def cone(x, y, z, r1, r2, h, col, kind="plastic", rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=r1, radius2=r2, depth=h, location=(x, y, z + h / 2), rotation=tuple(math.radians(a) for a in rot))
    o = bpy.context.active_object
    for f in o.data.polygons:
        f.use_smooth = True
    o.data.materials.append(mat(col, kind))
    return o


def text(x, y, z, s, size, col, rot=(90, 0, 0), depth=0.006, kind="plastic", bold=True):
    """Raised lettering. rot (90, 0, 0) stands it up facing -y; (0, 0, 0) lays it flat on the ground."""
    bpy.ops.object.text_add(location=(x, y, z), rotation=tuple(math.radians(a) for a in rot))
    o = bpy.context.active_object
    o.data.body = s; o.data.size = size; o.data.extrude = depth
    o.data.align_x = "CENTER"; o.data.align_y = "CENTER"
    o.data.materials.append(mat(col, kind))
    return o


def paint(x0, y0, x1, y1, w, col, z=0.0):
    """A painted line on the ground from (x0, y0) to (x1, y1)."""
    L = math.hypot(x1 - x0, y1 - y0)
    return box((x0 + x1) / 2, (y0 + y1) / 2, z, L, w, 0.004, col, rot=math.degrees(math.atan2(y1 - y0, x1 - x0)), bevel=0)


def platform(col, kind="matte", edge="#3A3F52"):
    box(0, 0, -0.16, 2.24, 2.24, 0.12, edge, bevel=0.03)
    return box(0, 0, -0.04, 2.16, 2.16, 0.04, col, bevel=0.006, kind=kind)


def walls(col="#ECE7DC", h=0.82, skirting="#9A8F7C"):
    box(-0.02, 1.05, 0, 2.2, 0.08, h, col, bevel=0.006)            # back wall
    box(-1.06, 0.0, 0, 0.08, 2.18, h, col, bevel=0.006)            # left wall
    box(-0.02, 1.0, 0, 2.12, 0.02, 0.05, skirting, bevel=0)
    box(-1.01, 0.0, 0, 0.02, 2.0, 0.05, skirting, bevel=0)


def window(x, y, z, w, h, side="back"):
    if side == "back":
        box(x, y - 0.045, z, w + 0.06, 0.03, h + 0.06, "#F4F4F4", bevel=0.005)
        box(x, y - 0.06, z + 0.03, w, 0.02, h, "#9FD3F0", kind="glass", bevel=0)
    else:
        box(x + 0.045, y, z, 0.03, w + 0.06, h + 0.06, "#F4F4F4", bevel=0.005)
        box(x + 0.06, y, z + 0.03, 0.02, w, h, "#9FD3F0", kind="glass", bevel=0)


def red_tag(x, y, z, rot=0):
    """A red tag hanging off something: a little card on a string."""
    box(x, y, z, 0.075, 0.01, 0.1, "#E0242E", rot=rot, bevel=0.004)
    box(x, y, z + 0.1, 0.005, 0.005, 0.05, "#FFFFFF", rot=rot, bevel=0)


def person(x, y, rot=0, top="#FF8A1E", legs="#2F3A56", hat=None, skin="#E8B48A", phone=False):
    """A toy figure, about 0.34 tall, facing rot degrees (0 = facing -y, towards the front)."""
    a = math.radians(rot)
    cyl(x, y, 0, 0.05, 0.13, legs, verts=16)
    sph(x, y, 0.17, 0.07, top, scale=(1, 0.8, 1.1))
    cyl(x, y, 0.13, 0.068, 0.08, top, verts=16)
    sph(x, y, 0.29, 0.055, skin)
    if hat:
        sph(x, y, 0.31, 0.058, hat, scale=(1, 1, 0.7))
    if phone:
        box(x + 0.05 * math.sin(a), y - 0.06 * math.cos(a), 0.2, 0.04, 0.012, 0.06, "#14161C", rot=rot, bevel=0.004)


def car(x, y, rot, col):
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    def at(dx, dy): return x + dx * ca - dy * sa, y + dx * sa + dy * ca
    box(x, y, 0.04, 0.44, 0.22, 0.09, col, rot=rot, bevel=0.03)
    cx, cy = at(-0.03, 0)
    box(cx, cy, 0.12, 0.24, 0.19, 0.08, col, rot=rot, bevel=0.03)
    wx, wy = at(-0.03, 0)
    box(wx, wy, 0.135, 0.25, 0.195, 0.055, "#2A3444", rot=rot, bevel=0.02, kind="glass")
    for dx in (-0.14, 0.14):
        for dy in (-0.105, 0.105):
            px, py = at(dx, dy)
            cyl(px, py, 0.05, 0.048, 0.04, "#17181C", axis="y", rot=rot, kind="matte", verts=16)


def pallet(x, y, rot=0, z=0.0, load=None, tilt=(0, 0)):
    box(x, y, z, 0.3, 0.24, 0.05, "#B8874E", rot=rot, bevel=0.006, kind="matte", tilt=tilt)
    if load:
        box(x, y, z + 0.05, 0.27, 0.21, load, "#C9A46A", rot=rot, bevel=0.01, kind="matte", tilt=tilt)


def traffic_cone(x, y, knocked=False):
    if knocked:
        cone(x, y, 0.04, 0.05, 0.012, 0.14, "#FF6A13", rot=(0, 90, 30))
    else:
        box(x, y, 0, 0.11, 0.11, 0.015, "#FF6A13", bevel=0.004)
        cone(x, y, 0.015, 0.045, 0.01, 0.15, "#FF6A13")
        cyl(x, y, 0.07, 0.033, 0.025, "#FFFFFF", verts=16)


def sign_post(x, y, face, col, label, lab_col="#FFFFFF", h=0.5, rot=0):
    cyl(x, y, 0, 0.012, h, "#8C949F", kind="metal", verts=12)
    box(x, y, h - 0.02, 0.18, 0.02, 0.18, col, rot=rot, bevel=0.01)
    text(x, y - 0.012, h + 0.07, label, 0.12, lab_col, rot=(90, 0, rot))


def chair(x, y, rot=0, col="#3D6FD9", tipped=False):
    if tipped:
        box(x, y, 0.0, 0.16, 0.16, 0.03, col, rot=rot, tilt=(80, 0))
        box(x, y + 0.08, 0.0, 0.16, 0.03, 0.18, col, rot=rot, tilt=(80, 0))
        return
    a = math.radians(rot)
    for dx in (-0.06, 0.06):
        for dy in (-0.06, 0.06):
            cyl(x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a), 0, 0.008, 0.12, "#5B6170", kind="metal", verts=8)
    box(x, y, 0.12, 0.16, 0.16, 0.025, col, rot=rot, bevel=0.008)
    box(x + 0.07 * math.sin(a), y + 0.07 * math.cos(a), 0.145, 0.16, 0.02, 0.14, col, rot=rot, bevel=0.008)


def table(x, y, w=0.5, d=0.3, rot=0, col="#F2EFE8", legs="#9AA0AA", h=0.2):
    a = math.radians(rot)
    for dx in (-w / 2 + 0.03, w / 2 - 0.03):
        for dy in (-d / 2 + 0.03, d / 2 - 0.03):
            cyl(x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a), 0, 0.016, h, legs, kind="metal", verts=10)
    box(x, y, h, w, d, 0.03, col, rot=rot, bevel=0.01)


def paper_pile(x, y, z, n, rot=0, spread=0.0, seed=0):
    r = random.Random(seed)
    for i in range(n):
        box(x + r.uniform(-spread, spread), y + r.uniform(-spread, spread), z + i * 0.012, 0.13, 0.17, 0.008, "#FAFAF5", rot=rot + r.uniform(-25, 25), bevel=0, kind="matte")


def crumple(x, y, seed=0):
    r = random.Random(seed)
    sph(x, y, 0.025, 0.028, "#FAFAF5", kind="matte", scale=(1 + r.random() * 0.3, 1, 0.8))


def board_on_wall(x, y, z, w, h, col="#FFFFFF", frame="#5B6170", side="back"):
    if side == "back":
        box(x, y - 0.05, z, w + 0.04, 0.02, h + 0.04, frame, bevel=0.005)
        box(x, y - 0.062, z + 0.02, w, 0.01, h, col, bevel=0)
    else:
        box(x + 0.05, y, z, 0.02, w + 0.04, h + 0.04, frame, bevel=0.005)
        box(x + 0.062, y, z + 0.02, 0.01, w, h, col, bevel=0)


def flow_chart(x, y, z, side="back"):
    """A little process map on a whiteboard: boxes joined by lines."""
    cols = ["#2F80ED", "#27AE60", "#F2C94C", "#E5484D", "#2F80ED"]
    pts = [(-0.24, 0.16), (-0.06, 0.16), (0.12, 0.16), (0.12, 0.02), (0.3, 0.02)]
    for i, (dx, dz) in enumerate(pts):
        if side == "back":
            box(x + dx, y - 0.07, z + dz, 0.11, 0.01, 0.07, cols[i], bevel=0.003)
        else:
            box(x + 0.07, y + dx, z + dz, 0.01, 0.11, 0.07, cols[i], bevel=0.003)
    for (a, b) in zip(pts, pts[1:]):
        mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.03
        lw, lh = abs(b[0] - a[0]) or 0.008, abs(b[1] - a[1]) or 0.008
        if side == "back":
            box(x + mx, y - 0.068, z + mz - lh / 2 + 0.0, lw, 0.006, lh, "#2B2F3A", bevel=0)
        else:
            box(x + 0.068, y + mx, z + mz - lh / 2, 0.006, lw, lh, "#2B2F3A", bevel=0)


def sqdcp(x, y, z, side="back", w=0.7, h=0.36):
    board_on_wall(x, y, z, w, h, "#FFFFFF", "#2B2F3A", side)
    cols = ["#E5484D", "#2F80ED", "#F2C94C", "#27AE60", "#9B51E0"]
    for i, (c, L) in enumerate(zip(cols, "SQDCP")):
        dx = -w / 2 + w / 10 + i * w / 5
        if side == "back":
            box(x + dx, y - 0.075, z + h - 0.06, w / 5 - 0.02, 0.008, 0.07, c, bevel=0.003)
            text(x + dx, y - 0.083, z + h - 0.025, L, 0.06, "#FFFFFF")
            for k in range(3):
                box(x + dx, y - 0.075, z + 0.04 + k * 0.08, w / 5 - 0.05, 0.006, 0.05, ["#27AE60", "#27AE60", "#E5484D"][(i + k) % 3], bevel=0.002)
        else:
            box(x + 0.075, y + dx, z + h - 0.06, 0.008, w / 5 - 0.02, 0.07, c, bevel=0.003)
            text(x + 0.083, y + dx, z + h - 0.025, L, 0.06, "#FFFFFF", rot=(90, 0, -90))
            for k in range(3):
                box(x + 0.075, y + dx, z + 0.04 + k * 0.08, 0.006, w / 5 - 0.05, 0.05, ["#27AE60", "#27AE60", "#E5484D"][(i + k) % 3], bevel=0.002)


def clock(x, y, z, side="back"):
    if side == "back":
        cyl(x, y - 0.06, z, 0.07, 0.02, "#FFFFFF", axis="y", verts=32)
        box(x, y - 0.075, z - 0.005, 0.008, 0.004, 0.05, "#14161C", bevel=0)
        box(x + 0.015, y - 0.075, z, 0.035, 0.004, 0.008, "#14161C", bevel=0)
    else:
        cyl(x + 0.06, y, z, 0.07, 0.02, "#FFFFFF", axis="x", verts=32)
        box(x + 0.075, y, z - 0.005, 0.004, 0.008, 0.05, "#14161C", bevel=0)


def screen(x, y, z, w, h, col="#27AE60", rot=0, stand=True, tick=True):
    if stand:
        box(x, y + 0.01, z, 0.05, 0.03, 0.05, "#2B2F3A", rot=rot, bevel=0.005)
    box(x, y, z + 0.05, w, 0.025, h, "#1E2230", rot=rot, bevel=0.008)
    box(x, y - 0.014, z + 0.065, w - 0.03, 0.006, h - 0.03, col, rot=rot, bevel=0, kind="glow")
    if tick:
        text(x, y - 0.02, z + 0.05 + h / 2, "OK", h * 0.45, "#FFFFFF", rot=(90, 0, rot))


# ------------------------------------------------------------------ the places

def car_park(s):
    platform("#5B5F66")
    r = random.Random(3)
    cols = ["#E5484D", "#2F80ED", "#F2F2F2", "#27AE60", "#F2C94C", "#2B2F3A"]
    if s < 2:
        spots = [(-0.55, 0.45, 25), (0.05, 0.6, -12), (0.55, 0.35, 60), (-0.3, -0.25, -40), (0.45, -0.35, 10)]
        for i, (x, y, a) in enumerate(spots):
            car(x, y, a, cols[i])
        box(-0.75, -0.75, 0, 0.36, 0.22, 0.16, "#F2C94C", rot=8, bevel=0.01)                 # a skip full of junk
        for i in range(5):
            box(-0.75 + r.uniform(-0.12, 0.12), -0.75 + r.uniform(-0.06, 0.06), 0.16, 0.08, 0.06, 0.05, r.choice(["#8C6A43", "#9AA0AA", "#5A5F6A"]), rot=r.uniform(0, 90))
        pallet(0.1, -0.75, 30, tilt=(0, 12)); pallet(-0.05, 0.05, -20)
        traffic_cone(0.75, 0.75, knocked=True); traffic_cone(-0.2, 0.3, knocked=True)
        box(0.8, -0.05, 0, 0.16, 0.24, 0.14, "#9AA0AA", rot=35, kind="metal")                  # an abandoned trolley cage
        sph(0.2, -0.05, 0.0, 0.18, "#3E5A7A", kind="glass", scale=(1.4, 1, 0.02))              # a puddle
        for i in range(6):
            box(r.uniform(-0.9, 0.9), r.uniform(-0.9, 0.9), 0, 0.04, 0.03, 0.012, "#F4F4F4", rot=r.uniform(0, 90))
        if s == 1:
            red_tag(-0.6, -0.86, 0.21, 8); red_tag(0.1, -0.88, 0.1, 30); red_tag(0.76, 0.66, 0.06, 0)
            red_tag(0.83, -0.18, 0.14, 35); red_tag(-0.08, -0.07, 0.05, -20)
        return
    # 5S and on: straight rows in painted bays
    xs = [-0.66, -0.22, 0.22, 0.66]
    for row, y in ((0, 0.55), (1, -0.15)):
        for i, x in enumerate(xs):
            if (row, i) in ((0, 3), (1, 0)):
                pass
            else:
                car(x, y, 90, cols[(i + row * 2) % len(cols)])
        for x in [-0.88, -0.44, 0.0, 0.44, 0.88]:
            paint(x, y - 0.25, x, y + 0.25, 0.025, "#FFFFFF")
    if s >= 3:
        for i, x in enumerate(xs):
            text(x, 0.12, 0.003, str(i + 1), 0.09, "#FFFFFF", rot=(0, 0, 0), depth=0.002)
            text(x, -0.42, 0.003, str(i + 5), 0.09, "#FFFFFF", rot=(0, 0, 0), depth=0.002)
        box(0, -0.72, 0, 2.1, 0.22, 0.004, "#27AE60", bevel=0)                                 # green walkway
        for x in np.arange(-0.95, 1.0, 0.16):
            box(x, -0.72, 0.004, 0.08, 0.2, 0.003, "#FFFFFF", bevel=0)
        sign_post(0.92, 0.92, 0, "#2F80ED", "P")
        sign_post(-0.92, 0.2, 0, "#FFFFFF", "5", lab_col="#E5484D", h=0.42)
        for x in (-0.4, 0.4):
            cone(x, 0.2, 0.0, 0.07, 0.0, 0.004, "#FFFFFF")
    if s >= 4:
        for row, y in ((0, 0.55), (1, -0.15)):
            for x in xs:
                box(x, y + 0.23, 0, 0.26, 0.05, 0.04, "#F2C94C", bevel=0.01)                  # wheel stops
        for x in np.arange(-0.9, 1.0, 0.36):
            cyl(x, -0.58, 0, 0.03, 0.2, "#F2C94C", verts=16); cyl(x, -0.58, 0.14, 0.032, 0.03, "#2B2F3A", verts=16)
        box(0.3, 0.2, 0, 0.8, 0.07, 0.03, "#F2C94C", bevel=0.01)                              # speed bump
        for i in range(5):
            box(0.3 - 0.32 + i * 0.16, 0.2, 0.03, 0.07, 0.072, 0.003, "#14161C", bevel=0)
        box(-0.98, -0.42, 0, 0.1, 0.1, 0.22, "#E5E7EB", bevel=0.01)                            # barrier at the entrance
        for i in range(6):
            box(-0.98 + 0.02, -0.42 + 0.06 + i * 0.09, 0.19, 0.03, 0.09, 0.03, "#E5484D" if i % 2 == 0 else "#FFFFFF", bevel=0.004)


def welfare(s):
    platform("#C9C2B0"); walls()
    window(0.45, 1.05, 0.35, 0.5, 0.3)
    r = random.Random(5)
    lockers_x = [-0.98, -0.98, -0.98]
    for i, y in enumerate((0.75, 0.45, 0.15)):
        box(-0.86, y, 0, 0.2, 0.28, 0.62, "#8A96A8", kind="metal", bevel=0.006)
        if s < 2:
            box(-0.72, y - 0.18, 0.03, 0.02, 0.26, 0.56, "#8A96A8", rot=-50 if i != 1 else -20, kind="metal")
        else:
            box(-0.755, y, 0.03, 0.012, 0.25, 0.56, "#7C889A", kind="metal", bevel=0.004)
            if s >= 3:
                box(-0.746, y, 0.5, 0.006, 0.16, 0.05, ["#E5484D", "#2F80ED", "#27AE60"][i], bevel=0)
            if s >= 4:
                box(-0.746, y + 0.08, 0.3, 0.008, 0.05, 0.07, "#1E2230", bevel=0.003)
                box(-0.742, y + 0.08, 0.315, 0.004, 0.035, 0.035, "#27AE60", bevel=0, kind="glow")
    table(0.15, 0.1, 0.7, 0.4)
    for x in (-0.05, 0.35):
        box(x, 0.42, 0, 0.36, 0.1, 0.12, "#7B5B3A", bevel=0.008)
        box(x, -0.22, 0, 0.36, 0.1, 0.12, "#7B5B3A", bevel=0.008)
    if s < 2:
        for i in range(5):                                                                     # boots everywhere
            x, y, a = r.uniform(-0.5, 0.85), r.uniform(-0.85, -0.3), r.uniform(0, 180)
            box(x, y, 0, 0.11, 0.06, 0.07, "#4A3524", rot=a, bevel=0.02)
            box(x + 0.03, y, 0.04, 0.05, 0.06, 0.08, "#4A3524", rot=a, bevel=0.02)
        for i in range(3):
            box(r.uniform(-0.4, 0.7), r.uniform(-0.7, -0.4), 0, 0.22, 0.16, 0.03, r.choice(["#2F3A56", "#FF8A1E", "#5B6170"]), rot=r.uniform(0, 90), bevel=0.012)
        for i in range(4):
            cyl(0.15 + r.uniform(-0.28, 0.28), 0.1 + r.uniform(-0.14, 0.14), 0.225, 0.025, 0.05, r.choice(["#FFFFFF", "#E5484D", "#2F80ED"]), verts=12)
        cyl(0.85, 0.85, 0, 0.09, 0.22, "#5B6170", verts=20)
        for i in range(5):
            sph(0.85 + r.uniform(-0.06, 0.06), 0.85 + r.uniform(-0.06, 0.06), 0.24 + r.uniform(0, 0.06), 0.04, "#FAFAF5", kind="matte")
        chair(0.75, -0.2, 0, tipped=True)
        box(0.6, 0.8, 0, 0.14, 0.08, 0.2, "#D9D9D9", rot=10)                                    # a broken heater
        if s == 1:
            red_tag(0.62, -0.22, 0.08); red_tag(0.6, 0.76, 0.2); red_tag(0.3, -0.62, 0.06)
            red_tag(-0.2, -0.75, 0.05)
        return
    # 5S on: boots racked, coats hung, table clear
    box(0.55, 0.9, 0, 0.6, 0.18, 0.04, "#7B5B3A", bevel=0.006); box(0.55, 0.9, 0.16, 0.6, 0.18, 0.03, "#7B5B3A", bevel=0.006)
    for i in range(4):
        for tier in (0.04, 0.19):
            box(0.33 + i * 0.15, 0.9, tier, 0.09, 0.05, 0.07, "#4A3524", rot=90, bevel=0.02)
    for i, c in enumerate(["#2F3A56", "#FF8A1E", "#5B6170", "#2F3A56"]):
        y = -0.6 + i * 0.22
        cyl(-1.0, y, 0.62, 0.012, 0.06, "#8C949F", axis="x", kind="metal", verts=8)
        box(-0.98, y, 0.3, 0.06, 0.16, 0.32, c, bevel=0.02)
    cyl(0.85, -0.85, 0, 0.09, 0.22, "#5B6170", verts=20)
    if s >= 3:
        paint(0.22, 0.78, 0.88, 0.78, 0.02, "#F2C94C"); paint(0.22, 0.78, 0.22, 1.0, 0.02, "#F2C94C"); paint(0.88, 0.78, 0.88, 1.0, 0.02, "#F2C94C")
        board_on_wall(-0.2, 1.05, 0.42, 0.4, 0.26, "#F3E3B5", "#7B5B3A")
        for i in range(4):
            box(-0.32 + (i % 2) * 0.22, 0.98, 0.48 + (i // 2) * 0.1, 0.12, 0.006, 0.08, ["#FFFFFF", "#E3F1FC", "#FDE9E8", "#FFFFFF"][i], bevel=0)
    if s >= 4:
        cyl(0.85, -0.85, 0.22, 0.095, 0.02, "#27AE60", verts=20)                               # a lidded bin
        box(0.78, -0.94, 0, 0.06, 0.04, 0.02, "#14161C", bevel=0.004)
        for i in range(4):
            box(0.33 + i * 0.15, 0.85, 0.004, 0.11, 0.1, 0.002, "#FFFFFF", bevel=0)              # a spot for every pair


def canteen(s):
    platform("#D9CFBF"); walls("#F1E9DA")
    box(0.0, 0.88, 0, 1.4, 0.22, 0.26, "#B0BAC6", kind="metal", bevel=0.01)                      # serving counter
    box(0.0, 0.88, 0.26, 1.42, 0.24, 0.02, "#E3E6EA", bevel=0.005)
    box(0.55, 0.9, 0.28, 0.12, 0.1, 0.1, "#2B2F3A", bevel=0.01)                                  # till
    box(-0.92, 0.6, 0, 0.2, 0.5, 0.26, "#B0BAC6", kind="metal")
    box(-0.9, 0.55, 0.26, 0.16, 0.2, 0.12, "#E3E6EA", bevel=0.01)       # microwave
    r = random.Random(7)
    if s < 2:
        for i, (x, y, a) in enumerate([(-0.4, 0.2, 20), (0.3, 0.25, -15), (-0.2, -0.45, 40), (0.55, -0.4, 5)]):
            table(x, y, 0.42, 0.3, a, "#F7F4EE")
            for k in range(3):
                chair(x + r.uniform(-0.3, 0.3), y + r.uniform(-0.3, 0.3), r.uniform(0, 360), "#E5484D")
            for k in range(2):
                box(x + r.uniform(-0.12, 0.12), y + r.uniform(-0.08, 0.08), 0.225, 0.12, 0.09, 0.012, "#7A8494", rot=r.uniform(0, 90))
        chair(0.85, 0.1, 30, "#E5484D", tipped=True)
        for i in range(5):                                                                       # the queue, everywhere
            person(-0.5 + i * 0.22 + r.uniform(-0.08, 0.08), 0.62 - abs(i - 2) * 0.12, r.uniform(-40, 40), top=r.choice(["#FF8A1E", "#2F80ED", "#27AE60"]))
        cyl(0.88, -0.85, 0, 0.08, 0.2, "#5B6170", verts=20)
        for i in range(4):
            sph(0.88 + r.uniform(-0.06, 0.06), -0.85 + r.uniform(-0.06, 0.06), 0.22 + r.uniform(0, 0.05), 0.035, "#FAFAF5", kind="matte")
        if s == 1:
            red_tag(0.82, 0.04, 0.08); red_tag(-0.86, 0.42, 0.3); red_tag(-0.22, -0.32, 0.23)
        return
    for x, y in [(-0.35, 0.15), (0.35, 0.15), (-0.35, -0.45), (0.35, -0.45)]:
        table(x, y, 0.5, 0.3, 0, "#F7F4EE")
        for dx in (-0.12, 0.12):
            chair(x + dx, y - 0.2, 180, "#E5484D"); chair(x + dx, y + 0.2, 0, "#E5484D")
    for i in range(3):
        person(-0.62 + i * 0.2, 0.6, 0, top=["#FF8A1E", "#2F80ED", "#27AE60"][i])
    cyl(0.88, -0.85, 0, 0.08, 0.2, "#5B6170", verts=20)
    if s >= 3:
        for i in range(3):
            cone(-0.95 + i * 0.25, 0.45, 0.0, 0.06, 0.0, 0.004, "#27AE60", rot=(0, 0, 0))
        for i in range(3):
            box(-0.82 + i * 0.25, 0.45, 0, 0.12, 0.04, 0.004, "#27AE60", bevel=0)
        board_on_wall(0.0, 1.05, 0.42, 0.6, 0.3, "#1E2230", "#7B5B3A")
        for i in range(4):
            box(-0.16, 0.98, 0.48 + i * 0.06, 0.2, 0.006, 0.02, ["#F2C94C", "#FFFFFF", "#FFFFFF", "#27AE60"][i], bevel=0)
            box(0.14, 0.98, 0.48 + i * 0.06, 0.16, 0.006, 0.02, "#FFFFFF", bevel=0)
        box(0.1, -0.15, 0, 1.3, 1.1, 0.003, "#BFD7EA", bevel=0)
    if s >= 4:
        for x in np.arange(-0.85, 0.2, 0.25):
            cyl(x, 0.42, 0, 0.018, 0.2, "#8C949F", kind="metal", verts=12)
        box(-0.35, 0.42, 0.15, 1.0, 0.012, 0.035, "#E5484D", bevel=0)                             # queue rail
        box(0.9, 0.35, 0, 0.14, 0.3, 0.4, "#8C949F", kind="metal", bevel=0.01)                     # tray return rack
        for k in range(4):
            box(0.82, 0.35, 0.06 + k * 0.09, 0.02, 0.28, 0.01, "#5B6170", bevel=0)
        for i, c in enumerate(["#27AE60", "#2F80ED", "#5B6170"]):
            cyl(0.55 + i * 0.16, -0.88, 0, 0.065, 0.2, c, verts=20)


def deliveries(s):
    platform("#9A9A94")
    box(-0.02, 1.0, 0, 2.2, 0.14, 0.9, "#C7CDD6", bevel=0.006)                                   # the warehouse wall
    box(0.35, 0.92, 0, 0.62, 0.02, 0.6, "#8C949F", kind="metal", bevel=0)                         # roller door
    for k in range(10):
        box(0.35, 0.91, 0.03 + k * 0.06, 0.6, 0.012, 0.008, "#6E7682", bevel=0)
    a = 0 if s >= 2 else 14
    lx, ly = (0.35, 0.3) if s >= 2 else (0.25, 0.25)
    ca, sa = math.cos(math.radians(90 + a)), math.sin(math.radians(90 + a))
    box(lx, ly, 0.08, 0.5, 0.9, 0.45, "#F2F2F2", rot=a, bevel=0.02)                              # the lorry's box, backed up
    box(lx - 0.62 * ca, ly - 0.62 * sa, 0.06, 0.46, 0.3, 0.36, "#2F80ED", rot=a, bevel=0.04)     # cab
    for d in (-0.25, 0.1, -0.62):
        for side in (-0.22, 0.22):
            cx = lx + d * ca + side * math.cos(math.radians(a)) * 1
            cy = ly + d * sa + side * math.sin(math.radians(a))
            cyl(cx, cy, 0.07, 0.07, 0.06, "#17181C", axis="x", rot=a, kind="matte", verts=16)
    r = random.Random(9)
    if s < 2:
        for i in range(6):
            x, y = r.uniform(-0.9, -0.2), r.uniform(-0.9, 0.6)
            pallet(x, y, r.uniform(0, 90), load=r.choice([0.08, 0.16, 0.22]))
        for i in range(4):
            box(r.uniform(-0.6, 0.8), r.uniform(-0.9, -0.4), 0, 0.12, 0.1, 0.1, "#C9A46A", rot=r.uniform(0, 90), tilt=(r.uniform(-20, 20), 0), kind="matte")
        box(0.75, -0.45, 0, 0.3, 0.1, 0.05, "#F2C94C", rot=40); cyl(0.65, -0.55, 0, 0.012, 0.3, "#2B2F3A", tilt=(20, 0, 40))
        if s == 1:
            for x, y in [(-0.8, -0.7), (-0.4, 0.4), (0.0, -0.75), (0.72, -0.5)]:
                red_tag(x, y, 0.12)
        return
    for i in range(3):
        for j in range(2):
            pallet(-0.75 + j * 0.34, 0.45 - i * 0.32, 0, load=0.16)
    if s >= 3:
        for (x0, y0, x1, y1) in [(-0.95, 0.65, -0.25, 0.65), (-0.95, -0.55, -0.25, -0.55), (-0.95, 0.65, -0.95, -0.55), (-0.25, 0.65, -0.25, -0.55)]:
            paint(x0, y0, x1, y1, 0.025, "#F2C94C")
        text(-0.6, -0.68, 0.003, "GOODS IN", 0.07, "#F2C94C", rot=(0, 0, 0), depth=0.002)
        box(-0.6, -0.85, 0, 0.5, 0.18, 0.003, "#E5484D", bevel=0)
        text(-0.6, -0.85, 0.004, "QUARANTINE", 0.05, "#FFFFFF", rot=(0, 0, 0), depth=0.002)
        box(0.35, 0.92, 0.66, 0.16, 0.02, 0.14, "#2F80ED", bevel=0.01)
        text(0.35, 0.905, 0.73, "1", 0.1, "#FFFFFF")
        box(0.85, -0.1, 0, 0.18, 2.0, 0.004, "#27AE60", bevel=0)
    if s >= 4:
        for side in (-0.26, 0.26):
            box(0.35 + side, 0.88, 0.08, 0.08, 0.06, 0.14, "#14161C", bevel=0.02)                   # dock bumpers
        for side in (-0.24, 0.24):
            box(lx + side, -0.12, 0, 0.07, 0.07, 0.05, "#F2C94C", bevel=0.01)                       # wheel chocks
        cyl(0.75, 0.85, 0, 0.015, 0.5, "#8C949F", kind="metal", verts=8)
        box(0.75, 0.84, 0.5, 0.08, 0.05, 0.18, "#1E2230", bevel=0.01)
        sph(0.75, 0.81, 0.63, 0.025, "#E5484D", kind="glow"); sph(0.75, 0.81, 0.56, 0.025, "#2A2E36")
        for y in np.arange(-0.9, 0.8, 0.3):
            cyl(0.74, y, 0, 0.02, 0.22, "#F2C94C", verts=12)
        box(0.74, -0.05, 0.18, 0.02, 1.75, 0.03, "#F2C94C", bevel=0.005)


def stores(s):
    platform("#B8B8B0"); walls("#E4E6EA")
    def rack(x, y, rot):
        horiz = rot == 0
        L = 1.4
        for t in (-L / 2, L / 2):
            px, py = (x + t, y) if horiz else (x, y + t)
            box(px, py, 0, 0.03, 0.03, 0.7, "#2F5AA8", bevel=0.004)
        for z in (0.0, 0.24, 0.48):
            box(x, y, z + 0.02, L if horiz else 0.28, 0.28 if horiz else L, 0.02, "#FF8A1E", bevel=0.004)
        return [(x + (t if horiz else 0), y + (0 if horiz else t), z) for z in (0.04, 0.28, 0.52) for t in np.linspace(-L / 2 + 0.14, L / 2 - 0.14, 5)]
    slots = rack(0.1, 0.84, 0) + rack(-0.84, -0.05, 90)
    r = random.Random(11)
    if s < 2:
        for (x, y, z) in slots:
            if r.random() < 0.75:
                w, h = r.choice([(0.14, 0.1), (0.2, 0.16), (0.1, 0.06)])
                box(x + r.uniform(-0.04, 0.04), y + r.uniform(-0.04, 0.04), z, w, w * 0.8, h, r.choice(["#C9A46A", "#B88A50", "#DCC08A"]), rot=r.uniform(-30, 30), kind="matte")
        for i in range(6):
            box(r.uniform(-0.5, 0.8), r.uniform(-0.8, 0.4), 0, 0.14, 0.12, 0.1, r.choice(["#C9A46A", "#B88A50"]), rot=r.uniform(0, 90), kind="matte")
        box(0.55, 0.45, 0, 0.06, 0.32, 0.7, "#9AA0AA", tilt=(18, 0), kind="metal")             # a ladder leaning
        if s == 1:
            for i in range(4):
                red_tag(r.uniform(-0.5, 0.8), r.uniform(-0.8, 0.4), 0.1)
        return
    cols = ["#2F80ED", "#E5484D", "#F2C94C", "#27AE60"]
    for k, (x, y, z) in enumerate(slots):
        c = cols[(k // 5) % 4] if s >= 3 else "#C9A46A"
        if s >= 4 and k % 5 in (1, 3):
            box(x - 0.035, y, z, 0.09, 0.14, 0.09, c, bevel=0.01); box(x + 0.035, y, z, 0.09, 0.14, 0.09, c, bevel=0.01)
            box(x + 0.06, y - 0.075, z + 0.06, 0.04, 0.004, 0.05, "#F2C94C" if c != "#F2C94C" else "#FFFFFF", bevel=0)
        else:
            box(x, y, z, 0.18, 0.15, 0.1, c, bevel=0.01, kind="plastic" if s >= 3 else "matte")
        if s >= 3:
            front = (x, y - 0.08) if y > 0.5 else (x + 0.08, y)
            box(front[0], front[1], z + 0.01, 0.06 if y > 0.5 else 0.004, 0.004 if y > 0.5 else 0.06, 0.03, "#FFFFFF", bevel=0)
    if s >= 3:
        for (x0, y0, x1, y1) in [(0.2, -0.3, 0.85, -0.3), (0.2, -0.85, 0.85, -0.85), (0.2, -0.3, 0.2, -0.85), (0.85, -0.3, 0.85, -0.85)]:
            paint(x0, y0, x1, y1, 0.025, "#F2C94C")
        box(0.52, -0.58, 0, 0.36, 0.22, 0.04, "#5B6170", bevel=0.01, kind="metal")                  # the trolley's spot
        for (x, y) in [(0.36, -0.68), (0.68, -0.68), (0.36, -0.48), (0.68, -0.48)]:
            cyl(x, y, 0, 0.03, 0.03, "#17181C", verts=12)
        text(0.52, -0.92, 0.003, "TROLLEY", 0.06, "#F2C94C", rot=(0, 0, 0), depth=0.002)
    if s >= 4:
        cyl(-0.3, -0.85, 0, 0.015, 0.36, "#8C949F", kind="metal", verts=8)
        screen(-0.3, -0.86, 0.32, 0.16, 0.12, stand=False, tick=False)


def scaffold_yard(s):
    platform("#8F8A7C")
    r = random.Random(13)
    if s < 2:
        for i in range(14):                                                                       # tubes in a heap
            x, y, a = r.uniform(-0.5, 0.3), r.uniform(-0.3, 0.5), r.uniform(0, 180)
            cyl(x, y, 0.03 + r.uniform(0, 0.12), 0.022, r.uniform(0.6, 1.3), "#B8BEC6", kind="metal", verts=12, tilt=(90, r.uniform(-8, 8), a))
        cyl(0.55, -0.55, 0.05, 0.022, 0.9, "#B8BEC6", kind="metal", verts=12, tilt=(90, 30, 20))   # a bent one, sort of
        for i in range(6):                                                                        # boards everywhere
            box(r.uniform(-0.8, 0.8), r.uniform(-0.85, 0.85), 0, 0.9, 0.11, 0.03, "#C98F4A", rot=r.uniform(0, 180), tilt=(0, r.uniform(-6, 6)), kind="matte")
        for i in range(12):
            sph(0.6 + r.uniform(-0.15, 0.15), 0.55 + r.uniform(-0.15, 0.15), 0.03, 0.035, "#3F454F", kind="metal")
        if s == 1:
            red_tag(0.55, -0.55, 0.1); red_tag(-0.6, -0.6, 0.05); red_tag(0.2, 0.75, 0.05); red_tag(-0.2, 0.0, 0.2)
        return
    lens = [(1.6, "#E5484D", "6m"), (1.1, "#2F80ED", "4m"), (0.7, "#F2C94C", "2m")]
    for i, (L, c, lab) in enumerate(lens):
        y = 0.75 - i * 0.42
        for x in (-0.6, 0.0, 0.6) if L > 1.2 else ((-0.4, 0.3) if L > 0.9 else (-0.25, 0.25)):
            box(x, y, 0, 0.05, 0.3, 0.32, "#2F3A56", kind="metal", bevel=0.006)
        for k in range(8):
            cyl(-0.0 if L > 1.2 else (-0.05 if L > 0.9 else 0.0), y - 0.1 + (k % 4) * 0.065, 0.32 + (k // 4) * 0.045, 0.022, L, "#B8BEC6", axis="x", kind="metal", verts=12)
            if s >= 3:
                for end in (-1, 1):
                    cyl((0 if L > 1.2 else (-0.05 if L > 0.9 else 0.0)) + end * L / 2, y - 0.1 + (k % 4) * 0.065, 0.32 + (k // 4) * 0.045, 0.024, 0.05, c, axis="x", verts=12)
        if s >= 3:
            sign_post(0.92, y - 0.05, 0, c, lab, h=0.38)
        if s >= 4:
            for end in (-1, 1):
                box((0 if L > 1.2 else (-0.05 if L > 0.9 else 0.0)) + end * (L / 2 + 0.05), y, 0.3, 0.04, 0.32, 0.14, "#2F3A56", kind="metal", bevel=0.006)
            box(-0.6 if L > 1.2 else -0.4, y - 0.16, 0.2, 0.05, 0.008, 0.07, "#27AE60", bevel=0.003)
    for k in range(5):                                                                            # boards stacked
        box(-0.35, -0.7, k * 0.032, 1.2, 0.3, 0.03, "#C98F4A", kind="matte", bevel=0.004)
    for i, c in enumerate(["#5B6170", "#5B6170"]):
        cyl(0.55 + i * 0.2, -0.72, 0, 0.08, 0.16, c, verts=20)
    if s >= 3:
        paint(-1.0, -0.42, 1.0, -0.42, 0.03, "#F2C94C"); paint(-1.0, -0.98, 1.0, -0.98, 0.03, "#F2C94C")
    if s >= 4:
        for x in np.arange(-1.0, 1.05, 0.25):
            cyl(x, -1.02, 0, 0.015, 0.2, "#F2C94C", verts=8)
        box(0, -1.02, 0.17, 2.0, 0.02, 0.025, "#F2C94C", bevel=0.004)
        for i in range(2):
            box(0.55 + i * 0.2, -0.8, 0.1, 0.09, 0.004, 0.04, "#FFFFFF", bevel=0)


# ------------------------------------------------------------------ paperwork: an office corner, one hero prop each

TINT = {"clocking": ("#DCEFFA", "#6F8FA6"), "timesheets": ("#DCEFFA", "#6F8FA6"), "expenses": ("#DCEFFA", "#6F8FA6"),
        "vetting": ("#F9E1EB", "#8E7290"), "inductions": ("#F9E1EB", "#8E7290"), "toolbox": ("#FDEBD3", "#8E8270"), "permits": ("#FDEBD3", "#8E8270")}


def office(s, hero):
    wall, floor = TINT[hero]
    platform(floor); walls(wall, skirting="#5B6170")
    table(-0.15, 0.6, 0.9, 0.38, 0, "#E8DCC6", h=0.24)
    chair(-0.15, 0.25, 180, "#2B2F3A")
    box(-0.86, 0.2, 0, 0.24, 0.4, 0.5, "#B0BAC6", kind="metal", bevel=0.006)                    # a filing cabinet
    for k in range(3):
        box(-0.735, 0.2, 0.06 + k * 0.16, 0.01, 0.3, 0.1, "#9AA4B2", kind="metal", bevel=0.003)
    r = random.Random(sum(map(ord, hero)))
    piles = {0: 4, 1: 3, 2: 2, 3: 1, 4: 0}[s]
    for i in range(piles):
        paper_pile(-0.45 + i * 0.18, 0.62, 0.27, 6 + 2 * (piles - i), seed=i + s)
    if s == 0:
        paper_pile(-0.55, -0.35, 0.0, 7, spread=0.22, seed=3)
        for i in range(7):
            crumple(r.uniform(-0.8, 0.0), r.uniform(-0.85, 0.1), seed=i)
        for i in range(9):
            box(r.uniform(-0.9, 0.6), 1.005, r.uniform(0.3, 0.7), 0.06, 0.006, 0.06, r.choice(["#F2E35C", "#F7A6C8", "#9ED8F2"]), bevel=0)
    if s == 1:
        for i in range(3):
            crumple(r.uniform(-0.8, 0.0), r.uniform(-0.85, 0.1), seed=i)
    if s >= 1:
        board_on_wall(-0.25, 1.05, 0.38, 0.7, 0.34)
        flow_chart(-0.25, 1.05, 0.4)
    if s >= 2:
        box(-0.86, 0.2, 0.5, 0.24, 0.4, 0.02, "#B0BAC6", kind="metal")
        for i, c in enumerate(["#2F80ED", "#2F80ED", "#27AE60"]):
            box(-0.86, 0.07 + i * 0.09, 0.52, 0.16, 0.06, 0.2, c, bevel=0.008)
            if i < 2:
                text(-0.775, 0.07 + i * 0.09, 0.62, "SOP", 0.03, "#FFFFFF", rot=(90, 0, 90))
        box(-0.15, 0.55, 0.27, 0.16, 0.2, 0.01, "#FFFFFF", bevel=0, kind="matte")
        box(-0.15, 0.55, 0.28, 0.12, 0.03, 0.002, "#2F80ED", bevel=0)
    if s >= 3:
        box(0.18, 0.66, 0.27, 0.14, 0.02, 0.18, "#FFFFFF", tilt=(-12, 0), bevel=0.006)            # a quick guide on a stand
        for k in range(3):
            box(0.18, 0.645, 0.3 + k * 0.045, 0.1, 0.004, 0.025, ["#E5484D", "#F2C94C", "#27AE60"][k], tilt=(-12, 0), bevel=0)
        board_on_wall(-1.06, -0.45, 0.36, 0.4, 0.3, "#FFFFFF", "#2F80ED", side="left")
        for k in range(3):
            box(-0.99, -0.58 + k * 0.13, 0.48, 0.006, 0.09, 0.09, ["#2F80ED", "#F2C94C", "#27AE60"][k], bevel=0)
    if s >= 4:
        screen(-0.35, 0.72, 0.27, 0.36, 0.22)
    HERO[hero](s)


def kiosk(x, y, col="#27AE60", w=0.22, h=0.16, rot=0):
    """A screen on a post: the automated version of whatever the paper was."""
    box(x, y, 0, 0.18, 0.18, 0.02, "#5B6170", bevel=0.006)
    cyl(x, y, 0.02, 0.022, 0.4, "#8C949F", kind="metal", verts=12)
    box(x, y, 0.4, w + 0.04, 0.05, h + 0.04, "#1E2230", rot=rot, bevel=0.012, tilt=(-15, 0))
    box(x, y - 0.03, 0.42, w, 0.01, h, col, rot=rot, kind="glow", bevel=0, tilt=(-15, 0))


def hero_clock(s):
    if s < 4:
        box(0.55, -0.35, 0, 0.22, 0.18, 0.36, "#5B6170", bevel=0.01)                              # the clock-in machine
        box(0.55, -0.35, 0.36, 0.32, 0.22, 0.28, "#8C949F", kind="metal", bevel=0.02)
        cyl(0.55, -0.47, 0.54, 0.085, 0.03, "#FFFFFF", axis="y", verts=32)
        box(0.55, -0.49, 0.53, 0.008, 0.004, 0.06, "#14161C", bevel=0)
        box(0.48, -0.47, 0.4, 0.1, 0.02, 0.012, "#14161C", bevel=0)                                  # card slot
        box(0.88, -0.1, 0, 0.18, 0.06, 0.6, "#7B5B3A", bevel=0.008)                                  # the card rack
        for k in range(6 if s < 2 else 4):
            box(0.85, -0.14, 0.12 + k * 0.075, 0.14, 0.01, 0.06, "#F4E7C6", bevel=0)
        if s == 0:
            r = random.Random(2)
            for i in range(14):
                box(0.45 + r.uniform(-0.35, 0.4), -0.55 + r.uniform(-0.3, 0.35), 0.0, 0.08, 0.13, 0.004, "#F4E7C6", rot=r.uniform(0, 90), bevel=0)
        elif s == 1:
            for i in range(4):
                box(0.3 + i * 0.12, -0.75, 0.0, 0.08, 0.13, 0.004, "#F4E7C6", rot=i * 20, bevel=0)
    else:
        kiosk(0.6, -0.3)
        for i in range(3):
            person(0.35 - i * 0.2, -0.55 - i * 0.1, 30, top="#FF8A1E", hat="#FFFFFF")


def hero_timesheets(s):
    n = [12, 9, 6, 3, 0][s]
    for i in range(n):
        box(0.55, -0.4, i * 0.022, 0.32, 0.4, 0.02, "#FFFFFF", rot=(i * 7) % 24 - 12, bevel=0, kind="matte")
    if n:
        box(0.55, -0.4, n * 0.022, 0.32, 0.4, 0.002, "#EAF2FF", bevel=0)
        for k in range(6):
            box(0.55, -0.55 + k * 0.05, n * 0.022 + 0.002, 0.26, 0.012, 0.002, "#9AA4B2", bevel=0)
        text(0.55, -0.55 + 0.32, n * 0.022 + 0.005, "TIMESHEET", 0.035, "#2F80ED", rot=(0, 0, 0), depth=0.001)
    if s >= 4:
        kiosk(0.6, -0.35, "#2F80ED", 0.26, 0.18)


def hero_expenses(s):
    r = random.Random(4)
    n = [22, 14, 8, 3, 0][s]
    if s < 4:
        box(0.55, -0.35, 0, 0.36, 0.24, 0.14, "#C9A46A", bevel=0.01, kind="matte")                     # a shoebox of receipts
    for i in range(n):
        box(0.55 + r.uniform(-0.3, 0.3), -0.45 + r.uniform(-0.3, 0.3), r.uniform(0, 0.02) + (0.14 if i < n // 3 else 0), 0.07, 0.16, 0.004, "#FAFAF0", rot=r.uniform(0, 180), bevel=0)
    box(0.18, 0.55, 0.27, 0.1, 0.15, 0.025, "#2B2F3A", bevel=0.008)                                  # calculator
    if s >= 4:
        box(0.55, -0.4, 0.0, 0.16, 0.3, 0.025, "#1E2230", rot=15, bevel=0.012)                       # a phone, scanning
        box(0.55, -0.4, 0.025, 0.14, 0.26, 0.002, "#27AE60", rot=15, kind="glow", bevel=0)
        box(0.8, -0.55, 0.0, 0.07, 0.16, 0.004, "#FAFAF0", rot=40, bevel=0)


def hero_vetting(s):
    for i in range([5, 4, 3, 2, 0][s]):
        box(0.3 + i * 0.13, -0.65, i * 0.016, 0.2, 0.14, 0.016, "#6E2C5C", rot=i * 12 - 10, bevel=0.004)  # passports
        box(0.3 + i * 0.13, -0.65, i * 0.016 + 0.016, 0.06, 0.06, 0.002, "#F2C94C", rot=i * 12 - 10, bevel=0)
    box(0.72, -0.25, 0, 0.36, 0.26, 0.22, "#B0BAC6", kind="metal", bevel=0.01)                      # a tray of ID badges
    for i in range([9, 7, 5, 3, 1][s]):
        box(0.72, -0.25, 0.22 + i * 0.024, 0.24, 0.16, 0.02, "#E3F1FC", rot=(i * 23) % 40 - 20, bevel=0.005)
        box(0.66, -0.25, 0.24 + i * 0.024, 0.07, 0.08, 0.002, "#EC407A", rot=(i * 23) % 40 - 20, bevel=0)
    if s >= 4:
        kiosk(0.4, -0.5, "#27AE60")


def hero_inductions(s):
    board_on_wall(0.55, 1.05, 0.34, 0.6, 0.4, "#FFFFFF" if s < 4 else "#2F80ED", "#2B2F3A")
    if s < 4:
        box(0.55, 0.98, 0.42, 0.4, 0.006, 0.24, "#EC407A" if s >= 2 else "#DDDDDD", bevel=0)
    r = random.Random(8)
    for i in range(6):
        if s < 2:
            chair(0.35 + r.uniform(-0.35, 0.5), -0.35 + r.uniform(-0.45, 0.35), r.uniform(0, 360), "#EC407A")
        else:
            chair(0.3 + (i % 3) * 0.22, -0.15 - (i // 3) * 0.3, 0, "#EC407A")
    if s >= 4:
        kiosk(-0.4, -0.6, "#EC407A")


def hero_toolbox(s):
    box(0.62, -0.62, 0, 0.42, 0.22, 0.2, "#E5484D", bevel=0.016)                                    # the toolbox
    box(0.62, -0.62, 0.2, 0.16, 0.03, 0.07, "#2B2F3A", bevel=0.008)
    for i in range(4):
        if s < 2:
            r = random.Random(i)
            person(r.uniform(-0.6, 0.3), r.uniform(-0.8, 0.0), r.uniform(0, 360), top="#FF8A1E", hat=None, phone=i % 2 == 0)
        else:
            person(-0.45 + i * 0.22, -0.35, 0, top="#FF8A1E", hat=["#FFFFFF", "#F2C94C", "#2F80ED", "#FFFFFF"][i])
    if s < 4:
        cyl(0.85, -0.2, 0, 0.015, 0.42, "#5B6170", kind="metal", verts=8)                            # the sign-in sheet
        box(0.85, -0.22, 0.42, 0.2, 0.02, 0.26, "#7B5B3A", bevel=0.006, tilt=(-12, 0))
        box(0.85, -0.235, 0.44, 0.16, 0.004, 0.2, "#FFFFFF", bevel=0, tilt=(-12, 0))
    else:
        kiosk(0.85, -0.2, "#FF9800")


def hero_permits(s):
    box(0.55, -0.3, 0, 0.6, 0.12, 0.04, "#2B2F3A", bevel=0.01)                                      # the permit board, on feet
    for x in (0.3, 0.8):
        cyl(x, -0.3, 0.04, 0.015, 0.3, "#5B6170", kind="metal", verts=8)
    box(0.55, -0.3, 0.3, 0.62, 0.04, 0.44, "#2B2F3A", bevel=0.01)
    r = random.Random(12)
    if s < 4:
        for k in range(8):
            x = 0.33 + (k % 4) * 0.145 + (r.uniform(-0.04, 0.04) if s < 2 else 0)
            z = 0.36 + (k // 4) * 0.2 + (r.uniform(-0.04, 0.04) if s < 2 else 0)
            box(x, -0.325, z, 0.11, 0.008, 0.15, ["#E5484D", "#27AE60", "#F2C94C", "#2F80ED"][k % 4] if s >= 3 else "#FFFFFF", rot=r.uniform(-12, 12) if s < 2 else 0, bevel=0)
        if s == 0:
            for i in range(5):
                box(0.55 + r.uniform(-0.35, 0.35), -0.65 + r.uniform(-0.2, 0.2), 0, 0.11, 0.15, 0.004, "#FFFFFF", rot=r.uniform(0, 90), bevel=0)
    else:
        box(0.55, -0.325, 0.34, 0.56, 0.008, 0.38, "#FF9800", kind="glow", bevel=0)
        for k in range(4):
            box(0.55, -0.33, 0.4 + k * 0.08, 0.46, 0.004, 0.04, "#FFFFFF", bevel=0)


HERO = {"clocking": hero_clock, "timesheets": hero_timesheets, "expenses": hero_expenses, "vetting": hero_vetting,
        "inductions": hero_inductions, "toolbox": hero_toolbox, "permits": hero_permits}


# ------------------------------------------------------------------ leadership

def standup(s):
    platform("#A7A69F")
    box(0.55, 0.75, 0, 0.6, 0.4, 0.5, "#8C949F", kind="metal", bevel=0.01)                         # the work area: a machine
    cyl(0.55, 0.75, 0.5, 0.1, 0.2, "#F2C94C", verts=20)
    r = random.Random(15)
    hats = ["#FFFFFF", "#F2C94C", "#2F80ED", "#F2C94C", "#FFFFFF"]
    if s < 2:
        for i in range(5):
            person(r.uniform(-0.8, 0.3), r.uniform(-0.8, 0.2), r.uniform(0, 360), top=r.choice(["#FF8A1E", "#27AE60"]), hat=None, phone=(i % 2 == 0))
        for i in range(3):
            cyl(r.uniform(-0.8, 0.3), r.uniform(-0.8, 0.2), 0, 0.025, 0.05, "#FFFFFF", verts=12)
    else:
        for i in range(5):
            a = math.radians(200 + i * 35)
            person(-0.35 + 0.42 * math.cos(a), -0.15 + 0.42 * math.sin(a) + 0.0, (i - 2) * -25, top="#FF8A1E", hat=hats[i] if s >= 3 else None)
    if s >= 1:
        cyl(-0.55, 0.55, 0, 0.012, 0.55, "#5B6170", kind="metal", verts=8, tilt=(10, 0, 0))            # flipchart
        box(-0.55, 0.52, 0.32, 0.36, 0.02, 0.4, "#FFFFFF", bevel=0.005)
        for k in range(4):
            box(-0.55, 0.505, 0.42 + k * 0.07, 0.26, 0.004, 0.02, "#2F80ED" if k == 3 else "#9AA4B2", bevel=0)
    if s >= 2:
        for x in (-0.25, 0.4):
            cyl(-0.075 + x * 0.6, 0.48, 0, 0.015, 0.4, "#5B6170", kind="metal", verts=8)
        sqdcp(-0.0, 0.56, 0.4, w=0.6, h=0.34)
    if s >= 3:
        for i in range(6):                                                                         # footprints to the work
            x, y = 0.2 + i * 0.07, 0.1 + i * 0.09
            box(x, y, 0, 0.035, 0.06, 0.003, "#F2C94C", rot=-35, bevel=0)
    if s >= 4:
        clock(0.0, 0.56, 0.86)
        box(-0.12, -0.38, 0.17, 0.07, 0.01, 0.09, "#7B5B3A", bevel=0.003)                           # leader's checklist
        box(-0.12, -0.39, 0.18, 0.055, 0.002, 0.07, "#FFFFFF", bevel=0)


def boardroom(s):
    platform("#6E5A4A"); walls("#E9E4DC")
    window(0.55, 1.05, 0.3, 0.6, 0.36)
    box(0.0, 0.0, 0.2, 1.2, 0.5, 0.03, "#7B5B3A", bevel=0.012)                                      # the long table
    for x in (-0.5, 0.5):
        box(x, 0, 0, 0.08, 0.36, 0.2, "#5A4230", bevel=0.01)
    r = random.Random(17)
    seats = [(x, y, 0 if y < 0 else 180) for x in (-0.4, 0.0, 0.4) for y in (-0.38, 0.38)]
    for (x, y, a) in seats:
        if s < 2:
            chair(x + r.uniform(-0.12, 0.12), y + r.uniform(-0.1, 0.15) * (1 if y > 0 else -1), a + r.uniform(-40, 40), "#2B2F3A")
        else:
            chair(x, y, a, "#2B2F3A")
    if s == 0:
        for i in range(4):
            box(r.uniform(-0.5, 0.5), r.uniform(-0.15, 0.15), 0.23, 0.18, 0.12, 0.012, "#2B2F3A", rot=r.uniform(-30, 30), bevel=0.004)
        paper_pile(0.2, 0.05, 0.23, 8, spread=0.15, seed=4)
        for i in range(5):
            cyl(r.uniform(-0.55, 0.55), r.uniform(-0.18, 0.18), 0.23, 0.025, 0.05, "#FFFFFF", verts=12)
    elif s == 1:
        paper_pile(0.2, 0.05, 0.23, 3, spread=0.05, seed=4)
    if s >= 1:
        board_on_wall(-0.35, 1.05, 0.35, 0.5, 0.3, "#1E2230", "#2B2F3A")
        for k in range(4):
            box(-0.35, 0.985, 0.42 + k * 0.055, 0.34, 0.006, 0.02, "#FFFFFF" if k else "#F2C94C", bevel=0)
    if s >= 2:
        sqdcp(-1.06, 0.1, 0.3, side="left", w=0.7, h=0.36)
    if s >= 3:
        board_on_wall(-1.06, -0.65, 0.35, 0.3, 0.3, "#E3F1FC", "#2F80ED", side="left")
        for k in range(5):
            box(-0.995, -0.76 + k * 0.05, 0.42 + (k % 2) * 0.12, 0.006, 0.035, 0.035, "#F2C94C", bevel=0)
        for k in range(3):
            sph(0.95, -0.5 + k * 0.16, 0.42, 0.055, ["#FFFFFF", "#F2C94C", "#2F80ED"][k], scale=(1, 1, 0.7))
            cyl(0.98, -0.5 + k * 0.16, 0.42, 0.006, 0.06, "#8C949F", axis="x", kind="metal", verts=8)
    if s >= 4:
        clock(0.05, 1.05, 0.62)
        box(0.0, -0.1, 0.23, 0.2, 0.14, 0.012, "#1E2230", bevel=0.004)
        box(0.0, -0.1, 0.242, 0.17, 0.11, 0.002, "#27AE60", kind="glow", bevel=0)
        box(-0.35, 0.985, 0.25, 0.3, 0.006, 0.06, "#FFFFFF", bevel=0)


SCENES = {
    "carpark": car_park, "welfare": welfare, "canteen": canteen, "deliveries": deliveries, "stores": stores, "scaffold": scaffold_yard,
    "clocking": lambda s: office(s, "clocking"), "timesheets": lambda s: office(s, "timesheets"), "expenses": lambda s: office(s, "expenses"),
    "vetting": lambda s: office(s, "vetting"), "inductions": lambda s: office(s, "inductions"), "toolbox": lambda s: office(s, "toolbox"),
    "permits": lambda s: office(s, "permits"), "standup": standup, "boardroom": boardroom}


def studio(w, h):
    sc = stage.reset()
    sc.render.resolution_x = w; sc.render.resolution_y = h
    sc.render.use_border = False
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.image_settings.color_depth = "8"
    cam = sc.camera
    cam.data.type = "ORTHO"; cam.data.ortho_scale = 3.28
    az, el = np.radians(34), np.radians(36)
    d = Vector((np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)))
    target = Vector((0.0, 0.08, 0.26))
    cam.location = target + d * 30; cam.data.clip_end = 100
    cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    for ob in sc.objects:
        if ob.type == "LIGHT" and ob.name != "key":
            ob.data.use_shadow = False
        elif ob.type == "LIGHT":
            ob.rotation_euler = (-Vector((-0.45, -0.55, 1.1)).normalized()).to_track_quat("-Z", "Y").to_euler()
            ob.data.angle = np.radians(18)
    return sc


def render(sid, s, w, h):
    studio(w, h)
    MATS.clear()
    SCENES[sid](s)
    bpy.context.scene.render.filepath = f"{OUT}/{sid}_{s}.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    preview = "preview" in args
    ids = [a for a in args if a in SCENES] or list(SCENES)
    stages = [int(a[1:]) for a in args if a.startswith("s") and a[1:].isdigit()] or [0, 1, 2, 3, 4]
    w, h = (360, 270) if preview else (640, 480)
    for sid in ids:
        t = time.time()
        for s in stages:
            render(sid, s, w, h)
        print(f"== {sid} {time.time() - t:.0f}s", flush=True)
