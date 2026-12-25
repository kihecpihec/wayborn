"""Render the app's avatar sprites from the approved layered definitions.

Run from anywhere: python3 -I prototype/map/tools/buildAvatarSprites.py  (needs Pillow)

Draws no new art: art.py, mini2.py and grid.json in design/assets/cosmetics/source are
the only sprite definitions, and design/places/characters/polish.py puts the large ones on
the taller body with the new face. Before writing anything it checks that this pipeline
reproduces the existing design exports pixel for pixel, before that last step. Item icons, the shop and goal
art are copied unchanged.
"""

import base64
import io
import shutil
import sys
import types
from itertools import product
from pathlib import Path

from PIL import Image

APP = Path(__file__).resolve().parent.parent
DESIGN = APP.parent.parent / "design" / "assets"
COSMETICS = DESIGN / "cosmetics"
SOURCE = COSMETICS / "source"
UI = APP / "assets" / "ui"
SRC = APP / "src" / "avatar"

HEADS = ["gold-cap", "straw-hat", "star-beanie", "goggle-cap", "ranger-hat"]
OUTFITS = ["trail-jacket", "rain-slicker", "rust-poncho", "star-coat", "ranger-coat"]
PACKS = ["daypack", "map-tube", "lantern", "bedroll"]
DEFAULT = ("gold-cap", "trail-jacket", "daypack")


def server_id(name):
    """The catalog id (supabase economy migration) of a design source name."""
    return {"map-tube": "map_tube_pack", "lantern": "lantern_pack"}.get(name, name.replace("-", "_"))


# Map-scale (M, D, S) colours and strap colour, as art.py palette keys.
MINI_OUTFITS = {
    "trail-jacket": ("n", "N", "z"),
    "rain-slicker": ("g", "G", "N"),
    "rust-poncho": ("x", "X", "z"),
    "star-coat": ("a", "A", "z"),
    "ranger-coat": ("V", "F", "c"),
}
MINI_STRAPS = {"daypack": "v", "map-tube": "B", "lantern": "m", "bedroll": "B"}

ITEM_ICONS = {
    **{server_id(item): f"hat-{item}.png" for item in HEADS},
    **{server_id(item): f"outfit-{item}.png" for item in OUTFITS},
    **{server_id(item): f"pack-{item}.png" for item in PACKS},
    # The Founder's Crown (D24): drawn by design/assets/cosmetics/source/character.py, owned only through a server grant.
    "founders_crown": "character/hat-founders-crown.png",
}


def load(name, replacements=()):
    """Load a design source module by path, so no sys.path entry or __pycache__ is needed."""
    path = SOURCE / f"{name}.py"
    code = path.read_text()
    for old, new in replacements:
        if old not in code:
            sys.exit(f"{path}: expected {old!r}")
        code = code.replace(old, new)
    module = types.ModuleType(name)
    sys.modules[name] = module
    exec(compile(code, str(path), "exec"), module.__dict__)
    return module


# art.py reads its base grid from a temporary path; point it at the checked-in file.
art = load("art", [("'/tmp/cos/grid.json'", repr(str(SOURCE / "grid.json")))])
mini2 = load("mini2")
sys.dont_write_bytecode = True
sys.path.append(str(DESIGN.parent / "places" / "characters"))
import polish  # noqa: E402
import wear  # noqa: E402


def large(head, outfit, pack):
    return art.render(art.compose(head, outfit, pack), 16)


def person(head, outfit, pack):
    """The same look on the taller body, with the default character's face, Khaki pants and Trail boots."""
    look = {"base": "masculine", "hair": "crop", "eyes": "umber", "facialHair": "none", "detail": "none"}
    palette = {**{key: value[:3] for key, value in art.PAL.items() if value}, **wear.INKS}
    grid = polish.tall(art.compose(head, outfit, pack))
    for piece in (wear.PANTS["khaki_pants"], wear.SHOES["trail_boots"]):
        wear.lay(grid, piece)
    grid, colours = polish.faced(grid, look, polish.colours({"look": look, "palette": palette}))
    return polish.picture(*polish.seam(grid, colours), 16)


def mini(head, outfit, pack):
    grid = mini2.build(head, MINI_OUTFITS[outfit])
    for row in (7, 8):  # the two strap rows mini2 paints
        grid[row][2] = grid[row][8] = MINI_STRAPS[pack]
    return mini2.render(mini2.outline(grid), 10)


