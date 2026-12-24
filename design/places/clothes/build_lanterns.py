"""Three lanterns with a character of their own. Ismar chose the first on 24 December 2026. Run: python3 design/places/clothes/build_lanterns.py

"*" is glass: it holds the fireflies and gets brighter with each one. draw(kind, caught, frame, joy) gives one frame, where
joy is 0 to 1 while a new firefly arrives.
"""
import math

from PIL import Image, ImageDraw

import build_clothes as art
from build_boards import N, OUT, PLAYER, font, grown

COUNT, TAU, GOAL = 24, 2 * math.pi, 30
PAL = {**art.PAL, "K": (12, 62, 76), "M": (30, 126, 132), "W": (255, 250, 240)}
art.PAL.update(PAL)

BUDDY = [
    ".......OOO.......", "......O...O......", "......O...O......", ".......OOO.......", ".....OOgggOO.....", "....OgqqgggGO....", "...OgqggggggGO...",
    "..OOOOOOOOOOOOO..", "..O***********O..", ".O*************O.", ".O*************O.", ".O*************O.", ".O*************O.", ".O*************O.",
    ".O*************O.", "..O***********O..", "..OOOOOOOOOOOOO..", "...OgqggggggGO...", "....OOOOOOOOO....", "....OGO...OGO....", "....OOO...OOO...."]
OWL = [
    ".........O.........", "........O.O........", "..OO.....O.....OO..", "..OMO.OOOOOOO.OMO..", "..OMMOMMMMMMMOMMO..", "..OMMMMMMMMMMMMUO..", ".OMMgggMMMMMgggMUO.",
    ".OMg...gMMMg...gUO.", ".OMg...gMqMg...gUO.", ".OMg...gMgMg...gUO.", ".OMMgggMMgMMgggMUO.", ".OUMMMMUMMMUMMMMUO.", ".OUOOOOOOOOOOOOOUO.", ".OO*************OO.",
    "..O*************O..", "..O*************O..", "..O*************O..", "..O*************O..", "..OO***********OO..", "...OOOOOOOOOOOOO...", "....OUMMMMMMMUO....",
    "....OgOgO.OgOgO....", "....OOOOO.OOOOO...."]
WING = ["OO.", "OMO", "OUO", "OMO", "OUO", "OKO", ".OO"]
HOUSE = [
    ".........O.........", "........O.O........", "........OOO........", "......OO555OO......", "....OO55555P5OO....", "...O5ww555555P5O...", "..O55ww5555ww555O..",
    ".O655555555ww5555O.", ".O6655ww555555556O.", "..OOOOOOOOOOOOOOO..", "...O***********O...", "...O***********O...", "...O***********O...", "...O***********O...",
    "...O****OOO****O...", "...O***OBBBO***O...", "...O***OBBBO***O...", "...O***OBgBO***O...", "..OOOOOOOOOOOOOOO..", ".OLvvLvvvvLvvvLvvO.", "..OOOOOOOOOOOOOOO.."]
ART = {"buddy": BUDDY, "owl": OWL, "house": HOUSE}

def spots(n, k, cx, cy, rx, ry):
    for i in range(n):
        far, turn = math.sqrt((i + 0.6) / GOAL), i * 2.39996
        t = TAU * k / COUNT * (1 if i % 2 else -1) + i
        yield i, cx + rx * far * math.cos(turn) + 0.8 * math.cos(t), cy + ry * far * math.sin(turn) + 0.7 * math.sin(t)


