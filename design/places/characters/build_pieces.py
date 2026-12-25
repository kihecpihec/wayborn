"""PROPOSAL (not approved): pictures, screens and boards for separate shirts, pants, shoes and packs. Run after build_screens.py."""
import hashlib, json, re
from PIL import Image
from blend import SKINS
from pieces import *
from polish import HERE, after, before, tall

ME, MAJA, IDA, SAM, NIK, LOCS, SCARF, CAP, PUFFS = json.loads((HERE / "people.json").read_text())[8:17]
PALETTE = {**{k: tuple(v) for k, v in D["outfit=trail_jacket"]["palette"].items()}, **INKS}
TOPS = {"trail_jacket": "Trail jacket", "ranger_coat": "Ranger coat", "rain_slicker": "Rain slicker", "climber": "Climbing top", "breeze_set": "Breeze shirt", "trail_skirt": "Trail blouse", "ridgeline_jacket": "Ridgeline jacket",
        "surveyor_vest": "Surveyor vest", "puffer": "Puffer jacket", "star_coat": "Star coat", "spark_runner": "Spark shirt", "rust_poncho": "Rust poncho", "map_poncho": "Map poncho", "duster": "Duster coat", "galaxy_coat": "Galaxy coat",
        "wind_cape": "Wind cape", "nightfall_cloak": "Nightfall cloak", "atlas_mantle": "Atlas mantle", "meridian_mantle": "Meridian mantle", "meadow_dress": "Meadow dress", "starlight_gown": "Starlight gown", "overalls": "Overalls"}
PANT_NAMES = {"khaki": "Khaki pants", "jeans": "Jeans", "climbing": "Climbing pants", "linen": "Linen pants", "shorts": "Running shorts", "skirt": "Trail skirt"}
SHOE_NAMES = {"trail": "Trail boots", "rain": "Rain boots", "snow": "Snow boots", "sneakers": "Sneakers", "climbing": "Climbing shoes", "spark": "Spark shoes"}
NEW_ART = {"jeans", "rain", "snow", "sneakers"}
art = {}


def shot(name, drawn, pt, cols=(0, W), rows=(0, NEW)):
    """A picture at 2x: pt points for every pixel of the character."""
    art[name] = picture(*drawn, 2 * pt).crop((cols[0] * 2 * pt, rows[0] * 2 * pt, cols[1] * 2 * pt, rows[1] * 2 * pt))


RANGER = (ME, "ranger_coat")
shot("me-1", dressed(*RANGER, "khaki", "trail"), 8); shot("me-2", dressed(*RANGER, "jeans", "trail"), 8); shot("me-3", dressed(*RANGER, "jeans", "rain"), 8)
shot("me-4", from_behind(*RANGER, "jeans", "rain", "bedroll"), 8); shot("ida", dressed(IDA, "meadow_dress", None, "sneakers"), 8); shot("maja", dressed(MAJA, "duster", "jeans", "trail"), 8); shot("maja-hall", dressed(MAJA, "duster", "jeans", "trail"), 3)
for t in TOPS: shot(f"top-{t}", alone("top", t, PALETTE), *((5, (0, W), (16, NEW)) if t in LONG else (7, (3, 18), (16, 24))))
for t in PANT_NAMES: shot(f"pants-{t}", alone("pants", t, PALETTE), 7, (3, 18), (23, 28))
for t in SHOE_NAMES: shot(f"shoes-{t}", alone("shoes", t, PALETTE), 8, (5, 16), (26, 30))
for t in PACK_NAMES: shot(f"pack-{t}", from_behind(ME, "trail_jacket", "khaki", "trail", t), 5, rows=(12, 25))
LOOKS = [(ME, "climber", "jeans", "sneakers"), (MAJA, "breeze_set", "skirt", "trail"), (SAM, "puffer", "jeans", "snow"), (IDA, "trail_skirt", "linen", "climbing"), (NIK, "ridgeline_jacket", "climbing", "climbing"),
         (LOCS, "spark_runner", "shorts", "spark"), (SCARF, "star_coat", "linen", "sneakers"), (CAP, "rain_slicker", "khaki", "rain")]
for n, l in enumerate(LOOKS): shot(f"look-{n}", dressed(*l), 6)
people = (IDA, ME, NIK, LOCS, MAJA, SAM)
assert [p["skin"] for p in people] == list(SKINS)
today = lambda look: before(D[key(**look, outfit="duster")], 10)
for n, p in enumerate(people):
    art[f"coat-today-{n}"] = today(p)
    for c in COATS: shot(f"coat-{c}-{n}", dressed(p, "duster", "climbing", "trail", c), 5)
