#!/usr/bin/env python3
"""Draw the unicorn's idle poses from its approved stills: a blink, an ear, a look down and a tail swish.

Only pixels of the stills move; no colour is added. Writes design/pets/art/unicorn-{big,mini}-*.png, 16 px per texel.
Then run tools/buildPetArt.py. Run from prototype/map: python3 tools/buildPetIdleArt.py
"""
from pathlib import Path

from PIL import Image

ART = Path(__file__).resolve().parents[3] / "design/pets/art"
CLEAR = (0, 0, 0, 0)


def load(name, extra):
    image = Image.open(ART / f"unicorn-{name}.png").convert("RGBA")
    small = image.resize((image.width // 16, image.height // 16), Image.Resampling.NEAREST)
    # Room for the tail on the right; the art keeps its place on the left.
    return [[small.getpixel((x, y)) for x in range(small.width)] + [CLEAR] * extra for y in range(small.height)]


def save(name, rows):
    image = Image.new("RGBA", (len(rows[0]), len(rows)))
    image.putdata([pixel for row in rows for pixel in row])
    image.resize((image.width * 16, image.height * 16), Image.Resampling.NEAREST).save(ART / f"unicorn-{name}.png", optimize=True)


def copy(rows):
    return [row[:] for row in rows]


def blink(rows, x, y, line=(-1, 0, 1)):
    """The two-pixel eye closes to a line on its lower pixel."""
    out = copy(rows)
    eye = rows[y][x]
    out[y][x] = rows[y][x + 1]
    for dx in line:
        out[y + 1][x + dx] = eye
    return out


def look_down(rows, by):
    """The head, horn and mane sink; the chest stays."""
    def head(x, y):
        return (y <= 13 and x <= 19) or (y == 14 and x <= 18) or (y == 15 and (x <= 12 or x in (15, 16))) or (y == 16 and x <= 10) or (y == 17 and x <= 8)
    out = [[CLEAR if head(x, y) else pixel for x, pixel in enumerate(row)] for y, row in enumerate(rows)]
    for y, row in enumerate(rows):
        for x, pixel in enumerate(row):
            if head(x, y) and pixel[3]:
                out[y + by][x] = pixel
    return out


def swish(rows, left, shifts, outline, leg_from):
    """The tail from column `left` moves right by `shifts[row]`; it stays joined to the body above `leg_from`."""
    out = copy(rows)
    for y, by in shifts.items():
        tail = rows[y][left:left + 4]
        out[y][left:] = [CLEAR] * (len(rows[y]) - left)
        for i, pixel in enumerate(tail):
            if pixel[3]:
                out[y][left + by + i] = pixel
        for i in range(by):
            if y < leg_from:
                out[y][left + i] = tail[0]
        if y >= leg_from:
            out[y][left] = outline
            if tail[0] != outline:
                out[y][left + by - 1] = outline
    return out


big, mini = load("big", 0), load("mini", 0)
save("big-blink", blink(big, 6, 10))
ear = copy(big)
ear[4][12], ear[3][12] = big[3][12], CLEAR
save("big-ear", ear)
save("big-nod", look_down(big, 1))
save("big-low", look_down(big, 2))
wide, dark = load("big", 2), big[3][12]
save("big-tail", swish(wide, 24, {17: 1, 18: 1, 19: 1, 20: 1, 21: 1, 22: 1, 23: 1}, dark, 21))
save("big-swish", swish(wide, 24, {16: 1, 17: 1, 18: 2, 19: 2, 20: 2, 21: 2, 22: 2, 23: 2}, dark, 21))
save("mini-blink", blink(mini, 4, 7, (-1, 0)))
save("mini-tail", swish(load("mini", 1), 15, {11: 1, 12: 1, 13: 1, 14: 1}, dark, 14))
