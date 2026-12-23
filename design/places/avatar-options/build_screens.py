"""PROPOSAL (not approved): writes the editable frames as OpenPencil JSX into source/. Run after build_art.py.

The tent, the camp, the tab bar and every control come from the approved Profile sources in design/places/source.
"""
import hashlib
import json
import re
from pathlib import Path

from PIL import Image

from build_art import APPROVED_HAT, BOARD_HATS, EARNED, EVERYDAY, GROUPS, HAIR, HAIR_NAMES, HATS, LOOKS, OUTFITS, hair_kept, outlines

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
S = REPO / "design/places/source"
A = "design/places/avatar-options/art/"
SHARED = json.loads((S / "images.json").read_text())
used = {}
WHITE, SUB, GOLD, BG, CARD, ON, RULE = "#F9FAFF", "#E3C4C0", "#FFCE51", "#33202E", "#472D3E", "#6A4258", "#5A3A4A"


def q(s):
    return json.dumps(str(s), ensure_ascii=False)


def attrs(k):
    return "".join(f" {a}={{{v}}}" if isinstance(v, (int, float)) else f" {a}={q(v)}" for a, v in k.items() if v is not None)


def img(name, path, x, y, w, h, **k):
    key = hashlib.sha1((REPO / path).read_bytes()).hexdigest()
    used[key] = path
    fill = f'fills={{[{{type:"IMAGE",visible:true,opacity:1,color:{{r:0,g:0,b:0,a:1}},imageScaleMode:"FILL",imageHash:"{key}"}}]}}'
    return f"<Rectangle name={q(name)}{attrs(dict(x=x, y=y, w=w, h=h, **k))} {fill} />"


def size(file):
    w, h = Image.open(REPO / A / f"{file}.png").size
    return w / 2, h / 2


def art(name, file, x, y, **k):
    """A 2x file at its own size: x is its middle, y its lower edge."""
    w, h = size(file)
    return img(name, A + file + ".png", x - w / 2, y - h, w, h, **k)


def T(s, size_, weight=600, color=WHITE, lh=None, x=None, y=None, w=None, **k):
    return f"<Text{attrs(dict(x=x, y=y, w=w, color=color, size=size_, weight=weight, lineHeight=lh or round(size_ * 1.3), **k))}>{{{q(s)}}}</Text>"


def F(name, k, *children):
    return f"<Frame name={q(name)}{attrs(k)}>\n" + "\n".join(c for c in children if c) + "\n</Frame>"


def I(name, size_, color):
    return f'<Icon name="{name}" size={{{size_}}} color="{color}" />'


def box(name, **k):
    return f"<Rectangle name={q(name)}{attrs(k)} />"


# ---------------------------------------------------------------- approved chrome, copied word for word
C = (S / "profile-c.jsx").read_text()
CAMP = (S / "profile-a.jsx").read_text()


def frame(text, n):
    i = text.index(f'  <Frame name="{n} ·')
    return text[i:text.index("\n  </Frame>", i) + 11]


def part(text, name):
    i = text.index(f'    <Frame name="{name}"')
    return text[i:text.index("\n    </Frame>", i) + 13]


EQUIP = frame(C, "17")
HEADER, SAVE, RESET, STATUS, TABS, SHOP = (part(EQUIP, n) for n in ("Header", "Save appearance", "Reset", "Status bar", "Tab bar", "Shop"))
HOME = re.search(r'<Rectangle name="Home indicator"[^>]*/>', EQUIP)[0]


def switch(name, y, options, chosen, bg=CARD, dots=()):
    """The approved segmented control; a dot marks a part with an unsaved choice."""
    w = (350 - 6) / len(options)
    return F(name, dict(x=20, y=y, flex="row", w=350, h=44, items="center", p=3, bg=bg, rounded=14),
             *[F(o, dict(flex="row", w=w, h=38, gap=5, justify="center", items="center", bg=ON if o == chosen else bg, rounded=11),
                 T(o, 15, "bold", WHITE if o == chosen else SUB, 20), box("Unsaved", w=6, h=6, bg=GOLD, rounded=3) if o in dots else "") for o in options])


