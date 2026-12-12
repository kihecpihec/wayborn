"""PROPOSAL (not approved): layered character system on the existing 21x26 avatar grid.

Run: python3 -I design/assets/cosmetics/source/character.py  (needs Pillow)

Layers, back to front: back hair, pack (back), body (skin), eyes, outfit, pack straps, face detail,
facial hair, front hair, headwear. Hats, outfits and packs are the approved definitions in art.py and
mini2.py, used unchanged. The script refuses to write anything unless the default look reproduces the
approved char-default.png pixel for pixel.
"""

import sys
import types
from pathlib import Path

from PIL import Image

SOURCE = Path(__file__).resolve().parent
COSMETICS = SOURCE.parent
OUT = COSMETICS / "character"


def load(name, replacements=()):
    code = (SOURCE / f"{name}.py").read_text()
    for old, new in replacements:
        assert old in code, old
        code = code.replace(old, new)
    module = types.ModuleType(name)
    sys.modules[name] = module
    exec(compile(code, str(SOURCE / f"{name}.py"), "exec"), module.__dict__)
    return module


art = load("art", [("'/tmp/cos/grid.json'", repr(str(SOURCE / "grid.json")))])
mini2 = load("mini2")
W, H = art.W, art.H
BASE = art.base()


def row(text):
    assert len(text) == W, (len(text), text)
    return list(text)


def layer(rows):
    """{row index: 21 chars} -> pixel list, '.' transparent."""
    return [(j, i, c) for j, text in rows.items() for i, c in enumerate(row(text)) if c != "."]


# ---------------------------------------------------------------- body

# The head without hair. Face outline, ears and chin follow the approved sprite.
HEAD = {
    4: "......OOOOOOOOO......",
    5: ".....OsssssssssO.....",
    6: "....OsssssssssssO....",
    7: "....OsssssssssssO....",
    8: "....OsssssssssssO....",
    9: "....OsssssssssssO....",
    10: "....OsssssssssssO....",
    11: "...OsOsssssssssOsO...",
    12: "...OsrsssssssssrsO...",
    13: "....OOsssssssssOO....",
    14: ".....OOsssssssOO.....",
}
EYES = {
    11: ".......we...ew.......",
    12: ".......we...ew.......",
}
# Feminine face: lashes, a rounder chin and a small mouth. Same footprint, so every cosmetic fits.
FEMININE = {
    11: "......O.......O......",
    13: "..........P..........",
    14: ".......O.....O.......",
}
BASES = {"masculine": {}, "feminine": FEMININE}
DEFAULT_HAIR = {"masculine": "crop", "feminine": "long"}

# ---------------------------------------------------------------- hair
# front: drawn over the face. back: only where nothing else is drawn.

