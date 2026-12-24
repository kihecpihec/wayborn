"""Approved by Ismar on 24 December 2026: the achievement for 30 daily goals. Every goal you collect catches one firefly for the lantern.

Run: python3 design/places/clothes/build_fireflies.py. Draws review/fireflies.gif from the app's screens in source/.
"""
import math

from PIL import Image, ImageChops, ImageDraw

import build_clothes as art
from build_boards import N, OUT, PLAYER, base, font, grown, hang, stand
from build_capes import hero
from build_lanterns import draw as lantern

COUNT, TAU, GOAL = 24, 2 * math.pi, 30

def lay(screen, image, x, y, cell):
    layer = Image.new("RGBA", screen.size)
    layer.paste(grown(image, cell * 2), (round(x * 2), round(y * 2)))
    screen.alpha_composite(layer)


def chain(screen, x, y0, y1, cell):
    d = ImageDraw.Draw(screen)
    size = round(cell * 2)
    for n, y in enumerate(range(y0 * 2, y1 * 2, size)):
        d.rectangle((x * 2 - (0 if n % 2 else size), y, x * 2 + (size - 1 if n % 2 else 2 * size - 1), y + size - 1), fill=art.PAL["G"] if n % 2 else art.PAL["O"])


def fly(screen, x, y, size=8, alpha=1.0):
    layer = Image.new("RGBA", screen.size)
    d = ImageDraw.Draw(layer)
    x, y = round(x * 2 / size) * size, round(y * 2 / size) * size
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        d.rectangle((x + dx * size, y + dy * size, x + (dx + 1) * size - 1, y + (dy + 1) * size - 1), fill=(*art.PAL["^"], round(120 * alpha)))
    d.rectangle((x, y, x + size - 1, y + size - 1), fill=(*art.PAL["4"], round(255 * alpha)))
    screen.alpha_composite(layer)


def label(screen, text, x, y, size, name="Signika-Bold", fill="#fffaf0", anchor="mm"):
    ImageDraw.Draw(screen).text((x * 2, y * 2), text, font=font(name, size * 2), fill=fill, anchor=anchor)


def collected(k):
    """The screen after Collect, as today, with the firefly on its way to the lantern."""
    screen = base("collected")
    arrive = 15
    n = 19 if k >= arrive else 18
    chain(screen, 330, 0, 26, 3)
    joy = max(0.0, 1 - (k - arrive) / 9) if k >= arrive else 0.0
    lay(screen, lantern("buddy", n, k, joy), 330 - 17.5 * 4 + 1, 0, 4)
    label(screen, f"{n} / 30", 332, 139, 17, fill="#ffe08a" if k in (15, 16, 17, 18) else "#fffaf0")
    if 2 <= k < arrive:
        t = (k - 2) / (arrive - 3)
        for back, alpha in ((0.12, 0.25), (0.06, 0.5), (0, 1)):
            s = max(0, t - back)
            fly(screen, 195 + 135 * s + 26 * math.sin(s * 7), 222 - 140 * s - 34 * math.sin(s * math.pi), alpha=alpha)
    if arrive <= k < arrive + 4:
        for n in range(8):
            a, r = TAU * n / 8, 26 + (k - arrive) * 7
            fly(screen, 331 + r * math.cos(a), 90 + r * math.sin(a), 4, 1 - (k - arrive) * 0.25)
    return screen


def statistics(k):
    """The lantern hangs beside the title and gets brighter with every goal."""
    screen = base("achievements")
    chain(screen, 338, 0, 48, 2)
    lay(screen, lantern("buddy", 18, k), 338 - 17.5 * 2 + 1, 35, 2)
    ground = screen.getpixel((400, 1190))
    d = ImageDraw.Draw(screen)
    d.rectangle((36, 1150, 600, 1232), fill=ground)
    d.rectangle((590, 1194, 700, 1232), fill=ground)
    lay(screen, lantern("buddy", 18, k).crop((8, 7, 27, 29)), 23, 576, 2)
    cape = hero(4)[0].image()
    hang(screen, cape.crop(cape.getbbox()), 42, 501, 1.9)
    hang(screen, art.on_its_own("map-poncho"), 42, 664, 2.3)
    label(screen, "Firefly keeper", 78, 583.5, 17, anchor="lm")
    label(screen, "18 / 30 fireflies  ·  Firefly lantern", 78, 605, 15, "Signika-Medium", "#e3c0bd", "lm")
    return screen


def reward(k):
    """The thirtieth: night falls and all thirty come out."""
    screen = base("receipt")
    scene = screen.crop((0, 342, 780, 832))
    screen.paste(ImageChops.multiply(scene, Image.new("RGBA", scene.size, (88, 98, 160, 255))), (0, 342))
    glow = Image.new("RGBA", (98, 61))
    px = glow.load()
    for y in range(61):
        for x in range(98):
            r = math.hypot(x - 61, y - 24)
            if r < 34 and (r < 26 or (x + y) % 2):
                px[x, y] = (255, 200, 90, round(95 * (1 - r / 36)))
    screen.alpha_composite(glow.resize((784, 488), N).crop((0, 0, 780, 488)), (0, 342))
    stand(screen, "firefly-lantern", k // 3, 132, 228, 6, PLAYER)
    for i in range(GOAL):
        t = TAU * (k / COUNT + i / GOAL * 3)
        rx, ry = 70 + (i * 37) % 105, 30 + (i * 23) % 70
        x, y = 195 + rx * math.cos(t), 296 + ry * math.sin(t + i)
        if 180 < y < 408 and not (136 < x < 254 and 244 < y < 380) and (k + i * 5) % COUNT > 3:
            fly(screen, x, y, 6 if i % 3 else 8)
    ground = screen.getpixel((40, 1100))
    ImageDraw.Draw(screen).rectangle((60, 890, 720, 1080), fill=ground)
    label(screen, "Firefly lantern", 195, 469, 34, "Jersey20")
    label(screen, "30 fireflies. The lantern is yours.", 195, 518, 16, "Signika-Medium", "#6fe0a8")
    return screen


def page(k):
    sheet = Image.new("RGB", (3 * 610 + 25, 1316), "#10131f")
    for n, draw in enumerate((collected, statistics, reward)):
        image = draw(k).convert("RGB").resize((585, 1266), Image.Resampling.LANCZOS)
        mask = Image.new("L", image.size)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, 584, 1265), 48, fill=255)
        sheet.paste(image, (25 + n * 610, 25), mask)
    return sheet


if __name__ == "__main__":
    frames = [page(k) for k in range(COUNT)]
    frames[9].save(OUT / "fireflies.png", optimize=True)
    small = frames[9].resize((927, 658))
    dyes = [art.PAL[key] for key in "4^gGqO51w"]
    palette = Image.new("P", (1, 1))
    palette.putpalette(small.quantize(256 - len(dyes), method=Image.Quantize.MEDIANCUT).getpalette()[:(256 - len(dyes)) * 3] + [v for c in dyes for v in c])
    flat = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
    flat[0].save(OUT / "fireflies.gif", save_all=True, append_images=flat[1:], duration=100, loop=0)
