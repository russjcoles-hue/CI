"""CI Game characters as signed distance functions, laid out on the game's 200 x 320 drawing (1 unit = 0.02).
Front is -y, up is +z. The head is centred where the 2D game puts it (100, 96)."""
import numpy as np
from sdf import *

S = 0.02


def W(x, y):
    """svg point -> world (x, z)"""
    return ((x - 100) * S, (160 - y) * S)


HEADS = {"round": (60, 58), "oval": (54, 64), "wide": (66, 55), "square": (58, 58), "long": (50, 66)}
BUILDS = {"slim": 43, "average": 50, "broad": 58}
CZ = W(100, 96)[1]          # head centre height


class Head:
    def __init__(self, kind):
        rx, ry = HEADS[kind]
        self.kind = kind
        self.rx = rx * S            # half width
        self.rz = ry * S            # half height
        self.d = rx * S * 0.9       # half depth, front to back
        self.cz = CZ
        self.top = CZ + self.rz
        self.front = -self.d

    def eye(self):
        """right eye (x, z), as the 2D game places it"""
        return (self.rx * 0.37, self.cz + 4 * S)


def head_fn(h):
    def fn(p):
        m = p.mirror_x()
        if h.kind == "square":
            d = roundbox(p, (0, 0.02, h.cz), (h.rx, h.d, h.rz), h.rx * 0.5)
        else:
            d = ellipsoid(p, (0, 0.02, h.cz), (h.rx, h.d, h.rz))
            # fuller cheeks and jaw, a toy's soft face
            cheeks = ellipsoid(p, (0, -0.08, h.cz - h.rz * 0.38), (h.rx * 0.9, h.d * 0.9, h.rz * 0.58))
            d = smin(d, cheeks, 0.18)
        # a gentle brow and eye sockets where the painted eyes go
        ex, ez = h.eye()
        d = smin(d, ellipsoid(m, (ex, h.front * 0.86, ez + 0.3), (h.rx * 0.36, 0.14, 0.1)), 0.12)
        d = smax(d, -ellipsoid(m, (ex, h.front - 0.02, ez), (h.rx * 0.27, 0.1, 0.24)), 0.07)
        # ears
        ear = ellipsoid(m, (h.rx - 2 * S, 0.06, h.cz - 6 * S), (0.17, 0.12, 0.26))
        ear = sub(ear, ellipsoid(m, (h.rx + 0.05, 0.0, h.cz - 6 * S), (0.09, 0.08, 0.17)), 0.03)
        d = smin(d, ear, 0.06)
        return d
    lo = (-h.rx - 0.3, -h.d - 0.3, h.cz - h.rz - 0.3)
    hi = (h.rx + 0.3, h.d + 0.3, h.top + 0.2)
    return fn, (lo, hi)


def nose_fn(h, kind):
    nz = h.cz - 14 * S
    f = h.front
    def fn(p):
        m = p.mirror_x()
        if kind == "button":
            return sphere(p, (0, f + 0.02, nz + 0.02), 0.15)
        if kind == "bulb":
            d = sphere(p, (0, f - 0.02, nz), 0.22)
            return smin(d, sphere(m, (0.13, f + 0.04, nz - 0.06), 0.1), 0.06)
        if kind == "pointy":
            return roundcone(p, (0, f + 0.12, nz + 0.3), (0, f - 0.2, nz - 0.04), 0.07, 0.07)
        if kind == "long":
            d = roundcone(p, (0, f + 0.1, nz + 0.36), (0, f - 0.12, nz - 0.1), 0.07, 0.13)
            return d
        return None
    return fn, ((-0.5, f - 0.6, nz - 0.5), (0.5, f + 0.4, nz + 0.6))


# ---------------------------------------------------------------- body

def body_dims(build):
    hw = BUILDS[build] * S
    return hw


def torso_fn(build, grow=0.0):
    hw = body_dims(build)
    def fn(p):
        m = p.mirror_x()
        d = roundbox(p, (0, 0.05, -0.78), (hw, 0.5, 0.95), 0.44)
        d = smin(d, sphere(m, (hw - 0.26, 0.05, -0.06), 0.32), 0.12)
        # a little narrower at the waist
        d = smax(d, -(roundbox(m, (hw + 0.28, 0.05, -1.05), (0.2, 0.9, 0.35), 0.18)), 0.2)
        return d - grow
    return fn


def arm_fn(build, side, grow=0.0, until=-1.62):
    """One arm hanging at the side, from the shoulder down to `until` (z)."""
    hw = body_dims(build)
    sx = (hw + 0.07) * side
    def fn(p):
        a = (sx, 0.05, -0.1)
        b = (sx + 0.17 * side, 0.02, -1.5)
        t = (until - a[2]) / (b[2] - a[2])
        e = (a[0] + (b[0] - a[0]) * min(1, t), 0.02 + 0.03 * (1 - min(1, t)), until)
        return capsule(p, a, e, 0.21 + grow)
    return fn


