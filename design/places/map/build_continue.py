# Draws the review sheet for continuing an interrupted adventure from the Map's approved artwork.
# Run: python3 design/places/map/build_continue.py. Needs Playwright's headless Chromium; one frame is 390 x 844 pt at 2x.
import glob, subprocess, tempfile
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
ART = HERE / "open-art"
FONTS = ROOT / "prototype/map/assets/fonts"
FACE = ROOT / "design/assets/activity/portrait-me.png"
TMP = Path(tempfile.mkdtemp())

# The route goes on after a gap: the walked line without the stretch nobody recorded.
walk, idle = (Image.open(ART / f"map-{n}.png").convert("RGB") for n in ("walk", "idle"))
gap = walk.copy()
gap.paste(idle.crop((240, 944, 420, 1048)), (240, 944))
gap.save(TMP / "map-gap.png")

css = f"""
@font-face{{font-family:J;src:url(file://{FONTS}/Jersey20-Regular.ttf)}}
@font-face{{font-family:S;font-weight:500;src:url(file://{FONTS}/Signika-Medium.ttf)}}
@font-face{{font-family:S;font-weight:600;src:url(file://{FONTS}/Signika-SemiBold.ttf)}}
@font-face{{font-family:S;font-weight:700;src:url(file://{FONTS}/Signika-Bold.ttf)}}
*{{box-sizing:border-box;margin:0}} body{{background:#f3f6fb;font-family:S;color:#1d304d;padding:44px 44px 40px;width:max-content}}
h1{{font-size:38px;font-weight:700}} .sub{{font-size:19px;font-weight:500;color:#3a4f70;margin:8px 0 26px}}
.row{{display:flex;gap:44px}} .cap{{width:390px;margin-bottom:14px;min-height:74px}} .cap b{{font-size:21px;display:block}} .cap span{{font-size:16px;font-weight:500;color:#3a4f70;line-height:21px;display:block;margin-top:3px}}
.ph{{position:relative;width:390px;height:844px;border-radius:44px;overflow:hidden}} .ph>*{{position:absolute}} img{{image-rendering:pixelated;display:block}}
.map{{inset:0;width:390px;height:844px}} .veil{{inset:0;background:#1d2350a6}}
.isl{{left:132px;top:11px;width:126px;height:36px;border-radius:18px;background:#000}} .clock{{left:40px;top:18px;font:600 16px S}}
.sys{{right:32px;top:20px;display:flex;gap:6px}} .home{{left:128px;top:831px;width:134px;height:5px;border-radius:3px;background:currentColor}}
.tabs{{left:12px;top:752px;width:366px;height:64px;border-radius:32px;background:#1d304d;display:flex;padding:0 5px}}
.tab{{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#b8c9dd;font:600 13px S}} .tab.on{{color:#88edc0}}
.tab svg{{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}}
.credit{{left:0;width:390px;text-align:center;top:733px;font:600 10.5px S}}
.box{{position:relative}} .box>i{{position:absolute;display:block}} .box>div{{position:relative}}
.hud{{left:0;width:390px;top:58px;display:flex;justify-content:center}} .hl{{height:54px;padding:0 16px;display:flex;align-items:center;gap:8px;color:#f9faff;font:29px J}}
.bars{{display:flex;gap:2px;align-items:flex-end}} .bars u{{width:5px;display:block}}
.talk{{left:12px;display:flex;align-items:center;gap:12px;width:344px}} .talk .box{{flex:1}} .words{{padding:6px 7px 10px 11px;color:#33191f}}
.words h3{{font:24px/29px J}} .words h4{{font:700 16px/21px S}} .words p{{font:600 15px/20px S;color:#5c3f55}} .words h4+p{{font:600 13px/17px S}}
.sym{{left:12px;width:366px;display:flex;justify-content:center;align-items:center;gap:24px;height:80px}}
.badge{{width:24px;height:24px;border-radius:12px;border:2px solid #33191f;display:flex;align-items:center;justify-content:center;font:700 13px S}}
.ban{{display:flex;gap:44px;margin-top:34px;align-items:center}} .ban p{{font-size:19px;font-weight:700;width:390px}} .ban p span{{display:block;font-size:16px;font-weight:500;color:#3a4f70;margin-top:3px}}
.bb{{width:366px;height:64px;background:#1d304d;border-radius:14px;color:#f9faff;display:flex;align-items:center;gap:12px;padding:0 16px;font:600 13px/19px S}} .bb b{{font-size:15px;display:block}} .bb em{{margin-left:auto;font:700 15px S;color:#ffce51}}
"""
INK = "#33191f"
KINDS = {"navy": ("#1d304d", "#3b5272", "#14233b"), "gold": ("#ffce51", None, "#d98a2b"), "paper": ("#fffaf0", None, "#dcd3e6")}


