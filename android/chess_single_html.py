"""Chess Coach as one HTML file, for a computer: double-click it and it runs in the browser, no internet needed.
Takes the app's built web folder (the one inside the APK, with the fonts already downloaded) and inlines everything:
the fonts, the stylesheet, the scripts and the icon. The computer's thinking runs in a background worker made from
the engine's own source, so the board stays smooth; if a browser won't allow that, the game still works, just on
the main thread. Progress saves in the browser, per file.

    python3 android/chess_single_html.py <www folder> <out.html>
"""
import base64, json, os, re, sys

www, out = sys.argv[1], sys.argv[2]
read = lambda p: open(os.path.join(www, p), encoding="utf-8").read()
b64 = lambda p: base64.b64encode(open(os.path.join(www, p), "rb").read()).decode()
html = read("index.html")

# fonts: each @font-face file as a data URI
def fonts(m):
    href = m.group(1)
    css = read(href)
    folder = os.path.dirname(href)
    css = re.sub(r"url\(([^)]+\.woff2)\)", lambda u: f"url(data:font/woff2;base64,{b64(os.path.join(folder, u.group(1)))})", css)
    return f"<style>\n{css}\n</style>"
html = re.sub(r'<link rel="stylesheet" href="(fonts/[^"]+\.css)">', fonts, html)
html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+\.css)">', lambda m: f"<style>\n{read(m.group(1))}\n</style>", html)
html = re.sub(r'<link rel="preconnect"[^>]*>\n?', "", html)
html = re.sub(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com[^"]*">\n?', "", html)   # only if the fonts weren't bundled
html = re.sub(r'<link rel="manifest"[^>]*>\n?', "", html)
html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\n?', "", html)
html = html.replace('<link rel="icon" href="icon-192.png">', f'<link rel="icon" href="data:image/png;base64,{b64("icon-192.png")}">')
html = re.sub(r'<script>\s*if \("serviceWorker".*?</script>\n?', "", html, flags=re.S)

# the worker, from the engine's source and the worker's own, as a blob
engine, worker = read("js/engine.js"), re.sub(r'importScripts\([^)]*\);?', "", read("js/ai-worker.js"))
boot = ("<script>window.__aiWorkerURL = (function () { try { return URL.createObjectURL(new Blob([" + json.dumps(engine + "\n" + worker).replace("</", "<\\/") +
        "], { type: 'text/javascript' })); } catch (e) { return null; } })();</script>\n")
def script(m):
    src = read(m.group(1))
    if m.group(1) == "js/app.js":
        assert 'new Worker("js/ai-worker.js")' in src
        src = src.replace('new Worker("js/ai-worker.js")', 'new Worker(window.__aiWorkerURL || "js/ai-worker.js")')
    return "<script>\n" + src.replace("</script", "<\\/script") + "\n</script>"
html = re.sub(r'<script src="(js/[^"]+\.js)"></script>', script, html, count=0)
html = html.replace("<script>\n", boot + "<script>\n", 1)

head = html.split("<body", 1)[0]
left = re.findall(r'<link[^>]+href="(?!data:)([^"]+)"', head) + re.findall(r'<script src="([^"]+)"', html)
assert not left, left
open(out, "w", encoding="utf-8").write(html)
print(out, round(os.path.getsize(out) / 1024), "KB")
