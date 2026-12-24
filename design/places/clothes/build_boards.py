"""Approved by Ismar on 24 December 2026: puts the animated pieces into screenshots of the app and draws the boards. Run after build_clothes.py.

source/ holds real screens of the app at 390 x 844 pt, 2x, with the character taken out and the new names filled in.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

import build_clothes as art

HERE = Path(__file__).resolve().parent
SRC, OUT = HERE / "source", HERE / "review"
FONTS = HERE.parents[2] / "prototype/map/assets/fonts"
PLAYER = dict(base="masculine", hair="crop", skin="peach", hair_colour="ink", outfit="trail-jacket")
CAP = dict(head="gold-cap")
N = Image.Resampling.NEAREST


def font(name, size):
    return ImageFont.truetype(str(next(FONTS.rglob(f"*{name}*.ttf"))), size)


def grown(image, scale):
    return image.resize((round(image.width * scale), round(image.height * scale)), N)


def base(name):
    return Image.open(SRC / f"{name}.png").convert("RGBA")


def stand(screen, piece, k, x, y, cell, look):
    """The character's own top left corner is at x, y in points."""
    image = grown(art.frame(piece, k, **look), cell * 2)
    layer = Image.new("RGBA", screen.size)
    layer.paste(image, (round((x - art.OX * cell) * 2), round((y - art.OY * cell) * 2)))
    screen.alpha_composite(layer)


def hang(screen, image, cx, top, cell, faded=False):
    image = grown(image, cell * 2)
    if faded:
        image.putalpha(image.getchannel("A").point(lambda v: v * 0.28))
    layer = Image.new("RGBA", screen.size)
    layer.paste(image, (round(cx * 2 - image.width / 2), round(top * 2)))
    screen.alpha_composite(layer)


def tile(screen, piece, k, look):
    """The small "on the map" picture beside the name."""
    x, y, side = 40, 1112, 96
    image = grown(art.map_frame(piece, k, **look), 4.4)
    box = Image.new("RGBA", (side, side))
    box.paste(image, (round(side / 2 - (art.MX + 6.5) * 4.4), round(side - 6 - (art.MY + 15) * 4.4)))
    screen.alpha_composite(box, (x, y))


def shop(kind, piece, k):
    clean = base(f"shop-{kind}")
    screen = clean.copy()
    look = {**PLAYER, **({} if kind == "head" else CAP)}
    stand(screen, piece, k, 55, 404, 4, look)
    for box in ((280, 700, 600, 834), (334, 880, 780, 1040)):  # the bubble and the counter stand in front
        screen.paste(clean.crop(box), box[:2])
    if kind == "outfit":
        hang(screen, art.avatar.garment("duster"), 65, 236, 3)
        hang(screen, art.avatar.garment("starlight-gown"), 187, 236, 3)
        hang(screen, art.on_its_own(piece), 309, 236, 3, True)
    elif kind == "pack":
        hang(screen, Image.open(FONTS.parent / "ui/items/map_tube_pack.png").convert("RGBA"), 83, 218, 1 / 3)
        hang(screen, art.on_its_own(piece), 205, 236, 2.5, True)
        hang(screen, Image.open(FONTS.parent / "ui/items/lantern_pack.png").convert("RGBA").crop((0, 0, 204, 228)), 324, 218, 1 / 3)
    else:
        crown = [list("." * 21) for _ in range(3)]
        for j, line in enumerate(art.avatar.HEADWEAR["flower-crown"]["front"].values()):
            crown[j] = list(line)
        hang(screen, art.avatar.c.draw(art.avatar.outlined(crown), art.avatar.PAL, 1), 102, 246, 3)
        hang(screen, art.on_its_own("rain-cloud"), 210, 236, 3)
        hang(screen, art.on_its_own(piece), 317, 236, 3, True)
    tile(screen, piece, k, look)
    return screen


def camp(k):
    screen, bare, pet = base("camp-bare"), base("camp-bare"), base("camp")
    stand(screen, "wind-cape", k, 149, 284, 4, {**PLAYER, **CAP})
    mask = np.abs(np.asarray(pet).astype(int) - np.asarray(bare)).sum(axis=2) > 0
    screen.paste(pet, (0, 0), Image.fromarray((mask * 255).astype(np.uint8)))
    return screen


