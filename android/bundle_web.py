#!/usr/bin/env python3
"""Puts the web game inside the Android app before a build.

Copies index.html and its icons into app/src/main/assets/www, downloads the Google Fonts it uses so the app works
with no signal, and reads the newest entry of the in-game patch notes for the app's version and release notes.

    python3 android/bundle_web.py --run 12

prints version=<patch version>.<run> and code=<run> (also to $GITHUB_OUTPUT) and writes android/notes.md.
"""
import argparse, json, os, re, shutil, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
WWW = os.path.join(HERE, "app", "src", "main", "assets", "www")
UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36"


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def bundle_fonts(html):
    """Swaps each Google Fonts stylesheet link for a local copy, with the font files alongside."""
    links = re.findall(r'<link[^>]+href="(https://fonts\.googleapis\.com/css2?\?[^"]+)"[^>]*>', html)
    if not links:
        return html
    os.makedirs(os.path.join(WWW, "fonts"), exist_ok=True)
    for i, href in enumerate(dict.fromkeys(links)):
        css = fetch(href.replace("&amp;", "&")).decode("utf-8")
        def local(m):
            url = m.group(1)
            name = re.sub(r"[^A-Za-z0-9._-]", "_", url.split("/s/", 1)[-1])
            path = os.path.join(WWW, "fonts", name)
            if not os.path.exists(path):
                with open(path, "wb") as f:
                    f.write(fetch(url))
            return "url(" + name + ")"
        css = re.sub(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", local, css)
        sheet = f"fonts-{i}.css"
        with open(os.path.join(WWW, "fonts", sheet), "w", encoding="utf-8") as f:
            f.write(css)
        html = html.replace(href, "fonts/" + sheet)
    # the preconnects to Google aren't needed any more
    html = re.sub(r'<link[^>]+rel="preconnect"[^>]+fonts\.(googleapis|gstatic)\.com[^>]*>', "", html)
    return html


def newest_patch(html):
    """The first entry of `const PATCH = [...]` in the page, read with node."""
    start = html.index("const PATCH = [") + len("const PATCH = ")
    depth, i, quote = 0, start, None
    while True:
        ch = html[i]
        if quote:
            if ch == "\\":
                i += 1
            elif ch == quote:
                quote = None
        elif ch in "\"'`":
            quote = ch
        elif ch == "[":
            depth += 1
        elif ch == "]":
            depth -= 1
            if depth == 0:
                break
        i += 1
    arr = html[start:i + 1]
    out = subprocess.run(["node", "-e", "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.stringify((0,eval)(s)[0])))"],
                         input=arr, capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def notes(p):
    lines = [f"v{p['v']} · {p['title']} ({p['date']})", "", p.get("sum", "")]
    for key, label in (("major", "Major"), ("minor", "Minor"), ("small", "Insignificant")):
        if p.get(key):
            lines += ["", label + ":"] + ["- " + x for x in p[key]]
    return "\n".join(lines).strip() + "\n"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--run", type=int, default=0, help="the workflow run number, used as the build number")
    a = ap.parse_args()

    shutil.rmtree(WWW, ignore_errors=True)
    os.makedirs(WWW)
    html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
    for f in os.listdir(ROOT):
        if f.endswith(".png") or f == "manifest.webmanifest":
            shutil.copy(os.path.join(ROOT, f), os.path.join(WWW, f))
    try:
        html = bundle_fonts(html)
    except Exception as e:  # no fonts is better than no app: the game falls back to the phone's own fonts
        print("warning: couldn't bundle the fonts:", e, file=sys.stderr)
    with open(os.path.join(WWW, "index.html"), "w", encoding="utf-8") as f:
        f.write(html)

    p = newest_patch(html)
    version = f"{p['v']}.{a.run}"
    with open(os.path.join(HERE, "notes.md"), "w", encoding="utf-8") as f:
        f.write(notes(p))
    out = f"version={version}\ncode={max(a.run, 1)}\n"
    print(out, end="")
    if os.environ.get("GITHUB_OUTPUT"):
        with open(os.environ["GITHUB_OUTPUT"], "a") as f:
            f.write(out)


if __name__ == "__main__":
    main()
