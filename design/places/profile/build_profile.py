# Draws the Profile scenes. Run: python3 design/places/profile/build_profile.py
# One drawn pixel is 4 pt (3 pt for the notebook). Files are 2x: 8 or 6 image pixels each.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__); END="#33202e"
def fade(im,y0,c=END,n=4):
    for i,y in enumerate(range(y0,im.height)):
        for x in range(im.width):
            if i>=n or (x+y)%2==0: im.putpixel((x,y),hx(c))
# ---- the camp stands in the player's own backdrop: ground, bands and speckles per backdrop
CAMPS={
 "sunward":(16,.0,("#55603f","#b9a25c","#76794c"),("#47523f","#3f463f","#3a3a40","#372c38"),("#8f8a52","#d9b566","#333b33")),
 "beacon":(30,.0,("#2f5a66","#7fc0b4","#417680"),("#274b5a","#233f52","#25344a","#2b283d"),("#417680","#7fc0b4","#1f3a4a")),
 "harvest":(2,.0,("#8a4d33","#d98a45","#b06a3c"),("#7c4431","#6b3a30","#5a302e","#4a2a30"),("#a8653c","#d98a45","#5a302e")),
 "bloom":(30,.6,("#4f6f5c","#8fb07a","#6a8f6a"),("#46614f","#3d5148","#35404a","#2f3040"),("#6a8f6a","#f58aa8","#35504a")),
 "frost":(4,.0,("#c3d8ec","#ffffff","#dbe9f6"),("#a3bdd9","#7f98bf","#5d6a98","#454068"),("#ffffff","#dbe9f6","#7f98bf")),
 "hollow":(30,.0,("#2a5f6e","#6fe0d0","#3a8088"),("#234b60","#233a54","#2a2d4a","#2f2640"),("#3a8088","#6fe0d0","#8f6ad0")),
}
def camp(name,back,shelf=True,pet=True,trail=False,tent=True):
    W,H,off,up=98,106,17,12; cx,shade,G,L,S=CAMPS[back]; b=spr(f"backdrops/art/{back}.png",1).convert("RGB").crop((cx,0,cx+W,100)); im=Image.new("RGB",(W,H)); im.paste(b,(0,off))
    if back=="hollow":
        for y in range(off): im.paste(mix(b.getpixel((50,0)),(8,8,24),.5-(y//3*3)/40),(0,y,W,y+1))
        a=np.asarray(im).copy(); a[:off]=np.where((np.arange(W)[None,:,None]%98<8)|(np.arange(W)[None,:,None]>89),np.asarray(b)[:1].repeat(off,0),a[:off]); im=Image.fromarray(a)
    elif back=="bloom":
        for y in range(off): im.paste(im.crop((0,2*off-1-y,W,2*off-y)),(0,y))
    else:
        t=b.getpixel((50,0)); d=ImageDraw.Draw(im)
        for y in range(off): d.line((0,y,W,y),fill=mix(t,(16,20,48),.42*(1-(y//3*3)/off)))
    if shade:
        a=np.asarray(im).astype(float)
        for y in range(36): a[y]*=1-shade*(1-(y//3*3)/36)
        im=Image.fromarray(a.astype("uint8"))
    d=ImageDraw.Draw(im); g=ridge(W,85-up,5,3)
    for x in range(W): d.line((x,g[x],x,H),fill=hx(G[0])); d.point((x,g[x]),fill=hx(G[1])); d.point((x,g[x]+1),fill=hx(G[2]))
    r=np.random.default_rng(5)
    for y0,c in zip((91,99,107,113),L):
        yy=ridge(W,y0-up,4,y0)
        for x in range(W): d.line((x,yy[x],x,H),fill=hx(c))
    for _ in range(70): x,y=int(r.integers(0,W-3)),int(r.integers(88-up,115-up)); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(S[int(r.integers(0,3))]))
    # tent: the same blue everywhere, so the camp is always recognisably yours
    if tent:
        TN=("#3f7fa6","#9fd4e8","#2f6187","#4f93ba"); ax,ay,bl,br,by=73,50-up,48,101,96-up; d.polygon([(ax,ay),(bl,by),(br,by)],fill=hx(TN[0]))
        for y in range(ay,by):
            t=(y-ay)/(by-ay); xl=round(ax-(ax-bl)*t); xr=round(ax+(br-ax)*t)
            d.line((xl,y,xl+1,y),fill=hx(TN[1])); d.line((round(ax+(xr-ax)*.55),y,xr,y),fill=hx(TN[2])); d.point((xl-1,y),fill=hx(INK)); d.point((xr+1,y),fill=hx(INK))
            if (y-ay)%9<3: d.line((xl+2,y,round(ax-(ax-xl)*.42),y),fill=hx(TN[3]))
            w=(y-ay-9)*.36
            if w>0: d.line((round(ax-w),y,round(ax+w),y),fill=hx("#2a1b33")); d.point((round(ax-w)-1,y),fill=hx("#ffce51")); d.point((round(ax+w)+1,y),fill=hx("#d99a35"))
            w2=(y-ay-22)*.30
            if w2>0: d.line((round(ax-w2),y,round(ax+w2),y),fill=hx("#5c3340"))
        d.line((bl-1,by,br,by),fill=hx(INK)); d.line((ax,ay-6,ax,ay),fill=hx(INK)); d.polygon([(ax+1,ay-6),(ax+7,ay-4),(ax+1,ay-2)],fill=hx("#ffce51"))
        d.line((ax,62-up,ax,65-up),fill=hx(INK)); box(im,(ax-2,65-up,ax+2,70-up),"#ffe79a","#17131f"); im=glow(im,ax,70-up,15,20,"#ffc45a",(.10,.12,.14)); d=ImageDraw.Draw(im)
    if shelf:
        for x in(3,31): d.rectangle((x,64-up,x+2,97-up),fill=hx("#4a2a30"))
        for y in(79-up,96-up): d.rectangle((1,y,35,y+2),fill=hx("#8f5a36")); d.line((1,y,35,y),fill=hx("#d99a58")); d.line((1,y+3,35,y+3),fill=hx(INK))
        d.rectangle((1,62-up,35,64-up),fill=hx("#8f5a36")); d.line((1,62-up,35,62-up),fill=hx("#d99a58")); d.line((1,65-up,35,65-up),fill=hx(INK))
    ry=108-up
    if tent: ell(im,57,ry+1,34,6,"#3b2130"); ell(im,57,ry,33,6,"#9c3f45"); ell(im,57,ry,29,4,"#c95a4c"); ell(im,57,ry,24,3,"#9c3f45"); ell(im,48,ry,9,2,"#4a2230")
    if pet: ell(im,74,ry-1,11,2,"#4a2230")
    if trail: # the unicorn has left: a dashed rainbow leads off to the right
        d=ImageDraw.Draw(im)
        for i,x in enumerate(range(66,98,5)):
            y=ry-2-int(round(1.5*np.sin(i*.9)))
            for k,c in enumerate(("#ff8f8f","#ffce51","#7fe0a8","#8fc2ff")): d.line((x,y+k,x+2,y+k),fill=hx(c))
    fade(im,H-6); save(im,name,8)
for b in CAMPS: camp("camp-"+b,b)
camp("camp-first","sunward",shelf=True,pet=False); camp("camp-trip","sunward",pet=False,trail=True)
# ---- the level trail: a post for this level, a post for the next, the character walks between them
def level(name="level-trail",night=False):
    W,H=98,86; im=sky(W,H,[(0,"#1d5480"),(.24,"#2f7ca8"),(.52,"#9ad4e0"),(.75,"#ffe7bd"),(1,"#ffe7bd")] if not night else [(0,"#141a3a"),(.5,"#26346a"),(.8,"#4a5a8f"),(1,"#4a5a8f")]); d=ImageDraw.Draw(im); r=np.random.default_rng(3)
    if night:
        for _ in range(34): d.point((int(r.integers(0,W)),int(r.integers(12,46))),fill=hx("#c9d4ff"))
        ell(im,76,34,6,6,"#f4efd0"); d=ImageDraw.Draw(im)
    else:
        for x,y,w in((38,34,18),(4,41,13),(72,30,16)): d.rectangle((x,y,x+w,y+1),fill=hx("#ffffff")); d.rectangle((x+3,y-1,x+w-5,y),fill=hx("#ffffff")); d.line((x-2,y+2,x+w-4,y+2),fill=hx("#cfe8f0"))
    C=(("#8fbfae","#c5e2cc"),("#5f9f80","#a5d08f"),("#3f7f55","#a8dc78"),("#2f6547",)) if not night else (("#3d4f86","#5f74ad"),("#2f4070","#4a5f95"),("#25355c","#4a6a9a"),("#1f2b4c",))
    hills(im,ridge(W,55,12,6),*C[0]); hills(im,ridge(W,60,9,9),*C[1])
    d=ImageDraw.Draw(im); ys=[round(74-8*(1-np.cos(np.pi*x/(W-1)))/2) for x in range(W)]; j=ridge(W,0,2,4)
    for x in range(W):
        y=ys[x]; d.line((x,y-1+j[x],x,H),fill=hx(C[2][0])); d.point((x,y-1+j[x]),fill=hx(C[2][1]))
        for k,c in enumerate(("#f3d79f","#e3bd82","#e3bd82","#c99b64","#a87a50") if not night else ("#7f86b0","#6a7099","#6a7099","#565b84","#454a70")): d.point((x,y+1+k),fill=hx(c))
        d.line((x,y+9+j[-x],x,H),fill=hx(C[3][0]))
    for _ in range(60): x,y=int(r.integers(0,W)),int(r.integers(76,85)); d.line((x,y,x,y-1),fill=hx("#7fbf62" if not night else "#3d5580"))
    def post(x,w):
        y=ys[x]; d.rectangle((x-1,y-22,x+1,y+1),fill=hx("#8f5a36")); d.line((x-1,y-22,x-1,y+1),fill=hx("#d99a58")); d.line((x+2,y-14,x+2,y+1),fill=hx(INK))
        d.rectangle((x-w,y-26,x+w,y-15),fill=hx(INK)); d.rectangle((x-w+1,y-25,x+w-1,y-16),fill=hx("#e8c48a")); d.line((x-w+1,y-25,x+w-1,y-25),fill=hx("#ffe9b8")); d.line((x-w+1,y-16,x+w-1,y-16),fill=hx("#c99b64")); print(name,"post",x*4,"plate top",(y-25)*4,"path",y*4)
    if not night: post(13,8); post(84,8)
    print("path at",{x:ys[x]*4 for x in(40,50,60)}); fade(im,82); save(im,name,8)
level(); level("level-night",True)
# ---- reward road: the whole phone, walked part in gold
def road():
    W,H=98,212; im=Image.new("RGB",(W,H),hx("#2b4a40")); d=ImageDraw.Draw(im); r=np.random.default_rng(8)
    for y in range(0,H,3): d.rectangle((0,y,W,y+2),fill=mix(hx("#24423e"),hx("#33584a"),((y//3)%7)/9))
    for _ in range(420): x,y=int(r.integers(0,W)),int(r.integers(0,H)); d.line((x,y,x,y-1),fill=hx(["#3f6a52","#5a8a5c","#22403a"][int(r.integers(0,3))]))
    for _ in range(26): d.point((int(r.integers(0,W)),int(r.integers(40,H))),fill=hx(["#ffce51","#f58a8a","#ffffff"][int(r.integers(0,3))]))
    st=[(50+i*19,(12,17)[i%2]) for i in range(8)]; pts=[(34,12)]+st+[(212,14)]
    yy=np.arange(28,H); xx=np.interp(yy,[p[0] for p in pts],[p[1] for p in pts]); xx=np.convolve(np.pad(xx,6,"edge"),np.ones(13)/13,"valid"); now=50+2*19+12
    for y,x in zip(yy,xx):
        x=int(round(x)); on=y<=now; c=("#ffce51","#e0a83c") if on else ("#8c8a78","#6f6f64"); d.line((x-4,y,x+4,y),fill=hx("#1b332f")); d.line((x-3,y,x+3,y),fill=hx(c[0])); d.line((x+2,y,x+3,y),fill=hx(c[1]))
        if y%5==0: d.point((x-1+int(r.integers(0,3)),y),fill=hx(c[1]))
    for i,(y,x) in enumerate(st[:7]):
        own=i<3; ell(im,x,y+1,9,8,"#1b332f"); ell(im,x,y,9,8,"#fff0c2" if own else "#c2c4b4" if i>3 else "#ffce51"); ell(im,x,y,7,6,"#e8c48a" if own else "#94988c" if i>3 else "#fff4cf"); print("stone",x*4,y*4)
    a=np.asarray(im).astype(float)
    for y in range(40): a[y]=a[y]*(.55+.45*(y//3*3)/40)
    Image.fromarray(a.astype("uint8")).resize((W*8,H*8),N).save(O+"reward-road.png")
road()
# ---- field notebook on the camp table (3 pt)
def notebook():
    W,H=130,282; im=Image.new("RGB",(W,H),hx("#5a302e")); planks(im,(0,0,W,H),"#5a302e","#472529","#6b3a30",21,seed=4); a=np.asarray(im).astype(float)
    for y in range(60): a[y]*=.62+.38*(y//3*3)/60
    im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im); y0,y1=57,246
    d.rectangle((3,y0,127,y1+3),fill=hx("#2a1620")); d.rectangle((3,y0-1,126,y1+1),fill=hx("#8a3f3c")); d.line((3,y0-1,126,y0-1),fill=hx("#c26a5a")); d.line((126,y0,126,y1+1),fill=hx("#6a2d33")); d.line((3,y1+1,126,y1+1),fill=hx("#6a2d33"))
    d.rectangle((8,y0+4,123,y1-2),fill=hx("#c9b595")); d.rectangle((7,y0+3,121,y1-4),fill=hx("#f3ead9")); d.line((7,y1-4,121,y1-4),fill=hx("#d9cbb2")); d.line((121,y0+3,121,y1-4),fill=hx("#d9cbb2"))
    for x in range(12,120,9): d.rectangle((x,y0+6,x+3,y0+8),fill=hx("#5a4038")); d.rectangle((x+1,y0-3,x+2,y0+7),fill=hx("#d8dfe8")); d.line((x+2,y0-3,x+2,y0+7),fill=hx("#8d92a8")); d.point((x+1,y0-3),fill=hx("#ffffff"))
    d.rectangle((108,y1-3,113,y1+8),fill=hx("#c95a4c")); d.line((108,y1-3,108,y1+8),fill=hx("#e8806c")); d.polygon([(108,y1+8),(113,y1+8),(111,y1+6)],fill=hx("#5a302e"))
    im.resize((W*6,H*6),N).save(O+"notebook.png")
notebook()
# ---- inside the tent, with a rail or a mirror
def tent(name,mirror=False):
    W,H=98,106; im=Image.new("RGB",(W,H),hx("#2c5878")); cx=49
    for y in range(86):
        w=8+y*.62
        for x in range(W):
            u=abs(x-cx)
            if u<w: c="#4f93ba" if x<cx else "#4486ad"; c=c if (x-cx)%16 else "#3f7fa6"
            else: k=int((u-w)//11); c=(["#3a759b","#336b90"] if x<cx else ["#2f6187","#295777"])[k%2]
            if abs(u-w)<1: c="#1f4560"
            im.putpixel((x,y),hx(c))
    planks(im,(0,86,W,H),"#6b3a30","#4a2a30","#8a4d33",6,seed=5); d=ImageDraw.Draw(im); d.line((0,86,W,86),fill=hx(INK)); d.line((49,0,49,42),fill=hx("#1f4560"))
    d.rectangle((45,42,53,51),fill=hx(INK)); d.rectangle((46,44,52,50),fill=hx("#ffce51")); d.rectangle((48,45,50,49),fill=hx("#fff3b8")); d.rectangle((47,42,51,42),fill=hx("#d99a58"))
    im=glow(im,49,50,58,46,"#ffc45a",(.09,.11,.13)); d=ImageDraw.Draw(im)
    if mirror:
        d.rectangle((6,48,34,93),fill=hx(INK)); d.rectangle((7,49,33,92),fill=hx("#d99a58")); d.line((7,49,33,49),fill=hx("#ffe0a0")); d.rectangle((9,51,31,90),fill=hx("#8f5a36")); d.rectangle((10,52,30,89),fill=hx("#a9dce0"))
        for y in range(52,90):
            for x in range(10,31):
                if (x+y)%24<4 or (x+y)%24==6: im.putpixel((x,y),hx("#cdeff0"))
        d=ImageDraw.Draw(im); d.rectangle((3,92,37,94),fill=hx("#8f5a36")); d.line((3,92,37,92),fill=hx("#d99a58")); d.line((3,95,37,95),fill=hx(INK))
    else:
        for x in(5,34): d.rectangle((x-1,52,x+1,92),fill=hx("#8f5a36")); d.line((x-1,52,x-1,92),fill=hx("#d99a58")); d.line((x+2,52,x+2,92),fill=hx(INK))
        d.rectangle((2,54,37,55),fill=hx("#d99a58")); d.line((2,56,37,56),fill=hx(INK))
        for x in(13,27): d.line((x,56,x,58),fill=hx("#e8eefb"))
    d.rectangle((66,74,95,94),fill=hx(INK)); d.rectangle((67,75,94,81),fill=hx("#a86c40")); d.line((67,75,94,75),fill=hx("#dba066")); planks(im,(67,83,94,93),"#8a5636","#6b3f30","#9c6640",5,seed=6); d=ImageDraw.Draw(im)
    for x in(70,89): d.rectangle((x,75,x+2,93),fill=hx("#ffce51")); d.line((x+2,75,x+2,93),fill=hx("#b9852c"))
    d.rectangle((79,80,82,85),fill=hx("#ffce51")); d.rectangle((80,82,81,83),fill=hx(INK))
    ell(im,50,98,26,5,"#3b2130"); ell(im,50,97,25,5,"#9c3f45"); ell(im,50,97,21,3,"#c95a4c"); ell(im,50,97,10,2,"#4a2230"); a=np.asarray(im).astype(float)
    for y in range(39): a[y]*=.62+.38*(y//3*3)/39
    im=Image.fromarray(a.astype("uint8")); fade(im,102); save(im,name,8)
tent("tent"); tent("tent-mirror",True)
# ---- the open chest, and the honors shelf
def chest():
    W,H=98,82; im=Image.new("RGB",(W,H),hx("#2c5878")); d=ImageDraw.Draw(im)
    for x in range(W): d.line((x,0,x,58),fill=hx(("#2f6187","#295777")[(x//12)%2])); 
    for x in range(0,W,12): d.line((x,0,x,58),fill=hx("#1f4560"))
    im=glow(im,49,48,56,36,"#ffc45a",(.10,.14,.20)); planks(im,(0,58,W,H),"#6b3a30","#4a2a30","#8a4d33",6,seed=5); d=ImageDraw.Draw(im); d.line((0,58,W,58),fill=hx(INK))
    # lid, thrown back
    d.rectangle((9,36,88,48),fill=hx(INK)); planks(im,(10,37,87,47),"#7a4a30","#5a3428","#8a5636",5,seed=2); d=ImageDraw.Draw(im); d.line((10,37,87,37),fill=hx("#dba066"))
    d.rectangle((10,48,87,58),fill=hx("#2a1620")); d.rectangle((12,49,85,58),fill=hx("#4a2230"))
    d.rectangle((7,57,90,76),fill=hx(INK)); d.rectangle((8,58,89,60),fill=hx("#dba066")); planks(im,(8,61,89,75),"#8a5636","#6b3f30","#9c6640",5,seed=6); d=ImageDraw.Draw(im)
    for x in(14,80): d.rectangle((x,58,x+3,75),fill=hx("#ffce51")); d.line((x+3,58,x+3,75),fill=hx("#b9852c")); d.rectangle((x,37,x+3,47),fill=hx("#ffce51")); d.line((x+3,37,x+3,47),fill=hx("#b9852c"))
    d.rectangle((45,58,52,66),fill=hx("#ffce51")); d.line((45,58,52,58),fill=hx("#fff0a8")); d.rectangle((48,61,49,64),fill=hx(INK)); fade(im,78); save(im,"chest",8)
chest()
def shelf():
    W,H=98,82; im=Image.new("RGB",(W,H),hx("#5a302e")); planks(im,(0,0,W,H),"#5a302e","#4a2a30","#6b3a30",9,vert=True,seed=2); a=np.asarray(im).astype(float); 
    for y in range(48): a[y]*=.66+.34*(y//3*3)/48
    im=glow(Image.fromarray(a.astype("uint8")),49,56,56,26,"#ffc45a",(.08,.10,.12)); d=ImageDraw.Draw(im)
    d.rectangle((2,68,95,72),fill=hx(INK)); d.rectangle((2,68,95,71),fill=hx("#8f5a36")); d.line((2,68,95,68),fill=hx("#e8b47a"))
    for x in(12,82): d.polygon([(x,73),(x+4,73),(x,77)],fill=hx("#4a2a30"))
    for x in(15,38,61,84): ell(im,x,67,8,0,"#33181c")
    fade(im,78); save(im,"honors-shelf",8)
shelf()
def cabinet(name,have):
    W,H=98,112; im=Image.new("RGB",(W,H),hx("#5a302e")); planks(im,(0,0,W,H),"#5a302e","#4a2a30","#6b3a30",9,vert=True,seed=2); a=np.asarray(im).astype(float); a[:36]*=.72; im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im); y0=40
    d.rectangle((1,y0-3,96,y0+67),fill=hx(INK)); d.rectangle((2,y0-2,95,y0+66),fill=hx("#a86c40")); d.line((2,y0-2,95,y0-2),fill=hx("#dba066")); d.rectangle((5,y0+1,92,y0+63),fill=hx("#3b2130"))
    for i in range(3):
        yy=y0+1+i*21
        for y in range(yy,yy+18): d.line((5,y,92,y),fill=mix(hx("#2e1a2b"),hx("#5a3440"),(y-yy)//3*3/18))
        d.rectangle((5,yy+18,92,yy+20),fill=hx("#8f5a36")); d.line((5,yy+18,92,yy+18),fill=hx("#d99a58")); d.line((5,yy+20,92,yy+20),fill=hx("#4a2a30"))
        for x in(27,49,71): d.line((x,yy,x,yy+17),fill=hx("#4a2a30"))
    fade(im,108)
    for i,n in enumerate(ORDER):
        t=Image.open(O+f"{'trophy' if i<have else 'shadow'}-{n}.png"); t=t.resize((20,17),N); im.paste(t,(6+22*(i%4),y0+2+21*(i//4)),t)
    save(im,name,8)
def meadow():
    W,H=78,84; im=sky(W,H,[(0,"#2c5f78"),(.3,"#5fb0a8"),(.55,"#ffe0b0"),(1,"#ffe0b0")]); r=np.random.default_rng(6); ell(im,60,36,8,8,"#fff0c8"); ell(im,60,36,6,6,"#fffbe8"); d=ImageDraw.Draw(im)
    for x,y,w in((6,28,14),(34,24,18),(-4,38,12)): d.rectangle((x,y,x+w,y+1),fill=hx("#fff6e6")); d.rectangle((x+3,y-1,x+w-5,y),fill=hx("#ffffff"))
    for i,c in enumerate(("#f08a7a","#f7b267","#ffe28a","#8fd8a0","#7fb8e8","#b79af0")):
        for y in range(60):
            for x in range(W):
                if 33-i<=((x-26)**2+(y-60)**2)**.5<34-i: im.putpixel((x,y),mix(im.getpixel((x,y)),hx(c),.62))
    hills(im,ridge(W,50,12,5),"#6fa98f","#a8d3a8"); hills(im,ridge(W,56,8,8),"#4f8f6f","#8cc06a"); d=ImageDraw.Draw(im)
    d.rectangle((55,42,76,64),fill=hx(INK)); planks(im,(56,43,75,64),"#b5483f","#8a3440","#cf6250",4,vert=True,seed=2); d=ImageDraw.Draw(im); d.rectangle((60,49,71,64),fill=hx("#3b2130")); d.rectangle((60,48,71,49),fill=hx("#fff0c2"))
    for i in range(9): d.line((52+i,42-i,79-i,42-i),fill=hx("#5b4a72")); d.point((52+i,42-i),fill=hx("#9b8abf"))
    d.rectangle((62,58,69,64),fill=hx("#ffce51")); d.line((62,58,69,58),fill=hx("#fff0a8")); d.line((63,61,68,61),fill=hx("#c99a3a"))
    hills(im,ridge(W,64,3,11),"#4a9a5a","#a8dc78"); hills(im,ridge(W,72,3,12),"#357a4c"); hills(im,ridge(W,78,2,13),"#275c42"); d=ImageDraw.Draw(im)
    for x in range(1,54,10): d.rectangle((x,55,x+2,67),fill=hx("#fff0d8")); d.line((x+2,56,x+2,67),fill=hx("#c9ab8a"))
    for y in(58,62): d.line((0,y,53,y),fill=hx("#fff0d8")); d.line((0,y+1,53,y+1),fill=hx("#c9ab8a"))
    for _ in range(90): x,y=int(r.integers(0,W)),int(r.integers(66,81)); d.line((x,y,x,y-int(r.integers(0,2))),fill=hx(["#8cc06a","#a8dc78","#2f6d48"][int(r.integers(0,3))]))
    for _ in range(16): d.point((int(r.integers(0,W)),int(r.integers(66,79))),fill=hx(["#ffce51","#ffffff","#f58a8a","#bca8ff"][int(r.integers(0,4))]))
    ell(im,37,77,12,2,"#1f4d3a"); fade(im,81,"#17352f",2); im.resize((W*10,H*10),N).save(O+"meadow.png")
meadow()
# ---- cabinet trophies: existing art where it exists, four small new pieces, and a silhouette for each
def new15(draw):
    im=Image.new("RGBA",(15,15),(0,0,0,0)); draw(ImageDraw.Draw(im)); return im
K=hx(INK)+(255,)
def watch(d):
    d.rectangle((6,0,8,1),fill=K); d.rectangle((6,1,8,2),fill=hx("#ffce51")); d.ellipse((2,3,12,13),fill=K); d.ellipse((3,4,11,12),fill=hx("#ffce51")); d.ellipse((4,5,10,11),fill=hx("#f5efe0")); d.line((7,8,7,6),fill=K); d.line((7,8,9,8),fill=hx("#d9503f")); d.rectangle((11,2,12,3),fill=K); d.line((4,12,10,12),fill=hx("#b9852c"))
def wheel(d):
    d.ellipse((1,1,13,13),fill=K); d.ellipse((2,2,12,12),fill=hx("#5d6b8f")); d.ellipse((3,3,11,11),fill=K); d.ellipse((4,4,10,10),fill=hx("#2b3352"))
    for a in((7,3,7,11),(3,7,11,7),(4,4,10,10),(4,10,10,4)): d.line(a,fill=hx("#b8c9dd"))
    d.rectangle((6,6,8,8),fill=hx("#ffce51")); d.line((3,3,5,2),fill=hx("#8fa3cc"))
def stone(d):
    d.rectangle((2,2,12,14),fill=K); d.rectangle((3,1,11,1),fill=K); d.rectangle((3,2,11,13),fill=hx("#aeb8c9")); d.rectangle((10,3,11,13),fill=hx("#7f8aa0")); d.line((3,2,10,2),fill=hx("#dfe6f0")); d.line((5,5,5,10),fill=hx("#33191f")); d.rectangle((7,5,9,10),outline=hx("#33191f")); d.line((3,13,11,13),fill=hx("#4f8a55")); d.point((4,12),fill=hx("#6fb06a")); d.point((10,12),fill=hx("#6fb06a"))
def scroll(d):
    d.rectangle((1,2,13,12),fill=K); d.rectangle((3,3,11,11),fill=hx("#f3ead9")); d.rectangle((2,3,3,11),fill=hx("#c9a868")); d.rectangle((11,3,12,11),fill=hx("#c9a868")); d.line((2,3,2,11),fill=hx("#ecd79c"))
    for x,y in((5,9),(6,8),(6,7),(7,6),(8,6)): d.point((x,y),fill=hx("#2f6bb0"))
    d.point((9,5),fill=hx("#d9503f")); d.point((10,4),fill=hx("#d9503f")); d.point((8,4),fill=hx("#d9503f")); d.point((5,5),fill=hx("#4f8a55")); d.point((9,9),fill=hx("#4f8a55"))
SRC={"steps":spr("assets/goals/icon-shoe.png",12),"regular":spr("assets/goals/icon-calendar.png",12),"loop":spr("assets/goals/icon-loop.png",12),"ten-km":new15(stone),"run":new15(watch),"ride":new15(wheel),"level-5":spr("assets/goals/icon-xp.png",12),"level-10":spr("assets/cosmetics/outfit-ranger-coat.png",12),"veteran":spr("m10-1/art/expedition.png",12),"trailblazer":spr("assets/goals/icon-compass.png",12),"cartographer":new15(scroll),"hundred-km":spr("assets/cosmetics/pack-bedroll.png",12)}
for n,s in SRC.items():
    b=s.getbbox(); s=s.crop(b); c=Image.new("RGBA",(20,17),(0,0,0,0)); c.paste(s,((20-s.width)//2,17-s.height),s)
    c.resize((160,136),N).save(O+f"trophy-{n}.png"); a=np.asarray(c).copy(); m=a[...,3]>0; a[m]=(*hx("#6b4a58"),255); e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1)); a[e]=(*hx("#4d3142"),255); Image.fromarray(a).resize((160,136),N).save(O+f"shadow-{n}.png")
ORDER=("steps","regular","loop","ten-km","run","ride","level-5","level-10","veteran","trailblazer","cartographer","hundred-km")
cabinet("cabinet",8); cabinet("cabinet-empty",0)
for n in CAMPS: spr(f"backdrops/art/{n}.png",1).convert("RGB").crop((20,8,130,72)).resize((440,256),N).save(O+f"view-{n}.png")
