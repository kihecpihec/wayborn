# Draws the Frontier scenes. Run: python3 design/places/frontier/build_frontier.py
# One drawn pixel is 4 pt (podium, peak, trailhead) or 3 pt (camps, ladder). Files are 2x: 8 or 6 image pixels each.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__); END="#202745"
SUNSET=[(0,"#1c2440"),(.18,"#36406b"),(.36,"#7a6a92"),(.48,"#d99a8f"),(.58,"#f5c79a"),(1,"#f5c79a")]
NIGHT=[(0,"#0e1630"),(.2,"#17264a"),(.4,"#234a6b"),(.55,"#3a7a86"),(1,"#3a7a86")]
DAWN=[(0,"#24386b"),(.2,"#4a6a9f"),(.38,"#9aa6c8"),(.5,"#f0c9b8"),(.6,"#ffe6b8"),(1,"#ffe6b8")]
DUSK=[(0,"#141b36"),(.25,"#232e55"),(.5,"#3f4c78"),(1,"#5a6590")]
STORM=[(0,"#2a3350"),(.25,"#3f4a6b"),(.5,"#66708f"),(1,"#8a93ab")]
# far hills, far rim, near hills, clouds, cloud top, cloud shade, rock tint and its strength
LOOK={"sunset":(SUNSET,"#8a7396","#c79aa0","#665a84","#efe2ea","#fff6f4","#b9a5c0",None,0),
 "night":(NIGHT,"#2f5a78","#8fd0d8","#22405f","#4a7a90","#7fb4bf","#355f78","#12264a",.38),
 "dawn":(DAWN,"#8a93b8","#dfc8cc","#6a76a0","#fff2ea","#ffffff","#cfc4d6","#fff0d8",.08),
 "dusk":(DUSK,"#36436e","#56649a","#2b365e","#59659a","#7480b0","#434f80","#141c3a",.42),
 "storm":(STORM,"#6f7996","#98a1b8","#5a6484","#a6aec2","#c3cad8","#8690a8","#39435f",.4)}
def tint(im,box,c,k):
    if not k: return
    a=np.asarray(im.crop(box)).astype(float); im.paste(Image.fromarray((a*(1-k)+np.array(hx(c))*k).round().astype("uint8")),box[:2])