def arms_skin_fn(build):
    hw = body_dims(build)
    def fn(p):
        d = None
        for sd in (-1, 1):
            arm = arm_fn(build, sd, 0.0, -1.5)(p)
            hand = sphere(p, ((hw + 0.25) * sd, -0.02, -1.72), 0.23)
            thumb = sphere(p, ((hw + 0.12) * sd, -0.16, -1.62), 0.1)
            a = smin(smin(arm, hand, 0.08), thumb, 0.05)
            d = a if d is None else np.minimum(d, a)
        return d
    return fn


def legs_skin_fn(build):
    hw = body_dims(build)
    lx = (hw - 0.1) * 0.5
    def fn(p):
        d = None
        for sd in (-1, 1):
            leg = capsule(p, (lx * sd, 0.05, -1.95), (lx * sd * 1.03, 0.05, -2.74), 0.24)
            d = leg if d is None else np.minimum(d, leg)
        return d
    return fn


def neck_fn(build):
    def fn(p):
        return cylinder(p, (0, 0.06, 0.15), 0.34, 0.25, 0.05)
    return fn


BODY_BOX = ((-2.0, -0.9, -3.2), (2.0, 0.9, 0.55))


# ----- tops

def top_parts(kind, build):
    """{part: (fn, tint)}; tint 'top', 'tie', 'vest' or None for a fixed colour"""
    hw = body_dims(build)
    T = torso_fn(build, 0.045)
    out = {}
    long = kind in ("shirt", "hoodie", "jumper", "gi")
    until = -1.47 if long else -0.78

    def shell(p, grow=0.045, hole=0.36):
        d = torso_fn(build, grow)(p)
        for sd in (-1, 1):
            d = smin(d, arm_fn(build, sd, grow + 0.02, until)(p), 0.1)
        d = sub(d, cylinder(p, (0, 0.06, 0.25), hole, 0.3, 0.0), 0.04)
        return d

    if kind == "tee":
        out["main"] = (lambda p: smin(shell(p), torus(p, (0, 0.06, 0.1), 0.38, 0.05), 0.02), "top")
    elif kind == "polo":
        def body(p):
            d = shell(p)
            d = smin(d, roundbox(p, (0, -0.5, -0.12), (0.05, 0.02, 0.24), 0.02), 0.02)
            return d
        def collar(p):
            m = p.mirror_x()
            return roundbox(m.rot((0.17, -0.36, 0.08), ry=28), (0.17, -0.36, 0.08), (0.17, 0.035, 0.11), 0.03)
        out["main"] = (body, "top")
        out["collar"] = (collar, "top")
        out["buttons"] = (lambda p: union(sphere(p, (0, -0.53, -0.04), 0.035), sphere(p, (0, -0.53, -0.22), 0.035)), None)
    elif kind == "shirt":
        def body(p):
            d = shell(p)
            for sd in (-1, 1):
                d = smin(d, cylinder(p, ((hw + 0.24) * sd, 0.02, -1.45), 0.25, 0.06, 0.03), 0.03)  # cuffs
            return d
        def collar(p):
            m = p.mirror_x()
            c = roundbox(m.rot((0.15, -0.36, 0.08), ry=30), (0.15, -0.36, 0.08), (0.16, 0.035, 0.1), 0.03)
            return smin(c, torus(p, (0, 0.06, 0.16), 0.36, 0.06), 0.03)
        def tie(p):
            k = ellipsoid(p, (0, -0.5, 0.02), (0.08, 0.06, 0.08))
            blade = roundbox(p.rot((0, -0.53, -0.55), rx=6), (0, -0.55, -0.55), (0.12, 0.03, 0.55), 0.04)
            blade = smax(blade, (-1.12 + 1.6 * np.abs(p.x)) - p.z, 0.01)
            return smin(k, blade, 0.03)
        out["main"] = (body, "top")
        out["collar"] = (collar, "top")
        out["tie"] = (tie, "tie")
    elif kind == "hoodie":
        def body(p):
            d = shell(p, 0.06, 0.42)
            hood = torus(p.rot((0, 0.3, 0.05), rx=-30), (0, 0.3, 0.05), 0.5, 0.18)
            d = smin(d, hood, 0.1)
            pocket = roundbox(p, (0, -0.52, -1.25), (hw * 0.6, 0.03, 0.25), 0.08)
            pocket = inter(pocket, torso_fn(build, 0.1)(p), 0.0)
            return smin(d, pocket, 0.02)
        def strings(p):
            m = p.mirror_x()
            s = capsule(m, (0.14, -0.5, 0.02), (0.16, -0.56, -0.45), 0.03)
            return smin(s, sphere(m, (0.16, -0.57, -0.48), 0.05), 0.02)
        out["main"] = (body, "top")
        out["strings"] = (strings, None)
    elif kind == "jumper":
        def body(p):
            d = shell(p, 0.06, 0.4)
            d = smin(d, torus(p, (0, 0.06, 0.12), 0.41, 0.07), 0.02)   # ribbed neck
            band = inter(torso_fn(build, 0.09)(p), np.abs(p.z + 1.62) - 0.1, 0)
            d = smin(d, band, 0.02)
            for sd in (-1, 1):
                d = smin(d, cylinder(p, ((hw + 0.24) * sd, 0.02, -1.45), 0.26, 0.07, 0.04), 0.03)
            return d
        out["main"] = (body, "top")
    elif kind == "hivis":
        def shirt(p):
            return shell(p)
        def vest(p):
            d = torso_fn(build, 0.09)(p)
            d = sub(d, cylinder(p, (0, 0.06, 0.25), 0.44, 0.35, 0.0), 0.04)
            d = smax(d, np.abs(p.x) - (hw + 0.02), 0.05)       # no sleeves
            v = np.maximum(np.abs(p.x) - (0.05 + np.maximum(0, p.z + 0.85) * 0.35), p.y)  # the V at the front
            return sub(d, v, 0.02)
        def strips(p):
            body = torso_fn(build, 0.115)(p)
            band = np.minimum(np.abs(p.z + 0.95) - 0.07, np.abs(p.z + 1.3) - 0.07)
            s = inter(body, band, 0)
            s = smax(s, np.abs(p.x) - (hw - 0.02), 0.02)
            v = np.maximum(np.abs(p.x) - (0.07 + np.maximum(0, p.z + 0.85) * 0.35), p.y)
            return sub(s, v, 0.01)
        out["main"] = (shirt, "top")
        out["vest"] = (vest, "vest")
        out["strips"] = (strips, None)
    elif kind == "gi":
        def body(p):
            d = shell(p, 0.07, 0.38)
            # the wrap: a raised lapel band crossing to one side
            band = inter(torso_fn(build, 0.11)(p), np.abs(p.x + (p.z - 0.1) * 0.55) - 0.09, 0)
            band = np.maximum(band, p.y + 0.1)
            band = np.maximum(band, p.z + 1.3)
            return smin(d, band, 0.02)
        out["main"] = (body, "top")
    return out


