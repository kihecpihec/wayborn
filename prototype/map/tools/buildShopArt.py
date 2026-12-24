"""Cuts the approved Shop scenery into pieces the app can combine.

Run from anywhere: python3 prototype/map/tools/buildShopArt.py
The drawing itself is design/places/shop/build_shop.py; nothing is redrawn here. One drawn pixel is 4 pt, saved at @3x, so
phones show hard edges.
  stall, stall-opening, stall-closed   the whole scene
  shutter                              the lit shutter alone, all the way down, so it can roll up
  valance                              the lower edge of the awning, which hangs in front of the shutter
  till, till-empty                     the counter up close with the coin box
  trader-<face>, trader-blink          the old trader; the blink is the closed eyes of his happy face, to lay over the others
  bubble, bubble-3                     his speech bubble for two lines, and drawn five pixels taller for three
"""
import sys, tempfile
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/shop"
ART = ROOT / "design/places/shop/art"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/shop")]
import pixel
# The design script draws its own review art while it runs: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
(Path(_tmp.name) / "art").mkdir()
pixel.art_folder = lambda _script: _tmp.name + "/art/"
drawn = {}
def keep(im, name, k): drawn[name] = im.copy()
pixel.save = keep
script = ROOT / "design/places/shop/build_shop.py"
# It also makes sure its own art folder is there, which it is.
space = {"__file__": str(script)}
exec(compile(script.read_text(), script.name, "exec"), space)
space["save"] = keep

OUT.mkdir(parents=True, exist_ok=True)
def put(im, name):
    im = im.resize((im.width * 12, im.height * 12), Image.NEAREST)
    if im.mode == "RGB":
        few = im.quantize(256, dither=Image.Dither.NONE)
        if few.convert("RGB").tobytes() == im.tobytes(): im = few
    im.save(OUT / f"{name}@3x.png", optimize=True)
def small(path): im = Image.open(path); return im.resize((im.width // 8, im.height // 8), Image.NEAREST)
def approved(name): return small(ART / f"{name}.png")
def same(a, b, what): assert a.convert("RGBA").tobytes() == b.convert("RGBA").tobytes(), what

for name in ("stall", "stall-opening", "stall-closed", "till", "till-empty"):
    same(drawn[name], approved(name), name); put(drawn[name], name)

# The shutter between the posts, without its rounded shade under the awning.
AW, LEFT, RIGHT, TOP = space["AW"], 7, 90, space["AW"] + 10
space["shut"]("x", 122, True); down = drawn["x"].convert("RGB")
same(down.crop((LEFT, TOP + 4, RIGHT + 1, 80)), drawn["stall-opening"].crop((LEFT, TOP + 4, RIGHT + 1, 80)), "shutter")
# Under the awning's edge the slats go on: six rows make one slat.
shutter = Image.new("RGB", (RIGHT - LEFT + 1, 122 + 3 - TOP + 1))
for y in range(shutter.height):
    row = TOP + y if TOP + y > AW + 14 else TOP + y + 6
    shutter.paste(down.crop((LEFT, row, RIGHT + 1, row + 1)), (0, y))
put(shutter, "shutter")
# What hangs lower than the shutter's top: the awning drawn on nothing.
bare = Image.new("RGB", (space["W"], space["H"]), (1, 2, 3)); space["awning"](bare)
valance = Image.new("RGBA", (space["W"], 5), (0, 0, 0, 0))
for y in range(valance.height):
    for x in range(valance.width):
        c = bare.getpixel((x, TOP + y))
        if c != (1, 2, 3): valance.putpixel((x, y), c + (255,)); assert drawn["stall"].getpixel((x, TOP + y)) == c, (x, y)
assert all(bare.getpixel((x, TOP + valance.height)) == (1, 2, 3) for x in range(bare.width))
put(valance, "valance")

tmp = Path(_tmp.name) / "art"
faces = {m: small(tmp / f"trader-{m}.png").convert("RGBA") for m in ("calm", "talk", "happy", "worried")}
for mood, im in faces.items():
    same(im, approved(f"trader-{mood}"), mood); put(im, f"trader-{mood}")
EYES = (4, 13, 15, 15)
blink = faces["happy"].crop(EYES)
for mood in ("calm", "talk", "worried"): assert faces[mood].crop(EYES).tobytes() == faces["calm"].crop(EYES).tobytes(), mood
put(blink, "trader-blink")

same(small(tmp / "bubble.png"), approved("bubble"), "bubble"); put(small(tmp / "bubble.png").convert("RGBA"), "bubble")
space["bubble"]("bubble-3", 37, 22, 9); put(small(tmp / "bubble-3.png").convert("RGBA"), "bubble-3")
print("shutter", shutter.size, "from row", TOP, "| valance", valance.size, "| blink", blink.size, "at", EYES[:2])
print(sum(f.stat().st_size for f in OUT.iterdir()) // 1024, "KB in", len(list(OUT.iterdir())), "files")
