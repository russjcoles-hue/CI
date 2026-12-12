"""Set dressing for the HSEQ scenes: the site and room kit that fills each diorama out to the CI board's standard
(materials, cabins, panels, benches, racking, lockers, structures). Called after each scene builds its own story,
so it only adds context; a few pieces change with the stage where that tells the story (the quarantine cage
emptying, the lighting tower going solar)."""
import math, random
import scenes as K
from scenes import box, cyl, sph, cone, text, paint, chair, table, paper_pile, pallet, traffic_cone
from sl_kit import cabinet, desk, printer, plant, rug, boxes, bench, poster, board, patch, window as wwindow, door, frame_pic, cooler
import hs_scenes as H


# ------------------------------------------------------------------ site kit

def container(x, y, rot=0, col="#2F80ED", L=0.62, W=0.26, h=0.28):
    box(x, y, 0, L, W, h, col, rot=rot, bevel=0.006)
    a = math.radians(rot)
    for k in range(9):
        f = (k + .5) / 9 - .5
        box(x + f * L * math.cos(a) + 0.0, y + f * L * math.sin(a), 0.01, 0.012, W + 0.012, h - 0.02, col, rot=rot, bevel=0)
    box(x, y, h, L + 0.01, W + 0.01, 0.012, col, rot=rot, bevel=0.003)


def pallets(x, y, n=2, load=0.12, seed=0, rot=0):
    for i in range(n):
        pallet(x, y, rot, z=i * (0.05 + load), load=load)


def pipes(x, y, n=6, col="#8C949F", L=0.6, rot=0):
    for i in range(n):
        row, k = divmod(i, 3)
        a = math.radians(rot)
        off = (k - 1) * 0.07 + row * 0.035
        cyl(x - off * math.sin(a), y + off * math.cos(a), 0.035 + row * 0.06, 0.032, L, col, axis="x", rot=rot, kind="metal", verts=16)
    for s in (-1, 1):
        box(x + s * L * 0.35 * math.cos(math.radians(rot)), y + s * L * 0.35 * math.sin(math.radians(rot)), 0, 0.05, 0.26, 0.02, "#8C6A43", rot=rot, bevel=0.004)


def beams(x, y, n=4, L=0.7, rot=0):
    for i in range(n):
        row, k = divmod(i, 2)
        a = math.radians(rot); off = (k - .5) * 0.09
        box(x - off * math.sin(a), y + off * math.cos(a), row * 0.05 + 0.02, L, 0.06, 0.045, "#C0392B", rot=rot, bevel=0.004)
    for s in (-1, 1):
        box(x + s * L * 0.35 * math.cos(math.radians(rot)), y + s * L * 0.35 * math.sin(math.radians(rot)), 0, 0.05, 0.22, 0.02, "#8C6A43", rot=rot, bevel=0.004)


def portaloo(x, y, rot=0):
    box(x, y, 0, 0.16, 0.16, 0.36, "#2F80ED", rot=rot, bevel=0.012)
    box(x, y, 0.36, 0.17, 0.17, 0.02, "#E3E6EA", rot=rot, bevel=0.006)
    box(x, y - 0.082, 0.04, 0.12, 0.004, 0.28, "#2867C9", rot=rot, bevel=0)


def van(x, y, rot=0, col="#FFFFFF"):
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    at = lambda dx, dy: (x + dx * ca - dy * sa, y + dx * sa + dy * ca)
    box(x, y, 0.04, 0.5, 0.24, 0.2, col, rot=rot, bevel=0.03)
    cx, cy = at(0.2, 0); box(cx, cy, 0.14, 0.1, 0.22, 0.08, "#2A3444", rot=rot, kind="glass", bevel=0.02)
    sx, sy = at(-0.05, -0.121); box(sx, sy, 0.1, 0.24, 0.004, 0.05, "#F2994A", rot=rot, bevel=0)
    for dx in (-0.16, 0.16):
        for dy in (-0.115, 0.115):
            px, py = at(dx, dy)
            cyl(px, py, 0.05, 0.05, 0.04, "#17181C", axis="y", rot=rot, kind="matte", verts=16)


