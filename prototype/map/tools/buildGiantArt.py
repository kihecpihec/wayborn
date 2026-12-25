"""Cuts the approved giant of Frontier into layers the app can move.

Run from anywhere: python3 prototype/map/tools/buildGiantArt.py
The drawing itself is design/places/frontier/giant/{stone,build_scenes,build_motion}.py; nothing is redrawn here. One drawn
pixel is 3 pt, saved at @3x, so phones show hard edges. For every giant (maribor, slovenia and the seven leagues):
  sky-<g>                 what stands behind him
  shoulders-<g>           from their upper edge down
  head-<g>[-metal]        his head for the first three, asleep and your result; frames: asleep, awake, looking up.
                          -gold, -silver, -bronze: with that metal on top
  duel-<g>                a league's head for two players; frames: asleep, awake, looking left, looking right
  left-<g>, right-<g>     one arm each, long enough to be raised
  end-<g>                 the strip where a picture fades into the screen's colour
and beams-warm, beams-cool, tree, crown, tower (all leagues asleep), tower-awake, slab-1 to -4 [-on], the tiles, pic-town,
pic-mountain, and the shell that breaks when you move up: cracks and shell-<league>. giantArt.generated.ts holds the sizes.
"""
import json, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
HOME = ROOT / "design/places/frontier/giant"
OUT = ROOT / "prototype/map/assets/places/giant"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(HOME)]
import pixel
# The design script draws its own review art while it runs: keep it to compare, in a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
(Path(_tmp.name) / "art").mkdir()
pixel.art_folder = lambda _script: _tmp.name + "/art/"
approved = {}
def keep(im, name, k): approved[name] = im.copy()
pixel.save = keep
script = HOME / "build_scenes.py"
space = {"__file__": str(script), "__name__": "giant"}
exec(compile(script.read_text(), script.name, "exec"), space)
import stone as S
KEY = "#ff00ff"
W = S.W
hx = S.hx
OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob("*.png"): old.unlink()

def put(im, name):
    im = im.resize((im.width * 9, im.height * 9), Image.NEAREST)
    if im.mode == "RGB":
        few = im.quantize(256, dither=Image.Dither.NONE)
        if few.convert("RGB").tobytes() == im.tobytes(): im = few
    im.save(OUT / f"{name}@3x.png", optimize=True)
def blank(): return Image.new("RGB", (W, S.H), hx(KEY))
def cut(im, box=None):
    """The drawing without the key colour around it, inside a fixed box."""
    a = np.asarray(im); m = (a != np.array(hx(KEY))).any(-1); a = np.where(m[..., None], a, 0)
    out = Image.fromarray(np.dstack([a, m * 255]).astype("uint8"), "RGBA")
    if not box: return out
    inside = np.zeros_like(m); inside[max(0, box[1]):box[3], max(0, box[0]):box[2]] = True
    assert not (m & ~inside).any(), (box, Image.fromarray(m).getbbox())
    return out.crop(box)
def sheet(frames):
    im = Image.new("RGBA", (sum(f.width for f in frames), frames[0].height), (0, 0, 0, 0)); x = 0
    for f in frames: im.paste(f, (x, 0)); x += f.width
    return im

METAL = {"gold": space["M1"], "silver": space["M2"], "bronze": space["M3"]}
TIER = space["TIER"]
GIANTS = {"maribor": space["MARI"], "slovenia": (space["alps"], space["ALPINE"], ("#ffffff", "#8fe9ff"), space["SNOW"], "#1d1c3c")}
# ---- where every piece lies, in drawn pixels: the same numbers as in the design scripts
HEAD = (33, -4, 97, 64)          # around a head of 56 x 60 at x 65: left, top above its forehead, right, bottom
DUEL = (36, -4, 94, 66)          # around a league's head of 50 x 62
ARM = (24, 9, 88)                # half the width of an arm, the fingers above its palm, and its length
def head(g, ramp, eyes, plants, green, cap, shut, up):
    """One head on nothing. The light of his eyes stays on the stone."""
    def draw(closed): S.size(186); return S.head_(blank(), 65, 40, 56, 60, ramp, 21, eyes, 0, green, 24, plants, up, cap, closed)
    im, still = np.asarray(draw(shut)).copy(), np.asarray(draw(True))
    im[(still == np.array(hx(KEY))).all(-1)] = hx(KEY)
    return cut(Image.fromarray(im), (HEAD[0], 40 + HEAD[1], HEAD[2], 40 + HEAD[3]))
