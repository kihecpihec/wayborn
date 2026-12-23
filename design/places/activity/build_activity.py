# Draws the Activity scenes. Run: python3 design/places/activity/build_activity.py
# One drawn pixel is 3 pt by the fire and 4 pt elsewhere. Files are 2x: 6 or 8 image pixels each.
import sys; from pathlib import Path; H0=Path(__file__).resolve().parent; sys.path[:0]=[str(H0.parent),str(H0.parent/"profile")]
from pixel import *
O=art_folder(__file__); END="#1a1422"
def fade(im,y0,c=END,n=4):
    for i,y in enumerate(range(y0,im.height)):
        for x in range(im.width):
            if i>=n or (x+y)%2==0: im.putpixel((x,y),hx(c))
def night(W,H,horizon,seed=21,stars=75,free=(5,37)):
    im=sky(W,H,[(0,"#0b0d1f"),(.45*horizon,"#1a1a3a"),(.75*horizon,"#3a2a52"),(1,"#3a2a52")]); d=ImageDraw.Draw(im); r=np.random.default_rng(seed); top=int(H*.65*horizon)
    for _ in range(stars):
        x,y=int(r.integers(1,W-1)),int(r.integers(2,top)); y=y if y<free[0] or y>free[1] else y+free[1]-1
        if y<H: d.point((x,y),fill=hx(["#4d4f7a","#6f74a6","#a9b0dc"][int(r.integers(0,3))]))
    return im
