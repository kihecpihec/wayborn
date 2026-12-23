"""PROPOSAL (not approved): draws the avatar studies into art/. Run: python3 design/places/avatar-options/build_art.py (Pillow).

The approved sprite sources are read, never written. Before drawing, every approved hairstyle, hat, outfit and pack is composed
here and must match the approved script pixel for pixel, so the rules added for the new pieces change no look a player has today.
"""
import runpy
from pathlib import Path

from PIL import Image

from sprites import APPROVED_BARE, APPROVED_HAT, DYES, GROUPS, HAIR, HEADWEAR, OUTFITS

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
ART = HERE / "art"


def approved():
    """character.py plus the level and mastery gear of atelier.py, with atelier's own image writes switched off."""
    save, mkdir, write = Image.Image.save, Path.mkdir, Path.write_text
    Image.Image.save = Path.mkdir = Path.write_text = lambda *a, **k: None
    try:
        return runpy.run_path(str(REPO / "design/m10-1/atelier.py"))["c"]
    finally:
        Image.Image.save, Path.mkdir, Path.write_text = save, mkdir, write


c = approved()
a = c.art
W, H = c.W, c.H
PAL = {**a.PAL, **c.EXTRA, **DYES}
HATS = [h for h in c.HATS if h != "jetstream"]  # five from the start and the shop, four earned; jetstream is an alternate colour
HAIR_NAMES = {**{k: v[0] for k, v in c.HAIR.items()}, **{k: v["name"] for k, v in HAIR.items()}}
LOOK = dict(base="feminine", hair="long", head="none", outfit="trail-jacket", pack="daypack", facial="none", detail="none")
COLOURS = dict(skin="peach", hair_colour="ink", eyes="umber")
FACE = ("..sssssss..", "..sessses..", "..sssssss..")


def pixels(rows):
    return [(j, i, k) for j, line in rows.items() for i, k in enumerate(line) if k != "." and 0 <= j < H]


def compose(states=True, **look):
    """The 21 x 26 character. states=False draws approved hair under a hat exactly as today."""
    look = {**LOOK, **look}
    hair, head, outfit, pack = look["hair"], look["head"], look["outfit"], a.PACKS[look["pack"]]
    grid = c.compose_body(look["base"])
    poncho = False
    if outfit in OUTFITS:
        for j, line in OUTFITS[outfit]["rows"].items():
            grid[j] = list(line)
    else:
        torso, extra, poncho = a.OUTFITS[outfit]
        for j, line in (a.poncho_rows() if poncho else torso).items():
            grid[j] = list(line)
        c.paint(grid, extra)
    if not poncho:  # a strap lies on cloth, never on an arm or an outline
        c.paint(grid, [p for p in pack["front"] if outfit not in OUTFITS or grid[p[0]][p[1]] not in "Osk"])
    c.paint(grid, c.layer(c.DETAILS[look["detail"]][1]))
    c.paint(grid, c.layer(c.FACIAL_HAIR[look["facial"]][1]))
    scarf = head == "headscarf"
    hatted = head in c.HATS
    new = HAIR.get(hair)
    front, back = (new["front"], new.get("back", {})) if new else c.HAIR[hair][1:]
    under = {}
    if hatted and new:
        under = {"front": new.get("hat_front"), "back": new.get("hat_back")}
    elif hatted and states:
        under = APPROVED_HAT.get(hair, {})
    behind = []
    if not scarf:
        c.paint(grid, pixels(under["front"]) if under.get("front") else [p for p in pixels(front) if p[0] >= (9 if hatted else 0)])
        if hair == "crop":
            c.paint(grid, c.crop_lower())
        behind = pixels(under.get("back") or back)
    behind_hair = [p for p in behind if grid[p[0]][p[1]] == "."]
    behind_pack = {}
    for j, i, k in pack["back"]:
        if 0 <= i < W and j < H and grid[j][i] == ".":
            behind_pack.setdefault((j, i), k)
    c.paint(grid, behind_hair)
    c.paint(grid, [(j, i, k) for (j, i), k in behind_pack.items()])
    if hatted:
        for j in range(9):
            grid[j] = list(a.HATS[head][j])
        if new or under:  # new: hair wider than the hat shows beside it, as packs already do
            c.paint(grid, [p for p in behind if p[0] < 9 and grid[p[0]][p[1]] == "."])
        c.paint(grid, [(j, i, k) for (j, i), k in behind_pack.items() if j < 9 and grid[j][i] == "."])
    elif head == "founders-crown":
        c.paint(grid, c.layer(c.CROWN))
    elif head in HEADWEAR:
        c.paint(grid, pixels(HEADWEAR[head]["front"]))
    return grid


