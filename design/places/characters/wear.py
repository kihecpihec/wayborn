"""Shirts, pants, shoes and packs as separate pieces, approved by Ismar on 25 December 2026. The app draws the same:
prototype/map/tools/buildClothesArt.py writes these tables for prototype/map/src/avatar and this script's drawings for its tests.

A top keeps the pixels of the outfit it comes from; its lowest rows give way to the pants. Names are the app's item ids.
The layers of the head, the hair and the packs come from polish.py's 21 x 26 sprite, in two parts: what lies behind the
clothes and what lies in front of them.
"""
from polish import NEW, ON_BACK, W, closed, fitted, mix, tall

#: New colours: jeans, their shade, the sole and the leather of the Trail boots.
INKS = {"E": (76, 108, 156), "I": (52, 76, 118), "Q": (52, 40, 44), "R": (112, 70, 50)}
#: Worn without pants.
ONE_PIECE = ("meadow_dress", "starlight_gown", "overalls")
#: From row 24 down, the columns a long top keeps for itself; everything between them shows the pants. 10 is the whole row.
LONG = {"nightfall_cloak": {24: 6, 25: 6, 26: 5, 27: 5}, "atlas_mantle": {24: 6, 25: 6, 26: 5, 27: 5, 28: 4}, "meridian_mantle": {24: 6, 25: 6, 26: 5, 27: 5},
        "wind_cape": {24: 5, 25: 5, 26: 5, 27: 5, 28: 5, 29: 4}, "map_poncho": {24: 10, 25: 6}, "duster": {24: 8, 25: 8, 26: 7, 27: 7, 28: 5, 29: 4},
        "galaxy_coat": dict.fromkeys(range(24, 30), 10), "starlight_gown": dict.fromkeys(range(24, 30), 10), "overalls": dict.fromkeys(range(24, 28), 10), "meadow_dress": dict.fromkeys(range(24, 27), 10)}
LONG["solstice"] = LONG["meridian_mantle"]                       # its other colour
#: These reach the ground: other pants, or other shoes, would not be seen.
COVERS_PANTS, COVERS_SHOES = (*ONE_PIECE, "galaxy_coat"), ("starlight_gown", "galaxy_coat")
#: Tops whose old outfit had its belt or trousers in the lower rows.
REDRAWN = {"climber": {21: "....OskOuuuuuOksO....", 22: "....OskOuUuUuOksO....", 23: "....OskOUuUuUOksO...."}, "breeze_set": {21: "....OskOxffxfOksO....", 22: "....OskOxffxfOksO....", 23: "....OskOfxfxfOksO...."},
           "trail_skirt": {23: "....OskOzczczOksO...."}, "wind_cape": {23: "....OskOzyzyzOksO...."}}
PANTS = {
    "khaki_pants": {24: ".....OOtttttttOO.....", 25: "......OttTTTttO......", 26: "......OTtTOTtTO......", 27: "......OTtTOTtTO......"},
    "jeans": {24: ".....OOEEEEEEEOO.....", 25: "......OEEIIIEEO......", 26: "......OIEEOEEIO......", 27: "......OaaaOaaaO......"},
    "climbing_pants": {24: ".....OO7778777OO.....", 25: "......O778O877O......", 26: "......O877O778O......", 27: "......O777O777O......"},
    "linen_pants": {24: ".....Occc9c9cccO.....", 25: ".....Occc9O9cccO.....", 26: "....Occcc9O9ccccO....", 27: "....Occ9ccOcc9ccO...."},
    "swing_skirt": {23: "....OOuUuUuUuUuOO....", 24: "...OuUuUuUuUuUuUuO...", 25: "...OlUlUlUlUlUlUlO...", 26: "...OOOOO7OOO7OOOOO...", 27: ".......O7O.O7O......."},
    "running_shorts": {24: ".....OO0000000OO.....", 25: "......Ow00O00wO......", 26: "......OsssOsssO......", 27: "......OsssOsssO......"},
}
BARE = {27: ".......OsO.OsO......."}
SHOES = {
    "trail_boots": {27: "......ORRRORRRO......", 28: ".....ORRgO.OgRRO.....", 29: ".....OQQQO.OQQQO....."},
    "rain_boots": {26: "......OqqqOqqqO......", 27: "......OgggOgggO......", 28: ".....OqggO.OggqO.....", 29: ".....OGGGO.OGGGO....."},
    "snow_boots": {26: "......OzczOzczO......", 27: "......OAAAOAAAO......", 28: ".....OaAAO.OAAaO.....", 29: ".....OzzzO.OzzzO....."},
    "sneakers": {28: ".....OwwAO.OAwwO.....", 29: ".....OxxxO.OxxxO....."},
    "climbing_shoes": {28: ".....OfxxO.OxxfO.....", 29: ".....OQQQO.OQQQO....."},
    "spark_shoes": {28: "......O45O.O54O......", 29: ".....4444O.O4444....."},
}
#: The Spark shoes light up in some of their frames.
GLOW = {28: "......Og5O.O5gO......", 29: ".....ggggO.Ogggg....."}
#: The pants and the shoes of every outfit from before the pieces. What isn't named is the Khaki pants and the Trail boots.
OWN = {"breeze_set": {"pants": "linen_pants"}, "climber": {"pants": "climbing_pants", "shoes": "climbing_shoes"}, "trail_skirt": {"pants": "swing_skirt"}, "spark_runner": {"pants": "running_shorts", "shoes": "spark_shoes"},
       **{top: {"pants": "climbing_pants"} for top in ("puffer", "duster", "wind_cape", "map_poncho")}}
