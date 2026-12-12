"""Main menu rooms -> WebP in the game (1600 x 900, behind the menu)."""
import os
from PIL import Image
WORK = os.environ.get("CI3D_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
GAME = os.environ.get("CI_GAME", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
S = os.path.join(WORK, "menu"); D = os.path.join(GAME, "skin", "3d", "menu")
os.makedirs(D, exist_ok=True)
for f in sorted(os.listdir(S)):
    if f.startswith("menu_") and f.endswith(".png") and not f.endswith("_p.png"):
        im = Image.open(os.path.join(S, f)).convert("RGB")
        im.save(os.path.join(D, f[:-4] + ".webp"), "WEBP", quality=82, method=6)
        print(f, os.path.getsize(os.path.join(D, f[:-4] + ".webp")) // 1024, "KB")
