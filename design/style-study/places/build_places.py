# "Every tab is a place" study art. Existing Wayborn sprites + simple placeholder scenery drawn here.
# Usage: python3 build_places.py <design dir>
import sys, json, numpy as np
from PIL import Image, ImageDraw
D=sys.argv[1].rstrip("/")+"/"; O=D+"style-study/places/art/"; N=Image.NEAREST
rng=np.random.default_rng(11)
def hx(s): s=s.lstrip("#"); return tuple(int(s[i:i+2],16) for i in(0,2,4))
def spr(p,k): im=Image.open(p if p.startswith("/") else D+p).convert("RGBA"); return im.resize((im.width//k,im.height//k),N) if k>1 else im
def mix(a,b,t): return tuple(int(round(x+(y-x)*t)) for x,y in zip(a,b))
def sky(w,h,stops,step=3):
    im=Image.new("RGB",(w,h)); d=ImageDraw.Draw(im)
    for y in range(0,h,step):
        t=y/h
        for (t0,c0),(t1,c1) in zip(stops,stops[1:]):
            if t0<=t<=t1: d.rectangle((0,y,w,y+step-1),fill=mix(hx(c0),hx(c1),(t-t0)/(t1-t0))); break
    return im
def ridge(w,base,amp,seed,rough=.55):
    r=np.random.default_rng(seed); a=np.zeros(w); n=2; am=1
    while n<w: a+=np.interp(np.arange(w),np.linspace(0,w-1,n+1),r.random(n+1)-.5)*am; am*=rough; n*=2
    return (base+a*amp).round().astype(int)
def hills(im,ys,c,rim=None):
    d=ImageDraw.Draw(im)
    for x,y in enumerate(ys):
        d.line((x,y,x,im.height),fill=hx(c))
        if rim: d.point((x,y),fill=hx(rim))
def pine(im,cx,top,bot,half,c,hi,seed=0):
    r=np.random.default_rng(seed+cx); d=ImageDraw.Draw(im); H=bot-top; tier=max(5,H//7)
    for y in range(top,bot):
        k=(y-top)%tier/tier; w=half*((y-top)/H)*(.55+.45*k)+r.random()*1.2
        d.line((round(cx-w),y,round(cx+w),y),fill=hx(c))
        if hi and k>.6 and w>1.5:
            x=round(cx-w+r.random()*w*.8); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(hi))
def bushes(im,y0,cols,seed,h=9,flowers=()):
    """leafy foreground band: overlapping clumps, light on top"""
    r=np.random.default_rng(seed); w=im.width; px=im.load()
    for row,(c,hi) in enumerate(cols):
        ys=y0+row*4
        tops=ridge(w,ys,h*.9,seed+row,.75)
        for x in range(w):
            for y in range(max(0,tops[x]),im.height): px[x,y]=hx(c)
        for _ in range(w):
            x=int(r.integers(0,w-2)); y=int(tops[x]+r.integers(0,7))
            if y<im.height-1:
                px[x,y]=hx(hi)
                if r.random()<.5: px[x+1,y]=hx(hi)
                if r.random()<.35 : px[x+1,min(y+1,im.height-1)]=hx(hi)
    for c in flowers:
        for _ in range(5):
            x=int(r.integers(2,w-2)); y=int(r.integers(y0+2,im.height-2)); px[x,y]=hx(c)
def ell(im,cx,cy,rx,ry,c): ImageDraw.Draw(im).ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=hx(c))
def glow(im,cx,cy,rx,ry,c,levels=(.10,.12,.16)):
    a=np.asarray(im).astype(float); y,x=np.mgrid[0:im.height,0:im.width]; d=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2)
    for i,l in enumerate(levels):
        e=1-i/len(levels); m=(d<e-.07)|((d<e)&((x+y)%2==0)); a[m]=a[m]*(1-l)+np.array(hx(c))*l
    return Image.fromarray(a.round().astype("uint8"))
