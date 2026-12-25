"""PROPOSAL (not approved): the screens and the board for choosing a face. Writes source/faces.png, faces-d.js, faces-e.js and m7.js.
Run after build_art.py; needs Pillow. The Frontier and guild hall frames follow frontier-switch-A1 and navigation-2 in design/places/source."""
import hashlib, json, re
from PIL import Image
from polish import HERE, key, load, picture, polished, seam

D = load(); P = json.loads((HERE / "people.json").read_text())
MOODS = ("smile", "laugh", "happy", "wink", "cheeky", "smirk", "calm", "shy", "surprised", "sleepy", "sad", "angry")
ME, IDA = dict(skin="peach", facialHair="none", hairColour="brown"), P[10]
art = {}


def shot(name, look, mood, pt, box=(0, 0, 21, 30), **change):
    """A picture at 2x: pt points for every pixel of the character."""
    entry = D[key(**look)]
    drawn = picture(*seam(*polished({**entry, "look": {**entry["look"], **change}}, mood=mood)), 2 * pt)
    art[name] = drawn.crop([v * 2 * pt for v in box])


MIRROR, TILE, DETAIL = (0, 0, 21, 19), (4, 7, 17, 18), (4, 7, 17, 18)
shot("me", ME, "smile", 12, MIRROR); shot("ida", IDA, "angry", 12, MIRROR); shot("me-beard", ME, "smile", 12, MIRROR, facialHair="beard", detail="glasses")
for m in MOODS: shot(f"me-{m}", ME, m, 4, TILE); shot(f"ida-{m}", IDA, m, 4, TILE)
for b in ("none", "stubble", "moustache", "beard"): shot(f"beard-{b}", ME, "smile", 6, DETAIL, facialHair=b)
for d in ("freckles", "blush", "glasses"): shot(f"detail-{d}", ME, "smile", 6, DETAIL, detail=d)
PODIUM = (("Luka", P[1], "smile"), ("Maja", P[9], "laugh"), ("Tine", P[12], "sad"))
for name, look, mood in PODIUM: shot(name, look, mood, 4)
shot("You", P[15], "wink", 2, (0, 0, 21, 23)); shot("Nika", IDA, "surprised", 2, (0, 0, 21, 23)); shot("Jan", P[13], "calm", 2, (0, 0, 21, 23))
HALL = (("Member", P[1], "laugh"), ("Member", P[9], "shy"), ("Member", P[13], "cheeky"), ("Member", IDA, "wink"), ("You", P[15], "happy"), ("Member", P[11], "sleepy"))
for n, (_, look, mood) in enumerate(HALL): shot(f"hall-{n}", look, mood, 3)
CARD = [ME, dict(base="feminine", hair="long"), dict(skin="brown", facialHair="beard", hairColour="ink"), dict(skin="deep", facialHair="none", hairColour="ink")]
for m in MOODS:
    for n, look in enumerate(CARD): shot(f"card-{m}-{n}", look, m, 3 if n else 8, (2, 1, 19, 18))
art["mirror"] = Image.open(HERE / "art/mirror-close.png").convert("RGBA")

# One sheet in rows; a row of faces has one picture for every mood, so a frame only needs its first corner.
ROWS_ = [["mirror", "me", "ida", "me-beard", "Luka", "Maja", "Tine"], [f"card-{m}-0" for m in MOODS], [f"hall-{n}" for n in range(6)] + ["You", "Nika", "Jan"],
         [f"beard-{b}" for b in ("none", "stubble", "moustache", "beard")] + [f"detail-{d}" for d in ("freckles", "blush", "glasses")],
         *([f"card-{m}-{n}" for m in MOODS] for n in (1, 2, 3)), [f"me-{m}" for m in MOODS], [f"ida-{m}" for m in MOODS]]
spots, y = {}, 4
for names in ROWS_:
    x = 4
    for n in names: spots[n] = (x, y, *art[n].size); x += art[n].width + 4
    y += max(art[n].height for n in names) + 4
assert set(spots) == set(art)
WIDE, low = max(x + w for x, _, w, _ in spots.values()) + 4, y
sheet = Image.new("RGBA", (WIDE, low))
for n, (x, y, *_) in spots.items(): sheet.paste(art[n], (x, y))
sheet.save(HERE / "source/faces.png", optimize=True)
KEY = hashlib.sha1((HERE / "source/faces.png").read_bytes()).hexdigest()


js = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
one = lambda *names: ",".join(js(spots[n]) for n in names)
BASE = f'''const g=(n,x,y,s)=>{{const p={{name:n,w:s[2]/2,h:s[3]/2,fills:[{{type:"IMAGE",visible:true,opacity:1,color:{{r:0,g:0,b:0,a:1}},imageScaleMode:"CROP",imageHash:"{KEY}",imageTransform:[[s[2]/{WIDE},0,s[0]/{WIDE}],[0,s[3]/{low},s[1]/{low}]]}}]}};return x===null?<Rectangle {{...p}} />:<Rectangle x={{x}} y={{y}} {{...p}} />}}
const nth=(s,k)=>[s[0]+k*(s[2]+4),s[1],s[2],s[3]]
const t=(s,z,c,l,k,p)=><Text font="Signika" size={{z}} color={{c}} lineHeight={{l}} weight={{k||"bold"}} {{...(p||{{}})}}>{{s}}</Text>
const f=(n,p,...k)=><Frame name={{n}} {{...p}}>{{k}}</Frame>
const c=(n,s,k)=><Icon name={{n.includes(':')?n:'lucide:'+n}} size={{s}} color={{k}} />
const W="#F9FAFF",G="#FFCE51",K="#141821",mid={{flex:"row",justify:"center",items:"center"}}
const M={js([m.capitalize() for m in MOODS])}
'''
PHONE = BASE + '''const b=(n,x,y,w,h,k,r)=><Rectangle name={n} x={x} y={y} w={w} h={h} bg={k} rounded={r||0} />
const pic=(n,x,y,w,h,k)=><Rectangle name={n} x={x} y={y} w={w} h={h} fills={[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"FILL",imageHash:k}]} />
const end=on=>[f("Status bar",{w:390,h:54},t("9:41",16,W,21,0,{x:40,y:17}),b("Island",132,11,126,36,"#000000",18),f("Signals",{x:294,y:19,flex:"row",gap:5,items:"center"},c("ph:cell-signal-full-bold",17,W),c("ph:wifi-high-bold",17,W),c("ph:battery-full-fill",21,W))),f("Tab bar",{x:12,y:752,flex:"row",w:366,h:64,justify:"between",items:"center",py:0,px:6,bg:"#1D304D",rounded:32},...[["Map","map"],["Activity","footprints"],["Frontier","mountain"],["Guild","shield"],["Profile","user"]].map(([n,i])=>{const k=n==on?"#88EDC0":"#B8C9DD";return f(n,{flex:"col",h:56,w:70,gap:3,justify:"center",items:"center"},c(i,22,k),t(n,12,k,16))})),b("Home indicator",128,830,134,5,W,3)]
'''
picker = PHONE + '''const S="#E3C4C0",B="#33202E",C="#472D3E",O="#6A4258"
const seg=(name,y,opts,on,bg,dots)=>f(name,{x:20,y,flex:"row",w:350,h:44,items:"center",p:3,bg,rounded:14},...opts.map(o=>f(o,{...mid,w:344/opts.length,h:38,gap:5,bg:o==on?O:bg,rounded:11},t(o,15,o==on?W:S,20),...(dots.includes(o)?[<Rectangle name="Unsaved" w={6} h={6} bg={G} rounded={3} />]:[]))))
const tile=(n,s,on,x,y,w,h,z)=>f(n,{x,y,w,h:h+20},f("Tile",{...mid,w,h,bg:on?O:C,rounded:10,overflow:"hidden",...(on?{stroke:G,strokeWidth:2,strokeAlign:"outside"}:{})},g("Face",null,0,s)),f("Name",{y:h+3,flex:"row",w,h:16,justify:"center"},t(n,z,on?G:W,16)))
const faces=(s,on,eye)=>[...M.map((m,k)=>tile(m,nth(s,k),m==on,20+k%6*59.6,480+Math.floor(k/6)*72,52,44,12)),t("Eyes",14,S,18,600,{x:20,y:640}),...[["Umber","#5C3422"],["Hazel","#BE8028"],["Green","#369C5C"],["Blue","#3A7AE2"],["Grey","#7C8EA8"]].map(([n,k],i)=><Rectangle name={n} x={82+i*58} y={631} w={36} h={36} bg={k} rounded={18} {...(n==eye?{stroke:G,strokeWidth:3,strokeAlign:"outside"}:{})} />)]
const row=(s,y,names,on)=>names.map((n,k)=>tile(n,nth(s,k),n==on,20+k*90.33,y,79,66,13))
const phone=(n,who,part,dots,...body)=>f(n,{w:390,h:844,bg:B,rounded:44,overflow:"hidden"},g("Mirror",-3,-8,''' + one("mirror") + '''),g("Your face",69,196,who),b("Panel",0,424,390,420,B),f("Header",{x:12,y:52,flex:"row",w:358,h:44,items:"center",gap:2},f("Back",{...mid,w:44,h:44},c("chevron-left",26,W)),t("Customize",24,W,31)),seg("Sections",100,["Appearance","Equipment","Backdrops"],"Appearance",B,["Appearance"]),seg("Appearance part",422,["Body","Hair","Face","Details"],part,C,dots),...body,f("Save appearance",{x:20,y:684,...mid,w:244,h:50,gap:10,bg:G,rounded:14},c("check",20,K),t("Save appearance",16,K,21)),f("Reset",{x:274,y:684,...mid,w:96,h:50,bg:C,rounded:14},t("Reset",16,W,21)),...end("Profile"))
return f("D · Choose a face",{flex:"row",gap:60},
phone("12 · Face",''' + one("me") + ''',"Face",["Face"],...faces(''' + one("me-smile") + ''',"Smile","Umber")),
phone("13 · Another face",''' + one("ida") + ''',"Face",["Face"],...faces(''' + one("ida-smile") + ''',"Angry","Green")),
phone("14 · Details",''' + one("me-beard") + ''',"Details",["Face","Details"],...row(''' + one("beard-none") + ''',480,["No beard","Stubble","Moustache","Beard"],"Beard"),...row(''' + one("detail-freckles") + ''',578,["Freckles","Blush","Glasses"],"Glasses")))'''
people = PHONE + '''const P="#C6D3EE",N="#1D304D",D="#DDC2CC"
const place=(x,y,k,bg,n,p)=>f("Podium "+k,{x,y,flex:"col",h:82,w:116,items:"center"},f("Rank",{...mid,w:34,h:30,bg,rounded:8},t(k,18,K,23)),f("Plate",{flex:"col",items:"center",pt:4},t(n,16,W,21),t(p+" pts",14,W,18)))
const climber=(y,k,n,p,s)=>f(n,{x:16,y,w:358,h:56},f("Rank",{x:2,...mid,w:42,h:52},t(k,17,P,22)),b("Ledge",47,52,54,4,"#EEF4FF"),b("Rule",101,53,257,1,"#46548A"),g("Climber",53,6,s),f("Line",{x:114,flex:"row",w:244,h:52,justify:"between",items:"center"},t(n,16,W,21),f("Points",{flex:"row",gap:8,items:"center"},t(p+" pts",16,W,21),c("chevron-right",18,P))))
const half=(n,on,w,h,r,a,z)=>f(n,{...mid,w,h,bg:on?a:"#00000000",rounded:r},t(n,z,on&&a=="#88EDC0"?K:on?W:P,20))
const top=f("15 · On the podium",{w:390,h:844,bg:"#202745",rounded:44,overflow:"hidden"},pic("The summit",-1,-46,392,848,"38a244611a25e633b360f589eab1970f2186f1aa"),
f("Area",{x:20,y:102,flex:"row",w:350,h:44,items:"center",p:4,bg:"#1A2036E6",rounded:14},half("Local",1,171,36,11,"#4A5C92",15),half("National",0,171,36,11,"",15)),
f("Board",{x:20,y:152,flex:"col",gap:1},f("Area picker",{flex:"row",gap:5,items:"center"},t("Maribor",21,W,27),c("chevron-down",18,W)),t("Round 3 of 8",13,W,17,600),t("6d 4h left",13,G,17)),
f("Activity filter",{x:222,y:154,...mid,w:148,h:44,gap:7,bg:"#1A2036E6",rounded:22},c("footprints",17,W),t("All activities",14,W,18),c("chevron-down",15,W)),
g("Luka",29,248,''' + one("Luka") + '''),g("Maja",153,208,''' + one("Maja") + '''),g("Tine",277,272,''' + one("Tine") + '''),f("Crown",{x:180,y:177,w:30,h:30},c("crown",30,G)),
place(13,392,"2","#C6DEFF","Luka",71),place(137,358,"1",G,"Maja",84),place(261,410,"3","#FFA274","Tine",66),
f("You",{x:16,y:502,w:358,h:76,bg:"#88EDC0",rounded:14},f("Rank",{x:8,...mid,w:42,h:60},t("4",26,K,32)),g("You",53,10,''' + one("You") + '''),f("Line",{x:106,y:0,flex:"row",w:238,h:62,justify:"between",items:"center"},f("Name",{flex:"col",gap:0},t("Trailkeeper",16,K,21),t("5 pts to take 3rd",14,K,18,600)),t("62 pts",20,K,26)),b("Track",14,65,330,6,"#5FBF94",3),b("Progress",14,65,305,6,K,3)),
climber(582,"5","Nika",58,''' + one("Nika") + '''),climber(638,"6","Jan",54,''' + one("Jan") + '''),
f("Header",{x:20,y:52,flex:"row",w:358,h:44,justify:"between",items:"center"},t("Frontier",28,W,36),f("Actions",{flex:"row"},f("Refresh",{...mid,w:44,h:44},c("rotate-cw",22,W)),f("Rules",{...mid,w:44,h:44},c("info",22,W)))),
f("Boards",{x:12,y:690,flex:"row",w:366,h:54,items:"center",p:4,bg:N,rounded:27},half("Scoreboard",1,179,46,23,"#88EDC0",16),half("Leagues",0,179,46,23,"",16)),...end("Frontier"))
const line=(y,i,n,...r)=>f(n,{x:20,y,flex:"row",w:350,h:47,justify:"between",items:"center"},f("Label",{flex:"row",gap:14,items:"center"},c(i,21,"#FFD9B0"),t(n,16,W,21)),f("Value",{flex:"row",gap:8,items:"center"},...r,c("chevron-right",18,D)))
const who=''' + js([[name, *(83 + n % 3 * 81, 291 + n // 3 * 91), spots[f"hall-{n}"]] for n, (name, *_) in enumerate(HALL)]) + '''
const hall=f("16 · In the guild hall",{w:390,h:844,bg:"#2A1722",rounded:44,overflow:"hidden"},pic("Guild hall",0,0,390,492,"d9474d1ce0cf723dd71e2693a5db0af3353dbe49"),...who.flatMap(([n,x,y,s])=>[pic("Shadow",x,y+81,63,15,"c70874ccd1fd7f1afd643d7882c7311e9a3ae8f5"),g(n,x,y,s)]),
f("Header",{x:20,y:52,flex:"row",w:350,h:52,justify:"between",items:"center"},f("Name",{flex:"col"},t("Heron",34,W,34,400,{font:"Jersey 20"}),t("Waders of the river bend",14,D,18,600)),f("More",{...mid,w:44,h:44,bg:"#4A2C3A",rounded:22},c("ellipsis",22,W))),
f("Counts",{x:20,y:494,flex:"row",w:350,h:46},...[["6","Members"],["33 cells","Guild territory"],["6 cells","You hold"]].map(([a,d])=>f(d,{flex:"col",w:116.6,items:"center"},t(a,20,W,26),t(d,13,D,17,600)))),
f("League",{x:20,y:547,flex:"row",w:350,h:56,justify:"between",items:"center",px:12,bg:"#4A2C3A",rounded:14},f("Label",{flex:"row",gap:12,items:"center"},<Rectangle name="Badge" w={40} h={40} fills={[{type:"IMAGE",visible:true,opacity:1,color:{r:0,g:0,b:0,a:1},imageScaleMode:"FILL",imageHash:"''' + "BADGE" + '''"}]} />,f("Words",{flex:"col"},t("2nd in the Gold league",16,W,21),t("21 pts to take 1st",13,G,17))),c("chevron-right",18,D)),
line(605,"user-plus","Join requests",f("Count",{...mid,w:26,h:22,bg:G,rounded:11},t("1",14,K,18))),b("Rule",55,652,315,1,"#54354A"),line(653,"users","Members",t("You’re an Officer",14,D,18,600)),b("Rule",55,700,315,1,"#54354A"),line(701,"map","Guild territory",t("Revealed only",14,D,18,600)),...end("Guild"))
return f("E · Where others see your face",{flex:"row",gap:60},top,hall)'''
places = json.loads((HERE.parent / "source/images.json").read_text())
people = people.replace("BADGE", next(h for h, p in places.items() if p.endswith("leagues/guild-gold.png")))
board = BASE + '''return f("M7 · Twelve faces",{w:1586,h:704,bg:"#241722",overflow:"hidden"},t("Twelve faces to choose from",34,W,44,0,{x:40,y:28}),...M.map((m,k)=>f(m,{x:40+k%6*254,y:92+Math.floor(k/6)*292,w:236,h:276,bg:"#2C5878",rounded:20,overflow:"hidden"},t(m,20,k?W:G,26,0,{x:20,y:12}),...(k?[]:[f("Default",{x:142,y:12,...mid,w:78,h:26,bg:G,rounded:13},t("Default",13,K,17))]),g("Face",50,46,nth(''' + one("card-smile-0") + ''',k)),...[''' + one("card-smile-1", "card-smile-2", "card-smile-3") + '''].map((s,n)=>g("Face",29+n*63.5,206,nth(s,k))))))'''
for name, text in {"faces-d": picker, "faces-e": people, "m7": board}.items():
    (HERE / f"source/{name}.js").write_text(text + "\n"); print(name, len(text))
images = json.loads((HERE / "source/images.json").read_text())
images = {h: p for h, p in images.items() if not p.endswith("/faces.png")} | {KEY: "design/places/characters/source/faces.png"}
images |= {h: places[h] for h in re.findall(r'"([0-9a-f]{40})"', people) if h in places and h not in images}
(HERE / "source/images.json").write_text(json.dumps(images, indent=1) + "\n"); print("sheet", KEY, sheet.size)