# ---- the campfire: seats on both logs, a fire that is lit once there is something to tell
def fire(name,lit=True,logs=((8,42,150),(90,122,151)),shadows=(37,97)):
    W,H=130,172; im=night(W,H,1); r=np.random.default_rng(21)
    hills(im,ridge(W,122,20,31),"#2b2348"); hills(im,ridge(W,132,12,33),"#1f1b3a")
    for i,(x,t,h) in enumerate(((6,84,10),(17,102,8),(27,112,6),(124,80,11),(113,99,8),(103,111,6))): pine(im,x,t,150,h,"#14142b","#2a2a4d" if x<60 else "#33284a",i)
    hills(im,ridge(W,146,3,35),"#2a1f33","#4a3040")
    if lit: im=glow(im,66,152,62,30,"#ff8a3d",(.10,.13,.18)); im=glow(im,66,146,30,34,"#ffb347",(.06,.09,.12))
    d=ImageDraw.Draw(im)
    for _ in range(60): x,y=int(r.integers(10,120)),int(r.integers(150,166)); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(["#7d4a3d","#a8623f","#3a2433"][int(r.integers(0,3))] if lit else ["#4a3040","#3a2433","#5a3a48"][int(r.integers(0,3))]))
    for x0,x1,y in logs:
        d.rectangle((x0,y,x1,y+5),fill=hx("#5c3630")); d.line((x0,y,x1,y),fill=hx("#c27a48" if lit else "#7d5048")); d.line((x0,y+1,x1,y+1),fill=hx("#8f5640" if lit else "#6b4238")); d.line((x0,y+6,x1,y+6),fill=hx(INK))
        d.rectangle((x1-3,y,x1,y+5),fill=hx("#d9a066" if lit else "#9a7058")); d.rectangle((x1-2,y+2,x1-1,y+3),fill=hx("#8f5640"))
        for x in range(x0+3,x1-4,7): d.line((x,y+3,x+3,y+3),fill=hx("#432633"))
    for q in shadows: ell(im,q,163,9,2,"#2a1826" if lit else "#120d1a")
    d=ImageDraw.Draw(im)
    for i,x in enumerate(range(54,80,5)): d.rectangle((x,157-(i in(0,5)),x+3,159),fill=hx("#6f6a80")); d.line((x,157,x+2,157),fill=hx("#a8a0b4")); d.line((x,160,x+3,160),fill=hx(INK))
    for i in range(18): d.line((58+i,156-i//5,58+i,157-i//5),fill=hx("#6b3d30")); d.line((76-i,156-i//5,76-i,157-i//5),fill=hx("#8f5640"))
    if lit:
        for h,w,c in((27,8,"#e2513a"),(22,6,"#ff8a3d"),(15,4,"#ffce51"),(8,2,"#fff3b8")):
            q=np.random.default_rng(1)
            for i in range(h): t=i/h; ww=w*(1-t)**.8*(.75+.5*np.sin(t*3.1+.4)); s=np.sin(t*6+1)*1.8*t; d.line((round(67-ww+s),155-i,round(67+ww+s),155-i),fill=hx(c))
            for _ in range(3): d.point((67+int(q.integers(-w,w+1)),155-h-int(q.integers(0,5))),fill=hx(c))
        for x,y in((60,121),(73,116),(69,108),(63,102),(77,126),(56,130)): d.point((x,y),fill=hx("#ffb347"))
    else:
        for x,y in((64,146),(65,142),(64,138),(66,134)): d.point((x,y),fill=hx("#6f6a80"))
    fade(im,165); save(im,name,6)
fire("fire"); fire("fire-friends",True,((2,46,150),(84,126,151)),(14,37,97,119)); fire("fire-alone",True,((8,42,150),(90,122,151)),(37,)); fire("fire-cold",False,((8,42,150),(90,122,151)),(37,)); fire("fire-empty",False,((8,42,150),(90,122,151)),())
# ---- an adventure as a constellation (transparent, 130 x 74)
LOOP=[(20,42),(27,31),(38,27),(47,18),(60,15),(72,19),(82,13),(95,17),(104,27),(109,39),(101,48),(90,51),(80,59),(67,63),(54,59),(43,56),(31,52),(20,42)]
LINE=[(14,55),(22,46),(33,49),(42,38),(41,27),(52,20),(63,25),(72,34),(84,33),(93,22),(104,18),(113,27)]
def walkline(P):
    out=[]
    for (x0,y0),(x1,y1) in zip(P,P[1:]):
        n=max(abs(x1-x0),abs(y1-y0)); out+=[(round(x0+(x1-x0)*i/n),round(y0+(y1-y0)*i/n)) for i in range(n)]
    return out+[P[-1]]
def route(name,P,c,shade,dash=0,fill=None,part=1.0,gap=None):
    W,H=130,74; lay=Image.new("RGBA",(W,H),(0,0,0,0)); full=walkline(P); cut=round(len(full)*part)
    if fill: ImageDraw.Draw(lay).polygon(P,fill=hx(fill)+(38,))
    q=lay.load()
    for i,(x,y) in enumerate(full):
        if gap and gap[0]<i/len(full)<gap[1]: continue
        if i<cut and (not dash or i%(2*dash)<dash):
            q[x,y]=hx(c)+(255,)
            if shade: q[x,y+1]=hx(shade)+(170,)
        elif i>=cut and i%4<2: q[x,y]=hx("#8d92c4")+(255,)
    for i,(x,y) in enumerate(P):
        q[x,y]=(255,255,255,255); on=full.index((x,y))<cut
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): q[x+dx,y+dy]=hx(c if on else "#8d92c4")+(255,)
        if on and i%2==0 and not dash:
            for dx,dy in((2,0),(-2,0),(0,2),(0,-2)): q[x+dx,y+dy]=hx(c)+(150,)
    if part<1:
        x,y=full[cut]; d=ImageDraw.Draw(lay)
        for k,(col,al) in((3,("#ffce51",90)),(2,("#fff3b8",255)),(1,("#ffffff",255))): d.rectangle((x-k,y-k,x+k,y+k),fill=hx(col)+(al,))
    lay.resize((W*6,H*6),N).save(O+name+".png")
route("route-loop",LOOP,"#ffce51","#a86f35",fill="#ffce51"); route("route-line",LINE,"#ffce51","#a86f35"); route("route-pending",LOOP,"#8fc2ff",None,dash=2); route("route-refused",LOOP,"#8a7f9c",None,dash=2,gap=(.55,.68)); route("route-drawing",LOOP,"#ffce51","#a86f35",part=.68)
# ---- a captured zone in stars: only its outline, never a route. Large for the sky, small for a row.
Z={"maja":((5,11),(3,13),(2,14),(3,15),(1,15),(2,14),(2,13),(4,12),(5,9)),"tine":((2,7),(1,10),(1,13),(3,15),(5,15),(6,14),(8,12)),"yours":((4,9),(3,12),(1,12),(1,14),(2,15),(4,15),(5,13),(5,10))}
def zone(name,rows,c="#9bc9ff",f="#4d8fd6",cell=4,k=6,seed=5):
    r=np.random.default_rng(seed); h=len(rows); m=np.zeros((h+2,17),bool)
    for y,(a,b) in enumerate(rows): m[y+1,a:b]=True
    M=np.repeat(np.repeat(m,cell,0),cell,1); ys,xs=np.where(M); M=M[ys.min()-1:ys.max()+2,xs.min()-1:xs.max()+2]
    e=M&~(np.roll(M,1,0)&np.roll(M,-1,0)&np.roll(M,1,1)&np.roll(M,-1,1)); a=np.zeros((*M.shape,4),"uint8"); a[M]=(*hx(f),110); a[e]=(*hx(c),255)
    st=M&~e&(r.random(M.shape)<.035); a[st]=(255,255,255,255); im=Image.fromarray(a); im.resize((im.width*k,im.height*k),N).save(O+name+".png"); print(name,im.width*k/2,im.height*k/2)
for n,rw in Z.items(): zone("zone-"+n,rw); zone("mini-zone-"+n,rw,cell=2,k=4,seed=9)
zone("zone-gold",Z["yours"],"#ffce51","#a86f35"); zone("zone-lost",Z["yours"],"#ffb38a","#8a4a50")
# ---- the mailbox where the path meets the camp (4 pt, 98 x 79)
def mailbox(name,post=True):
    W,H=98,79; top=night(W,H,1.1,8,46,(0,0)); im=top.crop((0,9,W,H)); H=70; hills(im,ridge(W,48,14,31),"#2b2348"); hills(im,ridge(W,54,8,33),"#1f1b3a")
    for i,(x,t,h) in enumerate(((5,30,8),(15,38,6),(92,28,9),(82,39,6))): pine(im,x,t,62,h,"#14142b","#2a2a4d",i)
    hills(im,ridge(W,59,3,35),"#2a1f33","#4a3040"); d=ImageDraw.Draw(im); r=np.random.default_rng(4)
    for y in range(59,H): w=5+(y-59)*2.1; cx=70+(y-59)*.4; d.line((round(cx-w),y,round(cx+w),y),fill=hx("#5a4048" if y%3 else "#4d3540"))
    # lantern on a hook
    d.rectangle((25,34,26,62),fill=hx("#5c3630")); d.line((25,34,25,62),fill=hx("#8f5640")); d.rectangle((19,34,27,35),fill=hx("#8f5640")); d.line((20,36,20,37),fill=hx(INK)); d.rectangle((17,38,23,45),fill=hx(INK)); d.rectangle((18,39,22,44),fill=hx("#ffce51")); d.rectangle((19,40,21,43),fill=hx("#fff3b8"))
    im=glow(im,20,42,38,26,"#ffb347",(.10,.13,.16)); d=ImageDraw.Draw(im)
    # post and box
    d.rectangle((45,52,49,65),fill=hx(INK)); d.rectangle((46,52,48,64),fill=hx("#8f5a36")); d.line((46,52,46,64),fill=hx("#d99a58")); ell(im,47,65,8,1,"#1c1422"); d=ImageDraw.Draw(im)
    d.rectangle((35,39,60,52),fill=hx(INK)); d.rectangle((37,37,58,39),fill=hx(INK)); d.rectangle((36,40,59,51),fill=hx("#3f8f8a")); d.rectangle((38,38,57,40),fill=hx("#5fb8ac")); d.line((38,38,57,38),fill=hx("#a5e6d8")); d.rectangle((36,49,59,51),fill=hx("#2b6a6c"))
    d.rectangle((36,41,45,51),fill=hx("#2b6a6c")); d.rectangle((37,42,44,50),fill=hx("#1b2a3a"))
    if post:
        for x,y,c in((33,45,"#f3e4c4"),(31,42,"#fff4d8")): d.rectangle((x,y,x+10,y+6),fill=hx(INK)); d.rectangle((x+1,y+1,x+9,y+5),fill=hx(c)); d.line((x+1,y+1,x+5,y+4),fill=hx("#c9a978")); d.line((x+9,y+1,x+5,y+4),fill=hx("#c9a978"))
        d.rectangle((35,44,37,45),fill=hx("#d9503f")); d.rectangle((55,29,56,42),fill=hx(INK)); d.rectangle((56,29,63,34),fill=hx(INK)); d.rectangle((56,30,62,33),fill=hx("#e2513a")); d.line((56,30,62,30),fill=hx("#ff9a7a"))
    else: d.rectangle((53,43,64,44),fill=hx(INK)); d.rectangle((61,42,65,46),fill=hx(INK)); d.rectangle((62,43,64,45),fill=hx("#a8433c"))
    for _ in range(20): x,y=int(r.integers(2,60)),int(r.integers(61,67)); d.line((x,y,x,y-1),fill=hx("#4a3a58"))
    fade(im,66); top.paste(im,(0,9)); save(top,name,8)
mailbox("mailbox"); mailbox("mailbox-empty",False)
# ---- the lookout: another flag stands on the ground you held (3 pt, 130 x 124)
def lookout():
    W,H=130,124; im=night(W,H,1.1,12,60,(5,34)); hills(im,ridge(W,86,18,31),"#2b2348"); hills(im,ridge(W,96,12,33),"#1f1b3a")
    for i,(x,t,h) in enumerate(((5,58,10),(17,74,7),(125,56,10),(113,72,8))): pine(im,x,t,112,h,"#14142b","#2a2a4d",i)
    d=ImageDraw.Draw(im); k=ridge(W,0,2,35)
    for x in range(W): y=round(104-16*np.exp(-((x-65)/26)**2))+k[x]; d.line((x,y,x,H),fill=hx("#2f2440")); d.point((x,y),fill=hx("#6a5480")); d.point((x,y+1),fill=hx("#43345a"))
    d.rectangle((64,66,66,91),fill=hx(INK)); d.rectangle((65,66,65,90),fill=hx("#d99a58")); d.rectangle((66,66,83,78),fill=hx(INK)); d.rectangle((66,67,82,77),fill=hx("#2f8a52")); d.line((66,67,82,67),fill=hx("#6fd08a"))
    for x in range(70,83,5): d.line((x,68,x,77),fill=hx("#247044"))
    fade(im,118); save(im,"lookout",6)
lookout()
# ---- other players' camps: the Profile camp, without what they keep to themselves
from build_profile import camp
art_folder(__file__)
camp("visit-harvest","harvest",pet=False); camp("visit-private","sunward",shelf=False,pet=False); camp("visit-gone","frost",shelf=False,pet=False,tent=False)
# ---- faces for the lists, cut from the same characters that sit at the fire (17 x 17)
WHO={"maja":"star_beanie__rain_slicker__bedroll","luka":"ranger_hat__ranger_coat__map_tube_pack","tine":"goggle_cap__rust_poncho__daypack","nika":"ranger_hat__star_coat__daypack","jure":"straw_hat__rain_slicker__bedroll","eva":"star_beanie__star_coat__daypack"}
for n,f in WHO.items():
    im=Image.open(Path(D).parent/f"prototype/map/assets/ui/avatar/large/{f}.png").convert("RGBA"); k=im.width//21; im=im.resize((21,26),N); im.crop((2,1,19,18)).resize((272,272),N).save(H0/"art"/f"face-{n}.png")
