"""Builds the app's clothes, hair and lantern art from the approved drawings, without writing into design/.

Run: python3 prototype/map/tools/buildClothesArt.py  (needs Pillow and NumPy)

- Hair, clothes and headwear become layers in src/avatar/clothes.generated.ts: design/places/avatar-options/sprites.py.
- The eight pieces that move become sheets of frames, drawn behind and in front of the character, and pixels for the map:
  design/places/clothes/build_clothes.py. What moves on the body itself is stored as rows of the outfit, one set a frame.
- The lantern of "Firefly keeper" becomes one sheet for every number of fireflies: design/places/clothes/build_lanterns.py.
- clothesGolden.generated.json holds a checksum of the design's own drawing of every look clothes.test.ts compares.
- Pants, shoes and the backs of the tops are tables from design/places/characters/wear.py; the flames of the Spark shoes
  move apart from the bolt of the Spark shirt.
- personGolden.generated.json holds a checksum of the whole character on the taller body, from the front and from behind,
  drawn by design/places/characters/polish.py and wear.py, for person.test.ts.
"""
import json
import shutil
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
APP = ROOT / "prototype/map"
OUT = APP / "assets/clothes"
sys.dont_write_bytecode = True
sys.path.insert(0, str(ROOT / "design/places/clothes"))
import build_clothes as art  # noqa: E402
import build_lanterns as lanterns  # noqa: E402
sys.path.append(str(ROOT / "design/places/characters"))
import polish  # noqa: E402
import wear  # noqa: E402
from build_art import APPROVED_BARE, APPROVED_HAT, GROUPS, HAIR, HEADWEAR, OUTFITS, c, compose, garment, headpiece, mini_grid  # noqa: E402

avatar = art.avatar
IDS = {"map-tube": "map_tube_pack", "lantern": "lantern_pack"}
snake = lambda key: IDS.get(key, key.replace("-", "_"))
NEAREST = Image.Resampling.NEAREST
#: The sheets leave one clear art pixel round every frame, so a frame never shows the edge of the next one.
GUTTER = 1
KEYS = {tuple(art.PAL[key][:3]): key for key in reversed(art.PAL) if art.PAL[key]}


def lines(rows, width=21):
    return {str(j): line for j, line in sorted(rows.items()) if line.strip(".")}


def runs(image, opaque=True, box=None):
    """[x, y, keys]: what an image shows, as pieces of rows in palette keys."""
    out, px = [], image.load()
    x0, y0, x1, y1 = box or (0, 0, *image.size)
    for y in range(y0, y1):
        x = x0
        while x < x1:
            if px[x, y][3] < 255:
                x += 1
                continue
            start, text = x, ""
            while x < x1 and px[x, y][3] == 255:
                text += KEYS[px[x, y][:3]]
                x += 1
            out.append([start, y, text])
    return out


def shift(items, dx, dy):
    return [[x - dx, y - dy, text] for x, y, text in items]


# ------------------------------------------------------------------------------------------------ hair, clothes, headwear
group_of = {name: group for group, names in GROUPS.items() for name in names}
hairs = {}
for name, hair in HAIR.items():
    entry = {"name": hair["name"], "front": lines(hair["front"]), "back": lines(hair.get("back", {})), "mini": lines(hair["mini"])}
    for key, given in (("hatFront", "hat_front"), ("hatBack", "hat_back"), ("miniHat", "mini_hat")):
        if hair.get(given):
            entry[key] = lines(hair[given])
    hairs[snake(name)] = entry
approved = {name: {"mini": lines(rows)} for name, rows in APPROVED_BARE.items()}
for name, hair in APPROVED_HAT.items():
    approved[name].update(hatFront=lines(hair["front"]), hatBack=lines(hair["back"]), miniHat=lines(hair["mini"]))

for piece in art.PIECES:
    art.PIECES[piece]["draw"](art.PIECES[piece]["still"])  # puts the outfits of the moving pieces beside the others
ANIMATED = {snake(piece): (piece, item) for piece, item in art.PIECES.items()}
WORN = {item["wear"]: snake(piece) for piece, item in art.PIECES.items() if "wear" in item}
STILL = {name: dict(rows=dict(OUTFITS[name]["rows"]), mini=list(OUTFITS[name]["mini"])) for name in OUTFITS}
app_outfit = lambda name: WORN.get(name, snake(name))
outfits = {app_outfit(name): {"rows": lines(outfit["rows"]), "mini": outfit["mini"], "covers": name in WORN} for name, outfit in STILL.items()}
headwear = {snake(name): {"front": lines(h["front"]), "mini": lines(h["mini"]), "covers": h["covers"]} for name, h in HEADWEAR.items()}

