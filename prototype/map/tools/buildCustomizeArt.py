#!/usr/bin/env python3
"""The two scenes of Customize (design/places/characters frames 07 to 14): the tent and the mirror up close.

Both start where the approved pictures do. Their first row is repeated upwards for a phone with a taller status bar, so the
tent pole and the stripes of the wall go on to the top of the screen.
"""
from pathlib import Path
from PIL import Image

APP = Path(__file__).resolve().parent.parent
ART = APP.parent.parent / "design/places/characters/art"
OUT = APP / "assets/places/profile"
SCALE, MORE = 2, 24  # pixels a point, points above the frame

for name in ("tent-close", "mirror-close"):
    art = Image.open(ART / f"{name}.png").convert("RGB")
    whole = Image.new("RGB", (art.width, art.height + MORE * SCALE))
    whole.paste(art.crop((0, 0, art.width, 1)).resize((art.width, MORE * SCALE), Image.Resampling.NEAREST), (0, 0))
    whole.paste(art, (0, MORE * SCALE))
    whole.quantize(256, dither=Image.Dither.NONE).save(OUT / f"{name}@2x.png", optimize=True)