CROP_TOP = {
    2: "........OOOOO........",
    3: "......OOhhhhhOO......",
    4: ".....OhhHHHhhhhO.....",
    5: "....OhhhhhhhhhhhO....",
    6: "...OOhhhhHhhhhhhOO...",
    7: "...OhhhhhhhhhhhhhO...",
    8: "...OOhhhhhhhhhhhOO...",
}
HAIR = {
    "crop": ("Explorer crop", CROP_TOP, {}),  # rows 9+ are lifted from the approved sprite below
    "buzz": ("Buzz cut", {
        3: "......OOOOOOOOO......",
        4: ".....OhhhhhhhhhO.....",
        5: "....OhhHhHhhhhhhO....",
        6: "....OhhhhhhhhhhhO....",
        7: "....Ohh.......hhO....",
        8: "....Oh.........hO....",
        9: "....Oh.........hO....",
    }, {}),
    "sweep": ("Side sweep", {
        2: "......OOOOOOOO.......",
        3: "....OOhhHHHhhhOO.....",
        4: "...OhhHHHhhhhhhhOO...",
        5: "...OhhhhhhhhhhhhhO...",
        6: "...OhhhhhhhhhhhhhO...",
        7: "...OhhhhhhhhhhhOOhO..",
        8: "...OhhhhhhhhOO..OhO..",
        9: "...OhhhhhhOO....OhO..",
        10: "...OhhhOOO.......O...",
        11: "....OO...............",
    }, {}),
    "curls": ("Curls", {
        1: "......OOO.OOO........",
        2: "....OOhHhOhHhOOO.....",
        3: "...OhHhhhhhhhhHhO....",
        4: "..OhhhhHhhHhhhhhhO...",
        5: "..OhHhhhhhhhhHhhhO...",
        6: "..OhhhHhhHhhhhhHhO...",
        7: "..OOhhhhhhhhhhhhOO...",
        8: "..OhhOhOOhOOhOhhhO...",
        9: "..OhHO.........OhO...",
        10: "..OhhO.........OhO...",
        11: "...OO...........OO...",
    }, {}),
    "long": ("Long", {
        2: "........OOOOO........",
        3: "......OOhhhhhOO......",
        4: ".....OhhHHHhhhhO.....",
        5: "....OhhHhhhhhhhhO....",
        6: "...OhhhhhhOhhhhhhO...",
        7: "...OhhhhOO.OOhhhhO...",
        8: "...OhhOO.....OOhhO...",
        9: "...OhO.........OhO...",
        10: "...OhO.........OhO...",
        11: "..OhhO.........OhhO..",
        12: "..OhhO.........OhhO..",
        13: "..OhhO.........OhhO..",
    }, {
        13: "..OhhhhO.....OhhhhO..",
        14: "..OhhhhhO...OhhhhhO..",
        15: "..OhhhhhO...OhhhhhO..",
        16: "..OhhhhhO...OhhhhhO..",
        17: "...OhhhO.....OhhhO...",
        18: "....OOO.......OOO....",
    }),
    "ponytail": ("Ponytail", {
        2: "........OOOOO........",
        3: "......OOhhhhhOO......",
        4: ".....OhhHHHhhhhO.....",
        5: "....OhhhhhhhhhhhO....",
        6: "...OhhhhhhhhhhhhhOO..",
        7: "...OhhOOOOOOOOhhhggO.",
        8: "...OhO........OOhhhhO",
        9: "...OhO.........OhOhhO",
        10: "................O.OhO",
    }, {
        11: ".................OhhO",
        12: ".................OhhO",
        13: ".................OhO.",
        14: "..................O..",
    }),
    "bun": ("Top bun", {
        0: "........OOOO.........",
        1: ".......OhHHhO........",
        2: ".......OhhhhO........",
        3: "......OOggggOO.......",
        4: ".....OhhHHhhhhhO.....",
        5: "....OhhhhhhhhhhhO....",
        6: "....OhhhhhhhhhhhO....",
        7: "....OhhOOOOOOOhhO....",
        8: "....OhO.......OhO....",
        9: "....OO.........OO....",
    }, {}),
    "braids": ("Braids", {
        2: "........OOOOO........",
        3: "......OOhhhhhOO......",
        4: ".....OhhHHOHhhhO.....",
        5: "....OhhhhhOhhhhhO....",
        6: "...OhhhhhOhOhhhhhO...",
        7: "...OhhhOO...OOhhhO...",
        8: "...OhOO.......OOhO...",
        9: "...OhO.........OhO...",
        10: "..OhhO.........OhhO..",
        11: "..OhO...........OhO..",
        12: "..OhhO.........OhhO..",
        13: "..OOhO.........OhOO..",
    }, {
        14: "..OhhO.........OhhO..",
        15: "..OhO...........OhO..",
        16: "..OggO.........OggO..",
        17: "..OhhO.........OhhO..",
        18: "...OO...........OO...",
    }),
}


def crop_lower():
    """Rows 9-14 of the approved sprite minus bare head and eyes: exactly the shipped fringe."""
    bare = compose_body("masculine")
    return [(j, i, BASE[j][i]) for j in range(9, 15) for i in range(W) if BASE[j][i] != bare[j][i]]