EDGES = [("Rain slicker, tan skin", CAP, "rain_slicker"), ("Surveyor vest, peach skin", ME, "surveyor_vest"), ("Rust poncho, tan skin", LOCS, "rust_poncho"), ("Map poncho, deep skin", SAM, "map_poncho")]
for n, (_, p, t) in enumerate(EDGES): shot(f"edge-{n}-a", dressed(p, t, "climbing", "trail", sewn=False), 6, rows=(9, 28)); shot(f"edge-{n}-b", dressed(p, t, "climbing", "trail"), 6, rows=(9, 28))
icon = Image.open(HERE.parents[2] / "prototype/map/assets/clothes/items/duster.png").convert("RGBA"); brown = tuple(D["outfit=duster"]["palette"]["B"])
icon.putdata([(*INKS["Dm"], px[3]) if px[:3] == brown else px for px in icon.get_flattened_data()]); art["icon-duster"] = icon

# Pants are four rows high on the body, so a tile shows them longer, as an item. They have their own small sheet.
def item(name):
    legs = {j: [c if c not in "sk" else "." for c in line(r)] for j, r in PANTS[name].items()}
    order = {"skirt": (23, 24, 24, 25), "shorts": (24, 25, 25)}.get(name, (24, 24, 25, 26, 26, 27))
    rows_ = [["."] * W, *[list(legs[j]) for j in order], ["."] * W]
    for r in rows_:
        if "".join(r[4:7]) == ".OO": r[5] = r[15] = "."
    solid = [[c not in "O." for c in r] for r in rows_]
    for y, r in enumerate(rows_):
        for x in range(W):
            if r[x] == "." and any(0 <= y + d < len(rows_) and solid[y + d][x] for d in (-1, 1)): r[x] = "O"
    return picture(rows_, PALETTE, 14).crop((3 * 14, 0, 18 * 14, len(rows_) * 14))
items = {k: item(k) for k in PANT_NAMES}
strip = Image.new("RGBA", (6 * 214 + 4, 120))
item_at = {}
for n, (k, im) in enumerate(items.items()): strip.paste(im, (4 + n * 214, 4)); item_at[k] = (4 + n * 214, 4, *im.size)
strip.save(HERE / "source/pants.png", optimize=True)
PANTS_KEY = hashlib.sha1((HERE / "source/pants.png").read_bytes()).hexdigest()

# ---- one sheet, two pixels apart
x = y = low = 4; spots = {}; WIDE = 4096
for name, im in sorted(art.items(), key=lambda v: (-v[1].height, v[0])):
    if x + im.width + 4 > WIDE: x, y = 4, low
    spots[name] = (x, y, *im.size); x += im.width + 4; low = max(low, y + im.height + 4)
sheet = Image.new("RGBA", (WIDE, low))
for n, (x, y, *_) in spots.items(): sheet.paste(art[n], (x, y))
sheet.save(HERE / "source/pieces.png", optimize=True)
KEY = hashlib.sha1((HERE / "source/pieces.png").read_bytes()).hexdigest()
OLD = next(h for h, p in json.loads((HERE / "source/images.json").read_text()).items() if p.endswith("sheet.png"))
at = lambda n: ",".join(map(str, spots[n]))
js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
used = lambda names: js({n: spots[n] for n in names})

