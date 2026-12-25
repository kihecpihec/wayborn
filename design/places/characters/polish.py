"""The character as approved on 25 December 2026: 21 x 30 cells instead of 21 x 26. The app draws the same
(prototype/map/src/avatar/person.ts); prototype/map/tools/buildPersonArt.py writes this script's drawings for its tests.

It starts from the sprite the app draws today (today.json, written by today.ts), so every hat, hairstyle, outfit and pack
keeps its pixels. Four rows are added: one in the face below the eyes, two in the clothes and one in the legs.
The face is drawn again on top: a smile, brows, brighter eyes, and beards, glasses and freckles that can be seen.
"""
import json
from pathlib import Path
from PIL import Image
HERE = Path(__file__).resolve().parent
W, OLD, NEW = 21, 26, 30
#: Which old row each new row starts from.
ROWS = [*range(13), 13, 13, 14, 15, 16, 17, 17, 18, 19, 19, 20, 21, 22, 23, 23, 24, 25]
assert len(ROWS) == NEW
#: Version A: only the row in the face, 27 in all.
FACE_ONLY = [*range(13), 13, 13, *range(14, 26)]
EYES = {"umber": (92, 52, 34), "hazel": (190, 128, 40), "green": (54, 156, 92), "blue": (58, 122, 226), "grey": (124, 142, 168)}


def mix(a, b, t): return tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def lum(c):
    f = [v / 12.92 if v <= .03928 else ((v + .055) / 1.055) ** 2.4 for v in (x / 255 for x in c)]
    return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]
def contrast(a, b): x, y = sorted((lum(a), lum(b)), reverse=True); return (x + .05) / (y + .05)


LIMIT = 20  # colours closer than this (CIE76 in Lab) read as one shape


def lab(c):
    r, g, b = [(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (x / 255 for x in c)]
    x, y, z = (.4124 * r + .3576 * g + .1805 * b) / .9505, .2126 * r + .7152 * g + .0722 * b, (.0193 * r + .1192 * g + .9505 * b) / 1.089
    f = lambda t: t ** (1 / 3) if t > .008856 else 7.787 * t + 16 / 116
    return 116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))
def apart(a, b): return sum((x - y) ** 2 for x, y in zip(lab(a), lab(b))) ** .5


def until(colour, against, minimum, toward=((96, 44, 14), (20, 13, 14), (255, 240, 220))):
    """The colour itself, or the nearest darker one that stands out; a lighter one when nothing darker does."""
    for aim in toward:
        for step in range(0, 17):
            c = mix(colour, aim, step / 20)
            if contrast(c, against) >= minimum: return c
    return colour


def colours(entry):
    look, p = entry["look"], {k: tuple(v) for k, v in entry["palette"].items()}
    skin, hair = p["s"], p["h"]
    p["e"] = EYES[look["eyes"]]
    p["Ed"] = mix(p["e"], (18, 10, 14), .72)                     # the upper half of the eye; the lower has the color, white beside it
    p["Ha"] = mix(hair, (16, 10, 18), .30)                       # the lower edge of the hair
    p["Be"] = until(hair, skin, 1.75)                            # a beard: the hair, dark enough for this skin
    p["Bh"] = mix(p["Be"], p["H"], .45)                          # its light
    p["Br"] = mix(p["Be"], skin, .55 if look["base"] == "feminine" else .3)   # brows
    p["St"] = mix(skin, p["Be"], .38)                            # stubble is one even shadow
    around = {"beard": p["Be"], "stubble": p["St"]}.get(look["facialHair"], skin)
    full = mix(skin, (214, 84, 84), .5) if look["facialHair"] == "beard" else mix(skin, (196, 44, 70), .85) if look["base"] == "feminine" else mix(skin, (150, 42, 48), .74)
    p["Mo"], p["Mc"] = mix(around, full, .85), mix(around, full, .45)   # the mouth, and its corners, which fade out
    p["In"], p["Te"], p["To"] = mix(skin, (60, 10, 20), .88), (255, 250, 242), (230, 96, 108)   # an open mouth, teeth, tongue
    p["Li"] = mix(skin, (190, 34, 62), .9)                       # red lips
    p["Bw"] = mix(hair, p["O"], .55) if lum(skin) > .12 else (16, 8, 12)                             # angry brows and a closed eye
    p["Bc"] = mix(skin, p["Bw"], .55)                            # the soft ends of a closed eye
    p["La"] = mix(skin, (18, 10, 14), .5)                        # a lash beside a bare ear
    p["Fr"] = mix(skin, (150, 70, 40), .4) if lum(skin) > .2 else mix(skin, (20, 8, 8), .55)
    p["Bl"] = mix(skin, (236, 92, 100), .45)
    p["r"] = mix(skin, p["r"], .4)                               # the shadow beside the ear, soft enough not to join the cheeks
    p["Gl"] = (24, 20, 28)                                       # the black frame of the glasses
    p["Gs"] = mix(skin, (150, 206, 240), .62)                    # skin through the glass
    p["Tr"], p["Tl"] = (64, 150, 240), (132, 204, 255)          # tears
    return p


