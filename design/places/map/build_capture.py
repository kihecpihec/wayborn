# Draws the review sheets for knowing what you captured, and for the colour of your ground.
# Run: python3 design/places/map/build_capture.py [36 | 41]. Needs Playwright's headless Chromium; one frame is 390 x 844 pt at 2x.
import base64, io, math, sys
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
# The phone, boxes, bubbles and symbols are those of the interrupted adventure.
exec((HERE / "build_continue.py").read_text().split("\nframes = [")[0])
SHEETS = sys.argv[1:] or ["36", "41"]
MINI = ROOT / "prototype/map/assets/ui/avatar/mini/gold_cap__trail_jacket__lantern_pack.png"
# name: fill, edge
COLOURS = {"Green": ("#69d7a0", "#1f6b48"), "Turquoise": ("#22c7d6", "#0b5f74"), "Gold": ("#ffce51", "#8f5a10"), "Pink": ("#ff8fc7", "#a12a6d"),
           "Purple": ("#a66bff", "#4d2499"), "White": ("#fffefb", "#4b5872")}
RIVAL = ("#dd5f47", "#8f2e1c")
X0, Y0 = 440, 120  # the part of map-wide.png that the phone shows; one map pixel is one point
wide = Image.open(ROOT / "design/assets/map-wide.png").convert("RGB")


def uri(im):
    out = io.BytesIO(); im.save(out, "PNG"); return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode()


