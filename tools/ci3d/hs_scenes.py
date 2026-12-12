"""Improvement scenes for the HSEQ board: a diorama for each of its 15 process squares, in five stages. Stage 0 is how
it is; stages 1-4 follow the HSEQ culture ladder (Reactive, Calculative, Proactive, Generative). Same studio, camera
and building blocks as the CI board's scenes. Run with Blender's Python: hs_scenes.py [preview] [ids...] [s0..s4]"""
import sys, os, time, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes as K
from scenes import box, cyl, sph, cone, text, paint, platform, walls, window, person, pallet, traffic_cone, sign_post, chair, table, \
    paper_pile, crumple, board_on_wall, screen, clock, kiosk
import bpy

HV, HVO, BLUE = "#E8E23A", "#FF8A1E", "#3D6FD9"
OUT = os.path.join(K.WORK, "scenes")


# ------------------------------------------------------------------ props

def worker(x, y, rot=0, ppe=True, top=None, hat=None, phone=False, legs="#2F3A56"):
    person(x, y, rot, top=top or (HV if ppe else "#5B7BA8"), legs=legs, hat=(hat or "#FFFFFF") if ppe else None, phone=phone)


def fence(x0, y0, x1, y1, h=0.42, gap=None):
    """Heras-style panels between (x0, y0) and (x1, y1). gap: index of a missing panel."""
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, round(L / 0.36)); a = math.atan2(y1 - y0, x1 - x0)
    for i in range(n + 1):
        px, py = x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n
        box(px, py, 0, 0.09, 0.05, 0.03, "#5B6170", rot=math.degrees(a), bevel=0.008)
        cyl(px, py, 0.02, 0.012, h, "#AEB6C2", kind="metal", verts=8)
    for i in range(n):
        if gap is not None and i == gap:
            continue
        cx, cy = x0 + (x1 - x0) * (i + .5) / n, y0 + (y1 - y0) * (i + .5) / n
        for z in (0.04, h - 0.01):
            box(cx, cy, z, L / n, 0.012, 0.012, "#AEB6C2", rot=math.degrees(a), kind="metal", bevel=0)
        for k in range(5):
            f = (k + .5) / 5 - .5
            box(cx + math.cos(a) * f * L / n, cy + math.sin(a) * f * L / n, 0.04, 0.006, 0.006, h - 0.05, "#C2C8D2", kind="metal", bevel=0)
        for z in (0.16, 0.28):
            box(cx, cy, z, L / n, 0.006, 0.006, "#C2C8D2", rot=math.degrees(a), kind="metal", bevel=0)


def barrier(x0, y0, x1, y1, col="#E5484D"):
    """Plastic barriers: posts with a striped rail."""
    L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0)); n = max(1, round(L / 0.12))
    for i in range(2):
        px, py = (x0, y0) if i == 0 else (x1, y1)
        box(px, py, 0, 0.07, 0.07, 0.02, "#2B2F3A", bevel=0.006); cyl(px, py, 0.02, 0.014, 0.26, "#F4F4F4", verts=10)
    for k in range(n):
        f0 = k / n
        box(x0 + (x1 - x0) * (f0 + .5 / n), y0 + (y1 - y0) * (f0 + .5 / n), 0.2, L / n, 0.02, 0.05, col if k % 2 == 0 else "#F4F4F4", rot=a, bevel=0.004)


def tape(x0, y0, x1, y1, z=0.18):
    L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0)); n = max(1, round(L / 0.08))
    for k in range(n):
        box(x0 + (x1 - x0) * (k + .5) / n, y0 + (y1 - y0) * (k + .5) / n, z, L / n, 0.004, 0.025, "#E5484D" if k % 2 else "#F4F4F4", rot=a, bevel=0)


def stake(x, y, h=0.2):
    cyl(x, y, 0, 0.012, h, "#FF6A13", verts=8)


def cabin(x, y, w=0.8, d=0.5, h=0.5, col="#DADFE6", door=True, win=True, face="front"):
    box(x, y, 0, w, d, 0.05, "#5B6170", bevel=0.01)
    box(x, y, 0.05, w, d, h, col, bevel=0.012)
    box(x, y, 0.05 + h, w + 0.04, d + 0.04, 0.03, "#8C949F", bevel=0.008)
    if face == "front":
        if win:
            box(x - w * 0.22, y - d / 2 - 0.006, 0.25, 0.22, 0.012, 0.14, "#9FD3F0", kind="glass", bevel=0)
        if door:
            box(x + w * 0.28, y - d / 2 - 0.006, 0.05, 0.14, 0.012, 0.32, "#5B6170", bevel=0.004)


def turnstile(x, y, glow=None, rot=0):
    box(x, y, 0, 0.12, 0.18, 0.3, "#8C949F", rot=rot, kind="metal", bevel=0.012)
    for k in range(3):
        a = math.radians(rot + k * 120)
        box(x + 0.09 * math.cos(a), y + 0.09 * math.sin(a), 0.22, 0.16, 0.014, 0.014, "#C2C8D2", rot=rot + k * 120, kind="metal", bevel=0)
    if glow:
        box(x, y, 0.3, 0.1, 0.12, 0.02, glow, rot=rot, kind="glow", bevel=0)


def ladder(x, y, h, rot=0, lean=12, z=0.0, col="#C2C8D2"):
    a = math.radians(rot)
    for d in (-0.07, 0.07):
        box(x + d * math.cos(a), y + d * math.sin(a), z, 0.022, 0.022, h, col, rot=rot, tilt=(lean, 0), kind="metal", bevel=0.004)
    for k in range(int(h / 0.08)):
        zz = z + 0.06 + k * 0.08; off = (zz - z) * math.tan(math.radians(lean))
        box(x - math.sin(a) * off, y + math.cos(a) * off, zz, 0.14, 0.014, 0.014, col, rot=rot, kind="metal", bevel=0)


def tower(x, y, h=0.62, w=0.36, d=0.3, rails=True, col="#C2C8D2"):
    for dx in (-w / 2, w / 2):
        for dy in (-d / 2, d / 2):
            cyl(x + dx, y + dy, 0, 0.012, h + (0.2 if rails else 0), col, kind="metal", verts=8)
            cyl(x + dx, y + dy, 0, 0.025, 0.03, "#2B2F3A", verts=10)
    for z in (0.15, 0.35):
        box(x, y - d / 2, z, w, 0.01, 0.01, col, kind="metal", bevel=0); box(x, y + d / 2, z, w, 0.01, 0.01, col, kind="metal", bevel=0)
    box(x, y, h, w, d, 0.025, "#C9A46A", kind="matte", bevel=0.004)
    if rails:
        for z in (h + 0.1, h + 0.19):
            box(x, y - d / 2, z, w, 0.012, 0.012, "#F2C94C", bevel=0); box(x, y + d / 2, z, w, 0.012, 0.012, "#F2C94C", bevel=0)
            box(x - w / 2, y, z, 0.012, d, 0.012, "#F2C94C", bevel=0); box(x + w / 2, y, z, 0.012, d, 0.012, "#F2C94C", bevel=0)
        box(x, y - d / 2, h + 0.025, w, 0.008, 0.04, "#F2C94C", bevel=0)


def bottle(x, y, col="#2F80ED", h=0.26, tilt=None):
    cyl(x, y, 0, 0.035, h, col, verts=16, tilt=tilt)
    if not tilt:
        sph(x, y, h, 0.035, col, scale=(1, 1, 0.6)); cyl(x, y, h + 0.015, 0.012, 0.03, "#8C949F", kind="metal", verts=8)


def extinguisher(x, y, z=0.0, col="#E5484D"):
    cyl(x, y, z, 0.03, 0.15, col, verts=16); sph(x, y, z + 0.15, 0.03, col, scale=(1, 1, 0.6))
    box(x, y - 0.01, z + 0.17, 0.05, 0.012, 0.012, "#14161C", bevel=0); box(x, y - 0.032, z + 0.07, 0.04, 0.004, 0.025, "#F4F4F4", bevel=0)


