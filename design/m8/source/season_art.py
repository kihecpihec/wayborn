"""PROPOSAL (needs owner approval): Founding season cosmetics for M8 (D27), drawn with the approved layered character system.

Run: python3 -I design/m8/source/season_art.py  (needs Pillow)

Three season-specific items, appearance only: the cap (head, participation), the pennant (pack, podium) and the laurel
(head, champion). They reuse design/assets/cosmetics/source/{art,mini2,character}.py unchanged: the same 21x26 grid, the same
layer order, the same outline rules, the same palette plus four season colours (frost blues). Nothing in the existing source
is edited; this file only adds new definitions on top of it and refuses to write unless the default look still reproduces.
"""

import sys
import types
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / "art"
SOURCE = HERE.parent.parent / "assets" / "cosmetics" / "source"


def load(name, replacements=()):
    code = (SOURCE / f"{name}.py").read_text()
    for old, new in replacements:
        assert old in code, old
        code = code.replace(old, new)
    module = types.ModuleType(name)
    module.__file__ = str(SOURCE / f"{name}.py")
    sys.modules[name] = module
    exec(compile(code, str(SOURCE / f"{name}.py"), "exec"), module.__dict__)
    return module


ch = load("character")  # loads art.py and mini2.py itself
art, mini2 = ch.art, ch.mini2
W = art.W

# Season 1 colours ("frost"): deep blue felt, lighter felt, ice highlight and a dark edge. Letters unused by the shipped palettes.
SEASON = {"U": (34, 86, 130), "u": (66, 136, 186), "j": (176, 226, 238)}
for key in SEASON:
    assert key not in art.PAL and key not in ch.EXTRA, key
art.PAL.update(SEASON)

# ------------------------------------------------------------------ cap (head): the gold cap in frost blue with a gold pin
CAP = [[{"g": "U", "G": "u", "c": "j", "q": "j"}.get(c, c) for c in row] for row in art.HATS["gold-cap"]]
CAP[5][14] = "g"  # the pin
CAP[6][15] = "q"
art.HATS["season-cap"] = CAP
ch.HATS.append("season-cap")
mini2.HATS["season-cap"] = ["...UUUUU...", "..UUUUUUU..", ".UUUjUUUg..", ".uuuuuuuug."]

# ------------------------------------------------------------------ laurel (head): a gold wreath above the hair, like the crown
LAUREL = {
    1: ".......gGgGgGg.......",
    2: ".....gGg.......gGg...",
    3: "....gGg.........gGg..",
    4: "...gGg...........gGg.",
    5: "...gGg...........gGg.",
    6: "...gGg...........gGg.",
    7: "...gGg...........gGg.",
    8: "...gG.............Gg.",
}
MINI_LAUREL = ["...gGgGg...", ".gGg...gGg.", ".gG.....Gg.", ".g.......g."]

# ------------------------------------------------------------------ pennant (pack): a pole behind the shoulder, a flag above the head
PENNANT_BACK = [(0, 17, "O"), (0, 18, "g"), (0, 19, "O")]
for j in range(1, 18):  # a pole behind the right shoulder; the flag hangs from its top, right of the head
    PENNANT_BACK += [(j, 17, "B")] + ([(j, 16, "O")] if j < 4 or j > 12 else [])
FLAG = {
    1: ".................OOOO",
    2: ".................OUUO",
    3: ".................OUjO",
    4: ".................OUgO",
    5: ".................OUUO",
    6: ".................OOUO",
    7: "..................OO.",
}
art.PACKS["season-pennant"] = dict(front=[(j, 7, "U") for j in range(15, 19)] + [(j, 13, "U") for j in range(15, 19)] + [(17, 7, "g"), (17, 13, "g")],
                                   back=PENNANT_BACK)
ch.MINI_STRAPS["season-pennant"] = "U"


def layer(rows):
    return ch.layer(rows)


def large_sprite(base, item=None, scale=12, **extra):
    look = dict(base=base, head="gold-cap", pack="daypack", **extra)
    if item == "cap":
        look["head"] = "season-cap"
    elif item == "pennant":
        look["pack"] = "season-pennant"
    elif item == "laurel":
        look["head"] = "none"
    grid = ch.compose(**look)
    if item == "pennant":  # the flag overlays the free rows above the head, left of the pole
        ch.paint(grid, [(j, i, c) for j, i, c in layer(FLAG) if grid[j][i] == "."])
    if item == "laurel":
        ch.paint(grid, layer(LAUREL))
    return ch.draw(grid, ch.palette(), scale)


