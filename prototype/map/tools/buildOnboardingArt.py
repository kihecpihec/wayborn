"""Cuts the approved onboarding road and the season morning into pieces the app can combine.

Run from anywhere: python3 prototype/map/tools/buildOnboardingArt.py
The drawings are design/places/onboarding/build_onboarding.py and design/places/frontier/build_season.py; nothing is redrawn
here. One drawn pixel is 4 pt, saved at @3x, so phones show hard edges. The player and their shadow are left out: the app
puts them on the road itself.
  gate, gate-moon, gate-letterbox  the first stop with its fog and lantern: under a title, on Welcome, and for emails
  road-0 to road-5                 the ground from one stop to the next, 130 pixels wide (the last one 98)
  signs-0 to signs-5               what stands on it, in front of the fog
  fog-0 to fog-4, -a to -c         the fog ahead of a stop, and the same fog with every fourth, second and more dots gone
  beyond                           the mist around the last stop
  shadow                           the shadow under the player
  ../frontier/season-morning, way-capture, way-podium, way-climb
"""
import sys, tempfile
from pathlib import Path
from PIL import Image
import numpy as np
ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/onboarding"
ART = ROOT / "design/places/onboarding/art"
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT / "design/places"), str(ROOT / "design/places/onboarding")]
import pixel
# The design script draws its own review art while it runs: send that to a folder that is thrown away.
_tmp = tempfile.TemporaryDirectory()
pixel.art_folder = lambda _script: _tmp.name + "/"
drawn = {}
def keep(im, name, k): drawn[name] = im.copy()
pixel.save = keep
sys.argv = sys.argv[:1]
def run(path):
    space = {"__file__": str(path)}
    exec(compile(path.read_text(), path.name, "exec"), space)
    return space
road = run(ROOT / "design/places/onboarding/build_onboarding.py")
road["save"] = keep
VIEW, GAP, STEP, STOPS, H, AT = (road[k] for k in ("VIEW", "GAP", "STEP", "STOPS", "H", "AT"))
N = Image.NEAREST

OUT.mkdir(parents=True, exist_ok=True)
def put(im, name, folder=OUT):
    im = im.resize((im.width * 12, im.height * 12), N)
    if im.mode == "RGB":
        few = im.quantize(256, dither=Image.Dither.NONE)
        if few.convert("RGB").tobytes() == im.tobytes(): im = few
    im.save(folder / f"{name}@3x.png", optimize=True)
