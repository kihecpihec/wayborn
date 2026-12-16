"""M10.1 pixel masters. Run with python3 -I atelier.py and Pillow. No app writes."""

import hashlib
import json
import math
import runpy
from pathlib import Path
from types import SimpleNamespace

from PIL import Image

root = Path(__file__).resolve().parent
out = root / "art"
out.mkdir(exist_ok=True)
c = SimpleNamespace(
    **runpy.run_path(str(root.parent / "assets/cosmetics/source/character.py"))
)
a = c.art
# Dye keys extend the sprite palette only. UI roles stay in tokens.json.
a.PAL.update(
    {
        "u": (47, 185, 173),
        "U": (18, 88, 102),
        "l": (148, 250, 224),
        "p": (157, 111, 225),
        "J": (73, 51, 133),
        "j": (239, 191, 255),
        "f": (248, 142, 69),
    }
)
items = {}


def save(im, key):
    im.save(out / (key + ".png"), optimize=True)


def stamp(rows, x=0, y=0):
    return [
        (y + j, x + i, k)
        for j, r in enumerate(rows)
        for i, k in enumerate(r)
        if k != "."
    ]


def register(key, slot, level, description, **layers):
    items[key] = dict(
        name=key.replace("-", " ").capitalize(),
        slot=slot,
        level=level,
        alt=description,
        **layers,
    )


def head(key, level, description, rows, mini):
    assert all(len(r) % 2 and len(r) <= 21 for r in rows), rows
    c.HATS.append(key)
    a.HATS[key] = a.hat(*rows)
    c.mini2.HATS[key] = mini
    register(key, "head", level, description, rows=c.strings(a.HATS[key]), mini=mini)


head(
    "ridgeline-hat",
    15,
    "Moss alpine hat with a red feather and brass buckle",
    [
        "OOO....",
        "OxO..OOOOOO..",
        "OXxOOvLvvvvOO",
        "OxxOvLvvvvvVO",
        "OOvvvLvvvvvvVOO",
        "OBBBBgqgBBBBBBO",
        "OOvvvvvvvvvvvvvvvOO",
        "OVVVVVVVVVVVVVVVVVO",
    ],
    [".x..vvvv...", ".xxvvLvvv..", "..BBBgBBB..", "VVvvvvvvvVV"],
)
head(
    "surveyor-visor",
    30,
    "Ochre sun visor with a wide blue glass lens",
    [
        "OOOOOOO",
        "OtqqyyyyO",
        "OtygggggggO",
        "OGggGGGGGggGO",
        "OOddOOOOOOOddOO",
        "OgGOiwiaaaaaOGgOO",
        "OOOiaaAAAAAAOOOOO",
    ],
    ["...yyyyy...", "..tgggggg..", ".GGddddddG.", ".GwiaaaaaGG"],
)
head(
    "nightfall-hood",
    60,
    "Pointed indigo hood with a crescent clasp",
    [
        "OOOOO....",
        "OJppJO...",
        "OJpppJJOO....",
        "OJpJJJJJJJOO.",
        "OJpJJJnJJJJJO",
        "OnpJJnnnJJJJJnO",
        "OnJnnNNNnnnJJnO",
        "OnnNNOOOOOONnnO",
        "ONNOnnnnnnnnONNNO",
    ],
    ["..pJJ......", "..JpJJJJ...", ".nJJnnnJJn.", ".NnhhhhhnN."],
)
head(
    "windrunner-hood",
    None,
    "Turquoise flight hood with wind-swept fins",
    [
        "OOO......",
        "OluOO....",
        "OOuuuOOOOOO..",
        "OluuUuluuuuOO",
        "OOuuUuuuuuuuUOO",
        "OluuuUullluuuuO",
        "OOUuullUUUlluuUOO",
        "OUUllUOONNNOOUllUUO",
        "OUUOnnnnnnnnnOUUO",
    ],
    [".lU..uu....", ".luuuluuu..", "..Uulluulu.", ".UuhhhhhhuU"],
)


def outfit(key, level, description, rows, mini):
    torso = {j + 15: list(r.center(21, ".")) for j, r in enumerate(rows[:6])}
    extra = [
        p for j, r in enumerate(rows[6:]) for p in stamp([r.center(21, ".")], 0, j + 21)
    ]
    assert all(len(r) % 2 and len(r) <= 21 for r in rows), rows
    a.OUTFITS[key] = (torso, extra, False)
    c.MINI_OUTFITS[key] = tuple(mini)
    register(
        key,
        "outfit",
        level,
        description,
        rows={j: "".join(r) for j, r in torso.items()},
        extra=extra,
        mini=mini,
    )


