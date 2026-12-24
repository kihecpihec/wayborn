"""PROPOSAL (not approved): eight animated pieces for the 21 x 26 character. Needs Pillow and NumPy.

Run: python3 design/places/clothes/build_clothes.py [output folder]

Every piece is a loop of 8 frames of 200 ms on a 41 x 36 canvas with the character at 10,9, so capes, wings, rain and sparks
have room. Hair, hats and bodies come from ../avatar-options and are not changed. "still" is the frame for Reduce Motion.
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "avatar-options"))
sys.dont_write_bytecode = True
import build_art as avatar  # noqa: E402
from sprites import OUTFITS, rows  # noqa: E402

FRAMES, CW, CH, OX, OY = 8, 41, 36, 10, 9
PAL = {**avatar.PAL, "4": (255, 247, 200), "5": (232, 72, 60), "6": (150, 32, 44), "0": (38, 36, 50), "@": (116, 226, 255), "%": (60, 24, 78), "&": (206, 74, 168), "^": (196, 240, 96), "~": (58, 92, 214)}
avatar.PAL.update({key: PAL[key] for key in "4560@%&^~"})  # for garment()
INK = PAL["O"] + (255,)
TAU = 2 * math.pi


class Layer:
    """Pixels in the character's own coordinates; anything outside the canvas is dropped."""

    def __init__(self):
        self.a = np.zeros((CH, CW, 4), np.uint8)

    def dot(self, x, y, key, alpha=255):
        x, y = int(round(x)) + OX, int(round(y)) + OY
        if 0 <= x < CW and 0 <= y < CH and key != ".":
            self.a[y, x] = (*PAL[key], alpha)

    def stamp(self, lines, x, y):
        for j, line in enumerate(lines):
            for i, key in enumerate(line):
                self.dot(x + i, y + j, key)

    def outline(self):
        solid = self.a[..., 3] > 0
        near = np.zeros_like(solid)
        near[1:] |= solid[:-1]; near[:-1] |= solid[1:]; near[:, 1:] |= solid[:, :-1]; near[:, :-1] |= solid[:, 1:]
        self.a[near & ~solid] = INK
        return self

    def image(self):
        return Image.fromarray(self.a)


def put_outfit(name, body, mini):
    OUTFITS[name] = dict(name=name, kind=name, rows=rows(15, *body), mini=mini)


def phase(k):
    return TAU * k / FRAMES


# ------------------------------------------------------------------------------------------------ earned by a goal
def spark_runner(k):
    """A blue track suit with a lightning bolt. The soles light up and throw sparks."""
    lit = k % 4 in (0, 1)
    sole, bolt = ("4", "4") if lit else ("g", "g")
    put_outfit("spark", [
        "OwwqsssqwwO", "O~~~~q~~~~O", "O~~O~~~{0}~O~~O".format(bolt), "Ow~O~~{0}{0}~O~wO".format(bolt), "Ow~O~{0}{0}{0}~O~wO".format(bolt), "OskO~~{0}~~OksO".format(bolt),
        "OO~~{0}~~~OO"[:0] + "OO0000000OO", "Ow00000wO"[:0] + "Ow00O00wO", "OssO.OssO", f"O{sole}5O.O5{sole}O", f"{sole * 4}O.O{sole * 4}"],
        ["w~~sssss~~w", "~~.~~q~~.~~", "s..~qq~~..s", "...~~q~~...", "...00.00...", f".{sole * 3}...{sole * 3}."])
    front = Layer()
    for n in range(12):  # each spark leaps from a sole, spreads and goes out
        age = (k + n * 5) % FRAMES
        side = -1 if n % 2 else 1
        if age < 6:
            x = 10 + side * (5 + age * (0.8 + 0.3 * (n % 4)))
            y = 25 - age * (0.7 + 0.45 * (n % 3)) + age * age * 0.08
            front.dot(x, y, "44qgf5"[age])
            if age < 3:
                front.dot(x - side, y + 1, "qgf"[age])
    if lit:  # the ground catches the light
        for x in range(2, 19):
            if (x + k) % 2:
                front.dot(x, 26, "q", 150)
    return None, front


