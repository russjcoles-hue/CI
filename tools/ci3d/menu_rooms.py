"""Main menu backdrops: one room per board (CI, HSEQ, Senior Leadership), rendered at 1600 x 900 to sit behind the menu's
own signs, value stream board and characters. The left of the frame stays calm (the menu covers it); the props live on
the right. Same bevelled-primitive kit as the board scenes. Run with Blender's Python: menu_rooms.py [preview] [ci hs lead]"""
import sys, os, math, random, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import bpy
from mathutils import Vector
import stage
import scenes as K
from scenes import box, cyl, sph, cone, text

OUT = os.path.join(K.WORK, "menu"); os.makedirs(OUT, exist_ok=True)
W_Y = 2.0        # the back wall
FLOOR_Z = 0.0


def studio(w, h):
    sc = stage.reset()
    sc.render.resolution_x = w; sc.render.resolution_y = h
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGB"; sc.render.image_settings.color_depth = "8"
    cam = sc.camera
    cam.data.type = "PERSP"; cam.data.lens = 33; cam.data.sensor_width = 36
    cam.location = Vector((0.6, -6.4, 1.5)); cam.data.clip_end = 100
    tgt = Vector((0.6, W_Y, 1.3))
    cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
    for ob in sc.objects:
        if ob.type == "LIGHT" and ob.name != "key":
            ob.data.use_shadow = False
        elif ob.type == "LIGHT":
            ob.rotation_euler = (-Vector((-0.35, -0.9, 1.0)).normalized()).to_track_quat("-Z", "Y").to_euler()
            ob.data.angle = np.radians(22)
    return sc


def shell(wall, dado, floor, skirting="#3A3F52"):
    box(0, W_Y + 0.05, 0, 16, 0.1, 6, wall, bevel=0, kind="matte")                                   # back wall
    box(0, W_Y - 0.01, 0, 16, 0.04, 1.05, dado, bevel=0, kind="matte")                               # lower panel
    box(0, W_Y - 0.035, 0, 16, 0.03, 0.09, skirting, bevel=0)
    box(0, 0, -0.1, 16, 9, 0.1, floor, bevel=0)                                                       # floor, with a little shine


def window(x, z, w, h, sky="#BFDDF2", blinds=True):
    box(x, W_Y - 0.03, z - 0.04, w + 0.14, 0.08, h + 0.14, "#F4F4F4", bevel=0.01)
    box(x, W_Y - 0.06, z, w, 0.02, h, sky, kind="glow", bevel=0)
    box(x, W_Y - 0.08, z + h / 2 - 0.02, w, 0.03, 0.04, "#F4F4F4", bevel=0)
    box(x, W_Y - 0.08, z, 0.04, 0.03, h, "#F4F4F4", bevel=0)
    if blinds:
        for k in range(6):
            box(x, W_Y - 0.1, z + h - 0.08 - k * 0.07, w, 0.012, 0.03, "#E3E6EC", bevel=0)


def shelf(x, w=0.9, h=1.9, col="#7B5B3A", seed=0, files=True):
    r = random.Random(seed)
    box(x, W_Y - 0.22, 0, w, 0.4, h, col, bevel=0.01)
    for k in range(4):
        z = 0.1 + k * (h - 0.15) / 4
        box(x, W_Y - 0.43, z, w - 0.06, 0.02, 0.02, "#5A4230", bevel=0)
        n = 7
        for j in range(n):
            if files:
                box(x - w / 2 + 0.08 + j * (w - 0.14) / n, W_Y - 0.25, z + 0.02, 0.09, 0.3, 0.32 - r.random() * 0.06,
                    r.choice(["#2F80ED", "#E5484D", "#27AE60", "#F2C94C", "#5B6170", "#8E5BB0"]), bevel=0.005)


def plant(x, y, h=1.0, pot="#C46A3A"):
    cone(x, y, 0, 0.18, 0.22, 0.42, pot)
    for k in range(9):
        a = k * 40; rr = 0.12 + (k % 3) * 0.05
        sph(x + rr * math.cos(math.radians(a)), y + rr * math.sin(math.radians(a)), 0.5 + (k % 4) * h * 0.15, 0.16, "#3F8A54", scale=(1, 1, 1.5))


