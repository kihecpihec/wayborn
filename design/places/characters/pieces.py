"""PROPOSAL (not approved): one outfit becomes a top, pants and shoes, drawn on the taller character.

Tops keep the pixels of today's outfits. Pants are cut from them too; the jeans and all shoes but the Spark shoes are new.
"""
from polish import NEW, ON_BACK, W, behind, colours, key, load, mix, picture, polished, seam, tall

D = load()
INKS = {"Jn": (76, 108, 156), "Jd": (52, 76, 118), "Dm": (38, 92, 96), "Dd": (26, 66, 72), "So": (52, 40, 44), "Lb": (112, 70, 50)}
COATS = {"Deep teal": ((38, 92, 96), (26, 66, 72)), "Plum": (( 112, 56, 100), (80, 38, 74)), "Storm blue": ((62, 92, 124), (42, 64, 92))}

ONE_PIECE = ("meadow_dress", "starlight_gown", "overalls")
#: From row 24 down, the columns a long top keeps for itself; everything between them shows the pants.
LONG = {"nightfall_cloak": {24: 6, 25: 6, 26: 5, 27: 5}, "atlas_mantle": {24: 6, 25: 6, 26: 5, 27: 5, 28: 4}, "meridian_mantle": {24: 6, 25: 6, 26: 5, 27: 5},
        "wind_cape": {24: 5, 25: 5, 26: 5, 27: 5, 28: 5, 29: 4}, "map_poncho": {24: 10, 25: 6}, "duster": {24: 8, 25: 8, 26: 7, 27: 7, 28: 5, 29: 4},
        "galaxy_coat": dict.fromkeys(range(24, 30), 10), "starlight_gown": dict.fromkeys(range(24, 30), 10), "overalls": dict.fromkeys(range(24, 28), 10), "meadow_dress": dict.fromkeys(range(24, 27), 10)}
#: Tops whose old outfit had its belt or trousers in the lower rows.
REDRAWN = {"climber": {21: "....OskOuuuuuOksO....", 22: "....OskOuUuUuOksO....", 23: "....OskOUuUuUOksO...."}, "breeze_set": {21: "....OskOxffxfOksO....", 22: "....OskOxffxfOksO....", 23: "....OskOfxfxfOksO...."},
           "trail_skirt": {23: "....OskOzczczOksO...."}, "wind_cape": {23: ".O66OskOzyzyzOksO65O."}}
PANTS = {
    "khaki": {24: ".....OOtttttttOO.....", 25: "......OttTTTttO......", 26: "......OTtTOTtTO......", 27: "......OTtTOTtTO......"},
    "jeans": {24: ".....OO@@@@@@@OO.....", 25: "......O@@%%%@@O......", 26: "......O%@@O@@%O......", 27: "......OaaaOaaaO......"},
    "climbing": {24: ".....OO7778777OO.....", 25: "......O778O877O......", 26: "......O877O778O......", 27: "......O777O777O......"},
    "linen": {24: ".....Occc9c9cccO.....", 25: ".....Occc9O9cccO.....", 26: "....Occcc9O9ccccO....", 27: "....Occ9ccOcc9ccO...."},
    "skirt": {23: "....OOuUuUuUuUuOO....", 24: "...OuUuUuUuUuUuUuO...", 25: "...OlUlUlUlUlUlUlO...", 26: "...OOOOO7OOO7OOOOO...", 27: ".......O7O.O7O......."},
    "shorts": {24: ".....OO0000000OO.....", 25: "......Ow00O00wO......", 26: "......OsssOsssO......", 27: "......OsssOsssO......"},
    "bare": {27: ".......OsO.OsO......."},
}
PANTS["jeans"] = {j: r.replace("@", "\1").replace("%", "\2") for j, r in PANTS["jeans"].items()}
SHOES = {
    "trail": {27: "......O\4\4\4O\4\4\4O......", 28: ".....O\4\4gO.Og\4\4O.....", 29: ".....O\3\3\3O.O\3\3\3O....."},
    "rain": {26: "......OqqqOqqqO......", 27: "......OgggOgggO......", 28: ".....OqggO.OggqO.....", 29: ".....OGGGO.OGGGO....."},
    "sneakers": {28: ".....OwwAO.OAwwO.....", 29: ".....OxxxO.OxxxO....."},
    "climbing": {28: ".....OfxxO.OxxfO.....", 29: ".....O\3\3\3O.O\3\3\3O....."},
    "snow": {26: "......OzczOzczO......", 27: "......OAAAOAAAO......", 28: ".....OaAAO.OAAaO.....", 29: ".....OzzzO.OzzzO....."},
    "spark": {28: "5....g445O.O544..f...", 29: ".....4444O.O4444....."},
}
CODES = {"\1": "Jn", "\2": "Jd", "\3": "So", "\4": "Lb"}
line = lambda text: [CODES.get(c, c) for c in text]