def first_aid(x, y, z, side="back"):
    if side == "back":
        box(x, y - 0.05, z, 0.16, 0.05, 0.13, "#27AE60", bevel=0.01)
        box(x, y - 0.078, z + 0.04, 0.03, 0.004, 0.08, "#FFFFFF", bevel=0); box(x, y - 0.078, z + 0.065, 0.08, 0.004, 0.03, "#FFFFFF", bevel=0)
    else:
        box(x + 0.05, y, z, 0.05, 0.16, 0.13, "#27AE60", bevel=0.01)
        box(x + 0.078, y, z + 0.04, 0.004, 0.03, 0.08, "#FFFFFF", bevel=0); box(x + 0.078, y, z + 0.065, 0.004, 0.08, 0.03, "#FFFFFF", bevel=0)


def skip(x, y, col="#F2C94C", rot=0, fill=None, junk=0, seed=0, label=None, w=0.5, d=0.3):
    box(x, y, 0, w, d, 0.2, col, rot=rot, bevel=0.012)
    box(x, y, 0.2, w + 0.04, d + 0.02, 0.02, col, rot=rot, bevel=0.006)
    r = random.Random(seed)
    if fill:
        box(x, y, 0.2, w - 0.06, d - 0.06, 0.02, fill, rot=rot, kind="matte", bevel=0.004)
    for i in range(junk):
        box(x + r.uniform(-w / 2.6, w / 2.6), y + r.uniform(-d / 3, d / 3), 0.2 + r.uniform(0, 0.08), r.uniform(0.05, 0.12), r.uniform(0.03, 0.08), r.uniform(0.03, 0.07),
            r.choice(["#8C6A43", "#9AA0AA", "#5A5F6A", "#C9A46A", "#2F80ED", "#E5484D"]), rot=r.uniform(0, 90), bevel=0.004)
    if label:
        box(x, y - d / 2 - 0.006, 0.08, 0.2, 0.006, 0.08, "#FFFFFF", rot=rot, bevel=0)
        text(x, y - d / 2 - 0.012, 0.12, label, 0.045, "#14161C", rot=(90, 0, rot))


def generator(x, y, smoke=True):
    box(x, y, 0, 0.42, 0.26, 0.26, "#F2C94C", bevel=0.012); box(x, y, 0.26, 0.4, 0.24, 0.02, "#2B2F3A", bevel=0.004)
    cyl(x + 0.14, y + 0.06, 0.26, 0.02, 0.12, "#5B6170", kind="metal", verts=10)
    for k in range(4 if smoke else 0):
        sph(x + 0.14 + k * 0.05, y + 0.06 + k * 0.02, 0.42 + k * 0.08, 0.04 + k * 0.018, "#6A6E78", kind="matte")


def solar(x, y, z, w=0.5, d=0.3, tilt=25, rot=0):
    box(x, y, z, w, d, 0.02, "#1D3B6E", rot=rot, tilt=(tilt, 0), kind="glass", bevel=0.004)
    for k in range(1, 4):
        box(x - w / 2 + w * k / 4, y, z + 0.012, 0.006, d, 0.012, "#AEB6C2", rot=rot, tilt=(tilt, 0), bevel=0)


def crane(x, y, hook_x, hook_y, load_z=0.4, col="#F2C94C", lift=0.45):
    """A mobile crane at (x, y) with its boom slewed over the hook at (hook_x, hook_y)."""
    box(x, y, 0, 0.6, 0.3, 0.14, col, bevel=0.02)                                   # the carrier
    for dx in (-0.2, 0.2):
        for dy in (-0.16, 0.16):
            cyl(x + dx, y + dy, 0.06, 0.06, 0.05, "#17181C", axis="y", kind="matte", verts=16)
    box(x - 0.18, y, 0.14, 0.2, 0.26, 0.16, col, bevel=0.02)                         # the cab
    box(x - 0.24, y - 0.131, 0.18, 0.08, 0.006, 0.08, "#2A3444", kind="glass", bevel=0)
    bx, by, bz = x + 0.08, y, 0.26
    cyl(bx, by, 0.14, 0.1, 0.1, "#5B6170", verts=20)                                 # the slew ring
    yaw = math.atan2(hook_y - by, hook_x - bx); Dh = math.hypot(hook_x - bx, hook_y - by)
    tz = load_z + lift; ang = math.atan2(tz - bz, Dh); L = math.hypot(Dh, tz - bz)
    cx, cy, cz = bx + math.cos(yaw) * Dh / 2, by + math.sin(yaw) * Dh / 2, bz + (tz - bz) / 2
    bpy.ops.mesh.primitive_cube_add(size=1, location=(cx, cy, cz))
    o = bpy.context.active_object; o.scale = (L + 0.06, 0.08, 0.08)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.rotation_euler = (0, -ang, yaw); K._finish(o, col, "plastic", 0.01)
    cyl(hook_x, hook_y, load_z, 0.004, tz - load_z, "#2B2F3A", verts=6)
    box(hook_x, hook_y, load_z + 0.02, 0.035, 0.035, 0.05, "#E5484D", bevel=0.004)
    return hook_x, hook_y


def load(x, y, z, col="#8C949F", tilt=(0, 0)):
    box(x, y, z - 0.1, 0.34, 0.2, 0.1, col, kind="metal", tilt=tilt, bevel=0.006)
    for dx in (-0.14, 0.14):
        box((x + x + dx) / 2, y, z, abs(dx), 0.006, 0.006, "#2B2F3A", tilt=(0, 30 if dx > 0 else -30), bevel=0)


def poster(x, y, z, w, h, col, side="back", lines=3, line_col="#FFFFFF", head=None, head_col="#14161C"):
    if side == "back":
        box(x, y - 0.05, z, w, 0.008, h, col, bevel=0)
        for k in range(lines):
            box(x, y - 0.056, z + 0.03 + k * (h - 0.08) / max(1, lines), w * 0.7, 0.004, 0.02, line_col, bevel=0)
        if head:
            text(x, y - 0.06, z + h - 0.04, head, min(0.06, w / max(4, len(head)) * 1.6), head_col)
    else:
        box(x + 0.05, y, z, 0.008, w, h, col, bevel=0)
        for k in range(lines):
            box(x + 0.056, y, z + 0.03 + k * (h - 0.08) / max(1, lines), 0.004, w * 0.7, 0.02, line_col, bevel=0)
        if head:
            text(x + 0.06, y, z + h - 0.04, head, min(0.06, w / max(4, len(head)) * 1.6), head_col, rot=(90, 0, -90))


def grid(x, y, z, cols, rows, cell, colours, side="back", seed=0):
    """A matrix on a wall board: training matrix, risk matrix, safety cross."""
    r = random.Random(seed)
    for i in range(cols):
        for j in range(rows):
            c = colours(i, j, r) if callable(colours) else colours
            if c is None:
                continue
            if side == "back":
                box(x + (i - (cols - 1) / 2) * cell, y - 0.072, z + j * cell, cell * 0.8, 0.006, cell * 0.8, c, bevel=0)
            else:
                box(x + 0.072, y + (i - (cols - 1) / 2) * cell, z + j * cell, 0.006, cell * 0.8, cell * 0.8, c, bevel=0)


def walkway(x0, y0, x1, y1, w=0.18, col="#27AE60"):
    L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, L, w, 0.004, col, rot=a, bevel=0)
    for s in (-1, 1):
        ox, oy = -math.sin(math.radians(a)) * s * w / 2, math.cos(math.radians(a)) * s * w / 2
        paint(x0 + ox, y0 + oy, x1 + ox, y1 + oy, 0.015, "#FFFFFF", z=0.004)


def zone(x0, y0, x1, y1, col="#F2C94C", w=0.025):
    paint(x0, y0, x1, y0, w, col); paint(x0, y1, x1, y1, w, col); paint(x0, y0, x0, y1, w, col); paint(x1, y0, x1, y1, w, col)


