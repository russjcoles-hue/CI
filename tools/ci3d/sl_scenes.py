"""Improvement scenes for the Senior Leadership board: a diorama for each of its 15 leadership areas, in five stages.
Stage 0 is how it is; stages 1-4 follow its ladder (Written Down, Owned, Embedded, Lived). Offices, boardrooms and
people rather than sites and kit. Run with Blender's Python: sl_scenes.py [preview] [ids...] [s0..s4]"""
import sys, os, time, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes as K
from scenes import box, cyl, sph, cone, text, paint, platform, walls, window, person, chair, table, paper_pile, crumple, board_on_wall, screen, clock
from hs_scenes import poster, grid, tick_screen, plant, clipboard
import bpy

SUITS = ["#2F3A56", "#7A2E3A", "#3D6FD9", "#5B6170", "#2E7D6B", "#8E5BB0", "#B5652B"]
NOTES = ["#F2E35C", "#F7A6C8", "#9ED8F2", "#B4F03C"]


def exec_(x, y, rot=0, k=0, phone=False):
    person(x, y, rot, top=SUITS[k % len(SUITS)], legs="#23283A", hat=None, skin=["#E8B48A", "#C68A5E", "#8D5A3B", "#F1C8A5"][k % 4], phone=phone)


def room(s, wall, floor, seed=0, win=True, mess=True):
    platform(floor); walls(wall, skirting="#5B6170")
    if win:
        window(0.6, 1.05, 0.32, 0.5, 0.34)
        if s >= 1:
            for k in range(3):
                box(0.42 + k * 0.18, 0.99, 0.33, 0.12, 0.004, 0.08 + k * 0.06, "#C8D6E5", bevel=0)    # the city outside
    r = random.Random(seed)
    # a bookcase in the back corner: books everywhere at first, neat later
    box(-0.9, 0.9, 0, 0.22, 0.14, 0.62, "#7B5B3A", bevel=0.006)
    for z in (0.02, 0.21, 0.4):
        box(-0.9, 0.84, z, 0.2, 0.02, 0.012, "#5A4230", bevel=0)
        for k in range(5 if s else 3):
            box(-0.97 + k * 0.035, 0.86, z + 0.015, 0.025, 0.1, 0.14 - (k % 2) * 0.02, ["#2F80ED", "#E5484D", "#27AE60", "#F2C94C", "#8E5BB0"][(k + int(z * 10)) % 5],
                tilt=(0, 0 if s else 18), bevel=0.002)
    if s == 0:
        for k in range(3):
            box(-0.75 + k * 0.08, 0.7 - k * 0.05, 0, 0.1, 0.03, 0.14, ["#2F80ED", "#E5484D", "#F2C94C"][k], rot=r.uniform(0, 90), tilt=(80, 0), bevel=0.002)
    if s >= 2:
        sph(0.2, -0.45, 0.0, 0.5, "#9C8B73" if s < 4 else "#7FA376", kind="matte", scale=(1.3, 0.8, 0.008))   # a rug
    if mess and s == 0:
        for i in range(7):
            crumple(r.uniform(-0.85, 0.7), r.uniform(-0.85, 0.2), seed=i + seed)
        paper_pile(r.uniform(-0.6, 0.4), -0.6, 0.0, 6, spread=0.2, seed=seed)
        for i in range(8):
            box(r.uniform(-0.9, 0.2), 1.005, r.uniform(0.3, 0.7), 0.06, 0.006, 0.06, r.choice(NOTES), bevel=0)
    if s >= 4:
        plant(-0.85, -0.85); plant(0.85, -0.85, 0.3)
    return r


def scattered(r, n, k0=0, phone=True, area=(-0.8, 0.5, -0.8, 0.2)):
    for i in range(n):
        exec_(r.uniform(area[0], area[1]), r.uniform(area[2], area[3]), r.uniform(0, 360), k0 + i, phone=phone and i % 2 == 0)


def huddle(cx, cy, n, face=None, rad=0.36, k0=0, a0=200, step=35):
    for i in range(n):
        a = math.radians(a0 + i * step)
        x, y = cx + rad * math.cos(a), cy + rad * math.sin(a)
        rot = face if face is not None else math.degrees(math.atan2(cy - y, cx - x)) - 90 + 180
        exec_(x, y, rot, k0 + i)


def ring(cx, cy, n, rad=0.34, k0=0):
    for i in range(n):
        a = 2 * math.pi * i / n + 0.3
        x, y = cx + rad * math.cos(a), cy + rad * math.sin(a)
        exec_(x, y, math.degrees(math.atan2(cy - y, cx - x)) + 90, k0 + i)


