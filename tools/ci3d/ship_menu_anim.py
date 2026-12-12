"""The main menu's moving parts -> the game: sprites as WebP (skin/3d/menu/mv_*.webp), and their placement, plus the
colours of the screens the menu draws over, written into skin/menu3d.js between the /*GEO*/ markers."""
import os, json, re
from PIL import Image
WORK = os.environ.get("CI3D_WORK", "/home/claude/ciart")
GAME = os.environ.get("CI_GAME", "/home/claude/ci")
S = os.path.join(WORK, "menu", "anim"); D = os.path.join(GAME, "skin", "3d", "menu")
geo = json.load(open(os.path.join(WORK, "menu", "anim.json")))
for f in sorted(os.listdir(S)):
    if not f.endswith(".png"):
        continue
    im = Image.open(os.path.join(S, f)).convert("RGBA")
    out = os.path.join(D, "mv_" + f[:-4] + ".webp")
    im.save(out, "WEBP", quality=88, method=6, alpha_quality=100)
    print(f, im.size, os.path.getsize(out) // 1024, "KB")


def col_at(room, quad, inset=0.18):
    im = Image.open(os.path.join(WORK, "menu", f"menu_{room}.png")).convert("RGB")
    xs = [p[0] for p in quad]; ys = [p[1] for p in quad]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    # a clean patch of the screen face, away from the baked content: the top band
    px = []
    for fx in (0.08, 0.5, 0.92):
        for fy in (0.06, 0.1):
            px.append(im.getpixel((int(x0 + (x1 - x0) * fx), int(y0 + (y1 - y0) * fy))))
    r, g, b = (sum(c[i] for c in px) // len(px) for i in range(3))
    return "#%02X%02X%02X" % (r, g, b)


geo["col"] = {"ci_monitor": col_at("ci", geo["ci_monitor"]), "hs_days": col_at("hs", geo["hs_days"]), "lead_screen": col_at("lead", geo["lead_screen"]),
              "lead_board": col_at("lead", geo["lead_board"])}
print(geo["col"])
js = os.path.join(GAME, "skin", "menu3d.js")
s = open(js, encoding="utf8").read()
keep = {k: geo[k] for k in geo}
s2 = re.sub(r"/\*GEO\*/.*?/\*GEO\*/", "/*GEO*/" + json.dumps(keep, separators=(",", ":")) + "/*GEO*/", s, flags=re.S)
assert s2 != s or "/*GEO*/" in s
open(js, "w", encoding="utf8").write(s2)
print("geometry written")
