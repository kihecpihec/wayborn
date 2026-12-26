# Draws the new symbols and buttons for the wardrobe mockups into art/. Everything else in the mockups is the app's own art.
# Run: python3 design/places/wardrobe/build_art.py. One drawn pixel is 2 pt; files are 2x (4 px to a drawn pixel).
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
HERE = Path(__file__).resolve().parent; ROOT = HERE.parents[2]; APP = ROOT / "prototype/map/assets"
# sticker(), bevel() and shape() are the Map's own, so the outline and the light are the same.
source = (HERE.parent / "map/build_open.py").read_text().splitlines()
sys.path.insert(0, str(HERE.parent))
from pixel import *
import pixel
I = hx(INK); HERE = Path(__file__).resolve().parent  # pixel.py has a HERE of its own
pick = lambda start, end: "\n".join(source[next(i for i, l in enumerate(source) if l.startswith(start)):next(i for i, l in enumerate(source) if l.startswith(end))])
exec(pick("def dil", "GOLD=")); exec(pick("def shape", "def check"))
CELLS = {"trail_jacket": 15, "rain_slicker": 15, "climber": 11, "straw_hat": 23, "star_beanie": 17, "gold_cap": 17, "goggle_cap": 17, "meadow_dress": 15, "duster": 17, "overalls": 13, "flower_crown": 15}
def item(id):
    path = next(p for p in (APP / f"ui/items/{id}.png", APP / f"clothes/items/{id}.png") if p.exists())
    im = Image.open(path).convert("RGBA").resize((CELLS[id],) * 2, Image.NEAREST); return im.crop(im.getbbox())
def put(im, id, x, y): a = item(id); im.alpha_composite(a, (x, y)); return a.size
def out(im, name): im.resize((im.width * 4, im.height * 4), Image.NEAREST).save(HERE / "art" / f"{name}.png", optimize=True); print(name, im.width * 2, im.height * 2)
blank = lambda w, h: Image.new("RGBA", (w, h), (0, 0, 0, 0))
rect = lambda d, b, c: d.rectangle(b, fill=hx(c))


def rail():
    """A clothes rail with your jacket, a dress and a cap on the post."""
    im = blank(36, 33); d = ImageDraw.Draw(im)
    for x in (3, 31): rect(d, (x, 6, x + 1, 30), "#a8713f"); d.line((x, 6, x, 30), fill=hx("#dba066"))
    rect(d, (0, 31, 7, 32), "#8a5530"); rect(d, (28, 31, 35, 32), "#8a5530"); rect(d, (3, 26, 32, 27), "#8a5530"); d.line((3, 26, 32, 26), fill=hx("#b87a42"))
    rect(d, (5, 7, 30, 25), "#4c7f92"); d.rectangle((5, 21, 30, 25), fill=hx("#3d6a80"))
    rect(d, (1, 5, 34, 6), "#a8713f"); d.line((1, 5, 34, 5), fill=hx("#dba066"))
    for x in (11, 24): d.line((x, 7, x, 9), fill=hx("#e8eefb"))
    put(im, "trail_jacket", 5, 10); put(im, "meadow_dress", 18, 10)
    return im


CREAM = ("#fff6e4", "#ffffff", "#cdb894")
def undo(d, z):
    d.arc([5 * z, 5 * z, 26 * z, 25 * z], -95, 130, fill=255, width=int(5.4 * z)); d.rectangle([9 * z, 5 * z, 16 * z, int(10.4 * z)], fill=255); d.polygon([(0, int(7.7 * z)), (11 * z, -1 * z), (11 * z, 16 * z)], fill=255)
def turn(d, z):
    """Today's round arrow, in the Map's cream."""
    d.arc([2 * z, 4 * z, 26 * z, 28 * z], -20, 275, fill=255, width=int(5.4 * z)); d.polygon([(14 * z, 0), (14 * z, 13 * z), (23 * z, 6.5 * z)], fill=255)
def lock():
    im = blank(9, 11); d = ImageDraw.Draw(im); d.rectangle((2, 0, 6, 5), outline=hx("#f3e3dc")); d.rectangle((0, 4, 8, 10), fill=hx("#f3e3dc")); d.line((0, 10, 8, 10), fill=hx("#c9a9a2")); d.rectangle((4, 6, 4, 8), fill=hx("#33202e")); return im