def notes_on(x, y, z, n, w=0.5, h=0.25, seed=1, side="back"):
    r = random.Random(seed)
    for i in range(n):
        dx, dz = r.uniform(-w / 2, w / 2), r.uniform(0, h)
        if side == "back":
            box(x + dx, y - 0.072, z + dz, 0.06, 0.006, 0.06, r.choice(NOTES), bevel=0)
        else:
            box(x + 0.072, y + dx, z + dz, 0.006, 0.06, 0.06, r.choice(NOTES), bevel=0)


def desk(x, y, rot=0, pile=0, seed=0, screen_on=None):
    table(x, y, 0.42, 0.26, rot, "#E8DCC6", h=0.2)
    chair(x, y + (0.2 if rot in (0, 180) else 0), 180 if rot == 0 else rot, "#2B2F3A")
    if pile:
        paper_pile(x - 0.08, y, 0.23, pile, seed=seed)
    if screen_on:
        box(x + 0.08, y + 0.06, 0.23, 0.14, 0.02, 0.1, "#1E2230", bevel=0.004)
        box(x + 0.08, y + 0.048, 0.24, 0.12, 0.004, 0.08, screen_on, kind="glow", bevel=0)


def frame(x, y, z, w, h, col="#FFFFFF", side="back", label=None, lab_col="#14161C", size=0.05):
    board_on_wall(x, y, z, w, h, col, "#2B2F3A", side)
    if label:
        if side == "back":
            text(x, y - 0.075, z + h * 0.62, label, size, lab_col)
        else:
            text(x + 0.075, y, z + h * 0.62, label, size, lab_col, rot=(90, 0, -90))


def star(x, y, z, r=0.08, col="#F2C94C", side="back"):
    for k in range(5):
        a = math.radians(90 + k * 72)
        if side == "back":
            box(x + r * 0.55 * math.cos(a), y - 0.075, z + r * 0.55 * math.sin(a), r * 0.5, 0.008, r * 0.18, col, rot=0, tilt=(0, -(90 + k * 72)), bevel=0)
        else:
            box(x + 0.075, y + r * 0.55 * math.cos(a), z + r * 0.55 * math.sin(a), 0.008, r * 0.5, r * 0.18, col, tilt=(90 + k * 72, 0), bevel=0)
    if side == "back":
        cyl(x, y - 0.075, z, r * 0.3, 0.01, col, axis="y", verts=16)


def arrow_floor(x0, y0, x1, y1, col="#B4F03C", w=0.07):
    paint(x0, y0, x1, y1, w, col, z=0.002)
    a = math.atan2(y1 - y0, x1 - x0)
    for s in (-1, 1):
        paint(x1, y1, x1 - 0.12 * math.cos(a + s * 0.6), y1 - 0.12 * math.sin(a + s * 0.6), w * 0.8, col, z=0.003)


def bars_chart(x, y, z, hs, cols, side="back", w=0.06, gap=0.1):
    for k, (hh, c) in enumerate(zip(hs, cols)):
        if side == "back":
            box(x + (k - (len(hs) - 1) / 2) * gap, y - 0.072, z, w, 0.006, hh, c, bevel=0)
        else:
            box(x + 0.072, y + (k - (len(hs) - 1) / 2) * gap, z, 0.006, w, hh, c, bevel=0)


def coins(x, y, n, z=0.0, seed=0, spread=0.0):
    r = random.Random(seed)
    for i in range(n):
        cyl(x + r.uniform(-spread, spread), y + r.uniform(-spread, spread), z + i * 0.012, 0.03, 0.01, "#F2C94C", kind="metal", verts=16)


def armchair(x, y, rot=0, col="#7A2E3A"):
    a = math.radians(rot)
    box(x, y, 0, 0.2, 0.2, 0.1, col, rot=rot, bevel=0.03)
    box(x + 0.08 * math.sin(a), y + 0.08 * math.cos(a), 0.1, 0.2, 0.05, 0.14, col, rot=rot, bevel=0.025)
    for s in (-1, 1):
        box(x + s * 0.09 * math.cos(a), y + s * 0.09 * math.sin(a), 0.1, 0.03, 0.18, 0.06, col, rot=rot, bevel=0.012)


def tray(x, y, z, n):
    box(x, y, z, 0.16, 0.2, 0.03, "#5B6170", bevel=0.004)
    for i in range(n):
        box(x, y, z + 0.03 + i * 0.011, 0.13, 0.17, 0.008, "#FAFAF5", bevel=0, kind="matte")


# ------------------------------------------------------------------ the 15 areas

