"""PROPOSAL (not approved): writes the character mockups as OpenPencil JSX into source/. Run after build_art.py.

The tab bar, the camp, the guild hall and every control are the approved ones from design/places/source.
"""
import hashlib, importlib.util, json, re, sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
# avatar-options has its own build_art, so it is found first while its helpers load.
sys.path.insert(0, str(HERE.parent / "avatar-options"))
spec = importlib.util.spec_from_file_location("avatar_screens", HERE.parent / "avatar-options/build_screens.py")
b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b); sys.path.pop(0)
b.A = "design/places/characters/art/"; b.used.clear()
T, F, I, box, img, art, switch = b.T, b.F, b.I, b.box, b.img, b.art, b.switch
WHITE, SUB, GOLD, BG, CARD, ON, RULE, DIM, PANEL, NAME = b.WHITE, b.SUB, b.GOLD, b.BG, b.CARD, b.ON, b.RULE, b.DIM, b.PANEL, b.NAME
at = lambda name, file, x, y: img(name, b.A + file + ".png", x, y, *b.size(file))


def finish(jsx):
    """The app's fonts: Signika for text (its heaviest weight is Bold), Jersey 20 for names."""
    def one(m):
        t = m[0].replace("weight={800}", 'weight="bold"')
        if 'font="Pixelify Sans"' in t: return t.replace("Pixelify Sans", "Jersey 20").replace("weight={600}", "weight={400}")
        return t if "font=" in t else t.replace("<Text", '<Text font="Signika"', 1)
    return re.sub(r"<Text[^>]*>", one, jsx)


def approved(text, n):
    f = b.frame(text, n)
    for h, p in b.SHARED.items():
        if h in f: b.used[h] = p
    return f


def round_button(name, icon, x, y):
    return F(name, dict(x=x, y=y, flex="row", w=44, h=44, justify="center", items="center", bg=BG, rounded=22), I(icon, 22, WHITE))


def tiles(items, y, w, h, gap, prefix):
    out = []
    for n, (name, file, chosen) in enumerate(items):
        fw, fh = b.size(prefix + file)
        out.append(F(name, dict(x=20 + n * (w + gap), y=y, w=w, h=h + 22),
                     F("Tile", dict(w=w, h=h, bg=ON if chosen else CARD, rounded=12, overflow="hidden", **(dict(stroke=GOLD, strokeWidth=2, strokeAlign="outside") if chosen else {})), art("Worn", prefix + file, w / 2, h)),
                     F("Name", dict(y=h + 4, flex="row", w=w, h=17, justify="center"), T(name, 13, "bold", GOLD if chosen else WHITE, 17))))
    return out


sections = lambda chosen: switch("Sections", 100, ("Appearance", "Equipment", "Backdrops"), chosen, BG, dots=(chosen,))
SHOP = [box("Rule", x=20, y=608, w=350, h=1, bg=RULE), b.SHOP]
TURN = round_button("Turn around", "lucide:rotate-ccw", 326, 366)

mirror = [img("Mirror", b.A + "mirror-close.png", -3, -8, 396, 432), at("Your face", "you-mirror", 69, 196)]
face = b.phone("01", "Face, in the mirror", mirror, sections("Appearance"), switch("Appearance part", 422, ("Body", "Hair", "Face"), "Face", dots=("Face",)),
               F("Face options, scrolls", dict(x=0, y=472, w=390, h=206, overflow="hidden"),
                 *tiles([("None", "none", False), ("Stubble", "stubble", False), ("Moustache", "moustache", False), ("Beard", "beard", True)], 4, 79, 66, 11.33, "tile-face-"),
                 *tiles([("No detail", "none", True), ("Freckles", "freckles", False), ("Blush", "blush", False), ("Glasses", "glasses", False)], 98, 79, 66, 11.33, "tile-detail-"),
                 *[box(n, x=26 + k * 57, y=194, w=38, h=38, bg=c, rounded=19) for k, (n, c) in enumerate((("Umber", "#5C3422"), ("Hazel", "#BE8028"), ("Green", "#369C5C"), ("Blue", "#3A7AE2"), ("Grey", "#7C8EA8")))]))
tent = lambda who: [img("Your tent, closer", b.A + "tent-close.png", -1, 0, 392, 424), at("Your character", who, 111, 168)]
slots = lambda s: switch("Item type", 422, ("Head", "Outfit", "Pack", "Pet"), s, dots=(s,))
outfit = b.phone("02", "Outfit, up close", tent("you-large"), sections("Equipment"), TURN, slots("Outfit"),
                 *tiles([("Trail jacket", "trail_jacket", False), ("Ranger coat", "ranger_coat", True), ("Rain slicker", "rain_slicker", False), ("Puffer", "puffer", False)], 480, 110, 86, 10, "tile-outfit-"), *SHOP)
