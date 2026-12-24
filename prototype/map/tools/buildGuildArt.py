"""Cuts the approved Guild scenery into pieces the app can combine.

Run from anywhere: python3 prototype/map/tools/buildGuildArt.py
The drawing itself is design/places/guild/build_guild.py; nothing is redrawn here. One drawn pixel is 3 pt inside the hall
(hall, table, shadow) and 4 pt outside it, saved at @3x, so phones show hard edges.
  hall-<emblem>, hall-dark        the hall with a blank wall map: the app draws the guild's revealed ground on it
  street, street-night            the street without houses
  houses, houses-night            every emblem's house (columns) in each of the four places on the street (rows)
  street-fog, street-plot         guilds out of reach, and an empty plot
  door-<emblem>, door-open-<emblem>, letter   a guild's door, closed and open, and the letter pinned to it
  table, table-quill              the map table with a blank map, and with the quill waiting beside the ink
  workshop-<emblem>               the banner on its frame
"""
import sys, tempfile
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/guild"
ART = ROOT / "design/places/guild/art"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/guild")]
import pixel
# The design script draws its own review art while it runs: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
(Path(_tmp.name) / "art").mkdir()
drawn = {}
pixel.art_folder = lambda _script: _tmp.name + "/"
def keep(im, name, k): drawn[name] = im.copy()
pixel.save = keep
script = ROOT / "design/places/guild/build_guild.py"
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
def same(a, b, what): assert a.convert("RGB").tobytes() == b.convert("RGB").tobytes(), what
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

EMBLEMS = ("heron", "mossgate", "northgate", "ember", "starfall", "riverbend")
for n in EMBLEMS:
    put(draw("hall", n, ground=False), f"hall-{n}", 3); put(draw("workshop", n), f"workshop-{n}", 4)
    put(draw("door", n), f"door-{n}", 4); put(draw("door", n, "open"), f"door-open-{n}", 4)
same(draw("hall", "starfall", ground=False), approved("hall-new", 6), "hall")
put(approved("hall-dark", 6), "hall-dark", 3)
put(Image.open(ART / "shadow.png").convert("RGBA").resize((21, 5), Image.NEAREST), "shadow", 3)

# The letter is pinned to every door the same way, light included.
LETTER = (44, 60, 54, 68)
letters = [cut(draw("door", n, "letter"), draw("door", n), LETTER) for n in EMBLEMS]
assert len({im.tobytes() for im in letters}) == 1; put(letters[0], "letter", 4); print("letter at", LETTER)

# One house at a time over an empty street. A house may match the sky behind it, so the whole street is checked after.
SLOTS = ((0, 31), (25, 36), (49, 30), (74, 37)); CELL = (30, 64); TOP = 24
for name, night in (("street", False), ("street-night", True)):
    bare = draw("street", (), night=night); put(bare, name, 4)
    sheet = Image.new("RGBA", (CELL[0] * len(EMBLEMS), CELL[1] * len(SLOTS)), (0, 0, 0, 0)); pieces = {}
    for i, (x, _) in enumerate(SLOTS):
        for j, n in enumerate(EMBLEMS):
            piece = cut(draw("street", (None,) * 0 + tuple("" for _ in range(i)) + (n,), night=night), bare, (x - 3, TOP, x - 3 + CELL[0], TOP + CELL[1]))
            pieces[i, n] = piece; sheet.paste(piece, (j * CELL[0], i * CELL[1]))
    put(sheet, name.replace("street", "houses"), 4)
    made = bare.convert("RGB")
    for i, n in enumerate(space["F4"]): made.paste(pieces[i, n], (SLOTS[i][0] - 3, TOP), pieces[i, n])
    want = approved(name, 8).convert("RGB")
    print(name, "differs in", sum(p != q for p, q in zip(made.getdata(), want.getdata())), "pixels")
for name in ("street-fog", "street-plot"): put(approved(name, 8), name, 4)

# The table without its ground: the same call with an empty shape instead of no map to show.
plain = dict(space); plain["save"] = keep
exec(compile("def table(" + source.split("def table(")[1].split("\ntable(")[0].replace("ground and GROUND", "()"), "table", "exec"), plain)
plain["table"]("x", "heron"); put(drawn["x"], "table", 3); put(approved("table-blank", 6), "table-quill", 3)
print({n: space["GUILDS"][n][:3] for n in EMBLEMS})
print(sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB in", len(list(OUT.iterdir())), "files")
