"""Counter renders -> layers (tint layers keep shade in red and shine in green) -> WebP in the game, plus skin/3d/ctr/counters.js."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import post
from PIL import Image

WORK = os.environ.get("CI3D_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
GAME = os.environ.get("CI_GAME", os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")))
post.RAW = os.path.join(WORK, "ctr_raw")
post.OUT = os.path.join(WORK, "ctr_layers")
D = os.path.join(GAME, "skin", "3d", "ctr")
os.makedirs(post.OUT, exist_ok=True); os.makedirs(D, exist_ok=True)

IDS = ["hardhat", "hivis", "hammer", "drill", "mixer", "forklift", "digger", "lorry", "minivan", "dog", "cat", "rabbit"]
import numpy as np


def tidy(lid, r):
    """Shadow-catcher noise leaves faint alpha all over the ground: drop it and crop again."""
    (x, y), w, h = r
    a = np.array(Image.open(f"{post.OUT}/{lid}.png"))
    a[a[..., 3] < 14] = 0
    ys, xs = np.nonzero(a[..., 3])
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    Image.fromarray(a[y0:y1, x0:x1], "RGBA").save(f"{post.OUT}/{lid}.png")
    return (x + int(x0), y + int(y0)), int(x1 - x0), int(y1 - y0)


man = {}
for cid in IDS:
    for part, tint in (("p", True), ("m", True), ("d", False)):
        lid = f"ctr_{cid}_{part}"
        if not os.path.exists(f"{post.RAW}/{lid}_{'W' if tint else 'C'}.exr"):
            continue
        r = post.process(lid, tint)
        if r:
            (x, y), w, h = tidy(lid, r)
            man[f"{cid}_{part}"] = [int(x), int(y), int(w), int(h), 1 if tint else 0]
r = post.process("ctr_plinth", False)
if r:
    (x, y), w, h = tidy("ctr_plinth", r)
    man["plinth"] = [int(x), int(y), int(w), int(h), 0]
total = 0
for k, (x, y, w, h, t) in man.items():
    im = Image.open(f"{post.OUT}/ctr_{k}.png")
    path = f"{D}/{k}.webp"
    if t:
        im.save(path, "WEBP", lossless=True, method=4)
    else:
        im.save(path, "WEBP", quality=90, method=6, alpha_quality=100)
    total += os.path.getsize(path)
open(f"{D}/counters.js", "w").write("/* 3D counters: id_part -> [x, y, w, h, tint] in pixels of the 320 x 320 render. p = plastic body, m = metal body, d = details. Made by tools/ci3d. */\nwindow.CTR3D = " + json.dumps(man, separators=(",", ":")) + ";\n")
print(len(man), "counter layers", round(total / 1e3), "KB")
