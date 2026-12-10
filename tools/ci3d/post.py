"""Turns raw EXR renders into app layers: tint layers (R = shade, G = shine, A = alpha) or colour layers."""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.environ.get("CI3D_WORK", _os.path.join(HERE, "work"))   # renders and caches (not kept in git)
GAME = _os.path.normpath(_os.path.join(HERE, "..", ".."))
import os, sys, json
import numpy as np
import OpenEXR
from PIL import Image

RAW = _os.path.join(WORK, "raw")
OUT = _os.path.join(WORK, "layers")
os.makedirs(OUT, exist_ok=True)
DMAX = 1.45   # shade values up to this are kept


def read(path):
    with OpenEXR.File(path) as f:
        ch = f.parts[0].channels
        if "RGBA" in ch:
            a = ch["RGBA"].pixels.astype(np.float32)
        else:
            a = np.dstack([ch[c].pixels for c in "RGBA"]).astype(np.float32)
    return a


def srgb(x):
    x = np.clip(x, 0, None)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def lum(rgb):
    return rgb[..., 0] * 0.2126 + rgb[..., 1] * 0.7152 + rgb[..., 2] * 0.0722


def crop(img):
    a = img[..., 3]
    ys, xs = np.nonzero(a > 1)
    if len(xs) == 0:
        return None, None
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    return img[y0:y1, x0:x1], (int(x0), int(y0))


def glasses_fix(lid, img):
    """Glasses read better with faint shadows and clear lenses that are just a glint: the rendered glass greys the eyes."""
    from scipy import ndimage
    a = img[..., 3]
    dark = lum(img[..., :3]) < 0.28
    img[..., 3] = np.where((a < 0.8) & dark, a * 0.35, a)
    if lid.endswith("_lens") and "_shades_" not in lid:
        F = read(f"{RAW}/{lid[:-5]}_frames_C.exr")[..., 3] > 0.5
        hole = ndimage.binary_fill_holes(F) & ~F
        hole = ndimage.binary_erosion(hole, iterations=1)
        ys, xs = np.mgrid[0:hole.shape[0], 0:hole.shape[1]].astype(np.float32)
        lab, n = ndimage.label(hole)
        alpha = np.zeros_like(a)
        for k in range(1, n + 1):
            m = lab == k
            if m.sum() < 400:   # little gaps by the hinges aren't lenses
                continue
            yy, xx = ys[m], xs[m]
            t = ((xx - xx.min()) / max(np.ptp(xx), 1) + (yy - yy.min()) / max(np.ptp(yy), 1)) / 2   # 0 top-left to 1 bottom-right
            g = 0.10 + 0.38 * np.exp(-((t - 0.3) / 0.06) ** 2) + 0.22 * np.exp(-((t - 0.42) / 0.03) ** 2)
            alpha[m] = g
        alpha = ndimage.gaussian_filter(alpha, 0.8)
        img = np.zeros_like(img)
        img[..., :3] = 1.0
        img[..., 3] = alpha
    return img


