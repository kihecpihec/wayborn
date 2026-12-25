"""PROPOSAL (not approved): the pictures on the character mockups. Run after today.ts. Needs Pillow."""
import json
from PIL import Image, ImageDraw
from polish import BEARDS, FACE_ONLY, HERE, ON_BACK, after, before, behind, contrast, key, load, picture, polished, until

ART = HERE / "art"; ART.mkdir(exist_ok=True); PLACES = HERE.parent; N = Image.NEAREST
D = load(); PEOPLE = [D[key(**p)] for p in json.loads((HERE / "people.json").read_text())]
save = lambda im, name: im.save(ART / f"{name}.png", optimize=True)
native = lambda path, k: (lambda im: im.resize((im.width // k, im.height // k), N))(Image.open(PLACES / path).convert("RGBA"))
big = lambda im, k: im.resize((im.width * k, im.height * k), N)

# People on the screens, all at 2x: 12 pt a cell in the mirror, 8 pt full length, 4 pt in the camp, 3 pt in the hall.
YOU, HAT, MAJA = PEOPLE[0], PEOPLE[1], PEOPLE[2]
save(after(YOU, 24).crop((0, 0, 21 * 24, 19 * 24)), "you-mirror"); save(after(YOU, 16), "you-large"); save(after(HAT, 8), "you-camp")
save(picture(*behind(YOU, "bedroll"), 16), "you-behind"); save(after(MAJA, 16), "maja-large")
for n, p in enumerate((HAT, *PEOPLE[2:8])): save(after(p, 6), f"hall-{n}")

# The mirror close up: one drawn pixel is 12 pt.
W, H = 33, 36
im = Image.new("RGBA", (W, H), "#2f5f7c"); d = ImageDraw.Draw(im)
for x in range(0, W, 7): d.line((x, 0, x, H), fill="#2a5570")
d.rectangle((2, 13, 30, 36), fill="#33191f"); d.rectangle((3, 14, 29, 36), fill="#c07f45"); d.line((3, 14, 29, 14), fill="#e3a661"); d.rectangle((28, 15, 29, 36), fill="#a86a38")
d.rectangle((5, 16, 27, 36), fill="#33191f"); d.rectangle((6, 17, 26, 36), fill="#a9dfe2")
for x in range(6, 27):
    for y in range(17, 36):
        if x + y in (30, 31, 32, 51): im.putpixel((x, y), (198, 238, 240, 255))
save(big(im, 24), "mirror-close")
# The tent and a camp from closer by: their own pixels, twice as large.
close = native("profile/art/tent.png", 8).crop((25, 46, 74, 99))
for y in range(13):                                              # the coat rail would run behind the title; only its post stays
    for x in range(13): close.putpixel((x, y), close.getpixel((x, 16)) if 7 < x < 12 else close.getpixel((48 - x, y)))
save(big(close, 16), "tent-close")
save(big(native("profile/art/camp-bloom.png", 8).crop((23, 46, 72, 99)), 16), "camp-close")

# Tiles: the face from the brows to the collar, clothes and packs as they are worn.
for f in BEARDS: save(after(D[key(skin="peach", facialHair=f, hairColour="brown")], 12).crop((4 * 12, 7 * 12, 17 * 12, 18 * 12)), f"tile-face-{f}")
for o in ("trail_jacket", "ranger_coat", "rain_slicker", "puffer"): save(after(D[key(outfit=o)], 10).crop((0, 15 * 10, 210, 300)), f"tile-outfit-{o}")
for q in ON_BACK: save(picture(*behind(YOU, q), 10).crop((0, 12 * 10, 210, 25 * 10)), f"tile-pack-{q}")

for f in ("none", "freckles", "blush", "glasses"): save(after(D[key(skin="peach", **(dict(facialHair="none", hairColour="brown") if f == "none" else dict(detail=f)))], 12).crop((4 * 12, 7 * 12, 17 * 12, 18 * 12)), f"tile-detail-{f}")

# Boards. Every strip shows today and the proposal of the same look.
def strip(pictures, gap, name, k=2):
    w = sum(i.width for i in pictures) + gap * k * (len(pictures) - 1); h = max(i.height for i in pictures); out = Image.new("RGBA", (w, h)); x = 0
    for i in pictures: out.paste(i, (x, h - i.height), i); x += i.width + gap * k
    save(out, name)
beard = lambda s, h, f="beard": D[key(skin=s, facialHair=f, hairColour=h)]
MIX = [("peach", "brown"), ("peach", "blond"), ("porcelain", "ginger"), ("tan", "chestnut"), ("brown", "auburn"), ("deep", "ink")]
head = lambda im, k: im.crop((k, 0, 20 * k, 19 * k))
strip([head(before(beard(*m), 12), 12) for m in MIX], 14, "faces-today"); strip([head(after(beard(*m), 12), 12) for m in MIX], 14, "faces-new")
KINDS = [beard("peach", "brown", f) for f in BEARDS] + [D[key(skin="peach", detail=x)] for x in ("glasses", "freckles", "blush")]
strip([head(before(e, 12), 12) for e in KINDS], 14, "kinds-today"); strip([head(after(e, 12), 12) for e in KINDS], 14, "kinds-new")
WEAR = [D[key(outfit=o)] for o in ("trail_jacket", "rain_slicker", "ranger_coat", "ridgeline_jacket", "overalls", "climber", "meadow_dress", "puffer", "map_poncho")]
strip([before(e, 8) for e in WEAR], 20, "clothes-today"); strip([after(e, 8) for e in WEAR], 20, "clothes-new")
strip([before(HAT, 16)], 0, "version-today"); strip([after(HAT, 16, FACE_ONLY)], 0, "version-a"); strip([after(HAT, 16)], 0, "version-b")
strip([before(HAT, 8), before(MAJA, 8), before(PEOPLE[3], 8), before(PEOPLE[4], 8)], 18, "group-today")
strip([after(p, 8, FACE_ONLY) for p in (HAT, MAJA, PEOPLE[3], PEOPLE[4])], 18, "group-a"); strip([after(p, 8) for p in (HAT, MAJA, PEOPLE[3], PEOPLE[4])], 18, "group-b")
PACKS = ("daypack", "bedroll", "map_tube_pack", "lantern_pack")
strip([before(D[key(pack=q)], 8) for q in PACKS], 24, "packs-today"); strip([picture(*behind(D["skin=peach eyes=umber"] if "skin=peach eyes=umber" in D else YOU, q), 8) for q in PACKS], 24, "packs-new")

# What the pictures show, in numbers.
col = lambda e, k: tuple(e["palette"][k]); all_beards = [beard(s, h) for s in ("porcelain", "peach", "honey", "tan", "brown", "deep") for h in ("ink", "brown", "chestnut", "auburn", "ginger", "blond", "silver", "ocean")]
weak = sum(contrast(col(e, "h"), col(e, "s")) < 1.5 for e in all_beards); still = sum(contrast(polished(e)[1]["Be"], col(e, "s")) < 1.5 for e in all_beards)
count = lambda a, b: sum(x != y for r, s in zip(a, b) for x, y in zip(r, s))
e, none = beard("peach", "brown"), beard("peach", "brown", "none")
print("beard hardly differs from the skin:", weak, "->", still, "of", len(all_beards), "| cells a beard changes:", count(e["today"], none["today"]), "->", count(polished(e)[0], polished(none)[0]),
      "| rows of clothes:", 26 - 15, "of 26 ->", 30 - 16, "of 30")
print("fem:", count(D["base=feminine hair=crop"]["today"], D["base=masculine hair=crop"]["today"]))