def purpose(s):
    r = room(s, "#E3ECF7", "#6E7F99", 1)
    if s == 0:
        for k, (x, z, a) in enumerate([(-0.6, 0.45, 30), (-0.3, 0.55, -60), (0.0, 0.42, 150), (-0.45, 0.65, 100)]):
            box(x, 0.985, z, 0.16, 0.006, 0.03, "#E5484D", tilt=(0, a), bevel=0)                          # arrows every which way
        scattered(r, 4); return
    frame(-0.35, 1.05, 0.3, 0.6, 0.42, "#FFFFFF", label="WHY WE'RE HERE" if s >= 1 else None, size=0.04)
    star(-0.35, 1.05, 0.48, 0.09)
    if s == 1:
        scattered(r, 4, phone=False); return
    if s == 2:
        notes_on(-0.35, 1.05, 0.3, 6, 0.5, 0.1, seed=3)
        huddle(-0.35, 0.65, 4, rad=0.34, a0=215, step=37); return
    arrow_floor(0.0, -0.8, -0.3, 0.55)
    for k in range(3):
        desk(-0.6 + k * 0.45, -0.25, 0, pile=0, screen_on="#B4F03C")
        exec_(-0.6 + k * 0.45, -0.05, 180, k)
    if s >= 4:
        ring(0.45, 0.35, 4, 0.22, k0=3)
        star(-1.06, -0.3, 0.5, 0.08, side="left")


def strategy(s):
    r = room(s, "#EAE7F7", "#6F6A8E", 2)
    if s == 0:
        for k in range(4):
            box(-0.75 + k * 0.38, 0.4 - (k % 2) * 0.3, 0, 0.16, 0.2, 0.004, "#FFFFFF", rot=r.uniform(0, 90), bevel=0)
        scattered(r, 4); return
    frame(-0.25, 1.05, 0.28, 0.8, 0.46, "#DCEBD5")                                                       # the map
    pts = [(-0.55, 0.36), (-0.35, 0.48), (-0.15, 0.4), (0.05, 0.56)]
    for (a, b) in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
        box((a[0] + b[0]) / 2, 0.977, (a[1] + b[1]) / 2, L, 0.004, 0.02, "#2F80ED", tilt=(0, -ang), bevel=0)
    box(0.08, 0.975, 0.56, 0.004, 0.004, 0.12, "#5B6170", bevel=0); box(0.11, 0.975, 0.64, 0.06, 0.004, 0.04, "#E5484D", bevel=0)
    if s >= 1:
        frame(-1.06, 0.1, 0.32, 0.5, 0.34, "#FFFFFF", side="left", label="STOP", lab_col="#E5484D", size=0.05)
    if s == 1:
        scattered(r, 3, phone=False); return
    if s == 2:
        huddle(-0.25, 0.6, 4, a0=215, step=37); return
    for k in range(3):
        desk(-0.55 + k * 0.45, -0.3, 0, screen_on="#2F80ED"); exec_(-0.55 + k * 0.45, -0.1, 180, k)
    if s >= 4:
        for k in range(3):
            box(0.5 + k * 0.12, 0.4, 0, 0.02, 0.02, 0.3 + k * 0.08, "#5B6170", bevel=0); box(0.53 + k * 0.12, 0.4, 0.26 + k * 0.08, 0.06, 0.012, 0.04, "#27AE60", bevel=0)
        ring(0.55, 0.0, 3, 0.2, k0=3)


def culture(s):
    r = room(s, "#F7E7EA", "#8E6A72", 3)
    cols = ["#E5484D", "#2F80ED", "#27AE60", "#F2C94C"]
    if s == 0:
        box(0.4, 0.6, 0, 0.04, 0.6, 0.6, "#9AA0AA", bevel=0.004)                                            # a partition: us and them
        for k in range(2):
            exec_(0.1, 0.4 - k * 0.3, 90, k); exec_(0.7, 0.4 - k * 0.3, 270, k + 2)
        scattered(r, 1, k0=4); return
    for k in range(4):
        box(-0.6 + k * 0.22, 0.99, 0.42, 0.18, 0.012, 0.24, cols[k], bevel=0.006)
        sph(-0.6 + k * 0.22, 0.975, 0.56, 0.035, "#FFFFFF")
    if s == 1:
        scattered(r, 3, phone=False); return
    if s == 2:
        huddle(-0.27, 0.6, 4, a0=215, step=37); return
    for k in range(4):
        box(-0.6 + k * 0.4, -0.2, 0, 0.12, 0.12, 0.24, cols[k], bevel=0.01)                                # the values in the room
    pairs = [(-0.45, 0.2), (0.35, 0.25)] if s == 3 else [(-0.5, 0.2), (0.0, 0.3), (0.45, 0.1)]
    for k, (x, y) in enumerate(pairs):
        exec_(x - 0.08, y, 270, k * 2); exec_(x + 0.08, y, 90, k * 2 + 1)
    if s >= 4:
        for k in range(6):
            sph(-0.6 + k * 0.25, 0.3 + (k % 2) * 0.1, 0.55, 0.03, cols[k % 4], kind="glow")