def mini_grid(**look):
    """The 13 x 15 map sprite, now with its own drawing for a bare head."""
    look = {**LOOK, **look}
    hair, head, outfit = look["hair"], look["head"], look["outfit"]
    hatted, new = head in c.HATS or head == "founders-crown", HAIR.get(hair)
    grid = c.mini2.build(head if head in c.HATS else "gold-cap", c.MINI_OUTFITS.get(outfit, ("n", "N", "z")))
    if head == "founders-crown":
        grid[:4] = [list(r) for r in c.MINI_CROWN]
    elif not hatted:
        grid[:4] = [list("." * 11), list("." * 11), list("." * 11), list(FACE[0])]
    if outfit in OUTFITS:
        grid[7:13] = [list(r) for r in OUTFITS[outfit]["mini"]]
    for j in (7, 8):
        for i in (2, 8):
            if outfit not in OUTFITS or grid[j][i] not in ".s":
                grid[j][i] = c.MINI_STRAPS[look["pack"]]
    if hatted and not new and hair not in APPROVED_HAT:  # exactly as today
        face, extra = c.MINI_FACE[hair]
        grid[4:7] = [list(r) for r in face]
        c.paint(grid, [(j, i, "h") for j, i in extra])
    else:
        grid[4:7] = [list(r) for r in FACE]
        if hatted:
            source = new or APPROVED_HAT[hair]
            c.paint(grid, pixels(source.get("mini_hat") or {j: r for j, r in source["mini"].items() if j >= 4}))
        elif head != "headscarf":
            c.paint(grid, pixels(new["mini"] if new else APPROVED_BARE[hair]))
    if head in HEADWEAR:
        c.paint(grid, pixels(HEADWEAR[head]["mini"]))
    return c.mini2.outline(grid)


def render(rows, scale, look):
    pal = c.palette(**{k: look.get(k, v) for k, v in COLOURS.items()})
    return c.draw(rows({k: v for k, v in look.items() if k not in COLOURS}), {**pal, **DYES}, scale)


def large(scale=1, **look):
    return render(lambda k: compose(**k), scale, look)


def mini(scale=1, **look):
    return render(lambda k: mini_grid(**k), scale, look)


def portrait(scale=1, rows=17, **look):
    """Option tiles: rows 0 to 16 at full width, so wide hair isn't cut at the sides."""
    return render(lambda k: compose(**k)[:rows], scale, look)


def crop(image):
    return image.crop(image.getbbox())


def outlined(grid):
    """Closes the outline round loose cloth."""
    grid = [["."] * (len(grid[0]) + 2)] + [["."] + list(r) + ["."] for r in grid] + [["."] * (len(grid[0]) + 2)]
    out = [r[:] for r in grid]
    for j, line in enumerate(grid):
        for i, k in enumerate(line):
            near = [grid[y][x] for y, x in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)) if 0 <= y < len(grid) and 0 <= x < len(line)]
            if k == "." and any(n not in ".O" for n in near):
                out[j][i] = "O"
    return out


def garment(outfit, scale=1):
    """The outfit without a body, as it hangs on the rail and lies on a tile: no skin, legs or boots."""
    if outfit in OUTFITS:
        grid = [list(OUTFITS[outfit]["rows"][j]) for j in range(15, 26)]
        for j, line in enumerate(grid):
            shoes = j >= 9 and outfit in ("overalls", "climber", "puffer")
            legs = "b7" if outfit == "trail-skirt" else "b"
            grid[j] = ["." if k in "sk" + legs or shoes else k for k in line]
    else:
        body, worn = c.compose_body("feminine"), compose(outfit=outfit, hair="buzz")
        grid = [["." if k in "skv" else k for k in worn[j]] for j in range(15, 21)]
        grid += [["." if k == body[j][i] or k in "skv" else k for i, k in enumerate(worn[j])] for j in range(21, 26)]
        if outfit == "trail-jacket":
            grid = [["n" if worn[15 + j][i] == "v" else k for i, k in enumerate(line)] for j, line in enumerate(grid[:6])]
    cloth = lambda j, i: 0 <= j < len(grid) and 0 <= i < W and grid[j][i] not in ".O"
    kept = [[k if k != "O" or any(cloth(j + y, i + x) for y in (-1, 0, 1) for x in (-1, 0, 1)) else "." for i, k in enumerate(line)] for j, line in enumerate(grid)]
    return crop(c.draw(outlined(kept), PAL, scale))