def lamp(x, z=3.3):
    cyl(x, 0.6, z, 0.01, 0.4, "#2B2F3A", verts=8)
    cone(x, 0.6, z - 0.12, 0.26, 0.08, 0.14, "#2B2F3A")
    sph(x, 0.6, z - 0.1, 0.07, "#FFF4D6", kind="glow")


def desk(x, y, w=1.3, d=0.65, col="#E8DCC6", screen_col="#56CCF2"):
    for dx in (-w / 2 + 0.05, w / 2 - 0.05):
        for dy in (-d / 2 + 0.05, d / 2 - 0.05):
            cyl(x + dx, y + dy, 0, 0.025, 0.72, "#8C949F", kind="metal", verts=10)
    box(x, y, 0.72, w, d, 0.04, col, bevel=0.012)
    box(x + 0.2, y + 0.15, 0.76, 0.1, 0.08, 0.12, "#2B2F3A", bevel=0.01)
    box(x + 0.2, y + 0.16, 0.86, 0.6, 0.04, 0.36, "#1E2230", bevel=0.012)
    box(x + 0.2, y + 0.135, 0.88, 0.54, 0.01, 0.3, screen_col, kind="glow", bevel=0)
    box(x - 0.3, y - 0.05, 0.76, 0.34, 0.24, 0.02, "#FAFAF5", bevel=0)


def sticky_wall(x, z, w, h, seed=0, n=18):
    r = random.Random(seed)
    for i in range(n):
        box(x + r.uniform(-w / 2, w / 2), W_Y - 0.03, z + r.uniform(0, h), 0.14, 0.01, 0.14, r.choice(["#F2E35C", "#F7A6C8", "#9ED8F2", "#B4F03C"]), rot=r.uniform(-6, 6), bevel=0)


def board(x, z, w, h, face="#FFFFFF", frame="#2B2F3A"):
    box(x, W_Y - 0.03, z, w + 0.08, 0.04, h + 0.08, frame, bevel=0.01)
    box(x, W_Y - 0.055, z + 0.04, w, 0.01, h, face, bevel=0)


# ------------------------------------------------------------------ the rooms

def room_ci():
    shell("#6E8F88", "#5E7D75", "#4F5D6B")
    window(-4.2, 1.2, 1.6, 1.3)
    # the value stream board is drawn live on top (x 500-1180 of 1600): keep that wall clear apart from a light
    lamp(-1.0); lamp(1.6)
    shelf(4.55, 1.0, 2.0, seed=1)
    plant(5.2, 1.2, 1.1)
    desk(2.7, 1.1)
    box(2.7, 1.55, 0, 0.55, 0.5, 0.45, "#2B2F3A", bevel=0.04)                                         # a chair behind it
    box(2.7, 1.75, 0.45, 0.55, 0.1, 0.55, "#2B2F3A", bevel=0.04)
    sticky_wall(3.0, 1.45, 1.4, 0.8, seed=3, n=16)
    # floor: a taped-out area and a kanban trolley
    for (x0, y0, x1, y1) in [(-1.2, -0.6, 1.6, -0.6), (-1.2, -0.6, -1.2, 0.9), (1.6, -0.6, 1.6, 0.9)]:
        K.paint(x0, y0, x1, y1, 0.06, "#F2C94C")
    box(-2.6, 1.2, 0, 0.8, 0.5, 0.06, "#8C949F", kind="metal", bevel=0.01)
    for z in (0.35, 0.75):
        box(-2.6, 1.2, z, 0.8, 0.5, 0.03, "#8C949F", kind="metal", bevel=0.006)
        for j in range(3):
            box(-2.85 + j * 0.25, 1.2, z + 0.03, 0.2, 0.36, 0.16, ["#2F80ED", "#F2C94C", "#E5484D"][j], bevel=0.01)
    for dx in (-0.38, 0.38):
        cyl(-2.6 + dx, 1.2, 0, 0.02, 0.8, "#8C949F", kind="metal", verts=8)