def phone(key, title, scene, *children, changed=True):
    save, reset = SAVE, RESET
    if not changed:
        save, reset = (re.sub(r'(name="(?:Save appearance|Reset)")', r'\1 opacity={0.45}', v, count=1) for v in (SAVE, RESET))
    return F(f"{key} · {title}", dict(w=390, h=844, bg=BG, rounded=44, overflow="hidden"), *scene, HEADER, *children, save, reset, STATUS, TABS, HOME)


def tent(player, rail=None, chest=None):
    """The approved tent. Hats and clothes hang from the two hooks; a hat set aside waits on the chest."""
    out = [img("Your tent", f"design/places/profile/art/{'tent' if rail is not None else 'tent-mirror'}.png", -1, 0, 392, 424)]
    for (name, file), x in zip(rail or [], (51, 107)):
        out.append(img(f"{name} on the rail", file, x - 30, 220, 60, 60) if file.startswith("design/") else art(f"{name} on the rail", file, x, 236 + size(file)[1]))
    if rail is None:
        out.append(img("Reflection", A + f"mirror-{player}.png", 48, 252, 63, 78, opacity=0.55))
    if chest:
        out.append(art(f"{chest[0]} on the chest", chest[1], 322, 304))
    return out + [img("Your character", A + f"player-{player}.png", 157, 284, 84, 104)]


def tiles(items, y=480):
    """17: 110 x 86 tiles, 10 apart, the name under each. (name, art, chosen, equipped)"""
    out = []
    for n, (name, file, chosen, equipped) in enumerate(items):
        if file.startswith("design/"):
            pic = img("Item", file, 25, 13, 60, 60)
        else:
            w, h = size(file)
            pic = art("Item", file, 55, 86 if file.startswith("tile") else 43 + h / 2)
        out.append(F(name, dict(x=20 + n * 120, y=y, w=110, h=112),
                     F("Tile", dict(w=110, h=86, bg=ON if chosen else CARD, rounded=12, overflow="hidden"), pic),
                     F("Equipped", dict(x=84, y=6, w=20, h=20), I("lucide:circle-check", 20, GOLD)) if equipped else "",
                     F("Name", dict(y=92, flex="row", w=110, h=18, justify="center"), T(name, 13, "bold", GOLD if chosen else WHITE, 17))))
    return out


def equipment(slot, items, dots=()):
    return [switch("Sections", 100, ("Appearance", "Equipment", "Backdrops"), "Equipment", BG, dots=("Equipment",) if dots else ()),
            switch("Item type", 422, ("Head", "Outfit", "Pack", "Pet"), slot, dots=dots), *tiles(items),
            box("Rule", x=20, y=608, w=350, h=1, bg=RULE), SHOP]


NO_HAT, CAP = ("No hat", "tile-no-hat"), ("Gold cap", "head-gold-cap")
JACKET = ("Trail jacket", "design/assets/cosmetics/outfit-trail-jacket.png")
hat = lambda head: (head.replace("-", " ").capitalize(), f"head-{head}")
wear = lambda outfit: (OUTFITS[outfit]["name"], f"outfit-{outfit}")
row = []
row.append(phone("01", "Head, wearing a hat", tent("today", [hat("star-beanie"), hat("headscarf")]),
                 *equipment("Head", [(*NO_HAT, False, False), (*CAP, True, True), (*hat("straw-hat"), False, False), (*hat("star-beanie"), False, False)]), changed=False))
row.append(phone("02", "Head, no hat", tent("no-hat", [hat("gold-cap"), hat("headscarf")]),
                 *equipment("Head", [(*NO_HAT, True, False), (*CAP, False, True), (*hat("straw-hat"), False, False), (*hat("star-beanie"), False, False)], dots=("Head",))))
row.append(phone("03", "Head, another hat", tent("straw", [hat("gold-cap"), hat("headscarf")]),
                 *equipment("Head", [(*NO_HAT, False, False), (*CAP, False, True), (*hat("straw-hat"), True, False), (*hat("star-beanie"), False, False)], dots=("Head",))))

# ---- hair: 21 styles in one row that scrolls sideways; the group names jump to their place in it
SWATCHES = [("Ink black", "#2E2936"), ("Dark brown", "#4E3024"), ("Chestnut", "#804828"), ("Auburn", "#8E3628"), ("Ginger", "#D06C28"), ("Blond", "#DEB45C"), ("Silver", "#A4AEBE")]