own = lambda top, slot: OWN.get(top, {}).get(slot, {"pants": "khaki_pants", "shoes": "trail_boots"}[slot])


def lay(grid, rows_):
    for j, text in rows_.items():
        for i, c in enumerate(text):
            if c != ".": grid[j][i] = c


def top_cells(sprite, top):
    """{(row, column): colour} of a top alone, sleeves and hands included. sprite: the outfit on a bare body, 26 rows, straps drawn."""
    grid, out = tall(sprite), {}
    for j in range(16, NEW):
        row, edge = REDRAWN.get(top, {}).get(j) or grid[j], LONG.get(top, {}).get(j, -1) if j > 23 else 10
        for i in range(W):
            if row[i] != "." and (i <= edge or i >= W - 1 - edge): out[(j, i)] = row[i]
    return out


def body(cells, top, pants, shoes):
    """The clothes on an empty grid, from the shoes up. cells: of the top, from the front or from behind."""
    grid = [["."] * W for _ in range(NEW)]
    # Under a coat to the ground nothing else may stick out.
    if top in COVERS_PANTS and pants: pants = own(top, "pants")
    if top in COVERS_SHOES and shoes: shoes = own(top, "shoes")
    legs = BARE if top == "meadow_dress" else {} if top in ONE_PIECE else PANTS.get(pants, {})
    lay(grid, legs); lay(grid, SHOES.get(shoes, {}) if isinstance(shoes, str) or shoes is None else shoes)
    # Wide legs and a skirt fall over the boots.
    if top not in ONE_PIECE and pants in ("linen_pants", "swing_skirt"): lay(grid, {j: r for j, r in legs.items() if j < 27 or pants == "linen_pants"})
    for (j, i), c in cells.items(): grid[j][i] = c
    if top not in ONE_PIECE and pants == "swing_skirt" and top and top not in LONG: lay(grid, {23: legs[23]})
    return grid


def worn(under, over, clothes):
    """under: the sprite without clothes, 26 rows. over: the same with every cell of the clothes a "#", so what is left lies in front of them."""
    under, over = tall(under), tall(over)
    for j in range(16, NEW):
        for i in range(W):
            if over[j][i] != "#": under[j][i] = over[j][i] if over[j][i] != "." else under[j][i]
            elif clothes[j][i] != ".": under[j][i] = clothes[j][i]
    return under


