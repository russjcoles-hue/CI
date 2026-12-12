#!/usr/bin/env python3
"""Packs the CI Game into one self-contained HTML file: the same game as the app, for opening straight from a laptop
or phone with no internet.

    python3 android/single_html.py android/app/src/ci/assets/www CI-Game.html

Run it on the folder bundle_web.py makes (fonts already downloaded) or on the repo root (fonts load online then).
Local stylesheets, scripts, fonts and icons go inside the file; the web-app manifest and offline worker are left out,
because a file opened from disk can't use them.
"""
import base64, json, mimetypes, os, re, sys


def data_uri(path):
    mime = mimetypes.guess_type(path)[0] or {".woff2": "font/woff2", ".webp": "image/webp"}.get(os.path.splitext(path)[1], "application/octet-stream")
    with open(path, "rb") as f:
        return f"data:{mime};base64," + base64.b64encode(f.read()).decode()


def inline_css(css, base):
    """Turns url(...) pointing at local files (fonts, images) into data URIs."""
    def swap(m):
        ref = m.group(1).strip("'\"")
        if re.match(r"^(data:|https?:|//)", ref):
            return m.group(0)
        p = os.path.normpath(os.path.join(base, ref))
        return f"url({data_uri(p)})" if os.path.exists(p) else m.group(0)
    return re.sub(r"url\(([^)]+)\)", swap, css)


def embed_3d(d):
    """The 3D character layers and board pieces, as data URIs, so the drawing code needn't fetch them."""
    data = {}
    for sub in ("", "props", "ctr", "scenes", "menu"):
        folder = os.path.join(d, sub)
        if not os.path.isdir(folder):
            continue
        for f in sorted(os.listdir(folder)):
            if f.endswith((".webp", ".png")):
                data[(sub + "/" if sub else "") + f.rsplit(".", 1)[0]] = data_uri(os.path.join(folder, f))
    return "window.CH3D_DATA = " + json.dumps(data, separators=(",", ":")) + ";"


def main(src, out):
    html = open(os.path.join(src, "index.html"), encoding="utf-8").read()
    local = lambda h: not re.match(r"^(https?:|//|data:)", h)

    # stylesheets, including the downloaded Google Fonts stylesheet
    def css_link(m):
        tag, href = m.group(0), m.group(1)
        if "stylesheet" not in tag or not local(href):
            return tag
        path = os.path.join(src, href)
        css = inline_css(open(path, encoding="utf-8").read(), os.path.dirname(path))
        return f"<style>\n{css}\n</style>"
    html = re.sub(r'<link\b[^>]*href="([^"]+)"[^>]*>', css_link, html)

    # scripts
    def script(m):
        if not local(m.group(1)):
            return m.group(0)
        code = open(os.path.join(src, m.group(1)), encoding="utf-8").read().replace("</script", "<\\/script")
        if m.group(1).endswith("3d/layers.js"):
            code += "\n" + embed_3d(os.path.dirname(os.path.join(src, m.group(1))))
        return f"<script>\n{code}\n</script>"
    html = re.sub(r'<script src="([^"]+)"></script>', script, html)

    # icons inside the file; no manifest or offline worker for a file on disk
    html = re.sub(r'<link rel="(icon|apple-touch-icon)"([^>]*)href="([^"]+)"',
                  lambda m: f'<link rel="{m.group(1)}"{m.group(2)}href="{data_uri(os.path.join(src, m.group(3)))}"' if local(m.group(3)) else m.group(0), html)
    html = re.sub(r'<link rel="manifest"[^>]*>\n?', "", html)
    html = re.sub(r'<script>if \("serviceWorker" in navigator\)[^<]*</script>\n?', "", html)
    html = re.sub(r'<link rel="preconnect"[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\n?', "", html) if "fonts.googleapis.com/css" not in html else html

    with open(out, "w", encoding="utf-8") as f:
        f.write(html)
    left = re.findall(r'(?:src|href)="(?!https?:|data:|#|mailto:)([^"]+\.(?:js|css|png|woff2))"', html)
    print(f"wrote {out}: {len(html) // 1024} KB" + (f"; still points at {sorted(set(left))}" if left else "; fully self-contained"))


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
