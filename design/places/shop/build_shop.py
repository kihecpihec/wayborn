# Draws the Shop scenes. Run: python3 design/places/shop/build_shop.py
# One drawn pixel is 4 pt. Files are 2x: 8 image pixels each.
import sys; from pathlib import Path; H0=Path(__file__).resolve().parent; sys.path[:0]=[str(H0.parent)]
from pixel import *
(H0/"art").mkdir(exist_ok=True); O=art_folder(__file__); END="#123238"
def fade(im,y0,c=END,n=4):
    for i,y in enumerate(range(y0,im.height)):
        for x in range(im.width):
            if i>=n or (x+y)%2==0 or (i>=2 and x%2==0): im.putpixel((x,y),hx(c))
# ---- the trader: an old man with a white beard, thick brows, round glasses and a feather in his cap
PAL={"I":INK,"H":"#2f9aa0","h":"#7fdcd4","d":"#1f6470","W":"#f7f3ee","w":"#c9c0cf","S":"#eab38a","s":"#c98a62","P":"#e58f78","G":"#d9a13a","L":"#fdfdfd",
     "R":"#c2453b","r":"#8a3440","C":"#f3ead9","c":"#cdbfa8","Y":"#ffce51","F":"#e8604c","M":"#8a3440","T":"#f0a0a0"}
HEAD="""
.....................II.
.....................FYI
.......IIIIII.......IFYI
.....IIHHHHHHII....IFYI.
....IHhhHHHHHHHI..IFYI..
...IHhHHHHHHHHHHIIFYI...
...IHHHHHHHHHHHHdYYI....
..IdddddddddddddddI.....
..IIIIIIIIIIIIIIIII.....
.IWWSSSSSSSSSSSSsWWI....
.IWWWWWWSSSSWWWWWWWI....
.IWSWWWWSSSSWWWWsSwI....
.ISSGGGGSSSGGGGssSSI....
.ISSGILGGGGGILGssSSI....
.ISSGILGSSSGILGssSsI....
..IWSGGSSSSSGGSssWI.....
..IWPPSSSSSSSSPPsWI.....
..IWWWWWSSSSWWWWWwI.....
..IWWWWWWssWWWWWWwI.....
""".strip("\n").split("\n")
MOUTH={"calm":["..IWWWWWWWWWWWWWWwI.....","..IWWWWWIIIIWWWWWwI.....","..IWWWWWWWWWWWWWWwI....."],
 "talk":["..IWWWWIIIIIIWWWWwI.....","..IWWWWIMMMMIWWWWwI.....","..IWWWWWITTIWWWWWwI....."],
 "happy":["..IWWWIWWWWWWIWWWwI.....","..IWWWWIMMMMIWWWWwI.....","..IWWWWWIIIIWWWWWwI....."],
 "worried":["..IWWWWWWWWWWWWWWwI.....","..IWWWWWIIIIWWWWWwI.....","..IWWWWIWWWWIWWWWwI....."]}
BODY="""
.IIIWWWWWWWWWWWWWIII....
ICCCIWWWWWWWWWWWwICCI...
ICCRRIWWWWWWWWWwIRCcI...
ICCRRRIWWWWWWWwIRRCcI...
ICCRRRRIWWWWWwIRRRCcI...
ICcRRRRRIWWWwIRRRRCcI...
""".strip("\n").split("\n")
def grid(rows,pal,name,k=8,w=None):
    w=w or max(map(len,rows)); im=Image.new("RGBA",(w,len(rows)),(0,0,0,0)); p=im.load()
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c!=".": p[x,y]=hx(pal[c])+(255,)
    im.resize((im.width*k,im.height*k),N).save(O+name+".png"); return im
def trader(mood):
    h=list(HEAD)
    if mood=="happy": # eyes closed, smiling behind the glasses
        h[13]=".ISSGIIGGGGGIIGssSSI...."; h[14]=".ISSGLLGSSSGLLGssSsI...."
    if mood=="worried": # brows up
        h[9]=".IWWSSWWWSSWWWSSsWWI...."; h[10]=".IWWWWWWSSSSWWWWWWWI...."; h[11]=".IWSWSSSSSSSSSSWsSwI...."
    return grid(h+MOUTH[mood]+BODY,PAL,"trader-"+mood,w=24)
for m in MOUTH: trader(m)
# ---- speech bubble, tail on the right
def bubble(name,w,h,tail):
    im=Image.new("RGBA",(w+3,h),(0,0,0,0)); d=ImageDraw.Draw(im); I=hx(INK)+(255,); C=hx("#fff4cf")+(255,)
    d.rectangle((2,0,w-3,h-1),fill=I); d.rectangle((0,2,w-1,h-3),fill=I); d.rectangle((1,1,w-2,h-2),fill=I)
    d.rectangle((2,1,w-3,h-2),fill=C); d.rectangle((1,2,w-2,h-3),fill=C); d.line((2,h-2,w-3,h-2),fill=hx("#e3c896"))
    d.polygon([(w-1,tail-2),(w+2,tail+1),(w-1,tail+2)],fill=I); d.point((w-1,tail),fill=C); d.point((w-1,tail+1),fill=C); d.point((w,tail),fill=C)
    im.resize((im.width*8,h*8),N).save(O+name+".png")