def headpiece(head, scale=1):
    """A hat or scarf on its own, trimmed."""
    if head in HEADWEAR:
        rows = HEADWEAR[head].get("icon") or HEADWEAR[head]["front"]
        grid = [list(rows.get(j, "." * W)) for j in range(H)]
        return crop(c.draw(outlined(grid), PAL, scale))
    return crop(c.draw(a.HATS[head], PAL, scale))


def verify():
    """Every approved look is still exactly the approved one."""
    n = 0
    for hair in c.HAIR:
        for head in HATS + ["none", "founders-crown"]:
            for outfit in a.OUTFITS:
                for pack in a.PACKS:
                    for base in c.BASES:
                        look = dict(base=base, hair=hair, head=head, outfit=outfit, pack=pack)
                        assert compose(states=False, **look) == c.compose(**look), look
                        n += 1
    return n


def check():
    """Every new combination: eyes and mouth stay visible, the outline is closed, nothing leaves the grid."""
    n, heads = 0, HATS + ["none", "founders-crown", *HEADWEAR]
    for hair in HAIR_NAMES:
        for head in heads:
            for outfit in EVERYDAY + EARNED + list(OUTFITS):
                if hair not in HAIR and head not in HEADWEAR and outfit not in OUTFITS:
                    continue
                for pack in PACKS:
                    grid = compose(hair=hair, head=head, outfit=outfit, pack=pack)
                    where = (hair, head, outfit, pack)
                    assert len(grid) == H and all(len(line) == W for line in grid), where
                    face = "".join(grid[12][7:9] + grid[12][12:14]) + grid[13][10]
                    assert face == "weewP", (where, face)
                    if hair in HAIR and head == "none":
                        for j, line in enumerate(HAIR[hair]["front"].values(), min(HAIR[hair]["front"])):
                            for i, k in enumerate(line):
                                if k in "hHg":
                                    for y, x in ((j + 1, i), (j - 1, i), (j, i + 1), (j, i - 1)):
                                        assert 0 <= y < H and 0 <= x < W and grid[y][x] != ".", (where, j, i)
                    assert len(mini_grid(hair=hair, head=head, outfit=outfit, pack=pack)) == 15
                    n += 1
    return n


def hair_kept(hair, head, states):
    """Hair pixels still visible with a hat on."""
    return sum(k in "hH" for line in compose(states=states, hair=hair, head=head) for k in line)


def outlines(names):
    """Outfits grouped by the outline of the body below the head: a recolour falls into the same group."""
    seen = {}
    for o in names:
        shape = tuple(tuple(k != "." for k in line) for line in compose(outfit=o, hair="buzz")[15:])
        seen.setdefault(shape, []).append(o)
    return list(seen.values())


EVERYDAY = ["trail-jacket", "rain-slicker", "star-coat", "ranger-coat", "rust-poncho"]
PACKS = [p for p in a.PACKS if p != "aurora"]
EARNED = [o for o in a.OUTFITS if o not in EVERYDAY and o != "solstice"]

# The example player of the frames, and twelve looks for the board. Names and choices are illustrative.
PLAYER = dict(base="feminine", skin="tan", hair_colour="brown", eyes="umber")
STEPS = {
    "today": dict(hair="coils", head="gold-cap"),
    "no-hat": dict(hair="coils", head="none"),
    "straw": dict(hair="coils", head="straw-hat"),
    "flowers": dict(hair="puffs", head="flower-crown", outfit="meadow-dress"),
    "puffs": dict(hair="puffs", head="none"),
    "dress": dict(hair="puffs", head="none", outfit="meadow-dress"),
    "climber": dict(hair="box-braids", head="none", outfit="climber"),
}
LOOKS = [
    dict(base="feminine", skin="tan", hair_colour="brown", hair="puffs", outfit="meadow-dress", pack="daypack"),
    dict(base="feminine", skin="deep", hair_colour="ink", hair="box-braids", outfit="climber", pack="daypack"),
    dict(base="feminine", skin="porcelain", hair_colour="ginger", hair="waves", outfit="duster", pack="field-satchel", detail="freckles"),
    dict(base="feminine", skin="honey", hair_colour="ink", hair="bob", outfit="breeze-set", pack="daypack", detail="glasses"),
    dict(base="feminine", skin="brown", hair_colour="ink", hair="afro", outfit="starlight-gown", pack="lantern"),
    dict(base="feminine", skin="peach", hair_colour="blond", hair="side-braid", outfit="trail-skirt", pack="daypack"),
    dict(base="feminine", skin="tan", head="headscarf", hair="long", outfit="trail-skirt", pack="daypack"),
    dict(base="feminine", skin="porcelain", hair_colour="ocean", hair="undercut", outfit="puffer", pack="map-tube"),
    dict(base="feminine", skin="brown", hair_colour="brown", hair="locs", outfit="overalls", pack="bedroll"),
    dict(base="feminine", skin="peach", hair_colour="auburn", hair="shag", head="ranger-hat", outfit="duster", pack="bedroll"),
    dict(base="feminine", skin="honey", hair_colour="silver", hair="fringe", head="flower-crown", outfit="starlight-gown", pack="daypack"),
    dict(base="masculine", skin="deep", hair_colour="ink", hair="cornrows", outfit="breeze-set", pack="daypack", facial="beard"),
]
BOARD_HATS = ["none", "gold-cap", "straw-hat", "star-beanie", "flower-crown"]