def duel(ramp, eyes, look, shut=False):
    def draw(closed): S.size(158); return S.head_(blank(), 65, 50, 50, 62, ramp, 21, eyes, look, False, 26, shut=closed)
    im, still = np.asarray(draw(shut)).copy(), np.asarray(draw(True))
    im[(still == np.array(hx(KEY))).all(-1)] = hx(KEY)
    return cut(Image.fromarray(im), (DUEL[0], 50 + DUEL[1], DUEL[2], 50 + DUEL[3]))
def arm(cx, w, ramp, seed, flip, green, plants, bias):
    top = 40; S.size(top + ARM[2])
    return cut(S.hand(blank(), cx, top, w, ramp, seed, flip, green, plants, bias), (cx - ARM[0], top - ARM[1], cx + ARM[0], top + ARM[2]))
def shoulders(ramp, plants, green, rows):
    S.size(186); return cut(S.shoulders(blank(), ramp, 5, 186 - rows, green, plants), (0, 186 - rows - 2, W, 186))
def end(g, colour):
    S.size(186); im = np.asarray(cut(S.end(blank(), colour)))[-9:]; put(Image.fromarray(im, "RGBA"), "end-" + g)

for g, (bg, ramp, eyes, plants, floor) in GIANTS.items():
    S.size(186); im = bg()
    if g == "slovenia": space["snowfall"](im)
    put(im, "sky-" + g)
    put(shoulders(ramp, plants, True, 30), "shoulders-" + g)
    for metal, cap in (("", None), *METAL.items()):
        frames = [head(g, ramp, eyes, plants, True, cap, True, False), head(g, ramp, eyes, plants, True, cap, False, False), head(g, ramp, eyes, plants, True, cap, False, True)]
        put(sheet(frames), f"head-{g}" + (f"-{metal}" if metal else ""))
    put(arm(21 + 5, 32, METAL["silver"], 31, False, True, plants, .6), "left-" + g); put(arm(109 - 5, 32, METAL["bronze"], 47, True, True, plants, .6), "right-" + g); end(g, floor)
for g, (ramp, eyes, bg, floor) in TIER.items():
    S.size(158); put(S.forest(**bg), "sky-" + g); put(shoulders(ramp, S.G, False, 36), "shoulders-" + g)
    put(sheet([head(g, ramp, eyes, S.G, False, None, True, False), head(g, ramp, eyes, S.G, False, None, False, False), head(g, ramp, eyes, S.G, False, None, False, True)]), "head-" + g)
    put(sheet([duel(ramp, eyes, 0, True), duel(ramp, eyes, 0), duel(ramp, eyes, -2), duel(ramp, eyes, 2)]), "duel-" + g)
    put(arm(26, 34, ramp, 31, False, False, S.G, 0), "left-" + g); put(arm(104, 34, ramp, 47, True, False, S.G, 0), "right-" + g); end(g, floor)

# The light behind whoever leads: one colour, so it can lie over any sky.
S.size(186); d = np.sqrt((S.X - 65) ** 2 + (S.Y - 72) ** 2); a = (np.arctan2(S.Y - 72, S.X - 65) / np.pi * 9) % 1
left = np.where((a < .5) & (d < 96) & (S.DITH < (1.25 - d / 96) * 1.3), .87, 1.)
for q in np.linspace(.15, .95, 5): left = np.where(S.DITH < (1.05 - q - d / 48) * 2.6, left * .9, left)
for name, colour in (("warm", "#fff0b0"), ("cool", "#f4fbff")):
    im = np.zeros((186, W, 4), "uint8"); im[..., :3] = hx(colour); im[..., 3] = ((1 - left) * 255).round(); put(Image.fromarray(im, "RGBA"), "beams-" + name)

S.size(186); im = blank(); S.tree(im, 88, 104); put(cut(im, (80, 86, 98, 106)), "tree")
im = blank(); S.crown(im, 65, 36); put(cut(im, (60, 36, 70, 41)), "crown")

# All leagues: the tower asleep, and the same tower with every head awake and holding out a ledge. The app shows one of them.
def tower(awake):
    S.size(282); im = S.sky(W, 282, [(0, "#0d1330"), (.3, "#1b2a5c"), (.65, "#2c4376"), (1, "#456394")]); r = np.random.default_rng(4); draw = pixel.ImageDraw.Draw(im)
    for _ in range(40): draw.point((int(r.integers(0, W)), int(r.integers(0, 130))), fill=hx("#9db4e0"))
    im = S.mist(im, 205, 320, "#7f9fc8", 5, .18, 16)
    for i, t in reversed(list(enumerate(("legend", "master", "diamond", "platinum", "gold", "silver", "bronze")))):
        ramp, eyes = TIER[t][:2]; y = 38 + i * 32; im = S.small(im, 49, y, (40, 43, 42, 45, 44, 47, 50)[i], 32, ramp, 60 + i, eyes, not awake(t))
        if awake(t): im = S.rock(im, S.poly((1, y + 27), (27, y + 27), (27, y + 31), (5, y + 31)), ramp, 9, 9, seam=False, bias=.5)
    return im
