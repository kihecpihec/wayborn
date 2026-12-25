"""Builds the app's clothes, hair and lantern art from the approved drawings, without writing into design/.

Run: python3 prototype/map/tools/buildClothesArt.py  (needs Pillow and NumPy)

- Hair, clothes and headwear become layers in src/avatar/clothes.generated.ts: design/places/avatar-options/sprites.py.
- The eight pieces that move become sheets of frames, drawn behind and in front of the character, and pixels for the map:
  design/places/clothes/build_clothes.py. What moves on the body itself is stored as rows of the outfit, one set a frame.
- The lantern of "Firefly keeper" becomes one sheet for every number of fireflies: design/places/clothes/build_lanterns.py.
- clothesGolden.generated.json holds a checksum of the design's own drawing of every look clothes.test.ts compares.
- personGolden.generated.json holds the same for the whole character on the taller body with the new face, drawn by
  design/places/characters/polish.py, for person.test.ts.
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

# ------------------------------------------------------------------------------------------------ the things on their own
cells, drawn = {}, {}
icons = {**{snake(n): headpiece(n) for n in HEADWEAR}, **{snake(n): garment(n) for n in OUTFITS if n not in WORN},
         **{name: art.on_its_own(piece) for name, (piece, _) in ANIMATED.items()}}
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
used = set(json.dumps([hairs, approved, outfits, headwear, motion]))
palette = {key: list(value[:3]) for key, value in art.PAL.items() if value and key in used and key not in "shHkre."}
data = {"palette": palette, "groups": {group: [snake(n) for n in names] for group, names in GROUPS.items()}, "hairs": hairs, "approved": approved,
        "outfits": outfits, "headwear": headwear}
head = "// Generated by tools/buildClothesArt.py from design/places/avatar-options and design/places/clothes. Do not edit.\n"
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
clothes = avatar.EVERYDAY + avatar.EARNED + list(OUTFITS)
looks = [dict(hair=hair, head=head, outfit=clothes[(n + m) % len(clothes)], pack=packs[(n * 2 + m) % len(packs)])
         for n, hair in enumerate(list(HAIR) + list(APPROVED_BARE)) for m, head in enumerate(heads)]
looks += [dict(hair=list(HAIR)[(n + m) % len(HAIR)], head="none", outfit=outfit, pack=pack) for n, outfit in enumerate(OUTFITS) for m, pack in enumerate(packs)]
golden = []
for n, look in enumerate(looks):
    look.update(base=("masculine", "feminine")[n % 2], skin=SKINS[n % len(SKINS)], hair_colour=COLOURS[n % len(COLOURS)])
    grid, small = body(look)
    golden.append([*(snake(look[key]) if key != "outfit" else app_outfit(look[key]) for key in ("hair", "head", "outfit", "pack", "base")), look["skin"], look["hair_colour"],
                   checksum(hexes(painted(grid, look))), checksum(hexes(painted(small, look)))])
people = []
FACES = [(beard, detail, eyes) for beard in polish.BEARDS for detail in (*polish.DETAILS, "glasses") for eyes in polish.EYES]
for n, look in enumerate(looks):
    beard, detail, eyes = FACES[n * 7 % len(FACES)]
    grid, _ = body({**look, "base": "masculine"})  # the face is drawn on the bare layers
    worn = {"hair": snake(look["hair"]), "head": snake(look["head"]), "outfit": app_outfit(look["outfit"]), "pack": snake(look["pack"]), "base": look["base"],
            "skin": look["skin"], "hairColour": look["hair_colour"], "eyes": eyes, "facialHair": beard, "detail": detail}
    drawn = polish.picture(*polish.seam(*polish.polished({"look": worn, "plain": grid, "palette": {key: value[:3] for key, value in colours_of(look).items() if value}})))
    people.append({"look": worn, "drawn": checksum(hexes(drawn)), **({"rows": hexes(drawn)} if n < 3 else {})})
(APP / "src/avatar/personGolden.generated.json").write_text(dump(people) + "\n")
frames = []
for name, (piece, item) in ANIMATED.items():
    look = item["look"]
    worn = [snake(look["hair"]), "none", app_outfit(look.get("outfit", "trail-jacket")), look.get("base", "feminine"), look["skin"], look["hair_colour"]]
    for k in range(art.count(piece)):
        frames.append([name, k, *worn, checksum(hexes(art.map_frame(piece, k)))])
(APP / "src/avatar/clothesGolden.generated.json").write_text(dump({"looks": golden, "map": frames}) + "\n")
print(len(golden), "looks,", len(frames), "map frames,", len(icons), "things,", sum(f.stat().st_size for f in OUT.rglob("*.png")) // 1024, "KB of pictures")