def cases(s):
    r = room(s, "#E6F0EA", "#6E8C7A", 4)
    table(-0.1, 0.45, 0.9, 0.42, 0, "#E8DCC6", h=0.22)
    if s == 0:
        box(-0.1, 0.45, 0.25, 0.22, 0.28, 0.02, "#FFFFFF", bevel=0)
        text(-0.1, 0.45, 0.28, "1", 0.12, "#14161C", rot=(0, 0, 0))                                         # one option
        exec_(-0.1, 0.1, 0, 0, phone=True); scattered(r, 2, k0=2); return
    for k, (lab, c) in enumerate([("A", "#2F80ED"), ("B", "#F2C94C"), ("C", "#27AE60")] + ([("0", "#9AA0AA")] if s >= 1 else [])):
        x = -0.4 + k * 0.2
        box(x, 0.45, 0.25, 0.15, 0.2, 0.012, "#FFFFFF", bevel=0); box(x, 0.45, 0.262, 0.11, 0.04, 0.004, c, bevel=0)
        text(x, 0.4, 0.27, lab, 0.06, "#14161C", rot=(0, 0, 0))
    if s >= 1:
        frame(-0.3, 1.05, 0.34, 0.5, 0.34, "#FFFFFF", label="OPTIONS", size=0.04)
    if s == 1:
        exec_(-0.1, 0.1, 0, 0); return
    huddle(-0.1, 0.45, 4, rad=0.42, a0=200, step=45)
    if s >= 3:
        box(0.62, 0.62, 0.0, 0.2, 0.2, 0.06, "#5B6170", bevel=0.01)                                         # the scales
        cyl(0.62, 0.62, 0.06, 0.012, 0.3, "#8C949F", kind="metal", verts=10)
        box(0.62, 0.62, 0.36, 0.36, 0.02, 0.02, "#8C949F", kind="metal", bevel=0)
        for dx in (-0.16, 0.16):
            cyl(0.62 + dx, 0.62, 0.28, 0.06, 0.012, "#F2C94C", kind="metal", verts=20)
    if s >= 4:
        tick_screen(-1.06, -0.2, 0.36, 0.3, 0.2, side="left")


def invest(s):
    r = room(s, "#F3EEDF", "#8A7E62", 5)
    if s == 0:
        for k in range(5):
            coins(r.uniform(-0.7, 0.6), r.uniform(-0.7, 0.4), r.randint(1, 4), seed=k, spread=0.03)
        scattered(r, 4); return
    box(-0.2, 0.55, 0, 0.26, 0.26, 0.08, "#5B6170", bevel=0.01)                                              # the big scales
    cyl(-0.2, 0.55, 0.08, 0.02, 0.5, "#8C949F", kind="metal", verts=12)
    tilt = 0 if s >= 3 else 10
    box(-0.2, 0.55, 0.58, 0.7, 0.03, 0.03, "#8C949F", kind="metal", tilt=(0, tilt), bevel=0)
    for dx, dz in ((-0.32, 0.06 if tilt else 0), (0.32, -0.06 if tilt else 0)):
        cyl(-0.2 + dx, 0.55, 0.42 + dz, 0.1, 0.015, "#F2C94C", kind="metal", verts=24)
        coins(-0.2 + dx, 0.55, 4 if dx < 0 else (4 if s >= 3 else 2), z=0.44 + dz, seed=int(dx * 10))
    if s >= 1:
        frame(0.55, 1.05, 0.4, 0.36, 0.3, "#FFFFFF", label="YES / NO", size=0.035)
    if s == 1:
        scattered(r, 3, phone=False); return
    huddle(-0.2, 0.55, 4, rad=0.45, a0=210, step=40)
    if s >= 3:
        for k in range(3):
            box(0.55 + k * 0.0, 0.2 - k * 0.2, 0, 0.3, 0.14, 0.02 + k * 0.0, ["#27AE60", "#F2C94C", "#E5484D"][k], bevel=0.004)
    if s >= 4:
        tick_screen(-1.06, -0.3, 0.36, 0.3, 0.2, side="left")