def box(kind, inner, tail=False):
    face, top, edge = KINDS[kind]
    parts = [f'<i style="top:{o+s}px;bottom:{o+s}px;left:{o+4-s}px;right:{o+4-s}px;background:{c}"></i>' for o, c in ((0, INK), (2, face)) for s in (0, 2, 4)]
    if top:
        parts.append(f'<i style="top:2px;left:8px;right:8px;height:2px;background:{top}"></i>')
    parts.append(f'<i style="bottom:2px;left:6px;right:6px;height:4px;background:{edge}"></i>')
    if tail:
        for start, rows, c in ((-12, range(1, 14, 2), INK), (-8, range(1, 12, 2), face)):
            parts += [f'<i style="left:{start+i*2}px;top:calc(50% - {r}px);width:2px;height:{r*2}px;background:{c}"></i>' for i, r in enumerate(rows)]
    return f'<div class="box">{"".join(parts)}<div>{inner}</div></div>'


def art(name, w, h, style=""):
    return f'<img src="file://{ART}/{name}.png" width={w} height={h} style="{style}">'


def symbol(name):
    return art(name, *{"play-big": (70, 80), "pause-big": (74, 72), "flag-big": (62, 76), "check-big": (80, 72), "cross-big": (64, 68), "check-cream": (80, 72), "trash-big": (60, 74)}[name])


def talk(top, title, body, big=True):
    head = f"<h3>{title}</h3>" if big else f"<h4>{title}</h4>"
    width = 344 if big else 308
    return f'<div class="talk" style="top:{top}px;width:{width}px"><img src="file://{FACE}" width=42 height=42>{box("paper", f"""<div class="words">{head}<p>{body}</p></div>""", True)}</div>'


def hud(bars, distance="2.10 km", time="24:08"):
    colour = "#88edc0" if bars == 3 else "#ffce51"
    lines = "".join(f'<u style="height:{h}px;background:{colour if i < bars else "#4a6082"}"></u>' for i, h in enumerate((6, 11, 16)))
    figure = f'<img src="file://{ROOT}/design/assets/activity-icons/walk.png" width=34 height=34>'
    return f'<div class="hud">{box("navy", f"""<div class="hl"><span>{distance}</span>{figure}<span>{time}</span><div class="bars">{lines}</div></div>""")}</div>'


ICONS = {"Map": '<path d="M14.1 5.6a2 2 0 0 0 1.8 0l3.7-1.9A1 1 0 0 1 21 4.6v12.8a1 1 0 0 1-.6.9l-4.5 2.2a2 2 0 0 1-1.8 0l-4.2-2.1a2 2 0 0 0-1.8 0l-3.7 1.9A1 1 0 0 1 3 19.4V6.6a1 1 0 0 1 .6-.9l4.5-2.2a2 2 0 0 1 1.8 0zM15 5.8v15M9 3.2v15"/>',
         "Activity": '<path d="M4 16v-2.4C4 11.5 3 10.5 3 8c0-2.7 1.5-6 4.5-6C9.4 2 10 3.8 10 5.5c0 3.1-2 5.7-2 8.7V16a2 2 0 1 1-4 0zM20 20v-2.4c0-2.1 1-3.1 1-5.6 0-2.7-1.5-6-4.5-6C14.6 6 14 7.8 14 9.5c0 3.1 2 5.7 2 8.7V20a2 2 0 1 0 4 0zM16 17h4M4 13h4"/>',
         "Frontier": '<path d="m8 3 4 8 5-5 5 15H2z"/>', "Guild": '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.6 0C7.500 20.500 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.500-1.200 6.200-2.700a1.200 1.200 0 0 1 1.600 0C14.500 3.800 17 5 19 5a1 1 0 0 1 1 1z"/>',
         "Profile": '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'}


def phone(map_path, *parts, dark=False):
    ink = "#fff" if dark else "#101820"
    tabs = "".join(f'<div class="tab{" on" if k == "Map" else ""}"><svg viewBox="0 0 24 24">{v}</svg>{k}</div>' for k, v in ICONS.items())
    sys_ = f'<svg width="66" height="14" fill="{ink}"><rect x="0" y="9" width="3" height="4"/><rect x="4" y="6.500" width="3" height="6.500"/><rect x="8" y="4" width="3" height="9"/><rect x="12" y="1" width="3" height="12"/><path d="M20 5a11 11 0 0 1 14 0l-2 2a8 8 0 0 0-10 0zM23.500 8.500a5.500 5.500 0 0 1 7 0L27 12.500z"/><rect x="40" y="1.500" width="21" height="11" rx="3.500" fill="none" stroke="{ink}"/><rect x="42" y="3.500" width="17" height="7" rx="2"/></svg>'
    veil = '<div class="veil"></div>' if dark else ""
    return f'''<div class="ph" style="color:{ink}"><img class="map" src="file://{map_path}">{veil}<div class="clock">9:41</div><div class="isl"></div><div class="sys">{sys_}</div>
{"".join(parts)}<div class="credit" style="color:{"#b8c9dd" if dark else "#2a3b57"}">© OpenStreetMap · © OpenMapTiles · OpenFreeMap</div><div class="tabs">{tabs}</div><div class="home"></div></div>'''


