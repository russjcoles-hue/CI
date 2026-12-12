"""Improvement scenes for the Senior Leadership board: a furnished room for each of its 15 leadership areas, in five
stages. Stage 0 is how it is; stages 1-4 follow its ladder (Written Down, Owned, Embedded, Lived). Each room has a big
centre piece, walls with real structure on them, and changes you can see at tile size. Same studio and camera as the
CI scenes. Run with Blender's Python: sl_scenes.py [preview] [ids...] [s0..s4]"""
import sys, os, time, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scenes as K
from scenes import box, cyl, sph, cone, text, paint, platform, walls, chair, table, paper_pile, crumple, screen
from sl_kit import *
import bpy


def room(wall, floor, skirting="#5B6170"):
    platform(floor); walls(wall, skirting=skirting)


def litter(r, n, x0=-0.85, x1=0.85, y0=-0.85, y1=0.1):
    for i in range(n):
        crumple(r.uniform(x0, x1), r.uniform(y0, y1), seed=i + int(x0 * 10))


def flipchart(x, y, lines=0, col="#2F80ED"):
    for dx in (-0.09, 0.09):
        box(x + dx, y + 0.03, 0, 0.014, 0.014, 0.6, "#5B6170", kind="metal", bevel=0)
    box(x, y + 0.03, 0.16, 0.2, 0.014, 0.014, "#5B6170", kind="metal", bevel=0)
    box(x, y, 0.28, 0.26, 0.012, 0.34, "#FAFAF5", bevel=0.003)
    box(x, y, 0.6, 0.28, 0.03, 0.03, "#2B2F3A", bevel=0.004)
    for k in range(lines):
        box(x - 0.02 + (k % 2) * 0.02, y - 0.008, 0.54 - k * 0.055, 0.17 - (k % 3) * 0.03, 0.004, 0.02, col if k else "#E5484D", bevel=0)


def rocks(x, y, n=5, seed=0, col="#8C949F"):
    r = random.Random(seed)
    for i in range(n):
        rr = r.uniform(0.04, 0.08)
        sph(x + r.uniform(-0.14, 0.14), y + r.uniform(-0.1, 0.1), rr * 0.8, rr, col, kind="matte", scale=(1, 0.9, 0.8))


def cloud(x, y, z, s=1.0):
    for (dx, dz, rr) in [(-0.08, 0, 0.07), (0, 0.03, 0.09), (0.09, 0, 0.07), (0.04, -0.03, 0.06), (-0.04, -0.03, 0.06)]:
        sph(x + dx * s, y, z + dz * s, rr * s, "#6A7180", kind="matte")


# ------------------------------------------------------------------ 1 Purpose: an open-plan office that finds its direction

def purpose(s):
    room("#F1E9DA", "#B08A62")
    r = random.Random(1)
    window("left", 0.35, 0.3, 0.5, 0.34, blinds=0 if s else 3)
    printer(0.85, 0.85, jam=s == 0); cooler(0.55, 0.88)
    if s == 0:
        for k, (u, c) in enumerate([(-0.65, "#E5484D"), (-0.3, "#2F80ED"), (0.05, "#F2C94C"), (0.32, "#9B51E0")]):
            poster("back", u, 0.32 + (k % 2) * 0.08, 0.2, 0.26, c, lines=2, icon="#FFFFFF")
            patch("back", u, 0.5 + (k % 2) * 0.08, 0.12, 0.025, "#FFFFFF", off=0.08, rot=[40, -130, 90, 200][k])   # arrows every which way
        sticky_mess("left", -0.8, -0.1, 0.3, 0.7, 10, seed=2)
        pod(0.1, -0.25, 3, 2, mess=2, aligned=False, scr="#9AA4B2", seed=3)
        boxes(-0.75, -0.75, 4, seed=4)
        litter(r, 7)
        exec_(-0.45, 0.45, 60, 0, phone=True); exec_(0.75, 0.35, 250, 1, phone=True)
        return
    # the purpose, written down: one framed statement where the posters were
    board("back", -0.2, 0.28, 0.66, 0.44, "#FFFFFF", "#2B2F3A")
    patch("back", -0.2, 0.56, 0.1, 0.1, "#F2C94C", rot=45); patch("back", -0.2, 0.585, 0.05, 0.05, "#FFFFFF", off=0.076, rot=45)
    for k in range(3):
        patch("back", -0.2, 0.33 + k * 0.05, 0.46 - k * 0.08, 0.022, "#2B2F3A")
    if s == 1:
        poster("back", 0.42, 0.36, 0.18, 0.24, "#9B51E0", lines=2)
        pod(0.1, -0.25, 3, 2, mess=1, aligned=False, scr="#9AA4B2", seed=3)
        litter(r, 3); boxes(-0.75, -0.75, 2, seed=4)
        return
    for k in range(10):                                                                                # everyone's notes round it
        a = 2 * math.pi * k / 10
        patch("back", -0.2 + 0.4 * math.cos(a), 0.5 + 0.27 * math.sin(a), 0.055, 0.055, NOTE[k % 4], off=0.045)
    if s == 2:
        pod(0.1, -0.25, 3, 2, mess=1, aligned=True, scr="#56CCF2", seed=3)
        for k in range(3):
            exec_(-0.45 + k * 0.25, 0.6, 180, k)
        return
    # embedded: every desk works to it, the goals cascade off it, an arrow on the floor points at it
    org_chart("left", -0.35, 0.28, 0.55, 0.42, ["#F2C94C", "#27AE60", "#27AE60", "#27AE60"] + ["#2F80ED"] * 6)
    paint(0.6, -0.9, -0.15, 0.7, 0.07, "#B4F03C")
    a = math.atan2(0.7 + 0.9, -0.15 - 0.6)
    for sgn in (-1, 1):
        paint(-0.15, 0.7, -0.15 - 0.14 * math.cos(a + sgn * 0.6), 0.7 - 0.14 * math.sin(a + sgn * 0.6), 0.06, "#B4F03C")
    pod(0.15, -0.3, 3, 2, mess=0, aligned=True, scr="#56CCF2" if s == 3 else "#27AE60", seed=3, sat=(0, 2, 4) if s >= 4 else ())
    if s >= 4:
        for k in range(4):
            frame_pic("back", [-0.62, -0.48, 0.2, 0.36][k], 0.12, seed=k)                                     # customer stories
        plant(-0.85, -0.85); plant(0.85, -0.85, 0.3); big_plant(-0.85, 0.85)
        clock("back", 0.45, 0.62)


# ------------------------------------------------------------------ 2 Strategy: the plan room