pack = b.phone("03", "Pack, turned around", tent("you-behind"), sections("Equipment"), TURN, slots("Pack"),
               *tiles([("Daypack", "daypack", False), ("Bedroll", "bedroll", True), ("Map tube pack", "map_tube_pack", False), ("Lantern pack", "lantern_pack", False)], 480, 110, 86, 10, "tile-pack-"), *SHOP)


def worn(n, name, path, source):
    y = 484 + n * 62
    return [F(name, dict(x=20, y=y, flex="row", w=350, h=60, justify="between", items="center"),
              F("Item", dict(flex="row", gap=14, items="center"), F("Tile", dict(flex="row", w=50, h=50, justify="center", items="center", bg=CARD, rounded=12), img("Picture", path, 0, 0, 44, 44)),
                F("Label", dict(flex="col", gap=1), T(name, 16, "bold", WHITE, 21), T(source, 14, 600, SUB, 18))), I("lucide:chevron-right", 18, SUB)),
            box("Rule", x=84, y=y + 61, w=286, h=1, bg=RULE) if n < 2 else ""]


C = "prototype/map/assets/"
other = F("04 · Another player, up close", dict(w=390, h=844, bg=BG, rounded=44, overflow="hidden"),
          img("Their camp, closer", b.A + "camp-close.png", -1, 0, 392, 424), at("Maja", "maja-large", 111, 168),
          round_button("Back", "lucide:chevron-left", 12, 52), TURN,
          F("Name", dict(x=20, y=432, flex="row", w=350, h=46, justify="between", items="center"), T("Maja", 36, 400, WHITE, 40, font="Jersey 20"), T("What they wear", 15, 600, SUB, 20)),
          *worn(0, "Flower crown", C + "clothes/items/flower_crown.png", "Shop, 100 coins"), *worn(1, "Duster coat", C + "clothes/items/duster.png", "Shop, 320 coins"),
          *worn(2, "Bedroll", C + "ui/items/bedroll.png", "Cover 100 km"), b.STATUS.replace("#F9FAFF", BG), b.TABS, b.HOME)


def swap(text, name, pictures, grow=0):
    """Puts the polished people where the approved frame has the old ones; the feet stay where they are."""
    it = iter(pictures)
    def one(m):
        x, y, w, h = (float(re.search(rf" {a}={{([\d.]+)}}", m[0])[1]) for a in "xywh")
        return "    " + img(name, b.A + next(it) + ".png", x, y - grow, w, h + grow)
    return re.sub(rf'    <Rectangle name="{name}" [^>]*?imageHash: "\w+"\s*}}\s*\]}} />', one, text)


camp = swap(approved(b.CAMP, "01"), "Your character", ["you-camp"], 16).replace("01 · Your camp", "05 · Your camp")
hall = swap(swap(approved((b.S / "guild-a.jsx").read_text(), "01"), "Member", [f"hall-{n}" for n in (4, 1, 2, 3, 5)], 12), "You", ["hall-0"], 12).replace("01 · Your guild hall", "06 · Your guild hall")
hall = hall.replace("y={455}", "y={463}").replace("y={374.0}", "y={382.0}")          # the front row steps forward, off the taller feet behind it

# ---------------------------------------------------------------- boards
board, panel = b.board, b.panel


def strip(file, names, x, y, cell, gap):
    """A strip with a name under every picture."""
    w, h = b.size(file)
    return [at(file, file, x, y), *[F("Name", dict(x=x + n * (cell + gap) - gap / 2, y=y + h + 6, flex="row", w=cell + gap, h=18, justify="center"), T(t, 13, "bold", NAME, 17)) for n, t in enumerate(names)]]


def versions():
    out = [T("How much should the character change?", 34, 800, x=40, y=28)]
    for n, (title, file, lines) in enumerate((("Today", "today", ("No mouth, and the beard reads as a collar.", "Clothes get 11 of the 26 rows of pixels.")),
                                              ("A · A new face", "a", ("Mouth, brows, and a beard you can see.", "The body stays as it is.")),
                                              ("B · New face, taller body", "b", ("The face of A, and clothes get 14 of 30 rows.", "All hats, hair and clothes still fit.")))):
        out.append(panel(title, 40 + n * 500, 92, 480, 506, T(title, 24, 800, GOLD if n else WHITE, x=24, y=20), T(lines[0], 16, 600, DIM, x=24, y=56), T(lines[1], 16, 600, DIM, x=24, y=78),
                         F("Recommended", dict(x=340, y=20, flex="row", w=120, h=30, justify="center", items="center", bg=GOLD, rounded=15), T("Recommended", 14, "bold", "#141821", 18)) if n == 2 else "",
                         art("Up close", "version-" + file, 240, 356), art("Four players", "group-" + file, 240, 486)))
    return board("M1", "How much should change", 1560, 638, *out)