# ------------------------------------------------------------------------------------------------ from behind
#: Tops of one colour: the back is that colour with a darker edge.
PLAIN = {"trail_jacket": "n", "ranger_coat": "V", "rain_slicker": "g", "ridgeline_jacket": "v", "surveyor_vest": "y", "star_coat": "a", "climber": "u", "trail_skirt": "z", "spark_runner": "~", "duster": "C"}
#: The others keep their pattern. What only the front has (an opening, buttons, a pocket) becomes the second colour.
CLOSED = {"breeze_set": ("", "f"), "puffer": ("", "p"), "rust_poncho": ("k", "X"), "map_poncho": ("Bg", "z"), "galaxy_coat": ("gq", "N"), "meadow_dress": ("", "1"), "starlight_gown": ("", "J"), "overalls": ("ig", "a")}
#: Cloaks, open in front, hang closed behind: the cloth, its fold and its hem.
CLOAK = {"nightfall_cloak": ("J", "n", "p"), "atlas_mantle": ("A", "N", "g"), "meridian_mantle": ("N", "n", "g"), "solstice": ("N", "n", "x")}
#: The other packs from behind, after their item pictures.
ON_BACK.update({
    "field_satchel": (15, 5, [".OOOOOOOOO.", "OzczzczzczO", ".OOOOOOOOO.", "OHHHHHHHHHO", "OBHHHHHHHBO", "OBBBBgBBBBO", "OBBBBBBBBBO", ".OOOOOOOOO."]),
    "ridgeline_pack": (14, 5, [".OOOOOOOOO.", "OxfffffffxO", "OxxxxxxxxxO", ".OOOOOOOOO.", "OVvvLLLvvVO", "OVvvvvvvvVO", "OVOOOOOOOVO", "OVOvvgvvOVO", "OVVVVVVVVVO", ".OOOOOOOOO."]),
    "surveyor_frame_pack": (13, 4, [".Og.......gO.", ".OgOOOOOOOgO.", ".OgtyyyyytgO.", ".OgtttttttgO.", "OOOOOOOOOOOOO", "OaaaaAAAAAiiO", "OOOOOOOOOOOOO", ".OgTtttttTgO.", ".OgTTTTTTTgO.", ".OOOOOOOOOOO."]),
    "nightfall_pack": (15, 5, [".OOOOOOOOO.", "OpppppppppO", "OpJJiiJJJpO", "OJJiiJJJJJO", "OJJiJJJJJJO", "OJJiiJJiJJO", "OJJJiiiJJJO", "OnnnnnnnnnO", ".OOOOOOOOO."]),
    "northlight_pack": (15, 5, [".OOOOOOOOO.", "OmnnnlnnnmO", "OnnnnlnnnnO", "OnnnlwlnnnO", "OnllwwwllnO", "OnnnlwlnnnO", "ONnnnlnnnNO", "ONNNNlNNNNO", ".OOOOOOOOO."]),
    "firefly_lantern": (14, 6, ["..OOOOO..", ".OgGGGgO.", "OOOOOOOOO", "OaqaaaqaO", "OaaaqaaaO", "OqaaaaqaO", "OaaqaaaaO", "OaaaaqaaO", "OgGGGGGgO", ".OOOOOOO."]),
    "glider_wings": (14, 0, [".OOO.....OOO.....OOO.", "OwzzOOO..OgO..OOOzzwO", "OwwzzzzOOOgOOOzzzzwwO", "OawwzzzzzOgOzzzzzwwaO", ".OawwwzzzOgOzzzwwwaO.", ".OaaawwwzOgOzwwwaaaO.", "..OaOaawwOgOwwaaOaO..", "...O.OaaaOgOaaaO.O...", "......OOOOgOOOO......", ".........OOO........."]),
})
ON_BACK["aurora"] = (*ON_BACK["northlight_pack"][:2], [row.translate(str.maketrans("nNm", "pJj")) for row in ON_BACK["northlight_pack"][2]])
#: Loose hair falls together behind; braids, tails and buns stay apart.
APART = ("braids", "side_braid", "ponytail", "space_buns", "bun", "puffs")
#: What only the front of a hat has: lenses, a visor, a badge, jewels. Behind it is the strap or the cloth.
HAT_BEHIND = {"goggle_cap": {"i": "d", "w": "d", "G": "d"}, "surveyor_visor": {"a": "g", "i": "g", "w": "g", "A": "G"}, "gold_cap": {"c": "g"}, "founders_crown": {"x": "g", "a": "g", "X": "g"}}
#: These lie on the hair, so the hair behind them is seen; the scarf covers all of it.
ON_HAIR, SCARF = ("founders_crown", "flower_crown"), "headscarf"
shades = {}


def shade(key, palette):
    """A letter of its own for the darker edge of a plain back."""
    name = chr(0x100 + ord(key)); shades[name] = mix(palette[key], palette["O"], .35)
    return name