def strategy(s):
    room("#E6E9F2", "#6F7FA0")
    r = random.Random(2)
    long_table(0.1, -0.15, 1.1, 0.5, "#E8DCC6", "#9AA0AA")
    chairs_round(0.1, -0.15, 1.1, 0.5, 3, ends=True, aligned=s >= 2, col="#3D6FD9", seed=2, sat=(0, 1, 2, 3) if s >= 4 else ())
    sideboard(0.75, 0.92, 0.4)
    if s < 2:
        window("left", 0.1, 0.32, 0.5, 0.32)
    if s == 0:
        for k, (u, c) in enumerate([(-0.55, "#E5484D"), (-0.1, "#2F80ED"), (0.35, "#F2C94C")]):
            poster("back", u, 0.3 + (k % 2) * 0.1, 0.3, 0.3, c, lines=3)
        sticky_mess("back", -0.8, 0.6, 0.22, 0.75, 14, seed=5)
        for k in range(4):
            binder_stack(-0.25 + k * 0.2, -0.15 + r.uniform(-0.1, 0.1), 0.23, 4 + k, rot=r.uniform(-30, 30))
        boxes(0.7, -0.75, 6, seed=6); boxes(-0.8, 0.6, 4, seed=7)
        litter(r, 6)
        return
    # one page: where we play, how we win, what we stop
    board("back", -0.2, 0.3, 0.8, 0.42)
    for i, c in enumerate(["#2F80ED", "#27AE60", "#E5484D"]):
        u = -0.2 + (i - 1) * 0.26
        patch("back", u, 0.64, 0.22, 0.05, c)
        for k in range(3):
            patch("back", u, 0.36 + k * 0.08, 0.18, 0.05, NOTE[(i + k) % 4], off=0.074)
    if s == 1:
        binder_stack(0.2, -0.15, 0.23, 4, rot=10); boxes(0.7, -0.75, 3, seed=6)
        litter(r, 2)
        return
    roadmap("left", 0.05, 0.28, 0.85, 0.42, done={2: 1, 3: 3, 4: 5}[s])
    box(0.1, -0.15, 0.23, 0.8, 0.34, 0.006, "#BFE3C8", bevel=0)                                       # the map on the table
    for k, (dx, dy, c) in enumerate([(-0.3, -0.05, "#2F80ED"), (-0.1, 0.06, "#2F80ED"), (0.1, -0.02, "#F2C94C"), (0.3, 0.08, "#E5484D")]):
        cyl(0.1 + dx, -0.15 + dy, 0.236, 0.005, 0.08, "#5B6170", verts=6)
        box(0.1 + dx + 0.02, -0.15 + dy, 0.29, 0.04, 0.004, 0.025, "#27AE60" if s >= 3 and k < 3 else c, bevel=0)
    if s == 2:
        for k in range(4):
            exec_(-0.35 + k * 0.3, 0.3, 180, k)
        return
    rag_rows("back", 0.55, 0.28, 0.32, 0.38, ["r", "r", "r", "n"])                                        # the stop list, crossed off
    for k in range(3):
        patch("back", 0.55, 0.58 - k * 0.09, 0.26, 0.012, "#2B2F3A", off=0.078)
    screen_wall("left", -0.75, 0.32, 0.22, 0.16, bars=[(0.4, "#B4F03C"), (0.6, "#B4F03C"), (0.8, "#B4F03C")])
    if s >= 4:
        trophy(0.1, -0.15, 0.236)
        for k in range(4):
            tablet(-0.25 + k * 0.23, -0.3, 0.232)
        plant(0.85, 0.85); plant(-0.85, -0.85, 0.3)


# ------------------------------------------------------------------ 3 Culture: the break-out area

def culture(s):
    room("#F6E3D3", "#C9B79C")
    r = random.Random(3)
    kitchen(-0.45, 0.88, 0.9, mess={0: 3, 1: 2, 2: 1}.get(s, 0), seed=3)
    cyl(-0.92, 0.55, 0, 0.07, 0.2, "#5B6170", verts=20)                                                  # the bin
    if s <= 1:
        for k in range(4 if s == 0 else 1):
            sph(-0.92 + r.uniform(-0.05, 0.05), 0.55 + r.uniform(-0.05, 0.05), 0.22 + k * 0.03, 0.035, "#FAFAF5", kind="matte")
        partition(0.05, 0.75, 0.05, -0.95, h=0.4)
        sofa(0.55, -0.6, 200, "#3D6FD9"); armchair(-0.55, -0.5, 160, "#E5484D")
        for (x, y, a, k) in [(-0.45, 0.2, 90, 0), (-0.6, 0.0, 70, 1), (0.45, 0.35, 270, 2), (0.65, 0.15, 280, 3)]:
            exec_(x, y, a, k)
        poster("left", -0.2, 0.32, 0.4, 0.3, "#E5484D" if s == 0 else "#FFFFFF", lines=3, line_col="#FFFFFF" if s == 0 else "#9AA4B2")
        if s == 0:
            litter(r, 6); boxes(0.75, 0.75, 3, seed=8)
            return
    vals = ["#E5484D", "#2F80ED", "#27AE60", "#F2C94C"]
    big = s >= 3
    for k, c in enumerate(vals):                                                                          # the values on the wall
        u = 0.25 + k * 0.18
        board("back", u, 0.32, 0.15, 0.3 if big else 0.22, c, c)
        patch("back", u, 0.44 + (0.06 if big else 0), 0.06, 0.06, "#FFFFFF", rot=45)
    if s == 1:
        return
    # owned: the partition's gone, the seats face each other, thank-yous go up
    sofa(0.55, -0.55, 200, "#3D6FD9"); armchair(0.05, -0.75, 170, "#E5484D"); armchair(0.55, 0.05, 250, "#E5484D")
    coffee_table(0.4, -0.3, cups=3, seed=s)
    kanban("left", -0.15, 0.28, 0.8, 0.42, [3, 3, 2] if s == 2 else [6, 6, 5], seed=9, heads=("#F2C94C", "#F2C94C", "#F2C94C"))
    for (x, y, a, k) in ([(-0.35, 0.35, 120, 0), (-0.15, 0.2, 300, 2), (0.2, 0.25, 180, 1), (-0.5, 0.05, 30, 3)] if s == 2 else
                         [(-0.35, 0.35, 120, 0), (-0.15, 0.2, 300, 2), (0.2, 0.3, 180, 1), (-0.5, 0.05, 30, 3), (0.75, -0.25, 230, 4), (0.15, -0.5, 330, 5)]):
        exec_(x, y, a, k)
    if s >= 3:
        table(-0.6, -0.35, 0.22, 0.22, 0, "#7B5B3A", h=0.3)                                                 # a high table
        plant(0.85, 0.85); plant(-0.85, -0.85, 0.28)
    if s >= 4:
        for k in range(12):                                                                                # bunting
            u = -0.95 + k * 0.17
            box(u, 1.0, 0.72, 0.08, 0.004, 0.06, ["#E5484D", "#2F80ED", "#27AE60", "#F2C94C"][k % 4], tilt=(0, 45), bevel=0)
        cyl(0.4, -0.3, 0.15, 0.06, 0.05, "#F7D59A", verts=24); cyl(0.4, -0.3, 0.2, 0.06, 0.012, "#F7A6C8", verts=24)  # cake