def room_hs():
    shell("#C4AE84", "#A8915F", "#5C5A55")
    window(-4.2, 1.2, 1.6, 1.3)
    lamp(-1.0); lamp(1.6)
    # PPE station: hard hats on pegs, hi-vis on hooks
    board(-0.6, 1.0, 2.2, 1.3, "#E8DCC2", "#3D3B38")
    for k in range(5):
        x = -1.5 + k * 0.45
        cyl(x, W_Y - 0.1, 1.95, 0.015, 0.12, "#8C949F", axis="y", kind="metal", verts=8)
        sph(x, W_Y - 0.22, 1.9, 0.15, ["#F2C94C", "#FFFFFF", "#F2C94C", "#2F80ED", "#FFFFFF"][k], scale=(1, 1, 0.7))
        box(x, W_Y - 0.22, 1.88, 0.36, 0.3, 0.02, ["#F2C94C", "#FFFFFF", "#F2C94C", "#2F80ED", "#FFFFFF"][k], bevel=0.008)
    for k in range(4):
        x = -1.3 + k * 0.5
        box(x, W_Y - 0.12, 1.1, 0.4, 0.06, 0.6, ["#E8E23A", "#FF8A1E", "#E8E23A", "#FF8A1E"][k], bevel=0.02)
        for z in (1.3, 1.45):
            box(x, W_Y - 0.155, z, 0.4, 0.01, 0.04, "#DADFE6", bevel=0)
    # days without an incident
    board(2.0, 1.5, 1.0, 0.8, "#F7F5F0")
    box(2.0, W_Y - 0.07, 1.62, 0.5, 0.01, 0.36, "#2B2F3A", bevel=0)
    text(2.0, W_Y - 0.08, 1.8, "120", 0.24, "#F7E04A")
    text(2.0, W_Y - 0.07, 2.12, "DAYS SAFE", 0.1, "#2B2F3A")
    # first aid, eyewash, fire point
    box(3.3, W_Y - 0.12, 1.3, 0.6, 0.2, 0.5, "#27AE60", bevel=0.02)
    box(3.3, W_Y - 0.225, 1.4, 0.1, 0.01, 0.3, "#FFFFFF", bevel=0); box(3.3, W_Y - 0.225, 1.5, 0.3, 0.01, 0.1, "#FFFFFF", bevel=0)
    box(4.4, W_Y - 0.08, 1.2, 0.5, 0.06, 0.8, "#E5484D", bevel=0.01)
    for k, x in enumerate((4.25, 4.55)):
        cyl(x, W_Y - 0.25, 0, 0.11, 0.62, "#E5484D", verts=20); sph(x, W_Y - 0.25, 0.62, 0.11, "#E5484D", scale=(1, 1, 0.6))
        box(x, W_Y - 0.36, 0.25, 0.14, 0.01, 0.16, ["#F4F4F4", "#14161C"][k], bevel=0)
    plant(5.3, 1.2, 0.9)
    # barrier and cones on the floor
    for k in range(4):
        x = 1.6 + k * 0.55
        box(x, -0.2, 0.8, 0.5, 0.04, 0.14, "#E5484D" if k % 2 else "#F4F4F4", bevel=0.01)
    for x in (1.35, 3.85):
        box(x, -0.2, 0, 0.25, 0.25, 0.04, "#2B2F3A", bevel=0.01); cyl(x, -0.2, 0.04, 0.03, 0.85, "#F4F4F4", verts=10)
    for x in (-1.6, -0.9):
        box(x, -0.4, 0, 0.32, 0.32, 0.04, "#FF6A13", bevel=0.01); cone(x, -0.4, 0.04, 0.13, 0.025, 0.5, "#FF6A13"); cyl(x, -0.4, 0.25, 0.09, 0.07, "#FFFFFF", verts=16)
    K.paint(-5, 0.9, 6, 0.9, 0.12, "#F2C94C")