BASE = f'''const im=(n,x,y,w,h,k,s,W,H)=>{{const p={{name:n,w,h,fills:[{{type:"IMAGE",visible:true,opacity:1,color:{{r:0,g:0,b:0,a:1}},imageScaleMode:"CROP",imageHash:k,imageTransform:[[s[2]/W,0,s[0]/W],[0,s[3]/H,s[1]/H]]}}]}};return x===null?<Rectangle {{...p}} />:<Rectangle x={{x}} y={{y}} {{...p}} />}}
const g=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"{KEY}",s,4096,{low})
const q=(n,x,y,s,w,h)=>im(n,x,y,w||s[2]/2,h||s[3]/2,"{PANTS_KEY}",s,1288,120)
const t=(s,z,c,l,k,p)=><Text font="Signika" size={{z}} color={{c}} lineHeight={{l}} weight={{k||"bold"}} {{...(p||{{}})}}>{{s}}</Text>
const f=(n,p,...k)=><Frame name={{n}} {{...p}}>{{k}}</Frame>
const W="#F9FAFF",S="#E3C4C0",G="#FFCE51",B="#33202E",C="#472D3E",O="#6A4258",R="#5A3A4A",mid={{flex:"row",justify:"center",items:"center"}}
'''
PHONE = f'''const b=(n,x,y,w,h,c,r)=><Rectangle name={{n}} x={{x}} y={{y}} w={{w}} h={{h}} bg={{c}} rounded={{r||0}} />
const old=(n,x,y,w,h,...s)=>im(n,x,y,w,h,"{OLD}",s,4096,2436)
const c=(n,s,k)=><Icon name={{n.includes(':')?n:'lucide:'+n}} size={{s}} color={{k}} />
const tab=(n,i,on)=>f(n,{{flex:"col",h:56,w:70,gap:3,justify:"center",items:"center"}},c(i,22,on?"#88EDC0":"#B8C9DD"),t(n,12,on?"#88EDC0":"#B8C9DD",16))
const end=k=>[f("Status bar",{{w:390,h:54}},t("9:41",16,k,21,0,{{x:40,y:17}}),b("Island",132,11,126,36,"#000000",18),f("Signals",{{x:294,y:19,flex:"row",gap:5,items:"center"}},c("ph:cell-signal-full-bold",17,k),c("ph:wifi-high-bold",17,k),c("ph:battery-full-fill",21,k))),f("Tab bar",{{x:12,y:752,flex:"row",w:366,h:64,justify:"between",items:"center",py:0,px:6,bg:"#1D304D",rounded:32}},tab("Map","map"),tab("Activity","footprints"),tab("Guild","shield"),tab("Goals","flag"),tab("Profile","user",1)),b("Home indicator",128,830,134,5,W,3)]
const rnd=(n,i,x,y)=>f(n,{{x,y,...mid,w:44,h:44,bg:B,rounded:22}},c(i,22,W))
'''
CUSTOM = PHONE + '''const dot=()=><Rectangle name="Unsaved" w={6} h={6} bg="#FFCE51" rounded={3} />
const seg=(name,y,opts,on,bg,dots,z)=>f(name,{x:20,y,flex:"row",w:350,h:44,items:"center",p:3,bg,rounded:14},...opts.map(o=>f(o,{...mid,w:344/opts.length,h:38,gap:4,bg:o==on?O:bg,rounded:11},t(o,z,o==on?W:S,20),...(dots.includes(o)?[dot()]:[]))))
const tile=(n,k,on,pic)=>f(n,{x:20+k*120,y:480,w:110,h:108},f("Tile",{...mid,w:110,h:86,bg:on?O:C,rounded:12,overflow:"hidden",...(on?{stroke:G,strokeWidth:2,strokeAlign:"outside"}:{})},pic),f("Name",{y:90,flex:"row",w:110,h:17,justify:"center"},t(n,13,on?G:W,17)))
const shop=()=>[b("Rule",20,608,350,1,R),f("Shop",{x:20,y:614,flex:"row",w:350,h:48,justify:"between",items:"center"},f("Label",{flex:"row",gap:14,items:"center"},c("store",21,"#FFD9B0"),t("Shop",16,W,21)),c("chevron-right",18,S))]
const phone=(n,who,on,dots,picks,chosen,...more)=>f(n,{w:390,h:844,bg:B,rounded:44,overflow:"hidden"},old("Your tent, closer",-1,0,392,424,800,4,784,848),g("Your character",111,168,who),f("Header",{x:12,y:52,flex:"row",w:358,h:44,items:"center",gap:2},f("Back",{...mid,w:44,h:44},c("chevron-left",26,W)),t("Customize",24,W,31)),seg("Sections",100,["Appearance","Equipment","Backdrops"],"Equipment",B,["Equipment"],15),rnd("Turn around","rotate-ccw",326,366),seg("Item type",422,["Head","Shirt","Pants","Shoes","Pack","Pet"],on,C,dots,14),...picks.map(([n,p],k)=>tile(n,k,k==chosen,p)),...more,f("Save appearance",{x:20,y:684,...mid,w:244,h:50,gap:10,bg:G,rounded:14},c("check",20,"#141821"),t("Save appearance",16,"#141821",21)),f("Reset",{x:274,y:684,...mid,w:96,h:50,bg:C,rounded:14},t("Reset",16,W,21)),...end(W))
'''
pick = lambda kind, names, ids: "[" + ",".join(f'["{names[i]}",{"q" if kind == "pants" else "g"}("Piece",null,0,[{",".join(map(str, item_at[i])) if kind == "pants" else at(f"{kind}-{i}")}])]' for i in ids) + "]"
back = "[" + ",".join(f'["{PACK_NAMES[i]}",g("Piece",null,0,[{at(f"pack-{i}")}])]' for i in ("daypack", "bedroll", "map_tube_pack", "lantern_pack")) + "]"
screens = BASE + CUSTOM + f'''return f("C · Separate pieces, in place of 02 and 03",{{flex:"row",gap:60}},
phone("07 · Shirt",[{at("me-1")}],"Shirt",["Shirt"],{pick("top", TOPS, ("trail_jacket", "ranger_coat", "climber", "rain_slicker"))},1,...shop()),
phone("08 · Pants",[{at("me-2")}],"Pants",["Shirt","Pants"],{pick("pants", PANT_NAMES, ("khaki", "jeans", "climbing", "linen"))},1,...shop()),
phone("09 · Shoes",[{at("me-3")}],"Shoes",["Shirt","Pants","Shoes"],{pick("shoes", SHOE_NAMES, ("trail", "rain", "sneakers", "snow"))},1,...shop()),
phone("10 · Pack, turned around",[{at("me-4")}],"Pack",["Shirt","Pants","Shoes","Pack"],{back},1,...shop()),
phone("11 · Pants, while wearing a dress",[{at("ida")}],"Pants",["Shirt"],{pick("pants", PANT_NAMES, ("khaki", "jeans", "climbing", "linen"))},-1,b("Rule",20,608,350,1,R),t("The dress is worn without pants.",16,W,21,0,{{x:20,y:620}}),t("Pick pants to put your shirt back on.",15,S,20,600,{{x:20,y:643}})))'''
other = BASE + PHONE + f'''const worn=(n,src,k,pic)=>[f(n,{{x:20,y:478+k*53,flex:"row",w:350,h:52,justify:"between",items:"center"}},f("Item",{{flex:"row",gap:14,items:"center"}},f("Tile",{{...mid,w:44,h:44,bg:C,rounded:12,overflow:"hidden"}},pic),f("Label",{{flex:"col",gap:0}},t(n,16,W,20),t(src,14,S,17,600))),c("chevron-right",18,S)),...(k<4?[b("Rule",78,478+k*53+52,292,1,R)]:[])]
return f("04 · Another player, up close",{{w:390,h:844,bg:B,rounded:44,overflow:"hidden"}},old("Their camp, closer",-1,0,392,424,1588,4,784,848),g("Maja",111,168,[{at("maja")}]),rnd("Back","chevron-left",12,52),rnd("Turn around","rotate-ccw",326,366),f("Name",{{x:20,y:430,flex:"row",w:350,h:44,justify:"between",items:"center"}},t("Maja",36,W,40,400,{{font:"Jersey 20"}}),t("What they wear",15,S,20,600)),...worn("Flower crown","Shop, 100 coins",0,old("Picture",null,0,38,38,3652,2040,180,180)),...worn("Duster coat","Shop, 320 coins",1,g("Picture",null,0,[{at("icon-duster")}],38,38)),...worn("Jeans","Shop",2,q("Picture",null,0,[{",".join(map(str, item_at["jeans"]))}],38,20)),...worn("Trail boots","Everyone has them",3,g("Picture",null,0,[{at("shoes-trail")}],33,12)),...worn("Bedroll","Cover 100 km",4,old("Picture",null,0,38,38,1192,872,240,240)),...end(B))'''

