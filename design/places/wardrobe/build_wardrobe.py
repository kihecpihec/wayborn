# Builds the wardrobe mockups: mockups.html, where every phone works, and one review sheet per topic.
# Run: ESBUILD=<path to esbuild> python3 design/places/wardrobe/build_wardrobe.py. Needs Playwright's headless Chromium for the sheets.
# The characters are drawn by the app's own code (source/entry.ts), bundled into the page.
import base64, glob, json, os, re, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageFont

HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]; APP = ROOT / "prototype/map/assets"; TMP = Path(tempfile.mkdtemp())
data = lambda p, kind="image/png": f"data:{kind};base64," + base64.b64encode(Path(p).read_bytes()).decode()
subprocess.run([sys.executable, HERE / "build_art.py"], check=True, capture_output=True)
subprocess.run([os.environ.get("ESBUILD", "esbuild"), HERE / "source/entry.ts", "--bundle", "--format=iife", "--global-name=WB", "--minify", f"--outfile={TMP}/wb.js", "--log-level=error", '--tsconfig-raw={}'], check=True)

app = (HERE / "source/app.js").read_text().replace("/*COLLECTION*/", (HERE / "source/collection.js").read_text()); places = APP / "places"
art = {p.stem: p for p in (HERE / "art").glob("*.png")}
art |= {"check-big": HERE.parent / "map/open-art/check-big.png", "coin": APP / "ui/coin.png", "walk": ROOT / "design/assets/activity-icons/walk.png", "tent": places / "profile/tent-close@2x.png", "mirror": places / "profile/mirror-close@2x.png",
        "shelf": places / "profile/shelf@3x.png", "petbig": ROOT / "design/pets/art/unicorn-big.png", "petface": ROOT / "design/pets/art/unicorn-face.png", "stall": places / "shop/stall@3x.png", "bubble": places / "shop/bubble@3x.png",
        "trader": places / "shop/trader-talk@3x.png", "trader-happy": places / "shop/trader-happy@3x.png", "ground": places / "flag/ground@2x.png", "cells": places / "flag/cells@3x.png", "edges": places / "flag/edges@3x.png"}
art |= {f"camp:{n}": places / f"activity/camp-{n}@3x.png" for n in ("sunward", "beacon", "bloom", "harvest", "hollow", "frost")}
art |= {f"view:{n}": places / f"profile/view-{n}@3x.png" for n in ("sunward", "beacon", "bloom", "harvest", "hollow", "frost")}
art |= {f"sym:{p.stem}": p for p in (APP / "progression/symbols").glob("*.png")} | {p.stem: p for p in (APP / "clothes/motion").glob("*.png")}
for name in re.findall(r'it\("(\w+)", "(?:head|outfit|pants|shoes|pack)"', app):
    if name != "none" and not name.startswith("s1_"): art[f"item:{name}"] = next(p for p in (APP / f"{d}/{name}.png" for d in ("ui/items", "clothes/items", "progression/items")) if p.exists())
art |= {k: places / f"profile/{k}@3x.png" for k in ("cabinet", "honors-shelf", "notebook", "notebook-page", "notebook-more", "notebook-end")} | {f"{k}:{p.stem[len(k) + 1:].removesuffix('@3x')}": p for k in ("trophy", "spot-shadow") for p in (places / "profile").glob(f"{k}-*.png")}
art |= {"lantern": APP / "clothes/lantern/18.png", "frame:loopkeeper": APP / "progression/frames/loopkeeper.png", "run": ROOT / "design/assets/activity-icons/run.png", "cycle": ROOT / "design/assets/activity-icons/cycle.png"}
art |= {"heron": APP / "guilds/emblem-heron.png", "silver": APP / "leagues/player-silver.png"}
fonts = APP / "fonts"
css = "".join(f"@font-face{{font-family:{f};font-weight:{w};src:url({data(fonts / n, 'font/ttf')})}}" for f, w, n in (("J", 400, "Jersey20-Regular.ttf"), ("S", 500, "Signika-Medium.ttf"), ("S", 600, "Signika-SemiBold.ttf"), ("S", 700, "Signika-Bold.ttf")))
page = (HERE / "source/page.html").read_text()
# Where the drawing starts in each icon, as parts of its width: left, top, right, bottom. So clothes hang from the bar itself.
drawn = {}
for name, path in art.items():
    if name.startswith("item:"): im = Image.open(path).convert("RGBA"); drawn[name[5:]] = [v / im.width for v in im.getbbox()]
# How wide each letter of a name is, as a part of the letter size.
jersey = ImageFont.truetype(str(fonts / "Jersey20-Regular.ttf"), 1000); wide = {c: jersey.getlength(c) / 1000 for c in map(chr, range(33, 127))}
for mark, text in (("/*CSS*/", css + (HERE / "source/style.css").read_text()), ("/*WB*/", (TMP / "wb.js").read_text()), ("/*ART*/", json.dumps({k: data(v) for k, v in art.items()})), ("/*DRAWN*/", json.dumps(drawn)), ("/*WIDE*/", json.dumps(wide)), ("/*APP*/", app)): page = page.replace(mark, text, 1)
out = HERE / "mockups.html"; out.write_text(page); print(out, f"{len(page) / 1e6:.1f} MB")

shell = sorted(glob.glob(str(Path.home() / ".cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell")))[-1]
def sheet(found):
    name, body = found; count = len(re.findall(r'^    \["', body, re.M)); raw = TMP / f"{name}.png"
    subprocess.run([shell, "--no-sandbox", "--hide-scrollbars", f"--user-data-dir={TMP}/{name}", "--force-device-scale-factor=2", f"--window-size={88 + count * 434 - 44},1140", "--virtual-time-budget=4000", f"--screenshot={raw}", f"file://{out}?sheet={name}"], check=True, capture_output=True)
    Image.open(raw).convert("RGB").save(HERE / f"review/{name}.png", optimize=True); return f"{name} {count}"
with ThreadPoolExecutor(2) as pool: print(*pool.map(sheet, re.findall(r'^  "(\d-[\w-]+)": \{(.*?)\] \},$', app, re.M | re.S)), sep="\n")