def belt_fn(build):
    hw = body_dims(build)
    def fn(p):
        band = inter(torso_fn(build, 0.11)(p), np.abs(p.z + 1.5) - 0.07, 0)
        knot = roundbox(p, (0.2, -0.58, -1.5), (0.09, 0.05, 0.08), 0.04)
        ends = union(roundbox(p.rot((0.22, -0.58, -1.72), ry=12), (0.22, -0.6, -1.72), (0.05, 0.025, 0.2), 0.02),
                     roundbox(p.rot((0.3, -0.58, -1.72), ry=-6), (0.33, -0.6, -1.7), (0.05, 0.025, 0.18), 0.02))
        return union(band, knot, ends, k=0.03)
    return fn


# ----- bottoms

def bottom_parts(kind, build):
    hw = body_dims(build)
    lx = (hw - 0.1) * 0.5
    def hips(p, grow=0.0):
        return roundbox(p, (0, 0.05, -1.78), (hw - 0.04 + grow, 0.47 + grow, 0.28), 0.22)
    def legs(p, bottom, r_top=0.42, r_bot=0.4, grow=0.0):
        d = None
        for sd in (-1, 1):
            leg = roundcone(p, (lx * sd, 0.05, -1.85), (lx * sd * 1.04, 0.05, bottom), r_top + grow, r_bot + grow)
            d = leg if d is None else np.minimum(d, leg)
        return d
    out = {}
    if kind in ("jeans", "chinos"):
        def fn(p):
            d = smin(hips(p), legs(p, -2.68, 0.42, 0.36), 0.15)
            d = smax(d, -(p.z + 2.74), 0.02)
            d = smin(d, inter(hips(p, 0.03), np.abs(p.z + 1.6) - 0.05, 0), 0.01)    # waistband
            if kind == "chinos":
                m = p.mirror_x()
                d = smax(d, -capsule(m, (lx, -0.48, -2.05), (lx * 1.04, -0.44, -2.7), 0.02), 0.015)
            else:
                m = p.mirror_x()
                d = smax(d, -capsule(m, (lx + 0.28, -0.35, -1.95), (lx * 1.04 + 0.3, -0.3, -2.7), 0.015), 0.01)
            return d
        out["main"] = (fn, "bot")
    elif kind == "joggers":
        def fn(p):
            d = smin(hips(p), legs(p, -2.55, 0.44, 0.38), 0.15)
            for sd in (-1, 1):
                d = smin(d, cylinder(p, (lx * sd * 1.04, 0.05, -2.62), 0.33, 0.07, 0.05), 0.05)
            d = smin(d, inter(hips(p, 0.03), np.abs(p.z + 1.6) - 0.06, 0), 0.01)
            return d
        out["main"] = (fn, "bot")
    elif kind == "shorts":
        def fn(p):
            d = smin(hips(p), legs(p, -2.22, 0.44, 0.42), 0.15)
            return smax(d, -(p.z + 2.24), 0.02)
        out["main"] = (fn, "bot")
    elif kind == "skirt":
        def fn(p):
            r = (hw + 0.04) + np.clip(-(p.z + 1.62), 0, 1) * 0.35
            d = np.maximum(length(p.x, (p.y - 0.05) * 1.6) - r, np.abs(p.z + 1.98) - 0.36)
            return smin(d, hips(p), 0.1)
        out["main"] = (fn, "bot")
    return out