BOARD = BASE + '''const N="#E4EFF6",D="#C9DDEA",P="#2C5878"
const panel=(n,x,y,w,h,...k)=>f(n,{x,y,w,h,bg:P,rounded:20,overflow:"hidden"},t(n,20,W,26,0,{x:24,y:14}),...k)
const cap=(x,y,w,s,k)=>f("Name",{x,y,flex:"row",w,h:18,justify:"center"},t(s,13,k||N,17))
'''
def cells(kind, names, per, step=124, high=118, y0=50):
    """[name, spot, new] rows for a panel; the picture stands on a common line."""
    return js([[v, item_at[k] if kind == "pants" else spots[f"{kind}-{k}"], int(k in NEW_ART)] for k, v in names.items()]) + f'.flatMap(([n,s,w],k)=>{{const x=20+k%{per}*{step},y={y0}+Math.floor(k/{per})*{high};return [{'q' if kind == 'pants' else 'g'}(n,x+({step}-s[2]/2)/2,y+{high - 38}-s[3]/2,s),cap(x,y+{high - 32},{step},w?n+" · new":n,w?G:N)]}})'
one = {k: TOPS[k] for k in ONE_PIECE}; tops = {k: v for k, v in TOPS.items() if k not in one}
catalogue = BOARD + f'''return f("M4 · The pieces",{{w:1586,h:918,bg:"#241722",overflow:"hidden"}},t("Shirts, pants, shoes and packs",34,W,44,0,{{x:40,y:28}}),
panel("Shirts, jackets and coats",40,92,1030,304,...{cells("top", dict(list(tops.items())[:16]), 8)}),
panel("Capes, dresses and overalls",1086,92,460,304,...{cells("top", {**dict(list(tops.items())[16:]), **one}, 3, 140)}),
panel("Pants and skirts",40,412,745,150,...{cells("pants", PANT_NAMES, 6, 118, 98, 46)}),panel("Shoes and boots",801,412,745,150,...{cells("shoes", SHOE_NAMES, 6, 118, 98, 46)}),
panel("Packs, seen from behind",40,578,1506,300,...{cells("pack", PACK_NAMES, 11, 133, 118, 60).replace("Math.floor", "Math.floor")}))'''.replace('1506,300', '1506,190').replace("h:918", "h:808")
short_names = {**TOPS, **PANT_NAMES, **SHOE_NAMES}
looks = js([[TOPS[a], PANT_NAMES[b_], SHOE_NAMES[c], spots[f"look-{n}"]] for n, (_, a, b_, c) in enumerate(LOOKS)])
mix_board = BOARD + f'''return f("M5 · Mix and match",{{w:1586,h:432,bg:"#241722",overflow:"hidden"}},t("Mix and match",34,W,44,0,{{x:40,y:28}}),...{looks}.map(([a,b,c,s],k)=>f("Look "+(k+1),{{x:40+k*190,y:92,w:176,h:300,bg:P,rounded:20,overflow:"hidden"}},g("Worn",25,28,s),cap(0,226,176,a),cap(0,245,176,b),cap(0,264,176,c))))'''
row = lambda name: js([spots[f"{name}-{n}"] for n in range(6)])
skin = BOARD + f'''const line=(a,x,y,d)=>a.map((s,k)=>g("Worn",x+k*d,y,s))
return f("M6 · Clothes and skin",{{w:1586,h:808,bg:"#241722",overflow:"hidden"}},t("Clothes that stand out from the skin",34,W,44,0,{{x:40,y:28}}),
panel("Duster coat today",40,92,745,226,t("Too close to 5 of the 6 skin tones",15,D,20,600,{{x:220,y:18}}),...line({row("coat-today")},24,70,118)),
panel("Deep teal, recommended",801,92,745,226,t("Stands out from every skin and hair color",15,D,20,600,{{x:270,y:18}}),...line({row("coat-Deep teal")},24,56,118)),
panel("Plum",40,334,745,226,...line({row("coat-Plum")},24,56,118)),panel("Storm blue",801,334,745,226,...line({row("coat-Storm blue")},24,56,118)),
panel("Smaller cases: a darker edge where these four touch the skin",40,576,1506,192,...{js([[n, spots[f"edge-{k}-a"], spots[f"edge-{k}-b"]] for k, (n, *_ ) in enumerate(EDGES)])}.flatMap(([n,a,b],k)=>[g("Today",24+k*372,46,a),g("Proposed",160+k*372,46,b),cap(24+k*372,164,126,"Today"),cap(160+k*372,164,126,"Proposed")])))'''
hall = BASE + f'return g("Member",164,291,[{at("maja-hall")}])'
for name, text in {"pieces-c": screens, "pieces-04": other, "pieces-hall": hall, "m4": catalogue, "m5": mix_board, "m6": skin}.items():
    (HERE / f"source/{name}.js").write_text(text + "\n"); print(name, len(text))
images = json.loads((HERE / "source/images.json").read_text()); images = {h: p for h, p in images.items() if not p.endswith(("pieces.png", "pants.png"))}
(HERE / "source/images.json").write_text(json.dumps({**images, KEY: "design/places/characters/source/pieces.png", PANTS_KEY: "design/places/characters/source/pants.png"}, indent=1) + "\n")
print("pants", PANTS_KEY, item_at); print("sheet", KEY, sheet.size)