def approved(name, k=8, folder=ART): im = Image.open(folder / f"{name}.png").convert("RGB"); return im.resize((im.width // k, im.height // k), N)
def same(a, b, what): assert a.convert("RGB").tobytes() == b.convert("RGB").tobytes(), what

# Each approved stop without the player: draw it again with an invisible one, then check that only the player differs.
player = road["player"]
shade = road["ImageDraw"].Draw
class Bare:
    """The drawing kit with the player's shadow left out: the only ellipse filled with this colour."""
    def __init__(self, d): self.d = d
    def __getattr__(self, n): return getattr(self.d, n)
    def ellipse(self, box, **kw):
        if kw.get("fill") != (20, 16, 30, 110): self.d.ellipse(box, **kw)
class Kit:
    def __getattr__(self, n): return getattr(road_draw, n)
    def Draw(self, im): return Bare(shade(im))
road_draw = road["ImageDraw"]
for i in range(STOPS): same(drawn[f"stop-{i}"], approved(f"stop-{i}"), i)
road["ImageDraw"] = Kit(); road["player"] = Image.new("RGBA", player.size, (0, 0, 0, 0))
def bare(i, whole):
    im = road["stop"](i, AT[i]); a, b = np.asarray(im), np.asarray(whole.convert("RGB")); away = (a != b).any(2); ys, xs = np.nonzero(away)
    assert xs.min() >= AT[i] and xs.max() < AT[i] + player.width and ys.min() >= 82 and ys.max() <= 109, i
    return im
# The script ends with the moon taken off the ground, which is how the gate looks under a title.
gate = bare(0, drawn["gate"]); put(gate, "gate")
moon = gate.copy(); sky = drawn["stop-0"].convert("RGB"); moon.paste(sky.crop((8, 46, 28, 66)), (8, 46)); put(moon, "gate-moon")
box = gate.copy(); mail = np.asarray(drawn["gate-letterbox"].convert("RGB")) != np.asarray(drawn["gate"].convert("RGB"))
ys, xs = np.nonzero(mail.any(2)); a = np.asarray(gate).copy(); a[ys, xs] = np.asarray(drawn["gate-letterbox"].convert("RGB"))[ys, xs]
put(Image.fromarray(a), "gate-letterbox")

ground, props = road["ground"], road["props"]; assert props.getbbox()[1] >= 44 and props.getbbox()[3] <= 108
glow = road["glow"](ground.crop((0, 0, VIEW, H)), *road["LAMP"], 34, 26, "#ffb347", (.12, .14, .18)); warm = ground.copy(); warm.paste(glow, (0, 0))
yy, xx = np.mgrid[0:H, 0:STEP]; order = ((xx * 7 + yy * 13) % 16) / 16
for i in range(STOPS):
    x, w = road["x0"](i), STEP if i < 5 else VIEW
    put(warm.crop((x, 0, x + w, H)), f"road-{i}"); put(props.crop((x, 44, x + w, 108)), f"signs-{i}")
    if i == 5: break
    # On past the edge of the screen the fog goes on as its own mirror image.
    fog = road["both"](road["fog"](i)).crop((0, 0, STEP, H)); left, top, _, bottom = fog.getbbox(); print(f"fog-{i}", left, top, bottom)
    for name, gone in (("", 0), ("-a", .25), ("-b", .5), ("-c", .75)):
        thin = np.asarray(fog).copy(); thin[order < gone] = 0; put(Image.fromarray(thin).crop((60, 27, STEP, 117)), f"fog-{i}{name}")
# The mist of the last stop: what differs between the ground there and the stop without its signs.
clear = ground.crop((road["x0"](5), 0, road["x0"](5) + VIEW, H)).convert("RGB"); full = bare(5, drawn["stop-5"])
road["props"] = Image.new("RGBA", props.size, (0, 0, 0, 0)); misty = np.asarray(road["stop"](5, AT[5]).convert("RGB")); away = (misty != np.asarray(clear)).any(2)
beyond = np.dstack([misty, np.where(away, 255, 0).astype("uint8")]); beyond[~away] = 0; beyond = Image.fromarray(beyond, "RGBA"); print("beyond", beyond.getbbox())
again = clear.convert("RGBA"); again.alpha_composite(beyond); again.alpha_composite(props.crop((road["x0"](5), 0, road["x0"](5) + VIEW, H))); same(again, full, "beyond")
put(beyond.crop((0, 56, VIEW, 80)), "beyond"); assert 56 <= beyond.getbbox()[1] and beyond.getbbox()[3] <= 80
# At rest the pieces together are the approved stop.
for i in range(1, 5):
    x = road["x0"](i); whole = ground.crop((x, 0, x + VIEW, H)).convert("RGBA"); fog = road["fog"](i); cut = Image.new("RGBA", fog.size, (0, 0, 0, 0)); cut.paste(fog.crop((60, 27, VIEW, 117)), (60, 27))
    whole.alpha_composite(cut); whole.alpha_composite(props.crop((x, 0, x + VIEW, H))); road["props"] = props; same(whole, bare(i, drawn[f"stop-{i}"]), f"stop {i}")
shadow = Image.new("RGBA", (17, 5), (0, 0, 0, 0)); shade(shadow).ellipse((0, 0, 16, 4), fill=(20, 16, 30, 110)); put(shadow, "shadow")

season = run(ROOT / "design/places/frontier/build_season.py"); FRONTIER = OUT.parent / "frontier"; there = ROOT / "design/places/frontier/art"
same(drawn["season-morning"], approved("season-morning", folder=there), "season"); put(drawn["season-morning"], "season-morning", FRONTIER)
for name in ("way-capture", "way-podium", "way-climb"):
    im = Image.open(there / f"{name}.png"); put(im.resize((26, 20), N), name, FRONTIER)
