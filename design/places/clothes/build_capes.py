"""Three new ways for the Wind cape to hang and move. Ismar chose B, Gust, on 24 December 2026. Run: python3 design/places/clothes/build_capes.py

24 frames of 100 ms, three times as smooth a loop as the first drawing, on the same 41 x 36 canvas.
"""
import math

import numpy as np
from PIL import Image, ImageDraw

import build_clothes as art
from build_boards import OUT, font, grown

COUNT, TAU = 24, 2 * math.pi
RED = {"dark": "6", "mid": "5", "light": "P"}


def shade(v):
    return RED["dark"] if v < -0.35 else RED["mid"] if v < 0.7 else RED["light"]


def body():
    """Shirt, belt and trousers, with the cape's collar and clasp over the shoulders."""
    art.put_outfit("cape", [
        "O555sss555O", "O65555g55556O", "OzzOz5g5zOzzO", "OzyOzzyzzOyzO", "OskOzzyzzOksO", "OskOBBgBBOksO",
        "OO7770777OO", "O770O077O", "O77O.O77O", "ObBO.OBbO", "OOOO.OOOO"],
        [".55sssss55.", "zz.55g55.zz", "s..zzyzz..s", "...BBgBB...", "...77.77...", "...bb.bb..."])


def drape(k, spread, hem, sway, cycles=2):
    """A cape that hangs from both shoulders. spread(v) is half its width, hem(u) its lower edge, sway(v) moves it sideways."""
    back, p = art.Layer(), TAU * k * cycles / COUNT
    for y in range(14, 27):
        for x in range(-10, 31):
            v = (y - 14) / 11
            half, centre = spread(v), 10 + sway(v)
            u = (x - centre) / half
            if abs(u) > 1 or y > hem(u):
                continue
            fold = math.sin(u * 7.5 + p - v * 2.2) + 0.25 * math.sin(p + v * 4)
            inner = abs(x - 10) < 5 and y > 19  # the inside, seen between the legs
            back.dot(x, y, "6" if inner else shade(fold))
            if y + 1 > hem(u) and not inner:
                back.dot(x, y, "g")
    return back.outline()


def behind(wind, cape):
    """The wind passes behind the character, never across the face."""
    image = wind.image()
    image.alpha_composite(cape.image())
    return image


def hero(k):
    """A · It hangs long and wide from both shoulders, and the hem ripples."""
    p = TAU * k * 2 / COUNT
    return drape(k, lambda v: 5.5 + 5.2 * v ** 0.75 + 0.5 * math.sin(p - v * 3), lambda u: 24.6 + 0.9 * math.sin(u * 4 + p),
                 lambda v: 0.9 * v * math.sin(p / 2 - v)), None


def gust_at(k):
    """0 at rest. One gust comes, holds and lets go."""
    t = k / COUNT
    return max(0.0, math.sin(TAU * (t - 0.12) / 1.24)) ** 1.6 if 0.12 < t < 0.74 else 0.0


def gust(k):
    """B · It rests like A. Then a gust fills it and lifts both sides."""
    g, p, front = gust_at(k), TAU * k * 3 / COUNT, art.Layer()
    back = drape(k, lambda v: 5.5 + (4.6 + 9 * g) * v ** (0.75 - 0.15 * g) + (0.4 + 0.5 * g) * math.sin(p - v * 4),
                 lambda u: 24.6 - g * (1.5 + 4.2 * abs(u) ** 1.5) + (0.6 + 0.9 * g) * math.sin(u * 5 + p), lambda v: 0.5 * v * math.sin(p / 3), 3)
    for n, (y, delay) in enumerate(((3, 0), (11, 4), (20, 2), (26, 6))):  # the wind itself
        head = (k - 1 - delay) * 3.4 - 10
        for step in range(6):
            if 0 < k - delay < 16:
                front.dot(head - step, y + (1 if step in (2, 3) else 0), "w", 210 - step * 32)
    for n, (y, delay) in enumerate(((7, 2), (17, 5), (0, 8))):  # and the leaves it brings
        age = k - delay
        if 0 <= age < 16:
            x, yy = -11 + age * 2.8, y + 2.5 * math.sin(age * 0.8 + n)
            front.dot(x, yy, "g" if n % 2 else "f")
            front.dot(x + 1, yy + (age % 2), "x")
    return behind(front, back), None