# ---------------------------------------------------------------- face options (hair colour for beards)
FACIAL_HAIR = {
    "none": ("None", {}),
    "stubble": ("Stubble", {13: "......k.k.k.k.k......", 14: ".......k.k.k.k......."}),
    "moustache": ("Moustache", {13: "........hh.hh........"}),
    "beard": ("Short beard", {
        12: ".....h.........h.....",
        13: ".....hh.......hh.....",
        14: "......hhhh.hhhh......",
        15: "........hhhhh........",
    }),
}
DETAILS = {
    "none": ("None", {}),
    "glasses": ("Glasses", {
        10: "......ddd...ddd......",
        11: ".....d...ddd...d.....",
        12: ".....d...d.d...d.....",
        13: "......ddd...ddd......",
    }),
    "freckles": ("Freckles", {12: "......r.......r......", 13: ".....r.r.....r.r....."}),
    "blush": ("Rosy cheeks", {13: "......PP.....PP......"}),
}
EXTRA = {"P": (232, 112, 112)}

# ---------------------------------------------------------------- colours
SKIN = {  # name: (skin, shade, inner ear)
    "porcelain": ("Porcelain", (255, 219, 192), (217, 164, 134), (178, 114, 90)),
    "peach": ("Peach", art.PAL["s"], art.PAL["k"], art.PAL["r"]),  # the shipped colours
    "honey": ("Honey", (232, 164, 108), (176, 112, 72), (134, 78, 50)),
    "tan": ("Tan", (196, 130, 82), (148, 92, 56), (112, 66, 40)),
    "brown": ("Brown", (146, 92, 60), (110, 66, 42), (82, 46, 30)),
    "deep": ("Deep", (102, 66, 50), (76, 46, 36), (58, 34, 28)),
}
HAIR_COLOURS = {  # name: (base, highlight)
    "ink": ("Ink black", art.PAL["h"], art.PAL["H"]),  # shipped
    "brown": ("Dark brown", (78, 48, 36), (120, 78, 54)),
    "chestnut": ("Chestnut", (128, 72, 40), (176, 108, 60)),
    "auburn": ("Auburn", (142, 54, 40), (192, 84, 56)),
    "ginger": ("Ginger", (208, 108, 40), (244, 148, 68)),
    "blond": ("Blond", (222, 180, 92), (248, 218, 140)),
    "silver": ("Silver", (164, 174, 190), (212, 220, 232)),
    "ocean": ("Ocean blue", (62, 100, 158), (112, 156, 214)),
}
EYE_COLOURS = {
    "umber": ("Umber", art.PAL["e"]),  # shipped
    "hazel": ("Hazel", (134, 90, 32)),
    "green": ("Green", (52, 112, 76)),
    "blue": ("Blue", (56, 96, 168)),
    "grey": ("Grey", (96, 110, 130)),
}

# ---------------------------------------------------------------- Founder's Crown (exclusive headwear)
CROWN = {
    1: "..........O..........",
    2: ".........OqO.........",
    3: "....O....OgO....O....",
    4: "...OqO..OgggO..OqO...",
    5: "...OggOOggggggOggO...",
    6: "...OgggggOxOgggggO...",
    7: "...OgaggxxXxxggagO...",
    8: "...OGGGGGGGGGGGGGO...",
}
HATS = ["gold-cap", "straw-hat", "star-beanie", "goggle-cap", "ranger-hat"]
HEADWEAR = HATS + ["founders-crown", "none"]


def paint(grid, pixels):
    for j, i, c in pixels:
        grid[j][i] = c


def compose_body(base):
    grid = [list("." * W) for _ in range(H)]
    paint(grid, layer(HEAD))
    for j in range(15, H):
        grid[j] = BASE[j][:]
    paint(grid, layer(EYES))
    paint(grid, layer(BASES[base]))
    return grid


