"""Cuts the approved Frontier scenery into pieces the app can combine.

Run from anywhere: python3 prototype/map/tools/buildFrontierArt.py
The drawing itself is design/places/frontier/build_frontier.py; nothing is redrawn here. One drawn pixel is 3 pt in the camps,
the league mountain and the standards, and 4 pt elsewhere, saved at @3x, so phones show hard edges.
  podium-<look>                   local, national, dawn; mist, clouds and storm without their weather
  mist, clouds, snow              that weather alone, on transparent ground, so it can drift. Mist and clouds are followed by
                                  their mirror image, so they go around without a seam
  peak, peak-night                the peak for one result, without its flag; flag: the pole and the cloth, side by side
  peak-plain, peak-dusk           the peak without a flag
  camps-<look>[-top|-bottom]      the league ledge at night (players) and sunset (guilds); nothing above Legend or below Bronze
  ladder                          all seven leagues, no ledge marked
  trailhead[-low|-sign|-away]     the foot of the mountain
  standard-<emblem>, shadow       a guild's standard, and the shadow under a player
"""
import sys, tempfile
from pathlib import Path
from PIL import Image, ImageOps
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/frontier"
ART = ROOT / "design/places/frontier/art"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/frontier")]
import pixel
# The design script draws its own review art while it runs: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
(Path(_tmp.name) / "art").mkdir()
drawn = {}
pixel.art_folder = lambda _script: _tmp.name + "/"
def keep(im, name, k): drawn[name] = im.copy()
pixel.save = keep
script = ROOT / "design/places/frontier/build_frontier.py"
source = script.read_text()
space = {"__file__": str(script)}
exec(compile(source, script.name, "exec"), space)
space["save"] = keep

OUT.mkdir(parents=True, exist_ok=True)
def put(im, name, pt):
    im = im.resize((im.width * pt * 3, im.height * pt * 3), Image.NEAREST)
    if im.mode == "RGB":
        few = im.quantize(256, dither=Image.Dither.NONE)
        if few.convert("RGB").tobytes() == im.tobytes(): im = few
    im.save(OUT / f"{name}@3x.png", optimize=True)
def approved(name, k):
    im = Image.open(ART / f"{name}.png"); return im.resize((im.width // k, im.height // k), Image.NEAREST)
def off(a, b):
    """How far two drawings are apart at most, per colour channel."""
    a, b = a.convert("RGB"), b.convert("RGB"); assert a.size == b.size
    return max(abs(p - q) for x, y in zip(a.getdata(), b.getdata()) for p, q in zip(x, y))
def same(a, b, what, by=0): assert off(a, b) <= by, (what, off(a, b))
def draw(kind, *a, **kw):
    space[kind]("x", *a, **kw); return drawn["x"].copy()
def cut(a, b, box):
    """What `a` has and `b` has not, inside a fixed box."""
    a, b = a.convert("RGB"), b.convert("RGB"); im = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0))
    for y in range(a.height):
        for x in range(a.width):
            if a.getpixel((x, y)) == b.getpixel((x, y)): continue
            assert box[0] <= x < box[2] and box[1] <= y < box[3], (x, y, box)
            im.putpixel((x - box[0], y - box[1]), a.getpixel((x, y)) + (255,))
    return im

for name in ("podium-local", "podium-national", "podium-dawn", "peak-plain", "peak-dusk", "trailhead", "trailhead-low", "trailhead-sign", "trailhead-away"):
    same(drawn[name], approved(name, 8), name); put(drawn[name], name, 4)

# Weather: the same call without the weather, and the weather on nothing.
bank = space["bank"]
def weather(look, kind):
    banks = []
    space["bank"] = lambda im, *a: banks.append(a)
    bare = draw("podium", look, kind); space["bank"] = bank
    layer = Image.new("RGBA", bare.size, (0, 0, 0, 0))
    for y0, h, seed, c, light, alpha in banks:
        # bank() mixes colours, so its shape comes from drawing it solid, and its strength becomes the layer's alpha.
        solid = Image.new("RGB", bare.size, (1, 2, 3)); bank(solid, y0, h, seed, c, light, 1.0)
        one = Image.new("RGBA", bare.size, (0, 0, 0, 0))
        one.putdata([p + (round(255 * alpha),) if p != (1, 2, 3) else (0, 0, 0, 0) for p in solid.getdata()])
        layer = Image.alpha_composite(layer, one)
    return bare, layer