def benefits(s):
    r = room(s, "#E3F0EE", "#5E8C86", 6)
    if s == 0:
        box(-0.3, 0.6, 0, 0.5, 0.3, 0.3, "#C9A46A", kind="matte", bevel=0.01)                               # a finished project, boxed up and forgotten
        text(-0.3, 0.445, 0.18, "DONE", 0.06, "#14161C")
        scattered(r, 3); return
    frame(-0.3, 1.05, 0.28, 0.7, 0.44, "#FFFFFF")
    hs = {1: [0.08, 0.1, 0.0, 0.0, 0.0], 2: [0.08, 0.12, 0.16, 0.0, 0.0], 3: [0.08, 0.12, 0.17, 0.22, 0.0], 4: [0.08, 0.12, 0.17, 0.23, 0.3]}[s]
    bars_chart(-0.3, 1.05, 0.32, [max(0.004, h) for h in hs], ["#27AE60"] * 5)
    for k in range(4 if s >= 2 else 1):
        box(-0.55 + k * 0.17, 0.975, 0.66, 0.05, 0.004, 0.05, "#27AE60", bevel=0)
    if s == 1:
        exec_(-0.3, 0.3, 0, 0); return
    if s == 2:
        huddle(-0.3, 0.6, 3, a0=220, step=50); exec_(-0.3, 0.75, 180, 5); return
    for k in range(3):
        desk(-0.55 + k * 0.45, -0.3, 0, screen_on="#27AE60"); exec_(-0.55 + k * 0.45, -0.1, 180, k)
    if s >= 4:
        box(0.55, 0.45, 0, 0.14, 0.14, 0.1, "#2B2F3A", bevel=0.01); cyl(0.55, 0.45, 0.1, 0.04, 0.12, "#F2C94C", kind="metal", verts=16)  # a trophy
        cone(0.55, 0.45, 0.22, 0.08, 0.04, 0.1, "#F2C94C", kind="metal")


def succession(s):
    r = room(s, "#ECE7DC", "#7E7262", 7)
    box(-0.1, 0.75, 0, 0.3, 0.26, 0.12, "#7A2E3A", bevel=0.03); box(-0.1, 0.86, 0.12, 0.3, 0.06, 0.36, "#7A2E3A", bevel=0.03)   # the top chair
    if s == 0:
        scattered(r, 4, area=(-0.8, 0.6, -0.8, 0.1)); return
    if s >= 1:
        frame(0.55, 1.05, 0.34, 0.4, 0.34, "#FFFFFF", label="WHO'S NEXT?", size=0.03)
        for k in range(3):
            box(0.55, 0.975, 0.4 + k * 0.08, 0.26, 0.004, 0.04, ["#27AE60", "#F2C94C", "#E5484D" if s < 3 else "#27AE60"][k], bevel=0)
    exec_(-0.1, 0.72, 180, 0)
    if s == 1:
        scattered(r, 2, k0=2, phone=False, area=(-0.8, 0.6, -0.8, -0.2)); return
    n = {2: 2, 3: 3, 4: 4}[s]
    for k in range(n):
        chair(-0.55 + k * 0.3, 0.2, 180, "#3D6FD9"); exec_(-0.55 + k * 0.3, 0.12, 180, k + 1)
    if s >= 3:
        for k in range(n):
            box(-0.55 + k * 0.3, -0.05, 0, 0.12, 0.06, 0.08, "#F2C94C", bevel=0.008)                          # nameplates
    if s >= 4:
        exec_(0.45, 0.35, 225, 6); exec_(0.6, 0.2, 225, 2)


def talent(s):
    r = room(s, "#E8F2E1", "#6E8A5E", 8)
    sizes = {0: 0.0, 1: 0.06, 2: 0.12, 3: 0.2, 4: 0.3}[s]
    for k in range(4):
        x = -0.6 + k * 0.4
        cyl(x, 0.75, 0, 0.07, 0.1, "#C46A3A", verts=16)
        if s == 0:
            cyl(x, 0.75, 0.1, 0.005, 0.06, "#7A5A3A", verts=6)                                                 # bare twigs
        else:
            cyl(x, 0.75, 0.1, 0.01, sizes, "#5A3A22", verts=8)
            sph(x, 0.75, 0.1 + sizes + 0.03, 0.04 + sizes * 0.5, "#3FA34D", scale=(1, 1, 1.2))
    if s == 0:
        box(0.6, -0.3, 0, 0.14, 0.1, 0.08, "#C9A46A", kind="matte", bevel=0.006)                              # someone's packing a box
        exec_(0.6, -0.1, 160, 1); scattered(r, 2, k0=3); return
    if s >= 1:
        frame(-1.06, -0.1, 0.32, 0.5, 0.34, "#FFFFFF", side="left", label="GROWTH", size=0.04)
    if s == 1:
        scattered(r, 2, phone=False, area=(-0.6, 0.5, -0.7, 0.0)); return
    for k in range(2 if s == 2 else 3):
        x = -0.4 + k * 0.45
        exec_(x - 0.08, -0.1, 270, k * 2); exec_(x + 0.08, -0.1, 90, k * 2 + 1)                                # coaching pairs
    if s >= 4:
        for k in range(3):
            box(0.55 + k * 0.14, -0.6, 0, 0.1, 0.1, 0.06 + k * 0.06, "#F2C94C", bevel=0.006)                   # stepping stones up
        exec_(0.83, -0.6, 200, 5)