def hatch(x0, y0, x1, y1, col="#F2C94C"):
    zone(x0, y0, x1, y1, col)
    n = int((x1 - x0) / 0.1)
    for k in range(n):
        xx = x0 + (k + .5) * (x1 - x0) / n
        box(xx, (y0 + y1) / 2, 0.002, 0.02, (y1 - y0) * 0.9, 0.002, col, rot=35, bevel=0)


def sparks(x, y, z, n=8, seed=1):
    r = random.Random(seed)
    for i in range(n):
        sph(x + r.uniform(-0.12, 0.12), y + r.uniform(-0.1, 0.1), z + r.uniform(-0.06, 0.1), 0.01 + r.random() * 0.01, "#FFB020", kind="glow")


def tick_screen(x, y, z, w=0.34, h=0.22, side="back", col="#27AE60"):
    if side == "back":
        box(x, y - 0.05, z, w + 0.03, 0.02, h + 0.03, "#1E2230", bevel=0.008)
        box(x, y - 0.062, z + 0.015, w, 0.006, h, col, kind="glow", bevel=0)
        text(x, y - 0.07, z + h / 2, "OK", h * 0.45, "#FFFFFF")
    else:
        box(x + 0.05, y, z, 0.02, w + 0.03, h + 0.03, "#1E2230", bevel=0.008)
        box(x + 0.062, y, z + 0.015, 0.006, w, h, col, kind="glow", bevel=0)
        text(x + 0.07, y, z + h / 2, "OK", h * 0.45, "#FFFFFF", rot=(90, 0, -90))


def clipboard(x, y, z, rot=0):
    box(x, y, z, 0.1, 0.13, 0.008, "#7B5B3A", rot=rot, bevel=0.002); box(x, y, z + 0.008, 0.08, 0.1, 0.002, "#FFFFFF", rot=rot, bevel=0)


def plant(x, y, h=0.22):
    cyl(x, y, 0, 0.06, 0.1, "#C46A3A", verts=16)
    for k in range(5):
        a = k * 72
        sph(x + 0.04 * math.cos(math.radians(a)), y + 0.04 * math.sin(math.radians(a)), 0.1 + h * 0.5, 0.06, "#3FA34D", scale=(1, 1, 1.4))


def mess(r, n, x0=-0.9, x1=0.9, y0=-0.9, y1=0.2):
    for i in range(n):
        box(r.uniform(x0, x1), r.uniform(y0, y1), 0, r.uniform(0.05, 0.12), r.uniform(0.04, 0.09), r.uniform(0.02, 0.06),
            r.choice(["#8C6A43", "#9AA0AA", "#5A5F6A", "#C9A46A", "#F4F4F4"]), rot=r.uniform(0, 90), bevel=0.004)


def cable(x0, y0, x1, y1, col="#2B2F3A"):
    n = 6
    for k in range(n):
        f0, f1 = k / n, (k + 1) / n
        ax, ay = x0 + (x1 - x0) * f0 + 0.05 * math.sin(k * 1.7), y0 + (y1 - y0) * f0 + 0.05 * math.cos(k * 1.3)
        bx, by = x0 + (x1 - x0) * f1 + 0.05 * math.sin((k + 1) * 1.7), y0 + (y1 - y0) * f1 + 0.05 * math.cos((k + 1) * 1.3)
        paint(ax, ay, bx, by, 0.018, col, z=0.006)


def puddle(x, y, r=0.16, col="#3E5A7A"):
    sph(x, y, 0.0, r, col, kind="glass", scale=(1.4, 1, 0.02))


def site_floor(col="#B5B1A6"):
    platform(col)


# ------------------------------------------------------------------ the 15 scenes

def signing_in(s):
    site_floor("#B5B1A6")
    fence(-1.0, 0.95, -0.25, 0.95, gap=0 if s == 0 else None); fence(0.25, 0.95, 1.0, 0.95)
    fence(-1.0, 0.95, -1.0, -0.6, gap=2 if s == 0 else None)
    cabin(-0.55, 0.55, 0.7, 0.42, 0.46, "#DADFE6")
    r = random.Random(11)
    if s == 0:
        puddle(0.1, 0.2); mess(r, 6)
        worker(-1.0, 0.0, 80, ppe=False, phone=True); worker(-0.85, 0.85, 200, ppe=False)
        worker(0.3, 0.3, 160, ppe=False); worker(0.6, -0.2, 210, ppe=False, phone=True)
        return
    if s == 1:
        barrier(-0.25, 0.85, 0.25, 0.85)
        sign_post(0.4, 0.7, 0, "#2F80ED", "IN")
        table(0.2, 0.35, 0.3, 0.2, 0); clipboard(0.2, 0.35, 0.235)
        worker(0.2, 0.1, 180, ppe=False); worker(0.55, 0.15, 200, top=HV, hat=None); mess(r, 3)
        return
    turnstile(-0.08, 0.9, glow="#27AE60" if s >= 4 else None, rot=90); turnstile(0.12, 0.9, glow="#27AE60" if s >= 4 else None, rot=90)
    board_on_wall(-0.55, 0.34, 0.24, 0.36, 0.2, "#FFFFFF", "#2B2F3A")
    text(-0.55, 0.27, 0.36, "ON SITE 24" if s < 4 else "ON SITE 31", 0.045, "#14161C")
    for i in range(3 if s == 2 else 4):
        worker(0.0 + 0.0 * i, 0.55 - i * 0.26 if s == 2 else 0.6 - i * 0.24, 180 if s == 2 else 185, hat="#FFFFFF" if i % 2 else "#F2C94C")
    if s >= 3:
        walkway(0.02, 0.82, 0.02, -0.95)
        sign_post(0.42, 0.55, 0, "#27AE60", "PPE")
        board_on_wall(0.6, 0.95, 0.12, 0.5, 0.3, "#E3F1FC", "#2F80ED")
        for k in range(4):
            box(0.6, 0.88, 0.17 + k * 0.06, 0.36, 0.006, 0.025, ["#2F80ED", "#F2C94C", "#27AE60", "#2F80ED"][k], bevel=0)
        worker(0.35, 0.2, 230, top=HVO, hat="#2F80ED"); box(0.3, 0.17, 0.18, 0.08, 0.012, 0.06, "#1E2230", rot=230, bevel=0.003)
    if s >= 4:
        plant(0.85, -0.8); plant(-0.8, -0.8)
        box(-0.55, 0.32, 0.26, 0.34, 0.006, 0.16, "#27AE60", kind="glow", bevel=0)
        text(-0.55, 0.31, 0.34, "ON SITE 31", 0.045, "#FFFFFF")