def wind_cape(k):
    """A red cape that never hangs still."""
    put_outfit("cape", [
        "O655sss556O", "O55556g5555O"[1:], "OzzO5z5z5OzzO", "OzyOzzyzzOyzO", "OskOzzyzzOksO", "OskOBBgBBOksO",
        "OO7770777OO", "O770O077O", "O77O.O77O", "ObBO.OBbO", "OOOO.OOOO"],
        [".55sssss55.", "zz.55g55.zz", "s..zzyzz..s", "...BBgBB...", "...77.77...", "...bb.bb..."])
    back, p = Layer(), phase(k)
    for x in range(4, 29):
        loose = max(0, x - 13)
        sway = min(1, loose / 6)
        top = 15 + 2.0 * math.sin(p - loose * 0.62) * sway - loose * 0.10
        low = 24 + 1.7 * math.sin(p - loose * 0.55 - 0.7) * max(sway, 0.25) - loose * 0.22
        if x == 28 and k % 2:
            continue
        for y in range(round(top), round(low) + 1):
            fold = math.sin(p - loose * 0.62 + 0.9 + (y - top) * 0.10)
            back.dot(x, y, "6" if fold < -0.35 or x < 13 else "5" if fold < 0.75 else "P")
        if x > 13:
            back.dot(x, round(low), "g")
    return back.outline(), None


ROUTE = [(4, 20), (5, 20), (6, 19), (7, 18), (8, 18), (9, 19), (10, 20), (11, 20), (12, 19), (13, 18), (14, 17), (15, 17)]


def map_coat(k):
    """A poncho cut from a map. The red route draws itself, then starts again."""
    put_outfit("map", [
        "OzzBsssBzzO", "OLzzzBgBzzaaO", "OLLvzzzzzzzaizO", "OzLvzzzzzzzzaazzO", "OzzzzzzzzzzzzaizO", "OzzzzLvzzzzzzzaaO",
        "OBtBtBtBtBtBtBtBO", "OOOOO777O777OOOOO", "O77O.O77O", "ObbO.ObbO", "OOOO.OOOO"],
        [".zzBsssBzz.", "LvzzBgBzzaz", "Lzzzzzzzzai", "zzzLvzzzzza", "BtBtBtBtBtB", "...bb.bb..."])
    front = Layer()
    drawn = min(len(ROUTE), (k + 1) * 2)
    for x, y in ROUTE[:drawn]:
        front.dot(x, y, "5")
    x, y = ROUTE[drawn - 1]
    if drawn < len(ROUTE):
        front.dot(x, y, "6")
    else:  # it has arrived
        for dx, dy in ((0, 1), (-1, 0), (1, 0), (-1, 2), (1, 2)):
            front.dot(x - 1 + dx, y - 1 + dy, "5" if k % 2 else "g")
    return None, front


def buddy(k):
    """The lantern buddy as it hangs on the staff: 11 x 13. It blinks, kicks its feet and laughs once in every loop."""
    if k in (4, 5):  # laughing
        face = ["OqwOqqqwOqO", "OqOOqqqOOqO", "O11qOOOq11O", "OgqqO5OqqgO"]
    elif k == 2:  # blinking
        face = ["OqqqqqqqqqO", "OqOOqqqOOqO", "O11qOqOq11O", "OgqqqOqqqgO"]
    else:
        face = ["OqwOqqqwOqO", "OqOOqqqOOqO", "O11qOqOq11O", "OgqqqOqqqgO"]
    feet = ["..OGO.OGO..", "..OO...OO.."] if k % 4 < 2 else ["..OGO.OGO..", "...OO.OO..."]
    return ["....OOO....", "...OgqgO...", "..OgqgggO..", ".OOOOOOOOO.", "OgqqqqqqqgO", *face, ".OOOOOOOOO.", "..OgggGGO..", *feet]


def firefly_lantern(k):
    """The lantern buddy on a staff. Fireflies follow it."""
    back, front, p = Layer(), Layer(), phase(k)
    for y in range(2, 26):
        back.dot(18, y, "B" if y % 5 else "b")
    for x in range(20, 26):
        back.dot(x, 0 if 20 < x < 25 else 1, "B")
    swing = -1 if math.sin(p) > 0.3 else 0
    glow = (6.6, 7.4, 7.0, 7.8, 6.6, 7.6, 7.0, 7.2)[k]
    back.outline()
    lamp = Layer()
    for x in range(14, 33):
        for y in range(-5, 22):
            r = math.hypot(x - 25 - swing * 0.6, y - 9)
            if r < glow + 2 and (r < glow or (x + y) % 2 == 0):
                lamp.dot(x, y, "q", 70 if r < glow - 1.5 else 38)
    body = Layer()
    body.stamp(buddy(k), 25 - 5 + swing, 2 + (k in (4, 5)))
    lamp = Image.alpha_composite(lamp.image(), back.image())
    lamp.alpha_composite(body.image())
    for n, (rx, ry, cx, cy) in enumerate(((13, 4, 10, 4), (11, 6, 9, 15), (6, 5, 24, 13), (12, 3, 8, 22), (5, 7, -3, 8))):
        t = p + n * 1.7
        x, y = cx + rx * math.cos(t), cy + ry * math.sin(t * (1 if n % 2 else -1))
        on = (k + n * 2) % FRAMES not in (6, 7)
        if on and not (4 <= x <= 16 and 8 <= y <= 15):  # never across the face
            front.dot(x, y, "4")
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                front.dot(x + dx, y + dy, "^", 130)
    return lamp, front