def compose(base="masculine", hair=None, head="gold-cap", outfit="trail-jacket", pack="daypack",
            facial="none", detail="none"):
    hair = hair or DEFAULT_HAIR[base]
    _, front, back = HAIR[hair]
    grid = compose_body(base)
    torso, extra, poncho = art.OUTFITS[outfit]
    for j, line in (art.poncho_rows() if poncho else torso).items():
        grid[j] = list(line)
    paint(grid, extra)
    if not poncho:
        paint(grid, art.PACKS[pack]["front"])
    paint(grid, layer(DETAILS[detail][1]))
    paint(grid, layer(FACIAL_HAIR[facial][1]))
    covered = head in HATS  # a hat hides hair above its brim; the crown and a bare head do not
    first = 9 if covered else 0
    paint(grid, [p for p in layer(front) if p[0] >= first])
    if hair == "crop":
        paint(grid, crop_lower())
    # Behind the body: hair first, then the pack. A pack pixel listed twice keeps its first colour, as in the shipped
    # sprites (art.compose), and the pack shows above the hat rows wherever the hat is transparent.
    hair_behind = [(j, i, c) for j, i, c in layer(back) if 0 <= i < W and j < H and grid[j][i] == "."]
    pack_behind = {}
    for j, i, c in art.PACKS[pack]["back"]:
        if 0 <= i < W and j < H and grid[j][i] == ".":
            pack_behind.setdefault((j, i), c)
    paint(grid, hair_behind)
    paint(grid, [(j, i, c) for (j, i), c in pack_behind.items()])
    if covered:
        for j in range(9):
            hat = art.HATS[head][j]
            grid[j] = hat[:]
        paint(grid, [(j, i, c) for (j, i), c in pack_behind.items() if j < 9 and grid[j][i] == "."])
    elif head == "founders-crown":
        paint(grid, layer(CROWN))
    return grid


def palette(skin="peach", hair_colour="ink", eyes="umber"):
    _, s, k, r = SKIN[skin]
    _, h, light = HAIR_COLOURS[hair_colour]
    return {**art.PAL, **EXTRA, "s": s, "k": k, "r": r, "h": h, "H": light, "e": EYE_COLOURS[eyes][1]}


def draw(grid, pal, scale):
    image = Image.new("RGBA", (len(grid[0]) * scale, len(grid) * scale), (0, 0, 0, 0))
    for j, line in enumerate(grid):
        for i, c in enumerate(line):
            if pal.get(c):
                image.paste(pal[c] + (255,), (i * scale, j * scale, (i + 1) * scale, (j + 1) * scale))
    return image


def large(scale=16, skin="peach", hair_colour="ink", eyes="umber", **look):
    return draw(compose(**look), palette(skin, hair_colour, eyes), scale)


def portrait(scale=8, skin="peach", hair_colour="ink", eyes="umber", **look):
    """Head and shoulders: rows 0-16, used by option tiles and territory owner labels."""
    grid = [line[2:19] for line in compose(**look)[0:17]]
    return draw(grid, palette(skin, hair_colour, eyes), scale)


# ---------------------------------------------------------------- map-scale sprite (13 x 15)
MINI_OUTFITS = {"trail-jacket": ("n", "N", "z"), "rain-slicker": ("g", "G", "N"), "rust-poncho": ("x", "X", "z"),
                "star-coat": ("a", "A", "z"), "ranger-coat": ("V", "F", "c")}
MINI_STRAPS = {"daypack": "v", "map-tube": "B", "lantern": "m", "bedroll": "B"}  # as in the shipped map sprites
MINI_CROWN = ["..g..g..g..", "..gg.g.gg..", "..gggxggg..", "..GGGGGGG.."]
MINI_FACE = {  # rows 4-6 of the 11-wide body, plus extra hair pixels below
    "crop": ([".hhssssshh.", ".hsesssesh.", "..sssssss.."], []),
    "buzz": (["..hsssssh..", "..sesssess.", "..sssssss.."], []),
    "sweep": ([".hhhhhssss.", ".hhesssesh.", "..sssssss.."], []),
    "curls": (["hhhssssshhh", "hhsesssesh.", ".hsssssssh."], [(7, 1), (7, 9)]),
    "long": ([".hhssssshh.", ".hsesssesh.", ".hsssssssh."], [(7, 0), (7, 1), (7, 9), (7, 10), (8, 1), (8, 9)]),
    "ponytail": ([".hhssssshh.", ".hsesssesh.", "..sssssssh."], [(5, 10), (6, 10), (7, 10), (8, 10)]),
    "bun": ([".hhssssshh.", "..sesssess.", "..sssssss.."], []),
    "braids": ([".hhssssshh.", ".hsesssesh.", ".hsssssssh."], [(7, 1), (7, 9), (8, 1), (8, 9), (9, 1), (9, 9)]),
}


