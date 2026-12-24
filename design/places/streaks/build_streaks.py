# Draws the cairn scenes, stones and small art. Run: python3 design/places/streaks/build_streaks.py
# One drawn pixel is 3 pt. Files are 2x: 6 image pixels each.
import sys; from pathlib import Path; H0=Path(__file__).resolve().parent; sys.path.insert(0,str(H0.parent))
from pixel import *
O=art_folder(__file__); W,H=130,282; GROUND=170
def lerp(a,b,t): return mix(hx(a),hx(b),t)
def px(c): return "#%02x%02x%02x"%tuple(c)
# ---- the seven stones of a hill, always in this order: name, width, height, face, light, shade, dark
STONES=[("slate",58,14,"#929bb8","#bcc5dc","#6d7597","#4b5175"),("granite",49,12,"#b3a9ba","#d9d1dc","#8a7f97","#625872"),("moss",42,12,"#9fb091","#c9d6ae","#76896f","#4f6353"),
 ("river",36,12,"#93b7cb","#c8e2ea","#6b8fae","#476888"),("sandstone",30,11,"#e3b97c","#fbdfa6","#bf8d58","#8f6245"),("red",24,11,"#dc9880","#f9c7a6","#b56d62","#84464c"),("white",18,16,"#f1ebf7","#ffffff","#cdc0e2","#9a8bbd")]
CUT=[((4,3,1,1,0,0,0,1,0,0,1,1,2,4),(3,1,1,0,0,1,1,0,0,0,0,1,1,3)),((2,1,0,0,1,0,0,0,0,1,1,3),(5,4,2,1,1,0,0,0,1,1,2,2)),((5,3,3,1,0,0,0,1,1,1,2,3),(2,0,0,0,0,1,1,1,0,0,1,3)),
 ((1,1,0,0,0,1,1,0,0,1,2,2),(4,3,1,1,0,0,0,0,1,2,2,3)),((4,2,2,1,0,0,0,0,1,1,2),(1,0,0,0,1,1,0,0,0,1,3)),((1,0,0,0,1,1,0,0,1,2,3),(3,3,1,0,0,0,0,1,1,1,1))]
def shape(w,h,i):
    """left and right edge per row: worn blocks with a flat top and bottom, never symmetrical"""
    return [(CUT[i][0][y],w-1-CUT[i][1][y]) for y in range(h)]
def white(w,h):
    """the white stone stands upright, with facets"""
    top=[(9,10),(8,11),(7,12),(6,13),(5,13),(4,14),(4,14),(3,15),(3,15),(2,15),(2,16),(1,16),(1,16),(1,16),(2,15),(3,14)]
    return top[:h]