def achievements(k):
    screen = base("achievements")
    for n, piece in enumerate(("wind-cape", "firefly-lantern", "map-poncho")):
        image = art.on_its_own(piece)
        cell = min(44 / image.width, 40 / image.height, 2.5)
        hang(screen, image, 42, 520 + n * 78 - image.height * cell / 2, cell)
    return screen


def reward(k):
    screen = base("receipt")
    stand(screen, "spark-runner", k, 132, 228, 6, PLAYER)
    return screen


def board(k):
    """All eight pieces, large and as the map shows them."""
    w, h = 372, 372
    page = Image.new("RGB", (4 * w + 40, 2 * h + 150), "#1b2f4f")
    d = ImageDraw.Draw(page)
    title, name, line = font("Jersey20", 44), font("Signika-Bold", 25), font("Signika-Medium", 19)
    groups = (("Earned with a goal", ("spark-runner", "wind-cape", "map-poncho", "firefly-lantern"),
               ("Close your first loop", "Finish 50 adventures", "Discover 5,000 places", "Collect 30 daily goals")),
              ("New in the shop", ("galaxy-coat", "glider-wings", "rain-cloud", "ember-crown"), ("500 coins", "600 coins", "450 coins", "550 coins")))
    for r, (head, pieces, how) in enumerate(groups):
        top = 20 + r * (h + 65)
        d.text((30, top), head, font=title, fill="#ffcb4a")
        for n, piece in enumerate(pieces):
            x, y = 24 + n * w, top + 56
            d.rounded_rectangle((x, y, x + w - 14, y + h - 14), 18, fill="#2f5d7c")
            page.paste(big := grown(art.frame(piece, k), 6), (x + 50, y + 8), big)
            d.rounded_rectangle((x + 218, y + 236, x + 346, y + 346), 12, fill="#97c878")
            small = grown(art.map_frame(piece, k), 5)
            page.paste(small, (x + 219, y + 233), small)
            d.text((x + 18, y + 252), art.PIECES[piece]["name"], font=name, fill="#ffffff")
            d.text((x + 18, y + 286), how[n], font=line, fill="#ffe08a")
    return page


def save(name, draw):
    frames = [draw(k).convert("RGB") for k in range(art.FRAMES)]
    frames[1].save(OUT / f"{name}.png", optimize=True)
    stack = Image.new("RGB", (frames[0].width, frames[0].height * 2))
    stack.paste(frames[0], (0, 0)); stack.paste(frames[4], (0, frames[0].height))
    dyes = sorted({colour for colour in art.PAL.values() if colour})  # the sprites keep their exact colors in the GIF
    room = 256 - len(dyes)
    palette = Image.new("P", (1, 1))
    palette.putpalette(stack.quantize(room, method=Image.Quantize.MEDIANCUT).getpalette()[:room * 3] + [v for colour in dyes for v in colour])
    flat = [f.quantize(palette=palette, dither=Image.Dither.NONE) for f in frames]
    flat[0].save(OUT / f"{name}.gif", save_all=True, append_images=flat[1:], duration=200, loop=0, optimize=False)


def row(*screens):
    """Screens beside each other at 1.5x."""
    def draw(k):
        page = Image.new("RGB", (len(screens) * 610 + 25, 1316), "#10131f")
        for n, screen in enumerate(screens):
            image = screen(k).convert("RGB").resize((585, 1266), Image.Resampling.LANCZOS)
            mask = Image.new("L", image.size)
            ImageDraw.Draw(mask).rounded_rectangle((0, 0, 584, 1265), 48, fill=255)
            page.paste(image, (25 + n * 610, 25), mask)
        return page
    return draw


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    save("clothes", board)
    save("shop", row(lambda k: shop("outfit", "galaxy-coat", k), lambda k: shop("pack", "glider-wings", k), lambda k: shop("head", "ember-crown", k)))
    save("goals", row(achievements, reward, camp))
