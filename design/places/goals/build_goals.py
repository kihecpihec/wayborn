# Draws the Goals scenes and papers. Run: python3 design/places/goals/build_goals.py
# One drawn pixel is 3 pt (4 pt for the cave and the trail). Files are 2x: 6 or 8 image pixels each.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__)
W=130
def village(im,top):
    """sky, clouds and houses behind the board; top is the first roof row"""
    d=ImageDraw.Draw(im)
    for x,y,w in((44,24,20),(76,33,22),(-6,46,18)):
        d.rectangle((x,y,x+w,y+1),fill=hx("#eaf4f5")); d.rectangle((x+4,y-2,x+w-7,y),fill=hx("#ffffff")); d.line((x-3,y+2,x+w-5,y+2),fill=hx("#bfe0ea"))
    hills(im,ridge(W,60,14,4),"#7fae8f"); hills(im,ridge(W,70,10,9),"#5f9676")
    def house(x,y,w,h,wall,shade,roof,rl):
        d.rectangle((x,y,x+w,y+h),fill=hx(wall)); d.rectangle((x+w-3,y,x+w,y+h),fill=hx(shade))
        for i in range(w//2+1): d.line((x-2+i,y-i,x+w+2-i,y-i),fill=hx(roof)); d.line((x-2+i,y-i,x-1+i,y-i),fill=hx(rl))
        for wx in(x+3,x+w-7): d.rectangle((wx,y+4,wx+3,y+8),fill=hx("#5a3a3a")); d.rectangle((wx+1,y+5,wx+2,y+7),fill=hx("#ffe08a"))
    house(-4,60,19,40,"#f0d9b0","#cfa97c","#b5483f","#e07a5a"); house(17,66,15,30,"#e4c49a","#bd9168","#5b6f9a","#8aa2cc")
    house(96,64,16,34,"#f0d9b0","#cfa97c","#4f7f6a","#7fb494"); house(113,57,20,40,"#e9cda4","#c49a70","#b5483f","#e07a5a")
def grass(im,y0):
    H=im.height
    hills(im,ridge(W,y0,4,12),"#3f7347","#8cc06a"); hills(im,ridge(W,y0+8,5,13),"#315c3e"); hills(im,ridge(W,y0+20,5,14),"#234636")
    r=np.random.default_rng(3); d=ImageDraw.Draw(im)
    for _ in range(170):
        x,y=int(r.integers(0,W-2)),int(r.integers(y0+2,min(H-4,y0+46))); d.line((x,y,x,y-int(r.integers(0,3))),fill=hx(["#5f9d58","#8cc06a","#2b5439"][int(r.integers(0,3))]))
    for _ in range(16): x,y=int(r.integers(0,W)),int(r.integers(y0+4,y0+18)); d.point((x,y),fill=hx(["#ffce51","#ffffff","#f58a8a"][int(r.integers(0,3))]))
def frame(im,y0,y1):
    d=ImageDraw.Draw(im); d.rectangle((1,y0,128,y1),fill=hx(INK)); planks(im,(2,y0+1,127,y1-1),"#8a5636","#6b3f30","#9c6640",13,seed=8); d=ImageDraw.Draw(im)
    for b in((2,y0+1,127,y0+4),(2,y1-4,127,y1-1),(2,y0+1,5,y1-1),(124,y0+1,127,y1-1)): d.rectangle(b,fill=hx("#a86c40"))
    d.line((2,y0+1,127,y0+1),fill=hx("#dba066")); d.line((2,y0+1,2,y1-1),fill=hx("#dba066")); d.line((6,y0+5,123,y0+5),fill=hx("#54303a")); d.line((6,y0+6,123,y0+6),fill=hx("#6b3f30")); d.line((6,y0+5,6,y1-5),fill=hx("#54303a"))
def roof(im,y):
    d=ImageDraw.Draw(im)
    for i in range(16):
        e=max(0,15-i); L=-2+e; R=W+1-e; yy=y+i; d.line((L,yy,R,yy),fill=hx("#e07a5a" if i%5==0 else "#8a3440" if i%5==4 else "#b5483f"))
        if i%5:
            for x in range(L+(i//5%2)*4,R,8): d.point((x,yy),fill=hx("#8a3440"))
    d.line((13,y-1,116,y-1),fill=hx(INK)); d.line((0,y+16,W,y+16),fill=hx(INK))
def board(name,end,H=282):
    im=sky(W,H,[(0,"#24638f"),(.12*282/H,"#3f86b8"),(.24*282/H,"#8fc4d8"),(.34*282/H,"#ffe3b0"),(1,"#ffe3b0")]); village(im,56); hills(im,ridge(W,86,4,6),"#4f8a55","#8cc06a")
    if end+5<H: grass(im,end+5)
    for x in(6,117):
        if end+10<H: ell(im,x+3,end+10,8,2,"#234636")
        d=ImageDraw.Draw(im); b=min(H,end+10); d.rectangle((x-1,64,x+7,b),fill=hx(INK)); d.rectangle((x,64,x+6,b-1),fill=hx("#7a4a30")); d.rectangle((x,64,x+1,b-1),fill=hx("#b57a48")); d.rectangle((x+5,64,x+6,b-1),fill=hx("#54303a"))
    frame(im,72,end); roof(im,56); save(im,name,6)
board("board",227); board("board-long",400)
def wood():
    """the board up close, for one note"""
    im=Image.new("RGB",(W,282)); planks(im,(0,0,W,282),"#8a5636","#6b3f30","#9c6640",21,seed=5); a=np.asarray(im).astype(float)
    y=np.arange(282)//3*3; k=np.where(y<48,.50+.32*y/48,np.where(y>236,.82-.42*np.minimum(1,(y-236)/30),.82)); im=Image.fromarray((a*k[:,None,None]).astype("uint8")); save(im,"wood",6)
wood()
P={"ready":("#fff4cf","#ecd79c","#c9a868"),"distance":("#fbe9c6","#e3c896","#bd9a68"),"places":("#dbe8f7","#b5cbe6","#86a3c8"),"loop":("#d9ecdf","#b4d0bf","#86a896"),"days":("#fbdcc6","#e6b99c","#bf8a70"),"pinned":("#e6def5","#c4b6de","#9584b5"),"closed":("#cfc7c4","#aca29f","#877b79"),"plain":("#f3ead9","#d9cbb2","#b3a184")}
PIN={"distance":"#c98a2e","places":"#4d8fd6","loop":"#4aa56c","days":"#e2574c","pinned":"#ffce51","plain":"#8d92a8","closed":"#8d92a8"}
def paper(name,kind,w,h,pin=True,curl=True,seed=1,torn=False):
    """w x h paper, 3 rows above it for the pin, a hard shadow right and below"""
    c,sh,ed=(hx(x)+(255,) for x in P[kind]); r=np.random.default_rng(seed); n=Image.new("RGBA",(w+2,h+5),(0,0,0,0)); d=ImageDraw.Draw(n); y0=3; S=(40,18,22,120)
    d.rectangle((2,y0+2,w+1,y0+h+1),fill=S); d.rectangle((0,y0,w-1,y0+h-1),fill=c)
    d.line((0,y0+h-1,w-1,y0+h-1),fill=ed); d.line((w-1,y0,w-1,y0+h-1),fill=sh); d.line((0,y0+h-2,w-2,y0+h-2),fill=sh)
    for x in range(w):
        if r.random()<.10: n.putpixel((x,y0),(0,0,0,0))
        if r.random()<.10: n.putpixel((x,y0+h-1),S)
        if torn:
            t=int(2+2*np.sin(x*.9)+r.integers(0,2))
            for i in range(t): n.putpixel((x,y0+i),(0,0,0,0))
            n.putpixel((x,y0+t),sh)
    if curl:
        for i in range(5):
            for j in range(5-i): n.putpixel((w-1-j,y0+h-1-i),(0,0,0,0) if i+j<4 else ed)
    if pin:
        m=w//2; p=hx(PIN.get(kind,"#ffce51")); d.rectangle((m-2,0,m+1,3),fill=p+(255,)); d.point((m-1,1),fill=(255,240,230,255)); d.line((m-2,4,m+1,4),fill=mix(p,(20,10,20),.5)+(255,)); d.point((m+2,5),fill=sh)
    n.resize((n.width*6,n.height*6),N).save(O+name+".png")
for k,s in(("distance",3),("places",7),("loop",4),("days",5),("pinned",6)): paper("note-"+k,k,55,41,seed=s)
paper("strip-ready","ready",112,37,pin=False,seed=2); paper("strip-pinned","pinned",112,37,seed=6); paper("strip-plain","plain",112,41,seed=9)
paper("stub","plain",112,13,pin=True,curl=False,seed=12,torn=True)
for k,s in(("distance",3),("places",7),("loop",4),("days",5),("pinned",6)): paper("large-"+k,k,112,49,seed=s)
for k,s in(("places",21),("days",22),("ready",23)): paper("sheet-"+k,k,114,178,pin=(k!="ready"),seed=s)
paper("sheet-closed","closed",114,120,seed=24); paper("sheet-ledger","plain",114,186,pin=True,seed=25)
paper("sheet-won","ready",114,112,pin=False,seed=26)
def pin():
    p=Image.new("RGBA",(8,8),(0,0,0,0)); d=ImageDraw.Draw(p); d.rectangle((1,0,5,4),fill=hx("#ffce51")); d.point((2,1),fill=(255,255,255)); d.line((1,4,5,4),fill=hx("#b9852c")); d.line((3,5,3,7),fill=hx("#d8dfe8")); p.resize((48,48),N).save(O+"pin.png")
pin()
# ---- the crossroads: three arms on one signpost
def signpost():
    H=282; im=sky(W,H,[(0,"#24638f"),(.14,"#3f86b8"),(.34,"#8fc4d8"),(.58,"#ffe3b0"),(1,"#ffe3b0")]); d=ImageDraw.Draw(im)
    for x,y,w in((48,26,18),(92,46,26),(-5,58,20)): d.rectangle((x,y,x+w,y+1),fill=hx("#eaf4f5")); d.rectangle((x+4,y-2,x+w-7,y),fill=hx("#ffffff")); d.line((x-3,y+2,x+w-5,y+2),fill=hx("#bfe0ea"))
    hills(im,ridge(W,150,34,14),"#9cc0b4"); hills(im,ridge(W,168,22,15),"#7fae8f"); hills(im,ridge(W,184,14,16),"#5f9676"); hills(im,ridge(W,196,8,17),"#4f8a55","#8cc06a"); hills(im,ridge(W,212,5,18),"#3f7347"); hills(im,ridge(W,232,4,19),"#315c3e"); hills(im,ridge(W,250,4,20),"#234636")
    r=np.random.default_rng(5); d=ImageDraw.Draw(im)
    for _ in range(150): x,y=int(r.integers(0,W)),int(r.integers(202,276)); d.line((x,y,x,y-int(r.integers(0,3))),fill=hx(["#5f9d58","#8cc06a","#2b5439"][int(r.integers(0,3))]))
    # three trails meeting at the post
    for y in range(199,262):
        t=(y-199)/63
        for cx,k in((65-46*(1-t)**1.5,1),(65+50*(1-t)**1.4,1),(65+5*np.sin(t*4),1)):
            w=1.5+t*6; d.line((round(cx-w),y,round(cx+w),y),fill=hx("#d9b27c" if y%5 else "#c79a66"))
    ell(im,65,250,15,4,"#d9b27c"); ell(im,65,250,9,2,"#234636"); d=ImageDraw.Draw(im)
    for i,(x,t,h) in enumerate(((5,176,8),(17,186,6),(125,172,9),(112,188,6))): pine(im,x,t,214,h,"#2f5f4a","#5f9676",i)
    d=ImageDraw.Draw(im); d.rectangle((60,48,70,250),fill=hx(INK)); d.rectangle((61,49,69,249),fill=hx("#7a4a30")); d.rectangle((61,49,63,249),fill=hx("#b57a48")); d.rectangle((68,49,69,249),fill=hx("#54303a")); d.rectangle((58,46,72,49),fill=hx(INK)); d.rectangle((59,46,71,48),fill=hx("#ffce51"))
    save(im,"crossroads",6)
    for side in("left","right"):
        w,h=114,39; a=Image.new("RGBA",(w,h+2),(0,0,0,0)); d=ImageDraw.Draw(a)
        for y in range(h):
            e=round(10*abs(y-(h-1)/2)/((h-1)/2)); x0,x1=(e,w-1) if side=="left" else (0,w-1-e)
            d.line((x0,y+2,x1,y+2),fill=(40,18,22,110))
        for y in range(h):
            e=round(10*abs(y-(h-1)/2)/((h-1)/2)); x0,x1=(e,w-1) if side=="left" else (0,w-1-e); c="#e9c58f" if y%13 else "#d3a76e"
            c="#ffe4b4" if y==1 else "#b98a55" if y==h-2 else c; d.line((x0,y,x1,y),fill=hx(INK) if y in(0,h-1) else hx(c)); a.putpixel((x0,y),hx(INK)+(255,)); a.putpixel((x1,y),hx(INK)+(255,))
        r=np.random.default_rng(3)
        for _ in range(26): x,y=int(r.integers(14,98)),int(r.integers(3,h-3)); d.line((x,y,x+int(r.integers(2,6)),y),fill=hx("#dcb37a"))
        a.resize((w*6,(h+2)*6),N).save(O+f"arm-{side}.png")
signpost()
# ---- the trail head behind one mastery path (4 pt, approved Sunward backdrop)
def trail():
    w,H=98,104; b=spr("backdrops/art/sunward.png",1).convert("RGB"); im=Image.new("RGB",(w,H)); d=ImageDraw.Draw(im); t=b.getpixel((60,0))
    for y in range(8): d.line((0,y,w,y),fill=mix(hx("#26336a"),t,y//3*3/8))
    im.paste(b.crop((26,0,26+w,100)),(0,8))
    for i,y in enumerate(range(99,H)):
        for x in range(w):
            if i>3 or (x+y)%2==0: im.putpixel((x,y),hx("#2a1a1e"))
    save(im,"trail",8)
trail()
def cave():
    w,H=98,112; b=spr("backdrops/art/hollow.png",1).convert("RGB"); im=Image.new("RGB",(w,H)); im.paste(b.crop((31,0,31+w,100)),(0,12)); a=np.asarray(im).copy(); a[:12]=a[12]; im=Image.fromarray(a); im=glow(im,49,66,30,30,"#ffe79a",(.10,.12,.14)); d=ImageDraw.Draw(im)
    for k,y,h in((13,82,4),(10,86,10),(15,96,4)):
        d.rectangle((49-k-1,y-1,49+k+1,y+h),fill=hx(INK)); d.rectangle((49-k,y,49+k,y+h-1),fill=hx("#6f78a8")); d.line((49-k,y,49+k,y),fill=hx("#c6d0f0")); d.rectangle((49+k//2,y+1,49+k,y+h-1),fill=hx("#4d5488"))
    for i,y in enumerate(range(107,H)):
        for x in range(w):
            if i>3 or (x+y)%2==0: im.putpixel((x,y),hx("#0e1024"))
    save(im,"cave",8)
cave()