# ------------------------------------------------------------------------------------------------ sold in the shop
def nebula(x, y, k):
    p = phase(k)
    v = math.sin(x * 0.34 + y * 0.42 + p) + 0.7 * math.sin(y * 0.5 - x * 0.22 - p)
    return "N" if v < -0.8 else "%" if v < -0.1 else "J" if v < 0.65 else "p" if v < 1.2 else "&"


def galaxy_coat(k):
    """A long coat with a high collar. A nebula drifts through the cloth and the stars twinkle."""
    body = ["OMMgsssgMMO", "OMMMgNgMMMO", "OMMMMgNgMMMMO", "OMMOMgNgMOMMO", "OMMOggqggOMMO", "OskOMgNgMOksO",
            "OMMMMgNgMMMMO", "OMMMMgNgMMMMO", "OMMMMMgNgMMMMMO", "OgMMMgObOgMMMgO", "OOOOOOO.OOOOOOO"]
    mini = [".MMgsssgMM.", "MM.MgNgM.MM", "s..ggqgg..s", "..MMgNgMM..", ".MMMgNgMMM.", ".MMMg.gMMM."]
    fill = lambda lines, y0, scale: ["".join(nebula(((21 - len(r)) // 2 + i if scale == 1 else i * 2), (y0 + j) * scale, k) if ch == "M" else ch for i, ch in enumerate(r)) for j, r in enumerate(lines)]
    put_outfit("galaxy", fill(body, 15, 1), fill(mini, 7, 2))
    front = Layer()
    for x, y in ((4, 14), (5, 14), (4, 13), (16, 14), (15, 14), (16, 13)):
        front.dot(x, y, nebula(x, y, k))
    for x, y in ((3, 13), (3, 14), (17, 13), (17, 14), (4, 12), (16, 12)):
        front.dot(x, y, "O")
    for n, (x, y) in enumerate(((6, 17), (14, 16), (5, 22), (15, 23), (7, 21), (13, 21), (5, 19), (15, 18))):
        glint = (k + n * 3) % FRAMES
        if glint < 4:
            front.dot(x, y, "iw4i"[glint])
    for n, (x, y) in enumerate(((0, 17), (20, 20), (1, 24), (19, 12))):  # sparks of the night around the hem
        glint = (k + n * 2) % FRAMES
        if glint in (0, 1, 2):
            front.dot(x, y, "4")
            if glint == 1:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    front.dot(x + dx, y + dy, "j", 190)
    return None, front


def glider_wings(k):
    """Canvas wings on wooden ribs. They fold, open and beat once."""
    image = Image.new("RGBA", (CW, CH))
    d = ImageDraw.Draw(image)
    beat = math.sin(phase(k))
    for side in (1, -1):
        hx, hy = OX + 10 + side * 3, OY + 16
        tips = []
        for n, length in enumerate((17, 17, 15, 12)):
            angle = math.radians(-58 + n * 27 + beat * (20 - n * 3))
            tips.append((hx + side * length * math.cos(angle), hy + length * math.sin(angle)))
        edge = [(hx, hy)]
        for n, tip in enumerate(tips):
            edge.append(tip)
            if n < 3:  # the cloth hangs in between two ribs
                mx, my = (tip[0] + tips[n + 1][0]) / 2, (tip[1] + tips[n + 1][1]) / 2
                edge.append((mx + (hx - mx) * 0.17, my + (hy - my) * 0.17))
        d.polygon(edge, fill=(*PAL["z"], 255))
        for n in (0, 2):
            d.polygon([(hx, hy), tips[n], tips[n + 1]] if n < 3 else [], fill=(*PAL["f" if n == 0 else "x"], 255))
        d.polygon([(hx, hy), tips[1], tips[2]], fill=(*PAL["z"], 255))
        for tip in tips:
            d.line([(hx, hy), tip], fill=(*PAL["B"], 255))
            d.point(tip, fill=(*PAL["g"], 255))
    back = Layer()
    back.a = np.asarray(image).copy()
    return back.outline(), None


CLOUD = [".....OOOO..........", "...OOwwwwOOOO......", "..OwwwwwwwwwwO.....", ".OwwwwwwwwwwwwOOO..", "OwwwwiiwwwwwwwwwwO.", "OiwwiiiiwwwiiwwwwiO",
         "OiiiiaaiiiiaaiiiiiO", ".OOaaOOaaaaOOaaaOO.", "...OO..OOOO..OOO..."]


def rain_cloud(k):
    """A small cloud that follows the player, rains a little and flashes once."""
    front, p = Layer(), phase(k)
    lift = -9 + (1 if math.sin(p) > 0.4 else 0)
    flash = k == 5
    lines = CLOUD if not flash else [r.replace("i", "4").replace("a", "q") for r in CLOUD]
    front.stamp(lines, 1, lift)
    for n, x in enumerate((0, 2, 18, 20, 1, 19, 3, 17, 0, 20)):
        y = 1 + ((k * 3 + n * 7) % 24)
        front.dot(x, y, "@")
        front.dot(x, y + 1, "a")
        if y > 22:
            front.dot(x - 1, 25, "@"); front.dot(x + 1, 25, "@")
    if k in (5, 6):
        for x, y in ((19, 0), (18, 1), (18, 2), (19, 3), (20, 3), (19, 4), (18, 5), (18, 6)):
            front.dot(x, y, "4" if k == 5 else "g")
    return None, front


def ember_crown(k):
    """A gold ring of living flames."""
    front, p = Layer(), phase(k)
    for x in range(3, 18):
        height = 0
        for n, (peak, tall) in enumerate(((4, 5), (7, 7), (10, 10), (13, 7), (16, 5))):
            flick = 1.6 * math.sin(p * (2 if n % 2 else 1) + n * 2.1)
            height = max(height, tall + flick - abs(x - peak - 0.7 * math.sin(p + n * 1.3)) * 3.4)
        for step in range(math.ceil(max(1.4, height))):
            part = step / max(3, height)
            front.dot(x, 3 - step, "q" if part < 0.2 else "g" if part < 0.45 else "f" if part < 0.7 else "5")
    front.outline()
    front.stamp(["OgqggggqqqggggqgO", "OGg5gGGg@gGGg5gGO"], 2, 4)
    for n, x in enumerate((2, 8, 13, 19, 5)):
        age = (k + n * 3) % FRAMES
        if age < 6:
            front.dot(x + round(math.sin(age + n)), -2 - age * 1.2, "qgff55"[age], 255 - age * 25)
    return None, front


PIECES = {
    "spark-runner": dict(name="Spark runner", slot="outfit", draw=spark_runner, wear="spark", still=0, look=dict(hair="curls", skin="honey", hair_colour="ink", base="masculine")),
    "wind-cape": dict(name="Wind cape", slot="outfit", draw=wind_cape, wear="cape", still=1, look=dict(hair="ponytail", skin="tan", hair_colour="brown")),
    "map-poncho": dict(name="Map poncho", slot="outfit", draw=map_coat, wear="map", still=6, look=dict(hair="buzz", skin="brown", hair_colour="ink", base="masculine")),
    "firefly-lantern": dict(name="Firefly lantern", slot="pack", draw=firefly_lantern, still=3, look=dict(hair="side-braid", skin="peach", hair_colour="auburn", outfit="duster")),
    "galaxy-coat": dict(name="Galaxy coat", slot="outfit", draw=galaxy_coat, wear="galaxy", still=1, look=dict(hair="space-buns", skin="porcelain", hair_colour="silver")),
    "glider-wings": dict(name="Glider wings", slot="pack", draw=glider_wings, still=1, look=dict(hair="crop", skin="honey", hair_colour="brown", outfit="climber", base="masculine")),
    "rain-cloud": dict(name="Rain cloud", slot="head", draw=rain_cloud, still=1, look=dict(hair="coils", skin="tan", hair_colour="ink", outfit="rain-slicker")),
    "ember-crown": dict(name="Ember crown", slot="head", draw=ember_crown, still=2, look=dict(hair="waves", skin="deep", hair_colour="ink", outfit="star-coat")),
}


def frame(piece, k, size="large", **override):
    """One frame on the 41 x 36 canvas."""
    item = PIECES[piece]
    look = {**item["look"], **override}
    back, front = item["draw"](k)
    if "wear" in item:
        look["outfit"] = item["wear"]
    colours = {key: look.pop(key) for key in ("skin", "hair_colour", "eyes") if key in look}
    straps, pack = None, avatar.a.PACKS[look.get("pack", "daypack")]
    if "wear" in item:  # like the approved poncho, these outfits lie over the straps
        straps, pack["front"] = pack["front"], []
    grid = avatar.compose(**look)
    if straps:
        pack["front"] = straps
    pal = {**PAL, **avatar.c.palette(**{**avatar.COLOURS, **colours}), **{key: PAL[key] for key in "4560@%&^~123789"}}
    body = Layer()
    for j, line in enumerate(grid):
        for i, key in enumerate(line):
            if key != "." and pal.get(key):
                body.a[j + OY, i + OX] = (*pal[key][:3], 255)
    out = Image.new("RGBA", (CW, CH))
    for layer in (back, body, front):
        if layer is not None:
            out.alpha_composite(layer if isinstance(layer, Image.Image) else layer.image())
    return out


MW, MH, MX, MY = 25, 23, 5, 7


def map_frame(piece, k, **override):
    """The same frame as the map draws it: the 13 x 15 sprite on a 25 x 23 canvas, with only what still reads at that size."""
    item, p = PIECES[piece], phase(k)
    look = {**item["look"], **override}
    item["draw"](k)
    if "wear" in item:
        look["outfit"] = item["wear"]
    colours = {key: look.pop(key) for key in ("skin", "hair_colour", "eyes") if key in look}
    pal = {**PAL, **avatar.c.palette(**{**avatar.COLOURS, **colours}), **{key: PAL[key] for key in "4560@%&^~123789"}}
    if "wear" in item:  # no straps over it, and none in its colours
        avatar.c.MINI_STRAPS["mock"], look["pack"] = OUTFITS[item["wear"]]["mini"][1][1].replace(".", "O"), "daypack"
    back, body, front = (np.zeros((MH, MW, 4), np.uint8) for _ in range(3))

    def dot(layer, x, y, key, alpha=255):
        x, y = round(x) + MX, round(y) + MY
        if 0 <= x < MW and 0 <= y < MH and key != ".":
            layer[y, x] = (*pal[key][:3], alpha)

    grid = avatar.mini_grid(**look)
    if "wear" in item:
        rows_ = OUTFITS[item["wear"]]["mini"]
        for j in (0, 1):
            for i in (2, 8):
                grid[8 + j][i + 1] = rows_[j][i] if rows_[j][i] != "." else grid[8 + j][i + 1]
    for j, line in enumerate(grid):
        for i, key in enumerate(line):
            dot(body, i, j, key)
    if piece == "wind-cape":
        for x in range(3, 19):
            sway = max(0, x - 9)
            top, low = 8 + 1.2 * math.sin(p - sway * 0.8) * min(1, sway / 3), 13 + math.sin(p - sway * 0.7 - 0.6) * min(1, sway / 3) - sway * 0.2
            for y in range(round(top), round(low) + 1):
                dot(back, x, y, "6" if math.sin(p - sway * 0.8 + 0.9) < -0.3 else "5")
    if piece == "glider-wings":
        for side in (1, -1):
            for n in range(1, 9):
                lift = n * (0.55 + 0.4 * math.sin(p))
                for y in range(5):
                    if y < 6 - n * 0.35:
                        dot(back, 6 + side * (3 + n), 9 - lift + y, "f" if y < 2 else "z" if y < 4 else "x")
    if piece in ("wind-cape", "glider-wings"):
        solid = back[..., 3] > 0
        near = np.zeros_like(solid)
        near[1:] |= solid[:-1]; near[:-1] |= solid[1:]; near[:, 1:] |= solid[:, :-1]; near[:, :-1] |= solid[:, 1:]
        back[near & ~solid] = INK
    if piece == "firefly-lantern":
        for y in range(0, 14):
            dot(back, 13, y, "O")
        eyes = "OOqqqOO" if k == 2 else "OqOqOqO"
        for j, line in enumerate(("..OOO..", ".OgqgO.", "OqqqqqO", eyes, "O1qOq1O", ".OOOOO.")):
            for i, key in enumerate(line):
                dot(front, 13 + i, j - 1, key)
        for n in range(3):
            if (k + n * 3) % 8 < 5:
                dot(front, 6 + 9 * math.cos(p + n * 2.1), 6 + 7 * math.sin(p + n * 2.1), "^") if not 0 < 6 + 9 * math.cos(p + n * 2.1) < 12 else None
    if piece == "rain-cloud":
        for j, line in enumerate(("...OOOO......", "..OwwwwOOO...", ".OwwwwwwwwOO.", "OwiwwwiiwwwwO", ".OOOOOOOOOOO.")):
            for i, key in enumerate(line):
                dot(front, i, -6 + j, key if k != 5 else key.replace("i", "4"))
        for n, x in enumerate((0, 12, -1, 13)):
            dot(front, x, -1 + (k * 2 + n * 5) % 15, "@")
    if piece == "ember-crown":
        for x in range(3, 10):
            tall = 2.2 + 2.6 * abs(math.sin(x * 1.2 + p)) + (1 if x == 6 else 0)
            for y in range(math.ceil(tall)):
                dot(front, x, 2 - y, "q" if y < 1 else "g" if y < 2 else "f" if y < 4 else "5")
            dot(front, x, 3, "g")
    if piece == "spark-runner":
        for n in range(5):
            age = (k + n * 3) % 8
            if age < 4:
                dot(front, 6 + (-1 if n % 2 else 1) * (4 + age), 14 - age * (0.6 + 0.3 * (n % 3)), "4qgf"[age])
    if piece == "galaxy-coat":
        for n, (x, y) in enumerate(((3, 9), (9, 11), (4, 12), (8, 9), (0, 8), (13, 12))):
            if (k + n * 3) % 8 < 2:
                dot(front, x, y, "4")
    if piece == "map-poncho":
        for n, (x, y) in enumerate(((2, 11), (3, 10), (4, 10), (5, 11), (6, 11), (7, 10), (8, 10), (9, 9))):
            if n <= k + 1:
                dot(front, x, y, "5")
    out = Image.new("RGBA", (MW, MH))
    for layer in (back, body, front):
        out.alpha_composite(Image.fromarray(layer))
    return out


def on_its_own(piece):
    """The piece without a body, for the rail in the shop and the lists."""
    item = PIECES[piece]
    back, front = item["draw"](item["still"])
    if item["slot"] == "outfit" and piece != "wind-cape":
        image = avatar.garment(item["wear"])
        return image.crop((0, 0, image.width, 8)) if piece == "map-poncho" else image
    layer = back if back is not None else front
    image = layer if isinstance(layer, Image.Image) else layer.image()
    if piece == "glider-wings":  # folded together, as they hang
        halves = [image.crop(box) for box in ((0, 0, 20, CH), (21, 0, CW, CH))]
        halves = [half.crop(half.getbbox()) for half in halves]
        pair = Image.new("RGBA", (sum(half.width for half in halves) - 1, halves[0].height))
        pair.alpha_composite(halves[0], (0, 0))
        pair.alpha_composite(halves[1], (halves[0].width - 1, 0))
        return pair
    if piece == "rain-cloud":
        image = image.crop((0, 0, CW, 9))
    if piece == "firefly-lantern":
        image = Layer()
        image.stamp(buddy(0), 0, 0)
        image = image.image()
    if piece == "ember-crown":
        image = image.crop((OX + 2, 2, OX + 19, OY + 6))
    return image.crop(image.getbbox())


if __name__ == "__main__":
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / "art"
    out.mkdir(parents=True, exist_ok=True)
    for key in PIECES:
        strip = Image.new("RGBA", (CW * FRAMES, CH))
        for k in range(FRAMES):
            strip.alpha_composite(frame(key, k), (k * CW, 0))
        strip.save(out / f"{key}-idle.png", optimize=True)
        frame(key, PIECES[key]["still"]).save(out / f"{key}-still.png", optimize=True)
        on_its_own(key).save(out / f"{key}.png", optimize=True)
        strip = Image.new("RGBA", (MW * FRAMES, MH))
        for k in range(FRAMES):
            strip.alpha_composite(map_frame(key, k), (k * MW, 0))
        strip.save(out / f"{key}-map.png", optimize=True)
