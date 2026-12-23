# Draws the Guild scenes. Run: python3 design/places/guild/build_guild.py
# One drawn pixel is 3 pt inside the hall and 4 pt outside it. Files are 2x: 6 or 8 image pixels each.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__); END="#2a1722"
# cloth, dark edge, light weave, shaded half, floor shadow, roof light, wall, wall shade
GUILDS={
 "heron":("#2f5fa8","#24497f","#3a70bd","#295493","#1f3f78","#7fa6de","#d9c7b0","#b59c88"),
 "ember":("#b5642a","#8a4a22","#cf7f3a","#a05724","#6b3a1f","#f0a04a","#e0bf96","#b98f6c"),
 "northgate":("#9a3f3f","#722e35","#b5524c","#883739","#5a2630","#dd7a68","#cbbfc4","#a0929c"),
 "mossgate":("#2f7a50","#235c40","#3f9464","#296b47","#1d4a36","#86c07a","#d9cda8","#b0a27c"),
 "starfall":("#5a4a9a","#43377a","#7060b5","#4f4189","#33295f","#a596e0","#cfc4d8","#a294b0"),
 "riverbend":("#1f7f86","#18626b","#2f9aa0","#1b7078","#134d56","#7fd0cc","#cfd4c0","#a0a892"),
 None:("#5a4650","#46353f","#66515b","#503e48","#33232c","#8a7480","#a08f90","#7d6c70"),
}
def emblem(n): return spr(f"assets/guilds/emblem-{n}.png",12)
def fade(im,y0,c=END,n=4):
    for i,y in enumerate(range(y0,im.height)):
        for x in range(im.width):
            if i>=n or (x+y)%2==0: im.putpixel((x,y),hx(c))
# ---- the guild's ground as this phone knows it: one row per line, (first, last) column
GROUND=((9,27),(6,31),(6,34),(3,36),(1,38),(3,36),(0,36),(2,33),(4,30),(2,26),(5,24),(8,21),(11,18))
flip=lambda g:tuple((38-b,38-a) for a,b in g)
SHAPES={"ember":flip(GROUND)[3:],"northgate":GROUND[:2:-1],"mossgate":tuple((a+8,b-6) for a,b in flip(GROUND)[2:9]),"starfall":flip(GROUND)[::-1],"riverbend":tuple((max(0,18-3*i),min(38,30-2*i)) for i in range(9))}
def parchment(im,x0,y0,w,h,cloth,ground=GROUND,s=1,seed=3):
    """An old map: only the ground the viewer has explored is drawn on it."""
    d=ImageDraw.Draw(im); r=np.random.default_rng(seed); d.rectangle((x0,y0,x0+w-1,y0+h-1),fill=hx("#e6cf9f"))
    for _ in range(w*h//26):
        x,y=x0+int(r.integers(0,w-3)),y0+int(r.integers(0,h)); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(["#dcc18c","#efdcb2","#d4b67f"][int(r.integers(0,3))]))
    d.rectangle((x0,y0,x0+w-1,y0+h-1),outline=hx("#c49f68"))
    for x in range(x0+6,x0+w-3,8): d.line((x,y0+1,x,y0+h-2),fill=hx("#dcc18c"))
    for y in range(y0+6,y0+h-3,8): d.line((x0+1,y,x0+w-2,y),fill=hx("#dcc18c"))
    # a small compass in the corner
    cx,cy=x0+w-7,y0+h-7
    for k in range(-3,4): d.point((cx+k,cy),fill=hx("#a87a48")); d.point((cx,cy+k),fill=hx("#a87a48"))
    d.point((cx,cy-3),fill=hx("#9a3f3f")); d.point((cx,cy-2),fill=hx("#9a3f3f"))
    if not ground: return
    gw,gh=39*s,len(ground)*2*s; ox,oy=x0+(w-gw)//2-s,y0+(h-gh)//2
    m=np.zeros((im.height,im.width),bool)
    for i,(a,b) in enumerate(ground): m[oy+i*2*s:oy+(i+1)*2*s,ox+a*s:ox+(b+1)*s]=True
    a=np.asarray(im).copy(); e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1)); yy,xx=np.mgrid[0:im.height,0:im.width]
    a[m]=hx(cloth[0]); a[m&((xx+yy)%4==0)]=hx(cloth[2]); a[e]=hx(cloth[1]); im.paste(Image.fromarray(a))