def backdrop(W,H,look,base,s=1,stars="open"):
    """Sky and far hills. stars="edge" keeps them away from the header, tabs and switch."""
    st,far,rim,near,cl,ct,cs,_,_=LOOK[look]; im=sky(W,H,[(t*base/110*110/ H*1.9,c) if t<1 else (1,c) for t,c in st]); r=np.random.default_rng(2); d=ImageDraw.Draw(im)
    if look=="night":
        a=np.asarray(im).astype(float); q=np.random.default_rng(6)
        # two curtains of light: a bright lower edge, streaks that fade upwards
        for y0,amp,col,top,seed,n in((base-36*s,22*s,"#66e8b8","#4a8fd0",3,17*s),(base-52*s,18*s,"#5fd8d0","#8a7fe0",8,13*s)):
            ys=ridge(W,int(y0),amp,seed,.4); streak=np.repeat(q.random(W//2+1),2)[:W]
            for x in range(W):
                m=int(n*(.55+.6*streak[x]))
                for i in range(m):
                    y=ys[x]-i
                    if 0<=y<H: k=.62*(1-i/m)**1.3*(.55+.45*streak[x])*(min(1,max(.12,(x/W-(.36 if s==1 else .6))/.2)) if stars=="edge" else 1); a[y,x]=a[y,x]*(1-k)+np.array(mix(hx(col),hx(top),i/m))*k
        im=Image.fromarray(a.round().astype("uint8")); d=ImageDraw.Draw(im)
    if look in("sunset","night","dusk") and stars:
        for i in range(60 if stars=="edge" else 34):
            x,y=int(r.integers(0,W)),int(r.integers(1,int(base-34*s)))
            if stars=="edge" and (12*s<y<51*s or (y>=51*s and x<(44 if s==1 else 66)*s)): continue
            d.point((x,y),fill=hx("#8f9ac8" if look!="night" else "#d6ecff"))
    if look=="dawn": ell(im,int(W*.76),int(base-6*s),int(9*s),int(9*s),"#ffedc0"); ell(im,int(W*.76),int(base-6*s),int(7*s),int(7*s),"#fffbe6")
    if look in("dusk",): [im.putpixel((x,y),hx("#e6ebfa")) for x in range(W) for y in range(H) if (x-W*.2)**2+(y-base+34*s)**2<(6*s)**2 and (x-W*.2-3*s)**2+(y-base+36*s)**2>(5.4*s)**2]
    hills(im,ridge(W,int(base-6*s),34*s,41,.6),far,rim); hills(im,ridge(W,int(base+4*s),26*s,43,.6),near); d=ImageDraw.Draw(im)
    for x,y,w in((-5,-14,18),(82,-20,22),(76,-1,30)):
        x,y,w=int(x*s),int(base+y*s),int(w*s); d.rectangle((x,y,x+w,y+1),fill=hx(cl)); d.rectangle((x+3,y-1,x+w-6,y),fill=hx(ct)); d.line((x-2,y+2,x+w-4,y+2),fill=hx(cs))
    return im
def body(im,top,half,slope,look,cx=None,fade0=None,s=1,end=END):
    """The mountain itself: four facets that darken into the page color."""
    W,H=im.size; cx=W//2 if cx is None else cx; px=im.load(); fade0=top+16*s if fade0 is None else fade0
    lj,rj,rl,s2,s3=(ridge(H,0,a*s,q,z) for a,q,z in((9,78,.8),(9,79,.8),(20,77,.6),(18,80,.7),(18,81,.7))); tc,tk=LOOK[look][7:]
    for y in range(int(top),H):
        hw=half+(y-top)*slope; xl=round(cx-hw+lj[y]); xr=round(cx+hw+rj[y]); c=cx+rl[y]
        for x in range(max(0,xl),min(W,xr+1)):
            u=x-c; t4=(1 if x<c-22*s+s2[y] else 0) if u<0 else (2 if x<c+20*s+s3[y] else 3)
            t=min(1,max(0,(y-fade0)/(18*s))); base=hx(["#6a7ba3","#5b6b95","#46547c","#3a466c"][t4]); base=mix(base,hx(tc),tk) if tc else base
            dark=mix(hx(["#2b3559","#283153","#232b4b","#202745"][t4]),hx(end),min(1,max(0,(y-fade0-30*s)/(40*s)))*.7)
            tt=t if (x+y)%2 or t>=1 else max(0,t-.12); px[x,y]=mix(base,dark,round(tt*5)/5)
            if x in(xl,xr): px[x,y]=hx("#232b4b")
def rock(im,x0,x1,top,bottom,seed,trim,look,snow=3,s=1):
    """A carved step with snow on its edge and a colored trim."""
    q=np.random.default_rng(seed); px=im.load(); m=(x0+x1)//2; W,H=im.size; tc,tk=LOOK[look][7:]
    for x in range(max(0,x0),min(W,x1+1)):
        n=int(snow+q.integers(0,3)+(x%5==0)*2)
        for y in range(top,min(H,bottom-(0 if x0<x<x1 else 2))):
            lit=x<m-4*s+((y*7)%5); c=("#7d8fb5" if x<x0+7*s else "#6a7ba3") if lit else ("#53628a" if x<x1-6*s else "#465379")
            if y>bottom-8*s and (x+y)%2==0: c="#46547c"
            c=hx(c)
            if y-top<n: c=hx("#f4f8ff" if lit else "#c9d8ee")
            c=mix(c,hx(tc),tk*(.55 if y-top<n else 1)) if tc else c
            if x in(x0,x1): c=hx("#2a3358")
            px[x,y]=c
    d=ImageDraw.Draw(im); d.line((x0-1,top-1,x1+1,top-1),fill=hx(trim)); d.line((x0,top,x1,top),fill=hx(trim)); d.line((x0-1,top+1,x0-1,top+2),fill=hx("#2a3358")); d.line((x1+1,top+1,x1+1,top+2),fill=hx("#2a3358"))
    for _ in range(int((x1-x0)*(bottom-top)/110)):
        if bottom-3<=top+8: break
        x,y=int(q.integers(x0+3,max(x0+4,x1-5))),int(q.integers(top+8,bottom-2))
        if 0<=x<W and y<H: d.line((x,y,x+int(q.integers(1,4)),y),fill=mix(px[x,y],(20,24,50),.25))
def flag(d,x,y,h,c,light):
    d.line((x,y,x,y+h),fill=hx(INK)); d.line((x+1,y,x+1,y+h),fill=hx("#d99a58"))
    for i,w in enumerate((9,8,8,7,6)): d.line((x+2,y+1+i,x+2+w,y+1+i),fill=hx(c)); d.point((x+2+w,y+1+i),fill=hx(INK))
    d.line((x+2,y+1,x+9,y+1),fill=hx(light)); d.line((x+2,y+6,x+8,y+6),fill=hx(INK))
def bank(im,y0,h,seed,c,light,a=1.0):
    """A solid bank of cloud across the scene."""
    W=im.width; top=ridge(W,y0,h*.8,seed,.6); bot=ridge(W,y0+h,h*.5,seed+1,.6); px=im.load()
    for x in range(W):
        for y in range(max(0,top[x]),min(im.height,bot[x])): px[x,y]=mix(px[x,y],hx(light if y<top[x]+2 else c),a)
# ---- the podium at the summit (4 pt, whole phone 98 x 212)
STEPS=((3,33,104,3,"#c6deff"),(65,95,110,4,"#ffa579"),(33,65,94,5,"#ffce51"))
def podium(name,look="sunset",weather=None):
    W,H=98,212; im=backdrop(W,H,look,108,stars="edge"); body(im,109,42,.95,look,fade0=125)
    for x0,x1,t,sd,tr in STEPS: rock(im,x0,x1,t,135,sd,tr,look,snow=6 if weather=="snow" else 5 if look=="night" else 3)
    d=ImageDraw.Draw(im)
    if weather=="flags":
        for x,t,c,l in((17,103,"#5f8fe0","#b9d6ff"),(48,93,"#e8a92e","#ffe6a0"),(79,109,"#d9684a","#ffb594")): flag(d,x,t-20,19,c,l)
    if weather is None or weather=="none":
        for cx,y in((18,103),(49,93),(80,109)): d.line((cx-8,y,cx+8,y),fill=hx("#8c97b8"))
    if weather=="mist":
        bank(im,82,7,21,"#8a86ab","#b5aac4",.9); bank(im,97,9,24,"#8b8fb8","#c4c0d8",.9); bank(im,115,11,27,"#6b76a5","#a3a9cc",.94); bank(im,130,7,31,"#3a4673","#59659a",1)
    if weather=="clouds":
        bank(im,100,6,33,"#4a5788","#7480b0",.92); bank(im,113,9,36,"#3f4b7a","#6874a6",.94); bank(im,126,10,39,"#2f3a63","#4c598c",1)
    if weather=="snow":
        q=np.random.default_rng(12)
        for _ in range(120):
            x,y=int(q.integers(0,W)),int(q.integers(62,134)); d.point((x,y),fill=hx("#f4f8ff"))
            if q.random()<.3: d.point((x+1,y),fill=hx("#dfe6f4"))
    save(im,name,8)
podium("podium-local"); podium("podium-national","night"); podium("podium-dawn","dawn","flags"); podium("podium-mist","sunset","mist"); podium("podium-clouds","dusk","clouds"); podium("podium-storm","storm","snow")
# ---- one peak for one result (4 pt): the flat top is at row 86
def peak(name,look="sunset",banner=True):
    W,H=98,212; im=backdrop(W,H,look,96,stars="edge"); body(im,87,22,1.15,look,fade0=100); rock(im,26,72,86,108,9,"#ffce51" if banner else "#c6deff",look,snow=4)
    d=ImageDraw.Draw(im)
    if banner: flag(d,65,66,19,"#e8a92e","#ffe6a0")
    save(im,name,8)
peak("peak"); peak("peak-night","night"); peak("peak-plain","sunset",False); peak("peak-dusk","dusk",False)
# ---- the league camps (3 pt, whole phone 130 x 282): the one above, yours, the one below
def camps(name,look,up=True,down=True):
    W,H=130,282; s=4/3; im=backdrop(W,H,look,132,s,"edge"); d=ImageDraw.Draw(im)
    body(im,128,34,1.0,look,cx=70,fade0=164,s=s)
    plain=np.asarray(im).copy()
    # the wall behind your camp rises to the next one
    if up: rock(im,101,132,112,172,14,"#ffce51",look,3,s)
    rock(im,18,112,148,172,15,"#eef4ff",look,4,s)
    if down: rock(im,-2,24,157,176,16,"#8c97b8",look,3,s)
    d=ImageDraw.Draw(im)
    if up:
        for x in(108,114): d.line((x,113,x,147),fill=hx("#a86c40")); d.line((x+1,113,x+1,147),fill=hx(INK))
        for y in range(116,147,5): d.line((108,y,114,y),fill=hx("#dba066")); d.line((109,y+1,114,y+1),fill=hx("#5a3a34"))
    a=np.asarray(im).astype(float); yy,xx=np.mgrid[0:H,0:W]; t=np.clip((yy-160)/7,0,1); t=np.where((xx+yy)%2==0,t,np.clip(t-.12,0,1)); t=(np.round(t*5)/5)[...,None]
    im=Image.fromarray((a*(1-t)+plain*t).round().astype("uint8"))
    save(im,name,6)
camps("camps","night"); camps("camps-guild","sunset")
# ---- all seven leagues on one mountain (3 pt, whole phone 130 x 282)
LEDGES=[(30,104),(18,96),(32,112),(14,100),(28,118),(10,104),(20,124)]   # Legend first: first and last column
def ladder(name,current,look="sunset"):
    W,H=130,282; s=4/3; im=backdrop(W,H,look,96,s); px=im.load(); lj,rj,rl=(ridge(H,0,a,q,z) for a,q,z in((9,78,.75),(9,79,.75),(16,77,.5))); snow=ridge(W,51,9,5,.8)
    for y in range(37,H):
        hw=min((y-37)*1.7+2,38+(y-60)*.34) if y<62 else 38+(y-60)*.34
        for x in range(max(0,round(65-hw+lj[y]*min(1,(y-37)/20))),min(W,round(65+hw+rj[y]*min(1,(y-37)/20))+1)):
            left=x<65+rl[y]; t=min(1,(y-60)/190) if y>60 else 0; c=mix(hx("#46547f" if left else "#38456f"),hx("#2a3459" if left else "#242d50"),round(t*6)/6)
            px[x,y]=hx("#eef4ff" if left else "#b9c8e4") if y<snow[x] and y<56 else c
    d=ImageDraw.Draw(im)
    tones=["#ff873f","#cd86ff","#42caff","#52ead1","#ffcd36","#c5ddff","#ffa865"]; tops=[76+27*i for i in range(7)]
    for i in range(6):   # a stepped trail between the ledges
        x0=LEDGES[i][1]-6 if i%2 else LEDGES[i][0]+6; x1=LEDGES[i+1][1]-6 if i%2 else LEDGES[i+1][0]+6
        for j,y in enumerate(range(tops[i]+5,tops[i+1]-1,3)): x=round(x0+(x1-x0)*(j/7)); d.line((x,y,x+3,y),fill=hx("#8c97b8"))
    for i,(x0,x1) in enumerate(LEDGES):
        on=i==current; t=tops[i]
        for y,c in((t,"#f4f8ff"),(t+1,"#c9d8ee"),(t+2,"#7d8fb5"),(t+3,"#6a7ba3"),(t+4,"#53628a")): d.line((x0+(y-t)//2,y,x1-(y-t)//2,y),fill=hx(tones[i] if on and y<t+2 else c))
        d.line((x0+3,t+5,x1-3,t+5),fill=hx("#1b2140"))
        q=np.random.default_rng(i)
        for _ in range(16): x=int(q.integers(x0+3,x1-4)); d.line((x,t+2,x,t+2+int(q.integers(0,2))),fill=hx("#dfe9f8"))
    save(im,name,6); return tops
ladder("ladder-player",5); ladder("ladder-guild",4)
# ---- the foot of the mountain (4 pt): seven stops on the trail, first and lowest at the left
STOPS=[(17,87),(39,81),(62,74),(41,64),(59,54),(44,44),(52,32)]
def trailhead(name,look="sunset",sign=None,low=False,far=False):
    W,H=98,212; im=backdrop(W,H,look,92 if not far else 80,stars="edge"); d=ImageDraw.Draw(im)
    if not far:
        t0,k=(55,1.25) if low else (33,.92); fy=lambda y: round(55+(y-33)*.62) if low else y
        body(im,t0,4,k,look,cx=51,fade0=86); px=im.load(); r=ridge(W,t0+13,16,5,.8)
        for x in range(W):
            for y in range(t0,r[x]):
                if abs(x-51)<=4+(y-t0)*k+1: px[x,y]=hx("#eef4ff") if x<49+((y*3)%4) else hx("#b9c8e4")
        d=ImageDraw.Draw(im)
        for (x0,y0),(x1,y1) in zip(STOPS,STOPS[1:]):
            y0,y1=fy(y0),fy(y1); n=max(abs(x1-x0),abs(y1-y0))
            for i in range(0,n+1):
                if i%4<3: x=round(x0+(x1-x0)*i/n); y=round(y0+(y1-y0)*i/n); d.line((x,y,x+1,y),fill=hx("#ffe6a0"))
    else:
        for y0,c,l,sd in((86,"#a58fb0","#e0c4cc",51),(93,"#7a76a4","#b0a4c4",54),(99,"#565f90","#8089b5",57)): bank(im,y0,60,sd,c,l,1)
    # the meadow in front
    hills(im,ridge(W,99,3,11),"#3d5a5a","#7fae8a"); hills(im,ridge(W,105,3,13),"#2c4650"); hills(im,ridge(W,111,2,15),END); d=ImageDraw.Draw(im); q=np.random.default_rng(4)
    for _ in range(60): x,y=int(q.integers(0,W)),int(q.integers(101,109)); d.line((x,y,x,y-int(q.integers(0,2))),fill=hx(["#7fae8a","#5a8a74","#a8d3a8"][int(q.integers(0,3))]))
    if sign:
        x=sign; d.rectangle((x,72,x+2,106),fill=hx("#8f5a36")); d.line((x,72,x,106),fill=hx("#d99a58")); d.line((x+3,72,x+3,106),fill=hx(INK))
        for y,dx,w in((74,-9,20),(82,-4,21),(90,-10,19)):
            d.rectangle((x+dx,y,x+dx+w,y+5),fill=hx(INK)); d.rectangle((x+dx+1,y+1,x+dx+w-1,y+4),fill=hx("#b57a48")); d.line((x+dx+1,y+1,x+dx+w-1,y+1),fill=hx("#e8b47a"))
            for i in range(4,w-4,2): d.point((x+dx+i,y+3),fill=hx("#6b3f30"))
    save(im,name,8)
trailhead("trailhead"); trailhead("trailhead-low",low=True); trailhead("trailhead-sign",sign=72,low=True); trailhead("trailhead-away",far=True,sign=72)
# ---- a guild's standard (3 pt, 22 x 34): the emblem on a pole
def standard(n):
    im=Image.new("RGBA",(22,34),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((10,2,12,33),fill=hx(INK)); d.line((11,2,11,33),fill=hx("#d99a58")); d.rectangle((2,2,19,4),fill=hx(INK)); d.line((3,3,18,3),fill=hx("#d99a58")); d.point((2,3),fill=hx("#ffce51")); d.point((19,3),fill=hx("#ffce51"))
    e=spr(f"assets/guilds/emblem-{n}.png",12); im.alpha_composite(e,(3,4)); im.resize((22*6,34*6),N).save(O+f"standard-{n}.png")
for n in("heron","northgate","mossgate","ember"): standard(n)
# ---- the approved Map frame behind the standing sheet, without its status bar
im=Image.open(D+"frontier-review/review/08.png").convert("RGB"); ImageDraw.Draw(im).rectangle((0,0,779,107),fill=im.getpixel((8,100))); im.save(O+"map-behind.png")