def light_tower(x, y, on=True, solar=False):
    box(x, y, 0, 0.26, 0.16, 0.14, "#F2C94C", bevel=0.01)
    cyl(x, y, 0.14, 0.014, 0.62, "#8C949F", kind="metal", verts=10)
    box(x, y, 0.76, 0.24, 0.06, 0.08, "#2B2F3A", bevel=0.006)
    for k in range(3):
        box(x - 0.08 + k * 0.08, y - 0.032, 0.77, 0.06, 0.006, 0.06, "#FFF4D6" if on else "#9AA4B2", kind="glow" if on else "plastic", bevel=0)
    if solar:
        box(x, y + 0.02, 0.18, 0.3, 0.2, 0.012, "#1D3B6E", tilt=(25, 0), kind="glass", bevel=0)


def steel_frame(x0, y0, x1, y1, h=0.62, bays=2):
    """A steel frame going up: columns and beams, where the load is headed."""
    for i in range(bays + 1):
        f = i / bays
        cx, cy = x0 + (x1 - x0) * f, y0 + (y1 - y0) * f
        for dy in (0, 0.42):
            box(cx, cy + dy, 0, 0.05, 0.05, h, "#C0392B", bevel=0.004)
    for dy in (0, 0.42):
        L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
        box((x0 + x1) / 2, (y0 + y1) / 2 + dy, h - 0.05, L, 0.05, 0.05, "#C0392B", rot=a, bevel=0.004)
    for i in range(bays + 1):
        f = i / bays
        box(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + 0.21, h - 0.05, 0.05, 0.42, 0.05, "#C0392B", bevel=0.004)


def heras(x0, y0, x1, y1):
    H.fence(x0, y0, x1, y1)


def cones(pts):
    for (x, y) in pts:
        traffic_cone(x, y)


# ------------------------------------------------------------------ room kit

def lockers(x, y, n=4, side="left", col="#5B7BA8"):
    for i in range(n):
        if side == "left":
            box(x, y + (i - (n - 1) / 2) * 0.13, 0, 0.18, 0.12, 0.55, col, bevel=0.006)
            box(x + 0.092, y + (i - (n - 1) / 2) * 0.13, 0.42, 0.004, 0.06, 0.012, "#DADFE6", bevel=0)
        else:
            box(x + (i - (n - 1) / 2) * 0.13, y, 0, 0.12, 0.18, 0.55, col, bevel=0.006)
            box(x + (i - (n - 1) / 2) * 0.13, y - 0.092, 0.42, 0.06, 0.004, 0.012, "#DADFE6", bevel=0)


def ppe_station(side, u):
    board(side, u, 0.36, 0.42, 0.3, "#E8DCC2", "#3D3B38")
    for k in range(3):
        c = ["#FFFFFF", "#F2C94C", "#2F80ED"][k]
        if side == "left":
            sph(-1.06 + 0.11, u - 0.13 + k * 0.13, 0.56, 0.045, c, scale=(1, 1, 0.7))
            box(-1.06 + 0.1, u - 0.13 + k * 0.13, 0.4, 0.03, 0.1, 0.12, H.HV if k != 1 else H.HVO, bevel=0.01)
        else:
            sph(u - 0.13 + k * 0.13, 1.05 - 0.11, 0.56, 0.045, c, scale=(1, 1, 0.7))
            box(u - 0.13 + k * 0.13, 1.05 - 0.1, 0.4, 0.1, 0.03, 0.12, H.HV if k != 1 else H.HVO, bevel=0.01)


def fire_point(side, u):
    board(side, u, 0.28, 0.2, 0.3, "#E5484D", "#B53A3A")
    if side == "left":
        H.extinguisher(-0.95, u - 0.04, 0.0); H.extinguisher(-0.95, u + 0.05, 0.0, "#14161C")
    else:
        H.extinguisher(u - 0.04, 0.94, 0.0); H.extinguisher(u + 0.05, 0.94, 0.0, "#14161C")


def sign(side, u, z, kind="mand"):
    col = {"mand": "#2F80ED", "warn": "#F2C94C", "safe": "#27AE60", "stop": "#E5484D"}[kind]
    board(side, u, z, 0.12, 0.12, "#FFFFFF", "#FFFFFF")
    patch(side, u, z + 0.03, 0.08, 0.08, col, rot=45 if kind == "warn" else 0)