def rows(text):
    return {j: [(i, k) for i, k in line] for j, line in text.items()}


BEARDS = {
    "none": {},
    "stubble": {13: [(5, "St"), (15, "St")], 14: [(i, "St") for i in range(6, 15)], 15: [(i, "St") for i in range(7, 14)]},
    "moustache": {13: [(i, "Be") for i in range(7, 14)]},
    "beard": {12: [(5, "Be"), (15, "Be")], 13: [(5, "Be"), (6, "Be"), *[(i, "Be") for i in range(8, 13)], (14, "Be"), (15, "Be")],
              14: [(i, "Be") for i in range(6, 15)], 15: [(7, "Be"), (8, "Bh"), (9, "Bh"), *[(i, "Be") for i in range(10, 14)]]},
}
DETAILS = {
    "none": {},
    "freckles": {13: [(i, "Fr") for i in (5, 7, 13, 15)]},
    "blush": {},                                                 # see blush()
}
#: The mouth of every face: rows of cells. m is the mouth, c a corner that fades into the skin, l an open mouth with red lips on the feminine body.
#: Only the smile is in the app, from 25 December 2026; the others are approved for step 2.
MOUTHS = {
    "smile": {14: {9: "l", 10: "l", 11: "l"}, 15: {10: "To"}},
    "laugh": {14: {i: "Te" for i in range(8, 13)}, 15: {9: "In", 10: "To", 11: "In"}},
    "cheeky": {14: {9: "m", 10: "m", 11: "m"}, 15: {10: "To", 11: "To"}},
    "smirk": {14: {12: "m"}, 15: {i: "m" for i in (9, 10, 11)}},
    "calm": {14: {9: "m", 10: "m", 11: "m"}},
    "shy": {15: {10: "m", 11: "m"}},
    "surprised": {j: {i: "In" for i in (9, 10, 11)} for j in (14, 15)},
    "sleepy": {14: {10: "In"}, 15: {10: "In"}},
    "sad": {15: {9: "c", 10: "m", 11: "c"}},
    "angry": {15: {9: "m", 10: "m", 11: "m"}},
}
MOUTHS |= {"wink": MOUTHS["smile"], "happy": MOUTHS["smile"]}
#: In a beard an open mouth gets lost, and a higher one would be behind the glasses; teeth show in every beard.
BEARD_SMILE = {14: {9: "Te", 10: "Te", 11: "Te"}}
#: Red lips under the teeth, so the two bodies stay different in a beard too.
BEARD_LIPS = {15: {9: "Li", 10: "Li", 11: "Li"}}
#: Eyes drawn again, over the open ones. d is a dark line, s is skin; closed eyes are small arcs or lines.
ARC_L, ARC_R = {(11, 7): "d", (11, 8): "d", (12, 6): "Bc", (12, 9): "Bc"}, {(11, 12): "d", (11, 13): "d", (12, 11): "Bc", (12, 14): "Bc"}
clear = lambda *columns: {(j, i): "s" for j in (11, 12) for i in columns}
LINE = {"happy": clear(7, 8, 12, 13) | ARC_L | ARC_R, "wink": clear(12, 13) | {(12, i): "d" for i in (11, 12, 13)},
        "cheeky": clear(7, 8) | {(12, i): "d" for i in (7, 8, 9)},
        "sleepy": clear(7, 8, 12, 13) | {(12, i): "d" for i in (7, 8, 9, 11, 12, 13)},
        "shy": {(j, i): k for j, k in ((11, "Ed"), (12, "e")) for i in (7, 12)} | {(j, i): "w" for j in (11, 12) for i in (8, 13)},
        "smirk": {(11, i): "d" for i in (7, 8, 12, 13)}}
#: Round black glasses. A pale strip of lens beside each eye keeps the frame apart from the eye, also on dark skin and hair.
GLASSES = {10: {i: "Gl" for i in (6, 7, 8, 12, 13, 14)}, 11: {i: "Gs" if i in (6, 14) else "Gl" for i in (5, 6, 9, 10, 11, 14, 15)},
           12: {i: "Gs" if i in (6, 14) else "Gl" for i in (5, 6, 9, 11, 14, 15)}, 13: {i: "Gl" for i in (6, 7, 8, 12, 13, 14)}}