def hair_page(group, chosen, colour):
    names = list(GROUPS)
    widths = {"Short": 58, "Long": 52, "Textured": 86, "Tied": 50, "Protective": 96}
    out = [switch("Sections", 100, ("Appearance", "Equipment", "Backdrops"), "Appearance", BG, dots=("Appearance",)),
           switch("Appearance part", 422, ("Body", "Hair", "Face"), "Hair", dots=("Hair",)),
           F("Hair groups", dict(x=20, y=468, flex="row", w=350, h=44, justify="between", items="center"),
             *[F(g, dict(flex="col", w=widths[g], h=44, gap=3, justify="center", items="center"), T(g, 14, "bold", GOLD if g == group else SUB, 18),
                 box("Here", w=widths[g] - 28, h=3, bg=GOLD if g == group else BG, rounded=2)) for g in names])]
    shown = GROUPS[group] + [h for g in names[names.index(group) + 1:] for h in GROUPS[g]]
    for n, h in enumerate(shown[:5]):
        out.append(F(HAIR_NAMES[h], dict(x=20 + n * 89, y=514, w=79, h=68, bg=ON if h == chosen else CARD, rounded=12, overflow="hidden"), art("Portrait", f"hair-{h}", 39.5, 68)))
    out.append(T("Hair color", 17, 800, WHITE, 22, x=20, y=594))
    for n, (name, c) in enumerate(SWATCHES):
        out.append(F(name, dict(x=11 + n * 57, y=620, flex="row", w=52, h=52, justify="center", items="center", bg=BG, stroke=GOLD if name == colour else BG, strokeWidth=3, rounded=26),
                     box("Color", w=38, h=38, bg=c, rounded=19)))
    return out


row.append(phone("04", "Hair", tent("puffs", chest=CAP), *hair_page("Textured", "puffs", "Dark brown")))
row.append(phone("05", "Outfit, a dress", tent("dress", [JACKET, wear("trail-skirt")]),
                 *equipment("Outfit", [(*JACKET, False, True), (*wear("meadow-dress"), True, False), (*wear("overalls"), False, False), (*wear("climber"), False, False)], dots=("Outfit",))))
row.append(phone("06", "Outfit, for climbing", tent("climber", [wear("meadow-dress"), wear("overalls")]),
                 *equipment("Outfit", [(*wear("meadow-dress"), False, True), (*wear("climber"), True, False), (*wear("duster"), False, False), (*wear("puffer"), False, False)], dots=("Outfit",))))
row.append(phone("07", "Head, a flower crown", tent("flowers", [hat("star-beanie"), hat("headscarf")]),
                 *equipment("Head", [("No hat", "tile-no-hat-puffs", False, True), (*hat("flower-crown"), True, False), (*hat("headscarf"), False, False), (*CAP, False, False)], dots=("Head",))))
# ---- the camp after saving: the approved frame with another character in it
camp = frame(CAMP, "01")
for h, p in SHARED.items():
    if h in camp:
        used[h] = p
i = camp.index('    <Rectangle name="Your character"')
j = camp.index("]} />", i) + 5
row.append((camp[:i] + "    " + img("Your character", A + "player-dress.png", 149, 284, 84, 104) + camp[j:]).replace("01 · Your camp", "08 · Your camp, no hat"))

# ---------------------------------------------------------------- boards
INK, DIM, PANEL, NAME = "#241722", "#C9DDEA", "#2C5878", "#E4EFF6"
STREETS = [(150, 185), (240, 468), (330, 935), (448, 645), (66, 838), (355, 265), (258, 792), (183, 125), (265, 405), (64, 64), (452, 960), (125, 385)]


def board(key, title, w, h, *children):
    return F(f"{key} · {title}", dict(w=w, h=h, bg=INK, overflow="hidden"), *children)


def panel(name, x, y, w, h, *children):
    return F(name, dict(x=x, y=y, w=w, h=h, bg=PANEL, rounded=20, overflow="hidden"), *children)


def on_map(file, x, y, spot, w=96, h=76, name="On the map"):
    """The map marker at its real size (33 x 38 pt), standing on a spot of the pixel basemap."""
    cx, cy = STREETS[spot]
    return F(name, dict(x=x, y=y, w=w, h=h, rounded=12, overflow="hidden"),
             img("Map", "prototype/map/assets/ui/map-style-pixel.png", w / 2 - cx, h / 2 + 17 - cy, 520, 1000),
             F("Marker", dict(x=w / 2 - 24, y=h / 2 - 33, w=48, h=60), box("Ground", x=6, y=45, w=36, h=11, bg="#0A1224", stroke="#F3F4EE", strokeWidth=2, rounded=6), art("You", file, 24, 52)))