assert tower(lambda t: t == "silver").tobytes() == approved["tower"].tobytes()
asleep = tower(lambda t: False); put(asleep, "tower")
six = Image.new("RGB", (78 * 7, 34))
for i, t in enumerate(("legend", "master", "diamond", "platinum", "gold", "silver", "bronze")):
    y = 38 + i * 32; one = tower(lambda x: x == t); box = (0, y, 78, y + 34); six.paste(one.crop(box), (78 * i, 0))
    back = asleep.copy(); back.paste(one.crop(box), box[:2]); assert np.abs(np.asarray(back).astype(int) - np.asarray(one)).max() < 40, t
put(six, "tower-awake")

for name in [f"slab-{i}{on}" for i in range(1, 5) for on in ("", "-on")] + ["tile-rule", "tile-round", "tile-next", "tile-now", "tile-1", "tile-2", "tile-3", "pic-town", "pic-mountain"]:
    im = Image.open(f"{_tmp.name}/art/{name}.png"); put(im.resize((im.width // 6, im.height // 6), Image.NEAREST), name)

# ---- the shell. Shards of stone, each with its own moment, push and weight, as in build_motion.promoted().
S.size(158); rnd = np.random.default_rng(11)
def giant(ramp, eyes, shut): return S.head_(S.shoulders(blank(), ramp, 5, 144, False), 65, 96, 56, 60, ramp, 21, eyes, 0, False, 24, S.G, True, None, shut)
m = (np.asarray(giant(*TIER["silver"][:2], True)) != np.array(hx(KEY))).any(-1); ys, xs = np.where(m); q = []
for k in rnd.permutation(len(xs)):
    if all((xs[k] - a) ** 2 + (ys[k] - b) ** 2 >= 81 for a, b in q): q.append((xs[k], ys[k]))
px, py = np.array(q).T; n = len(q); own = np.argmin((S.X[..., None] - px) ** 2 + (S.Y[..., None] - py) ** 2, -1)
edge = m & ((own != S.shift(own, 1, 0)) | (own != S.shift(own, 0, 1))); lit = S.shift(edge, 1, 1) & m & ~edge
far = np.sqrt((S.X - 65) ** 2 + (S.Y - 112) ** 2) * (1 + .25 * np.sin(S.X * .7) * np.cos(S.Y * .5))
TOP = 94
def lines(mask, colour):
    im = np.zeros((158 - TOP, W, 4), "uint8"); im[mask[TOP:]] = hx(colour) + (255,); return Image.fromarray(im, "RGBA")
stages = [lines(edge & (far < r), S.INK) for r in (14, 32, 62, 400)] + [lines(edge, "#ffe07a")]
high = Image.new("RGBA", (W, (158 - TOP) * len(stages)))
for i, f in enumerate(stages): high.paste(f, (0, i * (158 - TOP)))
put(high, "cracks")
boxes = []
for j in range(n):
    yy, xx = np.where(m & (own == j)); boxes.append((int(xx.min()), int(yy.min()), int(xx.max() - xx.min() + 1), int(yy.max() - yy.min() + 1)))
# Packed on shelves of the picture's own width, tallest first.
spot, x, y, high_ = {}, 0, 0, 0
for j in sorted(range(n), key=lambda j: -boxes[j][3]):
    if x + boxes[j][2] > W: x, y, high_ = 0, y + high_, 0
    spot[j] = (x, y); x += boxes[j][2]; high_ = max(high_, boxes[j][3])
size = (W, y + high_)
for t in list(TIER)[:-1]:
    shell = np.asarray(giant(*TIER[t][:2], True)).copy(); shell[edge] = hx(S.INK); shell[lit] = np.minimum(255, shell[lit].astype(int) + 34); atlas = np.zeros((size[1], W, 4), "uint8")
    for j, (bx, by, w, h) in enumerate(boxes):
        ax, ay = spot[j]; mine = (m & (own == j))[by:by + h, bx:bx + w]; atlas[ay:ay + h, ax:ax + w][mine] = np.dstack([shell, np.full(m.shape, 255)])[by:by + h, bx:bx + w][mine]
    put(Image.fromarray(atlas, "RGBA"), "shell-" + t)
when = np.sqrt((px - 65.) ** 2 + (py - 108.) ** 2) / 7.5 + rnd.uniform(0, 4, n); vx = (px - 65) * .045 + rnd.uniform(-.7, .7, n); vy = rnd.uniform(-2.6, -.6, n)
shards = [[*boxes[j], *spot[j], round(float(when[j]), 1), round(float(vx[j]), 2), round(float(vy[j]), 2)] for j in range(n)]
(ROOT / "prototype/map/src/scoreboard/giantArt.generated.ts").write_text("// Made by tools/buildGiantArt.py. Sizes and places in drawn pixels of 3 pt.\n"
    f"export const SHELL = {{ top: {TOP}, stages: {len(stages)}, atlas: {{ width: {size[0]}, height: {size[1]} }} }} as const;\n"
    "/** Each shard of the shell that breaks: its place and size, its place in the atlas, when it comes off, and its push. */\n"
    "export const SHARDS: readonly (readonly [number, number, number, number, number, number, number, number, number])[] = [\n" + "".join(f"  {json.dumps(s)},\n" for s in shards) + "];\n")

# ---- put together again, the pieces are the approved pictures
def load(name): im = Image.open(OUT / f"{name}@3x.png").convert("RGBA"); return im.resize((im.width // 9, im.height // 9), Image.NEAREST)
def compose(g, rows, parts, floor=True):
    im = load("sky-" + g).crop((0, 0, W, rows))
    for name, x, y, frame, width in parts:
        p = load(name)
        if width: p = p.crop((frame * width, 0, (frame + 1) * width, p.height))
        layer = Image.new("RGBA", im.size); layer.paste(p, (x, y)); im = Image.alpha_composite(im, layer)
    if floor: layer = Image.new("RGBA", im.size); layer.paste(load("end-" + g), (0, rows - 9)); im = Image.alpha_composite(im, layer)
    return im.convert("RGB")
HW, DW = HEAD[2] - HEAD[0], DUEL[2] - DUEL[0]
def near(a, b, what, share):
    d = np.abs(np.asarray(a).astype(int) - np.asarray(b.convert("RGB")).astype(int)).max(-1); print(f"{what}: {(d > 40).mean():.1%} of the pixels differ"); assert (d > 40).mean() < share, what
def hands(g, l, r): return [("left-" + g, 21 - ARM[0], l - ARM[1], 0, 0), ("right-" + g, 109 - ARM[0], r - ARM[1], 0, 0)]
top3 = lambda g: [("beams-warm", 0, 0, 0, 0), ("shoulders-" + g, 0, 154, 0, 0), (f"head-{g}-gold", HEAD[0], 102 + HEAD[1], 2, HW)] + ([("tree", 80, 86, 0, 0)] if g == "maribor" else []) + hands(g, 136, 143) + [("crown", 60, 36, 0, 0)]
for g in GIANTS: near(compose(g, 186, top3(g)), approved[g], g, .16)
for t in TIER:
    l, r = 126, 112
    near(compose(t, 158, [("shoulders-" + t, 0, 120, 0, 0), ("duel-" + t, DUEL[0], 50 + DUEL[1], 3, DW), ("left-" + t, 22 - ARM[0], l - ARM[1], 0, 0), ("right-" + t, 108 - ARM[0], r - ARM[1], 0, 0)]), approved[t + "-behind"], t, .16)
if "--look" in sys.argv:
    look = Path(sys.argv[sys.argv.index("--look") + 1]); look.mkdir(exist_ok=True)
    for g in ("maribor", "slovenia"):
        a, b = compose(g, 186, top3(g)), approved[g].convert("RGB"); both = Image.new("RGB", (W * 2 + 4, 186)); both.paste(b, (0, 0)); both.paste(a, (W + 4, 0)); both.resize((both.width * 4, both.height * 4), Image.NEAREST).save(look / f"{g}.png")
    a, b = compose("silver", 158, [("shoulders-silver", 0, 120, 0, 0), ("duel-silver", DUEL[0], 50 + DUEL[1], 3, DW), ("left-silver", -2, 117, 0, 0), ("right-silver", 84, 103, 0, 0)]), approved["silver-behind"].convert("RGB")
    both = Image.new("RGB", (W * 2 + 4, 158)); both.paste(b, (0, 0)); both.paste(a, (W + 4, 0)); both.resize((both.width * 4, both.height * 4), Image.NEAREST).save(look / "silver.png")
print(n, "shards,", sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB in", len(list(OUT.iterdir())), "files")
