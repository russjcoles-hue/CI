"""Signed distance shapes in numpy, blended smoothly, turned into meshes with marching cubes."""
import numpy as np
from skimage.measure import marching_cubes

F = np.float32


class P:
    """A grid of points (x, y, z) to evaluate shapes on."""
    def __init__(self, x, y, z):
        self.x, self.y, self.z = x, y, z

    def moved(self, c):
        return P(self.x - F(c[0]), self.y - F(c[1]), self.z - F(c[2]))

    def rot(self, c, rx=0.0, ry=0.0, rz=0.0):
        """Points as seen from a frame rotated by these angles (degrees) about c: rotating the shape."""
        x, y, z = self.x - F(c[0]), self.y - F(c[1]), self.z - F(c[2])
        for ang, ax in ((rz, "z"), (ry, "y"), (rx, "x")):
            if not ang:
                continue
            a = np.radians(-ang); ca, sa = F(np.cos(a)), F(np.sin(a))
            if ax == "z":
                x, y = x * ca - y * sa, x * sa + y * ca
            elif ax == "y":
                z, x = z * ca - x * sa, z * sa + x * ca
            else:
                y, z = y * ca - z * sa, y * sa + z * ca
        return P(x + F(c[0]), y + F(c[1]), z + F(c[2]))

    def mirror_x(self):
        return P(np.abs(self.x), self.y, self.z)


def length(x, y, z=None):
    if z is None:
        return np.sqrt(x * x + y * y)
    return np.sqrt(x * x + y * y + z * z)


def sphere(p, c, r):
    return length(p.x - F(c[0]), p.y - F(c[1]), p.z - F(c[2])) - F(r)


def ellipsoid(p, c, r):
    x, y, z = (p.x - F(c[0])) / F(r[0]), (p.y - F(c[1])) / F(r[1]), (p.z - F(c[2])) / F(r[2])
    k0 = length(x, y, z)
    k1 = length(x / F(r[0]), y / F(r[1]), z / F(r[2]))
    return k0 * (k0 - 1) / np.maximum(k1, F(1e-6))


def roundbox(p, c, h, r=0.0):
    qx = np.abs(p.x - F(c[0])) - F(h[0]) + F(r)
    qy = np.abs(p.y - F(c[1])) - F(h[1]) + F(r)
    qz = np.abs(p.z - F(c[2])) - F(h[2]) + F(r)
    out = length(np.maximum(qx, 0), np.maximum(qy, 0), np.maximum(qz, 0))
    return out + np.minimum(np.maximum(qx, np.maximum(qy, qz)), 0) - F(r)


def capsule(p, a, b, r):
    a = np.array(a, F); b = np.array(b, F)
    px, py, pz = p.x - a[0], p.y - a[1], p.z - a[2]
    ba = b - a
    h = np.clip((px * ba[0] + py * ba[1] + pz * ba[2]) / F(ba @ ba), 0, 1)
    return length(px - ba[0] * h, py - ba[1] * h, pz - ba[2] * h) - F(r)


def roundcone(p, a, b, r1, r2):
    """A cone with rounded ends, radius r1 at a and r2 at b."""
    a = np.array(a, F); b = np.array(b, F)
    ba = b - a; l2 = F(ba @ ba); rr = F(r1 - r2); a2 = l2 - rr * rr; il2 = F(1.0 / l2)
    px, py, pz = p.x - a[0], p.y - a[1], p.z - a[2]
    yv = px * ba[0] + py * ba[1] + pz * ba[2]
    zv = yv - l2
    xx, xy, xz = px * l2 - ba[0] * yv, py * l2 - ba[1] * yv, pz * l2 - ba[2] * yv
    x2 = xx * xx + xy * xy + xz * xz
    y2 = yv * yv * l2
    z2 = zv * zv * l2
    k = np.sign(rr) * rr * rr * x2
    d1 = np.sqrt(np.maximum(x2 + z2, 0)) * il2 - F(r2)
    d2 = np.sqrt(np.maximum(x2 + y2, 0)) * il2 - F(r1)
    d3 = (np.sqrt(np.maximum(x2 * a2 * il2, 0)) + yv * rr) * il2 - F(r1)
    return np.where(np.sign(zv) * a2 * z2 > k, d1, np.where(np.sign(yv) * a2 * y2 < k, d2, d3))


def cylinder(p, c, r, h, rnd=0.0, axis="z"):
    """Capped cylinder centred at c, radius r, half-height h along axis, edges rounded by rnd."""
    x, y, z = p.x - F(c[0]), p.y - F(c[1]), p.z - F(c[2])
    if axis == "x":
        a, b, l = y, z, x
    elif axis == "y":
        a, b, l = x, z, y
    else:
        a, b, l = x, y, z
    dx = length(a, b) - F(r) + F(rnd)
    dy = np.abs(l) - F(h) + F(rnd)
    return np.minimum(np.maximum(dx, dy), 0) + length(np.maximum(dx, 0), np.maximum(dy, 0)) - F(rnd)


def torus(p, c, R, r, axis="z"):
    x, y, z = p.x - F(c[0]), p.y - F(c[1]), p.z - F(c[2])
    if axis == "x":
        a, b, l = y, z, x
    elif axis == "y":
        a, b, l = x, z, y
    else:
        a, b, l = x, y, z
    q = length(a, b) - F(R)
    return length(q, l) - F(r)


def plane_z(p, z0):
    return p.z - F(z0)


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(0.5 + 0.5 * (b - a) / F(k), 0, 1)
    return b * (1 - h) + a * h - F(k) * h * (1 - h)


def smax(a, b, k):
    return -smin(-a, -b, k)


def sub(a, b, k=0.0):
    return smax(a, -b, k) if k > 0 else np.maximum(a, -b)


def inter(a, b, k=0.0):
    return smax(a, b, k) if k > 0 else np.maximum(a, b)


def union(*ds, k=0.0):
    out = ds[0]
    for d in ds[1:]:
        out = smin(out, d, k)
    return out


def grid(lo, hi, step):
    xs = np.arange(lo[0], hi[0] + step, step, dtype=F)
    ys = np.arange(lo[1], hi[1] + step, step, dtype=F)
    zs = np.arange(lo[2], hi[2] + step, step, dtype=F)
    X, Y, Z = np.meshgrid(xs, ys, zs, indexing="ij")
    return P(X, Y, Z), np.array(lo, F)


def mesh(fn, lo, hi, step=0.012):
    """Evaluates fn(points) on a grid over the box and returns (verts, faces), or None if empty."""
    p, origin = grid(lo, hi, step)
    vol = fn(p).astype(F)
    if vol.min() >= 0 or vol.max() <= 0:
        return None
    v, f, _, _ = marching_cubes(vol, level=0.0, spacing=(step, step, step), gradient_direction="ascent")
    return v + origin, f