# ----- shoes

def shoe_parts(kind, build):
    hw = body_dims(build)
    lx = (hw - 0.1) * 0.5 * 1.05
    out = {}
    def foot(p, sd, h=0.15, ank_top=-2.62, grow=0.0):
        q = p.rot((lx * sd, -0.1, -2.88), rz=-28 * sd)
        f = roundbox(q, (lx * sd + 0.06 * sd, -0.18, -2.86), (0.3 + grow, 0.36 + grow, h + grow), 0.13)
        a = cylinder(p, (lx * sd, 0.05, (ank_top - 2.78) / 2), 0.27 + grow, (ank_top + 2.78) / 2, 0.08)
        return smin(f, a, 0.1)
    def both(fn):
        return lambda p: np.minimum(fn(p, -1), fn(p, 1))
    if kind == "trainers":
        out["upper"] = (both(lambda p, sd: smax(foot(p, sd), -(p.z + 2.94), 0.02)), "shoe")
        out["sole"] = (both(lambda p, sd: inter(foot(p, sd, grow=0.02), np.abs(p.z + 2.97) - 0.05, 0)), None)
    elif kind == "hightops":
        out["upper"] = (both(lambda p, sd: smax(foot(p, sd, 0.15, -2.45), -(p.z + 2.94), 0.02)), "shoe")
        out["sole"] = (both(lambda p, sd: inter(foot(p, sd, grow=0.02), np.abs(p.z + 2.97) - 0.05, 0)), None)
    elif kind == "boots":
        out["upper"] = (both(lambda p, sd: smax(foot(p, sd, 0.16, -2.45, 0.02), -(p.z + 2.93), 0.02)), None)
        out["sole"] = (both(lambda p, sd: inter(foot(p, sd, 0.16, -2.45, 0.04), np.abs(p.z + 2.97) - 0.06, 0)), None)
    elif kind == "smart":
        out["upper"] = (both(lambda p, sd: foot(p, sd, 0.12, -2.72)), None)
    return out


SHOE_BOX = ((-1.6, -0.9, -3.1), (1.6, 0.5, -2.2))


# ---------------------------------------------------------------- hair, fitted to each head