def back_cells(sprite, top, palette, cape=None):
    """The top from behind. sprite: as in top_cells, but without straps. cape: rows of the Wind cape, [x, y, colours]."""
    cells = {(j, W - 1 - i): c for (j, i), c in top_cells(sprite, top).items()}
    neck = lambda j, i: j < 21 and 5 < i < 15
    if top in PLAIN:
        main, dark = PLAIN[top], shade(PLAIN[top], palette)
        for (j, i), c in list(cells.items()):
            if c == "O" or c in "sk" and not neck(j, i): continue
            edge = any(cells.get((j, x)) in (None, "O", "s", "k") for x in (i - 1, i + 1)) or (j + 1, i) not in cells
            cells[(j, i)] = dark if edge else main
        if top == "trail_skirt": cells |= {(22, i): "B" for i in range(8, 13)}
        if top == "duster":                                      # closed down to a slit
            for j in range(23, 29):
                for i in range(6, 15): cells[(j, i)] = dark if i in (9, 11) and j > 25 else "O" if i == 10 and j > 25 else main
            cells |= {(29, i): "O" for i in range(5, 16)}
    elif top in CLOAK:
        cloth, fold, hem = CLOAK[top]; low = max(j for j, _ in cells)
        for j in range(16, low + 1):
            row = [i for (y, i) in cells if y == j]; left, right = min(row), max(row)
            for i in range(left + 1, right):
                if cells.get((j, i)) in ("s", "k") and not neck(j, i): continue
                if 5 < i < 15 or j > 21: cells[(j, i)] = "O" if j == low else hem if j == low - 1 else fold if i in (7, 10, 13) and j > 17 else cloth
    elif top == "wind_cape":
        cells = {(y, x + n): c for x, y, text in cape for n, c in enumerate(text) if y > 15 and 0 <= x + n < W}
        # Whole in the middle too, where the front shows the body.
        for i in range(1, W - 1):
            if cells.get((28, i)) == "6": cells[(28, i)] = "g"
            if cells.get((29, i)) == "6": cells[(29, i)] = "O"
        cells |= {(j, i): "5" for j in range(23, 28) for i in (6, 14)}
    else:
        drop, main = CLOSED[top]
        for (j, i), c in list(cells.items()):
            if c in drop or c in "sk" and neck(j, i): cells[(j, i)] = main
            elif top == "puffer" and 7 < i < 13 and c != "O": cells[(j, i)] = {"J": "p"}.get(c, c) if j not in (18, 22, 23) else "J"
    return cells


def hair_behind(sprite, hair, head):
    """The head from behind: the front's outline, mirrored and full of hair. sprite: no clothes and no pack, 26 rows."""
    front = tall(sprite); swap = HAT_BEHIND.get(head, {})
    grid = [[swap.get(c, c) if j < 9 else c for c in row[::-1]] for j, row in enumerate(front)]
    if head == SCARF:
        for j in range(6, NEW):
            cloth = [i for i in range(W) if grid[j][i] in "123"]
            for i in range(cloth[0] + 1, cloth[-1]) if cloth else ():
                if grid[j][i] not in "13" or 5 < j < 16 and grid[j][i] != "3": grid[j][i] = "2" if i in (8, 12) and j > 11 else "1"
        return grid
    for j in range(5, 14):
        inside = [i for i in range(W) if grid[j][i] != "."]
        for i in range(max(5, inside[0] + 1), min(16, inside[-1])):
            if j > 8 or head == "none" or head in ON_HAIR and grid[j][i] in "hHskrewbO": grid[j][i] = "h"
    for i in range(6, 15): grid[14][i] = "s" if 6 < i < 14 else "O"
    if hair not in APART:
        long = [j for j in range(14, NEW) if sum(c in "hH" for c in grid[j]) > 1 and any(c in "hH" for c in grid[j][:8]) and any(c in "hH" for c in grid[j][13:])]
        for j in long:
            inside = [i for i in range(W) if grid[j][i] in "hH"]
            for i in range(inside[0], inside[-1] + 1): grid[j][i] = "h"
            if j == long[-1]:
                for i in range(inside[0], inside[-1] + 1): grid[j + 1][i] = "O"
    else: long = []
    strands = [(9, 8), (10, 12), (11, 7), (11, 10), (12, 13), (13, 9), (13, 12), (13, 6), (13, 14)] + [(j, i) for j in long for i in (7 + j % 2, 12 + j % 2)]
    for j, i in strands:
        if grid[j][i] == "h": grid[j][i] = "Ha"
    return grid