def site_induction(s):
    platform("#7E8F7A"); walls("#E6F0E0", skirting="#5B6170")
    r = random.Random(21)
    scr = s >= 1
    box(-0.25, 1.0, 0.28, 0.7, 0.03, 0.4, "#1E2230", bevel=0.01)
    box(-0.25, 0.985, 0.3, 0.64, 0.006, 0.36, ["#2B2F3A", "#E5484D", "#2F80ED", "#2F80ED", "#27AE60"][s], kind="glow" if s else "plastic", bevel=0)
    if s == 1:
        text(-0.25, 0.975, 0.48, "!", 0.2, "#FFFFFF")
    if s >= 4:
        text(-0.25, 0.975, 0.48, "OK", 0.16, "#FFFFFF")
    seats = [(x, y) for y in (0.25, -0.15, -0.55) for x in (-0.55, -0.15, 0.25)]
    for i, (x, y) in enumerate(seats):
        if s == 0:
            chair(x + r.uniform(-0.15, 0.15), y + r.uniform(-0.12, 0.12), r.uniform(0, 360), "#3D6FD9")
        elif s in (1, 2):
            chair(x, y, 180, "#3D6FD9")
    if s == 0:
        for i in range(4):
            worker(r.uniform(-0.6, 0.6), r.uniform(-0.6, 0.3), r.uniform(0, 360), ppe=False, phone=True)
        paper_pile(0.5, -0.6, 0.0, 6, spread=0.2, seed=2)
        return
    if s in (1, 2):
        for i, (x, y) in enumerate(seats[:5]):
            worker(x, y - 0.06, 180, ppe=False, top=["#5B7BA8", "#8E7290", "#5B6170"][i % 3])
    if s == 1:
        poster(-0.85, 1.05, 0.3, 0.26, 0.34, "#F2C94C", lines=3, line_col="#14161C", head="!")
    if s >= 2:
        table(0.72, 0.3, 0.32, 0.5, 90); paper_pile(0.72, 0.3, 0.23, 3, seed=5); clipboard(0.72, 0.12, 0.235)
        board_on_wall(-1.06, -0.35, 0.3, 0.5, 0.34, "#FFFFFF", "#2F80ED", side="left")
        for k in range(4):
            box(-0.995, -0.35, 0.36 + k * 0.07, 0.006, 0.34, 0.03, ["#27AE60", "#27AE60", "#F2C94C", "#27AE60"][k], bevel=0)
    if s >= 3:
        table(0.0, -0.25, 0.7, 0.5, 0, "#E8DCC6")
        box(0.0, -0.25, 0.23, 0.6, 0.4, 0.02, "#8FA27A", bevel=0.004, kind="matte")                    # the site model
        for (bx, by, c) in [(-0.15, -0.3, "#DADFE6"), (0.12, -0.18, "#F2C94C"), (0.2, -0.35, "#E5484D")]:
            box(bx, by, 0.25, 0.1, 0.08, 0.06, c, bevel=0.004)
        for k, (x, y, a) in enumerate([(-0.45, -0.25, 270), (0.45, -0.25, 90), (0.0, -0.65, 0), (-0.25, -0.62, 20), (0.25, -0.62, -20)]):
            worker(x, y, a, hat=["#FFFFFF", "#F2C94C", "#2F80ED"][k % 3])
    if s >= 4:
        for k in range(4):
            cyl(-0.85 + k * 0.18, 1.0, 0.45, 0.008, 0.05, "#8C949F", axis="y", kind="metal", verts=8)
            sph(-0.85 + k * 0.18, 0.95, 0.45, 0.05, "#FFFFFF", scale=(1, 1, 0.7))


def competency_cards(s):
    platform("#8E8270"); walls("#FDEBD3", skirting="#5B6170")
    table(-0.1, 0.55, 0.9, 0.38, 0, "#E8DCC6", h=0.24)
    chair(-0.1, 0.9, 180, "#2B2F3A")
    r = random.Random(31)
    if s <= 1:
        for i in range(16):
            box(-0.3 + r.uniform(-0.25, 0.3), 0.5 + r.uniform(-0.12, 0.12), 0.27 + i * 0.002, 0.08, 0.05, 0.004,
                r.choice(["#E5484D", "#2F80ED", "#27AE60", "#F2C94C", "#E5484D"]), rot=r.uniform(0, 90), bevel=0)
        for i in range(3):
            worker(-0.3 + i * 0.3, 0.05 - i * 0.12, 0, ppe=False)
    if s == 0:
        paper_pile(0.6, -0.5, 0.0, 6, spread=0.2, seed=4)
        return
    if s >= 1:
        poster(0.45, 1.05, 0.32, 0.36, 0.4, "#FFFFFF", lines=5, line_col="#9AA4B2", head="CARDS" if s == 1 else None)
    if s == 1:
        box(0.35, 0.5, 0.27, 0.16, 0.12, 0.06, "#E5484D", bevel=0.006)
        return
    board_on_wall(-0.35, 1.05, 0.3, 0.7, 0.42)
    good = {2: .6, 3: .8, 4: 1.0}[s]
    grid(-0.35, 1.05, 0.35, 8, 5, 0.075, lambda i, j, rr: "#27AE60" if rr.random() < good else rr.choice(["#F2C94C", "#E5484D"]), seed=s)
    for i in range(2 if s >= 3 else 3):
        worker(-0.3 + i * 0.3, 0.1 - i * 0.12, 0, hat="#FFFFFF")
    if s >= 3:
        box(-0.1, 0.45, 0.27, 0.14, 0.1, 0.03, "#2B2F3A", bevel=0.006); box(-0.1, 0.45, 0.3, 0.1, 0.07, 0.004, "#27AE60", kind="glow", bevel=0)
        box(-0.1, 0.33, 0.27, 0.07, 0.045, 0.004, "#2F80ED", rot=12, bevel=0)
    if s >= 4:
        kiosk(0.7, -0.4)
        board_on_wall(-1.06, 0.1, 0.36, 0.36, 0.3, "#FFFFFF", "#27AE60", side="left")
        grid(-1.06, 0.1, 0.42, 4, 3, 0.07, lambda i, j, rr: "#27AE60" if (i + j) % 3 else "#2F80ED", side="left")