bubble("bubble",37,17,9)
# ---- the stall
W,H=98,137; AW=38
def base():
    im=sky(W,H,[(0,"#154f5c"),(.3,"#2c868e"),(1,"#2c868e")]); d=ImageDraw.Draw(im)
    planks(im,(4,AW+8,93,124),"#7f4b3a","#663a34","#8f5842",9,vert=True,seed=3); d=ImageDraw.Draw(im)
    d.rectangle((4,AW+8,93,AW+14),fill=hx("#4a2a30"))
    d.rectangle((4,AW+15,93,AW+16),fill=hx("#d9a066")); d.line((4,AW+17,93,AW+17),fill=hx("#432633"))
    return im
def posts(im):
    d=ImageDraw.Draw(im)
    for x in(1,92): d.rectangle((x-1,AW+8,x+5,126),fill=hx(INK)); d.rectangle((x,AW+8,x+4,126),fill=hx("#b57a48")); d.line((x,AW+8,x,126),fill=hx("#e8b47a")); d.line((x+4,AW+8,x+4,126),fill=hx("#7a4a30"))
def awning(im,y=AW,lit=True):
    for x in range(W):
        s=(x//7)%2; c,sh=("#ffce51","#e0a53a") if s else ("#e8604c","#b9423f"); e=3 if x%7 in(0,6) else 1 if x%7 in(1,5) else 0
        for yy in range(y,y+14-e):
            q=yy-y; col=c if q<8 else sh
            if q==0: col="#fff0c2" if s else "#ff9a80"
            if q==8: col="#b9852c" if s else "#8a3440"
            im.putpixel((x,yy),hx(col) if lit else mix(hx(col),hx("#1b3a4a"),.45))
        im.putpixel((x,y+14-e),hx(INK))
def floor(im,y=125):
    d=ImageDraw.Draw(im); r=np.random.default_rng(4); d.rectangle((0,y,W,H),fill=hx("#a8713f"))
    for yy in range(y,H,4):
        for x in range(-3+(yy//4%2)*4,W,9): d.rectangle((x,yy,x+7,yy+2),fill=hx(["#c98f5c","#b97f52","#d3995f"][int(r.integers(0,3))])); d.line((x,yy,x+7,yy),fill=hx("#ecc084"))
def mirror(im,x=9,y=86):
    d=ImageDraw.Draw(im); d.rectangle((x,y,x+29,125),fill=hx(INK)); d.rectangle((x+1,y+1,x+28,124),fill=hx("#d9a066")); d.rectangle((x+3,y+3,x+26,124),fill=hx("#9c6640")); d.rectangle((x+4,y+4,x+25,124),fill=hx("#a9dce0")); d.line((x+1,y+1,x+28,y+1),fill=hx("#ffe0a0"))
    for yy in range(y+4,125):
        for xx in range(x+4,x+26):
            if (xx+yy)%22<4 or (xx+yy)%22==6: im.putpixel((xx,yy),hx("#cdeff0"))
    d=ImageDraw.Draw(im); d.rectangle((x-1,125,x+30,128),fill=hx("#a86c40")); d.line((x-1,125,x+30,125),fill=hx("#e8b47a")); d.line((x-1,129,x+30,129),fill=hx(INK)); ell(im,x+15,127,11,1,"#7a4a30")
def counter(im,y=111,x0=43):
    d=ImageDraw.Draw(im); d.rectangle((x0,y,97,128),fill=hx(INK)); planks(im,(x0+1,y+4,97,127),"#2f7f86","#235f6a","#3f9a9c",6,vert=True,seed=9); d=ImageDraw.Draw(im)
    d.rectangle((x0-1,y,97,y+3),fill=hx("#d9a066")); d.line((x0-1,y,97,y),fill=hx("#fff0c2")); d.line((x0,y+4,97,y+4),fill=hx("#1b4652"))
def coinbox(im,x,y,full=True):
    d=ImageDraw.Draw(im); d.rectangle((x,y-4,x+9,y),fill=hx(INK)); d.rectangle((x+1,y-3,x+8,y),fill=hx("#b5483f")); d.line((x+1,y-3,x+8,y-3),fill=hx("#e07a5a"))
    if full: d.rectangle((x+2,y-5,x+7,y-4),fill=hx("#ffce51")); d.line((x+3,y-6,x+6,y-6),fill=hx("#ffe38a")); d.line((x+2,y-4,x+7,y-4),fill=hx("#e0a53a"))
def stall(name="stall"):
    im=base(); d=ImageDraw.Draw(im); d.rectangle((6,82,91,83),fill=hx("#5a3232")); floor(im); mirror(im); posts(im); counter(im); coinbox(im,47,110); awning(im); fade(im,132); save(im,name,8)
stall()
# ---- the shutter: half up while the stall opens, down while it can't
def shut(name,down,lantern):
    im=base(); d=ImageDraw.Draw(im); d.rectangle((6,82,91,83),fill=hx("#5a3232")); floor(im); mirror(im); counter(im); coinbox(im,47,110)
    if lantern: im=glow(im,60,98,50,26,"#ffc45a",(.06,.08,.10))
    else:
        a=np.asarray(im).astype(float); a[:]=a*.5+np.array(hx("#14303e"))*.5; im=Image.fromarray(a.astype("uint8"))
    d=ImageDraw.Draw(im)
    for y in range(AW+10,down+1):
        k=(y-AW)%6; c=["#5f8f98","#4f7f8a","#4f7f8a","#467380","#3b6470","#274a58"][k]; c=mix(hx(c),hx("#1b3a4a"),0 if lantern else .3); d.line((6,y,91,y),fill=c)
    d.rectangle((6,down,91,down+2),fill=hx("#d9a066" if lantern else "#8f6a4c")); d.line((6,down+3,91,down+3),fill=hx(INK))
    posts(im); awning(im,lit=lantern)
    if not lantern: # a sleeping lantern and a turned sign
        d=ImageDraw.Draw(im); a,b=38,72
        d.line((43,b,49,b-7),fill=hx(INK)); d.line((55,b,49,b-7),fill=hx(INK)); d.rectangle((a,b,a+22,b+15),fill=hx(INK)); d.rectangle((a+1,b+1,a+21,b+14),fill=hx("#b57a48")); d.line((a+1,b+1,a+21,b+1),fill=hx("#e8b47a")); d.rectangle((a+3,b+3,a+19,b+12),fill=hx("#6b3f30"))
        for y in range(9):
            for x in range(9):
                if (x-4)**2+(y-4)**2<=17 and (x-6.2)**2+(y-3)**2>11: d.point((a+7+x,b+4+y),fill=hx("#fff0c2"))
    fade(im,132); save(im,name,8)
shut("stall-opening",88,True); shut("stall-closed",122,False)
# ---- the counter up close: the coin box
def till(name,full):
    h=80; im=Image.new("RGB",(W,h),hx("#5a3232")); planks(im,(0,0,97,h-1),"#7f4b3a","#663a34","#8f5842",9,vert=True,seed=3)
    im=glow(im,30,44,46,34,"#ffc45a",(.08,.10,.12)); a=np.asarray(im).astype(float)
    for y in range(30): a[y]=a[y]*(.45+.55*(y//3*3)/30)
    im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im)
    counter(im,60,-1); d=ImageDraw.Draw(im); d.rectangle((0,79,97,79),fill=hx(END))
    # open box
    d.rectangle((9,34,43,45),fill=hx(INK)); d.rectangle((10,35,42,44),fill=hx("#8a3440")); d.rectangle((12,37,40,44),fill=hx("#5e2430")); d.line((10,35,42,35),fill=hx("#e07a5a"))
    d.rectangle((9,45,43,60),fill=hx(INK)); d.rectangle((10,47,42,59),fill=hx("#b5483f")); d.line((10,47,42,47),fill=hx("#e07a5a")); d.rectangle((10,58,42,59),fill=hx("#8a3440")); d.rectangle((11,45,41,46),fill=hx("#3b1a26"))
    d.rectangle((23,49,29,55),fill=hx(INK)); d.rectangle((24,50,28,54),fill=hx("#ffce51")); d.point((26,52),fill=hx(INK))
    if full:
        r=np.random.default_rng(3)
        for y,x0,x1 in((46,12,40),(45,12,40),(44,13,39),(43,15,37),(42,18,34),(41,21,31)):
            for x in range(x0,x1+1): d.point((x,y),fill=hx(["#ffce51","#ffe38a","#e0a53a","#ffce51"][int(r.integers(0,4))]))
        for x,n in((48,6),(55,3)):
            for i in range(n): yy=58-i*2; d.rectangle((x,yy,x+5,yy+1),fill=hx("#ffce51")); d.line((x,yy+1,x+5,yy+1),fill=hx("#b9852c")); d.line((x+1,yy,x+3,yy),fill=hx("#ffe38a"))
            d.rectangle((x-1,59-n*2+1,x-1,59),fill=hx(INK)); d.rectangle((x+6,59-n*2+1,x+6,59),fill=hx(INK)); d.line((x,59-n*2,x+5,59-n*2),fill=hx(INK))
    fade(im,74); save(im,name,8)
till("till",True); till("till-empty",False)
