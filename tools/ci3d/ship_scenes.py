"""Scene renders -> WebP in the game: a 480 x 360 picture for the improvement effect and a 200 x 150 thumbnail for the square."""
import os, sys
from PIL import Image
WORK = os.environ.get("CI3D_WORK", os.path.join(os.path.dirname(os.path.abspath(__file__)), "work"))
GAME = os.environ.get("CI_GAME", os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")))
S = os.path.join(WORK, "scenes"); D = os.path.join(GAME, "skin", "3d", "scenes")
os.makedirs(D, exist_ok=True)
total = 0
for f in sorted(os.listdir(S)):
    if not f.endswith(".png"):
        continue
    im = Image.open(os.path.join(S, f)).convert("RGBA")
    base = f[:-4]
    im.resize((480, 360), Image.LANCZOS).save(f"{D}/{base}.webp", "WEBP", quality=80, method=6, alpha_quality=90)
    im.resize((200, 150), Image.LANCZOS).save(f"{D}/{base}_t.webp", "WEBP", quality=82, method=6, alpha_quality=90)
    total += os.path.getsize(f"{D}/{base}.webp") + os.path.getsize(f"{D}/{base}_t.webp")
print(len(os.listdir(D)), "files", round(total / 1e6, 2), "MB")
