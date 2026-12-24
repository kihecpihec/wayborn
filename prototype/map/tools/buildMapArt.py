"""Draws the Map's symbols into assets/places/map, and the tent of a paused adventure into src/map/mapSprites.ts.

python3 tools/buildMapArt.py, from prototype/map. The drawing is design/places/map/build_open.py. One drawn pixel is 2 pt
(3 pt for the unicorn), saved at @3x, so phones show hard edges.
"""
import base64
import io
import re
import runpy
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/map"
OUT.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(ROOT / "design/places"))
import pixel  # noqa: E402

drawn = {}
pixel.save = lambda im, name, k: drawn.__setitem__(name, (im.copy(), k // 2))
runpy.run_path(str(ROOT / "design/places/map/build_open.py"))
drawn.pop("goals-plain")
drawn["hourglass"] = (Image.open(ROOT / "design/places/map/art/pic-hourglass.png").convert("RGBA").resize((10, 13), Image.NEAREST), 2)

tent, _ = drawn.pop("tent-big")
data = io.BytesIO()
tent.save(data, "PNG", optimize=True)
sprites = ROOT / "prototype/map/src/map/mapSprites.ts"
line = f'export const tentSprite =\n  "data:image/png;base64,{base64.b64encode(data.getvalue()).decode()}";\n'
text = sprites.read_text()
note = "// The tent beside a paused player (tools/buildMapArt.py), one image pixel for each drawn one: 36 x 34, shown at 72 x 68.\n"
sprites.write_text(re.sub(r"\n// The tent beside.*", "", text, flags=re.S).rstrip("\n") + "\n" + note + line)

for old in OUT.glob("*.png"):
    old.unlink()
for name, (im, pt) in drawn.items():
    im.resize((im.width * pt * 3, im.height * pt * 3), Image.NEAREST).save(OUT / f"{name}@3x.png", optimize=True)
    print(name, im.width * pt, im.height * pt)
