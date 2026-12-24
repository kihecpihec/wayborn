# Draws what the Map hangs from and stands on: a wooden rod, signs and notes on cords, brass buttons and the leather pack.
# Run: python3 design/places/map/build_map.py. One drawn pixel is 2 pt; files are 2x (4 px to a drawn pixel).
# The maps come from approved frames (design/places/frontier, design/journeys, design/pets) with their old controls painted over.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__); I=hx(INK); rng=np.random.default_rng
WOOD,WOODHI,WOODLO,GRAIN="#e0b478","#f6d9a4","#a8713f","#d2a165"
PAPER,PAPERHI,PAPERLO="#fbeecb","#fffaea","#d9bd86"
CORD,CORDLO="#e9d3a4","#8a6238"
PACK,PACKHI,PACKLO,STITCH="#3a2219","#6e4227","#28160f","#e0b478"
def new(w,h): return Image.new("RGBA",(w,h),(0,0,0,0))
def rect(d,b,c): d.rectangle(b,fill=c if isinstance(c,tuple) else hx(c))
def cut(d,x0,y0,x1,y1,t=(0,0,0,0)):
    for p in((x0,y0),(x1,y0),(x0,y1),(x1,y1)): d.point(p,fill=t)
def cords(d,xs,h):
    for x in xs:
        rect(d,(x-1,0,x+1,h),I)
        for y in range(h+1): d.point((x,y),fill=hx(CORD if y%2 else CORDLO))
def grain(d,b,seed,n):
    r=rng(seed); x0,y0,x1,y1=b
    for _ in range(n):
        x=int(r.integers(x0+3,x1-8)); y=int(r.integers(y0+3,y1-3)); d.line((x,y,min(x1-3,x+int(r.integers(3,9))),y),fill=hx(GRAIN))
