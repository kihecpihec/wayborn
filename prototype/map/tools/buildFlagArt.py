"""Draws the small map under the flags in Customize into assets/places/flag (design/places map 41).

python3 tools/buildFlagArt.py, from prototype/map. `ground` is the pixel map, one drawn pixel a point; `cells` and `edges` are
the shape of some captured places, white, so the app gives them the color of the chosen flag.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / "prototype/map/assets/places/flag"
OUT.mkdir(parents=True, exist_ok=True)
WIDTH, HEIGHT, SCALE = 346, 100, 3
LEFT, TOP = 460, 382 + 18  # the part of map-wide.png under the shape in the frame
wide = Image.open(ROOT / "design/assets/map-wide.png").convert("RGB")
wide.crop((LEFT, TOP, LEFT + WIDTH, TOP + HEIGHT)).resize((WIDTH * 2, HEIGHT * 2), Image.NEAREST).save(OUT / "ground@2x.png", optimize=True)

# Hexagons as large as the real places at the usual zoom, turned as H3 lies here.
R, TURN = 34, math.radians(11)


def centre(q, r):
    x, y = R * 1.5 * q, R * math.sqrt(3) * (r + q / 2)
    return WIDTH / 2 + x * math.cos(TURN) - y * math.sin(TURN), HEIGHT / 2 + x * math.sin(TURN) + y * math.cos(TURN)


def corners(c):
    return [((c[0] + R * math.cos(TURN + math.pi / 3 * k)) * SCALE, (c[1] + R * math.sin(TURN + math.pi / 3 * k)) * SCALE) for k in range(6)]


held = [corners(centre(q, r)) for q, r in [(-1, 0), (-1, 1), (0, -1), (0, 0), (0, 1), (1, -1), (1, 0), (2, -1), (-2, 1)]]
size = (WIDTH * SCALE, HEIGHT * SCALE)
cells, edges = Image.new("L", size, 0), Image.new("L", size, 0)
sides = {}
for shape in held:
    ImageDraw.Draw(cells).polygon(shape, fill=255)
    for a, b in zip(shape, shape[1:] + shape[:1]):
        key = tuple(sorted((tuple(round(v / 6) for v in a), tuple(round(v / 6) for v in b))))
        sides.setdefault(key, []).append((a, b))
pen = ImageDraw.Draw(edges)
for alone in (False, True):
    for lines in sides.values():
        if (len(lines) == 1) == alone:
            pen.line(lines[0], fill=255 if alone else 97, width=9 if alone else 4)
            for x, y in lines[0] if alone else ():
                pen.ellipse((x - 4, y - 4, x + 4, y + 4), fill=255)
white = Image.new("L", size, 255)
for name, mask in (("cells", cells), ("edges", edges)):
    Image.merge("LA", (white, mask)).save(OUT / f"{name}@3x.png", optimize=True)