def talks(s):
    r = room(s, "#EFE7F3", "#7A6A86", 9)
    if s == 0:
        armchair(-0.5, 0.3, 0); armchair(0.55, -0.1, 180)                                                      # far apart, and nobody in them
        exec_(-0.2, 0.7, 90, 0, phone=True); exec_(0.7, 0.5, 270, 1, phone=True)
        box(0.0, 0.0, 0, 0.18, 0.18, 0.004, "#E5484D", bevel=0)
        return
    d = {1: 0.5, 2: 0.36, 3: 0.3, 4: 0.26}[s]
    armchair(-d, 0.25, 270); armchair(d, 0.25, 90)
    table(0.0, 0.25, 0.22, 0.22, 0, "#E8DCC6", h=0.14)
    if s >= 1:
        frame(-0.3, 1.05, 0.36, 0.44, 0.3, "#FFFFFF", label="SBI", size=0.06)
    if s >= 2:
        exec_(-d, 0.25, 270, 0); exec_(d, 0.25, 90, 1)
        cyl(0.04, 0.25, 0.17, 0.025, 0.05, "#FFFFFF", verts=12); cyl(-0.04, 0.22, 0.17, 0.025, 0.05, "#FFFFFF", verts=12)
    if s >= 3:
        box(0.0, 0.18, 0.17, 0.1, 0.13, 0.006, "#FFFFFF", bevel=0)                                             # notes agreed
        clock(0.55, 1.05, 0.62)
    if s >= 4:
        for k in range(2):
            exec_(-0.55 + k * 0.25, -0.5, 300 + k * 30, k + 3); exec_(-0.4 + k * 0.25, -0.5, 120, k + 5)


def voice(s):
    r = room(s, "#F6EAD9", "#8E7A62", 10)
    box(0.55, 0.85, 0, 0.5, 0.04, 0.6, "#7B5B3A", bevel=0.006)                                                  # the boss's door
    if s == 0:
        for k in range(3):
            exec_(0.3 + k * 0.15, 0.55, 0, k)
        box(0.55, 0.83, 0.3, 0.1, 0.006, 0.04, "#E5484D", bevel=0); return
    box(-0.8, 0.6, 0, 0.16, 0.16, 0.36, "#E5484D", bevel=0.01); box(-0.8, 0.52, 0.32, 0.08, 0.006, 0.012, "#14161C", bevel=0)   # suggestion box
    if s == 1:
        scattered(r, 3, phone=False); return
    frame(-0.25, 1.05, 0.28, 0.6, 0.42, "#FFFFFF", label="YOU SAID" if s < 3 else "YOU SAID, WE DID", size=0.035)
    notes_on(-0.25, 1.05, 0.3, 10 if s == 2 else 6, 0.5, 0.22, seed=4)
    if s >= 3:
        for k in range(4):
            box(-0.38 + k * 0.09, 0.975, 0.3 + (k % 2) * 0.06, 0.05, 0.004, 0.03, "#27AE60", bevel=0)
    if s == 2:
        huddle(-0.25, 0.65, 4, a0=215, step=37); return
    if s >= 3:
        cyl(0.0, -0.25, 0, 0.1, 0.12, "#5B6170", verts=20)                                                       # a soapbox for anyone
        exec_(0.0, -0.25, 0, 0)
        ring(0.0, -0.25, 6 if s >= 4 else 4, 0.42, k0=1)


def _shift(objs, dz):
    for o in set(bpy.data.objects) - objs:
        o.location.z += dz


def delegation(s):
    r = room(s, "#E5EAF3", "#6A7690", 11)
    table(-0.2, 0.6, 0.5, 0.3, 0, "#7B5B3A", h=0.22)                                                            # the boss's desk
    exec_(-0.2, 0.85, 180, 0)
    n = {0: 14, 1: 11, 2: 7, 3: 3, 4: 1}[s]
    tray(-0.3, 0.6, 0.25, n)
    if s == 0:
        for k in range(4):
            exec_(-0.6 + k * 0.28, 0.15, 0, k + 1)                                                             # a queue at the desk
        return
    if s >= 1:
        frame(0.55, 1.05, 0.34, 0.42, 0.34, "#FFFFFF", label="WHO DECIDES", size=0.03)
        grid(0.55, 1.05, 0.38, 4, 3, 0.07, lambda i, j, rr: ["#27AE60", "#2F80ED", "#F2C94C"][(i + j) % 3])
    m = {1: 1, 2: 2, 3: 3, 4: 3}[s]
    for k in range(m):
        x = -0.6 + k * 0.5
        desk(x, -0.3, 0, pile=2 if s < 4 else 1, seed=k, screen_on="#2F80ED" if s >= 3 else None); exec_(x, -0.1, 180, k + 2)
    if s == 1:
        for k in range(2):
            exec_(-0.4 + k * 0.28, 0.25, 0, k + 4)
    if s >= 4:
        exec_(0.6, 0.35, 225, 5); exec_(-0.2, 0.3, 160, 6)