# ------------------------------------------------------------------ 4 Business Cases: the options on the table

def cases(s):
    room("#E8F0E4", "#8C9A7C")
    r = random.Random(4)
    long_table(0.0, -0.05, 0.95, 0.45, "#7B5B3A")
    chairs_round(0.0, -0.05, 0.95, 0.45, 3, ends=False, aligned=s >= 2, col="#2B2F3A", seed=4, sat=(0, 1, 3, 4) if s >= 4 else ())
    cabinet(-0.86, 0.45, files=0 if s < 3 else 5)
    printer(0.85, 0.85)
    if s == 0:
        binder_stack(0.0, -0.05, 0.23, 9)                                                                   # one option, very thick
        box(0.18, -0.08, 0.23, 0.06, 0.06, 0.05, "#E5484D", bevel=0.01)                                    # and the stamp
        box(0.18, -0.08, 0.28, 0.02, 0.02, 0.05, "#7B5B3A", bevel=0.004)
        sticky_mess("back", -0.7, 0.5, 0.25, 0.7, 10, seed=4)
        paper_pile(-0.55, -0.6, 0.0, 8, spread=0.2, seed=4); litter(r, 5)
        exec_(0.45, -0.45, 330, 0, phone=True)
        return
    # the template: A, B, C, and doing nothing
    board("back", -0.15, 0.3, 0.8, 0.42)
    for i, (L, c) in enumerate(zip("ABC0", ["#2F80ED", "#F2C94C", "#27AE60", "#9AA4B2"])):
        u = -0.15 + (i - 1.5) * 0.19
        patch("back", u, 0.62, 0.15, 0.06, c); label("back", u, 0.64, L, 0.045, "#FFFFFF", off=0.082)
        for k in range(3):
            patch("back", u, 0.36 + k * 0.07, 0.13, 0.02, "#9AA4B2")
    if s == 1:
        binder_stack(-0.1, -0.05, 0.23, 4); paper_pile(0.2, -0.05, 0.23, 3, seed=2)
        return
    for i, c in enumerate(["#2F80ED", "#F2C94C", "#27AE60", "#9AA4B2"]):                                  # four options, side by side
        binder_stack(-0.34 + i * 0.22, -0.05, 0.23, 2, col=c)
    if s == 2:
        scales(0.0, 0.12, 0.23, tip=8, w=0.3, s=0.8)
        for k in range(4):
            exec_(-0.36 + k * 0.24, -0.45, 0, k)
        return
    scales(0.0, 0.12, 0.23, tip=0, w=0.3, s=0.8)
    rag_rows("left", -0.25, 0.28, 0.6, 0.42, ["g", "g", "a", "g", "r", "g"])                                # the decision log
    screen_wall("back", 0.55, 0.32, 0.3, 0.2, bars=[(0.5, "#2F80ED"), (0.8, "#F2C94C"), (0.6, "#27AE60"), (0.2, "#9AA4B2")])
    if s >= 4:
        for k in range(4):
            tablet(-0.34 + k * 0.22, -0.2, 0.232)
        plant(-0.85, -0.85); plant(0.85, -0.85, 0.3)
        box(0.45, 0.25, 0.23, 0.14, 0.1, 0.02, "#27AE60", bevel=0.004)


# ------------------------------------------------------------------ 5 Investment Choices: saying no to say yes

def invest(s):
    room("#F3EEDF", "#9C7A55")
    r = random.Random(5)
    long_table(0.05, -0.2, 1.0, 0.48, "#E8DCC6", "#9AA0AA")
    chairs_round(0.05, -0.2, 1.0, 0.48, 3, ends=False, aligned=s >= 2, col="#7A2E3A", seed=5)
    if s < 4:
        window("left", 0.5, 0.32, 0.4, 0.32)
    sideboard(0.6, 0.92, 0.5)
    if s <= 1:
        for k in range(7 if s == 0 else 3):
            if k % 2 == 0:
                money_bag(-0.3 + k * 0.11 + r.uniform(-0.03, 0.03), -0.2 + r.uniform(-0.12, 0.12), 0.8)
            else:
                coins(-0.3 + k * 0.11, -0.2 + r.uniform(-0.1, 0.1), r.randint(2, 6), 0.23)
        rag_rows("back", -0.2, 0.26, 0.6, 0.46, ["n"] * 9 if s == 1 else ["a"] * 9)                        # the long list
        if s == 0:
            sticky_mess("back", -0.55, 0.15, 0.3, 0.7, 12, seed=5)
            for k in range(6):
                binder_stack(r.uniform(-0.8, 0.8), r.uniform(-0.85, 0.5), 0.0, r.randint(2, 5), rot=r.uniform(0, 90))
            money_bag(0.75, -0.75, 0.9); money_bag(-0.7, -0.8, 0.9)
            litter(r, 4)
        return
    # owned: a matrix of value against effort, and scales on the table
    spread = [(0.2, 0.8), (0.75, 0.7), (0.3, 0.3), (0.8, 0.2), (0.55, 0.55), (0.15, 0.55), (0.65, 0.85), (0.4, 0.15)]
    clust = [(0.7, 0.8), (0.78, 0.68), (0.62, 0.72), (0.2, 0.2), (0.3, 0.12), (0.12, 0.3), (0.55, 0.3), (0.85, 0.85)]
    pts = spread if s == 2 else clust
    matrix("back", -0.2, 0.26, 0.7, 0.46, [(fu, fz, "#27AE60" if (s >= 3 and fu > .5 and fz > .5) else NOTE[i % 4]) for i, (fu, fz) in enumerate(pts)])
    scales(0.05, -0.2, 0.23, tip={2: 10, 3: 0, 4: 0}[s], w=0.36, s=0.9)
    if s == 2:
        for k in range(3):
            exec_(-0.3 + k * 0.35, 0.3, 180, k)
        return
    for i, (c, n) in enumerate([("#27AE60", 3), ("#F2C94C", 2), ("#E5484D", 4)]):                         # go, hold, stop
        box(-0.92, -0.55 + i * 0.32, 0, 0.16, 0.26, 0.2, c, bevel=0.01)
        for k in range(n):
            box(-0.92, -0.62 + i * 0.32 + k * 0.04, 0.2, 0.13, 0.03, 0.16, "#FAFAF5", kind="matte", bevel=0.003)
    if s >= 4:
        screen_wall("left", 0.45, 0.3, 0.42, 0.26, bars=[(0.3, "#27AE60"), (0.55, "#27AE60"), (0.75, "#27AE60"), (0.9, "#B4F03C")])
        trophy(0.45, -0.2, 0.23); plant(0.85, 0.85); plant(0.85, -0.85, 0.3)


# ------------------------------------------------------------------ 6 Benefits Realisation: checking it turned up