def hair_fn(style, h):
    rx, rz, d, cz = h.rx, h.rz, h.d, h.cz
    head = head_fn(h)[0]

    def cap(p, grow):
        return head(p) - grow

    def hairline(p, front=0.42, back=-0.55):
        """negative above a line that runs from the forehead (front) round to the nape (back), as fractions of rz"""
        t = np.clip((-(p.y - 0.02) / d + 1) / 2, 0, 1)       # 1 at the face, 0 at the back
        zl = cz + rz * (back + (front - back) * t)
        return zl - p.z

    def ears_clear(p):
        return -np.maximum(np.maximum(np.abs(p.x) - rx * 0.78, -(cz + rz * 0.08 - p.z)), p.y - d * 0.3)

    def fn(p):
        m = p.mirror_x()
        if style == "short":
            g = inter(cap(p, 0.075), hairline(p, 0.4), 0.04)
            g = inter(g, ears_clear(p), 0.03)
            g = smin(g, ellipsoid(p.rot((rx * 0.25, -d * 0.6, cz + rz * 0.7), ry=-12), (rx * 0.25, -d * 0.62, cz + rz * 0.72), (rx * 0.65, d * 0.32, rz * 0.2)), 0.12)
            g = smax(g, -capsule(p, (-rx * 0.32, -d - 0.3, cz + rz * 0.8), (-rx * 0.32, d * 0.6, cz + rz * 1.2), 0.03), 0.02)
            return g
        if style == "buzz":
            return inter(inter(cap(p, 0.03), hairline(p, 0.42), 0.03), ears_clear(p), 0.02)
        if style == "slick":
            g = inter(cap(p, 0.06), hairline(p, 0.42), 0.04)
            g = inter(g, ears_clear(p), 0.03)
            for x in (-0.42, -0.21, 0.0, 0.21, 0.42):
                gr = torus(P(p.x - F(x * rx), p.y - F(0.02), (p.z - F(cz)) * F(rx / rz)), (0, 0, 0), rx * 1.03, 0.028, "x")
                g = smax(g, -gr, 0.02)
            return g
        if style == "quiff":
            g = inter(inter(cap(p, 0.065), hairline(p, 0.38), 0.04), ears_clear(p), 0.03)
            q = roundcone(p, (0.0, -d * 0.45, cz + rz * 0.82), (rx * 0.08, -d * 0.85, cz + rz * 1.22), rx * 0.36, rx * 0.22)
            return smin(g, q, 0.16)
        if style == "spiky":
            g = inter(inter(cap(p, 0.06), hairline(p, 0.4), 0.04), ears_clear(p), 0.03)
            n = 0
            for i in range(9):
                a = np.radians(-80 + i * 20)
                for j, el in enumerate((0.35, 0.75)):
                    base = (np.sin(a) * rx * 0.9 * np.cos(el), (-0.35 + j * 0.7) * d * 0.9, cz + rz * 0.9 * np.sin(el + 0.5))
                    tip = (base[0] * 1.35, base[1] * 1.3, base[2] + rz * 0.42)
                    g = smin(g, roundcone(p, base, tip, 0.2, 0.03), 0.05)
            return g
        if style == "curly":
            g = inter(inter(cap(p, 0.09), hairline(p, 0.36, -0.45), 0.05), ears_clear(p), 0.03)
            rng = np.random.default_rng(4)
            for _ in range(48):
                th = rng.uniform(0, 2 * np.pi); ph = rng.uniform(0.05, 1.25)
                c = (rx * 1.02 * np.sin(ph) * np.cos(th), 0.02 + d * 1.02 * np.sin(ph) * np.sin(th), cz + rz * 1.02 * np.cos(ph))
                if c[2] < cz + rz * 0.25 - rz * 0.5 * (c[1] > 0) or (c[1] < -d * 0.6 and c[2] < cz + rz * 0.42):
                    continue
                g = smin(g, sphere(p, c, rx * 0.2), 0.05)
            return g
        if style == "afro":
            ra = min(rx, Head("round").rx * 1.02)    # a wide head's afro would run off the picture
            g = ellipsoid(p, (0, 0.1, cz + rz * 0.32), (ra * 1.42, d * 1.35, rz * 1.18))
            g = sub(g, ellipsoid(p, (0, -d * 1.1, cz - rz * 0.25), (rx * 1.05, d * 0.75, rz * 0.8)), 0.08)
            rng = np.random.default_rng(9)
            bumps = None
            for _ in range(70):
                v = rng.normal(size=3); v /= np.linalg.norm(v)
                c = (ra * 1.38 * v[0], 0.1 + d * 1.3 * v[1], cz + rz * 0.32 + rz * 1.14 * v[2])
                b = sphere(p, c, ra * 0.17)
                bumps = b if bumps is None else np.minimum(bumps, b)
            return smin(g, bumps, 0.07)
        if style in ("long", "bob", "emo", "mullet", "ponytail", "bun"):
            front = {"emo": 0.2, "bob": 0.38}.get(style, 0.42)
            g = inter(cap(p, 0.075), hairline(p, front, -1.6 if style in ("long", "bob", "mullet") else -0.55), 0.04)
            if style in ("ponytail", "bun", "emo"):
                g = inter(g, ears_clear(p), 0.03)
            if style == "long":
                curtain = roundbox(p, (0, d * 0.25, cz - rz * 0.55), (rx * 1.1, d * 0.8, rz * 0.95), rx * 0.45)
                curtain = sub(curtain, ellipsoid(p, (0, -d * 0.7, cz - rz * 0.2), (rx * 0.9, d * 0.8, rz * 1.15)), 0.06)
                g = smin(g, smax(curtain, -(p.z - (cz - rz * 1.75)), 0.1), 0.15)
            if style == "bob":
                curtain = roundbox(p, (0, d * 0.15, cz - rz * 0.2), (rx * 1.12, d * 0.95, rz * 0.65), rx * 0.4)
                curtain = sub(curtain, ellipsoid(p, (0, -d * 0.8, cz - rz * 0.1), (rx * 0.9, d * 0.8, rz * 1.0)), 0.05)
                g = smin(g, smax(curtain, -(p.z - (cz - rz * 0.82)), 0.06), 0.12)
            if style == "mullet":
                back = roundbox(p, (0, d * 0.55, cz - rz * 0.7), (rx * 0.85, d * 0.45, rz * 0.6), rx * 0.3)
                g = smin(g, back, 0.12)
            if style == "emo":
                fringe = ellipsoid(p.rot((-rx * 0.2, -d * 0.8, cz + rz * 0.35), ry=25), (-rx * 0.15, -d * 0.82, cz + rz * 0.3), (rx * 0.75, d * 0.25, rz * 0.45))
                fringe = smax(fringe, -(p.x - rx * 0.55), 0.06)
                g = smin(g, fringe, 0.1)
            if style == "ponytail":
                tail = roundcone(p, (rx * 0.3, d * 0.75, cz + rz * 0.55), (rx * 1.15, d * 0.7, cz - rz * 0.7), rx * 0.24, rx * 0.12)
                g = smin(g, smin(tail, sphere(p, (rx * 0.32, d * 0.72, cz + rz * 0.55), rx * 0.16), 0.05), 0.08)
            if style == "bun":
                g = smin(g, sphere(p, (0, 0.1, cz + rz * 1.12), rx * 0.34), 0.08)
            return g
        if style == "mohawk":
            g = inter(inter(cap(p, 0.02), hairline(p, 0.42), 0.03), ears_clear(p), 0.02)
            crest = None
            for i, (y, zf, hh) in enumerate(((-0.75, 0.7, 0.42), (-0.4, 0.95, 0.55), (0.0, 1.0, 0.58), (0.4, 0.92, 0.46), (0.75, 0.66, 0.36))):
                c = roundcone(p, (0, y * d, cz + rz * zf - 0.1), (0, y * d - 0.05, cz + rz * zf + rz * hh), 0.13, 0.03)
                crest = c if crest is None else smin(crest, c, 0.05)
            return smin(g, crest, 0.05)
        if style == "receding":
            g = inter(cap(p, 0.06), hairline(p, 0.15, -0.55), 0.04)
            g = inter(g, ears_clear(p), 0.03)
            g = smax(g, -(ellipsoid(p, (0, -d * 0.3, cz + rz * 0.95), (rx * 0.55, d * 0.9, rz * 0.42))), 0.08)
            return g
        return None
    return fn, ((-rx * 1.7, -d - 0.5, cz - rz * 2.1), (rx * 1.7, d * 1.6 + 0.3, cz + rz * 1.9))


