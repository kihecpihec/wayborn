"""Which clothes blend into which skin. Colour distance is CIE76 in Lab; under 20 reads as one shape."""
from polish import LIMIT, W, apart, key, load, tall
SKINS = ("porcelain", "peach", "honey", "tan", "brown", "deep")


def touching(grid, top=15):
    """How often each clothing colour touches skin (s, or its shadow k)."""
    out = {}
    for j in range(top, len(grid)):
        for i in range(W):
            if grid[j][i] not in "sk": continue
            for y, x in ((j, i + 1), (j, i - 1), (j + 1, i), (j - 1, i)):
                if top <= y < len(grid) and 0 <= x < W and grid[y][x] not in "Osk.": out[(grid[j][i], grid[y][x])] = out.get((grid[j][i], grid[y][x]), 0) + 1
    return out


if __name__ == "__main__":
    D = load(); pal = {s: {k: tuple(v) for k, v in D[key(skin=s, detail="none")]["palette"].items()} for s in SKINS}
    print({s: (pal[s]["s"], pal[s]["k"]) for s in SKINS})
    for k in [k for k in D if k.startswith("outfit=") and " " not in k]:
        t = touching(tall(D[k]["plain"])); total = sum(t.values())
        bad = {s: round(100 * sum(n for (a, c), n in t.items() if apart(pal[s][a], pal[s][c]) < LIMIT) / total) for s in SKINS}
        print(f"{k[7:]:<18}", bad if any(bad.values()) else "-")
    hairs = [tuple(D[key(skin="peach", facialHair="none", hairColour=h)]["palette"]["h"]) for h in ("ink", "brown", "chestnut", "auburn", "ginger", "blond", "silver", "ocean")]
    for name, c in {"today": pal["peach"]["B"], "storm blue": (62, 92, 124), "deep teal": (38, 92, 96), "plum": (112, 56, 100), "wine": (134, 40, 62), "moss": (92, 104, 52), "sand": (206, 188, 162), "rust red": (176, 62, 40), "slate": (84, 92, 110)}.items():
        print(f"{name:<11} nearest skin {min(apart(c, pal[s][k]) for s in SKINS for k in 'sk'):.0f}  nearest hair {min(apart(c, h) for h in hairs):.0f}  outline {apart(c, pal['peach']['O']):.0f}")