def mini_sprite(base, item=None, scale=10, **extra):
    hair = ch.DEFAULT_HAIR[base]
    head = "season-cap" if item == "cap" else "gold-cap"
    grid = mini2.build(head, ch.MINI_OUTFITS["trail-jacket"])
    if item == "laurel":
        grid[:4] = [list(r) for r in MINI_LAUREL]
    face, more = ch.MINI_FACE[hair]
    grid[4:7] = [list(r) for r in face]
    for j, i in more:
        grid[j][i] = "h"
    strap = "U" if item == "pennant" else ch.MINI_STRAPS["daypack"]
    for row_ in (7, 8):
        grid[row_][2] = grid[row_][8] = strap
    if item == "pennant":  # a pole on the right and a small flag over the hat
        for j in range(0, 10):
            grid[j][10] = "B"
        grid[0][8] = grid[0][9] = "U"
        grid[1][8] = grid[1][9] = "u"
    pal = ch.palette()
    pal["V"], pal["F"] = art.PAL["V"], art.PAL["F"]
    return ch.draw(mini2.outline(grid), pal, scale)


def icon(item, scale=12):
    """The item on its own, like the shop icons: the large sprite's hat or pack rows, cropped."""
    sprite = large_sprite("masculine", item, scale=1)
    base = large_sprite("masculine", None, scale=1)
    crop = Image.new("RGBA", sprite.size, (0, 0, 0, 0))
    for y in range(sprite.height):
        for x in range(sprite.width):
            if sprite.getpixel((x, y)) != base.getpixel((x, y)):
                crop.putpixel((x, y), sprite.getpixel((x, y)))
    box = crop.getbbox() or (0, 0, 1, 1)
    side = max(box[2] - box[0], box[3] - box[1]) + 2
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.alpha_composite(crop.crop(box), ((side - (box[2] - box[0])) // 2, (side - (box[3] - box[1])) // 2))
    return canvas.resize((side * scale, side * scale), Image.NEAREST)


def main():
    # The shipped default must still reproduce, or nothing is written (same guard as design/assets/cosmetics/source/character.py).
    ch.verify()
    OUT.mkdir(exist_ok=True)
    items = {"cap": "season-cap", "pennant": "season-pennant", "laurel": "season-laurel"}
    for item, name in items.items():
        for base in ch.BASES:
            large_sprite(base, item).save(OUT / f"{name}-{base}.png")
            mini_sprite(base, item).save(OUT / f"{name}-mini-{base}.png")
        icon(item).save(OUT / f"{name}-icon.png")
    for base in ch.BASES:
        large_sprite(base).save(OUT / f"base-{base}.png")
        mini_sprite(base).save(OUT / f"base-mini-{base}.png")
    # One contact sheet: three items x two bases, then the map sprite at 1x (13x15) and 6x.
    cell_w, cell_h = 260, 340
    sheet = Image.new("RGBA", (cell_w * 3, cell_h * 3), (30, 48, 82, 255))
    for col, (item, name) in enumerate(items.items()):
        for row, base in enumerate(ch.BASES):
            sprite = Image.open(OUT / f"{name}-{base}.png")
            sheet.alpha_composite(sprite.resize((sprite.width * 3 // 4, sprite.height * 3 // 4), Image.NEAREST), (col * cell_w + 20 + row * 10, row * cell_h + 15))
        for row, base in enumerate(ch.BASES):
            tiny = mini_sprite(base, item, scale=1)
            sheet.alpha_composite(tiny, (col * cell_w + 40 + row * 90, 2 * cell_h + 20))
            big = mini_sprite(base, item, scale=6)
            sheet.alpha_composite(big, (col * cell_w + 10 + row * 125, 2 * cell_h + 60))
    sheet.save(OUT / "season-cosmetics-sheet.png")
    print("written", len(list(OUT.glob("*.png"))), "images to", OUT)


if __name__ == "__main__":
    main()