def top_cells(top):
    """{(row, column): colour} of a top alone, sleeves and hands included."""
    grid, out = tall(D[key(outfit=top)]["plain"]), {}
    for j in range(16, NEW):
        row = line(REDRAWN.get(top, {}).get(j, "")) or grid[j]
        edge = LONG.get(top, {}).get(j, -1) if j > 23 else 10
        for i in range(W):
            if row[i] != "." and (i <= edge or i >= W - 1 - edge): out[(j, i)] = {"B": "Dm", "C": "Dm"}.get(row[i], row[i]) if top == "duster" else row[i]
    return out


def lay(grid, rows_):
    for j, text in rows_.items():
        for i, c in enumerate(line(text)):
            if c != ".": grid[j][i] = c


def body(top, pants, shoes):
    """The clothes on an empty grid, from the shoes up."""
    grid = [["."] * W for _ in range(NEW)]
    if top in ONE_PIECE: pants = "bare" if top == "meadow_dress" else None
    legs = PANTS.get(pants, {})
    lay(grid, legs); lay(grid, SHOES.get(shoes, {}))
    if pants in ("linen", "skirt"): lay(grid, {j: r for j, r in legs.items() if j < 27 or pants == "linen"})   # wide legs fall over the boots
    for (j, i), c in (top_cells(top) if top else {}).items(): grid[j][i] = c
    if pants == "skirt" and top and top not in LONG: lay(grid, {23: legs[23]})
    return grid


def dressed(look, top, pants, shoes, coat=None, sewn=True):
    """One of the people (their look without an outfit) in separate pieces."""
    e = D[key(**look)]; grid, p = polished(e); p = {**p, **INKS}
    if coat: p["Dm"], p["Dd"] = COATS[coat]
    plain, own = tall(D[key(outfit="trail_jacket")]["plain"]), tall(e["plain"])
    over = {(j, i): own[j][i] for j in range(16, NEW) for i in range(W) if own[j][i] != plain[j][i] and own[j][i] not in "sk."}   # hair and pack
    over = {(j, i): c for (j, i), c in over.items() if not (c == "O" and j in (19, 22) and over.get((j - 1, i)) == "O")}       # one row of outline under a scarf
    clothes = body(top, pants, shoes)
    for j in range(16, NEW): grid[j] = clothes[j]
    for (j, i), c in over.items(): grid[j][i] = c
    return seam(grid, p) if sewn else (grid, p)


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
PACK_NAMES = {"daypack": "Daypack", "field_satchel": "Field satchel", "map_tube_pack": "Map tube pack", "bedroll": "Bedroll", "lantern_pack": "Lantern pack", "firefly_lantern": "Firefly lantern",
              "ridgeline_pack": "Ridgeline pack", "surveyor_frame_pack": "Frame pack", "nightfall_pack": "Nightfall pack", "northlight_pack": "Northlight pack", "glider_wings": "Glider wings"}


def from_behind(look, top, pants, shoes, pack):
    """The back of a plain top: its main colour with a darker edge. Hands, pants and shoes stay."""
    e = D[key(**look)]; grid, p = behind(e, None); p = {**p, **INKS}
    clothes = body(top, pants, shoes)
    flat = [c for (j, i), c in top_cells(top).items() if c not in "Oskvg"]; main = max(set(flat), key=flat.count)
    p["Bm"], p["Bs"] = p[main], mix(p[main], p["O"], .35)
    for j in range(16, NEW):
        grid[j] = clothes[j]
        if j > 23: continue
        for i in range(W):
            if clothes[j][i] in "O.": continue
            if clothes[j][i] in "sk" and not (j < 21 and 5 < i < 15): continue
            grid[j][i] = "Bs" if clothes[j][i - 1] == "O" or clothes[j][i + 1] == "O" or j == 23 else "Bm"
    row, col, art = ON_BACK[pack]
    for j, r in enumerate(art):
        for i, c in enumerate(r):
            if c != ".": grid[row + j][col + i] = c
    return grid, p


def alone(kind, name, palette):
    """One piece for a tile: a top with its hands, pants or shoes with nothing else."""
    if kind == "top": g = body(name, None, None)
    else: g = [["."] * W for _ in range(NEW)]; lay(g, {j: r for j, r in (PANTS if kind == "pants" else SHOES)[name].items()})
    if kind == "pants": g = [["." if c in "sk" else c for c in r] for r in g]
    return g, palette