def workbench(x, y, w=0.6, rot=0, tools=True, seed=0):
    table(x, y, w, 0.26, rot, "#8C6A43", "#5B6170", h=0.22)
    r = random.Random(seed)
    if tools:
        box(x - w / 3, y, 0.25, 0.08, 0.06, 0.06, "#2F80ED", rot=rot, bevel=0.008)                 # a vice
        for k in range(3):
            box(x + r.uniform(-w / 4, w / 3), y + r.uniform(-0.08, 0.08), 0.25, 0.1, 0.02, 0.015, r.choice(["#E5484D", "#F2C94C", "#5B6170"]), rot=rot + r.uniform(0, 90), bevel=0.003)


def tool_board(side, u, z=0.34, w=0.5, h=0.3):
    board(side, u, z, w, h, "#C9A46A", "#7B5B3A")
    for k in range(6):
        uu = u - w / 2 + 0.06 + k * (w - 0.12) / 5
        patch(side, uu, z + 0.06 + (k % 2) * 0.1, 0.03, 0.12, ["#E5484D", "#2B2F3A", "#F2C94C"][k % 3], off=0.074)


def racking(x, y, w=0.6, levels=3, stock=None, side="back", seed=0):
    r = random.Random(seed)
    if side == "back":
        for dx in (-w / 2, w / 2):
            for dy in (-0.12, 0.12):
                box(x + dx, y + dy, 0, 0.03, 0.03, 0.62, "#2F80ED", bevel=0.004)
        for k in range(levels):
            z = 0.04 + k * 0.2
            box(x, y, z, w, 0.26, 0.02, "#F2994A", bevel=0.004)
            for j in range(4):
                if stock is None or r.random() < stock:
                    box(x - w / 2 + 0.08 + j * (w - 0.16) / 3, y, z + 0.02, 0.12, 0.18, 0.11, r.choice(["#C9A46A", "#8C949F", "#2F80ED"]), kind="matte", bevel=0.006)
    else:
        for dy in (-w / 2, w / 2):
            for dx in (-0.12, 0.12):
                box(x + dx, y + dy, 0, 0.03, 0.03, 0.62, "#2F80ED", bevel=0.004)
        for k in range(levels):
            z = 0.04 + k * 0.2
            box(x, y, z, 0.26, w, 0.02, "#F2994A", bevel=0.004)
            for j in range(4):
                if stock is None or r.random() < stock:
                    box(x, y - w / 2 + 0.08 + j * (w - 0.16) / 3, z + 0.02, 0.18, 0.12, 0.11, r.choice(["#C9A46A", "#8C949F", "#2F80ED"]), kind="matte", bevel=0.006)


