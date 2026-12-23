"""Cuts the approved Activity scenery into pieces the app can move and combine.

Run from anywhere: python3 prototype/map/tools/buildActivityArt.py
The drawing itself is design/places/activity/build_activity.py and design/places/profile/build_profile.py; nothing is
redrawn here. One drawn pixel is 3 pt by the fire and 4 pt elsewhere, saved at @3x, so phones show hard edges.
  fire, fire-friends, fire-cold   the camp without anyone's shadow: the app knows who sits there
  shadow-*                        the shadow of one seat
  flame-2, flame-3                the approved flame leaning otherwise, over the same ground (frame 1 is in the scene)
  shadow-pet                      the unicorn's shadow in a camp
  camp-*                          another player's camp without shelf and unicorn, one per backdrop
"""
import sys, tempfile
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/activity"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/profile"), str(ROOT / "design/places/activity")]
import pixel
# The design scripts draw their own review art while they are imported: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
(Path(_tmp.name) / "art").mkdir()
drawn = {}
pixel.art_folder = lambda _script: _tmp.name + "/"
pixel.save = lambda im, name, k: drawn.__setitem__(name, im.copy())
source = (ROOT / "design/places/activity/build_activity.py").read_text()
# Only the scenes: the faces, routes and zones at the end and in the middle are drawn by the app from real data.
scenes = {"__file__": str(ROOT / "design/places/activity/build_activity.py")}
exec(compile(source.split("# ---- an adventure as a constellation")[0], "build_activity.py", "exec"), scenes)
exec(compile("# ---- the mailbox" + source.split("# ---- the mailbox")[1].split("# ---- other players' camps")[0], "build_activity.py", "exec"), scenes)
import build_profile

OUT.mkdir(parents=True, exist_ok=True)
def put(im, name, pt):
    im.resize((im.width * pt * 3, im.height * pt * 3), Image.NEAREST).save(OUT / f"{name}@3x.png", optimize=True)
def fire(name, **kw):
    scenes["fire"](name, **kw)
    return drawn[name].convert("RGB")

FRIENDS = ((2, 46, 150), (84, 126, 151))
solo, friends, cold = fire("s", shadows=()), fire("f", logs=FRIENDS, shadows=()), fire("c", lit=False, shadows=())
# The sky behind the header is the same over every fire, so the header never changes with the content.
SKY = 52
top = solo.crop((0, 0, 130, SKY))
for im in (friends, cold): assert im.crop((0, 0, 130, SKY)).tobytes() == top.tobytes()
put(top, "sky", 3)
for im, name in ((solo, "fire"), (friends, "fire-friends"), (cold, "fire-cold")): put(im.crop((0, SKY, 130, 172)), name, 3)

# One seat's shadow, cut from the scene that has it.
for lit, name in ((True, "shadow-lit"), (False, "shadow-cold")):
    a, b = fire("a", lit=lit, shadows=(110,)), fire("b", lit=lit, shadows=())
    box = (100, 160, 121, 166); a, b = a.crop(box), b.crop(box)
    cut = Image.new("RGBA", a.size, (0, 0, 0, 0))
    for y in range(a.height):
        for x in range(a.width):
            if a.getpixel((x, y)) != b.getpixel((x, y)): cut.putpixel((x, y), a.getpixel((x, y)) + (255,))
    put(cut, name, 3)

# The flame leans with the phase of its own curve. The first frame is the approved picture.
FLAME = (54, 117, 80, 160)
code = source.split("def fire(")[1].split("\nfire(")[0]
lean = "np.sin(t*6+1)*1.8*t"
assert lean in code
for n, phase in ((2, 2.1), (3, 4.2)):
    own = dict(scenes)
    exec(compile("def fire(" + code.replace(lean, f"np.sin(t*6+1+{phase})*1.8*t"), "flame", "exec"), own)
    own["fire"](f"flame-{n}", shadows=())
    im = drawn[f"flame-{n}"].convert("RGB")
    # Only the flame moved, and it looks the same over both camps.
    outside = [(x, y) for y in range(172) for x in range(130) if not (FLAME[0] <= x < FLAME[2] and FLAME[1] <= y < FLAME[3])]
    assert all(im.getpixel(p) == solo.getpixel(p) for p in outside)
    put(im.crop(FLAME), f"flame-{n}", 3)
assert solo.crop(FLAME).tobytes() == friends.crop(FLAME).tobytes()

for name in ("mailbox", "mailbox-empty"): put(drawn[name].convert("RGB"), name, 4)
put(drawn["lookout"].convert("RGB"), "lookout", 3)
for back in build_profile.CAMPS:
    build_profile.camp("camp-" + back, back, shelf=False, pet=False)
    put(drawn["camp-" + back].convert("RGB"), "camp-" + back, 4)
build_profile.camp("with-pet", "bloom", shelf=False); a, b = drawn["with-pet"].convert("RGB"), drawn["camp-bloom"].convert("RGB")
changed = [(x, y) for y in range(b.height) for x in range(b.width) if a.getpixel((x, y)) != b.getpixel((x, y))]
box = (min(x for x, _ in changed), min(y for _, y in changed), max(x for x, _ in changed) + 1, max(y for _, y in changed) + 1)
cut = Image.new("RGBA", (box[2] - box[0], box[3] - box[1]), (0, 0, 0, 0))
for x, y in changed: cut.putpixel((x - box[0], y - box[1]), a.getpixel((x, y)) + (255,))
put(cut, "shadow-pet", 4); print("shadow-pet at", box)
build_profile.camp("gone", "frost", shelf=False, pet=False, tent=False)
put(drawn["gone"].convert("RGB"), "camp-gone", 4)
print(sorted((p.name, p.stat().st_size // 1024) for p in OUT.iterdir()))