#: Angry brows lie over the hair too; tears run from both eyes.
ANGRY = ((10, 6), (10, 7), (11, 8), (11, 9), (11, 11), (11, 12), (10, 13), (10, 14))
TEARS = {(13, 7): "Tl", (14, 7): "Tr", (13, 13): "Tl", (14, 13): "Tr"}


def blush(grid):
    """The two outermost cells of each cheek that hair leaves free, but never the one that would touch the mouth."""
    return {13: [(i, "Bl") for side in ((5, 6, 7), (15, 14, 13)) for i in [i for i in side if grid[13][i] == "s"][:2]]}


def tall(old, rows=ROWS):
    grid = [list(old[r]) for r in rows]
    # The new face row is as wide as the row above it, without the ears.
    for i, was in ((5, "O"), (15, "O")):
        if grid[13][i] == was and grid[13][3 if i == 5 else 17] == "." and grid[13][i + (1 if i == 5 else -1)] == "s": grid[13][i] = "s"
    # A wide hem keeps one row of outline: in the added leg row only the outline beside the legs stays.
    if len(grid) == NEW:
        row = list(grid[27])
        for i in range(W):
            beside = any(0 <= n < W and row[n] not in "O." for n in (i - 1, i + 1))
            if row[i] == "O" and grid[26][i] == "O" and grid[28][i] == "." and not beside: grid[27][i] = "."
    return grid


def polished(entry, rows=ROWS, mood="smile"):
    return faced(tall(entry["plain"], rows), entry["look"], colours(entry), mood)


def faced(grid, look, p, mood="smile"):
    """The face on a character without one."""
    if look["hair"] == "crop":                                   # a strand hung into the eye
        if grid[11][9] in "Oh": grid[11][9] = "s"
        if grid[11][8] == "O": grid[11][8] = "e"
    face = lambda j, i: grid[j][i] in "skrweP" or grid[j][i] in ("St", "Be", "Bh")
    put = lambda layer: [grid[j].__setitem__(i, k) for j, cells in layer.items() for i, k in cells if face(j, i)]
    for i in (8, 12):                                            # a strand of hair just above an eye would read as part of it
        if grid[10][i] == "O" and "s" in (grid[10][i - 1], grid[10][i + 1]) and grid[11][i] in ("e", "w"): grid[10][i] = "s"
    put(blush(grid) if look["detail"] == "blush" else DETAILS.get(look["detail"], {}))
    put(BEARDS[look["facialHair"]])
    beard, shape = look["facialHair"] == "beard", MOUTHS[mood]
    if beard and shape == MOUTHS["smile"]: shape = BEARD_SMILE | (BEARD_LIPS if look["base"] == "feminine" else {})
    up = beard and mood in ("shy", "smirk", "sad", "angry")               # the beard goes on under it
    put({j - up: [(i, {"m": "Mo", "c": "Mc", "l": "Li" if look["base"] == "feminine" else "In"}.get(k, k)) for i, k in cells.items()] for j, cells in shape.items()})
    mouth = {(j - up, i) for j, cells in shape.items() for i in cells}
    for j, i in ((j, i) for j in (12, 13, 14) for i in range(W) if grid[j][i] in ("Fr", "Bl")):   # freckles that touch the mouth would widen it to a grin
        if any((j + y, i + x) in mouth for y in (-1, 0, 1) for x in (-1, 0, 1)): grid[j][i] = "s"
    for i in (8, 12):
        if grid[11][i] == "e": grid[11][i] = "Ed"
    brows = [(7, "Br"), (8, "Br"), (12, "Br"), (13, "Br")]
    if mood == "angry": pass                                     # drawn last, over glasses too
    elif mood == "sad" and all(grid[j][i] == "s" for j in (8, 9) for i, _ in brows): put({9: [(6, "Br"), (7, "Br"), (13, "Br"), (14, "Br")], 8: [(8, "Br"), (9, "Br"), (11, "Br"), (12, "Br")]})   # the inner ends go up
    elif all(grid[9][i] == "s" for i, _ in brows): put({8 if mood == "surprised" and all(grid[8][i] == "s" for i, _ in brows) else 9: brows})
    if mood == "happy":                                          # a fringe that ends on the closed eyes would hide their shape
        for i in (7, 8, 12, 13):
            if grid[10][i] in "Oh" and grid[11][i] in ("w", "e", "Ed", "s"): grid[10][i] = "s"
    for (j, i), k in LINE.get(mood, {}).items():
        if grid[j][i] in ("w", "e", "Ed", "s"): grid[j][i] = "Bw" if k == "d" else k
    if mood == "shy" and look["facialHair"] != "beard": put(blush(grid))
    if mood == "sad":
        for (j, i), k in TEARS.items(): grid[j][i] = k
    if look["detail"] == "glasses":
        for j, cells in GLASSES.items():
            for i, k in cells.items(): grid[j][i] = k
        for j in (11, 12):
            for i in (7, 8, 12, 13): grid[j][i] = "Gs" if grid[j][i] == "s" else grid[j][i]
        for i in (8, 12):                                        # the dark top of the eye would melt into the frame
            if grid[11][i] == "Ed": grid[11][i] = "e"
    if mood == "angry":
        for j, i in ANGRY: grid[j][i] = "Bw"
    if look["base"] == "feminine": soften(grid, look, mood)
    # Hair gets a darker lower edge, so its shape reads.
    for j in range(0, len(grid) - 1):
        for i in range(W):
            if grid[j][i] == "h" and grid[j + 1][i] == "O" and j < 26: grid[j][i] = "Ha"
    return grid, p