def slim(art, col):
    """A pack as wide as the shoulders would hide the feminine arms, so it loses the column beside each edge. What is wider, like a bedroll, keeps its width, and the pack below it keeps its rails and loses the column after them."""
    a, b = 5 - col, 15 - col
    if a < 0 or b >= len(art[0]): return art
    whole = a == 0 and len(art[0]) == 11
    k = 1 if whole else 2
    width = lambda r: [i for i, c in enumerate(r) if c != "."]
    return [r[:a] + "." + r[a:a + k] + r[a + k + 1:b - k] + r[b - k + 1:b + 1] + "." + r[b + 1:] if whole or (width(r) and (width(r)[0], width(r)[-1]) == (a, b)) else r for r in art]


def from_behind(sprite, hair, head, cells, top, pants, shoes, pack, feminine=False):
    grid = hair_behind(sprite, hair, head); clothes = body(cells, top, pants, shoes)
    if feminine: clothes = fitted(clothes)
    for j in range(16, NEW):
        for i in range(W):
            if clothes[j][i] != "." and grid[j][i] in ".O" : grid[j][i] = clothes[j][i]
    if feminine: closed(grid)
    if not any(grid[15][i] in ("h", "Ha") for i in range(8, 13)): grid[15] = [c if c not in "sk" or not 5 < i < 15 else "s" for i, c in enumerate(grid[15])]
    row, col, art = ON_BACK.get(pack, ON_BACK["daypack"])
    if feminine: art = slim(art, col)
    for j, r in enumerate(art):
        drawn = [i for i, c in enumerate(r) if c != "."]
        for i in drawn:
            # Where the pack ends on a sleeve, the sleeve is its edge.
            if i in (drawn[0], drawn[-1]) and r[i] == "O" and clothes[row + j][col + i] not in ".O" and grid[row + j][col + i] == clothes[row + j][col + i]: continue
            grid[row + j][col + i] = r[i]
    return grid


# ------------------------------------------------------------------------------------------------ on the Map
#: The marker's rows 10 to 12 of 13. Every pair of pants looks as on the outfit it comes from.
MINI_PANTS = {"khaki_pants": ("..tttTttt..", "..ttt.ttt.."), "jeans": ("..EEEIEEE..", "..EEE.EEE.."), "climbing_pants": ("...77777...", "...77.77..."), "linen_pants": ("..ccc9ccc..", ".cccc.cccc."),
              "swing_skirt": ("..uUuUuUu..", ".uUuUuUuUu."), "running_shorts": ("...00000...", "...00.00...")}
MINI_SHOES = {"trail_boots": "..bb...bb..", "rain_boots": "..qg...gq..", "snow_boots": "..za...az..", "sneakers": "..wx...xw..", "climbing_shoes": "..xx...xx..", "spark_shoes": ".444...444."}
MINI_GLOW = ".ggg...ggg."
#: Long tops keep their rows; only these colours in them are pants and shoes.
MINI_LONG = {"duster": {"pants": "7", "shoes": "b"}, "map_poncho": {"shoes": "b"}, "meadow_dress": {"shoes": "b"}, "overalls": {"shoes": "i"}}
#: The Breeze shirt without the trousers in its hem.
MINI_REDRAWN = {"breeze_set": {9: "s..xffxf..s"}}
ink = lambda text: next(c for c in text if c != ".")


def mini(rows, top, pants, shoes):
    """The marker's rows (11 wide, not outlined yet) with these pants and shoes."""
    rows = [list(r) for r in rows]
    new_pants, new_shoes = pants != own(top, "pants") and top not in COVERS_PANTS, shoes != own(top, "shoes") and top not in COVERS_SHOES
    if top in MINI_LONG:
        for key, new, cells in (("pants", new_pants, MINI_PANTS), ("shoes", new_shoes, MINI_SHOES)):
            if new and key in MINI_LONG[top]:
                for j in (10, 11, 12): rows[j] = [ink(cells[pants if key == "pants" else shoes][0] if key == "pants" else cells[shoes].strip(".")[-1:]) if c == MINI_LONG[top][key] else c for c in rows[j]]
        return rows
    if new_pants:
        rows[10], rows[11] = map(list, MINI_PANTS[pants])
        for j, text in MINI_REDRAWN.get(top, {}).items(): rows[j] = list(text)
    if new_pants or new_shoes:
        rows[12] = list(MINI_SHOES[shoes])
        if pants == "linen_pants": rows[12][1] = rows[12][9] = "c"
    return rows