def assurance(s):
    r = room(s, "#EEE9E1", "#7E766A", 12)
    def shield(col, glow=False):
        box(-0.3, 0.99, 0.34, 0.3, 0.02, 0.26, col, bevel=0.02, kind="glow" if glow else "plastic")
        cone(-0.3, 0.99, 0.18, 0.15, 0.0, 0.16, col, rot=(180, 0, 0), kind="glow" if glow else "plastic")
    if s == 0:
        frame(-0.3, 1.05, 0.3, 0.5, 0.36, "#FFFFFF", label="ALL GREEN", lab_col="#27AE60", size=0.05)
        for k in range(3):
            box(r.uniform(-0.6, 0.4), r.uniform(-0.6, 0.3), 0, 0.3, 0.012, 0.004, "#2B2F3A", rot=r.uniform(0, 180), bevel=0)  # cracks in the floor
        scattered(r, 3); return
    shield(["#9AA0AA", "#F2C94C", "#2F80ED", "#27AE60"][s - 1], glow=s >= 4)
    frame(0.5, 1.05, 0.32, 0.44, 0.36, "#FFFFFF")
    good = {1: .3, 2: .5, 3: .75, 4: .95}[s]
    grid(0.5, 1.05, 0.36, 5, 4, 0.07, lambda i, j, rr: "#27AE60" if rr.random() < good else rr.choice(["#F2C94C", "#E5484D"]), seed=s)
    if s == 1:
        exec_(0.0, 0.3, 0, 0); return
    if s >= 2:
        exec_(0.3, 0.45, 0, 1); clipboard(0.28, 0.38, 0.2)
        exec_(0.6, 0.4, 340, 2)
    if s >= 3:
        table(-0.2, -0.2, 0.6, 0.36, 0, "#E8DCC6", h=0.2); huddle(-0.2, -0.2, 3, rad=0.36, a0=200, step=70)
        for k in range(3):
            box(-0.35 + k * 0.15, -0.2, 0.23, 0.1, 0.13, 0.006, "#FFFFFF", bevel=0)
    if s >= 4:
        tick_screen(-1.06, 0.3, 0.38, 0.3, 0.2, side="left")


def reporting(s):
    r = room(s, "#E6EDF4", "#5E6E86", 13)
    table(-0.15, 0.4, 0.9, 0.42, 0, "#7B5B3A", h=0.22)
    if s == 0:
        for k in range(4):
            box(-0.45 + k * 0.2, 0.4, 0.25, 0.14, 0.18, 0.14 + k * 0.03, "#FAFAF5", kind="matte", bevel=0.004)    # 200-page board packs
        for k in range(3):
            exec_(-0.45 + k * 0.3, 0.05, 0, k)
        return
    for k in range(3):
        box(-0.45 + k * 0.3, 0.4, 0.25, 0.14, 0.18, 0.012, "#FFFFFF", bevel=0)                                    # one page each
        if s >= 2:
            for j, c in enumerate(["#27AE60", "#F2C94C", "#E5484D" if s < 4 else "#27AE60"]):
                box(-0.49 + k * 0.3 + j * 0.04, 0.4, 0.262, 0.03, 0.04, 0.004, c, bevel=0)
    for k in range(3):
        exec_(-0.45 + k * 0.3, 0.05, 0, k)
    if s >= 2:
        frame(-0.3, 1.05, 0.32, 0.6, 0.36, "#FFFFFF")
        bars_chart(-0.3, 1.05, 0.36, [0.1, 0.16, 0.12, 0.2, 0.24], ["#27AE60", "#27AE60", "#F2C94C", "#27AE60", "#27AE60"])
    if s >= 3:
        box(-1.0, 0.0, 0.3, 0.04, 0.5, 0.3, "#1E2230", bevel=0.008); box(-0.975, 0.0, 0.32, 0.006, 0.46, 0.26, "#2F80ED", kind="glow", bevel=0)
        for k in range(4):
            box(-0.97, -0.16 + k * 0.1, 0.36, 0.004, 0.06, 0.04 + k * 0.04, "#B4F03C", bevel=0)
    if s >= 4:
        exec_(0.55, 0.45, 200, 4)
        tick_screen(0.55, 1.05, 0.62, 0.24, 0.14)


