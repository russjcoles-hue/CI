"""Building blocks for the Senior Leadership scenes: office furniture, wall boards with real structure on them
(kanban, RAG lists, charts, org charts, roadmaps, matrices), and the clutter that goes away as things improve.
Everything sits in the same 2.16 x 2.16 room as the CI scenes: back wall at y = 1.05, left wall at x = -1.06."""
import math, random
import scenes as K
from scenes import box, cyl, sph, cone, text, paint, chair, table, paper_pile, crumple, board_on_wall, person

NOTE = ["#F2E35C", "#F7A6C8", "#9ED8F2", "#B4F03C"]
RAG = {"r": "#E5484D", "a": "#F2C94C", "g": "#27AE60", "b": "#2F80ED", "n": "#C9CED6"}
SUITS = ["#2F3A56", "#7A2E3A", "#3D6FD9", "#5B6170", "#2E7D6B", "#8E5BB0", "#B5652B"]
SKINS = ["#E8B48A", "#C68A5E", "#8D5A3B", "#F1C8A5"]


def exec_(x, y, rot=0, k=0, phone=False):
    person(x, y, rot, top=SUITS[k % len(SUITS)], legs="#23283A", skin=SKINS[k % 4], phone=phone)


def seated(x, y, rot=0, k=0):
    """Someone sitting: shorter, on a chair at (x, y)."""
    a = math.radians(rot)
    cyl(x, y, 0.12, 0.05, 0.05, "#23283A", verts=16)
    sph(x, y, 0.21, 0.07, SUITS[k % len(SUITS)], scale=(1, 0.8, 1.1))
    cyl(x, y, 0.17, 0.068, 0.07, SUITS[k % len(SUITS)], verts=16)
    sph(x, y, 0.33, 0.055, SKINS[k % 4])


# ------------------------------------------------------------------ the walls

def board(side, u, z, w, h, face="#FFFFFF", frame="#5B6170"):
    if side == "back":
        board_on_wall(u, 1.05, z, w, h, face, frame, "back")
    else:
        board_on_wall(-1.06, u, z, w, h, face, frame, "left")


def patch(side, u, z, w, h, col, off=0.072, d=0.006, kind="plastic", rot=0):
    """A flat shape stuck on a wall board's face: u along the wall, z up."""
    if side == "back":
        box(u, 1.05 - off, z, w, d, h, col, bevel=0, kind=kind, tilt=(0, rot))
    else:
        box(-1.06 + off, u, z, d, w, h, col, bevel=0, kind=kind, tilt=(rot, 0))


def label(side, u, z, s, size, col="#14161C", off=0.08):
    if side == "back":
        text(u, 1.05 - off, z, s, size, col)
    else:
        text(-1.06 + off, u, z, s, size, col, rot=(90, 0, -90))


def seg(side, u0, z0, u1, z1, col, t=0.012, off=0.074):
    L = math.hypot(u1 - u0, z1 - z0); ang = math.degrees(math.atan2(z1 - z0, u1 - u0))
    if side == "back":
        box((u0 + u1) / 2, 1.05 - off, (z0 + z1) / 2 - t / 2, L, 0.004, t, col, bevel=0, tilt=(0, -ang))
    else:
        box(-1.06 + off, (u0 + u1) / 2, (z0 + z1) / 2 - t / 2, 0.004, L, t, col, bevel=0, tilt=(ang, 0))