# ------------------------------------------------------------------------------------------------ what moves
if OUT.exists():
    shutil.rmtree(OUT)
for folder in ("items", "motion", "lantern"):
    (OUT / folder).mkdir(parents=True)


def sheet(frames, cell, columns, path):
    width, height = frames[0].width + 2 * GUTTER, frames[0].height + 2 * GUTTER
    out = Image.new("RGBA", (width * columns, height * -(-len(frames) // columns)))
    for n, frame in enumerate(frames):
        out.paste(frame, (n % columns * width + GUTTER, n // columns * height + GUTTER))
    colours = out.getcolors(256)
    out = out.resize((out.width * cell, out.height * cell), NEAREST)
    if colours:  # indexed, with the alpha of each colour
        out = out.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE) if exact(out) else out
    out.save(path, optimize=True)


def fitted(name, frame):
    """A frame beside the 21 x 26 character, on the 21 x 30 one: a frame is 41 x 36, the character starts at OX, OY."""
    if frame is None:
        return None
    out = Image.new("RGBA", (frame.width, frame.height + 4))
    for y, row in enumerate(polish.FIT.get(name, polish.FIT["stretch"])[1:-1]):
        if 0 <= row + art.OY < frame.height:
            out.paste(frame.crop((0, row + art.OY, frame.width, row + art.OY + 1)), (0, y))
    return out


def exact(image):
    return image.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).convert("RGBA").tobytes() == image.tobytes()


as_image = lambda layer: None if layer is None else layer if isinstance(layer, Image.Image) else layer.image()
motion, sheets = {}, []
for name, (piece, item) in ANIMATED.items():
    count = art.count(piece)
    ms = 100 if count == 24 else 200
    cell, columns = (8, 6) if count == 24 else (10, 4)
    layers, body, mini, maps = ([], []), [], [], ([], [])
    for k in range(count):
        for side, layer in zip(layers, map(as_image, item["draw"](k))):
            side.append(fitted(name, layer))
        if "wear" in item:
            now, still = OUTFITS[item["wear"]], STILL[item["wear"]]
            body.append({str(j): line for j, line in now["rows"].items() if line != still["rows"][j]})
            mini.append({str(j): line for j, line in enumerate(now["mini"]) if line != still["mini"][j]})
        back, _, front = art.map_layers(piece, k)
        maps[0].append(shift(runs(back), art.MX + 1, art.MY + 1))
        maps[1].append(shift(runs(front), art.MX + 1, art.MY + 1))
    entry = {"slot": item["slot"], "frames": count, "ms": ms, "still": item["still"], "columns": columns}
    crop = (art.OX, art.OY, art.OX + 21, art.OY + 30)
    for side, frames in zip(("back", "front"), layers):
        entry[side] = any(frame is not None and frame.getbbox() for frame in frames)
        if entry[side]:
            sheet(frames, cell, columns, OUT / "motion" / f"{name}-{side}.png")
            sheets.append(f"{name}-{side}")
            entry[f"{side}Still"] = shift(runs(frames[item["still"]], box=crop), art.OX, art.OY)
    if any(body):
        entry["body"] = body
    if any(mini):
        entry["mini"] = mini
    entry["map"] = {side: frames for side, frames in zip(("back", "front"), maps) if any(frames)}
    motion[name] = entry
for item in art.PIECES.values():
    item["draw"](item["still"])
# The bolt moves with the shirt; the light and the flames belong to the shoes.
spark, shoes = motion["spark_runner"], {**motion["spark_runner"], "slot": "shoes"}
lit = ["24" not in rows for rows in spark["body"]]
SPARKS = wear.SHOES["spark_shoes"]
shoes["body"] = [{} if on else {str(j): row for j, row in wear.GLOW.items()} for on in lit]
shoes["mini"] = [{} if on else {"5": wear.MINI_GLOW} for on in lit]
motion["spark_runner"] = {**{key: value for key, value in spark.items() if key not in ("mini", "frontStill")}, "front": False, "map": {},
                          "body": [{j: row for j, row in rows.items() if int(j) < 21} for rows in spark["body"]]}
motion["spark_shoes"] = shoes
(OUT / "motion/spark_runner-front.png").rename(OUT / "motion/spark_shoes-front.png")
sheets[sheets.index("spark_runner-front")] = "spark_shoes-front"

# ------------------------------------------------------------------------------------------------ pants, shoes and backs
INKS = {**art.PAL, **wear.INKS}
assert not any(art.PAL.get(key) for key in wear.INKS), "a new colour took the letter of another"


def without(pack, sides, **look):
    kept = dict(avatar.a.PACKS[pack])
    avatar.a.PACKS[pack].update({side: [] for side in sides})
    try:
        return compose(pack=pack, **look)
    finally:
        avatar.a.PACKS[pack].update(kept)


OUTFITS["nothing"] = {"rows": {j: "." * 21 for j in range(15, 26)}, "mini": ["." * 11] * 6}
OUTFITS["cloth"] = {"rows": {j: "#" * 21 for j in range(15, 26)}, "mini": ["." * 11] * 6}
#: A top on a bare body, with the straps of a pack where it shows them.
on_body = lambda top, pack=None: without(pack or "daypack", ["back"] if pack and top not in WORN else ["back", "front"], hair="buzz", head="none", outfit=top)
NEW_OUTFITS = [name for name in OUTFITS if name not in ("nothing", "cloth")]
TOPS = avatar.EVERYDAY + avatar.EARNED + ["solstice"] + NEW_OUTFITS
cape = motion["wind_cape"]["backStill"]
backs = {app_outfit(top): wear.back_cells(on_body(top), app_outfit(top), art.PAL, cape) for top in TOPS}


def table_rows(tops_cells):
    grid = {}
    for (j, i), key in tops_cells.items():
        grid.setdefault(j, ["."] * 21)[i] = key
    return {str(j): "".join(row) for j, row in sorted(grid.items())}


pieces = {
    "pants": wear.PANTS, "shoes": wear.SHOES, "bare": wear.BARE, "onePiece": wear.ONE_PIECE, "coversPants": wear.COVERS_PANTS, "coversShoes": wear.COVERS_SHOES,
    "long": wear.LONG, "redrawn": wear.REDRAWN, "own": wear.OWN, "backs": {top: table_rows(found) for top, found in backs.items()},
    "onBack": {pack: {"row": row, "column": column, "rows": rows} for pack, (row, column, rows) in wear.ON_BACK.items()},
    "hatBehind": wear.HAT_BEHIND, "onHair": wear.ON_HAIR, "apart": wear.APART,
    "mini": {"pants": wear.MINI_PANTS, "shoes": wear.MINI_SHOES, "long": wear.MINI_LONG, "redrawn": wear.MINI_REDRAWN},
}

# ------------------------------------------------------------------------------------------------ the things on their own
cells, drawn = {}, {}
icons = {**{snake(n): headpiece(n) for n in HEADWEAR}, **{snake(n): garment(n) for n in NEW_OUTFITS if n not in WORN},
         **{name: art.on_its_own(piece) for name, (piece, _) in ANIMATED.items()}}
def item(rows):
    """Pants or shoes on their own. Pants are four rows high on the body; as a thing they are longer."""
    grid = [["." if key in "sk" else key for key in row] for row in rows]
    solid = [[key not in "O." for key in row] for row in grid]
    for y, row in enumerate(grid):
        for x in range(21):
            if row[x] == "." and any(0 <= y + d < len(grid) and solid[y + d][x] for d in (-1, 1)):
                row[x] = "O"
    image = polish.picture(grid, {key: value[:3] for key, value in INKS.items() if value})
    return image.crop(image.getbbox())


LONGER = {"swing_skirt": (23, 24, 24, 25), "running_shorts": (24, 25, 25)}
for name, rows in wear.PANTS.items():
    legs = [rows[j] for j in LONGER.get(name, (24, 24, 25, 26, 26, 27))]
    # The waist is as wide as the legs.
    legs = [row[:5] + "." + row[6:15] + "." + row[16:] if row[4:7] == ".OO" else row for row in legs]
    icons[name] = item(["." * 21, *legs, "." * 21])
for name, rows in wear.SHOES.items():
    icons[name] = item(["." * 21, *(row for _, row in sorted(rows.items())), "." * 21])
for name, image in icons.items():
    size = max(image.size)
    square = Image.new("RGBA", (size, size))
    square.paste(image, ((size - image.width) // 2, (size - image.height) // 2))
    square.resize((size * 12, size * 12), NEAREST).save(OUT / "items" / f"{name}.png", optimize=True)
    cells[name] = size
    left, top, right, bottom = image.getbbox()
    drawn[name] = [right - left, bottom - top]

# ------------------------------------------------------------------------------------------------ the lantern
STEPS = (0, 3, 5, 8, 11, 14, 17, 20)
for n in range(lanterns.GOAL + 1):
    sheet([lanterns.draw("buddy", n, k) for k in STEPS], 8, 4, OUT / "lantern" / f"{n}.png")
    if n:
        sheet([lanterns.draw("buddy", n, k, 0.5) for k in STEPS], 8, 4, OUT / "lantern" / f"{n}-new.png")

# ------------------------------------------------------------------------------------------------ files for the app
dump = lambda value: json.dumps(value, separators=(",", ":"), ensure_ascii=False)
used = set(json.dumps([hairs, approved, outfits, headwear, motion, pieces], ensure_ascii=False))
palette = {key: list(value[:3]) for key, value in {**INKS, **wear.shades}.items() if value and key in used and key not in "shHkre."}
data = {"palette": palette, "groups": {group: [snake(n) for n in names] for group, names in GROUPS.items()}, "hairs": hairs, "approved": approved,
        "outfits": outfits, "headwear": headwear, "pieces": pieces}
head = "// Generated by tools/buildClothesArt.py from design/places/avatar-options, design/places/clothes and design/places/characters/wear.py. Do not edit.\n"
(APP / "src/avatar/clothes.generated.ts").write_text(
    head + f"export const CLOTHES = {dump(data)} as const;\nexport const CLOTHES_MOTION = {dump(motion)} as const;\nexport const CLOTHES_CELLS: Record<string, number> = {dump(cells)};\n"
    f"export const CLOTHES_DRAWN: Record<string, readonly [number, number]> = {dump(drawn)};\n")
table = lambda folder, names: "{\n" + "".join(f'  "{n}": require("../../assets/clothes/{folder}/{n}.png"),\n' for n in names) + "}"
(APP / "src/avatar/clothesSources.generated.ts").write_text(
    head + 'import type { ImageSourcePropType } from "react-native";\n'
    + f"export const CLOTHES_ICONS: Record<string, ImageSourcePropType> = {table('items', icons)};\n"
    + f"export const MOTION_SHEETS: Record<string, ImageSourcePropType> = {table('motion', sheets)};\n"
    + f"export const LANTERNS: Record<string, ImageSourcePropType> = {table('lantern', [str(n) for n in range(31)] + [f'{n}-new' for n in range(1, 31)])};\n")


# ------------------------------------------------------------------------------------------------ the design's own drawings, to compare
def checksum(rows):
    value = 0x811C9DC5
    for row in rows:
        for char in row:
            value = ((value ^ ord(char)) * 0x01000193) & 0xFFFFFFFF
    return "%08x" % value


def hexes(image):
    px = image.load()
    return ["".join("------" if px[x, y][3] < 255 else "%02x%02x%02x" % px[x, y][:3] for x in range(image.width)) for y in range(image.height)]


def colours_of(look):
    return {**art.PAL, **c.palette(skin=look["skin"], hair_colour=look["hair_colour"], eyes="umber"), **{key: art.PAL[key] for key in "4560@%&^~123789"}}


def painted(grid, look):
    colours = colours_of(look)
    image = Image.new("RGBA", (len(grid[0]), len(grid)))
    for y, row in enumerate(grid):
        for x, key in enumerate(row):
            if key != "." and colours.get(key):
                image.putpixel((x, y), (*colours[key][:3], 255))
    return image


def body(look):
    """As build_clothes.frame: an outfit of a moving piece lies over the straps."""
    shape = {key: value for key, value in look.items() if key not in ("skin", "hair_colour")}
    pack = avatar.a.PACKS[shape["pack"]]
    front = pack["front"]
    if shape["outfit"] in WORN:
        pack["front"] = []
    grid = compose(**shape)
    pack["front"] = front
    c.MINI_STRAPS["none"] = "?"
    small = mini_grid(**(shape | {"pack": "none"} if shape["outfit"] in WORN else shape))
    small = [[OUTFITS[shape["outfit"]]["mini"][y - 8][x - 1] if key == "?" else key for x, key in enumerate(row)] for y, row in enumerate(small)]
    return grid, small


SKINS, COLOURS = list(c.SKIN), list(c.HAIR_COLOURS)
heads = ["none", "gold-cap", "straw-hat", "star-beanie", "goggle-cap", "ranger-hat", "ridgeline-hat", "surveyor-visor", "nightfall-hood", "windrunner-hood", "founders-crown", "flower-crown", "headscarf"]
packs = avatar.PACKS
clothes = avatar.EVERYDAY + avatar.EARNED + NEW_OUTFITS
looks = [dict(hair=hair, head=head, outfit=clothes[(n + m) % len(clothes)], pack=packs[(n * 2 + m) % len(packs)])
         for n, hair in enumerate(list(HAIR) + list(APPROVED_BARE)) for m, head in enumerate(heads)]
looks += [dict(hair=list(HAIR)[(n + m) % len(HAIR)], head="none", outfit=outfit, pack=pack) for n, outfit in enumerate(NEW_OUTFITS) for m, pack in enumerate(packs)]
golden = []
for n, look in enumerate(looks):
    look.update(base=("masculine", "feminine")[n % 2], skin=SKINS[n % len(SKINS)], hair_colour=COLOURS[n % len(COLOURS)])
    grid, small = body(look)
    golden.append([*(snake(look[key]) if key != "outfit" else app_outfit(look[key]) for key in ("hair", "head", "outfit", "pack", "base")), look["skin"], look["hair_colour"],
                   checksum(hexes(painted(grid, look))), checksum(hexes(painted(small, look)))])
people = []
FACES = [(beard, detail, eyes) for beard in polish.BEARDS for detail in (*polish.DETAILS, "glasses") for eyes in polish.EYES]
MOODS = list(polish.MOUTHS)
for n, look in enumerate(looks):
    beard, detail, eyes = FACES[n * 7 % len(FACES)]
    top, pack = app_outfit(look["outfit"]), snake(look["pack"])
    worn = {"hair": snake(look["hair"]), "head": snake(look["head"]), "outfit": top, "pack": pack, "base": look["base"], "skin": look["skin"], "hairColour": look["hair_colour"],
            "eyes": eyes, "facialHair": beard, "detail": detail, "face": MOODS[n // 2 % len(MOODS)],
            # Every third look in what came with the outfit, the others mixed.
            "pants": list(wear.PANTS)[(n - n // 3) % 6] if n % 3 else wear.own(top, "pants"), "shoes": list(wear.SHOES)[n // 6 % 6] if n % 3 else wear.own(top, "shoes")}
    palette_of = {**{key: value[:3] for key, value in colours_of(look).items() if value}, **wear.INKS}
    head = {"hair": look["hair"], "head": look["head"], "base": "masculine"}  # the face is drawn on the bare layers
    behind = n % 5 == 4
    if behind:
        bare = without(look["pack"], ["back", "front"], outfit="nothing", **head)
        grid = wear.from_behind(bare, worn["hair"], worn["head"], backs[top], top, worn["pants"], worn["shoes"], pack, look["base"] == "feminine")
        made = polish.seam(grid, {**polish.colours({"look": worn, "palette": palette_of}), **wear.shades})
    else:
        under, over = (without(look["pack"], ["front"], outfit=outfit, **head) for outfit in ("nothing", "cloth"))
        clothes_on = wear.body(wear.top_cells(on_body(look["outfit"], look["pack"]), top), top, worn["pants"], worn["shoes"])
        dressed = polish.closed(wear.worn(under, over, polish.fitted(clothes_on))) if look["base"] == "feminine" else wear.worn(under, over, clothes_on)
        made = polish.seam(*polish.faced(dressed, worn, polish.colours({"look": worn, "palette": palette_of}), worn["face"]))
    drawn = hexes(polish.picture(*made))
    people.append({"look": worn, "drawn": checksum(drawn), **({"behind": True} if behind else {}), **({"rows": drawn} if n in (0, 1, 2, 4) else {})})
(APP / "src/avatar/personGolden.generated.json").write_text(dump(people) + "\n")
frames = []
for name, (piece, item) in ANIMATED.items():
    look = item["look"]
    worn = [snake(look["hair"]), "none", app_outfit(look.get("outfit", "trail-jacket")), "masculine", look["skin"], look["hair_colour"]]
    for k in range(art.count(piece)):
        frames.append([name, k, *worn, checksum(hexes(art.map_frame(piece, k)))])
(APP / "src/avatar/clothesGolden.generated.json").write_text(dump({"looks": golden, "map": frames}) + "\n")
print(len(golden), "looks,", len(frames), "map frames,", len(icons), "things,", sum(f.stat().st_size for f in OUT.rglob("*.png")) // 1024, "KB of pictures")