def board(name,w,h,cord,xs,seed,rules=(),well=None):
    im=new(w,h+cord); d=ImageDraw.Draw(im); t=cord
    cords(d,xs,cord+3)
    rect(d,(0,t,w-1,t+h-1),I); cut(d,0,t,w-1,t+h-1)
    rect(d,(1,t+1,w-2,t+h-2),WOOD); d.line((1,t+1,w-2,t+1),fill=hx(WOODHI)); d.line((1,t+2,1,t+h-4),fill=hx(WOODHI))
    rect(d,(1,t+h-4,w-2,t+h-2),WOODLO); d.line((w-2,t+2,w-2,t+h-2),fill=hx(WOODLO)); grain(d,(1,t+1,w-2,t+h-4),seed,w*h//330)
    for x in rules: d.line((x,t+6,x,t+h-8),fill=hx(WOODLO)); d.line((x+1,t+6,x+1,t+h-8),fill=hx(WOODHI))
    if well: rect(d,well,I); rect(d,(well[0]+1,well[1]+1,well[2]-1,well[3]-1),PACK); cut(d,*well,hx(WOOD))
    for x in xs: rect(d,(x-1,t+2,x+1,t+4),I); d.point((x,t+3),fill=hx("#ffce51"))
    save(im,name,4)
board("sign-level",64,25,5,(9,54),3); board("sign-hud",181,39,5,(20,176),5,(66,124),(142,9,163,28))
def paper(name,w,h,cord,xs,tag=False):
    im=new(w,h+cord); d=ImageDraw.Draw(im); t=cord; cords(d,xs,cord+3); r=rng(w)
    rect(d,(0,t,w-1,t+h-1),I); rect(d,(1,t+1,w-2,t+h-2),PAPER); d.line((1,t+1,w-2,t+1),fill=hx(PAPERHI)); d.line((1,t+h-3,w-2,t+h-3),fill=hx(PAPERLO)); d.line((1,t+h-2,w-2,t+h-2),fill=hx(PAPERLO)); d.line((w-2,t+2,w-2,t+h-2),fill=hx(PAPERLO))
    k=5 if tag else 3
    for i in range(k):   # clipped corners: both upper ones on a tag, the lower right on a note
        for a in range(k-i):
            if tag: d.point((a,t+i),fill=(0,0,0,0)); d.point((w-1-a,t+i),fill=(0,0,0,0))
            else: d.point((w-1-a,t+h-1-i),fill=(0,0,0,0))
        if tag: d.point((k-i,t+i),fill=I); d.point((w-1-k+i,t+i),fill=I)
        else: d.point((w-1-k+i,t+h-1-i),fill=I)
    for x in xs: rect(d,(x-1,t+2,x+1,t+4),I); d.point((x,t+3),fill=hx("#ff5f52" if not tag else "#ffce51"))
    save(im,name,4)
paper("note-goals",60,22,5,(9,50)); paper("tag-reset",70,22,5,(35,),True)
# ---- the rod the map hangs from: 8 drawn pixels; the wood above it is one colour, as tall as the phone needs
W=196
im=new(W,12); d=ImageDraw.Draw(im); rect(d,(0,0,W,1),PACKLO); rect(d,(0,1,W,1),I); rect(d,(0,2,W,6),"#b87a42"); d.line((0,2,W,2),fill=hx(WOODHI)); d.line((0,3,W,3),fill=hx("#d99a58")); d.line((0,6,W,6),fill=hx("#7a4a28")); rect(d,(0,7,W,7),I)
for x in (3,4,W-6,W-5): d.line((x,2,x,6),fill=hx("#ffce51")); 
for x in (2,5,W-7,W-4): d.line((x,2,x,6),fill=I)
r=rng(9)
for _ in range(20):
    x=int(r.integers(8,W-16)); d.line((x,int(r.integers(4,6)),x+int(r.integers(4,12)),4),fill=hx("#9a6234"))
for y in range(8,12):
    for x in range(W):
        if y<9 or (x+y)%2==0: im.putpixel((x,y),(*I,90 if y<10 else 60))
save(im,"rod",4)
# ---- the leather pack: a stitched flap, with a brass buckle where a sheet can be pulled
def pack(name,buckle):
    im=new(W,16); d=ImageDraw.Draw(im)
    rect(d,(0,1,W,15),PACK); rect(d,(0,1,W,1),I); rect(d,(0,2,W,2),"#9a6234"); rect(d,(0,3,W,9),PACKHI); rect(d,(0,10,W,10),"#4e2e1c"); rect(d,(0,11,W,11),I); 
    r=rng(5)
    for _ in range(60):
        x=int(r.integers(0,W)); y=int(r.integers(3,10)); d.point((x,y),fill=hx("#5e3721" if r.random()<.6 else "#7d4d2f"))
    for x in range(2,W,6): d.line((x,6,x+2,6),fill=hx(STITCH)); d.line((x,7,x+2,7),fill=hx("#4e2e1c"))
    for x in range(W):
        for y in (12,13):
            if y==12 or x%2: d.point((x,y),fill=hx(PACKLO))
    if buckle:
        c=W//2; rect(d,(c-13,1,c+12,13),I); rect(d,(c-12,2,c+11,12),"#d99b2b"); d.line((c-12,2,c+11,2),fill=hx("#ffe9a6")); d.line((c-12,3,c-12,11),fill=hx("#ffce51")); d.line((c-12,12,c+11,12),fill=hx("#8f5f16"))
        rect(d,(c-9,5,c+8,9),I); rect(d,(c-8,6,c+7,8),PACKHI); rect(d,(c-1,4,c,10),"#ffce51")
    save(im,name,4)
pack("pack",False); pack("pack-buckle",True)
# ---- a brass ring around dark leather, for the round map buttons
def disc(name,n,ring):
    im=new(n,n); px=im.load(); c=(n-1)/2
    for y in range(n):
        for x in range(n):
            q=((x-c)**2+(y-c)**2)**.5
            if q<=n/2: px[x,y]=(*(I if q>n/2-1 else hx(ring if (y<x*0+c+ (x-c)*-.4) else "#a8691c") if q>n/2-3 else I if q>n/2-4 else hx("#3a2219")),255)
    save(im,name,4)
disc("button",24,"#ffce51"); disc("button-pet",32,"#ffce51")
# ---- small pictures for the sheets, 18 x 16 drawn pixels, in the goals icons' style
def pic(name,rows,pal):
    im=new(len(rows[0]),len(rows)); 
    for y,row in enumerate(rows):
        for x,c in enumerate(row):
            if c!=".": im.putpixel((x,y),(*hx(pal[c]),255))
    save(im,name,8)
P={"k":INK,"w":"#f6f0e2","r":"#e2574c","R":"#a83a34","y":"#ffce51","o":"#d98a2b","b":"#4d8fd6","B":"#2f5f9e","g":"#4aa56c","G":"#2f7f52","n":"#a8713f","N":"#6e4227","p":"#fbeecb","P":"#d9bd86","s":"#8d92a8"}
pic("pic-tent",["........kk......",".......kyyk.....","......kbyyk.....","......kbbyyk....",".....kbbbbyk....",".....kbbkbyyk...","....kbbkkkbyk...","....kbbkokbyyk..","...kbbkookkbyk..","...kbbkoookbyyk.","..kbbkkoookkbyk.","..kbbkooooykbyyk",".kbbkkooyyokkbyk",".kkkkkkkkkkkkkkk"],P)
pic("pic-map",["kkkk.kkkkk.kkkk","kppkkkpppkkkppk","kpgPkkpppPkkbpk","kpgPpkpPpPpkbbk","kpppPkprpPpkppk","kpPpPkprrPPkpPk","kppgPkprpPpkppk","kpPgPkpppPpkPpk","kpppPkppbPpkppk","kbppkkpbbPkkgpk","kbbkkkbbpkkkggk","kkkk.kkkkk.kkkk"],P)
pic("pic-pin",["....kkkkk....","...krrrrrk...","..krrwwwrrk..",".krrwwwwwrrk.",".krrwwwwwrrk.",".krrrwwwrrRk.","..krrrrrrRk..","..kRrrrrRRk..","...kRrrRRk...","....kRRRk....",".....kRk.....",".....kkk.....","......k......"],P)
pic("pic-rope",["....kkkkkkk....","..kkyoyoyoykk..",".kyokkkkkkkoyk.",".kok.......kok.","kyk.........kyk","kok.........kok","kyk.........kkk","kok............","kyk.........kkk","kok.........kok",".kyk.......kyk.",".kokkkkkkkkkok.","..kkyoyoyoykk..","....kkkkkkk...."],P)
pic("pic-book",[".kkkkkkkkkkk.","krrrrrrrrrrpk","krRrrrrrrrrpk","krRrryyyrrrpk","krRrryryrrrpk","krRrryyyrrrpk","krRrrrrrrrrpk","krRrrrrrrrrpk","krRrrrrrrrrpk","krRkkkkkkkkkk","krkppppppppk.",".kkkkkkkkkkk."],P)
pic("pic-lantern",["....kkkkk....","...kk...kk...","...k.....k...","..kkkkkkkkk..","..knnnnnnnk..","...kkkkkkk...","..kyywwyyyk..","..kywwwwyyk..","..kywwwwyok..","..kyywwyyok..","..kyyyyyook..","...kkkkkkk...","..knnnnnnnk..","..kkkkkkkkk.."],P)
pic("pic-hourglass",["kkkkkkkkkk","knnnnnnnnk","kkkkkkkkkk",".kwwwwwwk.",".kwyyyywk.","..kwyywk..","...kyyk...","..kwwywk..",".kwwyywwk.",".kwyyyywk.","kkkkkkkkkk","knnnnnnnnk","kkkkkkkkkk"],P)
# ---- maps without their old controls (2 px to a point)
def load(f): return Image.open(D+f).convert("RGB")
def fill(im,b,at): ImageDraw.Draw(im).rectangle(b,fill=im.getpixel(at))
idle=load("places/frontier/art/map-behind.png"); top=load("journeys/review/09.png"); idle.paste(top.crop((0,0,780,464)),(0,0))
def stretch(im,frm,to):   # the map goes on under the pack
    a=np.asarray(im).copy(); a[to:]=a[frm][None]; return Image.fromarray(a)
idle=stretch(idle,1176,1180); a=np.asarray(idle).copy(); a[:108]=a[112][None]; idle=Image.fromarray(a)
fill(idle,(648,968,779,1055),(640,1000)); fill(idle,(648,1056,779,1240),(770,1200)); idle.save(O+"map-idle.png")
rec=load("journeys/review/10.png"); rec=stretch(rec,1048,1052); rec.paste(idle.crop((0,0,780,290)),(0,0)); rec.paste(idle.crop((648,840,780,1052)),(648,840)); rec.save(O+"map-loop.png")
def trail(im,pts):
    d=ImageDraw.Draw(im)
    for w,c in((22,"#17253c"),(12,"#ffce51")):
        d.line(pts,fill=hx(c),width=w,joint="curve")
        for x,y in pts: d.ellipse((x-w//2,y-w//2,x+w//2,y+w//2),fill=hx(c))
walk=idle.copy(); me=idle.crop((350,600,424,716))
PTS=[(262,1090),(286,960),(318,860),(330,790),(388,712)]
trail(walk,PTS); walk.save(O+"map-walk.png")
weak=walk.copy(); d=ImageDraw.Draw(weak)
for k in range(0,360,15): d.arc((186,456,594,864),k-1,k+10,fill=hx("#17253c"),width=16); d.arc((190,460,590,860),k,k+9,fill=hx("#ff8f5a"),width=8)
weak.save(O+"map-weak.png")
first=load("journeys/review/M17.png"); a=np.asarray(first).copy(); first=Image.fromarray(a); fill(first,(0,0,300,300),(400,140)); fill(first,(300,0,779,112),(400,140)); fill(first,(630,860,779,1688),(600,1000)); fill(first,(0,1110,779,1688),(600,1000)); first.save(O+"map-first.png")
# ---- no tiles: plain paper with folds, the trail and the player still on it
blank=Image.new("RGB",(780,1688),hx("#e9ddbd")); d=ImageDraw.Draw(blank)
for x in range(0,780,48): d.line((x,0,x,1688),fill=hx("#dccca4"),width=2)
for y in range(0,1688,48): d.line((0,y,780,y),fill=hx("#dccca4"),width=2)
for x in(260,520): d.rectangle((x,0,x+7,1688),fill=hx("#cdb98a")); d.rectangle((x+8,0,x+11,1688),fill=hx("#f6ecd0"))
for y in(420,840): d.rectangle((0,y,780,y+7),fill=hx("#cdb98a")); d.rectangle((0,y+8,780,y+11),fill=hx("#f6ecd0"))
trail(blank,PTS)
s=Image.open(D+"../prototype/map/assets/ui/avatar/mini/gold_cap__trail_jacket__lantern_pack.png").convert("RGBA"); s=s.resize((round(s.width*116/s.height),116),N); blank.paste(s,(390-s.width//2,600),s); blank.save(O+"map-blank.png")
for f,n in(("T01","map-pet"),("T04","map-pet-away"),("T07","map-pet-back")): load(f"pets/review/{f}.png").save(O+n+".png")