def facial_fn(style, h):
    rx, rz, d, cz = h.rx, h.rz, h.d, h.cz
    my = cz - 36 * S
    f = h.front
    def tache(p, rot=-14):
        m = p.mirror_x()
        return ellipsoid(m.rot((0.18, f + 0.02, my + 0.18), ry=rot), (0.18, f + 0.02, my + 0.18), (0.2, 0.09, 0.08))
    def fn(p):
        m = p.mirror_x()
        if style == "moustache":
            return tache(p)
        if style == "handlebar":
            d_ = tache(p, -8)
            return smin(d_, roundcone(m, (0.32, f + 0.05, my + 0.14), (0.52, f + 0.14, my + 0.34), 0.07, 0.035), 0.04)
        if style == "goatee":
            g = ellipsoid(p, (0, f + 0.15, my - 0.36), (0.22, 0.2, 0.24))
            return smin(g, tache(p), 0.03)
        if style == "beard":
            face = head_fn(h)[0]
            shell = face(p) - 0.09
            b = inter(shell, p.z - (my + 0.15) - np.abs(p.x) * 0.5, 0.05)
            b = inter(b, p.y - 0.15, 0.1)
            b = sub(b, ellipsoid(p, (0, f, my - 0.02), (0.24, 0.3, 0.12)), 0.04)
            return smin(b, tache(p), 0.03)
        return None
    return fn, ((-rx - 0.3, f - 0.6, cz - rz - 0.6), (rx + 0.3, 0.4, cz))


