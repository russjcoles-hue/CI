"""Builds meshes and renders the CI Game character layers. Run with Blender's Python.
Usage: build.py heads | body:<build> | hair:<head> | hats:<head> | extras:<head>"""
import os as _os
HERE = _os.path.dirname(_os.path.abspath(__file__))
WORK = _os.environ.get("CI3D_WORK", _os.path.join(HERE, "work"))   # renders and caches (not kept in git)
GAME = _os.path.normpath(_os.path.join(HERE, "..", ".."))
import sys, os, json, time
sys.path.insert(0, HERE)
import numpy as np
import stage
import models as M
from sdf import mesh

CACHE = _os.path.join(WORK, "cache")
RAW = _os.path.join(WORK, "raw")
os.makedirs(CACHE, exist_ok=True)
os.makedirs(RAW, exist_ok=True)
STEP = float(os.environ.get("STEP", "0.016"))


def get(key, fn, box, step=None):
    step = step or STEP
    path = f"{CACHE}/{key}_{int(step * 1000)}.npz"
    if os.path.exists(path):
        z = np.load(path)
        return (z["v"], z["f"]) if len(z["v"]) else None
    t = time.time()
    r = mesh(fn, box[0], box[1], step)
    np.savez(path, v=r[0] if r else np.zeros((0, 3)), f=r[1] if r else np.zeros((0, 3), int))
    if r:
        print(f"  mesh {key}: {len(r[1])} faces {time.time() - t:.1f}s", flush=True)
    return r


LOOKS = {
    "skin": dict(rough=0.5, coat=0.12, sss=0.3),
    "hair": dict(rough=0.46, coat=0.1, spec=0.4),
    "cloth": dict(rough=0.62, coat=0.0, spec=0.35),
    "denim": dict(rough=0.7, coat=0.0, spec=0.3),
    "satin": dict(rough=0.3, coat=0.15),
    "felt": dict(rough=0.55, coat=0.05, spec=0.4),
    "shiny": dict(rough=0.3, coat=0.35),
    "plastic": dict(rough=0.3, coat=0.4),
    "leather": dict(rough=0.38, coat=0.3),
}
FIXED = {
    "white": dict(colour=(0.92, 0.92, 0.93), rough=0.5, coat=0.1),
    "rubber": dict(colour=(0.93, 0.93, 0.92), rough=0.55, coat=0.05),
    "dark_sole": dict(colour=(0.08, 0.07, 0.07), rough=0.6),
    "boot": dict(colour=(0.42, 0.24, 0.1), rough=0.4, coat=0.3),
    "smart": dict(colour=(0.03, 0.03, 0.035), rough=0.18, coat=0.8),
    "button": dict(colour=(0.9, 0.9, 0.92), rough=0.3, coat=0.5),
    "silver_tape": dict(colour=(0.75, 0.78, 0.8), metallic=0.6, rough=0.35, coat=0.2),
    "gold": dict(colour=(0.95, 0.66, 0.2), metallic=1.0, rough=0.22, coat=0.0),
    "frame": dict(colour=(0.05, 0.05, 0.07), rough=0.25, coat=0.6),
    "lens": dict(colour=(0.85, 0.9, 1.0), glass=True),
    "shade_lens": dict(colour=(0.02, 0.02, 0.03), rough=0.05, coat=1.0),
    "chef": dict(colour=(0.95, 0.95, 0.96), rough=0.7, coat=0.0, spec=0.3),
    "steel": dict(colour=(0.62, 0.66, 0.74), metallic=0.85, rough=0.3, coat=0.2),
    "horn": dict(colour=(0.93, 0.86, 0.7), rough=0.45, coat=0.25),
    "black_felt": dict(colour=(0.03, 0.03, 0.035), rough=0.5, coat=0.15),
    "yellow": dict(colour=(1.0, 0.82, 0.25), rough=0.35, coat=0.3),
}