def export():
    """2x files: 8 image pixels are 4 pt, 6 are 3 pt, 5 are the map marker's 2.5 pt."""
    ART.mkdir(exist_ok=True)
    for old in ART.glob("*.png"):
        old.unlink()
    save = lambda image, name: image.save(ART / f"{name}.png", optimize=True)
    for name, look in STEPS.items():
        save(large(8, **PLAYER, **look), f"player-{name}")
        save(large(6, **PLAYER, **look), f"mirror-{name}")
        save(mini(5, **PLAYER, **look), f"map-{name}")
    for n, look in enumerate(LOOKS, 1):
        save(large(8, **look), f"look-{n}")
        save(mini(5, **look), f"look-{n}-map")
    for hair in HAIR_NAMES:
        save(portrait(6, **PLAYER, hair=hair), f"hair-{hair}")
        for head in BOARD_HATS:
            save(large(5, **PLAYER, hair=hair, head=head), f"hats-{hair}-{head}")
    for hair in APPROVED_HAT:
        save(large(6, **PLAYER, states=False, hair=hair, head="gold-cap"), f"under-{hair}-today")
        save(large(6, **PLAYER, hair=hair, head="gold-cap"), f"under-{hair}")
    save(portrait(8, 15, **PLAYER, hair="coils"), "tile-no-hat")
    save(portrait(8, 15, **PLAYER, hair="puffs"), "tile-no-hat-puffs")
    for head in ("gold-cap", "straw-hat", "star-beanie", *HEADWEAR):
        save(headpiece(head, 8), f"head-{head}")
    for outfit in EVERYDAY + EARNED + list(OUTFITS):
        if outfit in OUTFITS:
            save(garment(outfit, 8), f"outfit-{outfit}")
            save(large(8, **PLAYER, hair="bob", outfit=outfit), f"player-worn-{outfit}")
            save(mini(5, **PLAYER, hair="bob", outfit=outfit), f"worn-{outfit}-map")
        else:
            save(large(6, **PLAYER, hair="long", outfit=outfit), f"worn-{outfit}")
        shape = [["O" if k != "." else "." for k in line] for line in compose(outfit=outfit, hair="buzz")[15:]]
        save(c.draw(shape, {"O": (249, 250, 255)}, 6), f"outline-{outfit}")
    save(c.mini(base="feminine", hair="long", head="none", skin="tan", hair_colour="brown", scale=5), "map-bare-today")
    save(large(8, **PLAYER, states=False, hair="long", head="gold-cap"), "hat-on-today")
    print(len(list(ART.glob("*.png"))), "files")


if __name__ == "__main__":
    print(verify(), "approved looks unchanged")
    print(check(), "new combinations checked")
    for k, v in dict(everyday=EVERYDAY, earned=EARNED, today=EVERYDAY + EARNED, new=list(OUTFITS), all=EVERYDAY + EARNED + list(OUTFITS)).items():
        print(k, len(v), "outfits,", len(outlines(v)), "outlines", outlines(v))
    for hair in APPROVED_HAT:
        print("hair pixels under the Gold cap:", hair, hair_kept(hair, "gold-cap", False), "->", hair_kept(hair, "gold-cap", True), "of", hair_kept(hair, "none", True))
    export()