def glasses_parts(kind, h):
    ex, ez = h.eye()
    y = h.front - 0.12
    r = 17 * S
    out = {}
    def arms(p):
        m = p.mirror_x()
        return capsule(m, (ex + r, y, ez + 0.02), (h.rx + 0.02, y + h.d * 0.8, ez + 0.06), 0.028)
    if kind == "round":
        def fr(p):
            m = p.mirror_x()
            dd = torus(m, (ex, y, ez), r, 0.035, "y")
            br = capsule(p, (-ex + r, y, ez + 0.04), (ex - r, y, ez + 0.04), 0.03)
            return union(dd, br, arms(p), k=0.02)
        out["frames"] = (fr, None)
        out["lens"] = (lambda p: cylinder(p.mirror_x(), (ex, y + 0.01, ez), r - 0.02, 0.012, 0.0, "y"), None)
    elif kind in ("square", "thick"):
        t = 0.06 if kind == "thick" else 0.035
        def fr(p):
            m = p.mirror_x()
            outer = roundbox(m, (ex, y, ez), (18 * S + t * 0.5, t, 13.5 * S + t * 0.5), 0.08)
            inner = roundbox(m, (ex, y, ez), (18 * S - t * 0.6, 0.12, 13.5 * S - t * 0.6), 0.06)
            dd = sub(outer, inner, 0.0)
            br = capsule(p, (-ex + 18 * S, y, ez + 0.06), (ex - 18 * S, y, ez + 0.06), t * 0.8)
            return union(dd, br, arms(p), k=0.02)
        out["frames"] = (fr, None)
        out["lens"] = (lambda p: roundbox(p.mirror_x(), (ex, y + 0.01, ez), (18 * S - 0.03, 0.012, 13.5 * S - 0.03), 0.06), None)
    elif kind == "shades":
        def fr(p):
            m = p.mirror_x()
            top = capsule(m, (0.0, y - 0.02, ez + 0.22), (ex + 20 * S, y, ez + 0.22), 0.045)
            return union(top, arms(p), k=0.02)
        out["frames"] = (fr, None)
        out["lens"] = (lambda p: ellipsoid(p.mirror_x(), (ex, y, ez - 0.02), (20 * S, 0.05, 14 * S)), None)
    return out


# ---------------------------------------------------------------- hats