def mini(base="masculine", hair=None, head="gold-cap", outfit="trail-jacket", skin="peach",
         hair_colour="ink", scale=10, pack="daypack", **_):
    hair = hair or DEFAULT_HAIR[base]
    grid = mini2.build(head if head in HATS else "gold-cap", MINI_OUTFITS[outfit])
    if head == "founders-crown":
        grid[:4] = [list(r) for r in MINI_CROWN]
    face, extra = MINI_FACE[hair]
    grid[4:7] = [list(r) for r in face]
    for j, i in extra:
        grid[j][i] = "h"
    for row_ in (7, 8):  # the two strap rows
        grid[row_][2] = grid[row_][8] = MINI_STRAPS[pack]
    pal = palette(skin, hair_colour)
    pal["V"], pal["F"] = art.PAL["V"], art.PAL["F"]
    return draw(mini2.outline(grid), pal, scale)


# ---------------------------------------------------------------- output

def same(a, b):
    a, b = a.convert("RGBA"), b.convert("RGBA")
    return a.size == b.size and a.tobytes() == b.tobytes()


def verify():
    approved = {"char-default": large(), "char-preview-ranger": large(head="ranger-hat"),
                "char-tryon-beanie": large(head="star-beanie"), "mini-default": mini()}
    for name, image in approved.items():
        if not same(image, Image.open(COSMETICS / f"{name}.png")):
            image.save(f"/tmp/character-mismatch-{name}.png")
            sys.exit(f"default layers do not reproduce {name}.png; nothing written")
        print("reproduced", name)


def sheet(name, cells, columns, cell_w, cell_h, background=(30, 48, 82, 255)):
    rows = (len(cells) + columns - 1) // columns
    image = Image.new("RGBA", (columns * cell_w, rows * cell_h), background)
    for n, sprite in enumerate(cells):
        x = n % columns * cell_w + (cell_w - sprite.width) // 2
        y = n // columns * cell_h + (cell_h - sprite.height) // 2
        image.alpha_composite(sprite, (x, y))
    image.save(OUT / f"{name}.png")