outfit(
    "ridgeline-jacket",
    20,
    "Pine green shell with a bright orange neckerchief",
    [
        "OLvxxxxxvvO",
        "OvVfxxxXVVO",
        "OLvvvXgXvvvVO",
        "OvvVVvgvVVvvO",
        "OskVVvgvVVksO",
        "OskVvvVvvVksO",
    ],
    "vVf",
)
outfit(
    "surveyor-vest",
    40,
    "Sand canvas vest with twin pockets and a steel zip",
    [
        "OtyysssyytO",
        "OyyytatyyyO",
        "OAAtytitytAAO",
        "OaatBTiTBtaaO",
        "OsktytitytksO",
        "OskTTTgTTTksO",
    ],
    "yTa",
)
outfit(
    "nightfall-cloak",
    75,
    "Indigo split cape with violet lining and a silver moon",
    [
        "OJJpppppppJJO",
        "OnJJJpipJJJnO",
        "OpnJJJiJJJnpO",
        "OJnJJninnJnJO",
        "OsknJninJnksO",
        "OskJniNinJksO",
        "OJpN.......NpJO",
        "OnN.........NnO",
        "OO...........OO",
    ],
    "Jni",
)
outfit(
    "atlas-mantle",
    100,
    "Midnight mantle with star charts on the trailing hem",
    [
        "OaqgqqqqqgqaO",
        "OAAggqwqggAAO",
        "OaANAgqgANAaO",
        "OANNaNgNaNNAO",
        "OskAiqNqiAksO",
        "OskgANNNAgksO",
        "Oaig.......giaO",
        "OANq.......qNAO",
        "OgA.........AgO",
        "OO...........OO",
    ],
    "ANq",
)
outfit(
    "meridian-mantle",
    None,
    "Gold compass rose on a midnight blue mantle",
    [
        "OgqgggggggqgO",
        "OGgNNgqgNNgGO",
        "OgGNgqwqgNGgO",
        "ONnNNgqgNNnNO",
        "OskngNgNgnksO",
        "OskgNngnNgksO",
        "OgGn.......nGgO",
        "OqgN.......NgqO",
        "OGg.........gGO",
    ],
    "nNg",
)


def pack(key, level, description, rows, side, y, strap, both=False):
    back = stamp(side, 0, y)
    back = a.left_right(back) if both else [(j, 20 - i, k) for j, i, k in back]
    front = [(j, i, "g" if j == 17 else strap) for j in range(15, 19) for i in [7, 13]]
    a.PACKS[key] = {"front": front, "back": back}
    c.MINI_STRAPS[key] = strap
    register(
        key, "pack", level, description, front=front, back=back, mini=strap, icon=rows
    )