def cage(x, y, w=0.5, d=0.36, h=0.42, items=0, seed=0, tag="#E5484D"):
    """A mesh cage: quarantine for non-conforming parts, or for gas bottles."""
    for (dx, dy) in [(-w / 2, -d / 2), (w / 2, -d / 2), (-w / 2, d / 2), (w / 2, d / 2)]:
        box(x + dx, y + dy, 0, 0.025, 0.025, h, "#5B6170", kind="metal", bevel=0)
    for z in (0.02, h / 2, h - 0.02):
        box(x, y - d / 2, z, w, 0.01, 0.012, "#8C949F", kind="metal", bevel=0); box(x, y + d / 2, z, w, 0.01, 0.012, "#8C949F", kind="metal", bevel=0)
        box(x - w / 2, y, z, 0.01, d, 0.012, "#8C949F", kind="metal", bevel=0); box(x + w / 2, y, z, 0.01, d, 0.012, "#8C949F", kind="metal", bevel=0)
    for k in range(int(w / 0.05)):
        box(x - w / 2 + k * 0.05, y - d / 2, 0.02, 0.004, 0.004, h - 0.04, "#AEB6C2", kind="metal", bevel=0)
    r = random.Random(seed)
    for i in range(items):
        bx, by = x + r.uniform(-w / 2.6, w / 2.6), y + r.uniform(-d / 3, d / 3)
        box(bx, by, (i // 6) * 0.1, 0.1, 0.08, 0.09, r.choice(["#8C949F", "#C9A46A", "#5B6170"]), rot=r.uniform(0, 40), kind="matte", bevel=0.006)
        K.red_tag(bx, by - 0.045, (i // 6) * 0.1 + 0.03)


def mcc(side, u, n=3, locked=0, glow=True):
    """A row of electrical panels (motor control centre) against a wall: what gets isolated."""
    for i in range(n):
        uu = u + (i - (n - 1) / 2) * 0.2
        if side == "left":
            box(-0.93, uu, 0, 0.18, 0.18, 0.6, "#C9CED6", kind="metal", bevel=0.006)
            box(-0.838, uu, 0.42, 0.006, 0.08, 0.06, "#1E2230", bevel=0)
            sph(-0.835, uu + 0.05, 0.5, 0.012, "#27AE60" if glow else "#5B6170", kind="glow" if glow else "plastic")
            box(-0.835, uu, 0.28, 0.02, 0.03, 0.08, "#E5484D", bevel=0.004)
            if i < locked:
                box(-0.82, uu, 0.25, 0.02, 0.035, 0.04, "#E5484D", bevel=0.004); box(-0.818, uu, 0.2, 0.004, 0.04, 0.05, "#FFFFFF", bevel=0)
        else:
            box(uu, 0.93, 0, 0.18, 0.18, 0.6, "#C9CED6", kind="metal", bevel=0.006)


def valve_run(x0, x1, y, z=0.2, locked=False):
    cyl((x0 + x1) / 2, y, z, 0.035, x1 - x0, "#8C949F", axis="x", kind="metal", verts=16)
    for xx in (x0, x1):
        box(xx, y, 0, 0.06, 0.06, z, "#5B6170", bevel=0.004)
    cyl((x0 + x1) / 2, y, z + 0.035, 0.012, 0.08, "#5B6170", kind="metal", verts=8)
    cyl((x0 + x1) / 2, y, z + 0.115, 0.05, 0.012, "#E5484D", kind="metal", verts=20)
    if locked:
        box((x0 + x1) / 2 + 0.04, y - 0.04, z + 0.08, 0.025, 0.012, 0.035, "#E5484D", bevel=0.004)
        box((x0 + x1) / 2 + 0.04, y - 0.05, z + 0.03, 0.04, 0.004, 0.05, "#FFFFFF", bevel=0)


# ------------------------------------------------------------------ per scene

def d_signin(s):
    container(-0.62, -0.55, 0, "#27AE60"); van(0.6, -0.6, 20); pallets(0.78, 0.3, 2, seed=1)
    portaloo(-0.85, 0.1); cones([(0.35, -0.15), (0.35, -0.35)])


def d_induction(s):
    lockers(-0.95, 0.62, 3, side="left"); door("back", 0.78); fire_point("back", 0.48)
    sign("back", 0.24, 0.62, "mand"); sign("back", 0.38, 0.62, "warn")
    cooler(0.88, 0.5)
    if s < 3:
        table(0.62, -0.62, 0.36, 0.22, 0, "#E8DCC6", h=0.2); paper_pile(0.6, -0.62, 0.23, 4, seed=s)


def d_cards(s):
    lockers(-0.95, -0.35, 4, side="left"); wwindow("left", 0.62, 0.3, 0.34, 0.3)
    bench(-0.55, -0.75, 0.5); H.turnstile(0.62, 0.2, glow="#27AE60" if s >= 3 else None)
    box(0.62, 0.55, 0, 0.04, 0.4, 0.3, "#8C949F", kind="metal", bevel=0.004)
    sign("back", 0.82, 0.6, "mand")
    if s >= 2:
        plant(0.85, 0.85, 0.24)


def d_riskassess(s):
    workbench(0.55, -0.45, 0.6, 0, seed=1)
    box(0.75, -0.45, 0.25, 0.14, 0.14, 0.2, "#2F80ED", bevel=0.01); cyl(0.75, -0.45, 0.45, 0.03, 0.1, "#5B6170", kind="metal", verts=12)  # a pillar drill
    racking(-0.85, -0.55, 0.5, side="left", stock=0.8, seed=2)
    fire_point("left", 0.2); door("back", 0.78); sign("back", 0.55, 0.62, "warn")


def d_method(s):
    workbench(-0.6, -0.45, 0.6, 0, seed=3); tool_board("left", -0.75, w=0.3)
    lockers(-0.95, 0.55, 3, side="left", col="#7A5A8E")
    box(0.55, 0.65, 0.3, 0.5, 0.3, 0.12, "#5B6170", kind="metal", bevel=0.01)                      # bigger machine
    cyl(0.75, 0.55, 0.2, 0.05, 0.3, "#8C949F", axis="y", kind="metal", verts=16)
    racking(0.85, -0.3, 0.5, side="left", stock=0.7, seed=4)


def d_ptw(s):
    desk(0.55, 0.75, 0, mess=2 if s == 0 else 0, scr="#56CCF2", seed=5)
    mcc("left", -0.45, 3, locked=0 if s < 3 else 3)
    valve_run(0.25, 0.85, -0.55, locked=s >= 3)
    cabinet(-0.72, 0.86, side="back", files=0 if s < 2 else 4)
    wwindow("back", 0.62, 0.34, 0.36, 0.28); sign("back", -0.75, 0.62, "mand")
    # the pump being worked on: skid, motor, coupling, and a lock and tag once it's isolated properly
    box(-0.2, -0.15, 0, 0.44, 0.24, 0.05, "#5B6170", kind="metal", bevel=0.006)
    cyl(-0.3, -0.15, 0.15, 0.09, 0.2, "#2F80ED", axis="x", verts=20)
    cyl(-0.06, -0.15, 0.15, 0.07, 0.14, "#27AE60", axis="x", verts=20)
    cyl(-0.06, -0.15, 0.22, 0.03, 0.12, "#8C949F", kind="metal", verts=12)
    if s >= 3:
        box(-0.17, -0.25, 0.1, 0.03, 0.012, 0.05, "#E5484D", bevel=0.004); box(-0.17, -0.26, 0.04, 0.05, 0.004, 0.06, "#F2C94C", bevel=0)
    for k in range(3):
        cyl(-0.75 + k * 0.13, -0.78, 0, 0.055, 0.2, ["#2F80ED", "#2F80ED", "#E5484D"][k], verts=18)            # oil drums
    if s >= 3:
        for (x, y) in [(0.2, -0.75), (0.9, -0.75), (0.2, -0.35), (0.9, -0.35)]:
            H.stake(x, y)
        H.tape(0.2, -0.75, 0.9, -0.75); H.tape(0.2, -0.35, 0.9, -0.35)


def d_itp(s):
    workbench(-0.35, -0.35, 0.6, 0, seed=6)
    pallets(-0.75, -0.75, 2, load=0.1, seed=7)
    if s < 4:
        racking(0.75, 0.55, 0.5, side="back", stock=0.6, seed=8)
    box(-0.9, 0.7, 0, 0.2, 0.3, 0.45, "#5B6170", bevel=0.008); box(-0.8, 0.7, 0.3, 0.004, 0.2, 0.1, "#F2C94C", bevel=0)   # gauge cabinet
    sign("back", 0.3, 0.62, "mand")


def d_ncr(s):
    items = {0: 14, 1: 11, 2: 8, 3: 4, 4: 1}[s]
    cage(0.6, -0.55, 0.55, 0.4, 0.42, items=items, seed=9)                                        # quarantine: empties as causes get fixed
    box(0.6, -0.76, 0.3, 0.3, 0.004, 0.08, "#E5484D", bevel=0)
    desk(0.35, 0.15, 0, mess={0: 3, 1: 2, 2: 1}.get(s, 0), seed=10); printer(0.85, 0.85)
    cabinet(-0.86, 0.5, files=0 if s < 2 else 5); cabinet(-0.86, 0.05, files=0 if s < 3 else 4)


def d_wasteseg(s):
    H.fence(-1.0, 0.95, -1.0, -0.9)
    pallets(0.85, 0.15, 3, seed=11)
    pipes(0.0, -0.85, 5, L=0.5)


def d_energy(s):
    container(-0.8, -0.1, 90, "#27AE60", L=0.6)
    light_tower(-0.25, -0.6, on=s < 2, solar=s >= 3)
    if s <= 1:
        box(0.75, 0.0, 0, 0.3, 0.2, 0.2, "#E5484D", bevel=0.02); cyl(0.75, 0.0, 0.2, 0.02, 0.06, "#2B2F3A", verts=8)   # a fuel bowser
    if s < 4:
        pallets(-0.2, 0.0, 2, seed=12)
    H.fence(-1.0, 0.95, 1.0, 0.95)


def d_lifting(s):
    steel_frame(0.45, 0.45, 0.95, 0.45, h=0.62, bays=2)
    beams(0.55, -0.75, 4, L=0.6); container(-0.75, 0.0, 90, "#2F80ED", L=0.5)
    H.fence(-1.0, 0.95, 0.3, 0.95)


def d_height(s):
    racking(-0.85, -0.5, 0.5, side="left", stock=0.7, seed=13)
    box(0.65, -0.55, 0, 0.3, 0.2, 0.28, "#E5484D", bevel=0.01)                                     # tool trolley
    for k in range(3):
        box(0.65, -0.651, 0.05 + k * 0.08, 0.26, 0.004, 0.05, "#B53A3A", bevel=0)
    for k in range(3):
        box(-0.95, 0.4 + k * 0.08, 0.3, 0.02, 0.05, 0.3, "#C9A46A", kind="matte", bevel=0.004)   # boards stacked against the wall
    fire_point("back", 0.62)
    workbench(-0.38, 0.8, 0.5, 0, seed=16); tool_board("back", -0.38, 0.42, 0.46, 0.26)
    pallets(-0.3, -0.84, 1, load=0.12, seed=17)
    ppe_station("left", 0.05)


def d_hotwork(s):
    racking(-0.85, -0.45, 0.6, side="left", stock=0.8, seed=14)
    for k in range(4):
        cyl(0.3, -0.8 + k * 0.05, 0.04, 0.02, 0.5, "#8C949F", axis="x", kind="metal", verts=10)    # steel stock
    workbench(-0.35, -0.7, 0.5, 0, seed=15)
    box(-0.48, -0.7, 0.25, 0.1, 0.08, 0.08, "#2B2F3A", bevel=0.008)                               # a grinder
    if s >= 2:
        cage(-0.75, 0.75, 0.35, 0.25, 0.4)
    sign("back", -0.2, 0.62, "warn"); sign("back", -0.05, 0.62, "mand")


def d_briefing(s):
    H.fence(-1.0, 0.95, 1.0, 0.95)
    pipes(0.8, 0.15, 6, L=0.5, rot=90); van(0.65, -0.72, 20)
    portaloo(0.9, -0.25); pallets(-0.85, 0.75, 2, seed=16)


def d_stopwork(s):
    # a building going up behind, wrapped in scaffold: brickwork, a tower at each end, boards and rails
    box(0.62, 0.86, 0, 0.7, 0.2, 0.7, "#B5652B", bevel=0.006)
    for k in range(6):
        box(0.62, 0.755, 0.08 + k * 0.11, 0.7, 0.006, 0.006, "#8C4A20", bevel=0)
    for x in (0.3, 0.62, 0.94):
        cyl(x, 0.68, 0, 0.012, 0.8, "#AEB6C2", kind="metal", verts=8)
    for z in (0.26, 0.52):
        box(0.62, 0.68, z, 0.66, 0.1, 0.02, "#C9A46A", kind="matte", bevel=0.003)
        box(0.62, 0.63, z + 0.12, 0.66, 0.012, 0.012, "#F2C94C", bevel=0)
    beams(0.1, -0.85, 4, L=0.55)
    H.fence(-1.0, 0.95, 0.25, 0.95); container(-0.8, 0.1, 90, "#8E5BB0", L=0.5)


DRESS = {"signin": d_signin, "induction": d_induction, "cards": d_cards, "riskassess": d_riskassess, "method": d_method,
         "ptw": d_ptw, "itp": d_itp, "ncr": d_ncr, "wasteseg": d_wasteseg, "energy": d_energy, "lifting": d_lifting,
         "height": d_height, "hotwork": d_hotwork, "briefing": d_briefing, "stopwork": d_stopwork}