def change(s):
    r = room(s, "#ECEFE4", "#7A806A", 14, win=False)
    box(0.65, 1.0, 0, 0.36, 0.06, 0.56, "#E8DCC6", bevel=0.008); box(0.65, 0.96, 0.02, 0.3, 0.02, 0.5, "#9FD3F0" if s >= 3 else "#7B5B3A", kind="glass" if s >= 3 else "plastic", bevel=0)  # the door to the future
    if s == 0:
        sph(-0.1, 0.0, 0.18, 0.2, "#8C949F", kind="matte")                                                    # pushing a boulder
        exec_(-0.35, -0.15, 300, 0); exec_(0.15, 0.2, 120, 1)
        scattered(r, 2, k0=2, area=(-0.8, 0.6, -0.8, -0.4)); return
    path = [(-0.8, -0.75), (-0.4, -0.3), (0.0, 0.0), (0.35, 0.45), (0.65, 0.85)]
    for (a, b) in zip(path, path[1:]):
        paint(a[0], a[1], b[0], b[1], 0.2, "#D9C9A6", z=0.002)
    if s >= 1:
        frame(-0.4, 1.05, 0.36, 0.5, 0.3, "#FFFFFF", label="THE PLAN", size=0.04)
    flags = {1: 1, 2: 2, 3: 3, 4: 4}[s]
    for k in range(flags):
        x, y = path[k + 0][0] + 0.14, path[k + 0][1] + 0.0
        cyl(x, y, 0, 0.008, 0.26, "#5B6170", verts=8); box(x + 0.04, y, 0.2, 0.08, 0.008, 0.05, "#27AE60" if k < flags else "#F2C94C", bevel=0)
    if s == 1:
        exec_(-0.4, 0.5, 0, 0); scattered(r, 2, k0=1, area=(0.0, 0.7, -0.8, -0.3)); return
    walkers = {2: 2, 3: 4, 4: 6}[s]
    for k in range(walkers):
        f = (k + 0.5) / 6
        i = min(3, int(f * 4)); t = f * 4 - i
        x = path[i][0] + (path[i + 1][0] - path[i][0]) * t; y = path[i][1] + (path[i + 1][1] - path[i][1]) * t
        exec_(x, y, 220, k)


def example(s):
    r = room(s, "#F1ECE2", "#7E7262", 15)
    box(0.55, 0.75, 0, 0.04, 0.56, 0.6, "#9FD3F0", kind="glass", bevel=0.004)                                     # the corner office
    if s == 0:
        exec_(0.8, 0.75, 270, 0, phone=True)                                                                   # the leader, behind glass
        table(0.8, 0.6, 0.3, 0.2, 90, "#7B5B3A", h=0.2)
        for k in range(3):
            exec_(-0.6 + k * 0.3, -0.2, 20, k + 1, phone=k == 1)
        return
    if s >= 1:
        frame(-0.4, 1.05, 0.36, 0.5, 0.3, "#FFFFFF", label="OUR RULES", size=0.04)
    if s == 1:
        exec_(0.8, 0.75, 270, 0); table(0.8, 0.6, 0.3, 0.2, 90, "#7B5B3A", h=0.2)
        scattered(r, 3, k0=1, phone=False, area=(-0.8, 0.3, -0.8, 0.0)); return
    # the leader's out on the floor, doing what they ask of everyone else
    exec_(-0.1, 0.1, 0, 0)
    clipboard(-0.12, 0.02, 0.2)
    n = {2: 2, 3: 4, 4: 5}[s]
    for k in range(n):
        a = math.radians(210 + k * 30)
        exec_(-0.1 + 0.4 * math.cos(a), 0.1 + 0.4 * math.sin(a), math.degrees(math.atan2(0.1 - (0.1 + 0.4 * math.sin(a)), -0.1 - (-0.1 + 0.4 * math.cos(a)))) + 90, k + 1)
    if s >= 3:
        for k in range(3):
            box(0.25 + k * 0.2, -0.55, 0, 0.12, 0.08, 0.004, "#27AE60", bevel=0)
    if s >= 4:
        box(0.75, -0.6, 0, 0.14, 0.14, 0.2, "#27AE60", bevel=0.01)                                               # the bin everyone uses


SCENES = {"purpose": purpose, "strategy": strategy, "culture": culture, "cases": cases, "invest": invest, "benefits": benefits,
          "succession": succession, "talent": talent, "talks": talks, "voice": voice, "delegation": delegation, "assurance": assurance,
          "reporting": reporting, "change": change, "example": example}


def render(sid, s, w, h, out):
    K.studio(w, h); K.MATS.clear()
    SCENES[sid](s)
    bpy.context.scene.render.filepath = f"{out}/sl_{sid}_{s}.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    preview = "preview" in args
    ids = [a for a in args if a in SCENES] or list(SCENES)
    stages = [int(a[1:]) for a in args if a.startswith("s") and a[1:].isdigit()] or [0, 1, 2, 3, 4]
    w, h = (320, 240) if preview else (640, 480)
    out = os.path.join(K.WORK, "sl_prev" if preview else "scenes"); os.makedirs(out, exist_ok=True)
    for sid in ids:
        t = time.time()
        for s in stages:
            render(sid, s, w, h, out)
        print(f"== {sid} {time.time() - t:.0f}s", flush=True)