pack(
    "field-satchel",
    5,
    "Leather field bag with a cream map roll",
    [
        "...OOOOO...",
        "..OBBBBBO..",
        ".OOOOOOOOO.",
        "OtyyyyyyytO",
        "OBBBBBBBBBO",
        "OXXXXqXXXXO",
        "OBBBBgBBBBO",
        "OBBBBBBBBBO",
        ".OOOOOOOOO.",
    ],
    [".OOO", "OcyyO", "OOOOO", "OtyBO", "OBgBO", "OBBBO", ".OOO"],
    14,
    "B",
)
pack(
    "ridgeline-pack",
    25,
    "Green hiking pack with a tangerine bedroll",
    [
        ".OOOOOOOOO.",
        "OfxBxxxBxfO",
        "OxxBxxxBxxO",
        ".OOOOOOOOO.",
        ".OLvvvvvVO.",
        "OOvvgggvvOO",
        "OvOVVVVVOvO",
        "OVOvvgvvOVO",
        ".OVvvvvvVO.",
        "..OOOOOOO..",
    ],
    [".OOO", "OfxxO", "OxXxO", ".OOO", "OLvVO", "OvVVO", ".OOO"],
    12,
    "V",
    True,
)
pack(
    "surveyor-frame-pack",
    50,
    "Brass field frame with a blue survey scope",
    [
        "OO.......OO",
        "OiOOOOOOOiO",
        "OAOtyyytOAO",
        "OAOgGGGgOAO",
        "OiOtyyytOiO",
        "OAOttgttOAO",
        "OiOOOOOOOiO",
        "OAOiiiaaOAO",
        "OOOAAAAAOOO",
        "..OOOOOOO..",
    ],
    [
        ".OOO",
        "OiwAO",
        "OAAAO",
        ".OgO",
        ".OyO",
        ".OgO",
        "OOyOO",
        "OAAAO",
        "OtytO",
        ".OOO",
    ],
    9,
    "t",
    True,
)
pack(
    "nightfall-pack",
    90,
    "Purple travel pack with a silver crescent",
    [
        "...OOOOO...",
        "..OnJJJnO..",
        ".OOOOOOOOO.",
        "OpJJJiJJJpO",
        "OJnJiiJnnJO",
        "OnnJiiiJnnO",
        "OJJnnnnnJJO",
        "OnOpppppOnO",
        ".OJJJpJJJO.",
        "..OOOOOOO..",
    ],
    ["..OO", ".OpJO", "OpJiO", "OJiiO", "OnJJO", "OnpJO", ".OOO"],
    12,
    "p",
    True,
)
pack(
    "northlight-pack",
    None,
    "Night-blue pack with a luminous four-point star",
    [
        "...OOOOO...",
        ".OOaaaaaOO.",
        "OaANNiNNAaO",
        "OANNaiaNNAO",
        "ONiaiwiaiNO",
        "OANNaiaNNAO",
        "OaANNiNNAaO",
        "ONaaaaaaaNO",
        ".OAAAiAAAO.",
        "..OOOOOOO..",
    ],
    ["..O", ".OiO", "OiwaO", ".OiO", "..O", ".OOO", "OaiAO", "OAAAO", "ONiNO", ".OOO"],
    9,
    "a",
    True,
)

paths = ["loopkeeper", "pathfinder", "wayfarer"]
signatures = ["meridian-mantle", "northlight-pack", "windrunner-hood"]
styles = ["solstice", "aurora", "jetstream"]
dyes = [
    {"g": "x", "G": "X", "q": "f"},
    {"a": "p", "A": "J", "i": "j"},
    {"u": "g", "U": "X", "l": "q"},
]
for key, style, dye, path in zip(signatures, styles, dyes, paths):
    entry = items[key]
    entry.update(path=path, style=style, dye=dye)
    if entry["slot"] == "head":
        a.HATS[style] = a.recolor(a.HATS[key], dye)
        c.HATS.append(style)
        c.mini2.HATS[style] = c.strings(a.recolor(c.mini2.HATS[key], dye))
    if entry["slot"] == "outfit":
        rows, extra, _ = a.OUTFITS[key]
        a.OUTFITS[style] = (
            {j: [dye.get(k, k) for k in r] for j, r in rows.items()},
            [(j, i, dye.get(k, k)) for j, i, k in extra],
            False,
        )
        c.MINI_OUTFITS[style] = tuple(dye.get(k, k) for k in entry["mini"])
    if entry["slot"] == "pack":
        a.PACKS[style] = {
            s: [(j, i, dye.get(k, k)) for j, i, k in pix]
            for s, pix in a.PACKS[key].items()
        }
        c.MINI_STRAPS[style] = dye[entry["mini"]]