def stream(k):
    """C · The wind takes it to one side, from both shoulders, in long waves."""
    p, back, front = TAU * k * 2 / COUNT, art.Layer(), art.Layer()
    for step in range(0, 230):
        s = step / 229  # along the cape, from the shoulders to its end
        x = 7 + s * 21
        middle = 17.6 + 2.0 * s * math.sin(p - s * 6.2)
        half = 2.6 + 3.0 * s ** 0.6 - 0.5 * s * math.sin(p - s * 6.2 + 1)
        tail = 0.9 * math.sin(p * 2 + 1)
        for yy in np.arange(middle - half, middle + half, 0.5):
            u = (yy - middle) / half
            if s > 0.93 + 0.05 * math.cos(u * 9 + tail):
                continue
            if yy < 26:
                back.dot(x, yy, shade(math.sin(p - s * 6.2 + 1.1 + u * 0.8)))
        if s < 0.93 and middle + half < 26:
            back.dot(x, middle + half - 0.5, "g")
    for y in range(16, 24):  # the near side hangs down behind the arm
        for x in range(4 if y > 18 else 5, 8):
            back.dot(x, y, "g" if y == 23 else "6")
    for n, (y, start) in enumerate(((4, 0), (12, 9), (23, 15))):
        age = (k - start) % COUNT
        for step in range(5):
            if age < 13:
                front.dot(-8 + age * 3.2 - step, y, "w", 180 - step * 32)
    return behind(front, back.outline()), None


CAPES = (("A · Hero cape", "Hangs long, the hem ripples", hero), ("B · Gust", "Rests, then a gust fills it", gust), ("C · Streaming", "Flows to one side in waves", stream))
LOOKS = (dict(hair="ponytail", skin="tan", hair_colour="brown"), dict(base="masculine", hair="crop", skin="peach", hair_colour="ink", head="gold-cap"))


def frame(draw, k, look):
    body()
    art.PIECES["cape-study"] = dict(slot="outfit", wear="cape", draw=lambda _: draw(k), look=look)
    return art.frame("cape-study", 0)


def board(k):
    page = Image.new("RGB", (3 * 520 + 30, 480), "#1b2f4f")
    d = ImageDraw.Draw(page)
    for n, (name, line, draw) in enumerate(CAPES):
        x = 20 + n * 520
        d.rounded_rectangle((x, 20, x + 505, 460), 18, fill="#2f5d7c")
        for m, look in enumerate(LOOKS):
            image = grown(frame(draw, k, look), 8 if m == 0 else 4)
            page.paste(image, (x + (0 if m == 0 else 335), 40 if m == 0 else 184), image)
        d.text((x + 22, 362), name, font=font("Jersey20", 42), fill="#ffcb4a")
        d.text((x + 22, 412), line, font=font("Signika-Medium", 23), fill="#ffffff")
    return page


if __name__ == "__main__":
    frames = [board(k) for k in range(COUNT)]
    colours = Image.new("RGB", (frames[0].width, 480 * 3))
    for n, k in enumerate((0, 8, 15)):
        colours.paste(frames[k], (0, 480 * n))
    palette = colours.quantize(256, method=Image.Quantize.MEDIANCUT)
    flat = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
    flat[0].save(OUT / "cape.gif", save_all=True, append_images=flat[1:], duration=100, loop=0)
    sheet = Image.new("RGB", (frames[0].width, 330 * 4))
    for n, k in enumerate((0, 6, 9, 14)):
        sheet.paste(frames[k].crop((0, 20, frames[0].width, 350)), (0, 330 * n))
    sheet.save(OUT / "cape.png", optimize=True)