def obj(key, fn, box, look=None, fixed=None, base=(0.7, 0.7, 0.7), step=None):
    vf = get(key, fn, box, step)
    if vf is None:
        return None
    mat = stage.material(key + "_m", **FIXED[fixed]) if fixed else stage.material(key + "_m", colour=base, **LOOKS[look])
    return stage.add_mesh(key, vf, mat)


MANIFEST = f"{RAW}/jobs.json"


def note(e):
    data = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    data[e["id"]] = e
    json.dump(data, open(MANIFEST, "w"), indent=1)


def layer(lid, show, hold=(), catch=(), tint=None, extra=None):
    show = [o for o in show if o is not None]
    if not show:
        return
    out = f"{RAW}/{lid}"
    e = {"id": lid, "tint": tint}
    if extra:
        e.update(extra)
    if os.path.exists(out + ("_B.exr" if tint else "_C.exr")) and not os.environ.get("FORCE"):
        note(e); return
    t = time.time()
    stage.render_layer(show, [h for h in hold if h is not None], [c for c in catch if c is not None], tint=bool(tint), out=out)
    note(e)
    print(f"  layer {lid} {time.time() - t:.1f}s", flush=True)


HB = lambda h: M.head_fn(h)[1]


def job_heads():
    for kind in M.HEADS:
        stage.reset()
        h = M.Head(kind)
        fn, box = M.head_fn(h)
        head = obj(f"head_{kind}", fn, box, "skin", step=0.012)
        layer(f"head_{kind}", [head], tint="skin")
        for nose in ("button", "bulb", "pointy", "long"):
            nf, nb = M.nose_fn(h, nose)
            n = obj(f"nose_{kind}_{nose}", nf, nb, "skin", step=0.01)
            layer(f"nose_{kind}_{nose}", [n], catch=[head], tint="skin")


def job_body(build):
    stage.reset()
    B = M.BODY_BOX
    arms = obj(f"arms_{build}", M.arms_skin_fn(build), B, "skin")
    legs = obj(f"legs_{build}", M.legs_skin_fn(build), B, "skin")
    layer(f"arms_{build}", [arms], tint="skin")
    layer(f"legs_{build}", [legs], tint="skin")
    for kind in ("tee", "polo", "shirt", "hoodie", "jumper", "hivis", "gi"):
        parts = M.top_parts(kind, build)
        objs = {}
        for name, (fn, tint) in parts.items():
            key = f"top_{kind}_{name}_{build}"
            if tint is None:
                fx = {"buttons": "button", "strings": "white", "strips": "silver_tape"}[name]
                objs[name] = obj(key, fn, B, fixed=fx)
            else:
                objs[name] = obj(key, fn, B, "satin" if name == "tie" else "cloth")
        for name, o in objs.items():
            others = [x for n, x in objs.items() if n != name and x is not None]
            layer(f"top_{kind}_{name}_{build}", [o], hold=others, tint=parts[name][1])
    belt = obj(f"belt_{build}", M.belt_fn(build), B, "cloth")
    layer(f"belt_{build}", [belt], tint="belt")
    for kind in ("jeans", "chinos", "joggers", "shorts", "skirt"):
        for name, (fn, tint) in M.bottom_parts(kind, build).items():
            o = obj(f"bot_{kind}_{build}", fn, B, "denim" if kind == "jeans" else "cloth")
            layer(f"bot_{kind}_{build}", [o], tint=tint)
    for kind in ("trainers", "hightops", "boots", "smart"):
        parts = M.shoe_parts(kind, build)
        objs = {}
        for name, (fn, tint) in parts.items():
            key = f"shoe_{kind}_{name}_{build}"
            if tint is None:
                fx = {"trainers": "rubber", "hightops": "rubber", "boots": "boot" if name == "upper" else "dark_sole", "smart": "smart"}[kind]
                objs[name] = obj(key, fn, M.SHOE_BOX, fixed=fx, step=0.012)
            else:
                objs[name] = obj(key, fn, M.SHOE_BOX, "leather", step=0.012)
        for name, o in objs.items():
            others = [x for n, x in objs.items() if n != name and x is not None]
            layer(f"shoe_{kind}_{name}_{build}", [o], hold=others, tint=parts[name][1])