def main():
    verify()
    OUT.mkdir(exist_ok=True)
    for base in BASES:
        large(base=base).save(OUT / f"base-{base}.png")
        large(base=base, head="none").save(OUT / f"base-{base}-bare.png")
        large(base=base, head="founders-crown").save(OUT / f"founder-{base}.png")
        portrait(base=base).save(OUT / f"portrait-{base}.png")
        mini(base=base).save(OUT / f"mini-{base}.png")
    mini(head="founders-crown").save(OUT / "mini-founder.png")
    portrait(head="founders-crown").save(OUT / "portrait-founder.png")
    portrait(base="feminine", skin="tan", hair="ponytail", hair_colour="auburn").save(OUT / "portrait-rival.png")
    # The look used by the preview frames.
    look = dict(base="feminine", hair="braids", hair_colour="chestnut", skin="honey", eyes="green")
    large(**look).save(OUT / "preview-look.png")
    large(**look, head="none").save(OUT / "preview-look-bare.png")
    large(**look, head="none", detail="glasses").save(OUT / "preview-look-face.png")
    mini(**look).save(OUT / "preview-look-mini.png")
    for hair in HAIR:
        portrait(hair=hair, head="none", hair_colour="chestnut", base="feminine", skin="honey").save(OUT / f"hair-{hair}.png")
    for key in FACIAL_HAIR:
        face = [line[3:18] for line in compose(head="none", hair="buzz", facial=key)[4:19]]
        draw(face, palette(hair_colour="chestnut"), 8).save(OUT / f"facial-{key}.png")
    for key in DETAILS:
        portrait(base="feminine", hair="braids", head="none", skin="honey", hair_colour="chestnut",
                 detail=key).save(OUT / f"detail-{key}.png")
    crown = [line[:] for line in (list(r.ljust(W, ".")) for r in CROWN.values())]
    xs = [i for line in crown for i, c in enumerate(line) if c != "."]
    crown = [line[min(xs):max(xs) + 1] for line in crown]
    side = max(len(crown[0]), len(crown)) + 2
    icon = [list("." * side) for _ in range(side)]
    for j, line in enumerate(crown):
        for i, c in enumerate(line):
            icon[(side - len(crown)) // 2 + j][(side - len(line)) // 2 + i] = c
    draw(icon, art.PAL, 12).save(OUT / "hat-founders-crown.png")

    # Review sheets.
    sheet("sheet-hairstyles", [large(8, base=b, hair=h, head="none") for b in BASES for h in HAIR], len(HAIR), 190, 230)
    sheet("sheet-headwear", [large(8, base="feminine" if n % 2 else "masculine", hair=h, head=hat, hair_colour="chestnut")
                             for n, h in enumerate(HAIR) for hat in HEADWEAR], len(HEADWEAR), 190, 230)
    sheet("sheet-skin", [large(8, base=b, skin=s, head="none") for b in BASES for s in SKIN], len(SKIN), 190, 230)
    sheet("sheet-colours", [portrait(8, base="feminine", hair="long", head="none", hair_colour=c) for c in HAIR_COLOURS]
          + [portrait(8, head="none", eyes=e) for e in EYE_COLOURS], len(HAIR_COLOURS), 160, 160)
    sheet("sheet-outfits", [large(8, base="feminine", outfit=o, pack=p, head=HATS[n % 5])
                            for n, (o, p) in enumerate((o, p) for o in art.OUTFITS for p in art.PACKS)], 4, 190, 230)
    sheet("sheet-face", [portrait(10, head="none", facial=f) for f in FACIAL_HAIR]
          + [portrait(10, head="none", base="feminine", hair="bun", detail=d) for d in DETAILS], 4, 190, 190)
    sheet("sheet-map", [mini(hair=h, head=hat, base="feminine", hair_colour="chestnut", scale=8)
                        for hat in ("gold-cap", "founders-crown") for h in HAIR], len(HAIR), 120, 140)
    print("wrote", len(list(OUT.glob("*.png"))), "files")


# ---------------------------------------------------------------- app data (runtime composition)
APP = COSMETICS.parent.parent.parent / "prototype" / "map" / "src" / "avatar"
HEAD_IDS = {"gold-cap": "gold_cap", "straw-hat": "straw_hat", "star-beanie": "star_beanie", "goggle-cap": "goggle_cap",
            "ranger-hat": "ranger_hat", "founders-crown": "founders_crown"}
OUTFIT_IDS = {o: o.replace("-", "_") for o in art.OUTFITS}
PACK_IDS = {"daypack": "daypack", "map-tube": "map_tube_pack", "lantern": "lantern_pack", "bedroll": "bedroll"}


def strings(rows):
    return ["".join(r) for r in rows]


def sparse(rows):
    return {str(j): text for j, text in rows.items()}


def export_data():
    pal = {k: list(v) for k, v in {**art.PAL, **EXTRA}.items() if v}
    hats = {HEAD_IDS[h]: ["".join(art.HATS[h][j]) if j < len(art.HATS[h]) else "." * W for j in range(9)] for h in HATS}
    outfits = {}
    for name, (torso, extra, poncho) in art.OUTFITS.items():
        rows = art.poncho_rows() if poncho else torso
        outfits[OUTFIT_IDS[name]] = {"rows": {str(j): "".join(line) for j, line in rows.items()},
                                     "extra": [list(p) for p in extra], "poncho": poncho}
    packs = {PACK_IDS[n]: {"front": [list(p) for p in v["front"]], "back": [list(p) for p in v["back"]]}
             for n, v in art.PACKS.items()}
    hairs = {}
    for key, (name, front, back) in HAIR.items():
        hairs[key] = {"name": name, "front": sparse(front), "back": sparse(back),
                      "lower": [list(p) for p in crop_lower()] if key == "crop" else []}
    mini_grids = {HEAD_IDS[h]: {OUTFIT_IDS[o]: strings(mini2.build(h, MINI_OUTFITS[o])) for o in MINI_OUTFITS}
                  for h in HATS}
    return {
        "width": W, "height": H, "palette": pal,
        "skins": {k: {"name": v[0], "s": list(v[1]), "k": list(v[2]), "r": list(v[3])} for k, v in SKIN.items()},
        "hairColours": {k: {"name": v[0], "h": list(v[1]), "H": list(v[2])} for k, v in HAIR_COLOURS.items()},
        "eyeColours": {k: {"name": v[0], "e": list(v[1])} for k, v in EYE_COLOURS.items()},
        "bases": {b: strings(compose_body(b)) for b in BASES},
        "hairs": hairs,
        "facial": {k: {"name": v[0], "rows": sparse(v[1])} for k, v in FACIAL_HAIR.items()},
        "details": {k: {"name": v[0], "rows": sparse(v[1])} for k, v in DETAILS.items()},
        "crown": sparse(CROWN), "hats": hats, "outfits": outfits, "packs": packs,
        "mini": {"grids": mini_grids, "crown": MINI_CROWN,
                 "faces": {k: {"rows": v[0], "extra": [list(p) for p in v[1]]} for k, v in MINI_FACE.items()},
                 "outfitColours": {OUTFIT_IDS[o]: list(c) for o, c in MINI_OUTFITS.items()},
                 "straps": {PACK_IDS[k]: v for k, v in MINI_STRAPS.items()}},
    }


def mini_rows(**look):
    hair = look.get("hair") or DEFAULT_HAIR[look.get("base", "masculine")]
    head = look.get("head", "gold-cap")
    grid = mini2.build(head if head in HATS else "gold-cap", MINI_OUTFITS[look.get("outfit", "trail-jacket")])
    if head == "founders-crown":
        grid[:4] = [list(r) for r in MINI_CROWN]
    face, extra = MINI_FACE[hair]
    grid[4:7] = [list(r) for r in face]
    for j, i in extra:
        grid[j][i] = "h"
    for row_ in (7, 8):
        grid[row_][2] = grid[row_][8] = MINI_STRAPS[look.get("pack", "daypack")]
    return strings(mini2.outline(grid))


def export_golden():
    import random
    rnd = random.Random(2026)
    cases = []

    def case(**look):
        full = dict(base="masculine", hair=None, head="gold-cap", outfit="trail-jacket", pack="daypack",
                    facial="none", detail="none", skin="peach", hair_colour="ink", eyes="umber")
        full.update(look)
        grid = compose(**{k: full[k] for k in ("base", "hair", "head", "outfit", "pack", "facial", "detail")})
        cases.append({
            "look": {"base": full["base"], "hair": full["hair"] or DEFAULT_HAIR[full["base"]],
                     "head": HEAD_IDS[full["head"]], "outfit": OUTFIT_IDS[full["outfit"]], "pack": PACK_IDS[full["pack"]],
                     "facialHair": full["facial"], "detail": full["detail"], "skin": full["skin"],
                     "hairColour": full["hair_colour"], "eyes": full["eyes"]},
            "grid": strings(grid),
            "mini": mini_rows(base=full["base"], hair=full["hair"], head=full["head"], outfit=full["outfit"], pack=full["pack"]),
        })

    for head in HATS:  # the 100 shipped looks, default character
        for outfit in art.OUTFITS:
            for pack in art.PACKS:
                case(head=head, outfit=outfit, pack=pack)
    for hair in HAIR:  # every hairstyle on both bases with each headwear
        for base in BASES:
            for head in HATS + ["founders-crown"]:
                case(base=base, hair=hair, head=head, hair_colour="chestnut")
    for _ in range(300):
        case(base=rnd.choice(list(BASES)), hair=rnd.choice(list(HAIR)), head=rnd.choice(HATS + ["founders-crown"]),
             outfit=rnd.choice(list(art.OUTFITS)), pack=rnd.choice(list(art.PACKS)), facial=rnd.choice(list(FACIAL_HAIR)),
             detail=rnd.choice(list(DETAILS)), skin=rnd.choice(list(SKIN)), hair_colour=rnd.choice(list(HAIR_COLOURS)),
             eyes=rnd.choice(list(EYE_COLOURS)))
    return cases


def export_app():
    import json
    APP.mkdir(parents=True, exist_ok=True)
    data = json.dumps(export_data(), separators=(",", ":"), sort_keys=True)
    (APP / "characterData.generated.ts").write_text(
        "// Generated by design/assets/cosmetics/source/character.py. Do not edit.\n"
        "// Layer data of the approved personalization sprites (design page 07b, D24).\n"
        f"export const CHARACTER_DATA = {data} as const;\n")
    (APP / "characterGolden.generated.json").write_text(json.dumps(export_golden(), separators=(",", ":")) + "\n")
    print("wrote app data")


if __name__ == "__main__":
    main()
    export_app()