def stone(i,sun=False):
    n,w,h,c,li,sh,dk=STONES[i]; e=white(w,h) if n=="white" else shape(w,h,i); im=Image.new("RGBA",(w,h),(0,0,0,0)); q=im.load(); r=np.random.default_rng(i+3); A=lambda s:hx(s)+(255,)
    if sun: c,li,sh=px(lerp(c,"#ffd98a",.22)),px(lerp(li,"#fff3c4",.6)),px(lerp(sh,"#d98a6a",.18))
    jag=np.random.default_rng(70+i).integers(0,2,w+4)
    for y,(a,b) in enumerate(e):
        side=b-round(w*.13)-(h-y)//3+(y%3==1)                  # the face that turns away from the sun
        for x in range(a,b+1):
            s=c
            if y<=1+jag[x//3] and x<b-2: s=li
            elif x>=side: s=sh
            if y==3+jag[x//3] and w*.12<x<w*.3: s=li
            if y>=h-3+jag[(x+5)//4]: s=sh if x<side else dk
            if y>=h-1 or (x>=b and y>2): s=dk
            if x<=a+(y<h//2) and 1<y<h-3: s=li
            q[x,y]=A(s)
    if n=="white":
        for y,(a,b) in enumerate(e):
            m=9+(y>6)+(y>11)
            for x in range(a+1,b):
                if x>=m: q[x,y]=A(sh if x<b-1 else dk) if y<h-2 else A(dk)
                if x==m-1 and y<9: q[x,y]=A("#ffffff")
        for x,y in((5,8),(5,9),(6,7),(4,11)): q[x,y]=A("#d9f2f5")
        for x,y in((11,6),(12,8),(12,9),(13,11)): q[x,y]=A("#e6b9d6")
    elif n=="moss":
        for x in range(w):
            k=int(2.2+1.8*np.sin(x*.55+1)+r.integers(0,2)); a0=next((y for y in range(h) if e[y][0]<=x<=e[y][1]),h)
            if x<w*.42 or x>w*.74:
                for y in range(a0,min(h-4,a0+max(1,k))): q[x,y]=A("#6f9a4e" if y>a0 else "#a9cf68")
    elif n=="river":
        for x in range(w):
            y=h-5+(x>w*.55)-(x>w*.85)
            if e[y][0]<x<e[y][1]: q[x,y]=A("#e9f6f6" if x<w*.8 else li)
    elif n=="sandstone":
        for y,g in((h-5,.7),(3,.35)):
            for x in range(w):
                if e[y][0]+2<x<e[y][1]-2 and r.random()<g: q[x,y]=A(sh if y>4 else li)
    crack={"slate":((8,5),(9,6),(9,7),(10,8),(12,8),(49,3),(48,4),(48,5),(46,6)),"granite":((40,4),(39,5),(39,6),(37,7)),"sandstone":(),"red":((4,4),(5,5),(5,6)),"river":((5,3),(6,4),(6,5))}.get(n,())
    for x,y in crack: q[x,y]=A(dk if n!="river" else sh)
    if n=="granite":
        for _ in range(30):
            x,y=int(r.integers(3,w-4)),int(r.integers(3,h-3))
            if not(w*.32<x<w*.68): q[x,y]=A((sh,li,dk)[int(r.integers(0,3))])
    if n=="slate":
        for x,y in((13,3),(14,3),(15,3),(44,9),(45,9),(46,9)): q[x,y]=A(sh)
        for x,y in((3,9),(4,9),(4,10),(5,10),(51,2),(52,2),(53,3)): q[x,y]=A("#8fae6a")
    out=Image.new("RGBA",(w+2,h+2),(0,0,0,0)); o=out.load()
    for y in range(h+2): # ink outline
        for x in range(w+2):
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
                X,Y=x-1+dx,y-1+dy
                if 0<=X<w and 0<=Y<h and q[X,Y][3] and not(0<=x-1<w and 0<=y-1<h and q[x-1,y-1][3]): o[x,y]=hx(INK)+(255,)
    out.alpha_composite(im,(1,1)); return out
def up(im,k=6): return im.resize((im.width*k,im.height*k),N)
def variants(i):
    s=stone(i); a=np.asarray(s).copy(); m=a[...,3]>0; pad=np.pad(m,1); core=pad[1:-1,1:-1]&pad[:-2,1:-1]&pad[2:,1:-1]&pad[1:-1,:-2]&pad[1:-1,2:]; edge=m&~core; Y,X=np.mgrid[0:m.shape[0],0:m.shape[1]]
    n=STONES[i][0]; up(s).save(O+f"stone-{i+1}-{n}.png"); up(stone(i,True)).save(O+f"stone-{i+1}-{n}-sun.png")
    g=np.zeros_like(a); g[core]=(247,242,253,205); g[edge]=(*hx("#7d6fa3"),255); up(Image.fromarray(g)).save(O+f"stone-{i+1}-next.png"); up(part(s,Image.fromarray(g),.6)).save(O+f"stone-{i+1}-part.png")          # today's place, still empty
    g=np.zeros_like(a); g[core]=(*hx(STONES[i][3]),190); ys_,xs_=np.nonzero(edge); o_=np.argsort(np.arctan2((ys_-ys_.mean())/m.shape[0],(xs_-xs_.mean())/m.shape[1])); on=(np.arange(len(o_))//4)%2==0; g[ys_[o_][on],xs_[o_][on]]=(*hx("#2b2140"),255); up(Image.fromarray(g)).save(O+f"stone-{i+1}-pending.png") # waiting to sync: the dashed edge used everywhere
def part(im,ghost,share):
    """today's stone fills from the left as the minutes come in"""
    cut=round(im.width*share); out=ghost.copy(); d=out.load()
    for y in range(im.height):
        e=cut+(1 if y<im.height//2 else 0)-(y%3==2)                      # a broken edge, so the weekday stays readable across it
        for x in range(e):
            c=im.getpixel((x,y)); d[x,y]=c if x<e-1 or not c[3] or c[:3]==hx(INK) else mix(c[:3],hx("#8a5a3c"),.4)+(255,)
    return out
# ---- where each stone sits on the hill: x of its left edge and y of its top, outline included
def stack(cx=66,ground=GROUND,which=range(7),jit=(0,1,-1,1,-1,0,0)):
    y=ground+2; out={}
    for i in which:
        w,h=STONES[i][1]+2,STONES[i][2]+2; y-=h-1; out[i]=(round(cx+jit[i]-w/2),y);
    return out
# ---- the valley, clear and in full sun; every earlier morning is this one under mist
def ellp(d,cx,cy,rx,ry,c): d.ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=hx(c))
SKY0=[(0,"#1f2650"),(.30,"#3d4079"),(.52,"#6b629a"),(.72,"#b98bb0"),(.88,"#eab0a8"),(1,"#f7cdb0")]
SKY7=[(0,"#1f5189"),(.30,"#2a639b"),(.52,"#5590bd"),(.72,"#b5d0d6"),(.88,"#ffe0a4"),(1,"#fff2c8")]
def morning(d):
    t=d/7; im=sky(W,120,[(a,px(lerp(c0,c1,t))) for (a,c0),(_,c1) in zip(SKY0,SKY7)]); out=Image.new("RGB",(W,H),lerp("#dcd5ec","#fdeedd",t)); out.paste(im,(0,0)); im=out; dr=ImageDraw.Draw(im); r=np.random.default_rng(11)
    for _ in range(46): # the last stars go out one morning at a time
        x,y,k=int(r.integers(2,W-2)),int(r.integers(3,66)),r.random()
        if k>t*1.5+.05 and (y<5 or y>49 or 88<x<104 and y>36): dr.point((x,y),fill=lerp(px(im.getpixel((x,y))),"#ffffff",.75-.5*t))
    # long clouds, lit from below
    for x,y,w in((70,62,34),(96,70,26),(-6,74,26),(40,80,22)):
        a,b,c=px(lerp("#8f7bb0","#ffffff",t)),px(lerp("#d99ab0","#fff6e0",t)),px(lerp("#f6b9a4","#ffe2a8",t)); dr.rectangle((x+5,y-2,x+w-9,y-1),fill=hx(a)); dr.rectangle((x,y,x+w,y),fill=hx(b)); dr.rectangle((x+3,y+1,x+w-6,y+1),fill=hx(c))
    # the sun waits in the saddle between two mountains
    sy={5:109,6:102,7:91}.get(d,120)
    if d>=2: im=glow(im,27,min(sy,103),18+4*d,10+3*d,"#ffd27a",(.10,.12,.16)); dr=ImageDraw.Draw(im)
    if d>=5: ellp(dr,27,sy,10,10,"#ffd36b"); ellp(dr,27,sy,8,8,"#ffe9a6"); ellp(dr,26,sy-1,5,5,"#fffbe6")
    # far snow mountains
    P=[(0,96),(8,88),(14,96),(22,103),(31,104),(38,95),(46,83),(53,73),(58,79),(64,75),(72,86),(80,82),(88,90),(97,80),(104,74),(112,83),(121,78),(130,88)]
    ys=np.interp(np.arange(W),*zip(*P)).round().astype(int); far,rock,snow,shade=(px(lerp(a,b,t)) for a,b in(("#7a74a8","#8fb2cc"),("#69649b","#7a9dbd"),("#d6c9e6","#ffffff"),("#a39bc8","#c3d9e6")))
    tops=[i for i,(x,y) in enumerate(P) if 0<i<len(P)-1 and y<P[i-1][1] and y<P[i+1][1]]; q=np.random.default_rng(2)
    for x in range(W): dr.line((x,ys[x],x,130),fill=hx(far))
    for i in tops: # snow and rock, lit where they face the sun; the ridge between them wanders down
        X,Y=P[i]; l,rr=P[i-1][0],P[i+1][0]; line={y:X+(y-Y)*.30+(1 if (y//3)%2 else -1)*((y-Y)>3) for y in range(60,131)}
        for x in range(l,min(W,rr+1)):
            n=Y+max(0,int((95-Y)*.72-abs(x-X)*.30+q.integers(-1,2)))
            for y in range(ys[x],131):
                lit=x<=line[y]
                if y<=n: im.putpixel((x,y),hx(snow if lit else shade))
                elif not lit and x-line[y]<(y-Y)*.55+2: im.putpixel((x,y),hx(rock))
    # blue hills
    a=ridge(W,102,12,8,.5); b=ridge(W,111,9,19,.5)
    hills(im,a,px(lerp("#625f96","#6f9bb0",t)),px(lerp("#8f86b8","#a9cbd0",t))); hills(im,b,px(lerp("#4f5488","#4f8593",t)),px(lerp("#7a78a8","#8fc0b4",t)))
    if d>=5: im=glow(im,27,104,40,20,"#ffdf9a",(.08,.10,.10))
    T=lambda c,k=.42:px(lerp(c,"#5a5a94",k*(1-t)))           # everything nearer takes the cool of an early hour
    dr=ImageDraw.Draw(im)
    # the lake
    for y in range(120,176):
        k=(y-120)/50; dr.line((0,y,W,y),fill=mix(hx(T("#a8d8dc")),hx(T("#2f7f9c")),min(1,k*1.25)//.125*.125))
    if d>=5:
        q=np.random.default_rng(7)
        for y in range(122,160,2): x=27+int(q.integers(-3,4)); w=int(2+(y-120)*.10+q.integers(0,4)); dr.line((x-w,y,x+w,y),fill=hx("#fff0b8" if y%4 else "#ffe08f"))
    q=np.random.default_rng(4)
    for _ in range(46): x,y=int(q.integers(0,100)),int(q.integers(126,164)); dr.line((x,y,x+int(q.integers(2,6)),y),fill=hx(T("#d3f0ea") if q.random()<.5 else T("#4f9db3")))
    # far shore: woods, meadow and the village
    sh=ridge(W,121,5,23,.5)
    for x in range(W): dr.line((x,sh[x],x,125),fill=hx(T("#4f8a5c"))); dr.point((x,sh[x]),fill=hx(T("#a2cf78"))); dr.point((x,126),fill=hx(T("#d9c48f")))
    for x in list(range(0,14,3))+[41,44,47,50]: pine(im,x,112+(x*5)%4,124,3,T("#2f6350"),T("#5d9a68"),x)
    dr=ImageDraw.Draw(im)
    # the castle on its cliff, right
    for y in range(110,166):
        x0=round(97+3.2*np.sin(y*.33)-(y-110)*.05+max(0,113-y)*3); c=T("#8a8296"); dr.line((x0,y,W,y),fill=hx(c)); dr.line((x0,y,x0+1,y),fill=hx(T("#c9bfc6")))
        if y%7<2: dr.line((x0+4+(y*5)%9,y,x0+9+(y*5)%11,y),fill=hx(T("#6a6280")))
        if y%5==0: dr.line((W-12-(y*3)%8,y,W-5,y),fill=hx(T("#6a6280")))
    top=ridge(W,111,3,6)
    for x in range(100,W): dr.line((x,top[x]-1,x,top[x]+2),fill=hx(T("#4f8a5c"))); dr.point((x,top[x]-1),fill=hx(T("#a2cf78")))
    st,sl,sd,rf,rl=T("#e3d6c6"),T("#fff3dc"),T("#b3a2a4"),T("#b5483f"),T("#e07a5a")
    def tower(x,y0,w,y1,cone=True):
        dr.rectangle((x-1,y0-1,x+w,y1),fill=hx(T("#4a3f58"))); dr.rectangle((x,y0,x+w-1,y1),fill=hx(st)); dr.line((x,y0,x,y1),fill=hx(sl)); dr.line((x+w-1,y0,x+w-1,y1),fill=hx(sd))
        if cone:
            for i in range(w//2+4): dr.line((x+w//2-i*(w/2+1.2)/(w//2+3),y0-(w//2+4)+i,x+w//2+i*(w/2+.6)/(w//2+3),y0-(w//2+4)+i),fill=hx(rf)); dr.point((round(x+w//2-i*(w/2+1.2)/(w//2+3)),y0-(w//2+4)+i),fill=hx(rl))
        dr.rectangle((x+w//2-(w>5),y0+3,x+w//2,y0+5),fill=hx("#ffe08a" if d<6 else T("#5a3a4a")))
    dr.rectangle((106,101,125,110),fill=hx(st)); dr.line((106,101,125,101),fill=hx(sl)); [dr.point((x,100),fill=hx(st)) for x in range(106,126) if x%3]; dr.rectangle((114,105,117,110),fill=hx(T("#5a3a4a")))
    tower(103,98,5,111); tower(121,95,6,111); tower(111,92,5,101); dr=ImageDraw.Draw(im); dr.line((113,79,113,84),fill=hx(T("#4a3f58"))); dr.polygon([(114,79),(119,80),(114,82)],fill=hx("#ffce51"))
    for i,(x,t0,b0,h) in enumerate(((101,119,134,4),(108,117,136,5),(116,121,140,5),(124,116,138,6),(103,133,150,5),(112,136,154,6),(121,134,154,6),(129,130,152,6))): pine(im,x,t0,b0,h,T("#2f6350"),T("#5d9a68"),i+30)
    dr=ImageDraw.Draw(im)
    # the island with its chapel, left
    for i,(rx,ry,c) in enumerate(((17,4,"#2f6350"),(16,3,"#4f8a5c"),(13,2,"#8fbf6a"))): ellp(dr,22,140-i,rx,ry,T(c))
    dr.line((8,143,36,143),fill=hx(T("#d9c48f")));
    for i,(x,t0,h) in enumerate(((9,128,3),(13,125,4),(34,127,4),(30,129,3))): pine(im,x,t0,140,h,T("#2f6350"),T("#6aa86c"),i+60)
    dr=ImageDraw.Draw(im); dr.rectangle((19,128,30,138),fill=hx(T("#4a3f58"))); dr.rectangle((20,129,29,137),fill=hx(st)); dr.line((28,129,28,137),fill=hx(sd)); dr.line((29,129,29,137),fill=hx(sd))
    for i in range(4): dr.line((19+i,128-i,30-i,128-i),fill=hx(rf)); dr.point((19+i,128-i),fill=hx(rl))
    for x in(23,26): dr.rectangle((x,132,x,134),fill=hx("#ffe08a"))
    dr.rectangle((15,121,20,138),fill=hx(T("#4a3f58"))); dr.rectangle((16,121,19,137),fill=hx(st)); dr.line((16,121,16,137),fill=hx(sl)); dr.line((19,121,19,137),fill=hx(sd)); dr.rectangle((17,124,18,126),fill=hx("#ffe08a"))
    for i in range(8): w=i*.38; dr.line((round(17.5-w),113+i,round(17.5+w),113+i),fill=hx(T("#6f4a72"))); dr.point((round(17.5-w),113+i),fill=hx(T("#b98bb0")))
    dr.line((17,110,17,113),fill=hx("#ffce51")); dr.point((16,111),fill=hx("#ffce51")); dr.point((18,111),fill=hx("#ffce51"))
    for y in range(144,152): # its reflection
        for x in range(12,34):
            if (x*3+y*5)%7<3 and abs(x-22)<11-(y-144): im.putpixel((x,y),hx(T("#3f7f86")))
    if d>=6:
        dr=ImageDraw.Draw(im); bx,by=-38,2; B=lambda *v:tuple(k+(by if j%2 else bx) for j,k in enumerate(v)); dr.line(B(39,151,49,151),fill=hx(T("#4a3040"))); dr.line(B(40,152,48,152),fill=hx(T("#8f5a36"))); dr.line(B(40,150,48,150),fill=hx(T("#d99a58"))); dr.rectangle(B(43,146,45,149),fill=hx("#c95a4c")); dr.rectangle(B(43,144,45,145),fill=hx("#f1c9a0")); dr.line(B(46,148,51,152),fill=hx(T("#d99a58"))); dr.line(B(36,154,53,154),fill=hx(T("#d3f0ea")))
    if d==7:
        for x,y in((78,52),(86,47),(97,55),(112,50)): dr.point([(x-2,y-1),(x-1,y),(x,y+1),(x+1,y),(x+2,y-1)],fill=hx("#3d4a78"))
    return im
# ---- mist: banks of cloud, each with a lit edge and a soft underside
MIST=(88,97,104,113,122,135,150,176)
def puffs(seed,y,amp,w=W):
    """one bank: heaps of round cloud with quiet stretches between them"""
    r=np.random.default_rng(seed); out=[]; x=-8.; ph=r.uniform(0,6.28); f=r.uniform(.045,.075)
    while x<w+8:
        e=.5+.5*np.sin(x*f*2+ph); rad=r.uniform(.45,.75)*amp+e*amp*.75; out.append((x,y+amp*.9-e*amp*.55+r.uniform(-1,1),rad*1.25,rad)); x+=rad*r.uniform(.75,1.15)
    r.shuffle(out); return out
def heap(a,P,body,lit,sh,al=1.,foot=None,H1=H):
    """draw a bank into a float array: every puff has a lit crown and a soft lower side"""
    Y,X=np.mgrid[0:a.shape[0],0:a.shape[1]]; m=np.zeros(a.shape[:2],bool); c=np.zeros(a.shape); foot=foot if foot is not None else max(p[1] for p in P)
    for cx,cy,rx,ry in P:
        q=((X-cx)/rx)**2+((Y-cy)/ry)**2; inn=q<=1; top=((X-cx-1.1)/rx)**2+((Y-cy-1.6)/ry)**2>1; mid=((X-cx-2.4)/rx)**2+((Y-cy-3.6)/ry)**2>1
        up_=inn&(Y<=cy+ry*.4); c[up_]=body; c[up_&mid]=body*.45+lit*.55; c[up_&top]=lit; m|=up_
    first=np.where(m.any(0),m.argmax(0),int(foot)); below=(Y>first)&~m&(Y>=foot-3); c[below]=body; m|=below&(Y<H1)
    near=np.zeros_like(m)                                       # the bank behind falls into shade where this one stands before it
    for k in range(1,6): near[:-k]|=m[k:]
    near&=~m; d1=near&(((X+Y)%2==0)|np.roll(m,-2,0)|np.roll(m,-1,0));
    if sh is not None: a[d1]=a[d1]*(1-.55*al)+sh*.55*al
    a[m]=a[m]*(1-al)+c[m]*al; return a
def mist(im,d,bottom=188):
    t=d/7; a=np.asarray(im).astype(float); body,lit,sh=(np.array(lerp(p,q,t),float) for p,q in(("#d3cae6","#f8e8dc"),("#fff3f4","#fffdf2"),("#a79bcb","#e3c4c6")))
    y=MIST[d]; k=0
    while y<bottom:
        near=min(1,max(0,(y-86)/90)); amp=6+7*near; P=puffs(500+17*k+d,y,amp)
        if k==0: a=heap(a,[(x,yy+2,rx*1.3,ry*.7) for x,yy,rx,ry in puffs(77+d,y-5,amp)],body,lit,None,.45)
        a=heap(a,P,body,lit,sh if k else None,.93 if k==0 else 1); y+=11+9*near; k+=1
    return Image.fromarray(a.round().clip(0,255).astype("uint8"))
def ledge(im,d,shadows=((66,30),(110,9)),panel=188,flowers=True,land=None):
    """the hilltop you stand on; its foot is lost in cloud, and the words sit in that cloud"""
    t=d/7; C=lambda a,b:px(lerp(a,b,t)); r=np.random.default_rng(9); x=np.arange(W); g=(GROUND-3+20*np.abs((x-68)/72)**4.2+np.interp(x,np.linspace(0,W,14),r.uniform(-1,1,14))).round().astype(int); dr=ImageDraw.Draw(im)
    pal=dict(top=("#4a6f7c","#5f9a58"),rim=("#a9c9b4","#d6e88a"),sub=("#6f9a94","#9cc968"),deep=("#3d5a70","#467f55"),dark=("#36506a","#3a7050"),shadow=("#2c4258","#2f5f48")); pal.update(land or {}); base=C; C=lambda a,b:base(*pal[{"#4a6f7c":"top","#a9c9b4":"rim","#6f9a94":"sub","#3d5a70":"deep","#36506a":"dark","#2c4258":"shadow"}[a]]) if a in("#4a6f7c","#a9c9b4","#6f9a94","#3d5a70","#36506a","#2c4258") else base(a,b)
    for i in range(W):
        dr.line((i,g[i],i,H),fill=hx(C("#4a6f7c","#5f9a58"))); dr.point((i,g[i]),fill=hx(C("#a9c9b4","#d6e88a"))); dr.point((i,g[i]+1),fill=hx(C("#6f9a94","#9cc968")))
        for y in range(GROUND+5+(i*7%3),H): im.putpixel((i,y),hx(C("#3d5a70","#467f55")))
    for _ in range(120):
        i=int(r.integers(1,W-1)); y=int(g[i]+r.integers(0,14)); dr.line((i,y,i,y-int(r.integers(1,4))),fill=hx([C("#6f9a94","#9cc968"),C("#a9c9b4","#d6e88a"),C("#36506a","#3a7050")][int(r.integers(0,3))]))
    if flowers:
        for _ in range(26):
            i=int(r.integers(1,W-1));
            if 40<i<120 and r.random()<.7: continue
            y=int(g[i]+r.integers(-2,8)); c=["#e58ab8","#f6c0dc","#ffffff"][int(r.integers(0,3))]; dr.line((i,y,i,y+3),fill=hx(C("#36506a","#3a7050"))); dr.point((i,y),fill=hx(c)); dr.point((i+1,y+1),fill=hx(c))
    for cx,rx in shadows: ell(im,cx,GROUND+1,rx,1,C("#2c4258","#2f5f48"))
    a=np.asarray(im).astype(float); pan,lit,sh=np.array(lerp("#dcd5ec","#fdeedd",t),float),np.array(lerp("#fff6f6","#ffffff",t),float),np.array(lerp("#b9aed6","#edd2cc",t),float)
    P=[(cx,cy+max(0,3-abs(cx-68)/16),rx,ry) for cx,cy,rx,ry in puffs(912,panel-4,8)]; a=heap(a,P,pan,lit,sh,1.); a=heap(a,puffs(925,panel+4,6),pan,lit,(pan+sh)/2,1.); a[panel+10:]=pan
    im=Image.fromarray(a.round().astype("uint8")); dr=ImageDraw.Draw(im); q=np.random.default_rng(6)
    return im
def scene(name,d,**k): im=ledge(mist(morning(d),d),d,**k); save(im,name,6); return im
# ---- the next hill: a bay. The lighthouse is the one from the approved Beacon Bay backdrop.
def lighthouse():
    """cut the lighthouse, its house and its rock out of the backdrop (sky, stars and cloud left behind)"""
    b=Image.open(D+"backdrops/art/beacon.png").convert("RGB"); w,h=b.size; out=Image.new("RGBA",(38,56),(0,0,0,0))
    for y in range(12,68):
        row=[b.getpixel((x,y)) for x in range(56,86)]; skyc=max(set(row),key=row.count)
        for x in range(112,150):
            c=b.getpixel((x,y)); keep=(120<=x<=134 and y<55 and not(y<19 and c!=b.getpixel((127,17)) and not 124<=x<=131)) or (134<=x<=148 and 39<=y<55) or y>=55
            if keep and c!=skyc and not(y<55 and (c in CLOUDS(b) or c[2]>c[0]+40 and c[2]>150)): out.putpixel((x-112,y-12),c+(255,))
    return out
def CLOUDS(b): return {b.getpixel((92,19)),b.getpixel((100,14)),b.getpixel((140,20))}
SKYB=[(0,"#1a2c5c"),(.30,"#2f4f88"),(.52,"#6480ae"),(.72,"#c79db4"),(.88,"#f6bda2"),(1,"#fde0bd")]
SAND=dict(top=("#b7a08f","#d9bd8c"),rim=("#ead8c4","#fbe9bf"),sub=("#cdb8a5","#ecd3a2"),deep=("#8f7f86","#b3966f"),dark=("#5d7478","#6f9a5c"),shadow=("#93808a","#a98f70"))
BAYER=(np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])+.5)/16
def beam(im,cx,cy,rays):
    a=np.asarray(im).astype(float); Y,X=np.mgrid[0:im.height,0:im.width]
    for tx,ty,half,al in rays:
        L=np.hypot(tx-cx,ty-cy); ux,uy=(tx-cx)/L,(ty-cy)/L; u=(X-cx)*ux+(Y-cy)*uy; v=np.abs(-(X-cx)*uy+(Y-cy)*ux); wid=1.2+u/L*half
        for k,w in((1,.55),(.6,.45)): m=(u>2)&(u<L)&(v<wid*k)&(BAYER[Y%4,X%4]>(u/L-.38)/.62); f=(1-np.clip(u/L,0,1)*.88)[...,None]; a=np.where(m[...,None],a*(1-al*w*f)+np.array(hx("#ffe9a0"))*al*w*f,a)
    return Image.fromarray(a.round().clip(0,255).astype("uint8"))
def bay_sky(w,h,scale=120):
    im=sky(w,h,[(p*scale/h,c) for p,c in SKYB] if scale>=h else [(p*scale/h,c) for p,c in SKYB]+[(1,SKYB[-1][1])]); return im
def bay():
    im=Image.new("RGB",(W,H),"#dcd5ec"); im.paste(bay_sky(W,120),(0,0)); d=ImageDraw.Draw(im); r=np.random.default_rng(31)
    for _ in range(16): x,y=int(r.integers(2,W-2)),int(r.integers(50,70)); y+=12 if x<84 and y<60 else 0; d.point((x,y),fill=mix(im.getpixel((x,y)),(255,255,255),.5))
    for x,y,w in((58,64,30),(92,74,34),(-8,70,20)): d.rectangle((x+5,y-2,x+w-9,y-1),fill=hx("#a58fb8")); d.rectangle((x,y,x+w,y),fill=hx("#e9a9b2")); d.rectangle((x+3,y+1,x+w-6,y+1),fill=hx("#fbc7a6"))
    hills(im,ridge(W,99,9,41,.5),"#7f8fb4","#a9b2cc"); d=ImageDraw.Draw(im); d.rectangle((0,106,W,H),fill=hx("#5fa3b8"))
    l=lighthouse(); lx,ly=6,74; lamp=(lx+15,ly+11)
    im=glow(im,lamp[0],lamp[1],24,18,"#ffdf8a",(.12,.16,.22)); im=beam(im,*lamp,((128,58,13,.62),(-20,97,7,.5)))
    b=im.convert("RGBA"); b.alpha_composite(l,(lx,ly)); im=b.convert("RGB"); d=ImageDraw.Draw(im)
    # a sail, still mostly hidden
    d.line((84,82,84,106),fill=hx("#4a3040")); d.polygon([(85,84),(85,102),(95,102)],fill=hx("#f6ead8")); d.line((85,84,95,102),fill=hx("#cdb4a8")); d.polygon([(83,87),(83,102),(77,102)],fill=hx("#d9705c")); d.rectangle((81,80,83,81),fill=hx("#ffce51"))
    im=mist(im,1)
    # the last hill, with the whole cairn still standing on it
    a=np.asarray(im).astype(float); im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im)
    for x in range(97,130): u=abs(x-114)/18; y=round(111+9*u**2.4); d.line((x,y,x,128),fill=hx("#4f9068")); d.line((x,y,x,y+1),fill=hx("#8cc07c")); d.point((x,y+3+x%3),fill=hx("#3f7a62"))
    c=pile("XS",range(7)); b=im.convert("RGBA"); b.alpha_composite(c,(114-c.width//2,113-c.height)); im=b.convert("RGB")
    a=np.asarray(im).astype(float); t=1/7; body,lit,sh=(np.array(lerp(p,q,t),float) for p,q in(("#d3cae6","#f8e8dc"),("#fff3f4","#fffdf2"),("#a79bcb","#e3c4c6"))); P=[p for p in puffs(77,121,7)]; a2=heap(a.copy(),P,body,lit,sh)
    k=np.clip((np.arange(W)-92)/6,0,1)>.5; a[:,k]=a2[:,k]; a[128:,k]=np.asarray(mist(Image.new("RGB",(W,H)),1)).astype(float)[128:,k]
    im=ledge(Image.fromarray(a.round().clip(0,255).astype("uint8")),1,land=SAND); save(im,"morning-8",6)
def bank(h,seed,w=W):
    """the soft underside of the cloud above the opening"""
    P=puffs(seed,0,4); X=np.arange(w); return np.max([np.where(abs(X-cx)<rx*1.3,cy*.3+ry*1.1*np.sqrt(np.clip(1-((X-cx)/(rx*1.3))**2,0,1)),0) for cx,cy,rx,ry in P],0).round().astype(int)+1
def next_hill():
    """day seven: the mist opens for a moment and shows where tomorrow's stone goes"""
    w,h=130,46; im=bay_sky(w,h,58); l=lighthouse(); lx,ly=94,7; lamp=(lx+15,ly+11); d=ImageDraw.Draw(im)
    for x,y in((12,9),(52,12),(66,9),(79,14),(88,9)): d.point((x,y),fill=hx("#a9b8dc"))
    im=glow(im,*lamp,24,17,"#ffdf8a",(.12,.16,.22)); im=beam(im,*lamp,((38,4,6,.6),(136,24,5,.5))); b=im.convert("RGBA"); b.alpha_composite(l,(lx,ly)); im=b.convert("RGB")
    pan,lit,sh=np.array(hx("#fdeedd"),float),np.array(hx("#ffffff"),float),np.array(hx("#e6c6c4"),float); a=np.asarray(im).astype(float)
    a=heap(a,puffs(83,34,5),np.array(hx("#f3dfe0"),float),lit,sh); im=Image.fromarray(a.round().clip(0,255).astype("uint8")); d=ImageDraw.Draw(im)
    for x in range(52,91): u=abs(x-71)/19; y=round(34+7*u**2.8); d.line((x,y,x,h),fill=hx("#c9ad87")); d.point((x,y),fill=hx("#fbe9bf")); d.point((x,y+1),fill=hx("#dcc296"))
    for x in(55,57,60,84,86,88): d.line((x,36,x,32+x%3),fill=hx("#6f9a5c"))
    g=pebble(22,5,0,"next"); b=im.convert("RGBA"); b.alpha_composite(g,(60,29)); a=np.asarray(b.convert("RGB")).astype(float)
    a=heap(a,puffs(88,40,5),pan,lit,sh); a[44:]=pan
    top=bank(h,95);
    for x in range(w):
        for y in range(top[x]+1): a[y,x]=pan if y<top[x]-1 else pan*.45+sh*.55 if y<top[x] else pan*.2+sh*.8
    save(Image.fromarray(a.round().clip(0,255).astype("uint8")),"next-hill",6)
# ---- the sign under the eaves of the Goals board
def sign(name,h=20,w=106,gold=False,rope=4):
    c,li,sh,dk=("#ffd766","#fff0b0","#e3a93c","#b9852c") if gold else ("#ecca96","#ffe8bd","#d3a76e","#b07f4c"); im=Image.new("RGBA",(w,h+4),(0,0,0,0)); d=ImageDraw.Draw(im); r=np.random.default_rng(7); y0=4
    for x in(rope,w-rope-3): d.line((x,0,x,y0+2),fill=hx(INK)+(255,)); d.line((x+1,0,x+1,y0+2),fill=hx("#d8b27a")+(255,)); d.line((x+2,0,x+2,y0+2),fill=hx(INK)+(255,)); [d.point((x+1,y),fill=hx("#8f6a48")+(255,)) for y in range(0,y0+1,2)]
    for y in range(h):
        a=(1,0,0,0,1,1)[y%6] if 0<y<h-1 else 2; b=w-1-((0,1,1,0,0,0)[y%6] if 0<y<h-1 else 2); q=c if y not in(1,) else li
        if y>=h-3: q=sh
        if y==h-2: q=dk
        d.line((a,y0+y,b,y0+y),fill=hx(INK)+(255,));
        if 0<y<h-1: d.line((a+1,y0+y,b-1,y0+y),fill=hx(q)+(255,)); d.point((a+1,y0+y),fill=hx(li)+(255,)); d.point((b-1,y0+y),fill=hx(sh)+(255,))
    for _ in range(w*h//85): x,y=int(r.integers(5,w-12)),int(r.integers(3,h-4)); d.line((x,y0+y,x+int(r.integers(2,7)),y0+y),fill=mix(hx(c),hx(sh),.45)+(255,))
    for x in(rope+2,w-rope-1): d.rectangle((x-1,y0+2,x,y0+3),fill=hx("#6b4a3a")+(255,)); d.point((x-1,y0+2),fill=hx("#fff0d0")+(255,))
    up(im).save(O+name+".png")
def sign_stones():
    for i in range(7):
        s,g,q=(pebble(26,8,i,k,flat=True) for k in(None,"next","pending")); n=i+1; up(s).save(O+f"sign-{n}.png"); up(g).save(O+f"sign-{n}-next.png"); up(q).save(O+f"sign-{n}-pending.png"); up(part(s,g,.6)).save(O+f"sign-{n}-part.png")
# ---- small cairns: the Goals board, the hills far away
def pebble(w,h,i,ghost=None,flat=False):
    n,_,_,c,li,sh,dk=STONES[i]; im=Image.new("RGBA",(w+2,h+2),(0,0,0,0)); d=ImageDraw.Draw(im); A=lambda v:hx(v)+(255,); e=INK
    if ghost=="next": c=li=sh=dk="#efe8f8"; e="#7d6fa3"
    if n=="white" and h>4 and not flat:
        for y in range(h+2):
            k=min((w+1)/2,(y+1)*(w+2)/(2*(h-1))); a,b=(int(np.ceil((w+1)/2-k)),int(np.floor((w+1)/2+k))) if w%2==0 and w<8 else (round((w+1)/2-k),round((w+1)/2+k)); d.line((a,y,b,y),fill=A(e))
            if 0<y<h+1 and b-a>=2: d.line((a+1,y,b-1,y),fill=A(c if y<h else sh)); d.line(((a+b)//2+1,y,b-1,y),fill=A(sh if y<h else dk))
        return im
    r=np.random.default_rng(i*5+w); big=h>5; mid=lambda k:[1 if big and y==h//2+k else 0 for y in range(h)]; L,R=mid(0),mid(-1)    # corners knocked off, never the same twice
    for E,(t0,t1,b0) in((L,((2,1,1),(1,0,1),(2,0,0),(1,1,1),(1,0,0),(1,0,1),(0,0,0))[i]),(R,((1,0,1),(2,1,0),(1,0,1),(2,1,1),(1,0,1),(1,1,0),(0,1,1))[i])): E[0]=t0+(big and t0<2); E[1]=t1; E[-1]=b0
    if h<4: L,R=[1,0,i%2],[1,(i+1)%2,0]
    body={(x,y) for y in range(h) for x in range(L[y],w-R[y])}
    for x,y in body:
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
            if (x+dx,y+dy) not in body: im.putpixel((x+1+dx,y+1+dy),A(e))
    for x,y in body:
        side=x>=w-R[y]-max(1,round(w*.12)); v=c
        if y==0 or (big and y==1 and x<w*.45): v=li
        elif y==h-1: v=dk if big or side else sh
        elif side or (big and y==h-2 and x>w*.3): v=sh
        elif x==L[y]: v=li
        if n=="moss" and y<=(x%5<2) and (x<w*.4 or x>w*.72): v="#8fc05a" if y==0 else "#6f9a4e"
        if n=="river" and y==h-2 and x<w*.8: v="#e9f6f6"
        if n in("slate","granite") and big and (x*7+y*3)%23==0: v=sh
        im.putpixel((x+1,y+1),A(v if not ghost=="next" else "#efe8f8"))
    if ghost=="pending":
        q=im.load()
        for x in range(w+2):
            for y in range(h+2):
                if q[x,y][:3]==hx(INK) and (x+y)//2%2: q[x,y]=(0,0,0,0)
    return im
SMALL={"XS":((18,16,14,12,10,8,6),(3,3,3,3,3,3,5)),"S":((22,19,17,14,12,9,7),(5,4,4,4,4,4,6)),"M":((29,25,21,18,15,12,9),(6,5,5,5,5,5,8)),"L":((40,34,29,25,21,17,12),(8,7,7,7,7,6,11))}
def pile(size,which,last=None):
    ws,hs=SMALL[size]; tot=sum(hs[i]+1 for i in which)+1; wmax=max(ws[i] for i in which)+4; im=Image.new("RGBA",(wmax,tot),(0,0,0,0)); y=tot
    for k,i in enumerate(which):
        q=pebble(ws[i],hs[i],i,last if last and k==len(which)-1 else None); y-=hs[i]+1+(k==0); im.alpha_composite(q,((wmax-q.width)//2+((0,1,-1,1,-1,1,0) if size=="S" else (0,1,-1,2,-1,1,0))[i],y))
    return im
def minis():
    up(pile("S",[0],"next")).save(O+"mini-0-next.png")
    for n in range(1,8):
        up(pile("S",range(n))).save(O+f"mini-{n}.png")
        if n<7: up(pile("S",range(n+1),"next")).save(O+f"mini-{n}-next.png"); up(pile("S",range(n+1),"pending")).save(O+f"mini-{n}-pending.png")
# ---- the hills behind you: one for every seven stones
def two_piles():
    """a gap in the days: the old pile stays, the next stone starts beside it"""
    a,b=pile("S",range(5)),pile("S",[5,6],"next"); im=Image.new("RGBA",(a.width+b.width,a.height+8),(0,0,0,0)); im.alpha_composite(a,(0,8)); im.alpha_composite(b,(a.width-1,im.height-b.height)); r=Image.open(O+"robin.png"); im.alpha_composite(r.resize((r.width//6,8),N),(6,1)); up(im).save(O+"two-piles.png")
def hills_scene():
    t=.72; im=Image.new("RGB",(W,H),lerp("#dcd5ec","#fdeedd",t)); im.paste(sky(W,100,[(0,"#214a83"),(.42,"#315f9a"),(.56,"#5179ad"),(.68,"#9fadcb"),(.80,"#fbe3c0"),(1,"#fbe3c0")]),(0,0)); d=ImageDraw.Draw(im)
    for x,y,w in((88,63,26),(30,60,20)): d.rectangle((x+5,y-2,x+w-9,y-1),fill=hx("#dfd6ea")); d.rectangle((x,y,x+w,y),fill=hx("#ffe6d2")); d.rectangle((x+3,y+1,x+w-6,y+1),fill=hx("#ffd2a4"))
    im=glow(im,104,82,34,22,"#ffd27a",(.12,.14,.18)); d=ImageDraw.Draw(im); ellp(d,104,78,8,8,"#ffd36b"); ellp(d,104,78,6,6,"#fffbe6")
    q=np.random.default_rng(2)
    for X,Y,k in((8,70,14),(22,66,16),(62,72,14),(76,64,18)):
        for y in range(Y,90):
            w=(y-Y)*1.05
            for x in range(round(X-w),round(X+w)+1):
                if 0<=x<W: lit=x<=X+(y-Y)*.3; n=Y+k*.55-abs(x-X)*.3+(x*7%3); im.putpixel((x,y),hx(("#fbf4fa" if lit else "#c3cfe2") if y<n else ("#93a6c8" if lit else "#8196bc")))
    a=np.asarray(im).astype(float); body,lit,sh=(np.array(lerp(p,q_,t),float) for p,q_ in(("#d3cae6","#f8e8dc"),("#fff3f4","#fffdf2"),("#a79bcb","#e3c4c6")))
    def hill(a,cx,gy,hw,deep):
        im=Image.fromarray(a.round().clip(0,255).astype("uint8")); d=ImageDraw.Draw(im); r=np.random.default_rng(cx)
        for x in range(max(0,cx-hw),min(W,cx+hw+1)):
            u=abs(x-cx)/hw; y=round(gy+deep*u**3.2+r.uniform(-.6,.6)); d.line((x,y,x,gy+deep+4),fill=hx("#4f8a58")); d.point((x,y),fill=hx("#c3dc84")); d.point((x,y+1),fill=hx("#86b767"))
            if y+5<gy+deep: d.line((x,y+5+x%3,x,gy+deep+4),fill=hx("#3c7058"))
            if r.random()<.45: d.line((x,y,x,y-int(r.integers(1,3))),fill=hx(["#86b767","#c3dc84","#3c7058"][int(r.integers(0,3))]))
        return im
    def put(im,p,cx,gy):
        d=ImageDraw.Draw(im); d.line((cx-p.width//2+1,gy+2,cx+p.width//2-1,gy+2),fill=hx("#35604f")); b=im.convert("RGBA"); b.alpha_composite(p,(cx-p.width//2,gy+2-p.height)); return b.convert("RGB")
    for k,y in enumerate((80,87)): a=heap(a,puffs(40+k,y,5),body,lit,sh if k else None)
    im=hill(a,31,97,31,20); im=put(im,pile("S",[0,1]),17,97); im=put(im,pile("S",[2,3,4,5,6]),39,97); a=np.asarray(im).astype(float)
    a=heap(a,puffs(52,108,7),body,lit,sh)
    im=hill(a,96,122,33,20); im=put(im,pile("M",range(7)),96,122); a=np.asarray(im).astype(float)
    a=heap(a,puffs(63,136,8),body,lit,sh)
    im=hill(a,40,157,46,22); im=put(im,pile("L",range(5)),40,158); a=np.asarray(im).astype(float)
    pan=np.array(lerp("#dcd5ec","#fdeedd",t),float); a=heap(a,[(x,y,rx,ry) for x,y,rx,ry in puffs(71,170,7)],pan,lit,sh); a=heap(a,puffs(76,175,6),pan,lit,(pan+sh)/2); a[181:]=pan
    save(Image.fromarray(a.round().clip(0,255).astype("uint8")),"hills",6)
def sprite(name,rows,pal):
    im=Image.new("RGBA",(max(map(len,rows)),len(rows)),(0,0,0,0))
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c in pal: im.putpixel((x,y),hx(pal[c])+(255,))
    up(im).save(O+name+".png")
def bits():
    sprite("robin",["..kkkk....",".kbbbbk...","ykbkbbbk..",".koobbbbk.",".kooobbbbk",".koowwbbkk","..kwwwkk..","...l..l..."],{"k":INK,"b":"#8a6a5a","o":"#f0803c","w":"#f7ead8","y":"#ffce51","l":"#5c3630"})
    # wedges: two small stones that hold the next one level
    sprite("wedge-course",["......kkkkkk....kkkkkkk...","..kkkklllllckkkklllccckkk.",".klllccccccskkcccccccccssk","kcccccccssssdkkccccccsssdk","kssssssdddddkkkkssssddddk.",".kkkkkkkkkkkk..kkkkkkkkk.."],{"k":INK,"l":"#d6c9b8","c":"#ae9b8d","s":"#8a7673","d":"#65545c"})
    sprite("wedge",["..........kkk.",".......kkkllk.","....kkklllcck.","..kkllllccssk.",".kllcccccsssk.","kccccccssssdk.","kssssssdddddk.",".kkkkkkkkkkkk."],{"k":INK,"l":"#d6c9b8","c":"#ae9b8d","s":"#8a7673","d":"#65545c"})
    # dust as a stone settles
    im=Image.new("RGBA",(60,13),(0,0,0,0)); d=ImageDraw.Draw(im)
    for m in(1,-1):
        X=lambda x:x if m>0 else 59-x
        for x,y,rx,ry in((11,9,2,2),(5,7,1,1),(1,4,0,0)):
            b=(min(X(x-rx),X(x+rx)),y-ry,max(X(x-rx),X(x+rx)),y+ry); d.ellipse(b,fill=hx("#fff6ea")+(255,)); rx and d.line((b[0]+1,b[3],b[2]-1,b[3]),fill=hx("#cdb4a8")+(255,))
        for x,y in((9,4),(8,3),(4,3),(13,1),(13,2)): d.point((X(x),y),fill=hx("#ffce51")+(255,))
    up(im).save(O+"dust.png")
    # what grows on a cairn that has stood a while
    im=Image.new("RGBA",(74,22),(0,0,0,0)); d=ImageDraw.Draw(im); r=np.random.default_rng(12)
    for _ in range(64):
        x=int(r.integers(1,73)); y=20-int(r.integers(0,2)); h=int(r.integers(1,3+5*(abs(x-37)>24))); d.line((x,y,x+(h>4)*int(r.integers(-1,2)),y-h),fill=hx(["#3a7050","#6fa866","#b7d37c"][int(r.integers(0,3))])+(255,))
    for x,h,c in((5,10,"#f58ab0"),(9,7,"#ffffff"),(13,12,"#f58ab0"),(61,9,"#ffffff"),(66,12,"#f7b7d0"),(70,8,"#f58ab0")):
        d.line((x,20,x,20-h),fill=hx("#3a7050")+(255,));
        for dx,dy in((0,-1),(0,1),(1,0),(-1,0)): d.point((x+dx,20-h+dy),fill=hx(c)+(255,))
        d.point((x,20-h),fill=hx("#ffce51")+(255,))
    up(im).save(O+"grown.png")
    for i in range(7): up(pebble(13,7,i,flat=True)).save(O+f"day-{i+1}.png")     # calendar stones, one face per day of the hill
if __name__=="__main__":
    for i in range(7): variants(i)
    for d in range(8): scene(f"morning-{d}",d)
    scene("morning-5-beside",5,shadows=((43,30),(88,13),(115,9)))
    minis(); hills_scene(); bits(); two_piles(); bay(); next_hill(); sign("sign"); sign("sign-gold",gold=True); sign("sign-large",h=23,w=122,rope=10); sign_stones()