def hat_parts(kind, h):
    rx, rz, d, cz = h.rx, h.rz, h.d, h.cz
    band = cz + rz * 0.42           # where the 2D game puts the hat band
    top = h.top
    out = {}
    hd = head_fn(h)[0]
    def dome(p, grow, up=0.28):
        e = ellipsoid(p, (0, 0.02, band - 0.1), (rx + grow, d + grow, (top - band) + 0.1 + up))
        e = smin(e, hd(p) - grow * 0.8, 0.06)      # square and long heads mustn't poke through
        return smax(e, -(p.z - (band - 0.06)), 0.02)
    def disc(p, R_x, R_y, z, thick=0.035, curl=0.0):
        rr = length(p.x / R_x, (p.y - 0.02) / R_y)
        zz = z + curl * np.clip(rr, 0, 1) ** 3
        return np.maximum(np.abs(p.z - zz) - thick, (rr - 1) * min(R_x, R_y))
    if kind == "beanie":
        def body(p):
            g = dome(p, 0.1, 0.32)
            for i in range(-7, 8):
                a = np.radians(i * 11)
                g = smax(g, -capsule(p, (np.sin(a) * rx * 1.2, 0.02 - np.cos(a) * d * 1.2, band), (np.sin(a) * rx * 0.4, 0.02 - np.cos(a) * d * 0.4, top + 0.5), 0.025), 0.02)
            return g
        out["crown"] = (body, "hat")
        out["band"] = (lambda p: smax(ellipsoid(p, (0, 0.02, band + 0.02), (rx + 0.15, d + 0.15, 0.22)), np.abs(p.z - (band + 0.02)) - 0.17, 0.04), "hat")
    elif kind in ("cap", "backcap"):
        def body(p):
            g = dome(p, 0.07, 0.24)
            g = smin(g, sphere(p, (0, 0.02, top + 0.24), 0.07), 0.02)
            sgn = -1 if kind == "cap" else 1
            peak = ellipsoid(p, (0, 0.02 + sgn * (d + 0.32), band - 0.04), (rx * 0.75, 0.5, 0.05))
            peak = smax(peak, sgn * -(p.y - (0.02 + sgn * d * 0.6)), 0.02)
            return smin(g, peak, 0.05)
        out["crown"] = (body, "hat")
    elif kind == "hardhat":
        def body(p):
            g = dome(p, 0.11, 0.36)
            g = smin(g, roundbox(p, (0, 0.02, top + 0.3), (0.16, d * 0.9, 0.1), 0.08), 0.05)
            g = smin(g, disc(p, rx + 0.32, d + 0.42, band - 0.06), 0.05)
            return g
        out["crown"] = (body, "hat")
    elif kind == "bucket":
        def body(p):
            g = dome(p, 0.06, 0.22)
            rr = length(p.x / (rx + 0.42), (p.y - 0.02) / (d + 0.42))
            brim = np.maximum(np.abs(p.z - (band - 0.08 - 0.22 * np.clip(rr - 0.7, 0, 1) / 0.3)) - 0.035, (rr - 1) * rx)
            return smin(g, brim, 0.06)
        out["crown"] = (body, "hat")
    elif kind == "party":
        def body(p):
            c = roundcone(p, (0, 0.0, band + 0.05), (0.16, 0.0, top + 1.12), rx * 0.5, 0.04)
            return smax(c, -(p.z - (band - 0.06)), 0.02)
        out["crown"] = (body, "hat")
        out["band"] = (lambda p: sphere(p, (0.16, 0.0, top + 1.14), 0.16), None)
    elif kind == "chef":
        def body(p):
            g = cylinder(p, (0, 0.02, band + 0.28), rx * 0.86, 0.32, 0.06)
            for (q, r, up) in ((-0.55, 0.44, 0.6), (0.55, 0.44, 0.6), (0, 0.54, 0.88), (0, 0.42, 0.55)):
                g = smin(g, sphere(p, (rx * q, 0.02, band + up), r), 0.12)
            g = smin(g, hd(p) - 0.06, 0.06)
            return smax(g, -(p.z - (band - 0.04)), 0.02)
        out["crown"] = (body, None)
    elif kind == "viking":
        def helm(p):
            return smin(dome(p, 0.1, 0.32), inter(ellipsoid(p, (0, 0.02, band - 0.1), (rx + 0.16, d + 0.16, (top - band) + 0.5)), np.abs(p.z - (band + 0.02)) - 0.12, 0), 0.03)
        def horns(p):
            m = p.mirror_x()
            a = roundcone(m, (rx - 0.05, 0.02, band + 0.25), (rx + 0.55, 0.02, band + 0.45), 0.16, 0.1)
            b = roundcone(m, (rx + 0.55, 0.02, band + 0.45), (rx + 0.45, 0.0, band + 1.25), 0.1, 0.03)
            return smin(a, b, 0.08)
        out["crown"] = (helm, None)
        out["band"] = (horns, None)
    elif kind == "grad":
        def body(p):
            g = dome(p, 0.06, 0.15)
            board = roundbox(p.rot((0, 0.02, band + 0.5), rz=45), (0, 0.02, band + 0.5), (rx * 1.05, rx * 1.05, 0.04), 0.02)
            return smin(g, board, 0.04)
        out["crown"] = (body, None)
        def tassel(p):
            t = capsule(p, (0, 0.02, band + 0.56), (rx * 0.95, -0.3, band + 0.52), 0.03)
            t = smin(t, capsule(p, (rx * 0.95, -0.3, band + 0.52), (rx * 1.0, -0.32, band - 0.05), 0.03), 0.02)
            t = smin(t, roundcone(p, (rx * 1.0, -0.32, band - 0.02), (rx * 1.0, -0.32, band - 0.3), 0.05, 0.09), 0.02)
            return smin(t, sphere(p, (0, 0.02, band + 0.58), 0.07), 0.02)
        out["band"] = (tassel, "hat")
    elif kind == "tophat":
        H = 1.28
        def body(p):
            r = rx * 0.8 + (p.z - band) * 0.03
            cyl = np.maximum(length(p.x, (p.y - 0.02) * rx / d) - r, np.abs(p.z - (band + H / 2)) - H / 2)
            return smin(cyl, disc(p, rx + 0.34, d + 0.34, band, 0.04, 0.12), 0.05)
        out["crown"] = (body, None)
        out["band"] = (lambda p: np.maximum(length(p.x, (p.y - 0.02) * rx / d) - (rx * 0.8 + 0.03), np.abs(p.z - (band + 0.17)) - 0.12), "hat")
    elif kind == "crown":
        def body(p):
            r = length(p.x, (p.y - 0.02) * rx / d)
            ring = np.maximum(np.abs(r - rx * 0.78) - 0.05, np.abs(p.z - (band + 0.62)) - 0.36)
            ang = np.arctan2(p.x, -(p.y - 0.02))
            pts = (band + 0.82 + 0.2 * np.cos(ang * 5)) - p.z
            ring = smax(ring, -pts, 0.02)
            for i in range(5):
                a = i * 2 * np.pi / 5
                ring = smin(ring, sphere(p, (np.sin(a) * rx * 0.78, 0.02 - np.cos(a) * d * 0.78, band + 1.04), 0.08), 0.02)
            return ring
        out["crown"] = (body, None)
    return out