def cup():
    """An achievement."""
    im = blank(13, 13); d = ImageDraw.Draw(im)
    rect(d, (3, 0, 9, 6), "#ffce51"); d.rectangle((1, 1, 11, 4), outline=hx("#d98a2b")); rect(d, (3, 0, 9, 6), "#ffce51"); rect(d, (4, 7, 8, 7), "#ffce51"); rect(d, (6, 8, 6, 9), "#d98a2b"); rect(d, (3, 10, 9, 12), "#8a5530"); d.line((3, 10, 9, 10), fill=hx("#b87a42")); d.line((4, 1, 4, 5), fill=hx("#fff0b8")); d.line((9, 1, 9, 6), fill=hx("#d98a2b")); return im

def what():
    """The question mark on something secret."""
    rows = ("..KKKKK..", ".KGGGGGK.", "KGGKKKGGK", "KGGK.KGGK", ".KK.KGGGK", "...KGGGK.", "...KGGK..", "...KDDK..", "....KK...", "...KGGK..", "...KDDK..", "....KK...", ".........")
    im = blank(9, 13); c = {"K": I, "G": hx("#ffce51"), "D": hx("#d98a2b")}
    for j, r in enumerate(rows):
        for i, p in enumerate(r):
            if p in c: im.putpixel((i, j), c[p])
    return im
def big_cup():
    """An achievement: opens the cabinet."""
    im = blank(26, 28); d = ImageDraw.Draw(im)
    for x0, x1 in ((1, 8), (17, 24)): d.rectangle((x0, 3, x1, 11), outline=hx("#d98a2b")); d.rectangle((x0 + 1, 4, x1 - 1, 10), outline=hx("#ffce51"))
    rect(d, (5, 0, 20, 12), "#ffce51"); rect(d, (6, 13, 19, 14), "#ffce51"); rect(d, (8, 15, 17, 16), "#ffce51"); rect(d, (11, 17, 14, 21), "#d98a2b")
    d.line((5, 0, 20, 0), fill=hx("#fff0b8")); rect(d, (6, 1, 7, 11), "#fff0b8"); rect(d, (18, 1, 20, 12), "#d98a2b"); rect(d, (8, 16, 17, 16), "#d98a2b")
    rect(d, (6, 22, 19, 27), "#8a5530"); d.line((6, 22, 19, 22), fill=hx("#dba066")); rect(d, (6, 26, 19, 27), "#5a332c")
    for x, y in ((12, 4), (13, 4), (11, 6), (12, 5), (13, 5), (14, 6), (12, 6), (13, 6), (12, 7), (13, 7), (12, 8), (13, 8)): d.point((x, y), fill=hx("#fff6d2"))
    return im
def signpost():
    """The road ahead: opens the level rewards."""
    im = blank(28, 30); d = ImageDraw.Draw(im)
    rect(d, (12, 0, 15, 29), "#a8713f"); d.line((12, 0, 12, 29), fill=hx("#dba066")); rect(d, (15, 0, 15, 29), "#6d4034")
    for y, pts, c in ((3, ((3, 0), (23, 0), (27, 4), (23, 8), (3, 8)), ("#ffce51", "#fff0b8", "#d98a2b")), (15, ((4, 0), (24, 0), (24, 8), (4, 8), (0, 4)), ("#dba066", "#f0c48c", "#a8713f"))):
        p = [(x, y + v) for x, v in pts]; d.polygon([(a, b) for a, b in p], fill=hx(c[0]), outline=I); d.line((p[0][0] + 1, y + 1, p[1][0] - 1, y + 1), fill=hx(c[1])); d.line((p[0][0] + 1, y + 7, p[1][0] - 1, y + 7), fill=hx(c[2])); d.line((8, y + 4, 19, y + 4), fill=hx("#8a5530"))
    return im
