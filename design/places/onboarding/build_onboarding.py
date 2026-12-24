# Draws the road a new player walks. Run: python3 design/places/onboarding/build_onboarding.py
# One drawn pixel is 4 pt. The road is one long picture: six stops of 98 pixels (a phone's width) with 32 between them.
# Every stop has its own light, from night to morning; between two stops the light changes column by column.
# With two more arguments it also saves a contact sheet and the walk as numbered pictures.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__); VIEW,GAP,STOPS,H=98,32,6,120; STEP=VIEW+GAP; W=STEP*(STOPS-1)+VIEW
GROUND=98   # the road's far edge; feet stand at row 108
# sky, far hills and rim, near hills and rim, pines and light, grass, grass light, grass deep, road, road light, road stones, fog, fog light, page
LOOKS=[
 dict(sky=[(0,"#0f0e26"),(.3,"#1f1b45"),(.6,"#3a2f66"),(.85,"#5d4a80"),(1,"#5d4a80")],far="#3a3163",rim="#6a5590",near="#271f48",nrim="#43366c",pine="#161a30",phi="#2c3450",g="#22403f",gl="#3d6a5c",gd="#182b2c",road="#5a4a5c",rl="#7d6a7a",rs="#43364a",fog="#5b5685",fl="#8a82ad",page="#14201f"),
 dict(sky=[(0,"#17143a"),(.3,"#33275f"),(.6,"#6b4580"),(.85,"#b0678a"),(1,"#b0678a")],far="#553f7a",rim="#9a6a94",near="#392c5c",nrim="#624a80",pine="#1b2038",phi="#374062",g="#274a43",gl="#4a7a62",gd="#1b302e",road="#6b5562",rl="#94787e",rs="#50404f",fog="#8a6f9c",fl="#bb9cb8",page="#162523"),
 dict(sky=[(0,"#252358"),(.3,"#59407f"),(.58,"#b8627f"),(.85,"#ff9d7a"),(1,"#ff9d7a")],far="#7a5488",rim="#d98a94",near="#503f70",nrim="#8a6088",pine="#23304a",phi="#475a70",g="#33604c",gl="#5f9a6a",gd="#1f3a33",road="#8a6a66",rl="#b8917f",rs="#694f55",fog="#d59aa4",fl="#f4c4b8",page="#182c28"),
 dict(sky=[(0,"#3f4a94"),(.3,"#8a6bab"),(.55,"#ee9791"),(.8,"#ffd08f"),(1,"#ffd08f")],far="#a578a0",rim="#ffbf9f",near="#71608c",nrim="#b98a98",pine="#2f4a55",phi="#5d8078",g="#437a54",gl="#7dbb72",gd="#25463a",road="#ab8268",rl="#dcb48a",rs="#84605a",fog="#f0c0b0",fl="#ffe4cc",page="#1a332c"),
 dict(sky=[(0,"#4f7fc6"),(.3,"#8fb2de"),(.58,"#f2d2bd"),(.85,"#ffedb8"),(1,"#ffedb8")],far="#93a3c6",rim="#f5dcc4",near="#6f8fae",nrim="#b5c4c0",pine="#33604f",phi="#6a9c78",g="#55955a",gl="#98d47a",gd="#2b5540",road="#c79a6c",rl="#f0cd98",rs="#9b7260",fog="#f3e2d6",fl="#fffaee",page="#1b3a30"),
 dict(sky=[(0,"#3d93d8"),(.35,"#77bfea"),(.65,"#c2e8ee"),(.9,"#fff6d2"),(1,"#fff6d2")],far="#83aed0",rim="#e4f2ee",near="#5f9bab",nrim="#a5d3c2",pine="#2f7050",phi="#72b478",g="#61ab58",gl="#aee67c",gd="#2f6244",road="#d9ab74",rl="#ffdfa6",rs="#ad8062",fog="#ffffff",fl="#ffffff",page="#1c4034")]