#: Skin, and what may lie on it at the jaw.
JAW = ("s", "k", "r", "St", "Fr", "Bl")


def soften(grid, look, mood):
    """The feminine face, approved on 25 December 2026: a lash beside each open eye and a narrower chin."""
    for side in (1, -1):
        at = lambda i: i if side == 1 else W - 1 - i
        if mood != "angry" and grid[11][at(7)] in ("w", "e", "Ed") and grid[11][at(6)] == "s":
            # Beside a bare ear a full lash would run into the outline of the face.
            grid[11][at(6)] = "La" if grid[11][at(4)] in ("s", "r") else "Bw"
        if look["facialHair"] == "beard": continue
        for j, i in ((14, 6), (15, 7)):
            if grid[j][at(i)] in JAW: grid[j][at(i)] = "O"
        for j in (14, 15):                                       # the outline that nothing is left beside
            for i in range(W // 2):
                if grid[j][at(i)] == ".": continue
                beside = [grid[y][at(x)] for y, x in ((j, i - 1), (j, i + 1), (j - 1, i), (j + 1, i)) if x >= 0]
                if grid[j][at(i)] != "O" or any(c not in "O." for c in beside): break
                grid[j][at(i)] = "."


def fitted(grid):
    """The clothes on the feminine body: one column less on each arm, and a waist. From the front and from behind."""
    for j in range(16, 24):
        row = grid[j]; used = [i for i in range(W) if row[i] != "."]
        if not used or used[0] > 6: continue
        first, last, gone = used[0], used[-1], 1 if j < 18 else 2    # above the arms the strap of the pack stays
        if row[first] == "O" and last == W - 2 - first: last += 1; row[last] = "O"   # the Trail jacket's open right sleeve
        grid[j] = [*["."] * (first + 1), *row[first:first + gone], *row[first + gone + 1:last - gone], *row[last - gone + 1:last + 1], *["."] * (W - last)]
    for j in (20, 21, 22):
        row = grid[j]
        if row[4] == "." and row[6] != "." and "O" not in (row[7], row[8], row[12], row[13]): row[7] = row[13] = "O"
    for j in range(16, 24):                                      # a hem that is wider than the row above it stays outlined
        for i in range(W):
            if grid[j][i] == "." and grid[j + 1][i] not in "O.": grid[j][i] = "O"
    return grid


def closed(grid):
    """What lay beside the wider arms, such as hair, gets an outline where they were."""
    colour = lambda j, i: 0 <= i < W and grid[j][i] not in "O."
    for j, i in [(j, i) for j in range(16, 24) for i in range(W) if grid[j][i] == "." and (colour(j - 1, i) or colour(j + 1, i) or colour(j, i - 1) or colour(j, i + 1))]: grid[j][i] = "O"
    return grid


def seam(grid, p):
    """Where a piece touches skin of nearly the same colour, its edge gets darker until the two read apart."""
    p, new = dict(p), {}
    for j in range(16, NEW):
        for i in range(W):
            c = grid[j][i]
            if c in "Osk." or c not in p: continue
            near = [p[grid[y][x]] for y, x in ((j, i + 1), (j, i - 1), (j + 1, i), (j - 1, i)) if 15 <= y < NEW and 0 <= x < W and grid[y][x] in "sk"]
            if near and min(apart(p[c], n) for n in near) < LIMIT:
                new[(j, i)] = next((m for m in (mix(p[c], p["O"], t / 10) for t in range(2, 9)) if min(apart(m, n) for n in near) >= LIMIT), p["O"])
    for n, ((j, i), colour) in enumerate(new.items()): p[f"~{n}"] = colour; grid[j][i] = f"~{n}"
    return grid, p


#: Pieces that move are drawn beside the character. Most stretch with the body; wings hang from the shoulders, flames burn
#: at the feet, and the lantern keeps its shape while its pole grows. Which old row each new one starts from, from -10 to 27.
FIT = {
    "stretch": [*range(-10, 0), *ROWS, 26, 27],
    "glider_wings": [*range(-12, 30)],
    "spark_runner": [*range(-14, 28)],
    "firefly_lantern": [*range(-10, 17), 17, 17, 18, 18, 19, 19, 20, 20, *range(21, 28)],
}


def picture(grid, palette, k=1):
    im = Image.new("RGBA", (len(grid[0]), len(grid)))
    for y, row in enumerate(grid):
        for x, c in enumerate(row):
            if c != ".": im.putpixel((x, y), tuple(palette[c]) + (255,))
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


BACK = """
.....OnnNNNNNnnO.....
....OnnNNNNNNNnnO....
....OnnNNNNNNNnnO....
....OnnNNNNNNNnnO....
....OnnNNNNNNNnnO....
....OskNNNNNNNksO....
....OskNNNNNNNksO....
....OskNNNNNNNksO....
.....OOtttttttOO.....
......OtttTtttO......
......OtttOtttO......
......OTttOttTO......
.......ObO.ObO.......
......OOO...OOO......""".split()
#: Packs as they hang on the back: first row, first column, rows. Colours from the approved packs.
ON_BACK = {
    "daypack": (15, 5, [".OOOOOOOOO.", "OvLLLvvvvvO", "OvvvvvvvvvO", "OVVVVVVVVVO", "OvvvgggvvvO", "OvOOOOOOOvO", "OvOLvvvvOvO", "OvOvvvvvOvO", "OVOOOOOOOVO", ".OOOOOOOOO."]),
    "bedroll": (15, 3, [".OOOOOOOOOOOOO.", "OXxxfxxxxxfxxXO", "OXxfffxxxfffxXO", "OXXXfXXXXXfXXXO", ".OOOOOOOOOOOOO.", "..OvvLLvvvvvO..", "..OvvvgggvvvO..", "..OVVVVVVVVVO..", "...OOOOOOOOO..."]),
    "map_tube_pack": (13, 5, ["........OOO", ".......OzaO", ".OOOOOOzaAO", "OvvLLvOaAzO", "OvvvvOzaAO.", "OVVVOaAzOO.", "OvvOzaAOvO.", "OvOaAzOvvO.", "OVOzAOVVVO.", ".OOOOOOOOO."]),
    "lantern_pack": (15, 5, [".OOOOOOOOO.", "OvLLvvvvvvO", "OvvvOOOvvvO", "OVVOgggOVVO", "OvOgqqqgOvO", "OvOgq4qgOvO", "OvOgqqqgOvO", "OVVOgggOVVO", ".OOOOOOOOO."]),
}


def behind(entry, pack):
    """The same person from the back, in the Trail jacket. The hat and the hair keep their outline."""
    grid, p = tall(entry["plain"]), colours(entry)
    for j in range(5, 16):
        inside = [i for i in range(W) if grid[j][i] != "."]
        for i in range(max(5, inside[0] + 1), min(16, inside[-1])):
            if j < 9 and entry["look"]["head"] != "none": continue
            grid[j][i] = "h" if j < 14 else "s" if 6 < i < 14 else grid[j][i]
    for j, i in ((9, 8), (10, 12), (11, 7), (11, 10), (12, 13), (13, 9), (13, 12), (13, 6), (13, 14)): grid[j][i] = "Ha"
    for i in range(6, 15): grid[14][i] = "s" if 6 < i < 14 else "O"
    for j, row in enumerate(BACK): grid[16 + j] = list(row)
    for j, row in enumerate(ON_BACK.get(pack, (0, 0, []))[2]):
        for i, k in enumerate(row):
            if k != ".": grid[ON_BACK[pack][0] + j][ON_BACK[pack][1] + i] = k
    return grid, p


def load(): return json.loads((HERE / "today.json").read_text())
def key(**look): return " ".join(f"{k}={v}" for k, v in sorted(look.items()))
def before(entry, k=1): return picture(entry["today"], {a: tuple(b) for a, b in entry["palette"].items()}, k)
def after(entry, k=1, rows=ROWS): return picture(*polished(entry, rows), k)