def process(lid, tint):
    if tint:
        W = read(f"{RAW}/{lid}_W.exr"); B = read(f"{RAW}/{lid}_B.exr")
        a = np.clip(W[..., 3], 0, 1)
        safe = np.maximum(a, 1e-4)[..., None]
        Wl = lum(W[..., :3] / safe); Bl = lum(B[..., :3] / safe)
        D = np.clip(Wl - Bl, 0, None)
        S = np.clip(Bl, 0, None)
        Dg = srgb(D)
        # shine added in display space so a mid-grey version matches the real render
        Sg = np.clip(srgb(0.45 * D + S) - srgb(np.full_like(D, 0.45)) * Dg, 0, 1)
        img = np.zeros(W.shape[:2] + (4,), np.float32)
        img[..., 0] = np.clip(Dg / srgb(np.array(DMAX)), 0, 1)
        img[..., 1] = Sg
        shadow = (D < 0.004) & (S < 0.004)
        img[..., 3] = np.where(shadow, a * 0.5, a)
    else:
        C = read(f"{RAW}/{lid}_C.exr")
        a = np.clip(C[..., 3], 0, 1)
        rgb = srgb(C[..., :3] / np.maximum(a, 1e-4)[..., None])
        img = np.dstack([np.clip(rgb, 0, 1), a])
    if lid.startswith("glasses_"):
        img = glasses_fix(lid, img)
    img8 = (img * 255 + 0.5).astype(np.uint8)
    img8[img8[..., 3] == 0] = 0
    if lid.startswith("hair_"):   # stray curls poking through the face: drop little islands
        from scipy import ndimage
        lab, n = ndimage.label(img8[..., 3] > 8, structure=np.ones((3, 3)))
        if n > 1:
            sizes = ndimage.sum_labels(np.ones_like(lab), lab, range(1, n + 1))
            for k, sz in enumerate(sizes, 1):
                if sz < 1200:
                    img8[lab == k] = 0
    c, off = crop(img8)
    if c is None:
        return None
    Image.fromarray(c, "RGBA").save(f"{OUT}/{lid}.png", optimize=True)
    return off, c.shape[1], c.shape[0]


if __name__ == "__main__":
    jobs = json.load(open(f"{RAW}/jobs.json"))
    man = json.load(open(f"{OUT}/manifest.json")) if os.path.exists(f"{OUT}/manifest.json") else {}
    only = set(sys.argv[1:])
    for lid, e in jobs.items():
        if only and not any(lid.startswith(o) for o in only):
            continue
        r = process(lid, e.get("tint"))
        if r is None:
            man.pop(lid, None)
            continue
        (x, y), w, h = r
        man[lid] = dict(e, x=x, y=y, w=w, h=h)
    json.dump(man, open(f"{OUT}/manifest.json", "w"), indent=1)
    print(len(man), "layers")


CLIP_HATS = {"beanie", "cap", "backcap", "hardhat", "bucket", "chef", "viking", "grad", "tophat"}


def hat_clips(man):
    """For hats that sit on hair: a mask of the hat and everything above it, to rub the hair out there."""
    for lid, e in list(man.items()):
        if not lid.startswith("hat_") or e.get("part") != "crown" or e.get("hat") not in CLIP_HATS:
            continue
        im = np.asarray(Image.open(f"{OUT}/{lid}.png"))
        a = (im[..., 3] > 128) & ((im[..., 0] > 6) | (im[..., 1] > 6))     # the hat itself, not its shadow
        mask = np.zeros_like(a)
        for x in range(a.shape[1]):
            col = np.nonzero(a[:, x])[0]
            if len(col):
                mask[: col.max() + 1, x] = True
        # trim the bottom edge: the brim itself already covers the hair under it
        alpha = np.where(mask, 255, 0).astype(np.uint8)
        out = np.zeros(im.shape, np.uint8)
        out[..., 3] = alpha
        cid = f"hatclip_{e['head']}_{e['hat']}"
        Image.fromarray(out, "RGBA").save(f"{OUT}/{cid}.png", optimize=True)
        man[cid] = {"id": cid, "tint": None, "x": e["x"], "y": e["y"], "w": e["w"], "h": e["h"]}


def write_js(man):
    """The layer list for the game: id -> [x, y, w, h, tint] in frame pixels."""
    out = {k: [e["x"], e["y"], e["w"], e["h"], e.get("tint") or ""] for k, e in sorted(man.items())}
    open(f"{OUT}/layers.json", "w").write(json.dumps(out, separators=(",", ":")))


if __name__ == "__main__" and True:
    man = json.load(open(f"{OUT}/manifest.json"))
    hat_clips(man)
    json.dump(man, open(f"{OUT}/manifest.json", "w"), indent=1)
    write_js(man)