def job_hair(kind):
    stage.reset()
    h = M.Head(kind)
    head = obj(f"head_{kind}", *M.head_fn(h), "skin", step=0.012)
    torso = obj("torso_hold", M.torso_fn("average"), M.BODY_BOX, "cloth")
    for style in ("short", "buzz", "slick", "quiff", "spiky", "curly", "afro", "long", "bob", "ponytail", "bun", "mohawk", "emo", "mullet", "receding"):
        fn, box = M.hair_fn(style, h)
        o = obj(f"hair_{kind}_{style}", fn, box, "hair", step=0.013)
        layer(f"hair_{kind}_{style}", [o], hold=[torso], catch=[head], tint="hair")
    for style in ("moustache", "handlebar", "goatee", "beard"):
        fn, box = M.facial_fn(style, h)
        o = obj(f"facial_{kind}_{style}", fn, box, "hair", step=0.01)
        layer(f"facial_{kind}_{style}", [o], catch=[head], tint="hair")


def job_extras(kind):
    stage.reset()
    h = M.Head(kind)
    head = obj(f"head_{kind}", *M.head_fn(h), "skin", step=0.012)
    ex, ez = h.eye()
    gbox = ((-h.rx - 0.3, h.front - 0.4, ez - 0.6), (h.rx + 0.3, h.d, ez + 0.6))
    for g in ("round", "square", "thick", "shades"):
        parts = M.glasses_parts(g, h)
        objs = {}
        for name, (fn, tint) in parts.items():
            fx = "frame" if name == "frames" else ("shade_lens" if g == "shades" else "lens")
            objs[name] = obj(f"glasses_{kind}_{g}_{name}", fn, gbox, fixed=fx, step=0.008)
        for name, o in objs.items():
            others = [x for n, x in objs.items() if n != name and x is not None]
            layer(f"glasses_{kind}_{g}_{name}", [o], hold=others, catch=[head])


def job_hats(kind):
    stage.reset()
    h = M.Head(kind)
    head = obj(f"head_{kind}", *M.head_fn(h), "skin", step=0.012)
    box = ((-h.rx - 1.1, -h.d - 1.0, h.cz - 0.4), (h.rx + 1.1, h.d + 1.0, h.top + 1.6))
    fixed = {("chef", "crown"): "chef", ("viking", "crown"): "steel", ("viking", "band"): "horn", ("grad", "crown"): "black_felt",
             ("tophat", "crown"): "black_felt", ("crown", "crown"): "gold", ("party", "band"): "yellow"}
    for hat in ("beanie", "cap", "backcap", "hardhat", "bucket", "party", "chef", "viking", "grad", "tophat", "crown"):
        parts = M.hat_parts(hat, h)
        objs = {}
        for name, (fn, tint) in parts.items():
            key = f"hat_{kind}_{hat}_{name}"
            if tint is None:
                objs[name] = obj(key, fn, box, fixed=fixed[(hat, name)], step=0.016)
            else:
                objs[name] = obj(key, fn, box, "plastic" if hat == "hardhat" else "felt", step=0.016)
        for name, o in objs.items():
            others = [x for n, x in objs.items() if n != name and x is not None]
            layer(f"hat_{kind}_{hat}_{name}", [o], hold=others, catch=[head], tint=parts[name][1], extra={"hat": hat, "part": name, "head": kind})


if __name__ == "__main__":
    for j in sys.argv[1:]:
        t = time.time()
        if j == "heads":
            job_heads()
        elif j.startswith("body:"):
            job_body(j[5:])
        elif j.startswith("hair:"):
            job_hair(j[5:])
        elif j.startswith("extras:"):
            job_extras(j[7:])
        elif j.startswith("hats:"):
            job_hats(j[5:])
        print(f"== {j} {time.time() - t:.0f}s", flush=True)
