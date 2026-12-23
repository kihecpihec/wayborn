"""Cuts the approved Profile scenery into pieces the app can move and combine.

Run from anywhere: python3 prototype/map/tools/buildProfileArt.py
The drawing itself is design/places/profile/build_profile.py; nothing is redrawn here. One drawn pixel is 4 pt (3 pt for
the notebook, 5 pt for the meadow), saved at @3x, so phones show hard edges. The camps are in assets/places/activity.
  shelf, trail, lantern-dim       laid over any camp: the honor shelf, the pet's trail and the lantern a little darker
  flag-<backdrop>                 the second frame of the flag, over the sky of its own backdrop
  road-start, road-gold, road-grey  the reward road before the first step and one pair of steps, repeated by the app
  road-stone-*                    a step: reached, next and later
  spot-shadow-*, trophy-*         the pieces of the trophy cabinet
"""
import sys, tempfile
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/profile"
ART = ROOT / "design/places/profile/art"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/profile")]
import pixel
# The design script draws its own review art while it is imported: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
(Path(_tmp.name) / "art").mkdir()
drawn = {}
pixel.art_folder = lambda _script: _tmp.name + "/"
_save = pixel.save
def keep(im, name, k):
    drawn[name] = im.copy(); _save(im, name, k) if "O" in vars(pixel) else im.resize((im.width * k, im.height * k), Image.NEAREST).save(f"{_tmp.name}/{name}.png")
pixel.save = keep
source = (ROOT / "design/places/profile/build_profile.py").read_text()
space = {"__file__": str(ROOT / "design/places/profile/build_profile.py")}
exec(compile(source, "build_profile.py", "exec"), space)

OUT.mkdir(parents=True, exist_ok=True)
def put(im, name, pt):
    im.resize((im.width * pt * 3, im.height * pt * 3), Image.NEAREST).save(OUT / f"{name}@3x.png", optimize=True)
def approved(name, k):
    im = Image.open(ART / f"{name}.png"); small = im.resize((im.width // k, im.height // k), Image.NEAREST)
    assert small.resize(im.size, Image.NEAREST).convert("RGBA").tobytes() == im.convert("RGBA").tobytes(), name
    return small
def cut(a, b):
    """What `a` has and `b` has not, with its place."""
    a, b = a.convert("RGB"), b.convert("RGB")
    at = [(x, y) for y in range(b.height) for x in range(b.width) if a.getpixel((x, y)) != b.getpixel((x, y))]
    box = (min(x for x, _ in at), min(y for _, y in at), max(x for x, _ in at) + 1, max(y for _, y in at) + 1)
    im = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0))
    for x, y in at: im.putpixel((x - box[0], y - box[1]), a.getpixel((x, y)) + (255,))
    return im, box
def camp(back, **kw):
    space["camp"]("x", back, **kw); return drawn["x"].convert("RGB")

# Laid over a camp: the same pixels in every backdrop.
bare = {b: camp(b, shelf=False, pet=False) for b in space["CAMPS"]}
for name, kw in (("shelf", dict(shelf=True, pet=False)), ("trail", dict(shelf=False, pet=False, trail=True))):
    piece, box = cut(camp("sunward", **kw), bare["sunward"])
    for b in space["CAMPS"]:
        full = bare[b].copy(); full.paste(piece, box[:2], piece)
        want = camp(b, **kw)
        # A piece may match the ground it covers, so compare the result, not the cut.
        diff = [(x, y) for y in range(want.height) for x in range(want.width) if want.getpixel((x, y)) != full.getpixel((x, y))]
        for x, y in diff:
            assert box[0] <= x < box[2] and box[1] <= y < box[3], (name, b, x, y)
            piece.putpixel((x - box[0], y - box[1]), want.getpixel((x, y)) + (255,))
    put(piece, name, 4); print(name, "at", box)

# The flag: the approved frame is in the camp. The second one lifts its tip by one drawn pixel.
flag = "d.polygon([(ax+1,ay-6),(ax+7,ay-4),(ax+1,ay-2)],fill=hx(\"#ffce51\"))"
body = source.split("def camp(")[1].split("\nfor b in CAMPS")[0]
assert body.count(flag) == 1
own = dict(space)
exec(compile("def camp(" + body.replace(flag, "d.polygon([(ax+1,ay-6),(ax+6,ay-5),(ax+1,ay-2)],fill=hx(\"#ffce51\"))"), "flag", "exec"), own)
FLAG = (73, 32, 82, 38)
for b in space["CAMPS"]:
    own["camp"]("x", b, shelf=False, pet=False); im = drawn["x"].convert("RGB")
    assert all(im.getpixel((x, y)) == bare[b].getpixel((x, y)) for y in range(im.height) for x in range(im.width) if not (FLAG[0] <= x < FLAG[2] and FLAG[1] <= y < FLAG[3])), b
    put(im.crop(FLAG), f"flag-{b}", 4)
