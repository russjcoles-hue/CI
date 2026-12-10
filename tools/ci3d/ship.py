"""Converts the finished layers to WebP in the game's skin/3d folder and writes skin/3d/layers.js."""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.environ.get("CI3D_WORK", _os.path.join(HERE, "work"))   # renders and caches (not kept in git)
GAME = _os.path.normpath(_os.path.join(HERE, "..", ".."))
import json, os, shutil, sys
from PIL import Image
L = _os.path.join(WORK, "layers")
D = _os.path.join(GAME, "skin", "3d")
man = json.load(open(f"{L}/manifest.json"))
os.makedirs(D, exist_ok=True)
for f in os.listdir(D):
    if f.endswith(".webp"):
        os.remove(os.path.join(D, f))
total = 0
out = {}
for k, e in sorted(man.items()):
    im = Image.open(f"{L}/{k}.png")
    path = f"{D}/{k}.webp"
    if e.get("tint"):
        im.save(path, "WEBP", lossless=True, quality=100, method=6)
    else:
        im.save(path, "WEBP", quality=88, method=6, alpha_quality=100)
    total += os.path.getsize(path)
    out[k] = [e["x"], e["y"], e["w"], e["h"], e.get("tint") or ""]
open(f"{D}/layers.js", "w").write("/* 3D character layers: id -> [x, y, w, h, tint] in pixels of the 530 x 860 render. Made by tools/ci3d. */\nwindow.CH3D_LAYERS = " + json.dumps(out, separators=(",", ":")) + ";\n")
print(len(out), "layers", round(total / 1e6, 2), "MB")
