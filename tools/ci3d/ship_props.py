"""Converts the rendered board pieces to WebP in the game's skin/3d/props folder: dice faces, the tray, notes, the coin,
note stacks and the tile bevel (a light-and-shade overlay that sits on top of any tile colour)."""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.environ.get("CI3D_WORK", _os.path.join(HERE, "work"))   # renders and caches (not kept in git)
GAME = _os.path.normpath(_os.path.join(HERE, "..", ".."))
import os
import numpy as np
from PIL import Image

S = _os.path.join(WORK, "props")
D = _os.path.join(GAME, "skin", "3d", "props")
os.makedirs(D, exist_ok=True)


def crop(im, pad=2):
    a = np.array(im)[:, :, 3]
    ys, xs = np.where(a > 3)
    return im.crop((max(xs.min() - pad, 0), max(ys.min() - pad, 0), min(xs.max() + pad + 1, im.width), min(ys.max() + pad + 1, im.height)))


def save(im, name, q=88, size=None):
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(f"{D}/{name}.webp", "WEBP", quality=q, method=6, alpha_quality=100)
    return os.path.getsize(f"{D}/{name}.webp")


total = 0
for n in range(7):
    total += save(crop(Image.open(f"{S}/die{n}.png"), 0), f"die{n}", 90, (200, 200))
for c in ("green", "purple", "orange", "red"):
    total += save(crop(Image.open(f"{S}/note_{c}.png"), 0), f"note_{c}", 88, (240, 120))
total += save(crop(Image.open(f"{S}/coin.png"), 1), "coin", 90, (96, 96))
for k in ("wad", "bundle"):
    im = crop(Image.open(f"{S}/{k}.png"), 1)
    total += save(im, k, 90, (160, round(160 * im.height / im.width)))
tray = crop(Image.open(f"{S}/tray.png"), 0)
total += save(tray, "tray", 84, (800, round(800 * tray.height / tray.width)))

# the tile bevel: how much lighter or darker than the flat face each pixel is, as white or black with alpha
t = crop(Image.open(f"{S}/tile_raw.png"), 0)
a = np.asarray(t).astype(np.float32)
lum = (a[:, :, 0] * .3 + a[:, :, 1] * .59 + a[:, :, 2] * .11)
h, w = lum.shape
flat = np.median(lum[h // 3: 2 * h // 3, w // 3: 2 * w // 3])
d = (lum - flat) / 255.0
out = np.zeros((h, w, 4), np.uint8)
up = d > 0
out[up, :3] = 255
alpha = np.clip(np.abs(d) * np.where(up, 3.6, 2.6), 0, 0.85) * (a[:, :, 3] / 255.0)
alpha[np.abs(d) < 0.012] = 0
out[:, :, 3] = (alpha * 255).astype(np.uint8)
bev = Image.fromarray(out, "RGBA").resize((120, 120), Image.LANCZOS)
bev.save(f"{D}/bevel.png", optimize=False)
total += os.path.getsize(f"{D}/bevel.png")
print("props", round(total / 1e3), "KB")