def tile(rows, side=21):
    grid = [list("." * side) for _ in range(side)]
    for j, r in enumerate(rows):
        grid[(side - len(rows)) // 2 + j] = list(r.center(side, "."))
    return c.draw(grid, a.PAL, 12)


for key, entry in items.items():
    for name in [key] + ([entry["style"]] if "style" in entry else []):
        look = {entry["slot"]: name}
        if entry["slot"] == "head":
            rows = c.strings(a.HATS[name])
        if entry["slot"] == "outfit":
            grid = [list("." * 21) for _ in range(26)]
            torso, extra, _ = a.OUTFITS[name]
            for j, r in torso.items():
                grid[j] = r
            c.paint(grid, extra)
            rows = [
                r.replace("sk", "OO").replace("ks", "OO")
                for r in c.strings(grid[15:25])
            ]
        if entry["slot"] == "pack":
            rows = entry["icon"]
            if name != key:
                rows = c.strings(a.recolor(rows, entry["dye"]))
        save(tile(rows, 17 if entry["slot"] == "pack" else 21), name)
        save(c.large(**look), name + "-worn")
        save(c.mini(**look), name + "-map")

# Distinct outlines, including for monochrome previews.
symbols = {
    "loopkeeper": [
        "....OOOOO....",
        "..OOgqqqgOO..",
        ".OgqgGGGgggO.",
        ".OqG.OOO.GgO.",
        "OgG.O.g.O.GgO",
        "OqGO..g..OGgO",
        "OqGOggqggOGgO",
        "OqGO..g..OGgO",
        "OgG.O.g.O.GgO",
        ".OgG.OOO.GgO.",
        ".OgggGGGgggO.",
        "..OOgggggOO..",
        "....OOOOO....",
    ],
    "pathfinder": [
        "......O......",
        ".....OiO.....",
        "..O..OwO..O..",
        "..OaOiwaOaO..",
        "...OaiwaAO...",
        ".OOaiwwiaAOO.",
        "OiiwwwqwwiiiO",
        ".OOAaiwiaAOO.",
        "...OAiwaAO...",
        "..OaOaiAOaO..",
        "..O..OiO..O..",
        ".....OaO.....",
        "......O......",
    ],
    "wayfarer": [
        "........OOO..",
        ".......OlluO.",
        "..OOOO..OUuO.",
        ".OllllOOOOuO.",
        "..OUullllluO.",
        "OO..OOOOOOO..",
        "OlllllllluuOO",
        ".OOOOOOUuuulO",
        "...OlllOOOUuO",
        "....OUluO.OO.",
        ".....OUuO....",
        "......OO.....",
    ],
    "triple-compass": [
        "......O......",
        ".....OqO.....",
        "....OqgGO....",
        "..OOOqgGOOO..",
        ".OgGqwgiGGgO.",
        ".OGgqwiigGGO.",
        ".OGggqggggGO.",
        ".OqggGNGggqO.",
        ".OgqlNANiqgO.",
        "OqluUNaNAaiqO",
        "OluUOONOONAiO",
        "OOOO..O..OOOO",
    ],
    "expedition": [
        "....O....",
        "...OgO...",
        "..OgqgO..",
        ".OgqNqgO.",
        "OgqNaNqgO",
        "OgNaiaNgO",
        "OgAiwiAgO",
        "OgNNNNNgO",
        ".OgqqqgO.",
        "..OOOOO..",
    ],
}
for key, rows in symbols.items():
    save(tile(rows, 15), key)


def dot(im, x, y, k):
    im.putpixel((x, y), a.PAL[k] + (255,))


honors = {}
for path, mid in zip(paths, "gal"):
    frame = Image.new("RGBA", (33, 33))
    for x in range(33):
        for y in range(33):
            r = math.hypot(x - 16, y - 16)
            if 13.8 < r < 16.2:
                dot(frame, x, y, mid if r < 15.5 else "N")
    ornament = {
        "loopkeeper": ["..g..", ".gqg.", "gqNqg", ".gqg.", "..g.."],
        "pathfinder": ["..i..", "a.i.a", ".iwi.", "a.i.a", "..i.."],
        "wayfarer": ["...ll", "..lu.", ".lu.l", "lu.lu", "..lu."],
    }[path]
    for j, i, k in stamp(ornament):
        for x, y in [(i + 14, j), (i + 14, j + 28), (i, j + 14), (28 + i, 14 + j)]:
            dot(frame, x, y, k)
    save(frame.resize((396, 396), 0), path + "-frame")
    honors[path] = {
        "emblem": path,
        "titles": [path.title(), "Veteran " + path.title()],
        "frame": path + "-frame",
        "tier": "floor(days / 365), Roman label outside art",
    }


# Each strip is eight transparent 41 x 34 cells, avatar top left (10,4).
# Constellations trace outwards, ribbons trail sideways, compass needles orbit.
for name in signatures + styles + ["atlas-mantle"]:
    mode = (signatures + styles + ["atlas-mantle"]).index(name)
    color, light = ["gq", "ai", "ul", "xf", "pj", "gq", "qi"][mode]
    for entrance in [True] if mode == 6 else [True, False]:
        strip = Image.new("RGBA", (328, 34))
        for t in range(8):
            im = Image.new("RGBA", (41, 34))
            for n in range(8):
                phase = (t + n) % 8
                if entrance and n > t:
                    continue
                if mode % 3 == 0 and mode != 6:
                    rad = (2 * n + t) * math.pi / 8
                    x, y = (
                        round(20 + 17 * math.cos(rad)),
                        round(17 + 13 * math.sin(rad)),
                    )
                elif mode % 3 == 1 or mode == 6:
                    x, y = [
                        (4, 17),
                        (7, 10),
                        (4, 6),
                        (12, 3),
                        (29, 2),
                        (36, 7),
                        (33, 11),
                        (37, 15),
                    ][n]
                else:
                    for side in (-1, 1):
                        x, y = (
                            20 + side * (11 + n),
                            10 + round(2 * math.sin((n + t) * math.pi / 4)) + n // 2,
                        )
                        dot(im, x, y, light if phase < 3 else color)
                        dot(im, x, y + 3, color)
                    continue
                dot(im, x, y, light if phase < 4 else color)
                if phase in (0, 1) or (entrance and t == n):
                    for i, j in [(0, 1), (1, 0), (-1, 0), (0, -1)]:
                        dot(im, x + i, y + j, color)
            strip.paste(im, (41 * t, 0))
            if t == 7:
                save(im.resize((328, 272), 0), name + "-still")
        save(strip, name + ("-entrance" if entrance else "-idle"))

for b in c.BASES:
    for variant, keys in [("classic", signatures), ("alternate", styles)]:
        outfit, pack, head = keys
        look = {"base": b, "head": head, "outfit": outfit, "pack": pack}
        if b == "feminine":
            look.update(
                hair="braids", skin="brown", detail="glasses", hair_colour="chestnut"
            )
        prefix = b + "-" + variant
        save(c.large(**look), prefix)
        mini = c.mini(**look, scale=1)
        if b == "feminine":
            # character.ts mapGrid, glasses over brown skin use the contrasting linen key.
            for j, i in [
                (4, 3),
                (4, 7),
                (5, 2),
                (5, 4),
                (5, 5),
                (5, 6),
                (5, 8),
                (6, 3),
                (6, 7),
            ]:
                dot(mini, i + 1, j + 1, "z")
        save(mini.resize((130, 150), 0), prefix + "-map")
        save(c.large(**look).crop((64, 80, 272, 288)), prefix + "-face")

# Recheck layer bounds, face isolation, and all slot combinations on both bases.
for base in c.BASES:
    for hat in c.HEADWEAR + list(c.HATS[5:]):
        for outfit in a.OUTFITS:
            for pack in a.PACKS:
                look = {"base": base, "head": hat, "outfit": outfit, "pack": pack}
                grid = c.compose(**look)
                assert len(grid) == 26 and all(len(r) == 21 for r in grid)
                assert grid[11][8] == grid[11][12] == "e"
                assert c.mini(**look, scale=1).size == (13, 15)
for i, hair in enumerate(c.HAIR):
    for base in c.BASES:
        for skin in c.SKIN:
            for hat in c.HATS[5:]:
                look = {
                    "base": base,
                    "hair": hair,
                    "skin": skin,
                    "facial": list(c.FACIAL_HAIR)[i % len(c.FACIAL_HAIR)],
                    "detail": "glasses",
                }
                assert (
                    c.large(head=hat, **look).crop((64, 144, 272, 224)).tobytes()
                    == c.large(**look).crop((64, 144, 272, 224)).tobytes()
                )
manifest = {
    "version": 1,
    "source": "atelier.py + ../assets/cosmetics/source/character.py",
    "palette": a.PAL,
    "items": items,
    "honors": honors,
    "symbols": {
        "triple-compass": "Triple compass crest, three joined compass points",
        "expedition": "Expedition patch, mountain and star with separate level label",
        "loopkeeper": "Loopkeeper ring with a gold compass needle",
        "pathfinder": "Pathfinder star with blue rays",
        "wayfarer": "Wayfarer wind in three turquoise strokes",
    },
    "anchors": {
        "full": [10, 25],
        "miniGridBottomCenter": [6, 14],
        "mapBox": [48, 60],
        "mapAnchor": [24, 50],
        "faceCrop": [4, 5, 13, 13],
    },
    "motion": {
        "frames": 8,
        "cell": [41, 34],
        "avatarOrigin": [10, 4],
        "entranceMs": 100,
        "idleMs": 200,
        "static": "worn",
        "layer": "behind avatar",
    },
    "sha256": {
        p.name: hashlib.sha256(p.read_bytes()).hexdigest()
        for p in sorted(out.glob("*.png"))
    },
}
(out / "layers.json").write_text(json.dumps(manifest, indent=2) + "\n")