def frame(title, note, body):
    return f'<div><div class="cap"><b>{title}</b><span>{note}</span></div>{body}</div>'


row = lambda top, *names: f'<div class="sym" style="top:{top}px">{"".join(symbol(n) for n in names)}</div>'
goals = f'<div style="left:12px;top:118px">{art("goals-big", 68, 70)}</div><div class="badge" style="left:66px;top:112px;background:#c23b3b;color:#fff">1</div>'
side = f'<div style="right:12px;top:612px">{art("style-big", 54, 50)}</div><div style="right:14px;top:670px">{art("locate-big", 50, 54)}</div>'
pet = f'<div style="left:14px;top:664px">{art("unicorn-big", 69, 66)}</div><div class="badge" style="left:62px;top:662px;background:#ffce51;color:#16243e">3</div>'
WALK, GAP, IDLE = ART / "map-walk.png", TMP / "map-gap.png", ART / "map-idle.png"
SAFE = "Wayborn closed at 9:24. Go on, save it, or throw it away?"

frames = [
    frame("32 · Walk interrupted", "Continue, save or throw away. Your character says what the three do.",
          phone(WALK, hud(0), talk(541, "Walk interrupted", SAFE), row(652, "play-big", "check-cream", "trash-big"))),
    frame("33 · After three hours", "It can no longer go on. The tick becomes the main symbol.",
          phone(WALK, hud(0), talk(541, "Walk interrupted", "Your walk stopped yesterday at 18:42. Save it, or throw it away?"), row(652, "check-big", "trash-big"))),
    frame("34 · After the trash can", "Your character asks. The cross keeps the walk, the can deletes it.",
          phone(WALK, hud(0), talk(541, "Really throw it away?", "Your 2.10 km walk and its 8 new places will be gone for good."), row(652, "cross-big", "trash-big"), dark=True)),
    frame("After the tick", "The question you already know. It saves the walk up to 9:24.",
          phone(WALK, hud(0), talk(541, "Finish adventure?", "2.10 km walk in 24 min. You can’t resume after this."), row(652, "cross-big", "check-big"), dark=True)),
    frame("35 · After Continue", "The figures stay. The cross brings the three choices back.",
          phone(WALK, hud(1), goals, side, talk(588, "Finding GPS…", "Your walk goes on once GPS is ready.", False), row(652, "cross-big"))),
    frame("Walking again", "The same adventure goes on. Time and distance away are left out.",
          phone(GAP, hud(3, "2.24 km", "25:51"), goals, side, pet, talk(588, "8 new places so far", "Estimated until your walk is confirmed.", False), row(652, "pause-big", "flag-big"))),
]
stop = '<svg width="24" height="24" fill="none" stroke="#ffce51" stroke-width="2"><circle cx="12" cy="12" r="9"/><rect x="9" y="9" width="6" height="6" fill="#ffce51"/></svg>'
banner = lambda detail: f'<div class="bb">{stop}<div><b>Interrupted · Walk</b>{detail}</div><em>Return</em></div>'
page = f"""<!doctype html><meta charset=utf-8><style>{css}</style><h1>Continue an interrupted adventure</h1><p class="sub">Wayborn was closed in the middle of a walk. When you open it again, you can go on.</p>
<div class="row">{"".join(frames)}</div><div class="ban"><p>On the other tabs<span>The line that brings you back to the Map, before and after the three hours.</span></p>{banner("Continue it on the Map")}{banner("Save or discard it on the Map")}</div>"""
html = TMP / "page.html"
html.write_text(page)
shell = sorted(glob.glob(str(Path.home() / ".cache/ms-playwright/chromium_headless_shell-*/*/chrome-headless-shell")))[-1]
raw = TMP / "raw.png"
subprocess.run([shell, "--no-sandbox", "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=2", "--window-size=2648,1220", f"--screenshot={raw}", f"file://{html}"], check=True, capture_output=True)
out = HERE / "review/4h-continue.png"
Image.open(raw).convert("RGB").save(out, optimize=True)
print(out)