def wall(im,d,bottom,seed=9):
    r=np.random.default_rng(seed)
    for row,y in enumerate(range(0,bottom,7)):
        for x in range(-6+(row%2)*7,im.width,14):
            c=["#543641","#4e323d","#5b3b45","#472d38"][int(r.integers(0,4))]; d.rectangle((x,y,x+12,y+5),fill=hx(c)); d.line((x,y,x+12,y),fill=hx("#6b4750"))
def banner(im,cx,top,n,cloth,length=55):
    d=ImageDraw.Draw(im); d.rectangle((cx-13,top,cx+13,top+2),fill=hx("#c98a45")); d.line((cx-13,top,cx+13,top),fill=hx("#ffce51")); d.line((cx-13,top+3,cx+13,top+3),fill=hx(INK))
    for y in range(top+3,top+3+length):
        for x in range(-11,12):
            k=y-(top+length-7)
            if k<0 or abs(x)<11-k*1.1: d.point((cx+x,y),fill=hx("#ffce51" if abs(x)==9 and k<1 else cloth[1] if abs(x)>=10 else cloth[0] if x<4 else cloth[3]))
    if n: e=emblem(n); im.paste(e,(cx-8,top+14),e)
# ---- the hall (3 pt, 130 x 164): banners, carpet and wall map in the colors of the guild's emblem
def hall(name,n,ground=True,lit=True,H=164):
    W=130; cloth=GUILDS[n]; im=Image.new("RGB",(W,H),hx("#4a2f3a")); d=ImageDraw.Draw(im); wall(im,d,120)
    d.rectangle((0,0,W,3),fill=hx("#2a1a22"))
    for x in(0,31,94,125): d.rectangle((x,0,x+4,120),fill=hx("#6b3f30")); d.line((x,0,x,120),fill=hx("#a86c40")); d.line((x+4,0,x+4,120),fill=hx("#3b2230"))
    a=np.asarray(im).astype(float); a[:37]*=.55; im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im); d.rectangle((0,37,W,40),fill=hx("#7a4a34")); d.line((0,37,W,37),fill=hx("#b57a48")); d.line((0,41,W,41),fill=hx("#2a1a22"))
    planks(im,(0,120,W,H),"#6b4034","#4d2c2e","#85523c",7,seed=4); d=ImageDraw.Draw(im); d.line((0,120,W,120),fill=hx(INK)); d.rectangle((0,116,W,119),fill=hx("#7a4a34")); d.line((0,116,W,116),fill=hx("#b57a48"))
    for y in range(121,H):
        w=34+(y-121)*.75; d.line((65-w,y,65+w,y),fill=hx(cloth[0]))
        for s in(-1,1): d.line((65+s*(w-3)-1,y,65+s*(w-3)+1,y),fill=hx("#ffce51"))
        if y%4==0: d.line((65-w+6,y,65+w-6,y),fill=hx(cloth[2]))
    d.rectangle((22,125,107,131),fill=hx("#8f5a40")); d.line((22,125,107,125),fill=hx("#d99a66")); d.rectangle((22,129,107,131),fill=hx("#5a3432")); d.line((22,132,107,132),fill=hx(INK))
    if lit: im=glow(im,65,86,66,42,"#ffb347",(.06,.07,.08))
    for cx in(18,111): banner(im,cx,44,n,cloth)
    d=ImageDraw.Draw(im); fx,fy,cw,ch=37,44,56,42
    d.rectangle((fx-3,fy-3,fx+cw+2,fy+ch+2),fill=hx(INK)); d.rectangle((fx-2,fy-2,fx+cw+1,fy+ch+1),fill=hx("#c98a45")); d.line((fx-2,fy-2,fx+cw+1,fy-2),fill=hx("#ffce51")); parchment(im,fx,fy,cw,ch,cloth,ground and SHAPES.get(n,GROUND))
    d=ImageDraw.Draw(im)
    if not lit: # nobody home: two cold candles on the step, everything in shadow
        a=np.asarray(im).astype(float); a=a*.5+np.array(hx("#1c1424"))*.25; im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im)
        for x in(50,80): d.rectangle((x-1,118,x+1,124),fill=hx("#b8a890")); d.line((x+1,118,x+1,124),fill=hx("#8a7a6c")); d.point((x,117),fill=hx(INK)); d.point((x+1,115),fill=hx("#6b5a66")); d.point((x,113),fill=hx("#5a4a58")); d.rectangle((x-3,125,x+3,125),fill=hx("#7a5a3a"))
    fade(im,H-7); save(im,name,6)
