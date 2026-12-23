"""Cuts the approved Places scenery and papers into pieces the app can stretch.

Run from anywhere: python3 prototype/map/tools/buildPlaceArt.py
The drawing itself is design/places/goals/build_goals.py; nothing is redrawn here. One drawn pixel is 3 pt (4 pt in the
cave and on the trail), saved at @3x, so phones show hard edges.
  board-*   the sky and village stay behind; roof, planks (repeat downward) and ground scroll with the notes
  paper-*   a long top and bottom edge per paper; the app fills the middle, so a paper fits any width and text size
  arm-*     the signpost arm as point, middle and end
"""
import sys, tempfile
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/goals"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/goals")]
import pixel
# The design script draws its own review art while it is imported: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
pixel.art_folder = lambda _script: _tmp.name + "/"
drawn = {}
pixel.save = lambda im, name, k: drawn.__setitem__(name, im.copy())
import build_goals as g

OUT.mkdir(parents=True, exist_ok=True)
CLEAR = (0, 0, 0, 0)

def put(im, name, pt=3):
    im.resize((im.width * pt * 3, im.height * pt * 3), Image.NEAREST).save(OUT / f"{name}@3x.png", optimize=True)

# ---- the notice board
H = 282
back = g.sky(g.W, H, [(0, "#24638f"), (.12, "#3f86b8"), (.24, "#8fc4d8"), (.34, "#ffe3b0"), (1, "#ffe3b0")])
g.village(back, 56); g.hills(back, g.ridge(g.W, 86, 4, 6), "#4f8a55", "#8cc06a")
put(back.crop((0, 0, g.W, 100)), "board-back")
front = Image.new("RGBA", (g.W, 420), CLEAR)
g.frame(front, 72, 400); g.roof(front, 56)
put(front.crop((0, 55, g.W, 86)), "board-roof")          # 31 rows, the first is the ridge line
put(front.crop((0, 86, g.W, 86 + 104)), "board-planks")  # eight planks of 13 rows
end = 100
low = Image.new("RGBA", (g.W, 170), CLEAR)
g.grass(low, end + 5)
for x in (6, 117):
    g.ell(low, x + 3, end + 10, 8, 2, "#234636"); d = g.ImageDraw.Draw(low); b = end + 10
    d.rectangle((x - 1, 64, x + 7, b), fill=g.hx(g.INK)); d.rectangle((x, 64, x + 6, b - 1), fill=g.hx("#7a4a30"))
    d.rectangle((x, 64, x + 1, b - 1), fill=g.hx("#b57a48")); d.rectangle((x + 5, 64, x + 6, b - 1), fill=g.hx("#54303a"))
g.frame(low, 20, end)
put(low.crop((0, end - 4, g.W, 156)), "board-ground")    # 60 rows, the first is the frame's lower beam

for name, pt in (("wood", 3), ("crossroads", 3), ("trail", 4), ("cave", 4)): put(drawn[name], name, pt)

# ---- papers: 160 pixels wide edges, more than any phone needs
EDGE = 160
def edges(name, kind, seed, torn=False, curl=True):
    c, sh, ed = (g.hx(x) + (255,) for x in g.P[kind]); r = g.np.random.default_rng(seed); S = (40, 18, 22, 120)
    rows = 6 if torn else 1
    top = Image.new("RGBA", (EDGE, rows), c)
    for x in range(EDGE):
        if torn:
            t = int(2 + 2 * g.np.sin(x * .9) + r.integers(0, 2))
            for i in range(t): top.putpixel((x, i), CLEAR)
            top.putpixel((x, t), sh)
        elif r.random() < .10: top.putpixel((x, 0), CLEAR)
    put(top, f"paper-{name}-top")
    low = Image.new("RGBA", (EDGE, 5), c); d = g.ImageDraw.Draw(low)
    d.line((0, 4, EDGE - 1, 4), fill=ed); d.line((EDGE - 1, 0, EDGE - 1, 4), fill=sh); d.line((0, 3, EDGE - 2, 3), fill=sh)
    for x in range(EDGE):
        if r.random() < .10: low.putpixel((x, 4), S)
    if curl:
        for i in range(5):
            for j in range(5 - i): low.putpixel((EDGE - 1 - j, 4 - i), CLEAR if i + j < 4 else ed)
    put(low, f"paper-{name}-bottom")
for name, kind, seed in (("ready", "ready", 2), ("distance", "distance", 3), ("places", "places", 7), ("loop", "loop", 4),
                         ("days", "days", 5), ("pinned", "pinned", 6), ("closed", "closed", 24), ("plain", "plain", 9)):
    edges(name, kind, seed)
edges("stub", "plain", 12, torn=True, curl=False)
Image.open(ROOT / "design/places/goals/art/pin.png").resize((8, 8), Image.NEAREST).resize((72, 72), Image.NEAREST).save(OUT / "pin@3x.png", optimize=True)

# ---- the signpost arm, pointing left; the app mirrors it for the arm that points right
arm = Image.open(ROOT / "design/places/goals/art/arm-left.png").convert("RGBA"); arm = arm.resize((arm.width // 6, arm.height // 6), Image.NEAREST)
put(arm.crop((0, 0, 11, 41)), "arm-point"); put(arm.crop((112, 0, 114, 41)), "arm-end")
grain = arm.crop((14, 0, 98, 41)); mid = Image.new("RGBA", (EDGE, 41))
for x in range(0, EDGE, grain.width): mid.paste(grain, (x, 0))
put(mid, "arm-middle")
print(sorted(p.name for p in OUT.iterdir()))