def planks(im,box,c,dark,light,step=6,vert=False,seed=1):
    r=np.random.default_rng(seed); d=ImageDraw.Draw(im); x0,y0,x1,y1=box; d.rectangle(box,fill=hx(c))
    for i in range((y0 if not vert else x0),(y1 if not vert else x1)+1,step):
        if vert: d.line((i,y0,i,y1),fill=hx(dark)); d.line((i+1,y0,i+1,y1),fill=hx(light)) if i+1<=x1 else None
        else: d.line((x0,i,x1,i),fill=hx(dark)); d.line((x0,i+1,x1,i+1),fill=hx(light)) if i+1<=y1 else None
    for _ in range((x1-x0)*(y1-y0)//90):
        x=int(r.integers(x0,x1-4)); y=int(r.integers(y0,y1)); L=int(r.integers(2,6))
        if vert: d.line((x,y,x,min(y1,y+L)),fill=hx(dark))
        else: d.line((x,y,min(x1,x+L),y),fill=hx(dark))
def box(im,b,c,line): d=ImageDraw.Draw(im); d.rectangle(b,fill=hx(c),outline=hx(line))
def save(im,name,k): im.resize((im.width*k,im.height*k),N).save(O+name+".png")
INK="#17131f"
LAY={}
def put(scene,*items): LAY[scene]=items

# ------------------------------------------------ 1 CAMP (4 pt pixels, 98 x 118)
def camp(name="camp",back="harvest",cx=2,skytop="#28587f",G=("#8a4d33","#d98a45","#b06a3c"),L=("#7c4431","#6b3a30","#5a302e","#4a2a30"),S=("#a8653c","#d98a45","#5a302e"),TN=("#3f7fa6","#9fd4e8","#2f6187","#4f93ba"),end="#33202e",shade=0,pet=True):
    W,H=98,118; b=spr(f"backdrops/art/{back}.png",1).convert("RGB"); off=17
    im=Image.new("RGB",(W,H)); d=ImageDraw.Draw(im); top=b.getpixel((60,0))
    for y in range(off): d.line((0,y,W,y),fill=mix(hx(skytop),top,(y//3*3)/off))
    im.paste(b.crop((cx,0,cx+W,100)),(0,off))
    if back=="bloom":
        for y in range(off): im.paste(im.crop((0,2*off-1-y,W,2*off-y)),(0,y))
    if shade:
        a=np.asarray(im).astype(float)
        for y in range(0,36): a[y]=a[y]*(1-shade*(1-(y//3*3)/36))
        im=Image.fromarray(a.astype("uint8"))
    d=ImageDraw.Draw(im)
    # clearing
    g=ridge(W,85,5,3)
    for x in range(W):
        d.line((x,g[x],x,H),fill=hx(G[0])); d.point((x,g[x]),fill=hx(G[1])); d.point((x,g[x]+1),fill=hx(G[2]))
    r=np.random.default_rng(5)
    for y0,c in zip((91,99,107,113),L):
        yy=ridge(W,y0,4,y0)
        for x in range(W): d.line((x,yy[x],x,H),fill=hx(c))
    for _ in range(70):
        x,y=int(r.integers(0,W-3)),int(r.integers(88,115)); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(S[int(r.integers(0,3))]))
    # tent
    ax,ay,bl,br,by=73,50,48,101,96
    d.polygon([(ax,ay),(bl,by),(br,by)],fill=hx(TN[0]))
    for y in range(ay,by):
        t=(y-ay)/(by-ay); xl=round(ax-(ax-bl)*t); xr=round(ax+(br-ax)*t)
        d.line((xl,y,xl+1,y),fill=hx(TN[1])); d.line((round(ax+(xr-ax)*.55),y,xr,y),fill=hx(TN[2])); d.point((xl-1,y),fill=hx(INK)); d.point((xr+1,y),fill=hx(INK))
        if (y-ay)%9<3 : d.line((xl+2,y,round(ax-(ax-xl)*.42),y),fill=hx(TN[3]))
        w=(y-ay-9)*.36
        if w>0: d.line((round(ax-w),y,round(ax+w),y),fill=hx("#2a1b33")); d.point((round(ax-w)-1,y),fill=hx("#ffce51")); d.point((round(ax+w)+1,y),fill=hx("#d99a35"))
        w2=(y-ay-22)*.30
        if w2>0: d.line((round(ax-w2),y,round(ax+w2),y),fill=hx("#5c3340"))
    d.line((bl-1,by,br,by),fill=hx(INK)); d.line((ax,ay-6,ax,ay),fill=hx(INK)); d.polygon([(ax+1,ay-6),(ax+7,ay-4),(ax+1,ay-2)],fill=hx("#ffce51"))
    # lantern inside
    d.line((ax,62,ax,65),fill=hx(INK)); box(im,(ax-2,65,ax+2,70),"#ffe79a","#17131f")
    im=glow(im,ax,70,15,20,"#ffc45a",(.10,.12,.14)); d=ImageDraw.Draw(im)
    # trophy shelf
    d.rectangle((3,64,5,97),fill=hx("#4a2a30")); d.rectangle((31,64,33,97),fill=hx("#4a2a30"))
    for y in(79,96): d.rectangle((1,y,35,y+2),fill=hx("#8f5a36")); d.line((1,y,35,y),fill=hx("#d99a58")); d.line((1,y+3,35,y+3),fill=hx(INK))
    d.rectangle((1,62,35,64),fill=hx("#8f5a36")); d.line((1,62,35,62),fill=hx("#d99a58")); d.line((1,65,35,65),fill=hx(INK))
    # rug + shadows
    ell(im,57,109,34,6,"#3b2130"); ell(im,57,108,33,6,"#9c3f45"); ell(im,57,108,29,4,"#c95a4c"); ell(im,57,108,24,3,"#9c3f45")
    d=ImageDraw.Draw(im); 
    ell(im,48,108,9,2,"#4a2230"); pet and ell(im,74,107,11,2,"#4a2230")
    d=ImageDraw.Draw(im)
    for i,y in enumerate(range(112,H,2)): 
        for x in range(W):
            if (x+y//2)%2==0 or i>1: im.putpixel((x,y),hx(end)); im.putpixel((x,min(H-1,y+1)),hx(end))
    save(im,name,8)
camp()

# ------------------------------------------------ 2 NOTICE BOARD (3 pt, 130 x 282 = whole phone)
def board():
    W,H=130,282
    im=sky(W,H,[(0,"#24638f"),(.12,"#3f86b8"),(.24,"#8fc4d8"),(.34,"#ffe3b0"),(1,"#ffe3b0")]); d=ImageDraw.Draw(im)
    for x,y,w in((44,24,20),(76,33,22),(-6,8,18)):
        d.rectangle((x,y,x+w,y+1),fill=hx("#eaf4f5")); d.rectangle((x+4,y-2,x+w-7,y),fill=hx("#ffffff")); d.line((x-3,y+2,x+w-5,y+2),fill=hx("#bfe0ea"))
    hills(im,ridge(W,60,14,4),"#7fae8f"); hills(im,ridge(W,70,10,9),"#5f9676")
    def house(x,y,w,h,wall,shade,roof,rl):
        d.rectangle((x,y,x+w,y+h),fill=hx(wall)); d.rectangle((x+w-3,y,x+w,y+h),fill=hx(shade))
        rh=w//2+1
        for i in range(rh): d.line((x-2+i,y-i,x+w+2-i,y-i),fill=hx(roof)); d.point((x-2+i,y-i),fill=hx(rl)); d.point((x-1+i,y-i),fill=hx(rl))
        for wx in(x+3,x+w-7): d.rectangle((wx,y+4,wx+3,y+8),fill=hx("#5a3a3a")); d.rectangle((wx+1,y+5,wx+2,y+7),fill=hx("#ffe08a"))
    house(-4,60,19,40,"#f0d9b0","#cfa97c","#b5483f","#e07a5a"); house(17,66,15,30,"#e4c49a","#bd9168","#5b6f9a","#8aa2cc")
    house(96,64,16,34,"#f0d9b0","#cfa97c","#4f7f6a","#7fb494"); house(113,57,20,40,"#e9cda4","#c49a70","#b5483f","#e07a5a")
    hills(im,ridge(W,86,4,6),"#4f8a55","#8cc06a")
    # ground
    hills(im,ridge(W,232,4,12),"#3f7347","#8cc06a"); hills(im,ridge(W,240,5,13),"#315c3e"); hills(im,ridge(W,252,5,14),"#234636")
    r=np.random.default_rng(3)
    for _ in range(170):
        x,y=int(r.integers(0,W-2)),int(r.integers(234,278)); d.line((x,y,x,y-int(r.integers(0,3))),fill=hx(["#5f9d58","#8cc06a","#2b5439"][int(r.integers(0,3))]))
    for _ in range(16): 
        x,y=int(r.integers(0,W)),int(r.integers(236,250)); d.point((x,y),fill=hx(["#ffce51","#ffffff","#f58a8a"][int(r.integers(0,3))]))
    # posts
    for x in(6,117):
        ell(im,x+3,237,8,2,"#234636"); d=ImageDraw.Draw(im)
        d.rectangle((x-1,64,x+7,237),fill=hx(INK)); d.rectangle((x,64,x+6,236),fill=hx("#7a4a30")); d.rectangle((x,64,x+1,236),fill=hx("#b57a48")); d.rectangle((x+5,64,x+6,236),fill=hx("#54303a"))
    # board
    d.rectangle((1,72,128,227),fill=hx(INK)); planks(im,(2,73,127,226),"#8a5636","#6b3f30","#9c6640",13,seed=8); d=ImageDraw.Draw(im)
    for b in((2,73,127,76),(2,223,127,226),(2,73,5,226),(124,73,127,226)): d.rectangle(b,fill=hx("#a86c40"))
    d.line((2,73,127,73),fill=hx("#dba066")); d.line((2,73,2,226),fill=hx("#dba066")); d.line((6,77,123,77),fill=hx("#54303a")); d.line((6,78,123,78),fill=hx("#6b3f30")); d.line((6,77,6,222),fill=hx("#54303a"))
    # shingled roof over the board
    for i in range(16):
        y=56+i; e=max(0,15-i); L=-2+e; R=W+1-e; d.line((L,y,R,y),fill=hx("#b5483f"))
        if i%5==0: d.line((L,y,R,y),fill=hx("#e07a5a"))
        if i%5==4: d.line((L,y,R,y),fill=hx("#8a3440"))
        for x in range(L+(i//5%2)*4,R,8):
            if i%5: d.point((x,y),fill=hx("#8a3440"))
    d.line((13,55,116,55),fill=hx(INK)); d.line((0,72,130,72),fill=hx(INK))
    save(im,"board",6)
    # paper notes, 3 pt pixels. sizes in px
    def note(name,w,h,c,shade,edge,curl=True,pin="#e2574c",seed=1,rib=None):
        r=np.random.default_rng(seed); n=Image.new("RGBA",(w+2,h+5),(0,0,0,0)); d=ImageDraw.Draw(n); y0=3
        d.rectangle((2,y0+2,w+1,y0+h+1),fill=(40,18,22,120))
        d.rectangle((0,y0,w-1,y0+h-1),fill=hx(c)+(255,)); d.line((0,y0+h-1,w-1,y0+h-1),fill=hx(edge)+(255,)); d.line((w-1,y0,w-1,y0+h-1),fill=hx(shade)+(255,)); d.line((0,y0+h-2,w-2,y0+h-2),fill=hx(shade)+(255,))
        for x in range(0,w,1):
            if r.random()<.10: n.putpixel((x,y0),(0,0,0,0))
            if r.random()<.10: n.putpixel((x,y0+h-1),(40,18,22,120))
        if curl:
            for i in range(5):
                for j in range(5-i): n.putpixel((w-1-j,y0+h-1-i),(0,0,0,0) if i+j<4 else hx(edge)+(255,))
        if rib: d.rectangle((0,y0+3,w-1,y0+4),fill=hx(rib)+(255,))
        if pin:
            m=w//2; p=hx(pin); d.rectangle((m-2,0,m+1,3),fill=p+(255,)); d.point((m-1,1),fill=(255,220,210,255)); d.line((m-2,4,m+1,4),fill=mix(p,(20,10,20),.5)+(255,)); d.point((m+2,5),fill=hx(shade)+(255,))
        n.resize((n.width*6,n.height*6),N).save(O+name+".png"); return n.size
    S={}
    S["note-ready"]=note("note-ready",112,37,"#fff4cf","#ecd79c","#c9a868",pin=None,seed=2)
    S["note-a"]=note("note-a",55,41,"#fbe9c6","#e3c896","#bd9a68",pin="#e2574c",seed=3)
    S["note-b"]=note("note-b",55,41,"#d9ecdf","#b4d0bf","#86a896",pin="#4d8fd6",seed=4)
    S["note-c"]=note("note-c",55,41,"#fbdcc6","#e6b99c","#bf8a70",pin="#4aa56c",seed=5)
    S["note-d"]=note("note-d",55,41,"#e6def5","#c4b6de","#9584b5",pin="#ffce51",seed=6)
    p=Image.new("RGBA",(8,8),(0,0,0,0)); d=ImageDraw.Draw(p); d.rectangle((1,0,5,4),fill=hx("#ffce51")); d.point((2,1),fill=(255,255,255)); d.rectangle((1,4,5,4),fill=hx("#b9852c")); d.line((3,5,3,7),fill=hx("#d8dfe8")); p.resize((48,48),N).save(O+"pin.png")
    print(S)
board()

# ------------------------------------------------ 3 CAMPFIRE (3 pt, 130 x 172)
def fire(name="campfire",lit=True,logs=((8,42,150),(90,122,151)),shadows=(37,97)):
    W,H=130,172
    im=sky(W,H,[(0,"#0b0d1f"),(.45,"#1a1a3a"),(.75,"#3a2a52"),(1,"#3a2a52")]); d=ImageDraw.Draw(im); r=np.random.default_rng(21)
    for _ in range(75):
        x,y=int(r.integers(1,W-1)),int(r.integers(2,112)); y=y if y<5 or y>37 else y+36; d.point((x,y),fill=hx(["#4d4f7a","#6f74a6","#a9b0dc"][int(r.integers(0,3))]))
    hills(im,ridge(W,122,20,31),"#2b2348"); hills(im,ridge(W,132,12,33),"#1f1b3a")
    for i,(x,t,h) in enumerate(((6,84,10),(17,102,8),(27,112,6),(124,80,11),(113,99,8),(103,111,6))): pine(im,x,t,150,h,"#14142b","#2a2a4d" if x<60 else "#33284a",i)
    hills(im,ridge(W,146,3,35),"#2a1f33","#4a3040"); d=ImageDraw.Draw(im)
    if lit: im=glow(im,66,152,62,30,"#ff8a3d",(.10,.13,.18)); im=glow(im,66,146,30,34,"#ffb347",(.06,.09,.12))
    d=ImageDraw.Draw(im)
    for _ in range(60):
        x,y=int(r.integers(10,120)),int(r.integers(150,166)); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(["#7d4a3d","#a8623f","#3a2433"][int(r.integers(0,3))]))
    # logs to sit by
    def log(x0,x1,y):
        d.rectangle((x0,y,x1,y+5),fill=hx("#5c3630")); d.line((x0,y,x1,y),fill=hx("#c27a48")); d.line((x0,y+1,x1,y+1),fill=hx("#8f5640")); d.line((x0,y+6,x1,y+6),fill=hx(INK))
        d.rectangle((x1-3,y,x1,y+5),fill=hx("#d9a066")); d.rectangle((x1-2,y+2,x1-1,y+3),fill=hx("#8f5640"))
        for x in range(x0+3,x1-4,7): d.line((x,y+3,x+3,y+3),fill=hx("#432633"))
    for q in logs: log(*q)
    for q in shadows: ell(im,q,163,9,2,"#2a1826" if lit else "#120d1a")
    d=ImageDraw.Draw(im)
    # fire: stones, crossed logs, flame
    for i,x in enumerate(range(54,80,5)): d.rectangle((x,157+(i in(0,5))*-1,x+3,159),fill=hx("#6f6a80")); d.line((x,157,x+2,157),fill=hx("#a8a0b4")); d.line((x,160,x+3,160),fill=hx(INK))
    for i in range(18): d.line((58+i,156-i//5,58+i,157-i//5),fill=hx("#6b3d30")); d.line((76-i,156-i//5,76-i,157-i//5),fill=hx("#8f5640"))
    yy=np.arange(26)
    def flame(cx,base,h,w,c,seed):
        q=np.random.default_rng(seed)
        for i in range(h):
            t=i/h; ww=w*(1-t)**.8*(.75+.5*np.sin(t*3.1+.4)); s=np.sin(t*6+seed)*1.8*t
            a,b=round(cx-ww+s),round(cx+ww+s); d.line((a,base-i,b,base-i),fill=hx(c))
        for _ in range(3): x=cx+int(q.integers(-w,w+1)); y=base-h-int(q.integers(0,5)); d.point((x,y),fill=hx(c))
    if lit: flame(67,155,27,8,"#e2513a",1); flame(67,155,22,6,"#ff8a3d",1); flame(67,155,15,4,"#ffce51",1); flame(67,155,8,2,"#fff3b8",1)
    if not lit:
        for x,y in((64,146),(65,142),(64,138),(66,134)): d.point((x,y),fill=hx("#6f6a80"))
    for x,y in () if not lit else ((60,121),(73,116),(69,108),(63,102),(77,126),(56,130)): d.point((x,y),fill=hx("#ffb347"))
    for i,y in enumerate(range(165,H)):
        for x in range(W):
            if i>3 or (x+y)%2==0: im.putpixel((x,y),hx("#1a1422"))
    save(im,name,6)
    if name!="campfire": return
    # the walk as a constellation: transparent layers
    P=[(20,58),(27,47),(38,43),(47,34),(60,31),(72,35),(82,29),(95,33),(104,43),(109,55),(101,64),(90,67),(80,75),(67,79),(54,75),(43,72),(31,68),(20,58)]
    full=[]
    for (x0,y0),(x1,y1) in zip(P,P[1:]):
        n=max(abs(x1-x0),abs(y1-y0)); full+=[(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n)) for i in range(n)]
    cut=round(len(full)*.68); lay=Image.new("RGBA",(W,90),(0,0,0,0)); q=lay.load()
    for i,(x,y) in enumerate(full):
        if i<cut:
            q[x,y]=hx("#ffce51")+(255,)
            if q[x,y+1][3]==0: q[x,y+1]=hx("#a86f35")+(160,)
        elif i%4<2: q[x,y]=hx("#8d92c4")+(255,)
    def star(x,y,c,big):
        q[x,y]=(255,255,255,255)
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): q[x+dx,y+dy]=hx(c)+(255,)
        if big:
            for dx,dy in((2,0),(-2,0),(0,2),(0,-2)): q[x+dx,y+dy]=hx(c)+(150,)
    for i,(x,y) in enumerate(P[:-1]):
        done=full.index((x,y))<cut if (x,y) in full else False
        star(x,y,"#ffce51" if done else "#8d92c4",done and i%2==0)
    hx0,hy0=full[cut]; d=ImageDraw.Draw(lay); d.rectangle((hx0-3,hy0-3,hx0+3,hy0+3),fill=hx("#ffce51")+(90,)); d.rectangle((hx0-2,hy0-2,hx0+2,hy0+2),fill=hx("#fff3b8")+(255,)); d.rectangle((hx0-1,hy0-1,hx0+1,hy0+1),fill=(255,255,255,255))
    lay.resize((W*6,90*6),N).save(O+"route.png"); print("route head",hx0*3,hy0*3)
fire()

# ------------------------------------------------ 4 GUILD HALL (3 pt, 130 x 160)
def hall():
    W,H=130,160; im=Image.new("RGB",(W,H),hx("#4a2f3a")); d=ImageDraw.Draw(im); r=np.random.default_rng(9)
    # stone wall
    for row,y in enumerate(range(0,116,7)):
        for x in range(-6+(row%2)*7,W,14):
            c=["#543641","#4e323d","#5b3b45","#472d38"][int(r.integers(0,4))]; d.rectangle((x,y,x+12,y+5),fill=hx(c)); d.line((x,y,x+12,y),fill=hx("#6b4750"))
    # roof beams
    d.rectangle((0,0,W,3),fill=hx("#2a1a22"))
    for x in(0,31,94,125): d.rectangle((x,0,x+4,116),fill=hx("#6b3f30")); d.line((x,0,x,116),fill=hx("#a86c40")); d.line((x+4,0,x+4,116),fill=hx("#3b2230"))
    a=np.asarray(im).astype(float); a[:33]*=.62; im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im); d.rectangle((0,33,W,36),fill=hx("#7a4a34")); d.line((0,33,W,33),fill=hx("#b57a48")); d.line((0,37,W,37),fill=hx("#2a1a22"))
    # the land the guild holds, hung as a wall map
    t=Image.open(D+"assets/guilds/terr-heron.png").convert("RGB"); k=4
    t=t.resize((t.width//k,t.height//k),N); cw,ch=56,42; x0=(t.width-cw)//2; y0=max(0,(t.height-ch)//2); t=t.crop((x0,y0,x0+cw,y0+ch))
    # floor
    planks(im,(0,116,W,H),"#6b4034","#4d2c2e","#85523c",7,seed=4); d=ImageDraw.Draw(im); d.line((0,116,W,116),fill=hx(INK)); d.rectangle((0,112,W,115),fill=hx("#7a4a34")); d.line((0,112,W,112),fill=hx("#b57a48"))
    # carpet
    for y in range(117,H):
        w=34+(y-117)*.75; d.line((65-w,y,65+w,y),fill=hx("#2f5fa8")); 
        for s in(-1,1): d.line((65+s*(w-3)-1,y,65+s*(w-3)+1,y),fill=hx("#ffce51"))
        if y%4==0: d.line((65-w+6,y,65+w-6,y),fill=hx("#3a70bd"))
    # step for the back row
    d.rectangle((22,121,107,127),fill=hx("#8f5a40")); d.line((22,121,107,121),fill=hx("#d99a66")); d.rectangle((22,125,107,127),fill=hx("#5a3432")); d.line((22,128,107,128),fill=hx(INK))
    im=glow(im,65,82,66,42,"#ffb347",(.06,.07,.08)); d=ImageDraw.Draw(im)
    # long banners with the guild emblem, one each side
    e=spr("assets/guilds/emblem-heron.png",12)
    for cx in(18,111):
        d.rectangle((cx-13,40,cx+13,42),fill=hx("#c98a45")); d.line((cx-13,40,cx+13,40),fill=hx("#ffce51")); d.line((cx-13,43,cx+13,43),fill=hx(INK))
        for y in range(43,98):
            for x in range(-11,12):
                if y<88 or abs(x)<11-(y-88)*1.1:
                    c="#ffce51" if abs(x)==9 and y<89 else "#24497f" if abs(x)>=10 or (y-43)%9==8 and abs(x)<9 and False else "#2f5fa8" if x<4 else "#295493"
                    d.point((cx+x,y),fill=hx(c))
        im.paste(e,(cx-8,54),e)
    # wall map frame
    fx,fy=28+0,40; fx=(W-cw)//2
    d.rectangle((fx-3,fy-3,fx+cw+2,fy+ch+2),fill=hx(INK)); d.rectangle((fx-2,fy-2,fx+cw+1,fy+ch+1),fill=hx("#c98a45")); d.line((fx-2,fy-2,fx+cw+1,fy-2),fill=hx("#ffce51")); im.paste(t,(fx,fy)); d=ImageDraw.Draw(im)
    for x,y in((34,119),(54,119),(76,119)): pass
    for cx in(38,65,92): ell(im,cx,122,9,1,"#5a3432")
    for cx in(38,65,92): ell(im,cx,150,9,2,"#1f3f78")
    d=ImageDraw.Draw(im)
    for i,y in enumerate(range(153,H)):
        for x in range(W):
            if i>3 or (x+y)%2==0: im.putpixel((x,y),hx("#2a1722"))
    save(im,"hall",6)
hall()

# ------------------------------------------------ 5 MOUNTAIN (3 pt, 130 x 282 = whole phone)
CL=[("Maja",84,71),("Luka",71,48),("Tine",66,86),("You",62,45),("Nika",58,93),("Jan",54,34),("Eva",50,88),("Ziga",46,42)]
def cy(p): return round(96+(84-p)*3.1)
def mountain():
    W,H=130,282; im=sky(W,H,[(0,"#1c2440"),(.18,"#36406b"),(.34,"#7a6a92"),(.48,"#d99a8f"),(.56,"#f5c79a"),(1,"#f5c79a")]); r=np.random.default_rng(2)
    d=ImageDraw.Draw(im)
    for i in range(26): x,y=(int(r.integers(0,W)),int(r.integers(1,17))) if i<11 else (int(r.integers(74,W)),int(r.integers(52,72))); d.point((x,y),fill=hx("#8f9ac8"))
    hills(im,ridge(W,140,46,41,.6),"#8a7396","#c79aa0"); hills(im,ridge(W,160,40,43,.6),"#665a84")
    a=np.asarray(im).copy(); top=78; base=250; sx=70
    q=np.random.default_rng(8); rl=ridge(H,0,34,77,.62); lj=ridge(H,0,16,78,.8); rj=ridge(H,0,16,79,.8); s2=ridge(H,0,26,80,.7); s3=ridge(H,0,30,81,.7)
    L0="#dfeaf5 #b9cbe2".split()
    for y in range(top,H):
        t=(y-top)/(base-top); hw=2+t**.82*78; k=min(1,t*6)
        xl=round(sx-hw*1.02+lj[y]*k); xr=round(sx+hw*.98+rj[y]*k); c=round(sx+rl[y]*min(1,t*2.2))
        for x in range(max(0,xl),min(W,xr+1)):
            u=(x-c)
            lit=u<0
            # secondary ribs
            rib1=c-hw*.52+s2[y]*k*.8; rib2=c+hw*.50+s3[y]*k*.8
            if lit: tone=2 if x>rib1 and x<rib1+hw*.20 else 1 if x<=rib1 else 0
            else: tone=3 if x<rib2 else (2 if x<rib2+hw*.16 else 4)
            rock=["#7d8fb5","#6a7ba3","#53628a","#3f4b72","#343f63"][tone]
            snow=["#f4f8ff","#d9e6f7","#b4c8e6","#93a9d1","#7d92bd"][tone]
            sl=112+10*np.sin(x*.55)+7*np.sin(x*1.7+2)+(8 if lit else -4)
            s=y<sl or (y<sl+34 and q.random()<.10)
            col=snow if s else rock
            if not s and (t>.66 or (t>.58 and (x+y)%2==0) or (t>.62 and (x+2*y)%4!=1)): col=["#5f7f86","#506e7c","#415a70","#33455f","#2a3a54"][tone]
            a[y,x]=hx(col)
            if x in(xl,xr): a[y,x]=hx("#2a3358" if y>110 else "#6f86b3")
    im=Image.fromarray(a); d=ImageDraw.Draw(im)
    # cracks
    for _ in range(90):
        x,y=int(q.integers(4,W-4)),int(q.integers(125,240))
        c=im.getpixel((x,y)); 
        if c[2]>c[0]: d.line((x,y,x+int(q.integers(1,5)),y+int(q.integers(0,2))),fill=mix(c,(20,24,50),.28))
    # trail between the ledges
    pts=[(118,246),(70,238)]+[(x,cy(p)+1) for _,p,x in reversed(CL)]
    k=0
    for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
        n=max(abs(x1-x0),abs(y1-y0)); done=y1>=cy(62)
        for i in range(n):
            x,y=round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n); k+=1
            if k%5<3: d.point((x,y),fill=hx("#ffce51" if done else "#e8eefb")); d.point((x,y+1),fill=hx("#2a3358"))
    # ledges
    for n,p,x in CL:
        y=cy(p); 
        d.polygon([(x-11,y),(x+11,y),(x+7,y+4),(x-1,y+6),(x-8,y+3)],fill=hx("#2a3358")); d.rectangle((x-11,y-1,x+11,y),fill=hx("#eef4ff" if n!="You" else "#88edc0")); d.line((x-10,y+1,x+10,y+1),fill=hx("#93a9d1" if n!="You" else "#4aa583"))
    # flag at the summit
    d.line((sx,66,sx,80),fill=hx(INK)); d.polygon([(sx+1,66),(sx+11,69),(sx+1,73)],fill=hx("#ffce51")); d.line((sx+1,73,sx+6,71),fill=hx("#d98a35"))
    for i,(x,t,h) in enumerate(((3,214,9),(14,226,7),(126,210,10),(114,226,7),(26,236,5),(104,238,5))): pine(im,x,t,272,h,"#1a2440","#3a4a6e",i)
    hills(im,ridge(W,252,6,90),"#1a2036"); d=ImageDraw.Draw(im)
    # cloud band
    for x,y,w in((-6,150,26),(108,133,30),(-4,118,16),(112,214,24)):
        d.rectangle((x,y,x+w,y+1),fill=hx("#efe2ea")); d.rectangle((x+4,y-2,x+w-8,y),fill=hx("#fff6f4")); d.line((x-3,y+2,x+w-4,y+2),fill=hx("#b9a5c0"))
    save(im,"mountain",6); print({n:(x*3,cy(p)*3) for n,p,x in CL})
mountain()

# ------------------------------------------------ 6 MARKET STALL (4 pt, 98 x 134)
def stall():
    W,H=98,134; im=sky(W,H,[(0,"#175e6b"),(.2,"#2f8f97"),(.34,"#7fd0c4"),(.5,"#fff0c2"),(1,"#fff0c2")]); d=ImageDraw.Draw(im)
    # stall interior
    planks(im,(4,38,93,110),"#7f4b3a","#663a34","#8f5842",9,vert=True,seed=3); d=ImageDraw.Draw(im)
    d.rectangle((4,38,93,47),fill=hx("#5a3232")); d.rectangle((4,48,93,49),fill=hx("#6c3f35"))
    # two hanging rails
    for y in(47,79):
        d.rectangle((4,y,93,y+1),fill=hx("#d9a066") if y==47 else hx("#d9a066")); d.line((4,y+2,93,y+2),fill=hx("#432633"))
    # recess behind the player: a mirror
    d.rectangle((33,54,64,110),fill=hx(INK)); d.rectangle((34,55,63,110),fill=hx("#d9a066")); d.rectangle((35,56,62,110),fill=hx("#9c6640")); d.rectangle((37,58,60,110),fill=hx("#a9dce0"))
    for y in range(58,110):
        for x in range(37,61):
            if (x+y)%22<4: im.putpixel((x,y),hx("#cdeff0"))
            if (x+y)%22==6: im.putpixel((x,y),hx("#cdeff0"))
    d=ImageDraw.Draw(im)
    # posts
    for x in(1,92):
        d.rectangle((x-1,34,x+5,122),fill=hx(INK)); d.rectangle((x,34,x+4,122),fill=hx("#b57a48")); d.line((x,34,x,122),fill=hx("#e8b47a")); d.line((x+4,34,x+4,122),fill=hx("#7a4a30"))
    # awning
    for x in range(W):
        s=(x//7)%2; c,sh=("#ffce51","#e0a53a") if s else ("#e8604c","#b9423f")
        e=3 if x%7 in(0,6) else 1 if x%7 in(1,5) else 0
        for y in range(26,45-e):
            col=c if y<37 else sh
            if y==26: col="#fff0c2" if s else "#ff9a80"
            if y==37: col="#8a3440" if not s else "#b9852c"
            im.putpixel((x,y),hx(col))
        im.putpixel((x,45-e),hx(INK))
    # ground
    g=ridge(W,118,3,6)
    d=ImageDraw.Draw(im)
    for x in range(W): d.line((x,g[x],x,H),fill=hx("#d9a066"))
    r=np.random.default_rng(4)
    for y in range(119,H,4):
        for x in range(-3+(y//4%2)*4,W,9): d.rectangle((x,y,x+7,y+2),fill=hx(["#c98f5c","#b97f52","#d3995f"][int(r.integers(0,3))])); d.line((x,y,x+7,y),fill=hx("#ecc084"))
    # counters left and right of the mirror
    for x0,x1 in((2,31),(66,95)):
        d.rectangle((x0-1,102,x1+1,122),fill=hx(INK)); planks(im,(x0,105,x1,121),"#2f7f86","#235f6a","#3f9a9c",6,vert=True,seed=x0); d=ImageDraw.Draw(im); d.rectangle((x0-1,102,x1+1,105),fill=hx("#d9a066")); d.line((x0-1,102,x1+1,102),fill=hx("#fff0c2")); d.line((x0-1,106,x1+1,106),fill=hx("#1b4652"))
    d.rectangle((33,111,64,120),fill=hx("#a86c40")); d.line((33,111,64,111),fill=hx("#e8b47a")); d.line((33,116,64,116),fill=hx("#7a4a30")); d.line((33,120,64,120),fill=hx(INK))
    ell(im,49,115,11,1,"#7a4a30"); d=ImageDraw.Draw(im)
    # hooks
    for x,y in((18,49),(80,49),(18,81),(80,81)): d.line((x,y,x,y+3),fill=hx("#e8eefb")); d.point((x+1,y+3),fill=hx("#e8eefb"))
    for i,y in enumerate(range(127,H)):
        for x in range(W):
            if i>3 or (x+y)%2==0: im.putpixel((x,y),hx("#123238"))
    save(im,"stall",8)
stall()