for n in("heron","ember","northgate","mossgate","starfall","riverbend"): hall("hall-"+n,n)
hall("hall-new","starfall",ground=False); hall("hall-dark",None,ground=False,lit=False)
# ---- where the members stand, six at most: soft shadows are part of the figures' layer, not the hall
def shadow(name,c):
    im=Image.new("RGBA",(21,5),(0,0,0,0)); ImageDraw.Draw(im).ellipse((1,1,19,3),fill=hx(c)+(150,)); im.resize((126,30),N).save(O+name+".png")
shadow("shadow","#1a0f18")
# ---- the guild street (4 pt, 98 x 92): one house per guild in the list
def dusk(W,H,night=False):
    im=sky(W,H,[(0,"#141a36"),(.45,"#2c2f5c"),(1,"#5a4a78")] if night else [(0,"#4a2f5a"),(.3,"#a85a6a"),(.55,"#f2a670"),(1,"#f7d08a")]); d=ImageDraw.Draw(im)
    if night:
        r=np.random.default_rng(8)
        for _ in range(26): d.point((int(r.integers(0,W)),int(r.integers(0,3)) if _<6 else int(r.integers(25,38))),fill=hx("#aab4e0")) # clear of the clock and the title
    hills(im,ridge(W,48,14,21),*(("#2a2850","#403c6c") if night else ("#8a4f62","#c9786a"))); return im