def picture(path, cells):
    im = Image.open(path).convert("RGBA"); im = im.resize((im.width // cells, im.height // cells), Image.NEAREST); return im.crop(im.getbbox())
GOLD = ("#ffce51", "#fff0b8", "#d98a2b"); WOOD = ("#c98a52", "#eab87c", "#8a5530"); BLUE = ("#4fa8dc", "#a5dcf5", "#2f78ab"); RED = ("#e85c4a", "#ff9a80", "#b83f3c"); LEAF = ("#69b35a", "#a5dc86", "#437f3f")
# One symbol for each page, each in its own colors.
def shirt():
    """Customize: a blue shirt with cream cuffs and a gold star."""
    im = bevel(shape(30, 27, lambda d, z: d.polygon([(x * z, y * z) for x, y in ((10, 0), (12, 4), (18, 4), (20, 0), (30, 5), (27, 13), (22, 11), (22, 27), (8, 27), (8, 11), (3, 13), (0, 5))], fill=255)), *BLUE, d=2).copy(); px = im.load()
    for y in range(5, 15):
        for x in range(30):
            u = min(x, 29 - x)
            if u < 7 and px[x, y][3] and 8 * u - 3 * (y - 5) < 21: px[x, y] = hx("#fff6e4" if x < 15 else "#e3d3b4")
    d = ImageDraw.Draw(im)
    for y, a, b in ((12, 14, 15), (13, 14, 15), (14, 11, 18), (15, 12, 17), (16, 13, 16), (17, 12, 17), (18, 11, 13), (18, 16, 18)): rect(d, (a, y, b, y), "#ffce51")
    d.line((14, 12, 14, 15), fill=hx("#fff0b8"))
    return im
def market():
    """Shop: the trader's red and cream roof over a wooden front."""
    im = blank(30, 27); d = ImageDraw.Draw(im); rect(d, (3, 9, 26, 26), "#c98a52"); rect(d, (3, 25, 26, 26), "#8a5530"); rect(d, (25, 9, 26, 26), "#a8713f"); rect(d, (3, 9, 3, 24), "#eab87c")
    rect(d, (6, 15, 13, 26), "#5a332c"); rect(d, (7, 16, 12, 26), "#2e7f86"); rect(d, (7, 16, 12, 16), "#6cc4bd"); rect(d, (11, 21, 11, 22), "#ffce51")
    rect(d, (16, 15, 24, 22), "#5a332c"); rect(d, (17, 16, 23, 20), "#ffe58c"); rect(d, (17, 21, 23, 21), "#eab87c"); rect(d, (20, 16, 20, 20), "#5a332c")
    for y in range(12):
        inset = max(0, 4 - y // 2)
        for x in range(inset, 30 - inset):
            k = min(4, (x - inset) * 5 // (30 - 2 * inset)); red = k % 2 == 0; a = inset + k * (30 - 2 * inset) / 5; e = min(x - a, a + (30 - 2 * inset) / 5 - 1 - x)
            if y == 11 and e < 1.1: continue
            light, face, dark = ("#ff9a80", "#e85c4a", "#b83f3c") if red else ("#ffffff", "#fff0d2", "#dcc49a")
            d.point((x, y), fill=hx(light if y == 0 else dark if y > 8 else face))
    return im
def bars():
    """Stats: a red, a yellow and a green bar."""
    im = blank(28, 27)
    for x, h, c in ((0, 12, RED), (10, 20, GOLD), (20, 27, LEAF)): im.alpha_composite(bevel(shape(8, h, lambda d, z: d.rectangle((0, 0, 8 * z, 40 * z), fill=255)), *c, d=2), (x, 27 - h))
    return im
def coin(n):
    """The app's coin, with an ink outline of its own."""
    im = bevel(shape(n, n, lambda d, z: d.ellipse([0, 0, n * z - 1, n * z - 1], fill=255)), "#ffce51", "#fff0b8", "#d98a2b", d=2); d = ImageDraw.Draw(im); m = n // 2
    for k in range(-(n // 5), n // 5 + 1): x = m - 1 - round(k / 2); rect(d, (x, m + k, x + 1, m + k), "#98691d"); d.point((x - 1, m + k), fill=hx("#fff6d2"))
    return im
def inked(im):
    """An ink outline and nothing else: for a symbol inside a colored box."""
    big = blank(im.width + 2, im.height + 2); mask = im.getchannel("A")
    for a, b in ((0, 1), (2, 1), (1, 0), (1, 2)): big.paste(Image.new("RGBA", im.size, I), (a, b), mask)
    big.alpha_composite(im, (1, 1)); return big
def small_market():
    im = blank(16, 14); d = ImageDraw.Draw(im); rect(d, (1, 6, 14, 13), "#c98a52"); rect(d, (1, 13, 14, 13), "#8a5530"); rect(d, (3, 8, 6, 13), "#2e7f86"); rect(d, (9, 8, 12, 11), "#ffe58c")
    for y in range(6):
        inset = max(0, 2 - y)
        for x in range(inset, 16 - inset):
            red = (x // 3) % 2 == 0 if x < 15 else False
            if y == 5 and x % 3 == 2: continue
            d.point((x, y), fill=hx(("#ff9a80", "#e85c4a", "#b83f3c")[0 if y == 0 else 2 if y > 3 else 1] if red else ("#ffffff", "#fff0d2", "#dcc49a")[0 if y == 0 else 2 if y > 3 else 1]))
    return im
for n, im in (("shirt", shirt()), ("market", market()), ("bars", bars()), ("cup", big_cup()), ("sign", signpost())): out(sticker(im), f"{n}-big")
out(inked(coin(16)), "coin-mini"); out(inked(small_market()), "market-mini")
# The Profile's symbols: 22 x 20 drawn pixels, quiet colors, an ink outline and no rim.
def jacket():
    """Customize: a jacket over a shirt, on a hanger."""
    im = blank(22, 20); d = ImageDraw.Draw(im); f, l, s = "#41608c", "#6c8db8", "#2b4266"
    d.polygon([(7, 3), (14, 3), (18, 5), (21, 13), (18, 15), (16, 11), (16, 19), (5, 19), (5, 11), (3, 15), (0, 13), (3, 5)], fill=hx(f))
    d.line((7, 3, 3, 5), fill=hx(l)); d.line((3, 5, 0, 12), fill=hx(l)); d.line((14, 3, 18, 5), fill=hx(l)); d.line((5, 19, 16, 19), fill=hx(s)); d.line((16, 11, 16, 19), fill=hx(s)); d.line((5, 11, 5, 18), fill=hx(s)); d.line((18, 6, 20, 12), fill=hx(s))
    for y in range(3, 20): a, b = (8, 13) if y < 6 else (9, 12); rect(d, (a, y, b, y), "#efe2c8" if y > 4 else "#d2c09c")
    rect(d, (12, 6, 12, 19), "#d2c09c")
    for y in range(3, 9): d.point((7 + (y - 3) // 2, y), fill=hx(s)); d.point((14 - (y - 3) // 2, y), fill=hx(s))
    for y in (10, 14): d.point((8, y), fill=hx("#e0b04a")); d.point((13, y), fill=hx("#e0b04a"))
    rect(d, (6, 15, 7, 15), s); rect(d, (14, 15, 15, 15), s)
    d.line((10, 2, 11, 2), fill=hx("#c9d3e6")); d.point((12, 1), fill=hx("#c9d3e6")); d.line((10, 0, 11, 0), fill=hx("#c9d3e6"))
    return im
def shopfront():
    """Shop: the little shop from "Not yours yet", with room for a counter."""
    im = blank(22, 20); d = ImageDraw.Draw(im); rect(d, (2, 8, 19, 19), "#c08450"); rect(d, (2, 8, 2, 18), "#dca872"); rect(d, (19, 8, 19, 19), "#9a673c"); rect(d, (2, 19, 19, 19), "#7d4c2c")
    rect(d, (4, 11, 8, 19), "#5a332c"); rect(d, (5, 12, 8, 19), "#2e7f86"); d.point((7, 16), fill=hx("#ffce51")); rect(d, (11, 11, 17, 15), "#5a332c"); rect(d, (12, 12, 16, 14), "#ffdf8a"); rect(d, (10, 16, 18, 16), "#dca872")
    for y in range(9):
        inset = max(0, 3 - y)
        for x in range(inset, 22 - inset):
            k = min(4, (x - inset) * 5 // (22 - 2 * inset)); w = (22 - 2 * inset) / 5; e = min(x - inset - k * w, (k + 1) * w - 1 - (x - inset))
            if y == 8 and e < .9: continue
            d.point((x, y), fill=hx((("#ef9079", "#d2584a", "#a33c37") if k % 2 == 0 else ("#fff6e4", "#f1e0be", "#cdb58c"))[0 if y == 0 else 2 if y > 5 else 1]))
    return im
def chart():
    """Stats: three bars on their line, each a little taller."""
    im = blank(22, 20); d = ImageDraw.Draw(im)
    for x, h, (f, l, s) in ((1, 7, ("#d2584a", "#ef9079", "#a33c37")), (8, 12, ("#e8b44a", "#fbdc92", "#b98230")), (15, 17, ("#6fae72", "#a3d49c", "#477a50"))): rect(d, (x, 18 - h, x + 5, 17), f); rect(d, (x, 18 - h, x + 5, 18 - h), l); rect(d, (x, 18 - h, x, 17), l); rect(d, (x + 5, 19 - h, x + 5, 17), s)
    rect(d, (0, 18, 21, 19), "#efe2c8"); rect(d, (0, 19, 21, 19), "#cdb58c")
    return im
def trophy():
    """Collection: a cup in older gold."""
    im = blank(22, 20); d = ImageDraw.Draw(im); f, l, s = "#e0aa40", "#f8dc92", "#a87428"
    for a, b in ((1, 6), (15, 20)): d.rectangle((a, 2, b, 8), outline=hx(s)); 
    d.line((1, 2, 6, 2), fill=hx(f)); d.line((1, 2, 1, 7), fill=hx(f))
    rect(d, (5, 0, 16, 8), f); rect(d, (6, 9, 15, 10), f); rect(d, (8, 11, 13, 11), s); rect(d, (10, 12, 11, 15), s); rect(d, (5, 0, 16, 0), l); rect(d, (6, 1, 7, 8), l); rect(d, (14, 1, 16, 8), s); rect(d, (13, 9, 15, 10), s)
    rect(d, (6, 16, 15, 19), "#7d4c2c"); rect(d, (6, 16, 15, 16), "#b87a48"); rect(d, (9, 18, 12, 18), "#e0aa40")
    return im
for n, im in (("shirt", jacket()), ("market", shopfront()), ("bars", chart()), ("cup", trophy())): out(inked(im), f"{n}-mid")
# The approved tent, drawn by the Profile's own code, with room for six pieces in place of the rail with two hooks.
def tents():
    pixel.art_folder(__file__)
    code = (HERE.parent / "profile/build_profile.py").read_text(); code = code[code.index("def tent(name"):code.index('tent("tent");')]
    a = code.index("        for x in(5,34)"); b = code.index("    d.rectangle((66,74,95,94)", a)
    # Two ways to keep six pieces, three on each rod, in columns 1 to 42. Rows above 39 stand behind the buttons.
    rack = """        ell(im,21,94,22,2,"#3b2130")
        d.rectangle((2,87,40,90),fill=hx(INK)); d.rectangle((3,87,39,88),fill=hx("#c98a4e")); d.line((3,87,39,87),fill=hx("#ecb878"))
        for x in(2,38):
            d.rectangle((x-1,42,x+3,94),fill=hx(INK)); d.rectangle((x,43,x+2,93),fill=hx("#a86c40")); d.line((x,43,x,93),fill=hx("#ecb878")); d.line((x+2,43,x+2,93),fill=hx("#7d4a30"))
            d.rectangle((x-1,40,x+3,43),fill=hx(INK)); d.rectangle((x,40,x+2,42),fill=hx("#ffce51")); d.point((x,40),fill=hx("#fff3b8")); d.line((x,42,x+2,42),fill=hx("#d98a2b"))
        for y in(45,66): d.rectangle((5,y-1,37,y+2),fill=hx(INK)); d.rectangle((5,y,37,y+1),fill=hx("#c98a4e")); d.line((5,y,37,y),fill=hx("#ecb878"))
        d.rectangle((7,81,20,87),fill=hx(INK)); d.rectangle((8,82,19,86),fill=hx("#4f86c0")); d.line((8,82,19,82),fill=hx("#86b4e0")); d.rectangle((10,82,10,86),fill=hx("#ecb878")); d.rectangle((17,82,17,86),fill=hx("#ecb878")); d.rectangle((12,79,15,80),fill=hx(INK)); d.rectangle((13,84,14,84),fill=hx("#ffce51"))
        d.rectangle((23,83,35,87),fill=hx(INK)); d.rectangle((24,84,34,84),fill=hx("#ef9079")); d.rectangle((24,85,34,85),fill=hx("#fff3d2")); d.rectangle((24,86,34,86),fill=hx("#d2584a"))
"""
    closet = """        ell(im,21,95,22,2,"#3b2130")
        d.rectangle((1,43,41,93),fill=hx(INK)); d.rectangle((2,43,40,92),fill=hx("#a86c40")); d.line((2,43,2,92),fill=hx("#ecb878")); d.line((40,43,40,92),fill=hx("#7d4a30"))
        d.rectangle((0,40,42,43),fill=hx(INK)); d.rectangle((1,41,41,42),fill=hx("#c98a4e")); d.line((1,41,41,41),fill=hx("#ecb878"))
        for b in(44,62):
            d.rectangle((4,b,38,b+16),fill=hx("#84566c")); d.rectangle((4,b,38,b+1),fill=hx("#5f3a50"))
            for y in range(b+4,b+16,4):
                for x in range(6+(y//4%2)*3,38,6): d.point((x,y),fill=hx("#9a6a80"))
            d.line((4,b+2,38,b+2),fill=hx("#ffce51")); d.line((4,b+17,38,b+17),fill=hx("#ecb878"))
        for x in(4,22): d.rectangle((x,81,x+16,91),fill=hx(INK)); d.rectangle((x+1,82,x+15,90),fill=hx("#c98a4e")); d.line((x+1,82,x+15,82),fill=hx("#ecb878")); d.line((x+1,90,x+15,90),fill=hx("#7d4a30")); d.rectangle((x+7,85,x+9,87),fill=hx(INK)); d.rectangle((x+7,85,x+9,86),fill=hx("#ffce51"))
        for x in(2,37): d.rectangle((x,93,x+3,95),fill=hx(INK))
"""
    b0 = code[b:].replace("ell(im,50,", "ell(im,54,")
    for name, new in (("tent-rack", rack), ("tent-closet", closet)):
        room = {**vars(pixel), "np": np, "O": str(HERE / "art") + "/", "END": "#33202e"}
        source = (HERE.parent / "profile/build_profile.py").read_text(); exec(source[source.index("def fade("):source.index("# ---- the camp stands")], room)
        exec(code[:a] + new + b0, room); room["tent"](name); print(name)
tents()
# For the Profile: what the numbers count, and the two small tools in the header.
def small_map():
    im = blank(20, 16); d = ImageDraw.Draw(im)
    for k, (x, y, c, l) in enumerate(((0, 1, "#b9dcc0", "#d6eed8"), (7, 0, "#f3e2b4", "#fff3d2"), (14, 1, "#b7cdea", "#d6e4f6"))): w = 6 if k < 2 else 5; rect(d, (x, y, x + w, y + 14), c); rect(d, (x, y, x + w, y), l)
    for x, y in ((3, 10), (5, 8), (7, 7), (9, 8), (11, 6), (13, 5)): d.point((x, y), fill=hx("#d2584a"))
    for x, y in ((15, 3), (17, 3), (16, 4), (15, 5), (17, 5)): d.point((x, y), fill=hx("#33191f"))
    d.line((3, 13, 5, 13), fill=hx("#6fae72")); d.line((16, 12, 18, 12), fill=hx("#4f86c0")); return im
def small_pencil():
    im = blank(10, 10); d = ImageDraw.Draw(im)
    for k in range(6): d.line((2 + k, 7 - k, 3 + k, 8 - k), fill=hx("#ffce51")); d.point((2 + k, 7 - k), fill=hx("#fff0b8")); d.point((3 + k, 8 - k), fill=hx("#d98a2b"))
    rect(d, (8, 0, 9, 1), "#ef9079"); d.point((7, 1), fill=hx("#e8eefb")); d.point((8, 2), fill=hx("#e8eefb")); rect(d, (1, 8, 1, 8), "#fff6e4"); d.point((0, 9), fill=I); return im
def small_gear():
    im = blank(13, 13); d = ImageDraw.Draw(im); f, l, s = "#e7dccb", "#ffffff", "#a8977f"
    for b in ((5, 0, 7, 12), (0, 5, 12, 7), (2, 2, 10, 10)): rect(d, b, f)
    for x, y in ((1, 2), (2, 1), (10, 1), (11, 2), (1, 10), (2, 11), (10, 11), (11, 10)): d.point((x, y), fill=hx(f))
    d.line((5, 0, 7, 0), fill=hx(l)); d.line((2, 2, 4, 2), fill=hx(l)); d.line((8, 2, 10, 2), fill=hx(l)); d.line((5, 12, 7, 12), fill=hx(s)); d.line((2, 10, 4, 10), fill=hx(s)); d.line((8, 10, 10, 10), fill=hx(s)); d.rectangle((4, 4, 8, 8), fill=hx(s)); d.rectangle((5, 5, 7, 7), fill=(0, 0, 0, 0)); return im
out(inked(small_map()), "map-small"); out(inked(picture(APP / "places/profile/trophy-steps@3x.png", 12)), "boot-small"); out(inked(small_pencil()), "pencil-small"); out(inked(small_gear()), "gear-small")
for n in ("loopkeeper", "pathfinder", "wayfarer"): out(sticker(picture(APP / f"progression/symbols/{n}.png", 12)), f"{n}-big")
out(what(), "what"); out(sticker(rail()), "rail-big");
out(sticker(bevel(shape(28, 26, undo), *CREAM, d=2)), "undo-big"); out(sticker(bevel(shape(28, 30, turn), *CREAM, d=2)), "turn-big")
out(lock(), "lock"); out(cup(), "cup")
