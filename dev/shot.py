#!/usr/bin/env python3
"""Screenshot the viewer. shot.py out.png "seed=1&p=.2" ["query2" ...]  (several queries make a contact sheet, PORT= picks the server)"""
import io, os, sys, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from playwright.sync_api import sync_playwright

out, queries = sys.argv[1], sys.argv[2:]
W, H = (1280, 720) if len(queries) < 3 else (960, 540)

def run(chunk):
    res = []
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chromium", headless=True, args=["--use-angle=vulkan", "--enable-features=Vulkan", "--ignore-gpu-blocklist"])
        for i, q in chunk:
            pg = b.new_page(viewport={"width": W, "height": H}); log = []
            pg.on("console", lambda m: log.append(m.text[:900])); pg.on("pageerror", lambda e: log.append(f"ERROR {e}"[:900]))
            pg.goto(f"http://127.0.0.1:{os.environ.get("PORT", 8931)}/nightride/dev/view.html?{q}{"" if "t=" in q.replace("want=","").replace("layout=","").replace("palette=","") else "&t=31"}")
            try: pg.wait_for_function("window.__ready", timeout=15000)
            except Exception: log.append("ERROR not ready")
            res.append((i, Image.open(io.BytesIO(pg.screenshot())).convert("RGB"), log)); pg.close()
        b.close()
    return res

jobs = list(enumerate(queries)); n = min(2, len(jobs))
with ThreadPoolExecutor(n) as ex: done = sorted(sum(ex.map(run, [jobs[i::n] for i in range(n)]), []), key=lambda x: x[0])
for i, _, log in done: print(f"[{i}] {queries[i]}", *log, sep="\n    ")
cols = 1 if len(done) == 1 else 2; rows = -(-len(done) // cols); sheet = Image.new("RGB", (W * cols, H * rows))
for i, im, _ in done: sheet.paste(im, ((i % cols) * W, (i // cols) * H))
sheet.save(out)