def paving(im,y0):
    d=ImageDraw.Draw(im); W,H=im.size; d.rectangle((0,y0,W,H),fill=hx("#8a5a50")); r=np.random.default_rng(4); d.line((0,y0,W,y0),fill=hx(INK))
    for y in range(y0+1,H,3):
        for x in range(-3+(y//3%2)*4,W,8): d.rectangle((x,y,x+6,y+1),fill=hx(["#9a6a5a","#8a5a50","#a87562"][int(r.integers(0,3))]))
def house(im,x,top,n,base,light=True,sign=True):
    d=ImageDraw.Draw(im); cloth=GUILDS[n]; w=23; roof,rl,wl,sh=cloth[0],cloth[5],cloth[6],cloth[7]
    d.rectangle((x-1,top+8,x+w+1,base),fill=hx(INK)); d.rectangle((x,top+8,x+w,base),fill=hx(wl)); d.rectangle((x+w-3,top+8,x+w,base),fill=hx(sh))
    for i in range(12):
        a=x-2+i; b=x+w+2-i; y=top+8-i; d.line((a,y,b,y),fill=hx(roof)); d.line((a,y,a+1,y),fill=hx(rl))
        if i%4==0: d.line((a+1,y,b-1,y),fill=mix(hx(roof),(0,0,0),.25))
    for q in(x,x+w): d.line((q,top+8,q,base),fill=hx("#7a4a34"))
    d.line((x,top+9,x+w,top+9),fill=hx("#7a4a34"))
    d.rectangle((x+7,base-15,x+16,base),fill=hx(INK)); d.rectangle((x+8,base-14,x+15,base),fill=hx("#6b3a30")); d.line((x+8,base-14,x+8,base),fill=hx("#a86c40")); d.point((x+14,base-7),fill=hx("#ffce51"))
    for wx in(x+2,x+18): d.rectangle((wx,base-12,wx+3,base-7),fill=hx(INK)); d.rectangle((wx+1,base-11,wx+2,base-8),fill=hx("#ffe08a" if light else "#3a3450"))
    if sign and n: e=emblem(n); im.paste(e,(x+4,base-37),e); d.line((x+3,base-38,x+20,base-38),fill=hx("#ffce51"))
def plot(im,x,w,base):
    """An empty plot: four stakes, a rope and a stack of planks. Room for a new guild."""
    d=ImageDraw.Draw(im); d.rectangle((x,base-5,x+w,base),fill=hx("#6f7a4a")); r=np.random.default_rng(6)
    for _ in range(w): q=int(r.integers(x,x+w)); d.line((q,base-5-int(r.integers(1,4)),q,base-4),fill=hx(["#8f9a5a","#5f6a40"][int(r.integers(0,2))]))
    for q in(x+3,x+w-3): d.rectangle((q-1,base-17,q+1,base),fill=hx(INK)); d.line((q,base-16,q,base),fill=hx("#c98a45"))
    for q in range(x+4,x+w-3): y=base-13+round(3*np.sin((q-x-3)/(w-6)*np.pi)); d.point((q,y),fill=hx("#f0dcb0")); d.point((q,y+1),fill=hx("#8a6a4a"))
    for i in range(3): d.rectangle((x+w//2-10+i*2,base-2-i*3,x+w//2+9-i*2,base-i*3),fill=hx(["#a86c40","#c98a45","#d99a58"][i])); d.line((x+w//2-10+i*2,base-i*3,x+w//2+9-i*2,base-i*3),fill=hx("#6b3f30"))
def street(name,who,night=False,fog=False,H=92):
    W=98; base=H-9; im=dusk(W,H,night); bare=np.asarray(im).copy()
    for (x,top),n in zip(((0,31),(25,36),(49,30),(74,37)),who):
        if n: house(im,x,top,n,base,not night)
    if None in who: plot(im,25,48,base)
    paving(im,base)
    if night: # shutters closed, one lantern left on
        a=np.asarray(im).astype(float); m=(np.asarray(im)!=bare).any(2); a[m]=a[m]*np.array((.50,.52,.78)); im=Image.fromarray(a.astype("uint8"))
        im=glow(im,49,base-12,22,18,"#ffc45a",(.10,.12,.16)); d=ImageDraw.Draw(im); d.rectangle((48,base-17,49,base),fill=hx(INK)); d.rectangle((46,base-22,51,base-17),fill=hx(INK)); d.rectangle((47,base-21,50,base-18),fill=hx("#ffe08a"))
    if fog:
        for y0,amp,seed,c,rim in((36,12,61,"#8f7488","#a88ba0"),(50,14,62,"#a58c9f","#c0a8b8"),(63,12,63,"#bba6b5","#d6c6d0")):
            top=ridge(W,y0,amp,seed,.45); a=np.asarray(im).copy(); yy,xx=np.mgrid[0:H,0:W]; top=(np.round(top/3)*3)[xx]
            a[(yy>=top+2)|((yy>=top)&((xx+yy)%2==0))]=hx(c); a[(yy==top+2)&(xx%7<5)]=hx(rim); im=Image.fromarray(a)
    fade(im,H-4); save(im,name,8)
F4=("heron","ember","northgate","mossgate")
street("street",F4); street("street-night",F4,night=True); street("street-fog",F4,fog=True); street("street-plot",("heron",None,None,"mossgate"))
# ---- at the door of one guild (4 pt, 98 x 86): closed by request, open to all, a letter once you asked
def door(name,n,state="closed",H=86):
    W=98; base=H-10; im=dusk(W,H); d=ImageDraw.Draw(im); c=GUILDS[n]
    for x,q in((-14,"ember" if n!="ember" else "heron"),(88,"mossgate" if n!="mossgate" else "heron")): house(im,x,34,q,base,sign=False)
    a=np.asarray(im).astype(float); a=a*.82+np.array(hx("#5a3450"))*.18; im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im)
    x0,x1,eave=15,82,43; d.rectangle((x0-1,eave,x1+1,base),fill=hx(INK)); d.rectangle((x0,eave,x1,base),fill=hx(c[6])); d.rectangle((x1-7,eave,x1,base),fill=hx(c[7])); r=np.random.default_rng(5)
    for _ in range(26): x,y=int(r.integers(x0+4,x1-12)),int(r.integers(eave+5,base-4)); d.line((x,y,x+3,y),fill=mix(hx(c[6]),hx(c[7]),.45))
    for i in range(18):
        a_,b_,y=x0-5+int(i*1.75),x1+5-int(i*1.75),eave+1-i; d.line((a_,y,b_,y),fill=hx(c[0])); d.line((a_,y,a_+2,y),fill=hx(c[5])); d.line((b_-2,y,b_,y),fill=hx(c[1]))
        if i%5==0: d.line((a_+2,y,b_-2,y),fill=hx(c[3]))
    d.line((x0-5,eave+2,x1+5,eave+2),fill=hx(INK))
    for x in(x0,x0+18,x1-18,x1-1): d.rectangle((x,eave+3,x+1,base),fill=hx("#7a4a34")); d.line((x,eave+3,x,base),fill=hx("#a86c40"))
    e=emblem(n); im.paste(e,(41,eave-15),e)
    for wx in(x0+5,x1-14): d.rectangle((wx,eave+11,wx+9,eave+23),fill=hx(INK)); d.rectangle((wx+1,eave+12,wx+8,eave+22),fill=hx("#ffd77a")); d.line((wx+4,eave+12,wx+4,eave+22),fill=hx("#7a4a34")); d.line((wx+1,eave+17,wx+8,eave+17),fill=hx("#7a4a34")); d.rectangle((wx-1,eave+24,wx+10,eave+25),fill=hx(c[0]))
    dx0,dx1,dt=39,58,eave+9; d.rectangle((dx0-2,dt-2,dx1+2,base),fill=hx(INK)); d.rectangle((dx0-1,dt-1,dx1+1,base),fill=hx("#8f5a36")); d.line((dx0-1,dt-1,dx1+1,dt-1),fill=hx("#d99a58"))
    if state=="open":
        d.rectangle((dx0,dt,dx1,base),fill=hx("#ffd77a")); d.rectangle((dx0+4,dt+4,dx1-4,base),fill=hx("#fff0b8"))
        for s,x in((1,dx0),(-1,dx1)): d.rectangle((min(x,x+s*4),dt,max(x,x+s*4),base),fill=hx("#6b3a30")); d.line((x+s*4,dt,x+s*4,base),fill=hx("#a86c40"))
    else:
        d.rectangle((dx0,dt,dx1,base),fill=hx("#6b3a30"))
        for x in range(dx0,dx1+1,4): d.line((x,dt,x,base),fill=hx("#4a2630")); d.line((x+1,dt,x+1,base),fill=hx("#8a5038"))
        d.line((48,dt,48,base),fill=hx(INK)); d.rectangle((dx0,dt+6,dx1,dt+7),fill=hx("#3b2230")); d.rectangle((dx0,base-7,dx1,base-6),fill=hx("#3b2230")); d.point((46,dt+16),fill=hx("#ffce51")); d.point((50,dt+16),fill=hx("#ffce51"))
    if state=="letter": d.rectangle((44,dt+8,53,dt+15),fill=hx(INK)); d.rectangle((45,dt+9,52,dt+14),fill=hx("#fff6df")); d.line((45,dt+9,48,dt+12),fill=hx("#c9b48a")); d.line((52,dt+9,49,dt+12),fill=hx("#c9b48a")); d.rectangle((48,dt+11,49,dt+12),fill=hx("#d9534f"))
    for x in(35,62): d.rectangle((x-1,dt+2,x+1,dt+7),fill=hx(INK)); d.rectangle((x,dt+3,x,dt+6),fill=hx("#ffe08a"))
    paving(im,base); d=ImageDraw.Draw(im); d.rectangle((35,base-1,62,base+1),fill=hx("#b09a94")); d.line((35,base-1,62,base-1),fill=hx("#dcc8bc")); d.rectangle((32,base+2,65,base+4),fill=hx("#9a847f")); d.line((32,base+2,65,base+2),fill=hx("#c9b4a8")); d.line((32,base+5,65,base+5),fill=hx(INK))
    im=glow(im,48,base-14,30 if state=="open" else 20,26,"#ffc45a",(.08,.10,.14) if state=="open" else (.05,.06,.08)); fade(im,H-4); save(im,name,8)
door("door-heron","heron"); door("door-letter","heron","letter"); door("door-ember","ember","open"); door("door-northgate","northgate")
# ---- the map table (3 pt, 130 x 124): the hall's map, taken down and read
def table(name,n,ground=True):
    W,H=130,124; c=GUILDS[n]; im=Image.new("RGB",(W,H)); planks(im,(0,0,W,H),"#6b4034","#4d2c2e","#7d4c3a",10,seed=12); a=np.asarray(im).astype(float)
    for y in range(36): a[y]*=.45+.55*(y//3*3)/36
    im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im); d.rectangle((9,37,122,113),fill=hx("#3b2230")); parchment(im,8,35,113,76,c,ground and GROUND,2)
    d=ImageDraw.Draw(im)
    for x in(8,120): # curled ends
        d.rectangle((x-2,33,x+2,112),fill=hx("#d4b67f")); d.line((x-2,33,x-2,112),fill=hx("#f4e4bd")); d.line((x+2,33,x+2,112),fill=hx("#a8824f")); d.rectangle((x-1,30,x+1,32),fill=hx("#6b3f30")); d.rectangle((x-1,113,x+1,115),fill=hx("#6b3f30"))
    if not ground: # a quill waits beside the ink
        for i in range(20): d.line((74+i,72-i,75+i+min(4,i//3),72-i),fill=hx("#f4ecdc")); d.point((74+i,72-i),fill=hx("#a8928a"))
        d.point((73,73),fill=hx(INK)); d.point((72,74),fill=hx(INK)); d.rectangle((50,66,59,75),fill=hx(INK)); d.rectangle((51,68,58,74),fill=hx("#3a4a7a")); d.rectangle((52,65,57,67),fill=hx("#c98a45")); d.line((51,68,51,74),fill=hx("#6a7ab5"))
    im=glow(im,65,72,74,50,"#ffc98a",(.05,.05,.06)); fade(im,H-6); save(im,name,6)
table("table-heron","heron"); table("table-blank","starfall",False)
# ---- the workshop (4 pt, 98 x 70): the guild's banner on its frame
def workshop(name,n):
    W,H=98,70; c=GUILDS[n]; im=Image.new("RGB",(W,H),hx("#4a2f3a")); d=ImageDraw.Draw(im); wall(im,d,60,5); a=np.asarray(im).astype(float)
    for y in range(24): a[y]*=.5+.5*(y//3*3)/24
    im=Image.fromarray(a.astype("uint8")); im=glow(im,49,42,46,30,"#ffb347",(.07,.08,.10)); d=ImageDraw.Draw(im); planks(im,(0,60,W,H),"#6b4034","#4d2c2e","#85523c",5,seed=4); d=ImageDraw.Draw(im); d.line((0,60,W,60),fill=hx(INK))
    for x in(27,70): d.rectangle((x-1,25,x+2,63),fill=hx(INK)); d.rectangle((x,26,x+1,62),fill=hx("#a86c40")); d.line((x,26,x,62),fill=hx("#d99a58"))
    d.rectangle((25,26,73,29),fill=hx(INK)); d.rectangle((26,27,72,28),fill=hx("#c98a45")); d.line((26,27,72,27),fill=hx("#ffce51"))
    d.rectangle((32,30,66,59),fill=hx(INK)); d.rectangle((33,30,65,58),fill=hx(c[0])); d.rectangle((56,30,65,58),fill=hx(c[3]))
    for x in(35,63): d.line((x,30,x,58),fill=hx("#ffce51"))
    for x in range(34,65,3): d.point((x,29),fill=hx("#fff6df")); d.point((x,57),fill=hx("#fff6df"))
    e=emblem(n); im.paste(e,(41,34),e)
    # thread on the left, a basket of cloth on the right
    d.rectangle((2,44,21,46),fill=hx("#8f5a36")); d.line((2,44,21,44),fill=hx("#d99a58")); d.line((2,47,21,47),fill=hx(INK))
    for i,g in enumerate(("heron","ember","mossgate","starfall")): x=3+i*5; d.rectangle((x,38,x+3,43),fill=hx(GUILDS[g][0])); d.line((x,38,x,43),fill=hx(GUILDS[g][5])); d.line((x,37,x+3,37),fill=hx("#e6cf9f"))
    for i,g in enumerate(("northgate","riverbend","ember")): d.ellipse((77+i*5,49-i%2*2,85+i*5,57),fill=hx(GUILDS[g][0])); d.line((79+i*5,50-i%2*2,81+i*5,50-i%2*2),fill=hx(GUILDS[g][5]))
    d.rectangle((76,54,95,64),fill=hx(INK)); d.rectangle((77,55,94,63),fill=hx("#a8743f"))
    for y in(57,60): d.line((77,y,94,y),fill=hx("#7a4f2f"))
    for x in range(79,94,4): d.line((x,55,x,63),fill=hx("#c9925a"))
    fade(im,H-5); save(im,name,8)
for n in("heron","starfall"): workshop("workshop-"+n,n)
# ---- two more faces for the lists, cut like the ones in Activity (17 x 17)
for n,f in {"you":"gold_cap__trail_jacket__daypack","jan":"straw_hat__rain_slicker__daypack"}.items():
    im=Image.open(Path(D).parent/f"prototype/map/assets/ui/avatar/large/{f}.png").convert("RGBA").resize((21,26),N); im.crop((2,1,19,18)).resize((272,272),N).save(O+f"face-{n}.png")