TOP, BOTTOM = 74, 144
for name, look, kind in (("mist", "sunset", "mist"), ("clouds", "dusk", "clouds")):
    bare, layer = weather(look, kind)
    same(Image.alpha_composite(bare.convert("RGBA"), layer), approved("podium-" + name, 8), name, 2)
    assert layer.getbbox()[1] >= TOP and layer.getbbox()[3] <= BOTTOM, layer.getbbox()
    layer = layer.crop((0, TOP, layer.width, BOTTOM)); both = Image.new("RGBA", (layer.width * 2, layer.height))
    both.paste(layer, (0, 0)); both.paste(ImageOps.mirror(layer), (layer.width, 0))
    put(bare, "podium-" + name, 4); put(both, name, 4)
text = "def podium(" + source.split("def podium(")[1].split("\npodium(")[0]
assert text.count("range(120)") == 1
quiet = dict(space); exec(compile(text.replace("range(120)", "range(0)"), "podium", "exec"), quiet)
quiet["podium"]("x", "storm", "snow"); bare = drawn["x"].copy()
put(bare, "podium-storm", 4); put(cut(approved("podium-storm", 8), bare, (0, 62, 98, 134)), "snow", 4)

# One flag for both peaks: the pole stands, the cloth opens beside it.
flag = space["flag"]; FLAG = (65, 66, 77, 86); flags = []
for name, look in (("peak", "sunset"), ("peak-night", "night")):
    space["flag"] = lambda *a: None; bare = draw("peak", look); space["flag"] = flag
    put(bare, name, 4); flags.append(cut(approved(name, 8), bare, FLAG))
assert flags[0].tobytes() == flags[1].tobytes()
pole = Image.new("RGBA", flags[0].size, (0, 0, 0, 0)); pole.paste(flags[0].crop((0, 0, 2, 20)), (0, 0))
cloth = flags[0].copy(); cloth.paste((0, 0, 0, 0), (0, 0, 2, 20))
sheet = Image.new("RGBA", (24, 20), (0, 0, 0, 0)); sheet.paste(pole, (0, 0)); sheet.paste(cloth, (12, 0)); put(sheet, "flag", 4)

for name, look, art in (("camps-night", "night", "camps"), ("camps-sunset", "sunset", "camps-guild")):
    both = draw("camps", look); same(both, approved(art, 6), name); put(both, name, 3)
    put(draw("camps", look, up=False), name + "-top", 3); put(draw("camps", look, down=False), name + "-bottom", 3)

# The app colours your ledge: two rows of its edge, exactly as wide as the ledge.
space["ladder"]("x", None); bare = drawn["x"].copy(); put(bare, "ladder", 3)
for name, at in (("ladder-player", 5), ("ladder-guild", 4)):
    want = approved(name, 6); x0, x1 = space["LEDGES"][at]; top = 76 + 27 * at; mine = bare.copy()
    mine.paste(want.getpixel((x0, top)), (x0, top, x1 + 1, top + 2)); same(mine, want, name)
print("ledges, first and last column:", space["LEDGES"])

EMBLEMS = ("heron", "mossgate", "northgate", "ember", "starfall", "riverbend")
space["O"] = _tmp.name + "/art/"
for n in EMBLEMS:
    space["standard"](n); im = Image.open(space["O"] + f"standard-{n}.png").convert("RGBA").resize((22, 34), Image.NEAREST)
    if (ART / f"standard-{n}.png").exists(): assert im.tobytes() == approved(f"standard-{n}", 6).convert("RGBA").tobytes(), n
    put(im, f"standard-{n}", 3)
put(Image.open(ROOT / "design/places/guild/art/shadow.png").convert("RGBA").resize((21, 5), Image.NEAREST), "shadow", 4)
print(sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB in", len(list(OUT.iterdir())), "files")