def kanban(side, u, z, w, h, counts, seed=0, heads=("#9AA4B2", "#2F80ED", "#27AE60")):
    board(side, u, z, w, h)
    r = random.Random(seed); n = len(counts); cw = w / n
    for i, c in enumerate(counts):
        cu = u - w / 2 + cw * (i + .5)
        patch(side, cu, z + h - 0.035, cw - 0.02, 0.03, heads[i % len(heads)])
        if i:
            patch(side, u - w / 2 + cw * i, z + 0.03, 0.004, h - 0.06, "#C9CED6")
        for k in range(c):
            patch(side, cu + ((k % 2) - .5) * cw * 0.45, z + h - 0.09 - (k // 2) * 0.065, 0.05, 0.05, r.choice(NOTE), off=0.074)


def rag_rows(side, u, z, w, h, cols, frame="#5B6170"):
    board(side, u, z, w, h, frame=frame)
    n = len(cols); rh = (h - 0.04) / n
    for i, c in enumerate(cols):
        zz = z + h - 0.02 - rh * (i + 1) + rh * 0.2
        patch(side, u - w / 2 + 0.04, zz, 0.035, rh * 0.6, RAG.get(c, c))
        patch(side, u + 0.03, zz + rh * 0.15, w - 0.16, rh * 0.25, "#9AA4B2")


def bar_chart(side, u, z, w, h, vals, cols, target=None, frame="#5B6170"):
    board(side, u, z, w, h, frame=frame)
    n = len(vals); bw = (w - 0.08) / n
    patch(side, u, z + 0.04, w - 0.06, 0.006, "#5B6170")
    for i, (v, c) in enumerate(zip(vals, cols)):
        patch(side, u - w / 2 + 0.04 + bw * (i + .5), z + 0.045, bw * 0.6, max(0.004, (h - 0.1) * v), RAG.get(c, c))
    if target is not None:
        patch(side, u, z + 0.045 + (h - 0.1) * target, w - 0.06, 0.006, "#E5484D", off=0.076)


def line_chart(side, u, z, w, h, ys, col="#27AE60", frame="#5B6170"):
    board(side, u, z, w, h, frame=frame)
    pts = [(u - w / 2 + 0.05 + (w - 0.1) * i / (len(ys) - 1), z + 0.05 + (h - 0.1) * y) for i, y in enumerate(ys)]
    for a, b in zip(pts, pts[1:]):
        seg(side, a[0], a[1], b[0], b[1], col, t=0.014)
    for p in pts:
        patch(side, p[0], p[1] - 0.012, 0.024, 0.024, col, off=0.076)


def org_chart(side, u, z, w, h, cells, frame="#5B6170"):
    """cells: colours for 1 + 3 + 6 boxes (top, middle row, bottom row); None leaves a gap."""
    board(side, u, z, w, h, frame=frame)
    top, mid, bot = cells[0], cells[1:4], cells[4:10]
    bw, bh = w * 0.13, h * 0.16
    zt, zm, zb = z + h * 0.72, z + h * 0.43, z + h * 0.12
    patch(side, u, zm + bh, 0.006, zt - zm - bh, "#5B6170"); patch(side, u, zm + bh + 0.02, w * 0.6, 0.006, "#5B6170")
    if top: patch(side, u, zt, bw, bh, top)
    for i, c in enumerate(mid):
        mu = u + (i - 1) * w * 0.3
        patch(side, mu, zm + bh, 0.006, 0.02, "#5B6170")
        if c: patch(side, mu, zm, bw, bh, c)
        patch(side, mu, zb + bh, 0.006, zm - zb - bh, "#5B6170")
        for j in range(2):
            cc = bot[i * 2 + j]
            bu = mu + (j - .5) * w * 0.15
            if cc: patch(side, bu, zb, bw * 0.85, bh, cc)


def roadmap(side, u, z, w, h, done, n=5, lanes=("#2F80ED", "#9B51E0", "#27AE60"), frame="#5B6170"):
    board(side, u, z, w, h, frame=frame)
    for i, c in enumerate(lanes):
        zz = z + 0.05 + i * (h - 0.1) / len(lanes)
        patch(side, u - w * 0.2 + i * 0.05, zz, w * 0.45, 0.03, c)
    patch(side, u, z + h - 0.06, w - 0.08, 0.008, "#2B2F3A")
    for k in range(n):
        mu = u - w / 2 + 0.06 + (w - 0.12) * k / (n - 1)
        patch(side, mu, z + h - 0.075, 0.035, 0.035, "#27AE60" if k < done else "#C9CED6", off=0.076, rot=45)


def matrix(side, u, z, w, h, dots, frame="#5B6170"):
    board(side, u, z, w, h, frame=frame)
    patch(side, u, z + 0.03, 0.006, h - 0.06, "#5B6170"); patch(side, u, z + h / 2, w - 0.06, 0.006, "#5B6170")
    patch(side, u + w / 4, z + h * 0.52, w / 2 - 0.05, h / 2 - 0.06, "#E3F6E8", off=0.07)
    for (fu, fz, c) in dots:
        patch(side, u - w / 2 + 0.04 + (w - 0.08) * fu, z + 0.04 + (h - 0.1) * fz, 0.045, 0.045, c, off=0.075)


def heat(side, u, z, w, h, cols, rows, fn, seed=0, frame="#5B6170"):
    board(side, u, z, w, h, frame=frame)
    r = random.Random(seed); cw, ch = (w - 0.06) / cols, (h - 0.06) / rows
    for i in range(cols):
        for j in range(rows):
            c = fn(i, j, r)
            if c: patch(side, u - w / 2 + 0.03 + cw * (i + .5), z + 0.03 + ch * j + ch * 0.08, cw * 0.84, ch * 0.84, RAG.get(c, c))


def poster(side, u, z, w, h, col, lines=3, line_col="#FFFFFF", icon=None):
    board(side, u, z, w, h, col, frame=col)
    for k in range(lines):
        patch(side, u, z + 0.04 + k * 0.045, w * 0.7, 0.018, line_col)
    if icon:
        patch(side, u, z + h - 0.12, 0.08, 0.08, icon, rot=45)


def screen_wall(side, u, z, w, h, col="#20305E", bars=None):
    if side == "back":
        box(u, 1.05 - 0.05, z, w + 0.04, 0.03, h + 0.04, "#1E2230", bevel=0.008)
    else:
        box(-1.06 + 0.05, u, z, 0.03, w + 0.04, h + 0.04, "#1E2230", bevel=0.008)
    patch(side, u, z + 0.02, w, h, col, off=0.068, kind="glow")
    if bars:
        for i, (v, c) in enumerate(bars):
            patch(side, u - w / 2 + 0.05 + (w - 0.1) * (i + .5) / len(bars), z + 0.05, (w - 0.1) / len(bars) * 0.55, (h - 0.1) * v, c, off=0.072, kind="glow")


def frame_pic(side, u, z, w=0.14, h=0.11, seed=0):
    r = random.Random(seed)
    board(side, u, z, w, h, r.choice(["#9ED8F2", "#B4E1C0", "#F7D59A"]), "#7B5B3A")
    patch(side, u, z + 0.03, w * 0.4, h * 0.45, r.choice(["#3F8A54", "#2F80ED", "#C46A3A"]))


def sticky_mess(side, u0, u1, z0, z1, n, seed=0):
    r = random.Random(seed)
    for i in range(n):
        patch(side, r.uniform(u0, u1), r.uniform(z0, z1), 0.055, 0.055, r.choice(NOTE), off=0.045, rot=r.uniform(-25, 25))


def clock(side, u, z):
    K.clock(u if side == "back" else -1.06, 1.05 if side == "back" else u, z, side)


def window(side, u, z, w, h, blinds=0):
    if side == "back":
        K.window(u, 1.05, z, w, h, "back")
    else:
        K.window(-1.06, u, z, w, h, "left")
    for k in range(blinds):
        patch(side, u, z + h - 0.03 - k * 0.045, w, 0.025, "#E3E6EC", off=0.075)


def door(side, u, glass=False, open_=False, col="#7B5B3A"):
    w, h = 0.26, 0.56
    if side == "back":
        box(u, 1.05 - 0.04, 0, w + 0.04, 0.02, h + 0.03, "#F4F4F4", bevel=0.004)
        if open_:
            box(u - w / 2 + 0.02, 1.05 - 0.15, 0, 0.02, w, h, "#9FD3F0" if glass else col, kind="glass" if glass else "plastic", rot=0, bevel=0.004)
            patch(side, u, 0.0, w, h, "#FFF4D6", off=0.052, kind="glow")
        else:
            box(u, 1.05 - 0.052, 0, w, 0.012, h, "#9FD3F0" if glass else col, kind="glass" if glass else "plastic", bevel=0.004)
            box(u + w / 2 - 0.04, 1.05 - 0.065, 0.27, 0.025, 0.012, 0.012, "#C9CED6", kind="metal", bevel=0)
    else:
        box(-1.06 + 0.04, u, 0, 0.02, w + 0.04, h + 0.03, "#F4F4F4", bevel=0.004)
        box(-1.06 + 0.052, u, 0, 0.012, w, h, "#9FD3F0" if glass else col, kind="glass" if glass else "plastic", bevel=0.004)
        box(-1.06 + 0.065, u + w / 2 - 0.04, 0.27, 0.012, 0.025, 0.012, "#C9CED6", kind="metal", bevel=0)


# ------------------------------------------------------------------ the furniture

def desk(x, y, rot=0, mess=0, scr="#56CCF2", seat=True, sat=None, col="#E8DCC6", seed=0):
    """A workstation facing -y when rot = 0: desk, monitor, keyboard, chair. mess 0-3 adds papers and mugs."""
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    at = lambda dx, dy: (x + dx * ca - dy * sa, y + dx * sa + dy * ca)
    table(x, y, 0.36, 0.22, rot, col, h=0.2)
    mx, my = at(0, 0.05)
    box(mx, my, 0.23, 0.04, 0.03, 0.03, "#2B2F3A", rot=rot, bevel=0.004)
    box(mx, my, 0.26, 0.17, 0.015, 0.11, "#1E2230", rot=rot, bevel=0.005)
    if scr:
        fx, fy = at(0, 0.041)
        box(fx, fy, 0.268, 0.15, 0.004, 0.092, scr, rot=rot, kind="glow", bevel=0)
    kx, ky = at(0, -0.04)
    box(kx, ky, 0.23, 0.12, 0.04, 0.008, "#5B6170", rot=rot, bevel=0.002)
    r = random.Random(seed)
    for i in range(mess):
        px, py = at(r.uniform(-0.15, -0.06), r.uniform(-0.06, 0.06))
        paper_pile(px, py, 0.23, 2 + i * 2, rot=rot + r.uniform(-20, 20), seed=seed + i)
        if i:
            cx, cy = at(r.uniform(0.08, 0.15), r.uniform(-0.08, 0.0))
            cyl(cx, cy, 0.23, 0.018, 0.035, r.choice(["#FFFFFF", "#E5484D", "#2F80ED"]), verts=12)
    if seat:
        sx, sy = at(0, -0.2 if sat is None else -0.18)
        chair(sx, sy, rot + 180 + (r.uniform(-50, 50) if mess >= 2 else 0), "#2B2F3A")
        if sat is not None:
            seated(sx, sy, rot, sat)


def pod(x, y, cols=3, rows=2, mess=0, scr="#56CCF2", aligned=True, sat=(), seed=0, pitch=0.4):
    r = random.Random(seed); k = 0
    for j in range(rows):
        for i in range(cols):
            dx, dy = (i - (cols - 1) / 2) * pitch, (j - (rows - 1) / 2) * 0.46
            rot = 0 if j == 0 else 180
            jit = 0 if aligned else r.uniform(-35, 35)
            ox = 0 if aligned else r.uniform(-0.06, 0.06)
            desk(x + dx + ox, y + dy, rot + jit, mess=mess, scr=scr, sat=(k if k in sat else None), seed=seed + k)
            k += 1


def long_table(x, y, w, d, col="#7B5B3A", leg="#5A4230", h=0.2, oval=False):
    if oval:
        box(x, y, h, w - d, d, 0.03, col, bevel=0.012)
        for dx in (-(w - d) / 2, (w - d) / 2):
            cyl(x + dx, y, h, d / 2, 0.03, col, verts=32)
    else:
        box(x, y, h, w, d, 0.03, col, bevel=0.012)
    for dx in (-w * 0.35, w * 0.35):
        box(x + dx, y, 0, 0.08, d * 0.7, h, leg, bevel=0.01)


def chairs_round(x, y, w, d, n_side=3, ends=True, aligned=True, col="#2B2F3A", seed=0, sat=(), gap=0.18):
    r = random.Random(seed); k = 0; spots = []
    for i in range(n_side):
        fx = (i - (n_side - 1) / 2) * (w - 0.2) / max(1, n_side - 1)
        spots += [(x + fx, y - d / 2 - gap, 0), (x + fx, y + d / 2 + gap, 180)]
    if ends:
        spots += [(x - w / 2 - gap, y, 270), (x + w / 2 + gap, y, 90)]
    for (cx, cy, a) in spots:
        if aligned:
            chair(cx, cy, a, col)
        else:
            chair(cx + r.uniform(-0.1, 0.1), cy + r.uniform(-0.08, 0.08), a + r.uniform(-50, 50), col)
        if k in sat:
            seated(cx, cy, a + 180, k)
        k += 1


def cabinet(x, y, w=0.24, d=0.4, h=0.5, side="left", files=0, col="#B0BAC6"):
    if side == "left":
        box(x, y, 0, w, d, h, col, kind="metal", bevel=0.006)
        for k in range(3):
            box(x + w / 2 + 0.005, y, 0.06 + k * 0.15, 0.01, d - 0.1, 0.1, "#9AA4B2", kind="metal", bevel=0.003)
    else:
        box(x, y, 0, d, w, h, col, kind="metal", bevel=0.006)
        for k in range(3):
            box(x, y - w / 2 - 0.005, 0.06 + k * 0.15, d - 0.1, 0.01, 0.1, "#9AA4B2", kind="metal", bevel=0.003)
    for i in range(files):
        c = ["#2F80ED", "#2F80ED", "#27AE60", "#F2C94C", "#E5484D"][i % 5]
        if side == "left":
            box(x, y - d / 2 + 0.06 + i * 0.07, h, 0.16, 0.05, 0.18, c, bevel=0.006)
        else:
            box(x - d / 2 + 0.06 + i * 0.07, y, h, 0.05, 0.16, 0.18, c, bevel=0.006)


def bookcase(x, y, w=0.5, h=0.62, side="back", tidy=True, seed=0):
    r = random.Random(seed)
    if side == "back":
        box(x, y, 0, w, 0.14, h, "#7B5B3A", bevel=0.006)
        for z in (0.02, h * 0.34, h * 0.67):
            box(x, y - 0.06, z, w - 0.03, 0.02, 0.012, "#5A4230", bevel=0)
            for k in range(int(w / 0.04)):
                if not tidy and r.random() < .35: continue
                box(x - w / 2 + 0.03 + k * 0.038, y - 0.02, z + 0.012, 0.028, 0.1, r.uniform(0.11, 0.15),
                    r.choice(["#2F80ED", "#E5484D", "#27AE60", "#F2C94C", "#8E5BB0", "#5B6170"]), tilt=(0, 0 if tidy else r.uniform(-20, 20)), bevel=0.002)
    else:
        box(x, y, 0, 0.14, w, h, "#7B5B3A", bevel=0.006)
        for z in (0.02, h * 0.34, h * 0.67):
            for k in range(int(w / 0.04)):
                if not tidy and r.random() < .35: continue
                box(x + 0.02, y - w / 2 + 0.03 + k * 0.038, z + 0.012, 0.1, 0.028, r.uniform(0.11, 0.15),
                    r.choice(["#2F80ED", "#E5484D", "#27AE60", "#F2C94C", "#8E5BB0", "#5B6170"]), tilt=(0 if tidy else r.uniform(-20, 20), 0), bevel=0.002)


def sofa(x, y, rot=0, col="#3D6FD9", w=0.5):
    a = math.radians(rot); ca, sa = math.cos(a), math.sin(a)
    at = lambda dx, dy: (x + dx * ca - dy * sa, y + dx * sa + dy * ca)
    box(x, y, 0, w, 0.24, 0.1, col, rot=rot, bevel=0.03)
    bx, by = at(0, 0.1); box(bx, by, 0.1, w, 0.06, 0.13, col, rot=rot, bevel=0.025)
    for s in (-1, 1):
        ax, ay = at(s * (w / 2 - 0.03), 0); box(ax, ay, 0.1, 0.06, 0.22, 0.06, col, rot=rot, bevel=0.02)


def armchair(x, y, rot=0, col="#7A2E3A"):
    sofa(x, y, rot, col, w=0.24)


def coffee_table(x, y, w=0.26, d=0.18, col="#7B5B3A", cups=2, seed=0):
    table(x, y, w, d, 0, col, h=0.12)
    r = random.Random(seed)
    for i in range(cups):
        cyl(x + r.uniform(-w / 3, w / 3), y + r.uniform(-d / 3, d / 3), 0.15, 0.02, 0.04, r.choice(["#FFFFFF", "#E5484D", "#2F80ED"]), verts=12)


def kitchen(x, y, w=0.9, mess=0, seed=0):
    """A counter against the back wall with a sink, a coffee machine and a kettle."""
    box(x, y, 0, w, 0.24, 0.26, "#B0BAC6", kind="metal", bevel=0.01)
    box(x, y, 0.26, w + 0.02, 0.26, 0.02, "#E3E6EA", bevel=0.005)
    box(x - w / 4, y, 0.27, 0.18, 0.14, 0.012, "#8C949F", kind="metal", bevel=0)
    box(x + w / 4, y + 0.04, 0.28, 0.12, 0.1, 0.16, "#2B2F3A", bevel=0.01)
    box(x + w / 4, y - 0.012, 0.36, 0.06, 0.004, 0.04, "#E5484D", kind="glow", bevel=0)
    cyl(x + w / 2 - 0.08, y, 0.28, 0.035, 0.08, "#E3E6EA", verts=16)
    r = random.Random(seed)
    for i in range(mess * 3):
        cyl(x + r.uniform(-w / 2.2, w / 2.2), y + r.uniform(-0.08, 0.08), 0.28, 0.02, 0.04, r.choice(["#FFFFFF", "#E5484D", "#2F80ED", "#F2C94C"]), verts=12)


def cooler(x, y):
    box(x, y, 0, 0.14, 0.14, 0.3, "#E3E6EA", bevel=0.01)
    cyl(x, y, 0.3, 0.06, 0.16, "#9FD3F0", kind="glass", verts=20)


def printer(x, y, jam=False):
    box(x, y, 0, 0.26, 0.2, 0.22, "#E3E6EA", bevel=0.01)
    box(x, y, 0.22, 0.24, 0.18, 0.06, "#C9CED6", bevel=0.01)
    if jam:
        for i in range(4):
            box(x + 0.02 * i, y - 0.12 - 0.03 * i, 0.0, 0.13, 0.17, 0.004, "#FAFAF5", rot=20 * i, bevel=0)
        box(x, y - 0.101, 0.18, 0.03, 0.004, 0.02, "#E5484D", kind="glow", bevel=0)


def plant(x, y, h=0.22, pot="#C46A3A"):
    cone(x, y, 0, 0.065, 0.08, 0.13, pot)
    for k in range(6):
        aa = k * 60
        sph(x + 0.04 * math.cos(math.radians(aa)), y + 0.04 * math.sin(math.radians(aa)), 0.13 + h * (0.4 + (k % 3) * 0.15), 0.055, "#3F8A54", scale=(1, 1, 1.5))


def big_plant(x, y):
    plant(x, y, 0.42, pot="#2B2F3A")


def boxes(x, y, n, seed=0, col="#C9A46A"):
    r = random.Random(seed)
    for i in range(n):
        box(x + r.uniform(-0.12, 0.12), y + r.uniform(-0.1, 0.1), (i // 3) * 0.14, 0.16, 0.13, 0.14, col, kind="matte", rot=r.uniform(-20, 20), bevel=0.006)


def partition(x0, y0, x1, y1, h=0.42, col="#9AA4B2"):
    L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, L, 0.04, h, col, rot=a, bevel=0.01)
    for (px, py) in ((x0, y0), (x1, y1)):
        box(px, py, 0, 0.1, 0.1, 0.02, "#5B6170", bevel=0.004)


def glass_wall(x0, y0, x1, y1, h=0.62, door_at=None):
    L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, L, 0.02, h, "#BFE3F7", rot=a, kind="glass", bevel=0)
    box((x0 + x1) / 2, (y0 + y1) / 2, h, L, 0.04, 0.03, "#8C949F", rot=a, kind="metal", bevel=0.004)
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, L, 0.04, 0.03, "#8C949F", rot=a, kind="metal", bevel=0.004)


def lectern(x, y, rot=0):
    box(x, y, 0, 0.16, 0.12, 0.32, "#7B5B3A", rot=rot, bevel=0.01)
    box(x, y - 0.02, 0.32, 0.2, 0.16, 0.03, "#5A4230", rot=rot, tilt=(-15, 0), bevel=0.006)
    cyl(x + 0.05, y - 0.04, 0.33, 0.004, 0.08, "#2B2F3A", verts=6)


def mic(x, y):
    box(x, y, 0, 0.1, 0.1, 0.012, "#2B2F3A", bevel=0.003)
    cyl(x, y, 0.012, 0.006, 0.32, "#2B2F3A", verts=8)
    sph(x, y, 0.34, 0.018, "#5B6170")


def chair_rows(x, y, cols, rows, col="#2B2F3A", sat=(), pitch=0.2, rowgap=0.24, rot=0):
    k = 0
    for j in range(rows):
        for i in range(cols):
            cx, cy = x + (i - (cols - 1) / 2) * pitch, y - j * rowgap
            chair(cx, cy, rot, col)
            if k in sat:
                seated(cx, cy, rot + 180, k)
            k += 1


def coins(x, y, n, z=0.0, col="#F2C94C"):
    for i in range(n):
        cyl(x, y, z + i * 0.012, 0.028, 0.011, col, kind="metal", verts=16)


def money_bag(x, y, s=1.0):
    sph(x, y, 0.07 * s, 0.07 * s, "#C9A46A", kind="matte", scale=(1, 1, 1.1))
    cone(x, y, 0.13 * s, 0.03 * s, 0.02 * s, 0.04 * s, "#C9A46A", kind="matte")
    text(x, y - 0.07 * s, 0.07 * s, "£", 0.06 * s, "#5A4230")


def trophy(x, y, z=0.0, s=1.0):
    box(x, y, z, 0.1 * s, 0.1 * s, 0.04 * s, "#2B2F3A", bevel=0.006)
    cyl(x, y, z + 0.04 * s, 0.012 * s, 0.06 * s, "#F2C94C", kind="metal", verts=10)
    cone(x, y, z + 0.1 * s, 0.025 * s, 0.06 * s, 0.08 * s, "#F2C94C", kind="metal")


def scales(x, y, z, tip=0, w=0.36, s=1.0):
    box(x, y, z, 0.16 * s, 0.12 * s, 0.03 * s, "#5B6170", bevel=0.006)
    cyl(x, y, z + 0.03 * s, 0.01 * s, 0.24 * s, "#C9A46A", kind="metal", verts=10)
    box(x, y, z + 0.27 * s, w * s, 0.016 * s, 0.016 * s, "#C9A46A", kind="metal", tilt=(0, tip), bevel=0)
    for sgn in (-1, 1):
        dz = -sgn * math.sin(math.radians(tip)) * w * s / 2
        cyl(x + sgn * w * s / 2, y, z + 0.18 * s + dz, 0.006, 0.09 * s, "#8C949F", kind="metal", verts=6)
        cyl(x + sgn * w * s / 2, y, z + 0.17 * s + dz, 0.06 * s, 0.012 * s, "#C9A46A", kind="metal", verts=24)


def tablet(x, y, z, rot=0, col="#27AE60"):
    box(x, y, z, 0.1, 0.07, 0.008, "#1E2230", rot=rot, bevel=0.003)
    box(x, y, z + 0.008, 0.088, 0.058, 0.002, col, rot=rot, kind="glow", bevel=0)


def binder_stack(x, y, z, n, rot=0, col="#FAFAF5"):
    for i in range(n):
        box(x, y, z + i * 0.03, 0.13, 0.17, 0.028, col if i % 3 else "#E3E6EA", rot=rot + (i % 2) * 4, kind="matte", bevel=0.003)


def rug(x, y, w, d, col="#7A2E3A", border="#E8DCC6", rot=0):
    box(x, y, 0.0, w, d, 0.006, border, rot=rot, bevel=0, kind="matte")
    box(x, y, 0.004, w - 0.06, d - 0.06, 0.006, col, rot=rot, bevel=0, kind="matte")


def floor_lamp(x, y, on=True):
    box(x, y, 0, 0.1, 0.1, 0.012, "#2B2F3A", bevel=0.003)
    cyl(x, y, 0.012, 0.008, 0.42, "#2B2F3A", verts=8)
    cone(x, y, 0.4, 0.07, 0.04, 0.08, "#F7E6C4")
    if on:
        sph(x, y, 0.42, 0.03, "#FFF4D6", kind="glow")


def sideboard(x, y, w=0.5, col="#7B5B3A", side="back"):
    if side == "back":
        box(x, y, 0, w, 0.16, 0.24, col, bevel=0.008)
        for k in range(3):
            box(x - w / 3 + k * w / 3, y - 0.082, 0.04, w / 3 - 0.03, 0.006, 0.16, "#5A4230", bevel=0)
    else:
        box(x, y, 0, 0.16, w, 0.24, col, bevel=0.008)


def bench(x, y, w=0.5, rot=0, col="#7B5B3A"):
    box(x, y, 0.1, w, 0.14, 0.03, col, rot=rot, bevel=0.008)
    a = math.radians(rot)
    for s in (-1, 1):
        box(x + s * (w / 2 - 0.04) * math.cos(a), y + s * (w / 2 - 0.04) * math.sin(a), 0, 0.04, 0.12, 0.1, "#5B6170", rot=rot, bevel=0.004)