def faces():
    kinds, skins = ("None", "Stubble", "Moustache", "Beard", "Glasses", "Freckles", "Blush"), ("Dark brown", "Blond", "Ginger", "Chestnut", "Auburn", "Ink black")
    out = [T("Faces", 34, 800, x=40, y=28)]
    for n, (title, k) in enumerate((("Today", "today"), ("Proposed", "new"))):
        y = 92 + n * 210
        out += [panel(f"Kinds, {title.lower()}", 40, y, 930, 194, T(title, 20, 800, GOLD if n else WHITE, x=24, y=12), *strip("kinds-" + k, kinds, 24, 46, 114, 14)),
                panel(f"Beards, {title.lower()}", 990, y, 802, 194, T("14 of 48 beard and skin colors look almost the same" if not n else "None of the 48 do", 20, 800, GOLD if n else WHITE, x=24, y=12), *strip("faces-" + k, skins, 24, 46, 114, 14))]
    return board("M2", "Faces", 1832, 536, *out)


def clothes():
    wear, packs = ("Trail jacket", "Rain slicker", "Ranger coat", "Ridgeline", "Overalls", "Climber", "Meadow dress", "Puffer", "Map poncho"), ("Daypack", "Bedroll", "Map tube", "Lantern")
    out = [T("Clothes and packs", 34, 800, x=40, y=28)]
    for n, (title, k) in enumerate((("Today", "today"), ("Proposed", "new"))):
        y = 92 + n * 210
        out += [panel(f"Clothes, {title.lower()}", 40, y, 1010, 196 + n * 16, T(title, 20, 800, GOLD if n else WHITE, x=24, y=12), *strip("clothes-" + k, wear, 47, 50, 84, 20)),
                panel(f"Packs, {title.lower()}", 1070, y, 500, 196 + n * 16, T("Turned around, packs show" if n else "From the front, packs hide", 20, 800, GOLD if n else WHITE, x=24, y=12), *strip("packs-" + k, packs, 45, 50, 84, 24))]
    return board("M3", "Clothes and packs", 1610, 554, *out)


def sheet(jsx):
    """All my pictures on one sheet, so OpenPencil loads one file; every rectangle shows its own part of it."""
    mine = {h: b.REPO / p for h, p in b.used.items() if p.startswith(b.A) or "/items/" in p}
    x = y = low = 4; spots = {}; W = 4096
    for h, p in sorted(mine.items(), key=lambda v: -Image.open(v[1]).height):
        w, t = Image.open(p).size
        if x + w + 4 > W: x, y = 4, low
        spots[h] = (x, y, w, t); x += w + 4; low = max(low, y + t + 4)
    out = Image.new("RGBA", (W, low))
    for h, (x, y, *_) in spots.items(): out.paste(Image.open(mine[h]).convert("RGBA"), (x, y))
    out.save(HERE / "source/sheet.png", optimize=True)
    key = hashlib.sha1((HERE / "source/sheet.png").read_bytes()).hexdigest()
    def part(m):
        if m[1] not in spots: return m[0]
        x, y, w, t = spots[m[1]]
        return f'imageScaleMode:"CROP",imageHash:"{key}",imageTransform:[[{w / W},0,{x / W}],[0,{t / low},{y / low}]]'
    return key, (W, low), re.sub(r'imageScaleMode:"FILL",imageHash:"(\w+)"', part, jsx)


place = lambda jsx, y: jsx.replace("<Frame ", f"<Frame y={{{y}}} ", 1)
files = {"characters-a": F("A · Customize", dict(y=0, flex="row", gap=60), face, outfit, pack), "characters-b": F("B · Where you see people", dict(x=1350, y=0, flex="row", gap=60), other, camp, hall),
         "m1": place(versions(), 960), "m2": place(faces(), 1660), "m3": place(clothes(), 2260)}
(HERE / "source").mkdir(exist_ok=True)
joined = "\n@@\n".join(files.values()); key, dims, joined = sheet(joined)
for name, jsx in zip(files, joined.split("\n@@\n")): (HERE / f"source/{name}.jsx").write_text(finish(jsx) + "\n")
approved_images = {h: p for h, p in b.used.items() if h in joined}
(HERE / "source/images.json").write_text(json.dumps({key: "design/places/characters/source/sheet.png", **approved_images}, indent=1) + "\n")
print("sheet", key, dims, "| approved images used:", len(approved_images), {n: len(j) for n, j in files.items()})