rng=np.random.default_rng
def x0(i): return i*STEP
FAR=ridge(W,70,26,31,.6); NEAR=ridge(W,84,16,37,.55); EDGE=ridge(W,GROUND-3,3,12,.6)
FAR=np.where(np.arange(W)>x0(5)-10,FAR+6,FAR)
def light(L,i):
    im=sky(W,H,[(t*88/H,c) for t,c in L["sky"][:-1]]+[(1,L["sky"][-1][1])]); d=ImageDraw.Draw(im); r=rng(7)
    for _ in range(420):
        x,y=int(r.integers(0,W)),int(r.integers(1,62)); keep=r.random()
        if keep<[1,.75,.3,.06,0,0][i]: d.point((x,y),fill=mix(im.getpixel((x,y)),(230,232,255),[.75,.6,.5,.4,0,0][i]*(.4+.6*r.random())))
    if i>=3:   # flat morning clouds, catching the light
        for k in range(26):
            x,y,w=int(r.integers(0,W)),int(r.integers(16,60)),int(r.integers(10,24)); c=mix(im.getpixel((min(W-1,x),y)),(255,255,255),.55); s=mix(im.getpixel((min(W-1,x),y)),hx(L["far"]),.28)
            d.rectangle((x,y,x+w,y+1),fill=c); d.rectangle((x+3,y-1,x+w-5,y),fill=c); d.line((x-2,y+2,x+w-4,y+2),fill=s)
    hills(im,FAR,L["far"],L["rim"])
    px=im.load(); q=rng(5)
    for x in range(W):   # light on the far slopes
        for y in range(FAR[x]+1,min(FAR[x]+9,H)):
            if (x+y*2)%11<3 and (x//9+y)%3 and q.random()<.6: px[x,y]=mix(hx(L["far"]),hx(L["rim"]),.35)
    hills(im,NEAR,L["near"],L["nrim"])
    q=rng(9)
    for k in range(120):
        x=int(q.integers(0,W)); h=int(q.integers(12,30)); s=(x%STEP)
        if x>x0(5)-4 or (x0(4)+40<x<x0(4)+VIEW) or 24<s<76 and h>18: continue
        pine(im,x,GROUND-1-h,GROUND,h*.27,L["pine"],L["phi"],k)
    hills(im,EDGE,L["g"],L["gl"]); d=ImageDraw.Draw(im); q=rng(3)
    ys=ridge(W,GROUND+4,2,21,.5); ye=ridge(W,GROUND+12,2,22,.5)
    for x in range(W):
        for y in range(ys[x],ye[x]): px[x,y]=hx(L["road"])
        px[x,ys[x]]=hx(L["rs"]); px[x,ys[x]+1]=hx(L["rl"]); px[x,ye[x]]=hx(L["rs"])
    for _ in range(W*2):
        x=int(q.integers(0,W-4)); y=int(q.integers(ys[x]+2,ye[x])); d.line((x,y,x+int(q.integers(0,3)),y),fill=hx(L["rl"] if q.random()<.5 else L["rs"]))
    for _ in range(W*2):
        x=int(q.integers(0,W)); y=int(q.integers(EDGE[x]+1,H-4))
        if ys[x]-1<=y<=ye[x]+1: continue
        d.line((x,y,x,y-int(q.integers(0,3))),fill=hx(L["gl"] if q.random()<.6 else L["gd"]))
    if i>=3:
        for _ in range(W//3): 
            x=int(q.integers(0,W)); y=int(q.choice([int(q.integers(GROUND-2,GROUND+3)),int(q.integers(GROUND+15,H-5))])); px[x,min(y,H-1)]=hx(["#ffd45c","#ffffff","#ff9ab0"][int(q.integers(0,3))])
    for y in range(H-7,H):   # the grass sinks into the page
        for x in range(W):
            if y>=H-3 or (x+y)%2==0: px[x,y]=hx(L["page"])
    return im
def along():
    """How far the light has changed at each column: whole numbers at the stops."""
    t=np.zeros(W)
    for x in range(W): i,s=divmod(x,STEP); t[x]=i if s<VIEW else i+(s-VIEW+1)/(GAP+1)
    return np.clip(t,0,STOPS-1)
T=along(); imgs=[np.asarray(light(L,i)).astype(float) for i,L in enumerate(LOOKS)]; a=np.zeros_like(imgs[0])
for x in range(W): i=int(T[x]); k=T[x]-i; a[:,x]=imgs[i][:,x]*(1-k)+(imgs[i+1][:,x]*k if k else 0)
ground=Image.fromarray(a.round().astype("uint8")); im=Image.new("RGBA",ground.size,(0,0,0,0)); d=ImageDraw.Draw(im); I=hx(INK)
def rect(x,y,w,h,c,line=INK,top=None,bottom=None):
    d.rectangle((x,y,x+w-1,y+h-1),fill=hx(line)); d.rectangle((x+1,y+1,x+w-2,y+h-2),fill=hx(c))
    if top: d.line((x+1,y+1,x+w-2,y+1),fill=hx(top))
    if bottom: d.line((x+1,y+h-2,x+w-2,y+h-2),fill=hx(bottom))
def post(x,top,bottom,w=3,c="#8f5a36",l="#d99a58"):
    d.rectangle((x-1,top-1,x+w,bottom),fill=I); d.rectangle((x,top,x+w-1,bottom),fill=hx(c)); d.line((x,top,x,bottom),fill=hx(l))
# moon over the first stop
dark=ground.crop((8,46,28,66)); ell(ground,17,55,6,6,"#f3ecd0"); ell(ground,20,53,5,5,"#33285e")
# ---- 0: the open gate, with a lantern
X=x0(0); post(X+50,64,103); post(X+78,64,103); rect(X+45,60,41,6,"#a86a40",top="#e0a266",bottom="#7a4a34"); rect(X+48,66,35,3,"#7a4a34")
d.line((X+65,69,X+65,72),fill=I); rect(X+62,73,7,9,"#ffce51"); d.rectangle((X+64,75,X+66,79),fill=hx("#fff3b8")); LAMP=(65,78)
# ---- 1: the name board on its post
X=x0(1); post(X+80,58,103); rect(X+38,58,47,4,"#a86a40",top="#e0a266")
for q in(44,74): d.line((X+q,62,X+q,65),fill=hx("#d8d0dc")); d.line((X+q+1,62,X+q+1,65),fill=I)
rect(X+36,66,46,17,"#e2b27a",top="#f6d6a2",bottom="#b57f4e")
for q in range(6): y=69+q*2; d.line((X+39+q*7,y,X+43+q*7,y),fill=hx("#d29f66"))
# ---- 2: a fence with what you travel with: boots on a stump, a bicycle
X=x0(2)
for q in range(0,98,14): post(X+q+2,86,102,2)
for y in(89,95): d.rectangle((X-2,y-1,X+97,y+2),fill=I); d.rectangle((X-2,y,X+97,y+1),fill=hx("#a86a40")); d.line((X-2,y,X+97,y),fill=hx("#d99a58"))
def wheel(cx,cy,r=7):
    for t in np.linspace(0,2*np.pi,80): d.point((round(cx+r*np.cos(t)),round(cy+r*np.sin(t))),fill=I)
    for t in np.linspace(0,2*np.pi,60): d.point((round(cx+(r-1)*np.cos(t)),round(cy+(r-1)*np.sin(t))),fill=hx("#e8ecf6"))
    for t in range(4): d.line((cx,cy,round(cx+(r-2)*np.cos(t*1.57+.4)),round(cy+(r-2)*np.sin(t*1.57+.4))),fill=hx("#9aa3bd"))
    d.rectangle((cx-1,cy-1,cx,cy),fill=I)
wheel(X+64,98); wheel(X+86,98)
for p in(((64,98),(71,88)),((71,88),(82,87)),((82,87),(74,98)),((74,98),(71,88)),((64,98),(74,98)),((86,98),(81,84))):
    (a0,b0),(a1,b1)=p; d.line((X+a0,b0+1,X+a1,b1+1),fill=I,width=2); d.line((X+a0,b0,X+a1,b1),fill=hx("#ff5f52"))
d.rectangle((X+67,85,X+74,86),fill=I); d.line((X+77,83,X+82,83),fill=I); d.line((X+77,82,X+81,82),fill=hx("#d99a58")); d.line((X+74,99,X+76,101),fill=I)
rect(X+36,95,19,10,"#9a6a48",top="#d9a878"); d.line((X+37,97,X+53,97),fill=hx("#c08a5a"))
BOOT=["..iiii...","..icci...","..ibbi...","..ibbi...","..ilbi...","..ibbiii.",".iibbbbbi",".iibbbbbi",".iwwwwwwi",".iiiiiiii"]
for q in(35,44):
    for b0,row in enumerate(BOOT):
        for a0,c in enumerate(row):
            if c!=".": d.point((X+q+a0,86+b0),fill=hx({"i":INK,"c":"#a5e6d8","b":"#3f8f8a","l":"#7fd0c0","w":"#efe6d4"}[c]))
# ---- 3: the trail map. You are here.
X=x0(3)-2; post(X+42,60,103); post(X+82,60,103); rect(X+38,54,52,36,"#a86a40",top="#e0a266",bottom="#7a4a34"); rect(X+41,57,46,30,"#8fc47a")
q=rng(2)
for _ in range(70): a0,b0=int(q.integers(43,84)),int(q.integers(59,84)); d.rectangle((X+a0,b0,X+a0+1,b0+1),fill=hx(["#7ab268","#a5d68c","#6aa25c"][int(q.integers(0,3))]))
for k in range(44): y=round(64+5*np.sin(k/7)); d.rectangle((X+42+k,y,X+42+k,y+3),fill=hx("#6ab4e0")); d.point((X+42+k,y),fill=hx("#b0e0f5"))
for k in range(40): y=round(82-9*np.sin(k/13+.2)); d.line((X+44+k,y,X+44+k,y+1),fill=hx("#f6e6bc"))
for a0,b0 in((47,75),(52,72),(75,78),(79,75),(49,60)): d.rectangle((X+a0,b0,X+a0+3,b0+2),fill=hx("#f3dcc0")); d.line((X+a0,b0,X+a0+3,b0),fill=hx("#d9503f"))
ell(im,X+64,73,5,5,"#fff3b8"); d=ImageDraw.Draw(im); ell(im,X+64,73,3,3,INK); ell(im,X+64,73,2,2,"#ffce51"); d=ImageDraw.Draw(im)
d.polygon([(X+34,54),(X+64,45),(X+94,54)],fill=I); d.polygon([(X+37,53),(X+64,46),(X+91,53)],fill=hx("#d9503f")); d.line((X+37,53,X+91,53),fill=hx("#a8362f"))
# ---- 4: a town and its sign
X=x0(4)+4; q=rng(11)
def house(x,base,w,h,wall,roof,rl,tower=False):
    d.rectangle((x,base-h,x+w,base),fill=hx(wall)); d.line((x,base-h,x,base),fill=mix(hx(wall),(255,255,255),.5)); d.line((x+w,base-h,x+w,base),fill=mix(hx(wall),(60,50,90),.35)); t=w if tower else w//2+2
    for k in range(t): a0=x-1+k*(w/2+1)/t; a1=x+w+1-k*(w/2+1)/t; d.line((round(a0),base-h-k,round(a1),base-h-k),fill=hx(roof)); d.point((round(a0),base-h-k),fill=hx(rl))
    for a0 in range(x+2,x+w-1,4):
        for b0 in range(base-h+3,base-3,5): d.rectangle((a0,b0,a0+1,b0+1),fill=hx("#5a6a8c"))
house(X+72,97,8,34,"#fff4e0","#3f8f8a","#8fe0cc",True); house(X+62,97,9,17,"#ffeed8","#b84a3c","#f08a68"); house(X+81,97,9,16,"#f3e2cc","#c8553f","#ff9a72"); house(X+52,98,9,11,"#ffe6c0","#c8553f","#ff9a72"); house(X+67,98,8,9,"#f0d0a8","#d9704a","#ffab7c"); house(X+77,98,8,8,"#ffeed8","#d9704a","#ffab7c"); house(X+43,98,8,8,"#f3dcc4","#d9704a","#ffab7c")
for a0 in range(X+42,X+92): 
    if q.random()<.7: d.line((a0,99-int(q.integers(0,4)),a0,100),fill=hx("#3f7a4c" if q.random()<.6 else "#7cc070"))
post(X+33,72,104); post(X+56,72,104); rect(X+28,67,37,14,"#ffd84a",top="#fff3a8",bottom="#d9a428")
# ---- 5: the hill above the valley: a river, fields and one closed loop with a flag
X=x0(5); v=np.arange(98)
for x in range(98):
    top=round(80+3*np.sin(x/15+1)); 
    for y in range(top,GROUND-2):
        t=(y-top)/(GROUND-2-top); c=mix(hx("#9ed68a"),hx("#6cb862"),round(t*4)/4); ground.putpixel((X+x,y),c)
    ground.putpixel((X+x,top),hx("#d4f2b0"))
d=ImageDraw.Draw(im); g5=ImageDraw.Draw(ground)
for k in range(98): y=round(84+2.2*np.sin(k/11)); d.line((X+k,y,X+k,y+1+(k%9<4)),fill=hx("#58b6ea")); d.point((X+k,y),fill=hx("#c4efff"))
for a0,b0,w,c,s in((4,90,12,"#e8cf6a","#c9ab4a"),(18,92,9,"#7cc868","#5faa52"),(88,90,10,"#e8cf6a","#c9ab4a")):
    for k in range(4): d.line((X+a0+k,b0+k,X+min(97,a0+w+k),b0+k),fill=hx(c if k%2 else s))
loop=[(38,92),(42,88),(50,87),(57,88),(64,86),(74,87),(82,89),(84,92),(78,95),(68,96),(60,95),(50,96),(42,95),(38,92)]
d.polygon([(X+a0,b0) for a0,b0 in loop],fill=hx("#ffe38a")+(150,))
for (a0,b0),(a1,b1) in zip(loop,loop[1:]): d.line((X+a0,b0+1,X+a1,b1+1),fill=hx("#8a5a20")); d.line((X+a0,b0,X+a1,b1),fill=hx("#ffce51"))
for a0,b0,h in((46,93,5),(72,94,5),(77,93,4),(54,94,4)): pine(im,X+a0,b0-h,b0,2.4,"#2f7050","#72b478",a0)
d=ImageDraw.Draw(im); d.rectangle((X+61,72,X+63,92),fill=I); d.line((X+62,73,X+62,91),fill=hx("#d99a58"))
for k,w in enumerate((11,11,10,10,9,9,8)): d.line((X+63,74+k,X+63+w,74+k),fill=hx("#ffce51" if k else "#fff0b0")); d.point((X+64+w,74+k),fill=I)
d.line((X+63,81,X+71,81),fill=I); d.line((X+63,73,X+74,73),fill=I)
ell(ground,X+20,30,8,8,"#fff0b8"); ell(ground,X+20,30,6,6,"#fffbe0")
props=im
# ---- the fog ahead of each stop: banks that lie over the road and what comes next, and lift when you walk on
def banks(size,L,layers,seed,top=36):
    f=Image.new("RGBA",size,(0,0,0,0)); px=f.load(); w,h=size; yy,xx=np.mgrid[0:h,0:w]; r=rng(seed)
    for k,(edge,tone,al) in enumerate(layers):
        m=np.zeros((h,w),bool)
        for y in range(top+k*7,h+8,5):
            for e in range(3):
                rx=r.uniform(8,14); cx=edge+max(0,(62-y)*.55)+r.uniform(-4,6)+e*17+rx; m|=((xx-cx)/rx)**2+((yy-y)/(rx*.62))**2<1
        m[:,min(w-1,int(edge+44)):]|=(np.arange(h)>top+10+k*7)[:,None]
        up=m&~np.roll(m,2,0); lo=m&~np.roll(m,-2,0)
        for y in range(h-3):
            for x in range(w):
                if m[y,x]: c=hx(L["fl"]) if up[y,x] else mix(hx(L["fog"]),hx(L["fl"]),tone); px[x,y]=(*(mix(c,hx(L["near"]),.18) if lo[y,x] else c),255 if (x+y)%2==0 or al==1 else 0) if al else px[x,y]
    return f
def fog(i): return banks((VIEW,H),LOOKS[i],((66+8*(i==4),.0,.5),(74+10*(i==4),.12,1),(84+8*(i==4),.35,1)),40+i)
frames=[]
player=spr("assets/cosmetics/char-default.png",16)
def stop(i,at):
    box=(x0(i),0,x0(i)+VIEW,H); v=ground.crop(box).convert("RGBA")
    if i<5: v.alpha_composite(fog(i))
    else:   # the rest of the world still waits
        px=v.load(); q=rng(6); yy,xx=np.mgrid[0:H,0:VIEW]
        for k,(yb,c,l) in enumerate(((74,"#cfe4f2","#f2fbff"),(78,"#e6f3fa","#ffffff"))):
            m=np.zeros((H,VIEW),bool)
            for cx in range(-6,VIEW+10,7):
                side=abs(cx-52)/52; ry=q.uniform(1.5,3)+side**2*(9 if k==0 else 6); rx=q.uniform(7,12); m|=((xx-cx)/rx)**2+((yy-yb)/ry)**2<1
            m&=yy<=yb; up=m&~np.roll(m,1,0)
            for y in range(H):
                for x in range(VIEW):
                    if m[y,x] and not(k and abs(x-52)<26): px[x,y]=(*hx(l if up[y,x] else c),255)
    if i==0: v=glow(v.convert("RGB"),*LAMP,34,26,"#ffb347",(.12,.14,.18)).convert("RGBA")
    v.alpha_composite(props.crop(box))
    s=Image.new("RGBA",(VIEW,H),(0,0,0,0)); ImageDraw.Draw(s).ellipse((at+2,105,at+18,109),fill=(20,16,30,110)); v.alpha_composite(s); v.alpha_composite(player,(at,82)); return v.convert("RGB")
AT=[22,9,9,9,8,12]
for i in range(STOPS): f=stop(i,AT[i]); frames.append(f); save(f,f"stop-{i}",8)
road=ground.convert("RGBA"); road.alpha_composite(props); road=road.convert("RGB"); save(road,"road",4); ground.paste(dark,(8,46)); gate=stop(0,AT[0]); save(gate,"gate",8)   # behind a title: no moon
# ---- the letterbox beside the gate, for everything that comes by email: its flag is up, a letter looks out
g=gate.copy(); d=ImageDraw.Draw(g); d.rectangle((9,91,12,104),fill=I); d.rectangle((10,91,11,103),fill=hx("#a86a40")); d.line((10,91,10,103),fill=hx("#d99a58"))
d.rectangle((3,82,18,91),fill=I); d.line((4,81,16,81),fill=I); d.rectangle((4,82,17,90),fill=hx("#3f8f8a")); d.line((5,82,16,82),fill=hx("#8fe0cc")); d.rectangle((4,89,17,90),fill=hx("#2c6a6a"))
d.rectangle((13,84,17,88),fill=I); d.rectangle((14,84,19,87),fill=hx("#fff6e4")); d.line((14,84,16,86),fill=hx("#c9b8a0")); d.line((19,84,17,86),fill=hx("#c9b8a0")); d.line((20,84,20,87),fill=I); d.line((14,83,19,83),fill=I); d.line((14,88,19,88),fill=I)
d.rectangle((6,75,7,85),fill=I); d.rectangle((6,75,10,79),fill=I); d.rectangle((7,76,9,78),fill=hx("#ff5f52")); d.line((7,76,9,76),fill=hx("#ff9a8a"))
save(g,"gate-letterbox",8)
def both(f):
    w=Image.new('RGBA',(2*VIEW,H),(0,0,0,0)); w.paste(f,(0,0)); w.paste(f.transpose(Image.FLIP_LEFT_RIGHT),(VIEW,0)); return w
def walk(folder,fps=30,rest=.9,go=1.3):
    """The walk between the stops, as numbered pictures: the road slides by, the light changes and the fog lifts."""
    n=0; fogs=[both(fog(i)) for i in range(5)]; warm=glow(ground.crop((0,0,VIEW,H)),*LAMP,34,26,"#ffb347",(.12,.14,.18)); base=ground.copy(); base.paste(warm,(0,0)); last=stop(5,AT[5])
    for i in range(STOPS):
        for _ in range(int(rest*fps*(1.6 if i==5 else 1))): stop(i,AT[i]).resize((392,480),N).save(f"{folder}/{n:04}.png"); n+=1
        if i==5: break
        for k in range(1,int(go*fps)):
            t=k/(go*fps); e=t*t*(3-2*t); cam=round(x0(i)+STEP*e); v=base.crop((cam,0,cam+VIEW,H)).convert("RGBA")
            for j,x in((i,x0(i)+round(70*min(1,e*1.25))),(i+1,x0(i+1))):
                if j<5 and -2*VIEW<x-cam<VIEW:
                    f=Image.new("RGBA",(VIEW,H),(0,0,0,0)); f.paste(fogs[j],(x-cam,0)); q=np.asarray(f).copy()
                    if j==i: yy,xx=np.mgrid[0:H,0:VIEW]; keep=((xx*7+yy*13)%16)/16>=e; q[~keep]=0   # thins out dot by dot
                    v.alpha_composite(Image.fromarray(q))
            v.alpha_composite(props.crop((cam,0,cam+VIEW,H))); at=round(AT[i]+(AT[i+1]-AT[i])*e); up=(k//4)%2
            s=Image.new("RGBA",(VIEW,H),(0,0,0,0)); ImageDraw.Draw(s).ellipse((at+2,105,at+18,109),fill=(20,16,30,110)); v.alpha_composite(s); v.alpha_composite(player,(at,82-up)); v.convert("RGB").resize((392,480),N).save(f"{folder}/{n:04}.png"); n+=1
if len(sys.argv)>1:
    m=Image.new("RGB",(6*404,480),"white")
    for i,f in enumerate(frames): m.paste(f.resize((392,480),N),(i*404,0))
    m.save(sys.argv[1]); road.resize((W*3,H*3),N).save(sys.argv[1].replace(".png","-road.png"))
if len(sys.argv)>2: ell(ground,17,55,6,6,"#f3ecd0"); ell(ground,20,53,5,5,"#33285e"); walk(sys.argv[2])