def named(name, x, y, w, h, *children, lines=1):
    """Art with its name under it."""
    return F(name, dict(x=x, y=y, w=w, h=h), *children, F("Name", dict(y=h - 18 * lines, flex="row", w=w, h=18 * lines, justify="center"), T(name, 13, "bold", NAME, 17)))


TODAY_OUTFITS = EVERYDAY + EARNED
SHARED_OUTLINE = max(outlines(TODAY_OUTFITS), key=len)


def comparison():
    L, R = 40, 650
    out = [T("Female character options, today and proposed", 34, 800, x=L, y=30), T("Today", 22, 800, SUB, x=L, y=92), T("Proposed", 22, 800, GOLD, x=R, y=92)]
    y, hats = 132, (("No hat", "no-hat"), ("Gold cap", "today"), ("Straw hat", "straw"))
    out += [panel("Hats today", L, y, 580, 208, T("A hat is always on", 20, 800, x=24, y=18), T("The Head tab has no way to take it off.", 15, 600, DIM, x=24, y=46),
                  art("Gold cap", "hat-on-today", 76, 190), on_map("map-bare-today", 160, 98, 0, w=132, h=92, name="Map today"),
                  T("The map gives a bare head the Gold cap back.", 15, 600, DIM, 20, x=312, y=124, w=230)),
            panel("Hats proposed", R, y, 870, 208, T("No hat is a choice, and the hair stays yours", 20, 800, x=24, y=18), T("Same player, same hairstyle.", 15, 600, DIM, x=24, y=46),
                  *[art(n, f"player-{f}", 80 + k * 124, 190) for k, (n, f) in enumerate(hats)],
                  *[on_map(f"map-{f}", 410 + k * 148, 98, k, w=132, h=92, name=n + " on the map") for k, (n, f) in enumerate(hats)])]
    y = 360
    old, new = [h for h in HAIR_NAMES if h not in HAIR], [h for g in GROUPS.values() for h in g if h in HAIR]
    hair = lambda names, cols, w: [named(HAIR_NAMES[h], 14 + n % cols * w, 60 + n // cols * 98, w - 4, 86, art("Portrait", f"hair-{h}", (w - 4) / 2, 62)) for n, h in enumerate(names)]
    out += [panel("Hair today", L, y, 580, 264, T(f"{len(old)} hairstyles", 20, 800, x=24, y=18), *hair(old, 5, 111)),
            panel("Hair proposed", R, y, 870, 264, T(f"{len(new)} more, {len(HAIR_NAMES)} in all, free like the others", 20, 800, x=24, y=18), *hair(new, 7, 121))]
    y = 644
    order = SHARED_OUTLINE + [o for o in TODAY_OUTFITS if o not in SHARED_OUTLINE]
    out += [panel("Outfits today", L, y, 580, 372, T(f"{len(TODAY_OUTFITS)} outfits, {len(outlines(TODAY_OUTFITS))} outlines", 20, 800, x=24, y=18),
                  T(f"The first {len(SHARED_OUTLINE)} have the same outline. All stand on the same shorts.", 15, 600, DIM, x=24, y=46),
                  *[F(o, dict(x=16 + n % 5 * 111, y=78 + n // 5 * 142, w=104, h=138), art("Worn", f"worn-{o}", 52, 84), art("Outline", f"outline-{o}", 52, 132)) for n, o in enumerate(order)]),
            panel("Outfits proposed", R, y, 870, 372, T(f"{len(OUTFITS)} more, each with its own outline", 20, 800, x=24, y=18),
                  T("Two dresses, a skirt, wide trousers and clothes for bad weather. Every body can wear all of them.", 15, 600, DIM, x=24, y=46),
                  *[F(v["name"], dict(x=14 + n * 106, y=80, w=102, h=280), art("Worn", f"player-worn-{o}", 51, 108), art("Outline", f"outline-{o}", 51, 156), on_map(f"worn-{o}-map", 4, 170, 1, w=94, h=78),
                      F("Name", dict(y=256, flex="row", w=102, h=18, justify="center"), T(v["name"], 13, "bold", NAME, 17))) for n, (o, v) in enumerate(OUTFITS.items())])]
    return board("M01", "Today and proposed", 1560, 1046, *out)


def hats_board():
    cell, left, top, line = 62, 150, 96, 74
    out, x = [T("Same hair, with and without a hat", 34, 800, x=40, y=26)], left
    heads = {"none": "No hat", "gold-cap": "Gold cap", "straw-hat": "Straw hat", "star-beanie": "Star beanie", "flower-crown": "Flower crown"}
    for g, hs in GROUPS.items():
        w = cell * len(hs) + 4
        out.append(panel(g, x, top, w, line * 5 + 44, T(g, 15, 800, GOLD, 20, x=14, y=10),
                         *[art(f"{HAIR_NAMES[h]}, {heads[t]}", f"hats-{h}-{t}", 2 + cell * n + cell / 2, 34 + line * (r + 1)) for n, h in enumerate(hs) for r, t in enumerate(BOARD_HATS)]))
        x += w + 12
    out += [T(heads[t], 15, "bold", SUB, 20, x=40, y=top + 34 + line * r + 30) for r, t in enumerate(BOARD_HATS)]
    y = top + line * 5 + 64
    out.append(panel("Approved hairstyles that vanish", 40, y, x - 52, 156, T("Two approved hairstyles almost vanish under a hat today", 20, 800, x=24, y=18),
                     *[c_ for k, h in enumerate(APPROVED_HAT) for c_ in (
                         named("Today", 24 + k * 460, 48, 84, 100, art(f"{HAIR_NAMES[h]} today", f"under-{h}-today", 42, 78)),
                         named("Proposed", 116 + k * 460, 48, 84, 100, art(f"{HAIR_NAMES[h]} proposed", f"under-{h}", 42, 78)),
                         T(HAIR_NAMES[h], 17, 800, x=220 + k * 460, y=70),
                         T(f"{hair_kept(h, 'gold-cap', False)} of its {hair_kept(h, 'none', True)} hair pixels show today, {hair_kept(h, 'gold-cap', True)} in the proposal", 14, 600, DIM, 19, x=220 + k * 460, y=94, w=215))]))
    return board("M02", "Hair with and without hats", x + 28, y + 184, *out)


def looks_board():
    out = [T("Mix and match", 34, 800, x=40, y=26), T("Twelve looks as in the tent, and at the size they have on the map", 17, 600, SUB, x=40, y=72)]
    for n, look in enumerate(LOOKS):
        head = look.get("head", "none")
        title, under = (hat(head)[0], OUTFITS[look["outfit"]]["name"]) if head == "headscarf" else (HAIR_NAMES[look["hair"]], OUTFITS[look["outfit"]]["name"])
        if head in ("ranger-hat", "flower-crown"):
            under = f"With a {hat(head)[0].lower()}"
        out.append(panel(f"Look {n + 1}", 40 + n % 6 * 212, 116 + n // 6 * 206, 200, 194, art("In the tent", f"look-{n + 1}", 62, 126), on_map(f"look-{n + 1}-map", 112, 38, n, w=76, h=88),
                         T(title, 15, 800, WHITE, 20, x=16, y=140), T(under, 14, 600, DIM, 18, x=16, y=161)))
    return board("M03", "Mix and match", 40 + 6 * 212 + 28, 116 + 2 * 206 + 28, *out)


(HERE / "source").mkdir(exist_ok=True)
files = {"avatar-a": F("A · Hats and hair", dict(y=0, flex="row", gap=60), *row[:4]), "avatar-b": F("B · Clothes and the camp", dict(y=1000, flex="row", gap=60), *row[4:]),
         "avatar-board": "\n".join(b.replace("<Frame ", f"<Frame y={{{y}}} ", 1) for b, y in ((comparison(), 2000), (hats_board(), 3200), (looks_board(), 4000)))}
if __name__ == "__main__":
    for name, jsx in files.items():
        (HERE / f"source/{name}.jsx").write_text(jsx + "\n")
    (HERE / "source/images.json").write_text(json.dumps(dict(sorted(used.items(), key=lambda v: v[1])), indent=1) + "\n")
    keep = {Path(p).name for p in used.values()}
    spare = [p for p in (HERE / "art").glob("*.png") if p.name not in keep]
    print(len(used), "images;", "not on any frame:", [p.stem for p in spare])
