"""Cuts the app's fonts from the originals in design/places/fonts/source.

Run from anywhere: python3 prototype/map/tools/buildFonts.py (needs fonttools and brotli)

Signika and Jersey 20 are drawn smaller than Inter and Pixelify Sans, which every approved frame is measured in. Their em is
made smaller, so the capitals are as tall as before, and the line's top and bottom stay where they were. Every size and
position in the app therefore still holds. The letter shapes are not changed.
  assets/fonts/Signika-*.ttf, Jersey20-Regular.ttf   loaded by src/ui/AppFonts.tsx
  src/map/mapFont.ts                                 the same Signika for the map page, which can't use the app's fonts
"""
import base64, io
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
ROOT = Path(__file__).resolve().parents[3]
APP = ROOT / "prototype/map"
SOURCE = ROOT / "design/places/fonts/source"
# Capitals, line top and line bottom of the fonts they replace, in em.
INTER, PIXELIFY = (0.728, 0.969, 0.241), (0.700, 0.920, 0.280)
# Characters the originals don't have, drawn as the ones that look the same.
SAME = {0x2011: 0x2D, 0x202F: 0xA0, 0x2009: 0x20}


def fit(font, like, family, style):
    capital, top, bottom = like
    head, os2, hhea = font["head"], font["OS/2"], font["hhea"]
    head.unitsPerEm = em = round(os2.sCapHeight / capital)
    hhea.ascent = os2.sTypoAscender = round(top * em)
    hhea.descent = os2.sTypoDescender = -round(bottom * em)
    hhea.lineGap = os2.sTypoLineGap = 0
    # Android and Windows cut off what is outside these two.
    os2.usWinAscent, os2.usWinDescent = max(head.yMax, hhea.ascent), max(-head.yMin, -hhea.descent)
    for table in font["cmap"].tables:
        if table.isUnicode():
            for missing, same in SAME.items():
                if missing not in table.cmap and same in table.cmap:
                    table.cmap[missing] = table.cmap[same]
    # iOS registers a font by its own name: two files with one name would hide each other.
    names = font["name"]
    for which in (16, 17, 21, 22, 25):
        names.removeNames(nameID=which)
    full = f"{family} {style}"
    for which, text in {1: full, 2: "Regular", 3: f"{full}; Wayborn", 4: full, 6: f"{family.replace(' ', '')}-{style}"}.items():
        names.removeNames(nameID=which)
        names.setName(text, which, 3, 1, 0x409)
        names.setName(text, which, 1, 0, 0)
    font.recalcTimestamp = False
    return font


def page_font(font, text):
    """The letters a page needs, as a web font."""
    options = subset.Options(flavor="woff2", layout_features=["kern", "mark", "ccmp"], hinting=False)
    cut = subset.Subsetter(options)
    cut.populate(text=text)
    cut.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.save(out)
    return base64.b64encode(out.getvalue()).decode()


def signika(weight, style):
    font = TTFont(SOURCE / "Signika-variable.ttf")
    instancer.instantiateVariableFont(font, {"wght": weight, "GRAD": 0}, inplace=True)
    font["OS/2"].usWeightClass = weight
    return fit(font, INTER, "Signika", style)


for weight, style in (500, "Medium"), (600, "SemiBold"), (700, "Bold"):
    signika(weight, style).save(APP / f"assets/fonts/Signika-{style}.ttf")
fit(TTFont(SOURCE / "Jersey20-Regular.ttf"), PIXELIFY, "Jersey 20", "Regular").save(APP / "assets/fonts/Jersey20-Regular.ttf")

# Names may have any European letter.
LATIN = "".join(chr(c) for c in (*range(0x20, 0x7F), *range(0xA0, 0x180), *range(0x218, 0x21C), *range(0x2010, 0x2027), 0x20AC))
(APP / "src/map/mapFont.ts").write_text(f"""// Made by tools/buildFonts.py. Signika (SIL Open Font License 1.1) for the map page: a page of its own, which can't use
// the fonts the app has loaded.
export const mapFontSemiBold =
  "{page_font(signika(600, 'SemiBold'), LATIN)}";
export const mapFontBold =
  "{page_font(signika(700, 'Bold'), LATIN)}";
/** Only the letters of "Map not loaded", for the picture that stands in for a missing tile. */
export const mapFontTile =
  "{page_font(signika(600, 'SemiBold'), 'Map not loaded')}";
""")