def benefits(s):
    room("#E3F0EE", "#7F9C98")
    r = random.Random(6)
    window("left", 0.6, 0.3, 0.36, 0.32)
    sofa(-0.85, -0.55, 90, "#E5484D", w=0.46)
    coffee_table(-0.55, -0.55, cups=2 if s >= 2 else 0, seed=6)
    sideboard(0.84, 0.92, 0.3); cooler(0.9, 0.3)
    if s >= 2:                                                                                              # the benefit, banked
        money_bag(-0.3, 0.3, {2: 0.9, 3: 1.4, 4: 1.9}[s])
        for k in range({2: 1, 3: 2, 4: 4}[s]):
            coins(-0.05 + (k % 2) * 0.07, 0.25 + (k // 2) * 0.09, 4 + k * 3)
    else:
        box(-0.3, 0.3, 0, 0.12, 0.1, 0.012, "#C9A46A", kind="matte", rot=20, bevel=0.004)                  # an empty bag
    pod(0.2, -0.35, 2, 2, mess=max(0, 2 - s), scr="#56CCF2" if s >= 3 else "#9AA4B2", seed=6, sat=(0, 3) if s >= 3 else ())
    if s <= 1:
        for i in range(9 if s == 0 else 5):                                                                  # finished projects, boxed and forgotten
            x, z = -0.75 + (i % 3) * 0.18, (i // 3) * 0.15
            box(x, 0.75, z, 0.16, 0.14, 0.14, "#C9A46A", kind="matte", bevel=0.006)
            box(x, 0.679, z + 0.05, 0.08, 0.004, 0.04, "#FFFFFF", bevel=0)
        if s == 0:
            sticky_mess("back", -0.2, 0.7, 0.3, 0.7, 8, seed=6); litter(r, 5)
            return
    rag_rows("back", 0.25, 0.28, 0.7, 0.44, {1: ["n"] * 6, 2: ["a", "g", "a", "n", "a", "n"], 3: ["g", "g", "a", "g", "g", "a"], 4: ["g"] * 6}[s])
    if s == 1:
        return
    for k in range(6):                                                                                      # an owner for each one
        patch("back", 0.55, 0.315 + k * 0.066, 0.04, 0.04, ["#E8B48A", "#C68A5E", "#8D5A3B", "#F1C8A5"][k % 4], off=0.076)
    vals = {2: [0.1, 0.15, 0.0, 0.0, 0.0, 0.0], 3: [0.1, 0.2, 0.32, 0.45, 0.0, 0.0], 4: [0.12, 0.25, 0.4, 0.58, 0.75, 0.9]}[s]
    bar_chart("left", -0.2, 0.28, 0.7, 0.44, vals, ["g"] * 6, target=0.7)
    if s == 2:
        exec_(-0.65, 0.4, 270, 0); exec_(-0.6, 0.1, 270, 1)
        return
    if s >= 4:
        box(-0.75, 0.82, 0, 0.36, 0.18, 0.5, "#7B5B3A", bevel=0.008)                                         # a trophy cabinet
        box(-0.75, 0.73, 0.04, 0.32, 0.005, 0.42, "#BFE3F7", kind="glass", bevel=0)
        for k in range(3):
            trophy(-0.86 + k * 0.11, 0.82, 0.22, 0.8)
        for k, c in enumerate(["#E5484D", "#2F80ED", "#F2C94C"]):
            cyl(0.75 + k * 0.06, 0.6, 0.0, 0.003, 0.5, "#FFFFFF", verts=6); sph(0.75 + k * 0.06, 0.6, 0.55, 0.05, c, scale=(1, 1, 1.2))
        plant(0.85, -0.85, 0.3)


# ------------------------------------------------------------------ 7 Succession: who sits in the chair next

def succession(s):
    room("#ECE3D6", "#7A5A42", skirting="#5A4230")
    r = random.Random(7)
    table(0.35, 0.55, 0.7, 0.36, 0, "#5A4230", "#3E2C20", h=0.22)                                         # the leader's desk
    box(0.35, 0.82, 0, 0.26, 0.24, 0.13, "#3E2C20", bevel=0.03); box(0.35, 0.93, 0.13, 0.26, 0.06, 0.38, "#3E2C20", bevel=0.03)  # the big chair
    bookcase(-0.5, 0.95, 0.7, 0.62, tidy=s >= 2, seed=7)
    rug(0.35, 0.45, 0.95, 0.75, "#7A2E3A", "#C9A46A")
    table(0.55, -0.55, 0.3, 0.3, 0, "#5A4230", "#3E2C20", h=0.2)                                           # a meeting corner
    for (dx, a) in ((-0.22, 270), (0.22, 90)):
        chair(0.55 + dx, -0.55, a, "#7A2E3A")
    cabinet(-0.86, -0.55, files=2 if s >= 2 else 0)
    floor_lamp(0.9, 0.85, on=s >= 1)
    if s == 0:
        box(0.35, 0.45, 0.25, 0.2, 0.04, 0.08, "#E5484D", bevel=0.006)
        text(0.35, 0.428, 0.27, "VACANT", 0.035, "#FFFFFF")
        org_chart("left", -0.2, 0.28, 0.7, 0.44, ["#E5484D", None, "#9AA4B2", None, None, "#9AA4B2", None, None, "#9AA4B2", None])
        litter(r, 4)
        exec_(-0.3, -0.4, 120, 1, phone=True)
        return
    cells = {1: ["#F2C94C", "#E5484D", "#F2C94C", "#E5484D", "#9AA4B2", "#E5484D", "#9AA4B2", "#E5484D", "#9AA4B2", "#E5484D"],
             2: ["#F2C94C", "#F2C94C", "#F2C94C", "#E5484D", "#9AA4B2", "#F2C94C", "#9AA4B2", "#E5484D", "#9AA4B2", "#F2C94C"],
             3: ["#27AE60", "#27AE60", "#F2C94C", "#27AE60", "#2F80ED", "#F2C94C", "#2F80ED", "#27AE60", "#2F80ED", "#F2C94C"],
             4: ["#27AE60"] * 4 + ["#2F80ED"] * 6}[s]
    org_chart("left", -0.2, 0.28, 0.7, 0.44, cells)
    if s == 1:
        exec_(0.35, 0.82, 180, 0)
        return
    roadmap("back", 0.6, 0.3, 0.42, 0.36, done={2: 1, 3: 3, 4: 5}[s], n=4)                                    # development plans
    if s == 2:
        exec_(0.35, 0.82, 180, 0); exec_(0.1, 0.25, 30, 1); exec_(0.55, 0.25, 330, 2)
        return
    for k in range(3):                                                                                       # the bench: successors, ready
        chair(-0.55 + k * 0.28, -0.35, 180, "#3D6FD9"); seated(-0.55 + k * 0.28, -0.35, 0, k + 1)
        box(-0.55 + k * 0.28, -0.55, 0, 0.12, 0.05, 0.07, "#F2C94C", bevel=0.006)
    if s == 3:
        exec_(0.35, 0.82, 180, 0)
        return
    seated(0.35, 0.82, 180, 3)                                                                               # the deputy in the chair, the leader beside
    exec_(0.75, 0.55, 250, 0)
    boxes(0.85, 0.15, 1, seed=1)
    plant(0.85, -0.85, 0.3); big_plant(-0.88, -0.88)


# ------------------------------------------------------------------ 8 Talent: growing people

def talent(s):
    room("#EAF2DE", "#B7A27F")
    r = random.Random(8)
    window("left", -0.05, 0.36, 0.7, 0.3)
    flipchart(0.8, -0.12, lines={0: 0, 1: 2, 2: 4, 3: 5, 4: 6}[s], col="#27AE60")
    cooler(0.92, 0.42)
    door("back", 0.75, open_=s == 0)
    hs = {0: 0.0, 1: 0.06, 2: 0.13, 3: 0.22, 4: 0.34}[s]
    for k in range(4):                                                                                        # the plants along the wall grow up
        y = -0.65 + k * 0.42
        cone(-0.92, y, 0, 0.07, 0.085, 0.13, "#C46A3A")
        if s == 0:
            cyl(-0.92, y, 0.13, 0.004, 0.06, "#7A5A3A", verts=6)
        else:
            cyl(-0.92, y, 0.13, 0.01, hs, "#5A3A22", verts=8)
            sph(-0.92, y, 0.13 + hs + 0.03, 0.04 + hs * 0.45, "#3F8A54", scale=(1, 1, 1.15))
    if s == 0:
        for k in range(5):
            box(0.4, -0.7, k * 0.03, 0.16, 0.16, 0.025, "#3D6FD9", bevel=0.006)                             # chairs stacked away
        box(-0.1, 0.0, 0.0, 0.6, 0.04, 0.32, "#E8DCC6", tilt=(80, 0), bevel=0.01)                            # tables folded
        box(0.75, 0.72, 0, 0.16, 0.13, 0.12, "#C9A46A", kind="matte", bevel=0.006); exec_(0.75, 0.55, 180, 1)   # someone leaving
        screen_wall("back", -0.25, 0.34, 0.5, 0.28, col="#1E2230")
        binder_stack(-0.45, -0.55, 0, 6, rot=15); boxes(-0.6, 0.45, 3, seed=8)                              # courses in a pile, nobody on them
        litter(r, 3)
        return
    for (x, y) in [(-0.2, 0.15), (0.35, 0.15)] + ([(-0.2, -0.45), (0.35, -0.45)] if s >= 3 else []):
        table(x, y, 0.42, 0.26, 0, "#E8DCC6")
    if s == 1:
        for k, c in enumerate(["#27AE60", "#2F80ED", "#F2C94C"]):
            poster("back", -0.5 + k * 0.3, 0.32, 0.24, 0.32, c, lines=3, icon="#FFFFFF")
        for (x, y) in [(-0.2, 0.15), (0.35, 0.15)]:
            chair(x - 0.1, y - 0.22, 180, "#3D6FD9"); chair(x + 0.1, y - 0.22, 180, "#3D6FD9")
        return
    heat("back", -0.45, 0.28, 0.5, 0.42, 6, 5, lambda i, j, rr: "g" if rr.random() < {2: .35, 3: .65, 4: .95}[s] else rr.choice("ar"), seed=s)
    if s == 2:
        for k, (x, y) in enumerate([(-0.2, 0.15), (0.35, 0.15)]):                                           # coaching pairs
            chair(x - 0.12, y - 0.2, 0, "#3D6FD9"); seated(x - 0.12, y - 0.2, 180, k * 2)
            chair(x + 0.12, y + 0.2, 180, "#3D6FD9"); seated(x + 0.12, y + 0.2, 0, k * 2 + 1)
        return
    screen_wall("back", 0.35, 0.32, 0.42, 0.26, col="#2F80ED", bars=[(0.3, "#FFFFFF"), (0.5, "#FFFFFF"), (0.7, "#B4F03C")])
    for k, (x, y) in enumerate([(-0.2, 0.15), (0.35, 0.15), (-0.2, -0.45), (0.35, -0.45)]):
        for dx in (-0.1, 0.1):
            chair(x + dx, y - 0.2, 0, "#3D6FD9"); seated(x + dx, y - 0.2, 180, k * 2 + (dx > 0))
    if s >= 4:
        for k in range(4):                                                                                    # steps up
            box(0.6 + k * 0.1, -0.85, 0, 0.1, 0.18, 0.04 + k * 0.05, "#F2C94C", bevel=0.006)
        trophy(0.9, -0.85, 0.2, 0.8)
        door("back", 0.75, glass=True)


# ------------------------------------------------------------------ 9 Difficult Conversations: the 1:1 room

def talks(s):
    room("#EFE6F3", "#8E7A96")
    r = random.Random(9)
    window("back", 0.45, 0.3, 0.5, 0.34)
    door("left", -0.5)
    bookcase(-0.88, 0.45, 0.5, 0.5, side="left", tidy=True, seed=9)
    rug(0.05, 0.05, 0.9, 0.7, "#5E4A6E", "#E8DCC6")
    sideboard(-0.3, 0.92, 0.5); floor_lamp(0.88, 0.85, on=s >= 2)
    table(0.6, 0.75, 0.4, 0.24, 0, "#E8DCC6", h=0.2); chair(0.6, 0.55, 180, "#2B2F3A")
    box(0.55, 0.78, 0.23, 0.14, 0.1, 0.01, "#1E2230", bevel=0.003)
    if s == 0:
        armchair(-0.45, 0.4, 300, "#7A2E3A"); armchair(0.6, -0.55, 160, "#7A2E3A")                         # far apart, facing away
        box(-0.98, -0.5, 0.36, 0.006, 0.18, 0.08, "#E5484D", bevel=0)
        exec_(0.65, 0.55, 320, 0, phone=True); exec_(-0.55, -0.15, 120, 1, phone=True)
        cloud(0.0, 0.1, 0.62, 1.2)
        litter(r, 3)
        return
    d = {1: 0.45, 2: 0.3, 3: 0.27, 4: 0.25}[s]
    armchair(0.05 - d, 0.05, 270, "#7A2E3A"); armchair(0.05 + d, 0.05, 90, "#7A2E3A")
    coffee_table(0.05, 0.05, 0.22, 0.2, cups=0 if s == 1 else 2, seed=9)
    board("back", -0.3, 0.32, 0.46, 0.32)                                                                      # Situation, Behaviour, Impact
    for i, (L, c) in enumerate(zip("SBI", ["#2F80ED", "#F2C94C", "#27AE60"])):
        u = -0.3 + (i - 1) * 0.14
        patch("back", u, 0.38, 0.12, 0.2, c); label("back", u, 0.45, L, 0.07, "#FFFFFF", off=0.082)
    if s == 1:
        cloud(0.05, 0.3, 0.66, 0.7)
        exec_(0.7, -0.5, 300, 0)
        return
    seated(0.05 - d, 0.05, 270, 0); seated(0.05 + d, 0.05, 90, 1)
    if s == 2:
        return
    box(0.05, 0.05, 0.155, 0.1, 0.13, 0.006, "#FFFFFF", bevel=0)                                               # notes, agreed
    heat("left", 0.25, 0.32, 0.36, 0.3, 5, 3, lambda i, j, rr: "g" if (i, j) == (2, 1) else "#E3E6EA")        # a follow-up in the diary
    clock("back", 0.82, 0.62)
    plant(0.85, -0.85, 0.3)
    if s >= 4:
        glass_wall(0.4, -0.25, 0.95, -0.25)
        table(0.68, -0.6, 0.22, 0.22, 0, "#7B5B3A", h=0.3)
        exec_(0.58, -0.6, 90, 2); exec_(0.78, -0.6, 270, 3)
        patch("back", 0.45, 0.33, 0.48, 0.32, "#FFE9A8", off=0.07, kind="glow")


# ------------------------------------------------------------------ 10 Employee Voice: from a closed door to a town hall

def voice(s):
    room("#F6EAD9", "#A99A86")
    r = random.Random(10)
    door("back", 0.7, open_=s >= 3)
    box(-0.25, 0.75, 0, 0.9, 0.42, 0.06, "#5B6170", bevel=0.01)                                                # the riser
    box(-0.85, -0.6, 0, 0.16, 0.16, 0.36, "#E5484D" if s else "#8C949F", bevel=0.01)                          # the suggestion box
    box(-0.85, -0.682, 0.32, 0.08, 0.006, 0.012, "#14161C", bevel=0)
    bench(-0.88, 0.0, 0.5, rot=90); cooler(0.88, 0.25)
    if s >= 2:
        plant(0.88, 0.55, 0.26)
    if s == 0:
        box(-0.85, -0.69, 0.22, 0.04, 0.012, 0.05, "#C9A46A", kind="metal", bevel=0.004)                       # padlocked
        for k in range(4):
            exec_(0.65, 0.5 - k * 0.22, 0, k)                                                                  # a queue at the door
        for k in range(6):
            box(0.0, -0.4, k * 0.03, 0.16, 0.16, 0.025, "#2B2F3A", bevel=0.006)                              # chairs stacked away
        box(0.7, 0.95, 0.62, 0.2, 0.004, 0.06, "#E5484D", bevel=0)
        litter(r, 3)
        return
    poster("left", -0.15, 0.32, 0.36, 0.34, "#2F80ED", lines=3, icon="#F2C94C")                                # have your say
    sofa(0.7, -0.88, 180, "#E5484D", w=0.42)
    if s <= 2:
        screen_wall("back", -0.25, 0.36, 0.56, 0.3, col="#1E2230" if s == 1 else "#2F80ED",
                    bars=None if s == 1 else [(0.35, "#FFFFFF"), (0.5, "#FFFFFF"), (0.45, "#F2C94C")])
        lectern(-0.25, 0.68)
    if s == 1:
        chair_rows(0.1, -0.1, 3, 2, col="#2B2F3A")
        return
    kanban("left", 0.45, 0.28, 0.5, 0.42, [5, 5, 4] if s == 2 else [3, 3, 6], seed=10, heads=("#F2C94C", "#2F80ED", "#27AE60"))
    if s == 2:
        for k in range(4):
            exec_(-0.55, 0.15 + k * 0.17, 270, k)
        chair_rows(0.15, -0.1, 3, 2, col="#2B2F3A", sat=(1, 4), rot=0)
        return
    board("back", -0.25, 0.3, 0.7, 0.42)                                                                       # you said, we did
    for k in range(4):
        patch("back", -0.42, 0.36 + k * 0.08, 0.26, 0.05, NOTE[k % 4])
        patch("back", -0.08, 0.36 + k * 0.08, 0.26, 0.05, "#B4F03C")
        patch("back", 0.1, 0.375 + k * 0.08, 0.03, 0.03, "#27AE60", off=0.076, rot=45)
    mic(-0.25, 0.7)
    chair_rows(0.1, -0.05, 4, 2, col="#2B2F3A", sat=(0, 3) if s == 3 else (0, 1, 2, 3, 4, 5, 6, 7), rot=0)
    if s >= 4:
        exec_(-0.25, 0.78, 0, 2)
        screen_wall("back", 0.25, 0.52, 0.3, 0.2, col="#2F80ED", bars=[(0.4, "#FFFFFF"), (0.7, "#B4F03C")])
        plant(0.85, -0.85, 0.3); big_plant(-0.88, 0.88)


# ------------------------------------------------------------------ 11 Delegated Authority: the queue at the boss's desk

def delegation(s):
    room("#E5EAF3", "#8A96AD")
    r = random.Random(11)
    window("back", 0.84, 0.32, 0.26, 0.32)
    sofa(-0.85, -0.45, 90, "#5B6170", w=0.44)
    printer(0.85, 0.5); clock("left", 0.5, 0.62)
    table(-0.45, 0.6, 0.6, 0.34, 0, "#5A4230", "#3E2C20", h=0.22)                                               # the boss's desk
    box(-0.45, 0.84, 0, 0.24, 0.22, 0.12, "#2B2F3A", bevel=0.03); box(-0.45, 0.94, 0.12, 0.24, 0.05, 0.3, "#2B2F3A", bevel=0.03)
    piles = {0: [22, 18, 25], 1: [14, 10, 12], 2: [8, 6], 3: [4], 4: []}[s]
    for i, n in enumerate(piles):
        paper_pile(-0.62 + i * 0.16, 0.6, 0.25, n, seed=i + s)
    if s == 4:
        cone(-0.3, 0.6, 0.25, 0.04, 0.05, 0.07, "#C46A3A"); sph(-0.3, 0.6, 0.36, 0.05, "#3F8A54")
    team = {0: 0, 1: 1, 2: 2, 3: 3, 4: 3}[s]
    for k, (x, y) in enumerate([(0.2, -0.05), (0.62, -0.05), (0.4, -0.55)]):
        desk(x, y, 0, mess=1 if k < team else 0, scr="#56CCF2" if k < team else None, sat=(k + 1) if k < team else None, seed=k)
    if s <= 1:
        exec_(-0.45, 0.84, 180, 0)
        for k in range(5 if s == 0 else 3):
            exec_(-0.45 + (k % 2) * 0.06, 0.28 - k * 0.2, 0, k + 1)                                            # the queue
    if s == 0:
        sticky_mess("back", -0.8, -0.1, 0.35, 0.75, 9, seed=11); litter(r, 4)
        return
    heat("left", -0.15, 0.28, 0.6, 0.42, 5, 4, lambda i, j, rr: ["b", "g", "a", "n"][(i + j) % 4] if s >= 3 else ["b", "n", "a", "n"][(i * j) % 4])
    if s == 1:
        return
    if s == 2:
        exec_(-0.45, 0.84, 180, 0); exec_(-0.4, 0.3, 0, 4)
        return
    rag_rows("back", 0.4, 0.3, 0.42, 0.38, ["g", "g", "b", "g", "g"])
    if s == 3:
        exec_(-0.45, 0.84, 180, 0)
        return
    exec_(0.38, 0.2, 200, 0)                                                                                    # the boss, out coaching
    plant(0.85, 0.85); plant(-0.85, -0.85, 0.3)


# ------------------------------------------------------------------ 12 Risk & Assurance: someone actually checked

def assurance(s):
    room("#EEE9E1", "#7E766A")
    r = random.Random(12)
    window("left", -0.65, 0.3, 0.36, 0.32)
    sofa(-0.86, -0.65, 90, "#5E6B7A", w=0.4); coffee_table(-0.56, -0.65, cups=0 if s == 0 else 1, seed=12)
    rug(0.25, 0.1, 0.95, 0.72, "#5E6B7A", "#E8DCC6")
    printer(0.88, 0.62); floor_lamp(-0.88, -0.95, on=s >= 2)
    if s >= 1:
        scales(0.45, 0.02, 0.22, tip={1: 16, 2: 8}.get(s, 0), s=1.35)                                         # risk weighed up, then balanced
    cabinet(-0.86, 0.35, files={0: 0, 1: 1, 2: 2, 3: 5, 4: 5}[s])
    cabinet(-0.86, -0.15, files={0: 0, 1: 0, 2: 2, 3: 4, 4: 5}[s])
    table(0.25, 0.1, 0.6, 0.34, 0, "#E8DCC6", h=0.22)
    if s == 0:
        board("back", -0.15, 0.32, 0.6, 0.36, "#FFFFFF")
        for k in range(6):
            patch("back", -0.35 + (k % 3) * 0.2, 0.38 + (k // 3) * 0.14, 0.16, 0.1, "#27AE60")
        text(-0.15, 0.975, 0.68, "ALL GREEN", 0.05, "#27AE60")
        for k in range(4):
            box(r.uniform(-0.5, 0.6), r.uniform(-0.7, 0.0), 0.0, 0.32, 0.014, 0.003, "#2B2F3A", rot=r.uniform(0, 180), bevel=0)  # cracks
        cyl(0.5, -0.55, -0.01, 0.12, 0.012, "#14161C", verts=24)                                                # a hole nobody reported
        K.traffic_cone(0.62, -0.38, knocked=True)
        binder_stack(0.25, 0.1, 0.25, 6, col="#C9CED6"); litter(r, 4)
        return
    heat("back", -0.2, 0.28, 0.6, 0.44, 5, 4, lambda i, j, rr: "g" if rr.random() < {1: .15, 2: .35, 3: .6, 4: .9}[s] else ("r" if rr.random() < {1: .7, 2: .5, 3: .3, 4: .2}[s] else "a"), seed=s)
    binder_stack(0.1, 0.1, 0.25, 2, col="#E5484D")                                                               # the risk register
    if s == 1:
        exec_(0.25, 0.4, 180, 0)
        return
    boxes(0.6, -0.5, 2, seed=12, col="#9ED8F2")                                                                  # evidence, opened and checked
    exec_(0.45, -0.25, 200, 1); box(0.41, -0.3, 0.2, 0.08, 0.1, 0.008, "#7B5B3A", rot=200, bevel=0.002)
    if s == 2:
        return
    board("back", 0.55, 0.3, 0.4, 0.4)                                                                           # three lines of defence
    for i, c in enumerate(["#2F80ED", "#F2C94C", "#27AE60"]):
        u = 0.55 + (i - 1) * 0.12
        patch("back", u, 0.62, 0.1, 0.05, c)
        for k in range(3):
            patch("back", u, 0.36 + k * 0.07, 0.08, 0.05, c if k < 3 - i else "#E3E6EA", off=0.074)
    chair(0.25, 0.4, 180, "#2B2F3A"); seated(0.25, 0.4, 0, 2)
    if s >= 4:
        box(-0.6, 0.98, 0.48, 0.18, 0.03, 0.16, "#27AE60", kind="glow", bevel=0.02)                               # the shield
        cone(-0.6, 0.98, 0.34, 0.09, 0.0, 0.14, "#27AE60", rot=(180, 0, 0), kind="glow")
        screen(-0.02, 0.2, 0.25, 0.2, 0.13)
        screen(0.2, 0.22, 0.25, 0.2, 0.13)
        plant(0.85, 0.85); plant(0.85, -0.85, 0.3)


# ------------------------------------------------------------------ 13 Board Reporting: the board pack

def reporting(s):
    room("#DDE3EE", "#4E5A75", skirting="#2B2F3A")
    r = random.Random(13)
    long_table(0.05, -0.05, 1.15, 0.5, "#6B4A33", "#4A3324", oval=True)
    seats = [(-0.35, -0.42, 0), (0.05, -0.42, 0), (0.45, -0.42, 0), (-0.35, 0.32, 180), (0.05, 0.32, 180), (0.45, 0.32, 180)]
    for k, (x, y, a) in enumerate(seats):
        jx, jy, ja = (r.uniform(-0.1, 0.1), r.uniform(-0.06, 0.06), r.uniform(-40, 40)) if s < 2 else (0, 0, 0)
        chair(x + jx, y + jy, a + ja, "#5A3A22")
        px, py = x, y + (0.2 if a == 0 else -0.2)
        if s == 0:
            binder_stack(px, py, 0.23, 6)                                                                         # 200-page packs
        elif s in (1, 2):
            box(px, py, 0.232, 0.13, 0.17, 0.006, "#FFFFFF", bevel=0)
            if s == 2:
                for j, c in enumerate(["#27AE60", "#F2C94C", "#E5484D"]):
                    box(px - 0.04 + j * 0.04, py, 0.239, 0.03, 0.04, 0.003, c, bevel=0)
        else:
            tablet(px, py, 0.232, col="#2F80ED" if s == 3 else "#27AE60")
        if s >= 4 and k in (0, 2, 4, 5):
            seated(x, y, a + 180, k)
    box(0.85, 0.85, 0, 0.3, 0.2, 0.3, "#4A3324", bevel=0.01)                                                     # the credenza
    if s == 0:
        screen_wall("back", -0.15, 0.34, 0.6, 0.34, col="#1E2230")
        litter(r, 3)
        return
    screen_wall("back", -0.15, 0.34, 0.6, 0.34, col="#1E2230" if s < 3 else "#20305E",
                bars=None if s < 3 else [(0.4, "#56CCF2"), (0.55, "#56CCF2"), (0.5, "#F2C94C"), (0.7, "#B4F03C"), (0.85, "#B4F03C")])
    if s >= 2:
        line_chart("left", -0.2, 0.3, 0.6, 0.38, [0.3, 0.35, 0.5, 0.45, 0.65, 0.8])
    if s >= 3:
        screen_wall("left", 0.55, 0.32, 0.36, 0.24, col="#20305E", bars=[(0.6, "#B4F03C"), (0.4, "#F2C94C"), (0.8, "#B4F03C")])
    if s >= 4:
        big_plant(-0.88, -0.88); plant(0.85, -0.85, 0.3)
        clock("back", 0.45, 0.62)


# ------------------------------------------------------------------ 14 Leading Change: from a boulder to an open door

def change(s):
    room("#ECEFE4", "#A6AE92")
    r = random.Random(14)
    window("left", 0.0, 0.3, 0.44, 0.34)
    pod(-0.55, 0.55, 2, 1, mess=1 if s < 2 else 0, scr="#56CCF2" if s >= 2 else "#9AA4B2", seed=14, sat=(0, 1) if s >= 3 else ())
    printer(0.88, 0.32); cooler(0.9, 0.05)
    if s == 1:
        rocks(-0.72, -0.05, 6, seed=14)                                                                         # the boulder, broken up and moved aside
    elif s == 2:
        rocks(-0.78, -0.1, 3, seed=15)
    door("back", 0.65, glass=s >= 3, open_=s >= 4)
    path = [(-0.85, -0.85), (-0.45, -0.35), (0.0, -0.05), (0.35, 0.4), (0.62, 0.86)]
    if s == 0:
        boxes(0.65, 0.75, 6, seed=14)                                                                            # the door, blocked
        sph(-0.15, -0.25, 0.27, 0.29, "#8C949F", kind="matte", scale=(1.1, 1, 0.95))                             # the boulder
        exec_(-0.42, -0.42, 320, 0); exec_(-0.32, -0.55, 330, 1)
        for k in range(3):
            exec_(0.3 + k * 0.2, -0.6 + k * 0.08, 200, k + 2)                                                    # watching
        sticky_mess("back", -0.8, 0.2, 0.3, 0.75, 9, seed=14); litter(r, 3)
        return
    for a, b in zip(path, path[1:]):
        paint(a[0], a[1], b[0], b[1], 0.22, "#D9C9A6", z=0.002)
    line_chart("back", -0.35, 0.3, 0.6, 0.4, [0.7, 0.45, 0.25, 0.35, 0.6, 0.85], col="#2F80ED")                  # the change curve
    flags = {1: 0, 2: 2, 3: 3, 4: 4}[s]
    for k in range(4):
        x, y = path[k + 1][0] + 0.13, path[k + 1][1] - 0.02
        cyl(x, y, 0, 0.008, 0.28, "#5B6170", verts=8)
        box(x + 0.045, y, 0.21, 0.09, 0.008, 0.06, "#27AE60" if k < flags else "#C9CED6", bevel=0)
    if s == 1:
        boxes(0.65, 0.75, 3, seed=14)
        exec_(-0.15, 0.4, 300, 0); exec_(0.3, -0.55, 60, 1)
        return
    if s == 2:
        boxes(0.85, 0.5, 1, seed=14)
    for k in range({2: 2, 3: 4, 4: 6}[s]):
        f = 0.08 + k * 0.15
        i = min(3, int(f * 4)); t = f * 4 - i
        exec_(path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t, 215, k)
    if s >= 3:
        for k in range(4):
            frame_pic("left", -0.6 + k * 0.17, 0.36, seed=k + 3)                                                 # the change champions
        patch("left", -0.35, 0.52, 0.55, 0.04, "#27AE60")
    if s >= 4:
        plant(-0.85, 0.85); plant(0.9, -0.2, 0.3)


# ------------------------------------------------------------------ 15 Leading by Example: out of the glass box

def example(s):
    room("#F1ECE2", "#B59A78")
    r = random.Random(15)
    kitchen(-0.45, 0.9, 0.78, mess=3 if s < 2 else 0, seed=15); cooler(0.1, 0.88)
    armchair(0.42, -0.12, 90, "#3D6FD9"); armchair(0.82, -0.12, 270, "#3D6FD9"); coffee_table(0.62, -0.12, cups=1, seed=15)
    glass_wall(0.25, 0.45, 1.0, 0.45); glass_wall(0.25, 0.45, 0.25, 1.0)                                         # the corner office
    table(0.65, 0.78, 0.44, 0.26, 0, "#5A4230", "#3E2C20", h=0.22)
    pod(-0.35, -0.3, 2, 2, mess={0: 3, 1: 2, 2: 1}.get(s, 0), scr="#56CCF2", seed=15, sat=(0, 1, 3) if s >= 2 else (0, 3))
    if s >= 1:
        poster("left", 0.25, 0.32, 0.42, 0.36, "#FFFFFF", lines=4, line_col="#2F80ED", icon="#27AE60")      # our rules
    for k, c in enumerate(["#27AE60", "#2F80ED", "#5B6170"]):
        cyl(0.55 + k * 0.15, -0.8, 0, 0.06, 0.18, c, verts=20)                                                    # the bins everyone's meant to use
    if s <= 1:
        paper_pile(0.6, 0.78, 0.25, 9, spread=0.05, seed=1); cyl(0.78, 0.72, 0.25, 0.02, 0.04, "#E5484D", verts=12)
        chair(0.65, 0.98, 180, "#2B2F3A"); seated(0.65, 0.98, 0, 0)
        box(0.72, 0.93, 0.3, 0.04, 0.012, 0.06, "#14161C", bevel=0.004)                                          # on the phone
        litter(r, 6 if s == 0 else 3, -0.85, 0.2, -0.85, 0.2)
        if s == 0:
            sticky_mess("left", -0.8, 0.6, 0.3, 0.7, 8, seed=15)
        return
    if s == 2:
        paper_pile(0.6, 0.78, 0.25, 4, seed=1)
        exec_(-0.1, 0.25, 200, 0)                                                                                 # out on the floor
        litter(r, 2, -0.85, 0.2, -0.85, 0.2)
        return
    if s == 3:
        exec_(0.55, -0.6, 160, 0)                                                                                 # doing what everyone's asked to
        sph(0.55, -0.8, 0.2, 0.03, "#FAFAF5", kind="matte")
        exec_(0.3, -0.45, 200, 4)
        return
    for k, (x, y, a) in enumerate([(0.5, 0.78, 270), (0.82, 0.78, 90), (0.65, 0.6, 0)]):                          # the old office is a meeting room now
        chair(x, y, a, "#3D6FD9"); seated(x, y, a + 180, k + 3)
    exec_(-0.35, 0.2, 180, 0)
    plant(-0.85, -0.85); plant(0.9, 0.2, 0.3); big_plant(-0.88, 0.6)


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