def risk_assessment(s):
    platform("#6F8FA6"); walls("#DCEFFA", skirting="#5B6170")
    table(-0.15, 0.6, 0.9, 0.38, 0, "#E8DCC6", h=0.24); chair(-0.15, 0.25, 180, "#2B2F3A")
    r = random.Random(41)
    if s <= 1:
        cable(-0.9, -0.2, 0.9, -0.5)
    if s == 0:
        for i in range(3):
            paper_pile(-0.45 + i * 0.25, 0.62, 0.27, 9, seed=i)
        box(0.3, 0.6, 0.27, 0.12, 0.3, 0.32, "#9AA4B2", bevel=0.008)                              # a dusty binder nobody opens
        worker(0.5, -0.1, 200, ppe=False, phone=True); puddle(0.4, -0.6, 0.12)
        return
    if s == 1:
        box(0.3, 0.6, 0.27, 0.12, 0.3, 0.32, "#E5484D", bevel=0.008)
        tape(-0.5, -0.4, 0.5, -0.4, 0.15); stake(-0.5, -0.4); stake(0.5, -0.4)
        poster(0.55, 1.05, 0.36, 0.3, 0.3, "#F2C94C", lines=2, line_col="#14161C", head="!")
        return
    board_on_wall(-0.3, 1.05, 0.3, 0.6, 0.42)
    lvl = {2: 0, 3: 1, 4: 2}[s]
    grid(-0.3, 1.05, 0.34, 5, 5, 0.075, lambda i, j, rr: ["#27AE60", "#27AE60", "#F2C94C", "#F2C94C", "#E5484D"][min(4, (i + j) // 2)])
    for (i, j) in [(4, 3), (3, 4), (4, 4)][: 3 - lvl] + [(0, 1), (1, 0), (1, 1)][:lvl + 1]:
        sph(-0.3 + (i - 2) * 0.075, 0.97, 0.34 + j * 0.075 + 0.03, 0.02, "#14161C")
    paper_pile(-0.45, 0.62, 0.27, 3, seed=1)
    if s == 2:
        cable(-0.9, -0.2, 0.9, -0.5); tape(-0.5, -0.4, 0.5, -0.4, 0.15); stake(-0.5, -0.4); stake(0.5, -0.4)
    if s >= 3:
        for k, (x, y, a) in enumerate([(-0.35, -0.2, 300), (0.0, -0.4, 0), (0.35, -0.2, 60)]):
            worker(x, y, a, hat=["#FFFFFF", "#F2C94C", "#2F80ED"][k])
        clipboard(0.0, -0.1, 0.18)
        box(-0.9, -0.2, 0, 0.06, 1.4, 0.04, "#F2C94C", bevel=0.006)                                  # cable in a protector at the wall
    if s >= 4:
        tick_screen(0.55, 1.05, 0.36, 0.3, 0.2)
        plant(0.85, -0.8)


def method_statement(s):
    platform("#8E7290"); walls("#F9E1EB", skirting="#5B6170")
    r = random.Random(51)
    box(0.55, 0.65, 0, 0.6, 0.35, 0.3, "#8C949F", kind="metal", bevel=0.01)                          # the work: a machine to service
    cyl(0.55, 0.65, 0.3, 0.08, 0.16, "#2F80ED", verts=20)
    table(-0.45, 0.4, 0.6, 0.36, 0, "#E8DCC6", h=0.22)
    if s == 0:
        box(-0.45, 0.4, 0.25, 0.3, 0.22, 0.24, "#5B6170", bevel=0.008)                               # a doorstop of a method statement
        worker(0.3, 0.2, 30, ppe=False); worker(0.6, 0.15, 330, ppe=False, phone=True); mess(r, 5, 0.0, 0.9, -0.8, 0.2)
        return
    poster(-0.45, 1.05, 0.3, 0.42, 0.4, "#FFFFFF", lines=6, line_col="#9AA4B2", head="METHOD" if s == 1 else None)
    if s == 1:
        box(-0.45, 0.4, 0.25, 0.3, 0.22, 0.14, "#5B6170", bevel=0.008)
        worker(0.3, 0.2, 30, ppe=True); worker(0.6, 0.15, 330, ppe=False)
        return
    if s >= 2:
        clipboard(-0.45, 0.35, 0.25)
        for k, (x, y, a) in enumerate([(-0.6, 0.05, 330), (-0.3, 0.0, 20), (-0.45, -0.2, 0)][: 3 if s == 2 else 1]):
            worker(x, y, a, hat="#FFFFFF")
    if s >= 3:
        board_on_wall(-1.06, -0.1, 0.3, 0.8, 0.36, "#FFFFFF", "#2F80ED", side="left")
        for k in range(4):
            box(-0.995, -0.4 + k * 0.2, 0.42, 0.006, 0.16, 0.16, ["#9ED8F2", "#F7A6C8", "#F2E35C", "#B4F03C"][k], bevel=0)
            text(-0.99, -0.4 + k * 0.2, 0.62, str(k + 1), 0.06, "#14161C", rot=(90, 0, -90))
        for k, (x, y, a) in enumerate([(0.3, 0.25, 20), (0.75, 0.25, 340)]):
            worker(x, y, a, hat=["#F2C94C", "#FFFFFF"][k])
    if s >= 4:
        kiosk(0.1, 0.55)
        tick_screen(-0.45, 1.05, 0.3, 0.42, 0.24)


def permit_to_work(s):
    platform("#8E8270"); walls("#FDEBD3", skirting="#5B6170")
    r = random.Random(61)
    # an isolator on the left wall, the permit board on the back
    box(-0.98, 0.0, 0.3, 0.14, 0.24, 0.3, "#8C949F", kind="metal", bevel=0.01)
    box(-0.9, 0.0, 0.42, 0.04, 0.05, 0.12, "#E5484D" if s < 3 else "#F2C94C", bevel=0.006)
    if s == 0:
        for i in range(10):
            box(r.uniform(-0.6, 0.7), r.uniform(-0.8, 0.5), 0, 0.12, 0.16, 0.004, r.choice(["#FFFFFF", "#F4E7C6", "#F7A6C8"]), rot=r.uniform(0, 90), bevel=0)
        worker(0.2, 0.0, 200, ppe=False); worker(-0.7, 0.05, 90, ppe=True)
        return
    board_on_wall(-0.15, 1.05, 0.28, 0.8, 0.44, "#F3E3B5", "#7B5B3A")
    if s == 1:
        for i in range(7):
            box(-0.4 + r.uniform(0, 0.5), 0.98, 0.35 + r.uniform(0, 0.28), 0.12, 0.006, 0.15, r.choice(["#FFFFFF", "#F4E7C6"]), bevel=0)
        worker(0.2, 0.2, 200)
        return
    cols = ["#E5484D", "#F2C94C", "#2F80ED", "#27AE60"]
    for i in range(4):
        for j in range(2):
            box(-0.45 + i * 0.2, 0.98, 0.34 + j * 0.2, 0.15, 0.03, 0.16, "#8C6A43", bevel=0.004)
            if (i + j) % 3 != 2:
                box(-0.45 + i * 0.2, 0.965, 0.37 + j * 0.2, 0.11, 0.004, 0.12, cols[i], bevel=0)
    worker(0.3, 0.3, 200, hat="#FFFFFF")
    if s >= 3:
        box(-0.98, 0.38, 0.25, 0.06, 0.3, 0.36, "#F2C94C", bevel=0.008)                               # the lock-out station
        for k in range(4):
            box(-0.94, 0.28 + k * 0.07, 0.45, 0.02, 0.04, 0.05, "#E5484D", bevel=0.004)
        box(-0.88, 0.0, 0.38, 0.02, 0.05, 0.06, "#E5484D", bevel=0.004)                              # a lock on the isolator
        box(-0.88, 0.0, 0.32, 0.006, 0.06, 0.05, "#FFFFFF", bevel=0)
        worker(-0.6, -0.1, 270, hat="#2F80ED")
    if s >= 4:
        tick_screen(0.6, 1.05, 0.3, 0.34, 0.24); plant(0.85, -0.8)


def inspection_test(s):
    platform("#7D7F8A"); walls("#E6E6EA", skirting="#5B6170")
    r = random.Random(71)
    table(-0.2, 0.55, 1.0, 0.4, 0, "#B0BAC6", h=0.24)
    parts = [(x, 0.55) for x in (-0.55, -0.35, -0.15, 0.05, 0.25)]
    for i, (x, y) in enumerate(parts):
        bad = s < 3 and i in (1, 3)
        cyl(x, y, 0.27, 0.05, 0.08, "#E5484D" if bad and s == 0 else "#8C949F", kind="metal", verts=16)
        if s >= 2:
            box(x + 0.05, y - 0.06, 0.3, 0.03, 0.004, 0.045, "#27AE60" if not bad else "#E5484D", bevel=0)
    if s == 0:
        for i in range(8):
            cyl(0.6 + r.uniform(-0.25, 0.25), -0.4 + r.uniform(-0.3, 0.3), 0, 0.05, 0.08, r.choice(["#8C949F", "#E5484D"]), kind="metal", verts=16)
        worker(0.0, 0.15, 0, ppe=False)
        return
    box(0.75, -0.6, 0, 0.3, 0.25, 0.2, "#E5484D", bevel=0.01)                                         # the reject bin
    text(0.75, -0.733, 0.1, "REJECT", 0.04, "#FFFFFF")
    if s >= 2:
        board_on_wall(-0.2, 1.05, 0.36, 0.6, 0.36, "#FFFFFF", "#2B2F3A")
        for k in range(5):
            box(-0.35, 0.985, 0.42 + k * 0.06, 0.04, 0.006, 0.04, "#27AE60" if k < 3 or s >= 3 else "#F2C94C", bevel=0)
            box(-0.1, 0.985, 0.43 + k * 0.06, 0.3, 0.006, 0.02, "#9AA4B2", bevel=0)
    worker(-0.2, 0.15, 0, hat="#FFFFFF")
    if s >= 3:
        worker(0.3, 0.2, 340, top=HVO, hat="#2F80ED"); clipboard(0.28, 0.12, 0.2, 340)
        box(-0.05, 0.5, 0.27, 0.12, 0.04, 0.03, "#F2C94C", bevel=0.004)                               # a gauge
    if s >= 4:
        for k in range(3):
            box(0.75, 0.6, k * 0.22, 0.3, 0.5, 0.02, "#8C949F", kind="metal", bevel=0.004)
        for k in range(3):
            for j in range(3):
                cyl(0.67 + j * 0.08, 0.5 + k * 0.0, 0.02 + k * 0.22, 0.03, 0.06, "#8C949F", kind="metal", verts=12)
                box(0.67 + j * 0.08, 0.46, 0.04 + k * 0.22, 0.02, 0.004, 0.03, "#27AE60", bevel=0)
        tick_screen(-1.06, -0.2, 0.36, 0.3, 0.2, side="left")


def ncr(s):
    platform("#6F8FA6"); walls("#DCEFFA", skirting="#5B6170")
    r = random.Random(81)
    table(-0.15, 0.6, 0.9, 0.38, 0, "#E8DCC6", h=0.24); chair(-0.15, 0.25, 180, "#2B2F3A")
    if s == 0:
        for i in range(4):
            paper_pile(-0.5 + i * 0.25, 0.62, 0.27, 10, seed=i)
        for i in range(9):
            crumple(r.uniform(-0.8, 0.6), r.uniform(-0.8, 0.1), seed=i)
        worker(0.5, -0.1, 200, ppe=False)
        return
    box(0.3, 0.6, 0.27, 0.1, 0.26, 0.3, "#2F80ED", bevel=0.008)                                       # the NCR log
    text(0.36, 0.6, 0.42, "NCR", 0.045, "#FFFFFF", rot=(90, 0, 90))
    if s == 1:
        paper_pile(-0.45, 0.62, 0.27, 8, seed=1); paper_pile(-0.2, 0.62, 0.27, 6, seed=2)
        return
    board_on_wall(-0.3, 1.05, 0.3, 0.7, 0.42)
    hs = [0.06, 0.1, 0.14, 0.2, 0.26, 0.32] if s == 2 else ([0.3, 0.26, 0.2, 0.14, 0.1, 0.06] if s == 3 else [0.24, 0.16, 0.1, 0.06, 0.04, 0.03])
    for k, hh in enumerate(hs):
        box(-0.55 + k * 0.1, 0.985, 0.34, 0.06, 0.006, hh, "#E5484D" if (s == 2 and k > 3) else ("#F2C94C" if s == 3 and k < 2 else "#27AE60" if s >= 3 else "#F2C94C"), bevel=0)
    if s >= 3:
        board_on_wall(-1.06, -0.3, 0.32, 0.6, 0.32, "#FFFFFF", "#2B2F3A", side="left")
        box(-0.995, -0.3, 0.48, 0.006, 0.5, 0.012, "#14161C", bevel=0)                                 # a fishbone
        for k in range(3):
            for sgn in (-1, 1):
                box(-0.995, -0.45 + k * 0.15, 0.48 + sgn * 0.07, 0.006, 0.012, 0.14, "#14161C", tilt=(sgn * 35, 0), bevel=0)
        for k, (x, y, a) in enumerate([(-0.55, -0.3, 270), (-0.4, -0.6, 300), (-0.1, -0.5, 330)]):
            worker(x, y, a, hat=["#FFFFFF", "#F2C94C", "#2F80ED"][k])
    if s >= 4:
        tick_screen(0.6, 1.05, 0.34, 0.3, 0.2); plant(0.85, -0.8)


def waste_segregation(s):
    site_floor("#A7A69F")
    fence(-1.0, 0.95, 1.0, 0.95)
    r = random.Random(91)
    if s <= 1:
        skip(0.0, 0.5, "#F2C94C", 0, junk=26, seed=1, w=0.7, d=0.42)
        for i in range(14 if s == 0 else 5):
            box(r.uniform(-0.8, 0.8), r.uniform(-0.8, 0.2), 0, r.uniform(0.05, 0.14), r.uniform(0.04, 0.1), r.uniform(0.02, 0.06),
                r.choice(["#8C6A43", "#9AA0AA", "#5A5F6A", "#C9A46A", "#2F80ED", "#F4F4F4"]), rot=r.uniform(0, 90), bevel=0.004)
        if s == 0:
            worker(0.5, -0.3, 160, ppe=False)
            box(-0.6, -0.5, 0, 0.3, 0.2, 0.02, "#2B2F3A", kind="glass", bevel=0)                        # a leaking drum's stain
            cyl(-0.55, -0.45, 0, 0.08, 0.2, "#2F80ED", verts=16, tilt=(0, 80, 20))
        else:
            sign_post(-0.5, 0.6, 0, "#F2C94C", "!", lab_col="#14161C")
            worker(0.5, -0.3, 160)
        return
    kinds = [("#8C6A43", "WOOD", "#C9A46A"), ("#5B6170", "METAL", "#AEB6C2"), ("#2B2F3A", "GENERAL", "#5A5F6A")]
    for i, (c, lab, f) in enumerate(kinds):
        skip(-0.6 + i * 0.6, 0.55, c, 0, fill=f, label=lab if s >= 3 else None, w=0.48, d=0.36)
    if s >= 3:
        walkway(-1.0, -0.15, 1.0, -0.15)
        for i in range(3):
            paint(-0.88 + i * 0.6, 0.3, -0.32 + i * 0.6, 0.3, 0.02, "#F2C94C")
        for i, c in enumerate(["#27AE60", "#2F80ED", "#E5484D"]):
            cyl(-0.6 + i * 0.25, -0.55, 0, 0.07, 0.18, c, verts=16)
        worker(0.55, -0.5, 200)
    else:
        worker(0.3, -0.3, 160)
    if s >= 4:
        box(0.75, -0.6, 0, 0.3, 0.3, 0.4, "#2F80ED", bevel=0.012)                                         # a baler
        box(0.75, -0.755, 0.18, 0.2, 0.01, 0.12, "#1E2230", bevel=0.004)
        board_on_wall(-0.6, 0.95, 0.4, 0.4, 0.24, "#FFFFFF", "#27AE60")
        text(-0.6, 0.88, 0.52, "92%", 0.09, "#27AE60")
        plant(-0.85, -0.8)


def energy_carbon(s):
    site_floor("#8FA27A")
    cabin(-0.3, 0.5, 1.0, 0.5, 0.48, "#DADFE6")
    box(-0.3, 0.244, 0.27, 0.6, 0.006, 0.1, "#FFF2B0" if s < 2 else "#BFE3FF", kind="glow" if s < 2 else "plastic", bevel=0)
    if s <= 2:
        generator(0.6, 0.55, smoke=s < 2)
        if s == 2:
            box(0.6, 0.4, 0.1, 0.12, 0.02, 0.1, "#1E2230", bevel=0.004); box(0.6, 0.39, 0.12, 0.08, 0.004, 0.05, "#27AE60", kind="glow", bevel=0)
        cable(0.4, 0.5, 0.15, 0.4)
    if s == 0:
        box(0.17, 0.235, 0.05, 0.14, 0.02, 0.32, "#5B6170", rot=-60, bevel=0.004)                         # the door wide open
        box(0.35, 0.05, 0, 0.14, 0.1, 0.22, "#E5484D", bevel=0.01)                                       # a heater outside
        for i in range(3):
            sph(0.35, 0.05, 0.24 + i * 0.05, 0.02, "#FF9800", kind="glow")
        return
    box(-0.82, 0.24, 0.3, 0.1, 0.03, 0.12, "#FFFFFF", bevel=0.004)                                        # the meter
    box(-0.82, 0.225, 0.34, 0.07, 0.004, 0.04, "#14161C", bevel=0)
    if s == 1:
        poster(0.0, 0.25, 0.32, 0.2, 0.16, "#F2C94C", lines=2, line_col="#14161C")
        return
    if s >= 3:
        for k in range(3):
            solar(-0.6 + k * 0.3, 0.5, 0.58, 0.26, 0.4, 20)
        board_on_wall(0.75, 0.95, 0.1, 0.4, 0.3, "#FFFFFF", "#27AE60")
        for k, hh in enumerate([0.2, 0.15, 0.11, 0.07]):
            box(0.62 + k * 0.09, 0.885, 0.13, 0.05, 0.006, hh, "#27AE60", bevel=0)
    if s >= 4:
        box(0.55, 0.45, 0, 0.3, 0.3, 0.4, "#E6F0E0", bevel=0.012)                                         # the battery
        box(0.55, 0.295, 0.25, 0.14, 0.006, 0.08, "#27AE60", kind="glow", bevel=0)
        box(0.75, -0.4, 0, 0.12, 0.1, 0.36, "#27AE60", bevel=0.01)                                        # an EV charger
        box(0.75, -0.455, 0.22, 0.07, 0.006, 0.07, "#B4F03C", kind="glow", bevel=0)
        car(0.35, -0.55, 0, "#2F80ED")
        plant(-0.85, -0.7); plant(-0.6, -0.85)


def car(x, y, rot, col):
    K.car(x, y, rot, col)


def lifting_ops(s):
    site_floor("#A7A69F")
    r = random.Random(101)
    hx, hy = crane(-0.55, 0.6, hook_x=0.25, hook_y=0.05, load_z=0.45)
    load(0.25, 0.05, 0.45, "#8C949F", tilt=(0, 8 if s == 0 else 0))
    box(0.7, 0.6, 0, 0.4, 0.4, 0.04, "#C9A46A", kind="matte", bevel=0.006)                                # the landing area
    if s == 0:
        worker(0.2, 0.05, 160, ppe=False); worker(0.45, -0.3, 200, ppe=False, phone=True); worker(-0.1, -0.4, 120, ppe=True)
        return
    if s == 1:
        tape(-0.15, -0.3, 0.65, -0.3); stake(-0.15, -0.3); stake(0.65, -0.3)
        worker(0.0, -0.5, 160); worker(0.55, -0.2, 200)
        return
    if s >= 2:
        box(-0.75, -0.55, 0, 0.04, 0.04, 0.4, "#5B6170", bevel=0.004); box(-0.75, -0.57, 0.3, 0.32, 0.02, 0.22, "#FFFFFF", bevel=0.004)
        for k in range(3):
            box(-0.75, -0.585, 0.34 + k * 0.05, 0.24, 0.004, 0.02, "#2F80ED", bevel=0)
        worker(0.65, -0.15, 210, top=HVO, hat="#2F80ED")                                                    # the banksman
        box(0.6, -0.2, 0.26, 0.05, 0.004, 0.04, "#E5484D", rot=210, bevel=0)
    if s >= 3:
        hatch(-0.15, -0.3, 0.65, 0.35)
        cyl(0.1, 0.0, 0.05, 0.003, 0.33, "#F2C94C", verts=6, tilt=(0, 40, 0)); worker(-0.1, -0.15, 60)        # a tag line
        worker(0.0, -0.55, 0)
    if s >= 4:
        barrier(-0.2, -0.35, 0.7, -0.35, "#27AE60")
        cyl(-0.3, -0.35, 0, 0.015, 0.4, "#5B6170", kind="metal", verts=8); sph(-0.3, -0.35, 0.42, 0.04, "#27AE60", kind="glow")


def working_at_height(s):
    platform("#9A958A"); walls("#D9D4C8", h=0.95, skirting="#5B6170")
    r = random.Random(111)
    box(0.0, 1.0, 0.6, 0.5, 0.03, 0.2, "#9FD3F0", kind="glass", bevel=0)                                   # the job: a high-level fitting
    box(0.0, 0.985, 0.7, 0.2, 0.02, 0.06, "#F2C94C", bevel=0.004)
    if s == 0:
        box(0.0, 0.75, 0, 0.3, 0.25, 0.16, "#C9A46A", kind="matte", bevel=0.01); box(0.02, 0.75, 0.16, 0.24, 0.2, 0.14, "#C9A46A", kind="matte", bevel=0.01, rot=8)
        ladder(0.0, 0.7, 0.5, 0, 8, z=0.3)
        _person_at(0.0, 0.8, 0.5, False)
        worker(0.5, 0.1, 150, ppe=False, phone=True); mess(r, 5)
        return
    if s == 1:
        ladder(0.0, 0.75, 0.6, 0, 12)
        _person_at(0.0, 0.83, 0.3, True)
        worker(0.0, 0.5, 0, hat="#FFFFFF")
        poster(-0.6, 1.05, 0.25, 0.3, 0.3, "#F2C94C", lines=2, line_col="#14161C", head="!")
        return
    if s == 2:
        tower(0.0, 0.72, 0.45)
        _person_at(0.0, 0.72, 0.47, True)
        worker(0.5, 0.2, 200)
        return
    if s == 3:
        hatch(-0.45, 0.35, 0.45, 0.95)
        box(0.0, 0.7, 0, 0.5, 0.36, 0.08, "#2F80ED", bevel=0.01)                                            # a scissor lift
        for k in range(3):
            box(0.0, 0.7, 0.1 + k * 0.1, 0.4, 0.02, 0.12, "#5B6170", tilt=(0, 35 if k % 2 else -35), bevel=0)
        box(0.0, 0.7, 0.4, 0.5, 0.34, 0.03, "#2F80ED", bevel=0.006)
        for z in (0.5, 0.58):
            box(0.0, 0.53, z, 0.5, 0.012, 0.012, "#F2C94C", bevel=0); box(0.0, 0.87, z, 0.5, 0.012, 0.012, "#F2C94C", bevel=0)
        _person_at(0.0, 0.72, 0.43, True)
        worker(0.6, 0.1, 210, top=HVO, hat="#2F80ED")
        return
    # Generative: the fitting's built at ground level and lifted in, nobody works up high
    table(-0.1, 0.0, 0.8, 0.4, 0, "#B0BAC6", h=0.2)
    box(-0.1, 0.0, 0.23, 0.5, 0.2, 0.04, "#F2C94C", bevel=0.006)
    for k, (x, y, a) in enumerate([(-0.45, -0.3, 330), (0.25, -0.3, 30)]):
        worker(x, y, a, hat=["#FFFFFF", "#F2C94C"][k])
    box(0.0, 0.985, 0.7, 0.2, 0.02, 0.06, "#27AE60", bevel=0.004)
    tick_screen(-1.06, 0.2, 0.36, 0.3, 0.2, side="left"); plant(0.85, -0.8)


def _person_at(x, y, z, ppe):
    """A worker standing at height z (on a ladder, tower or platform)."""
    objs = set(bpy.data.objects)
    worker(x, y, 180, ppe=ppe)
    for o in set(bpy.data.objects) - objs:
        o.location.z += z


def hot_work(s):
    platform("#7D7F8A"); walls("#E6E6EA", skirting="#5B6170")
    r = random.Random(121)
    table(0.0, 0.45, 0.7, 0.36, 0, "#5B6170", h=0.22)
    box(0.0, 0.45, 0.25, 0.4, 0.12, 0.05, "#8C949F", kind="metal", bevel=0.004)
    _welder(-0.1, 0.15)
    sparks(0.0, 0.4, 0.32, 10 if s < 4 else 6, seed=s)
    if s <= 1:
        for i in range(6):
            box(0.4 + r.uniform(-0.1, 0.4), 0.55 + r.uniform(-0.2, 0.3), 0, 0.18, 0.14, 0.14, "#C9A46A", kind="matte", rot=r.uniform(0, 30), bevel=0.006)
        bottle(-0.6, 0.6, "#2F80ED", tilt=None); bottle(-0.5, 0.7, "#E5484D"); bottle(-0.45, 0.3, "#2B2F3A", tilt=(0, 75, 10))
        if s == 1:
            extinguisher(-0.25, -0.1)
        return
    bottle(-0.8, 0.8, "#2F80ED"); bottle(-0.7, 0.8, "#E5484D")
    for z in (0.08, 0.2):
        box(-0.75, 0.72, z, 0.26, 0.012, 0.012, "#5B6170", kind="metal", bevel=0)                              # chained
    extinguisher(-0.25, -0.1)
    for (x, y, a) in [(-0.45, 0.45, 90), (0.45, 0.45, 90)]:
        box(x, y, 0, 0.02, 0.45, 0.45, "#E5484D" if s < 4 else "#2F80ED", rot=0, kind="glass", bevel=0.004)     # welding screens
    poster(0.55, 1.05, 0.36, 0.26, 0.3, "#FFFFFF", lines=4, line_col="#E5484D", head="HOT")
    if s >= 3:
        worker(0.6, -0.2, 200, top=HVO, hat="#FFFFFF"); extinguisher(0.48, -0.25)                               # fire watch
        hatch(-0.4, 0.1, 0.4, 0.8)
    if s >= 4:
        cyl(0.0, 0.6, 0.55, 0.08, 0.3, "#AEB6C2", kind="metal", verts=20)                                       # extraction hood
        cone(0.0, 0.6, 0.42, 0.18, 0.08, 0.13, "#AEB6C2", kind="metal")
        box(0.0, 1.0, 0.85, 0.16, 0.08, 0.1, "#AEB6C2", kind="metal", bevel=0.01)
        sph(-0.35, 0.95, 0.7, 0.04, "#27AE60", kind="glow")


def _welder(x, y):
    worker(x, y, 15, hat=None, top="#2F3A56")
    box(x, y + 0.05, 0.27, 0.13, 0.04, 0.1, "#14161C", rot=15, bevel=0.01)                                     # welding mask


def daily_briefing(s):
    platform("#A7A69F")
    box(0.6, 0.75, 0, 0.6, 0.4, 0.45, "#8C949F", kind="metal", bevel=0.01)
    r = random.Random(131)
    if s == 0:
        for i in range(5):
            worker(r.uniform(-0.8, 0.3), r.uniform(-0.8, 0.2), r.uniform(0, 360), ppe=i % 2 == 0, phone=i % 2 == 1)
        for i in range(3):
            cyl(r.uniform(-0.8, 0.3), r.uniform(-0.8, 0.2), 0, 0.025, 0.05, "#FFFFFF", verts=12)
        return
    sup = (-0.35, 0.3)
    if s == 1:
        worker(sup[0], sup[1], 0, top=HVO, hat="#FFFFFF"); clipboard(sup[0], sup[1] - 0.06, 0.2)
        for i in range(4):
            worker(-0.7 + i * 0.3, -0.35 - (i % 2) * 0.15, 180 + r.uniform(-30, 30), hat="#F2C94C" if i % 2 else None, phone=i == 2)
        return
    cyl(-0.65, 0.55, 0, 0.015, 0.55, "#5B6170", kind="metal", verts=8); cyl(-0.05, 0.55, 0, 0.015, 0.55, "#5B6170", kind="metal", verts=8)
    box(-0.35, 0.55, 0.32, 0.66, 0.03, 0.4, "#FFFFFF", bevel=0.008)
    cross = [(1, 0), (1, 1), (0, 1), (1, 2), (2, 1), (1, 3)]
    for k, (i, j) in enumerate(cross):                                                                         # the safety cross
        box(-0.5 + i * 0.07, 0.53, 0.38 + j * 0.07, 0.06, 0.006, 0.06, "#27AE60" if (k < 4 or s >= 4) else "#F2C94C", bevel=0)
    for k in range(4):
        box(-0.16, 0.53, 0.4 + k * 0.07, 0.2, 0.006, 0.04, ["#E5484D", "#F2C94C", "#2F80ED", "#27AE60"][k], bevel=0)
    n = 5
    for i in range(n):
        a = math.radians(200 + i * 35)
        worker(-0.35 + 0.45 * math.cos(a), -0.1 + 0.45 * math.sin(a), (i - 2) * -25, hat=["#FFFFFF", "#F2C94C", "#2F80ED", "#F2C94C", "#FFFFFF"][i])
    if s >= 3:
        for i in range(5):
            x, y = 0.15 + i * 0.07, 0.15 + i * 0.09
            box(x, y, 0, 0.035, 0.06, 0.003, "#F2C94C", rot=-35, bevel=0)
    if s >= 4:
        box(0.3, -0.7, 0, 0.04, 0.04, 0.45, "#5B6170", bevel=0.004); box(0.3, -0.72, 0.3, 0.36, 0.02, 0.24, "#B4F03C", bevel=0.006)
        text(0.3, -0.735, 0.42, "THANKS", 0.05, "#14161C")


def stop_work(s):
    site_floor("#A7A69F")
    r = random.Random(141)
    hx, hy = crane(-0.6, 0.65, hook_x=0.15, hook_y=0.3, load_z=0.5)
    load(0.15, 0.3, 0.5, "#8C949F")
    if s == 0:
        worker(0.15, 0.3, 200, ppe=True); worker(0.5, -0.1, 160); worker(-0.1, -0.4, 120, phone=True)
        return
    if s == 1:
        box(0.75, -0.3, 0, 0.04, 0.04, 0.45, "#5B6170", bevel=0.004); box(0.75, -0.32, 0.25, 0.3, 0.02, 0.26, "#E5484D", bevel=0.006)
        text(0.75, -0.335, 0.38, "STOP", 0.07, "#FFFFFF")
        worker(0.15, 0.3, 200); worker(0.5, -0.1, 160)
        return
    if s == 2:
        worker(0.5, -0.1, 160)
        box(0.47, -0.14, 0.33, 0.05, 0.004, 0.06, "#E5484D", rot=160, bevel=0)
        worker(-0.1, -0.4, 60, top=HVO, hat="#FFFFFF"); worker(0.05, 0.0, 250)
        return
    box(-0.85, -0.6, 0, 0.04, 0.04, 0.45, "#5B6170", bevel=0.004)                                            # a stop-card station
    box(-0.85, -0.62, 0.28, 0.2, 0.06, 0.14, "#E5484D", bevel=0.008)
    box(-0.85, -0.655, 0.32, 0.12, 0.004, 0.06, "#FFFFFF", bevel=0)
    hatch(-0.1, 0.1, 0.4, 0.6)
    if s == 3:
        for k, (x, y, a) in enumerate([(0.55, -0.05, 160), (0.2, -0.35, 20), (-0.2, -0.2, 300)]):
            worker(x, y, a, hat=["#FFFFFF", "#F2C94C", "#2F80ED"][k])
        box(0.75, -0.6, 0, 0.04, 0.04, 0.45, "#5B6170", bevel=0.004); box(0.75, -0.62, 0.3, 0.32, 0.02, 0.22, "#B4F03C", bevel=0.006)
        text(0.75, -0.635, 0.42, "THANKS", 0.05, "#14161C")
        return
    barrier(-0.15, 0.05, 0.45, 0.05, "#27AE60")
    for i in range(5):
        a = math.radians(210 + i * 30)
        worker(0.25 + 0.4 * math.cos(a), -0.25 + 0.4 * math.sin(a), (i - 2) * -22, hat=["#FFFFFF", "#F2C94C", "#2F80ED", "#F2C94C", "#FFFFFF"][i])
    box(0.75, -0.6, 0, 0.04, 0.04, 0.45, "#5B6170", bevel=0.004); box(0.75, -0.62, 0.3, 0.32, 0.02, 0.22, "#B4F03C", bevel=0.006)
    text(0.75, -0.635, 0.42, "THANKS", 0.05, "#14161C")


SCENES = {"signin": signing_in, "induction": site_induction, "cards": competency_cards, "riskassess": risk_assessment,
          "method": method_statement, "ptw": permit_to_work, "itp": inspection_test, "ncr": ncr, "wasteseg": waste_segregation,
          "energy": energy_carbon, "lifting": lifting_ops, "height": working_at_height, "hotwork": hot_work,
          "briefing": daily_briefing, "stopwork": stop_work}


def render(sid, s, w, h, out):
    K.studio(w, h); K.MATS.clear()
    SCENES[sid](s)
    import hs_dress
    hs_dress.DRESS.get(sid, lambda s: None)(s)                        # the site and room kit round the story
    bpy.context.scene.render.filepath = f"{out}/hs_{sid}_{s}.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    preview = "preview" in args
    ids = [a for a in args if a in SCENES] or list(SCENES)
    stages = [int(a[1:]) for a in args if a.startswith("s") and a[1:].isdigit()] or [0, 1, 2, 3, 4]
    w, h = (320, 240) if preview else (640, 480)
    out = os.path.join(K.WORK, "hs_prev" if preview else "scenes"); os.makedirs(out, exist_ok=True)
    for sid in ids:
        t = time.time()
        for s in stages:
            render(sid, s, w, h, out)
        print(f"== {sid} {time.time() - t:.0f}s", flush=True)