def land_map(seen):
    """The pixel map with fog around `seen`, a list of (x, y, radius) in points."""
    C = 12
    rng = np.random.default_rng(5)
    gy, gx = np.mgrid[0:844 // C + 1, 0:390 // C + 1]
    away = np.min([np.hypot(gx * C + 6 - x, gy * C + 6 - y) - r for x, y, r in seen], axis=0)
    away += np.kron(rng.random((gy.shape[0] // 2 + 1, gx.shape[1] // 2 + 1)), np.ones((2, 2)))[:gy.shape[0], :gx.shape[1]] * 26
    out = np.asarray(wide.crop((X0, Y0, X0 + 390, Y0 + 844))).copy()
    for y in range(gy.shape[0]):
        for x in range(gx.shape[1]):
            if away[y, x] > 0:
                out[y * C:(y + 1) * C, x * C:(x + 1) * C] = hexrgb("#e4ebf7" if away[y, x] < 34 else "#c3d3ea" if away[y, x] < 78 else "#9eb2d0")
    return Image.fromarray(out).resize((780, 1688), Image.NEAREST)


hexrgb = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
# Hexagons as large as the real cells (about 29 m a side), turned as H3 lies here.
R, TURN = 34, math.radians(11)
def hexagon(q, r):
    x, y = R * 1.5 * q, R * math.sqrt(3) * (r + q / 2)
    return 195 + x * math.cos(TURN) - y * math.sin(TURN), 400 + x * math.sin(TURN) + y * math.cos(TURN)
corners = lambda c: [(round(c[0] + R * math.cos(TURN + math.pi / 3 * k), 1), round(c[1] + R * math.sin(TURN + math.pi / 3 * k), 1)) for k in range(6)]
GRID = [hexagon(q, r) for q in range(-9, 10) for r in range(-12, 13)]
def inside(p, poly):
    hit = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > p[1]) != (y2 > p[1]) and p[0] < (x2 - x1) * (p[1] - y1) / (y2 - y1) + x1: hit = not hit
    return hit
cells_in = lambda poly: [c for c in GRID if inside(c, poly)]


def ground(cells, colour, opacity=.42, lines=True, weight=3):
    fill, edge = colour
    shapes = [corners(c) for c in cells]
    sides = {}
    for s in shapes:
        for a, b in zip(s, s[1:] + s[:1]):
            key = tuple(sorted(((round(a[0]), round(a[1])), (round(b[0]), round(b[1])))))
            near = next((k for k in sides if all(abs(k[i][j] - key[i][j]) <= 1 for i in (0, 1) for j in (0, 1))), key)
            sides[near] = sides.get(near, 0) + 1
    path = lambda n: "".join(f"M{a[0]} {a[1]}L{b[0]} {b[1]}" for (a, b), k in sides.items() if k == n)
    body = "".join(f'<polygon points="{" ".join(f"{x},{y}" for x, y in s)}"/>' for s in shapes)
    return (f'<g fill="{fill}" fill-opacity="{opacity}">{body}</g>' + (f'<path d="{path(2)}" stroke="{edge}" stroke-opacity=".38" stroke-width="1.5"/>' if lines else "")
            + f'<path d="{path(1)}" stroke="{edge}" stroke-width="{weight}" stroke-linecap="round"/>')


line = lambda pts: "".join(f'<polyline points="{" ".join(f"{x},{y}" for x, y in pts)}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" stroke-linecap="round"/>' for c, w in (("#16243e", 10), ("#ffce51", 5)))
FLAG = ["kk.........", "kwkkkkk....", "kwccccckkk.", "kwcccccccck", "kwccccccdk.", "kwcccccdk..", "kwccccccck.", "kwddcccccck", "kwkkddddddk", "kwk.kkkkkk.", "kwk........", "kwk........", "kwk........", "kkk........"]
def flag(colour, size, x=0, y=0):
    look = {"k": "#33191f", "w": "#f3ead9", "c": colour[0], "d": colour[1]}
    return f'<g shape-rendering="crispEdges">' + "".join(f'<rect x="{x+i*size}" y="{y+j*size}" width="{size}" height="{size}" fill="{look[p]}"/>' for j, r in enumerate(FLAG) for i, p in enumerate(r) if p != ".") + "</g>"
flag_svg = lambda colour, size: f'<svg width="{11*size}" height="{14*size}" style="display:block">{flag(colour, size)}</svg>'
def me(x, y):
    im = Image.open(MINI); w, h = im.size; k = 58 / h
    return f'<ellipse cx="{x}" cy="{y}" rx="17" ry="6" fill="#0a1224" fill-opacity=".75" stroke="#f3f4ee" stroke-width="2"/><image href="{uri(im)}" x="{x-w*k/2}" y="{y-56}" width="{w*k}" height="58" style="image-rendering:pixelated"/>'
def tag(x, y, text, colour):
    w = 30 + len(text) * 9
    return f'<g transform="translate({x-w/2},{y-12})"><rect width="{w}" height="24" rx="5" fill="{colour[1]}"/>{flag(colour, 1, 8, 5)}<text x="24" y="17" fill="#f9faff" style="font:700 13px S">{text}</text></g>'
sparks = lambda pts, c: "".join(f'<rect x="{x}" y="{y}" width="{s}" height="{s}" fill="{f}"/>' for x, y, s, f in pts)
layer = lambda *parts: f'<svg style="left:0;top:0" width="390" height="844" fill="none">{"".join(parts)}</svg>'


def hud2(cells, colour, distance="2.10 km", time="24:08", new=False):
    bars = "".join(f'<u style="height:{h}px;background:#88edc0"></u>' for h in (6, 11, 16))
    look = colour if cells else ("#4a6082", "#3b5272")
    count = f'<span style="color:{"#ffce51" if new else "#f9faff" if cells else "#8fa3c0"}">{cells}</span>'
    return f'<div class="hud">{box("navy", f"""<div class="hl"><span>{distance}</span><img src="file://{ROOT}/design/assets/activity-icons/walk.png" width=34 height=34><span>{time}</span><i style="width:2px;height:26px;background:#3b5272;margin:0 3px"></i>{flag_svg(look, 1.7)}{count}<div class="bars" style="margin-left:4px">{bars}</div></div>""")}</div>'


_talk = talk
def talk(top, title, body, big=True, side=False):
    """`side`: large words that end before the map style's symbol."""
    return _talk(top, title, body, big).replace("width:344px", "width:308px") if side else _talk(top, title, body, big)


MINE = COLOURS["Purple"]
LOOP = [(150, 516), (118, 440), (112, 372), (150, 300), (212, 262), (292, 240), (330, 292), (322, 368), (262, 420), (204, 462), (158, 512)]
SECOND = [(158, 512), (204, 462), (262, 420), (322, 368), (352, 420), (330, 500), (262, 556), (190, 566), (154, 520)]
SEEN = [(225, 385, 215), (190, 540, 150), (90, 640, 70)]
AGAIN = [(154, 520), (190, 566), (262, 556), (330, 500), (352, 420), (322, 368)]
base = TMP / "capture-map.png"
land_map(SEEN).save(base)
START = [(70, 700), (98, 610), (150, 516)]
start = '<rect x="140" y="506" width="20" height="20" fill="#fffefb" stroke="#16243e" stroke-width="4"/>'
got, more = cells_in(LOOP), [c for c in cells_in(SECOND) if c not in cells_in(LOOP)]
N, M = len(got), len(more)
SPARKS = [(110, 268, 6, "#ffce51"), (196, 226, 5, "#fffefb"), (318, 222, 6, "#ffce51"), (352, 330, 5, "#d9c4ff"), (92, 400, 5, "#fffefb"), (330, 420, 6, "#d9c4ff"), (240, 470, 5, "#ffce51"), (86, 330, 4, "#ffce51"), (270, 210, 4, "#d9c4ff")]
walking = row(652, "pause-big", "flag-big")
chrome = goals + side + pet


def write(name, title, sub, frames, extra="", height=1120):
    page = f'<!doctype html><meta charset=utf-8><style>{css}{MORE}</style><h1>{title}</h1><p class="sub">{sub}</p><div class="row">{"".join(frames)}</div>{extra}'
    html = TMP / f"{name}.html"; html.write_text(page)
    shell = sorted(glob.glob(str(Path.home() / ".cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell")))[-1]
    raw = TMP / f"{name}-raw.png"; width = 88 + len(frames) * 434 - 44 + (784 if extra else 0)
    subprocess.run([shell, "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=2", f"--window-size={width},{height}", f"--screenshot={raw}", f"file://{html}"], check=True, capture_output=True, timeout=50)
    out = HERE / f"review/{name}.png"; Image.open(raw).convert("RGB").save(out, optimize=True); print(out)


MORE = """
.swatches{display:flex;gap:9px;justify-content:space-between} .sw{width:48px;text-align:center;font:600 12px S;color:#e6d8e6} .sw i{display:block;width:46px;height:46px;border-radius:14px;margin:0 auto 6px;border:3px solid #33191f}
.sw.on{color:#ffce51} .sw.on i{outline:3px solid #ffce51;outline-offset:2px}
.seg{position:absolute;left:20px;width:350px;height:44px;border-radius:14px;background:#33202e;display:flex;padding:3px;font:600 14.500px S;color:#e0bfc4} .seg span{flex:1;display:flex;align-items:center;justify-content:center;border-radius:11px} .seg .on{background:#694258;color:#fff}
"""

if "36" in SHEETS:
    write("4i-capture", "You know it’s yours", "The moment a loop closes, its cells fill with your color and stay on the map. The flag at the top counts them for the whole walk.", [
        frame("Before the loop closes", "As today, with one thing more: the flag at the top says 0. Nothing is captured yet.",
              phone(base, layer(line(START + LOOP[1:-2] + [(226, 446)]), start, f'<circle cx="150" cy="516" r="24" stroke="#ffce51" stroke-width="4"/>', me(226, 446)), hud2(0, MINE), chrome, talk(588, "86 m to close your loop!", f"About {N} cells to capture", False), walking)),
        frame("36 · The loop closes", "Cell by cell it turns your color, a flag goes up, the loop sounds and the phone buzzes three times.",
              phone(base, layer(ground(got, MINE), line(START + LOOP[1:]), start, sparks(SPARKS, MINE), flag(MINE, 3.4, 206, 318), me(156, 512)), hud2(N, MINE, "2.18 km", "25:02", True), chrome, talk(569, f"Captured! {N} cells", "They count when you finish your walk.", side=True), walking)),
        frame("37 · Walking on", "The ground keeps your color and the count stays at the top, whatever your character talks about.",
              phone(base, layer(ground(got, MINE), line(START + LOOP[1:] + AGAIN[:3]), start, flag(MINE, 2.4, 212, 326), me(262, 556)), hud2(N, MINE, "2.31 km", "26:40"), chrome, talk(588, "11 new places so far", "Estimated until your walk is confirmed.", False), walking)),
        frame("38 · Another loop", "Every loop answers the same way. It says what it added and what you have in total.",
              phone(base, layer(ground(got + more, MINE), line(START + LOOP[1:] + AGAIN), start, sparks([(x, y + 150, s, c) for x, y, s, c in SPARKS[4:]], MINE), flag(MINE, 3.4, 236, 462), me(322, 372)), hud2(N + M, MINE, "2.74 km", "31:15", True), chrome, talk(569, f"{M} more cells!", f"You have {N + M} on this walk.", side=True), walking)),
        frame("39 · Finishing", "Before you finish, your character says what you captured.",
              phone(base, layer(ground(got + more, MINE), line(START + LOOP[1:] + AGAIN), start, me(322, 372)), hud2(N + M, MINE, "2.74 km", "31:15"), talk(541, "Finish adventure?", f"You captured {N + M} cells. You can’t resume after this."), row(652, "cross-big", "check-big"), dark=True)),
        frame("40 · Finishing too early", "If a loop is still open nearby, you hear it while you can still close it.",
              phone(base, layer(line(START + LOOP[1:-2] + [(226, 446)]), start, f'<circle cx="150" cy="516" r="24" stroke="#ffce51" stroke-width="4"/>', me(226, 446)), hud2(0, MINE), talk(541, "Your loop is still open", f"Walk 86 m more for about {N} cells, or finish now without them?"), row(652, "cross-big", "check-big"), dark=True)),
    ])

if "41" in SHEETS:
    tent = Image.open(ROOT / "design/places/characters/customize.png").convert("RGB").crop((900, 0, 1680, 1688))  # frame 2 of 3
    tent.save(TMP / "tent.png")
    A = cells_in([(60, 300), (190, 250), (250, 330), (190, 440), (80, 430)])
    B = [c for c in cells_in([(250, 230), (380, 230), (384, 400), (290, 420), (240, 330)]) if c not in A]
    D = [c for c in cells_in([(90, 470), (270, 440), (330, 540), (200, 640), (80, 600)]) if c not in A + B]
    seen = TMP / "ground-map.png"; land_map([(215, 400, 250), (190, 560, 160)]).save(seen)
    swatches = lambda on: '<div class="swatches">' + "".join(f'<div class="sw{" on" if n == on else ""}"><i style="background:{c[0]}"></i>{n}</div>' for n, c in COLOURS.items()) + "</div>"
    strip = TMP / "strip.png"; wide.crop((X0 + 20, Y0 + 262, X0 + 370, Y0 + 402)).resize((700, 280), Image.NEAREST).save(strip)
    patch = cells_in([(110, 270), (260, 250), (300, 330), (240, 400), (110, 390)])
    TABS = phone(seen).split('class="tabs">')[1].split('<div class="home">')[0]
    TABS = '<div class="tabs">' + TABS.replace("tab on", "tab").replace('class="tab"><svg viewBox="0 0 24 24"><circle', 'class="tab on"><svg viewBox="0 0 24 24"><circle')
    picker = f'''<div class="ph" style="color:#fff"><img src="file://{TMP}/tent.png" style="left:0;top:0;width:390px;height:844px">
<div style="left:0;top:419px;width:390px;height:255px;background:#33202e"></div>
<svg style="left:270px;top:246px" width="99" height="126">{flag(COLOURS["Purple"], 9)}</svg>
<div class="seg" style="top:422px;background:#48303f">{"".join(f'<span class="{"on" if n == "Flag" else ""}">{n}</span>' for n in ("Head", "Outfit", "Pack", "Pet", "Flag"))}</div>
<div style="left:20px;top:480px;width:350px">{swatches("Purple")}</div>
<div style="left:20px;top:562px;width:350px;height:104px;border-radius:14px;overflow:hidden;border:2px solid #694258"><img src="file://{strip}" width=350 height=140 style="position:absolute;top:-18px"><svg style="position:absolute;left:0;top:-18px" width="350" height="140" viewBox="20 262 350 140" fill="none">{ground(patch, COLOURS["Purple"])}{tag(196, 330, "YOU", COLOURS["Purple"])}</svg></div>
<div style="left:0;top:744px;width:390px;height:100px;background:#33202e"></div>{TABS}<div class="home"></div></div>'''
    whole = lambda mine, a, b: phone(seen, layer(ground(A, a), ground(B, b), ground(D, mine), tag(150, 350, "LUKA", a), tag(318, 320, "ANA", b), tag(200, 545, "YOU", mine), me(236, 500)), f'<div style="left:14px;top:62px">{art("goals-big", 68, 70)}</div>', side, pet, row(652, "play-big"))
    tiles = "".join(f'<div style="position:relative;width:366px;height:236px;border-radius:20px;overflow:hidden"><img src="file://{TMP}/tile.png" width=390 height=340 style="position:absolute;left:-12px;top:-52px"><svg style="position:absolute;left:-12px;top:-52px" width="390" height="340" viewBox="0 220 390 340" fill="none">{ground(cells_in(LOOP), c)}{tag(212, 350, n.upper(), c)}</svg></div>' for n, c in COLOURS.items())
    wide.crop((X0, Y0 + 220, X0 + 390, Y0 + 560)).resize((780, 680), Image.NEAREST).save(TMP / "tile.png")
    write("4j-colour", "Your own color", "You choose it in your tent, as your flag. It colors your captures on the map, for you and for everyone who sees them.", [
        frame("41 · Your flag", "A fifth tab beside Pet. The map below shows the color on real ground. All six are free.", picker),
        frame("42 · On the map", "Everyone’s ground has the color they chose. Yours always says YOU.", whole(COLOURS["Purple"], COLOURS["Pink"], COLOURS["Gold"])),
        frame("43 · Nothing chosen yet", "As today: yours is green, everyone else is red until they choose.", whole(COLOURS["Green"], RIVAL, RIVAL)),
    ], f'<div style="position:absolute;left:1346px;top:44px;width:760px"><div class="cap" style="width:700px;min-height:0;margin:104px 0 20px"><b>The six colors on the map</b><span>Red stays for rivals who haven’t chosen, blue for your guild.</span></div><div style="display:grid;grid-template-columns:366px 366px;gap:22px">{tiles}</div></div><style>body{{width:2130px}}</style>')