# The lantern: its own glass a little darker, for the flicker.
glass = bare["sunward"].crop((71, 53, 76, 59)).convert("RGBA")
put(Image.new("RGBA", glass.size, (0x2a, 0x1b, 0x33, 72)), "lantern-dim", 4)

for name in ("level-trail", "level-night", "chest", "honors-shelf", "tent", "tent-mirror"): put(approved(name, 8), name, 4)
book = approved("notebook", 6).convert("RGB")
# Boards are 21 high, so the page can grow by whole boards when the text needs more room. "notebook" is its top.
put(book.crop((0, 0, 130, 84)), "notebook", 3); put(book.crop((0, 84, 130, 231)), "notebook-page", 3)
put(book.crop((0, 105, 130, 126)), "notebook-more", 3); put(book.crop((0, 231, 130, 282)), "notebook-end", 3)
put(approved("meadow", 10), "meadow", 5)
for name in space["CAMPS"]: put(approved(f"view-{name}", 4), f"view-{name}", 1)

# The reward road: the whole road twice, before and after the walked part, and the three kinds of stone. The app puts them
# together from the player's own level, so the approved picture must come out of these pieces.
text = source.split("def road():")[1].split("\nroad()")[0]
save_line = "Image.fromarray(a.astype(\"uint8\")).resize((W*8,H*8),N).save(O+\"reward-road.png\")"
now_line, loop_line = "now=50+2*19+12", "for i,(y,x) in enumerate(st[:7]):"
for part in (save_line, now_line, loop_line): assert text.count(part) == 1, part
def road(now, stones=()):
    code = text.replace(save_line, "done.append(Image.fromarray(a.astype(\"uint8\")))").replace(now_line, f"now={now}").replace(loop_line, f"for i,(y,x) in [(k,st[k]) for k in {stones!r}]:")
    own = dict(space); own["done"] = []; own["print"] = lambda *_: None
    exec(compile("def road():" + code, "road", "exec"), own); own["road"](); return own["done"][0]
grey, gold, whole = road(-1), road(999), approved("reward-road", 8).convert("RGB")
assert road(100, tuple(range(7))).tobytes() == whole.tobytes()
put(grey, "road", 4)
walked, box = cut(gold, grey)
strip = Image.new("RGBA", grey.size, (0, 0, 0, 0)); strip.paste(walked, box[:2], walked); put(strip, "road-walked", 4)
spots = [(50 + i * 19, (12, 17)[i % 2]) for i in range(7)]
def stone(i):
    y, x = spots[i]; box = (x - 9, y - 8, x + 10, y + 10)
    mask = Image.new("RGBA", grey.size, (0, 0, 0, 0)); space["ell"](mask, x, y + 1, 9, 8, "#1b332f"); space["ell"](mask, x, y, 9, 8, "#1b332f")
    piece = whole.crop(box).convert("RGBA"); piece.putalpha(mask.crop(box).getchannel("A")); return piece
for i, name in ((2, "reached"), (3, "next"), (4, "later")): put(stone(i), f"road-stone-{name}", 4)
made = grey.copy(); part = strip.crop((0, 0, 98, 100)); made.paste(part, (0, 0), part)
for i, (y, x) in enumerate(spots):
    s = stone(2 if i < 3 else 3 if i == 3 else 4); made.paste(s, (x - 9, y - 8), s)
print("road differs in", sum(p != q for p, q in zip(made.getdata(), whole.getdata())), "pixels")
# More ground under a list that is longer than the picture: the grass and the straight end of the road.
put(whole.crop((0, 188, 98, 212)), "road-more", 4)

# The cabinet, empty, and what stands in it. The app knows which pieces are unlocked.
order = space["ORDER"]
empty = approved("cabinet-empty", 8).convert("RGB")
def spots(have):
    im = clear.copy()
    for i, n in enumerate(order):
        t = approved(f"{'trophy' if i < have else 'shadow'}-{n}", 8).convert("RGBA"); im.paste(t, (6 + 22 * (i % 4), 42 + 21 * (i // 4)), t)
    return im
space["ORDER"] = (); space["cabinet"]("bare-cabinet", 0); clear = drawn["bare-cabinet"].convert("RGB")
assert spots(0).tobytes() == empty.tobytes() and spots(8).tobytes() == approved("cabinet", 8).convert("RGB").tobytes()
put(clear, "cabinet", 4)
for n in order: put(approved(f"trophy-{n}", 8), f"trophy-{n}", 4); put(approved(f"shadow-{n}", 8), f"spot-shadow-{n}", 4)
print(len(list(OUT.iterdir())), "files", sum(p.stat().st_size for p in OUT.iterdir()) // 1024, "KB")