def same_pixels(a, b):
    a, b = a.convert("RGBA"), b.convert("RGBA")
    return a.size == b.size and a.tobytes() == b.tobytes()


def png_bytes(image):
    """Lossless palette PNG: the sprites have only a handful of flat colours."""
    colours = [(0, 0, 0, 0)] + [c for _, c in image.getcolors(256) if c[3]]
    index = {c: i for i, c in enumerate(colours)}
    out = Image.new("P", image.size)
    out.putpalette([channel for c in colours for channel in c[:3]])
    raw = image.tobytes()
    out.putdata([index.get(tuple(raw[i : i + 4]), 0) for i in range(0, len(raw), 4)])
    buffer = io.BytesIO()
    out.save(buffer, "PNG", optimize=True, transparency=0)
    data = buffer.getvalue()
    if not same_pixels(image, Image.open(io.BytesIO(data))):
        sys.exit("palette PNG changed pixels")
    return data


def verify():
    for render, name, look in [
        (large, "char-default", DEFAULT),
        (large, "char-preview-ranger", ("ranger-hat", "trail-jacket", "daypack")),
        (large, "char-tryon-beanie", ("star-beanie", "trail-jacket", "daypack")),
        (mini, "mini-default", DEFAULT),
        (mini, "mini-ranger", ("ranger-hat", "trail-jacket", "daypack")),
        (mini, "mini-beanie", ("star-beanie", "trail-jacket", "daypack")),
    ]:
        if not same_pixels(render(*look), Image.open(COSMETICS / f"{name}.png")):
            sys.exit(f"{name}.png is not reproduced; nothing written")
        print(f"verified {name}.png")


def copy(source, target):
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(source, target)


HEADER = "// Generated by tools/buildAvatarSprites.py. Do not edit.\n"


def main():
    verify()
    keys, uris = [], []
    shutil.rmtree(UI / "items", ignore_errors=True)
    for folder in ("large", "mini"):
        shutil.rmtree(UI / "avatar" / folder, ignore_errors=True)
        (UI / "avatar" / folder).mkdir(parents=True)
    for look in product(HEADS, OUTFITS, PACKS):
        key = "__".join(map(server_id, look))
        keys.append(key)
        (UI / "avatar" / "large" / f"{key}.png").write_bytes(png_bytes(person(*look)))
        # The default map sprite keeps the approved file's bytes (worldPresenceSprite).
        data = (COSMETICS / "mini-default.png").read_bytes() if look == DEFAULT else png_bytes(mini(*look))
        (UI / "avatar" / "mini" / f"{key}.png").write_bytes(data)
        uris.append(f'  "{key}": "data:image/png;base64,{base64.b64encode(data).decode()}",\n')

    for item, name in ITEM_ICONS.items():
        copy(COSMETICS / name, UI / "items" / f"{item}.png")
    for name in ("coin", "stage-wardrobe", "stage-detail", "stage-sheet"):
        copy(COSMETICS / f"{name}.png", UI / f"{name}.png")
    for name in ("burst", "icon-calendar", "icon-compass", "icon-loop", "icon-shoe", "icon-xp"):
        copy(DESIGN / "goals" / f"{name}.png", UI / "goals" / f"{name}.png")

    def table(name, entries):
        rows = "".join(f'  "{key}": require("../../assets/ui/{path}"),\n' for key, path in entries)
        return f"export const {name}: Record<string, number> = {{\n{rows}}};\n"

    SRC.mkdir(parents=True, exist_ok=True)
    (SRC / "spriteSources.generated.ts").write_text(
        HEADER
        + table("largeSources", [(k, f"avatar/large/{k}.png") for k in keys])
        + table("miniSources", [(k, f"avatar/mini/{k}.png") for k in keys])
        + table("itemSources", [(i, f"items/{i}.png") for i in ITEM_ICONS])
    )
    (SRC / "miniDataUris.generated.ts").write_text(
        HEADER + "export const miniDataUris: Record<string, string> = {\n" + "".join(uris) + "};\n"
    )
    print(f"wrote {len(keys)} looks and {len(ITEM_ICONS)} item icons")


if __name__ == "__main__":
    main()