def room_lead():
    shell("#5D6B8C", "#8C6A4F", "#3E3A40", skirting="#5A4230")
    for k in range(9):                                                                                # wood panelling
        box(-6 + k * 1.5, W_Y - 0.035, 0.08, 0.04, 0.02, 0.9, "#7A5A42", bevel=0)
    # big windows with the city beyond
    for wx in (-4.0, -2.0):
        box(wx, W_Y - 0.03, 1.1, 1.7, 0.08, 1.9, "#2B2F3A", bevel=0.01)
        box(wx, W_Y - 0.06, 1.15, 1.6, 0.02, 1.8, "#9FC3E6", kind="glow", bevel=0)
        r = random.Random(int(wx * 10))
        for j in range(6):
            bh = r.uniform(0.4, 1.4); bx = wx - 0.65 + j * 0.26
            box(bx, W_Y - 0.075, 1.15, 0.22, 0.01, bh, r.choice(["#3E4A66", "#4A5878", "#56658A"]), bevel=0)
            for q in range(int(bh / 0.18)):
                box(bx - 0.05, W_Y - 0.085, 1.22 + q * 0.18, 0.04, 0.004, 0.06, "#FFE9A8", kind="glow", bevel=0)
                box(bx + 0.05, W_Y - 0.085, 1.22 + q * 0.18, 0.04, 0.004, 0.06, "#FFE9A8", kind="glow", bevel=0)
    # the screen and its chart
    box(1.0, W_Y - 0.05, 1.25, 2.0, 0.08, 1.15, "#1E2230", bevel=0.02)
    box(1.0, W_Y - 0.095, 1.3, 1.9, 0.01, 1.05, "#20305E", kind="glow", bevel=0)
    for k, hh in enumerate([0.25, 0.35, 0.3, 0.5, 0.62, 0.78]):
        box(0.35 + k * 0.26, W_Y - 0.105, 1.42, 0.16, 0.01, hh, ["#56CCF2", "#56CCF2", "#F2C94C", "#B4F03C", "#B4F03C", "#B4F03C"][k], kind="glow", bevel=0)
    # a long table behind, its chairs, and a credenza
    box(1.6, 1.05, 0.72, 4.0, 1.0, 0.06, "#6B4A33", bevel=0.02)
    for dx in (-1.8, 1.8):
        box(1.6 + dx, 1.05, 0, 0.12, 0.8, 0.72, "#4A3324", bevel=0.01)
    for k in range(5):
        x = 0.0 + k * 0.8
        box(x, 1.75, 0, 0.5, 0.5, 0.5, "#1E1E24", bevel=0.05); box(x, 1.95, 0.5, 0.5, 0.1, 0.65, "#1E1E24", bevel=0.05)
    box(4.6, W_Y - 0.3, 0, 1.4, 0.5, 0.8, "#4A3324", bevel=0.02)
    for k in range(3):
        box(4.25 + k * 0.35, W_Y - 0.3, 0.8, 0.12, 0.2, 0.3 - k * 0.05, ["#2F80ED", "#F2C94C", "#E5484D"][k], bevel=0.01)
    board(4.6, 1.35, 1.1, 0.8, "#F7F5F0", "#C9A46A")
    for k in range(4):
        box(4.15 + k * 0.3, W_Y - 0.07, 1.6, 0.24, 0.01, 0.32, ["#E5484D", "#2F80ED", "#27AE60", "#F2C94C"][k], bevel=0)
    plant(5.4, 1.2, 1.2, pot="#2B2F3A")
    lamp(-1.0); lamp(1.6)


ROOMS = {"ci": room_ci, "hs": room_hs, "lead": room_lead}

if __name__ == "__main__":
    args = sys.argv[1:]
    preview = "preview" in args
    ids = [a for a in args if a in ROOMS] or list(ROOMS)
    w, h = (800, 450) if preview else (1600, 900)
    for rid in ids:
        t = time.time()
        studio(w, h); K.MATS.clear()
        ROOMS[rid]()
        bpy.context.scene.render.filepath = f"{OUT}/menu_{rid}{'_p' if preview else ''}.png"
        bpy.ops.render.render(write_still=True)
        print(f"== {rid} {time.time() - t:.0f}s", flush=True)