def draw(kind, n, k, joy=0.0):
    """35 x 37 pixels, the lantern in the middle."""
    lines, full, p = ART[kind], n / GOAL, TAU * k / COUNT
    image = Image.new("RGBA", (35, 37))
    px = image.load()
    ox, oy = (35 - len(lines[0])) // 2, 7
    glass = [(x, y) for y, line in enumerate(lines) for x, key in enumerate(line) if key == "*"]
    cx, cy = sum(x for x, _ in glass) / len(glass), sum(y for _, y in glass) / len(glass)
    hop = -1 if joy > 0.4 and k % 4 < 2 else 0
    oy += hop

    def dot(x, y, key, alpha=255):
        x, y = round(x) + ox, round(y) + oy
        if 0 <= x < 35 and 0 <= y < 37 and key != ".":
            px[x, y] = (*(PAL[key] if isinstance(key, str) else key), alpha)

    reach = 7 + 8 * full + (0.5 + 0.5 * math.sin(p)) * full + 2 * joy
    for y in range(37):
        for x in range(35):
            r = math.hypot(x - ox - cx, y - oy - cy)
            if r < reach and (r < reach - 3 or (x + y) % 2):
                px[x, y] = (255, 214, 96, round((25 + 80 * full) * max(0, 1 - r / (reach + 4))))
    if kind == "owl":  # the wings lie against the body, and flap for a new firefly
        out = 2 if joy > 0.2 and k % 4 < 2 else 1 if joy > 0.2 else 0
        for j, line in enumerate(WING):
            for i, key in enumerate(line):
                dot(-out + i - 1, 12 - (out == 2) * 2 + j, key)
                dot(19 + out - i, 12 - (out == 2) * 2 + j, key)
    for y, line in enumerate(lines):
        for x, key in enumerate(line):
            if key == "*":
                mix = max(0, 1 - math.hypot(x - cx, (y - cy) * 1.2) / 9) * (0.25 + 0.75 * full)
                dot(x, y, tuple(round(a + (b - a) * mix) for a, b in zip((28, 30, 58), (250, 168, 62))))
            else:
                dot(x, y, key)
    inside = set(glass)
    for i, x, y in spots(n, k, cx, cy, 5.2, 3.4):
        if kind == "buddy" and 1.5 < x < 14.5 and 8.5 < y < 14:  # never across its face
            continue
        if (round(x), round(y)) in inside and (k + i * 5) % COUNT > 4:
            dot(x, y, "4" if (k // 3 + i) % 3 else "^")
    blink = k in (4, 5) and joy == 0
    if kind == "buddy":
        face = "O" if full > 0.5 else "c"
        if full > 0.5:  # a bright clear face, so its look reads
            for x, y in glass:
                far = math.hypot((x - 8) / 7.6, (y - 11.5) / 4.6)
                dot(x, y, "q" if far < 0.85 else "g" if far < 1.12 else "G")
            for i, x, y in spots(n, k, 8, 11.5, 7.6, 4.2):
                if (round(x), round(y)) in inside and not (1.5 < x < 14.5 and 8.5 < y < 14) and (k + i * 5) % COUNT > 4:
                    dot(x, y, "w")
        for ex in (4, 11):  # wide apart and low, with a spark of light in each
            if n < 8:  # asleep
                dot(ex - 1, 11, face); dot(ex, 12, face); dot(ex + 1, 12, face); dot(ex + 2, 11, face)
            elif joy > 0.2 or n == GOAL:  # delighted
                dot(ex - 1, 12, face); dot(ex, 11, face); dot(ex + 1, 11, face); dot(ex + 2, 12, face)
            elif blink:
                for d in (-1, 0, 1, 2):
                    dot(ex + d, 12, face)
            else:
                for x in (ex, ex + 1):
                    for y in (10, 11, 12):
                        dot(x, y, face)
                dot(ex, 10, "w" if full > 0.5 else "a")
        if n >= 8:
            if joy > 0.2 or n == GOAL:
                for x in (7, 8, 9):
                    dot(x, 12, "O"); dot(x, 13, "5")
                dot(8, 14, "O")
                dot(7, 13, "O"); dot(9, 13, "O")
            else:
                dot(7, 12, face); dot(8, 13, face); dot(9, 12, face)
            for x in (2, 3, 13, 14):
                dot(x, 13, "1")
        for side, x in ((-1, 0), (1, 16)):  # arms
            up = joy > 0.2 or n == GOAL
            for step, y in enumerate((12, 11, 10) if up else (12, 13, 14)):
                dot(x + side * min(step, 1), y - (k % 4 < 2 and up), "O")
    if kind == "owl":
        look = round(1.2 * math.sin(p)) if joy == 0 and n >= 8 else 0
        for ex in (5, 13):
            for y in (7, 8, 9):
                for x in (ex - 1, ex, ex + 1):
                    dot(x, y, "4" if full > 0.55 else "W")
            if n < 8:  # asleep
                for x in (ex - 1, ex, ex + 1):
                    dot(x, 7, "U"); dot(x, 8, "U"); dot(x, 9, "O")
            elif joy > 0.2 or n == GOAL:
                for x, y in ((ex - 1, 9), (ex, 8), (ex + 1, 9)):
                    dot(x, y, "O")
            elif blink:
                for x in (ex - 1, ex, ex + 1):
                    dot(x, 7, "U"); dot(x, 8, "O"); dot(x, 9, "U")
            else:
                dot(ex + look, 8, "O"); dot(ex + look, 9 if full < 0.4 else 7, "O")
    if kind == "house":
        if joy > 0.2:  # the door stands open and light falls out
            for x in (8, 9, 10):
                for y in (15, 16, 17):
                    dot(x, y, "4" if x == 9 else "q")
        for w in (5, 13):  # two round windows
            for x, y in ((w - 1, 12), (w, 11), (w + 1, 12), (w, 13)):
                dot(x, y, "B")
            dot(w, 12, "4" if full > 0.2 and not blink else "8")
        if n >= 8:
            for s in range(3):
                age = (k + s * 8) % COUNT
                dot(14 + math.sin(age * 0.5 + s), 3 - age * 0.35, "w", max(0, 190 - age * 8))
    return image


def board(k):
    """The chosen lantern: its moods, and the small one that is carried."""
    w, h = 1720, 700
    page = Image.new("RGB", (w, h), "#6e452e")
    d = ImageDraw.Draw(page)
    for n, (text, caught) in enumerate((("Start", 0), ("10 caught", 10), ("20 caught", 20), ("A new one arrives", None), ("All 30", 30))):
        joy = 0.0
        if caught is None:
            caught, joy = (21, max(0.0, 1 - (k - 10) / 12)) if k >= 10 else (20, 0.0)
        x, y = 8 + (n % 3) * 270, 40 + (n // 3) * 330
        image = grown(draw("buddy", caught, k, joy), 7.4)
        page.paste(image, (x, y), image)
        d.text((x + 130, y + 5), text, font=font("Signika-Bold", 25), fill="#ffe08a", anchor="mm")
        if n == 3 and k < 10:
            fx, fy = x + 10 + k * 11, y + 260 - k * 13
            d.rectangle((fx - 6, fy, fx + 11, fy + 5), fill="#9db84f"); d.rectangle((fx, fy - 6, fx + 5, fy + 11), fill="#9db84f"); d.rectangle((fx, fy, fx + 5, fy + 5), fill="#fff7c8")
    d.rectangle((840, 0, w, h), fill="#2f5d7c")
    image = grown(art.frame("firefly-lantern", k // 3, **PLAYER), 16)
    page.paste(image, (900, 60), image)
    d.rounded_rectangle((1520, 510, 1690, 670), 14, fill="#97c878")
    small = grown(art.map_frame("firefly-lantern", k // 3, **PLAYER), 6.5)
    page.paste(small, (1524, 515), small)
    return page


if __name__ == "__main__":
    PAL_KEYS = sorted({v for v in PAL.values() if v})
    frames = [board(k) for k in range(COUNT)]
    frames[7].save(OUT / "buddy.png", optimize=True)
    room = 256 - len(PAL_KEYS)
    palette = Image.new("P", (1, 1))
    palette.putpalette(frames[12].quantize(room, method=Image.Quantize.MEDIANCUT).getpalette()[:room * 3] + [v for c in PAL_KEYS for v in c])
    flat = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
    flat[0].save(OUT / "buddy.gif", save_all=True, append_images=flat[1:], duration=100, loop=0)
