# Draws the valleys of the second, third and fourth hill, each on seven mornings. Run: python3 design/places/streaks/build_hills.py
# The first hill is in build_streaks.py. The lighthouse, the mill and the cabin follow the approved backdrops.
import sys; from pathlib import Path; H0=Path(__file__).resolve().parent; sys.path.insert(0,str(H0))
from build_streaks import *
import build_streaks as S
L3=lambda im,xy,c:ImageDraw.Draw(im).line(xy,fill=hx(c) if isinstance(c,str) else c)
def R(im,x0,y0,x1,y1,c): ImageDraw.Draw(im).rectangle((x0,y0,x1,y1),fill=hx(c))
def dots(im,c,*p):
    for x,y in p:
        if 0<=x<im.width and 0<=y<im.height: im.putpixel((x,y),hx(c))
# ---- mist and ledge as on the first hill, with the colors of the place. pal: body, lit, shade and the page under the hill
def mist2(im,d,pal,bottom=188):
    a=np.asarray(im).astype(float); body,lit,sh=(np.array(hx(c),float) for c in pal[:3]); y=MIST[d]; k=0
    while y<bottom:
        near=min(1,max(0,(y-86)/90)); amp=6+7*near; P=puffs(500+17*k+d,y,amp)
        if k==0: a=heap(a,[(x,yy+2,rx*1.3,ry*.7) for x,yy,rx,ry in puffs(77+d,y-5,amp)],body,lit,None,.45)
        a=heap(a,P,body,lit,sh if k else None,.93 if k==0 else 1); y+=11+9*near; k+=1
    return Image.fromarray(a.round().clip(0,255).astype("uint8"))
def ledge2(im,pal,land,flowers=("#e58ab8","#f6c0dc","#ffffff"),shadows=((66,30),(110,9)),panel=188):
    top,rim,sub,deep,dark,shadow=land; r=np.random.default_rng(9); x=np.arange(W)
    g=(GROUND-3+20*np.abs((x-68)/72)**4.2+np.interp(x,np.linspace(0,W,14),r.uniform(-1,1,14))).round().astype(int); dr=ImageDraw.Draw(im)
    for i in range(W):
        dr.line((i,g[i],i,H),fill=hx(top)); dr.point((i,g[i]),fill=hx(rim)); dr.point((i,g[i]+1),fill=hx(sub))
        for y in range(GROUND+5+(i*7%3),H): im.putpixel((i,y),hx(deep))
    for _ in range(120):
        i=int(r.integers(1,W-1)); y=int(g[i]+r.integers(0,14)); dr.line((i,y,i,y-int(r.integers(1,4))),fill=hx([sub,rim,dark][int(r.integers(0,3))]))
    for _ in range(26):
        i=int(r.integers(1,W-1))
        if 40<i<120 and r.random()<.7: continue
        y=int(g[i]+r.integers(-2,8)); c=flowers[int(r.integers(0,len(flowers)))]; dr.line((i,y,i,y+3),fill=hx(dark)); dots(im,c,(i,y),(i+1,y+1))
    for cx,rx in shadows: ell(im,cx,GROUND+1,rx,1,shadow)
    a=np.asarray(im).astype(float); pan,lit,sh=np.array(hx(pal[3]),float),np.array(hx(pal[1]),float),np.array(hx(pal[2]),float)
    P=[(cx,cy+max(0,3-abs(cx-68)/16),rx,ry) for cx,cy,rx,ry in puffs(912,panel-4,8)]; a=heap(a,P,pan,lit,pan*.5+sh*.5,1.); a=heap(a,puffs(925,panel+4,6),pan,lit,pan*.75+sh*.25,1.); a[panel+10:]=pan
    return Image.fromarray(a.round().clip(0,255).astype("uint8"))
def paint_sky(a,b,t,pan): im=Image.new("RGB",(W,H),pan); im.paste(sky(W,120,[(p,px(lerp(c,d,t))) for (p,c),(_,d) in zip(a,b)]),(0,0)); return im
def cloud(im,x,y,w,a,b,c): R(im,x+5,y-2,x+w-9,y-1,a); R(im,x,y,x+w,y,b); R(im,x+3,y+1,x+w-6,y+1,c)
def birds(im,c,*p):
    for x,y in p: dots(im,c,(x-2,y-1),(x-1,y),(x,y+1),(x+1,y),(x+2,y-1))
def sunrise(im,cx,cy,r,al=(.12,.14,.18),c="#ffd27a"):
    im=glow(im,cx,cy,r*4,r*3,c,al); d=ImageDraw.Draw(im); ellp(d,cx,cy,r,r,"#ffd36b"); ellp(d,cx,cy,r-2,r-2,"#ffe9a6"); ellp(d,cx-1,cy-1,r-5,r-5,"#fffbe6"); return im
# ---- 2 · the bay
BAY7=[(0,"#1f5a94"),(.30,"#2f74a8"),(.52,"#67a5c9"),(.72,"#c4dfe0"),(.88,"#ffe6b8"),(1,"#fff3d2")]
def house(im,x,y,w,h,wall,lit,roof,rl,win="#ffe08a"):
    R(im,x-1,y-1,x+w,y+h,"#4a3f58"); R(im,x,y,x+w-1,y+h-1,wall); L3(im,(x,y,x,y+h-1),lit)
    n=w//2+1
    for i in range(n): L3(im,(x-1+i,y-1-i,x+w-i,y-1-i),roof); dots(im,rl,(x-1+i,y-1-i))
    for k in range(x+2,x+w-1,3): R(im,k,y+2,k,y+3,win)
def sea(im,y0,a,b,glint,seed,y1=H):
    d=ImageDraw.Draw(im)
    for y in range(y0,y1): k=min(1,(y-y0)/45)//.125*.125; d.line((0,y,W,y),fill=mix(hx(a),hx(b),k))
    q=np.random.default_rng(seed)
    for _ in range(70): x,y=int(q.integers(0,W)),int(q.integers(y0+3,y0+66)); d.line((x,y,x+int(q.integers(2,7)),y),fill=hx(glint if q.random()<.55 else b))
def bay_day(d):
    t=d/7; im=paint_sky(SKYB,BAY7,t,"#f4e6e0"); q=np.random.default_rng(31)
    for _ in range(int(16*(1-t))): x,y=int(q.integers(2,W-2)),int(q.integers(50,66)); im.putpixel((x,y),mix(im.getpixel((x,y)),(255,255,255),.5))
    cl=[px(lerp(a,b,t)) for a,b in(("#a58fb8","#ffffff"),("#e9a9b2","#fff6e4"),("#fbc7a6","#ffe5b0"))]
    for x,y,w in((58,64,30),(92,72,34),(-8,70,20)): cloud(im,x,y,w,*cl)
    if d>=5: im=sunrise(im,66,{5:100,6:88,7:68}[d],9)
    hills(im,ridge(W,99,9,41,.5),px(lerp("#7f8fb4","#8fbccb",t)),px(lerp("#a9b2cc","#c4dedd",t))); C=lambda a,b:px(lerp(a,b,t)); sea(im,106,C("#7fb4c4","#9fdcdc"),C("#3f7f9c","#2b86a4"),C("#a9cfd4","#d9f6ee"),8)
    if d>=5:
        q=np.random.default_rng(3)
        for y in range(107,150,2): w=int(2+(y-107)*.13+q.integers(0,4)); x=66+int(q.integers(-3,4)); L3(im,(x-w,y,x+w,y),"#fff0b8")
    l=lighthouse(); lx,ly=4,74; lamp=(lx+15,ly+11)
    if d<6: im=glow(im,*lamp,24,18,"#ffdf8a",(.12,.16,.22)); im=beam(im,*lamp,((128,58,13,.62*(1-t*.8)),(-20,97,7,.5*(1-t*.8))))
    lm=np.asarray(l).astype(float).copy(); k=.38*t; lm[...,:3]=lm[...,:3]*(1-k)+np.array([200,190,190])*k; b=im.convert("RGBA"); b.alpha_composite(Image.fromarray(lm.round().astype("uint8")),(lx,ly)); im=b.convert("RGB")
    # the rock goes down into the sea in ledges, with foam and one seal
    q=np.random.default_rng(5); edge=[round(38-(y-130)*.75-(3 if (y//4)%2 else 0)+q.integers(-1,2)) for y in range(130,150)]
    for k,w in enumerate(edge):
        y=130+k; L3(im,(0,y,w,y),C("#3c4c72","#6f7486")); L3(im,(w-2,y,w,y),C("#5b6b8e","#a2a0a6"))
        if k%4==0: L3(im,(0,y,w-3,y),C("#5b6b8e","#8f91a0"))
        if k%4==3: [L3(im,(x,y,x+3,y),C("#2f3c5e","#575c72")) for x in range(int(q.integers(0,5)),w-6,9)]
    L3(im,(0,150,27,150),"#eefaf6"); L3(im,(4,151,33,151),C("#a9cfd4","#d9f6ee")); L3(im,(0,152,12,152),"#eefaf6")
    x,y=31,143; R(im,x,y+3,x+9,y+5,"#3d3550"); R(im,x+7,y-1,x+10,y+4,"#3d3550"); R(im,x+8,y-2,x+11,y+1,"#3d3550"); dots(im,"#ffffff",(x+10,y-1)); dots(im,"#8f87a0",(x+12,y+1),(x+8,y+2),(x+8,y+3),(x+7,y+4)); R(im,x-3,y+2,x-1,y+3,"#3d3550"); L3(im,(x-4,y+6,x+13,y+6),"#a2a0a6"); L3(im,(x-3,y+7,x+12,y+7),C("#3c4c72","#6f7486")); L3(im,(x-6,y+8,x+15,y+8),"#eefaf6")
    # the sail, then the ship under it
    L3(im,(86,82,86,108),"#4a3040"); D2=ImageDraw.Draw(im); D2.polygon([(87,84),(87,103),(97,103)],fill=hx("#fbf1de")); L3(im,(87,84,97,103),"#cdb4a8"); D2.polygon([(85,87),(85,103),(78,103)],fill=hx("#d9705c")); R(im,83,80,85,81,"#ffce51")
    R(im,78,106,97,107,"#4a3040"); R(im,79,107,96,109,"#8f5a36"); L3(im,(79,106,96,106),"#d99a58"); L3(im,(76,111,99,111),"#eefaf6")
    # the last hill, its cairn, and the harbour at its foot
    for x in range(97,W): u=abs(x-116)/19; y=round(112+9*u**2.4); L3(im,(x,y,x,130),C("#4f9068","#5a9d5c")); L3(im,(x,y,x,y+1),C("#8cc07c","#b7da78")); dots(im,"#3f7a62",(x,y+3+x%3))
    c=pile("XS",range(7)); b=im.convert("RGBA"); b.alpha_composite(c,(116-c.width//2,114-c.height)); im=b.convert("RGB")
    house(im,99,127,8,7,"#f3e4cf","#fffaf0","#b5483f","#e07a5a"); house(im,111,125,7,9,"#bcd6dc","#e6f4f4","#4f6f94","#86a6c4"); house(im,121,127,8,7,"#f0c98e","#fbe6bd","#b5483f","#e07a5a")
    R(im,96,134,W,136,C("#8f7f86","#c9ad87")); L3(im,(96,134,W,134),"#ecd3a2")
    for x in range(93,W,6): R(im,x,140,x,145,"#5c3a30")
    R(im,90,138,W,139,"#a8713f"); L3(im,(90,138,W,138),"#e0b478")
    for x,c1 in((95,"#c95a4c"),(109,"#4f86b0")): R(im,x,146,x+10,146,"#4a3040"); R(im,x+1,147,x+9,148,c1); L3(im,(x+1,147,x+9,147),"#ffffff"); L3(im,(x-1,150,x+11,150),C("#a9cfd4","#d9f6ee"))
    if d==7:
        birds(im,"#ffffff",(84,49),(93,44),(108,51),(115,58))
        # a whale says good morning
        x,y=25,160; dots(im,"#26415f",*((x+i,y-abs(i)//2-3) for i in range(-7,8) if abs(i)>1)); R(im,x-6,y-5,x-3,y-5,"#26415f"); R(im,x+3,y-5,x+6,y-5,"#26415f"); R(im,x-3,y-3,x+3,y-2,"#26415f"); R(im,x-1,y-2,x+1,y+2,"#26415f"); R(im,x-5,y-6,x-4,y-6,"#8fa6c8"); L3(im,(x-6,y+3,x+6,y+3),"#eefaf6")
    pal=[px(lerp(a,b,t)) for a,b in(("#d3cae6","#eef0ec"),("#fff3f4","#ffffff"),("#a79bcb","#b9d2d6"),("#e1daec","#f3efe6"))]
    land=[px(lerp(*SAND[k],t)) for k in("top","rim","sub","deep","dark","shadow")]; return ledge2(mist2(im,d,pal),pal,land)
# ---- 3 · the mill
MILL1=[(0,"#2a2f6b"),(.30,"#53518f"),(.52,"#8f75a8"),(.72,"#e39c96"),(.88,"#f9c48b"),(1,"#ffe0a8")]
MILL7=[(0,"#2a6a9c"),(.30,"#3f86b0"),(.52,"#7ab4c8"),(.72,"#cfe0cf"),(.88,"#ffe7a8"),(1,"#fff2c4")]
def tree(im,cx,cy,r,seed,dark=False):
    q=np.random.default_rng(seed); R(im,cx-1,cy,cx+1,cy+r+7,"#5a3340"); d=ImageDraw.Draw(im); cs=("#a8482f","#d9662e","#f28c33","#ffc35a")
    for k,(c,s) in enumerate(((cs[0],1),(cs[1],.86),(cs[2],.62))):
        for a in np.linspace(0,6.28,8)[:-1]: x=cx+np.cos(a)*r*.5-k*1.1; y=cy+np.sin(a)*r*.35-k*1.4; ellp(d,x,y,r*.55*s,r*.5*s,c)
    for _ in range(r*2): x,y=int(cx-2+q.normal()*r*.42),int(cy-r*.42+q.normal()*r*.22); L3(im,(x,y,x+int(q.integers(1,3)),y),cs[3])
def mill_day(d):
    t=d/7; im=paint_sky(MILL1,MILL7,t,"#f6e6d0"); q=np.random.default_rng(13); C=lambda a,b:px(lerp(a,b,t))
    for _ in range(int(22*(1-t*1.3)) if t<.7 else 0): x,y=int(q.integers(2,W-2)),int(q.integers(50,68)); im.putpixel((x,y),mix(im.getpixel((x,y)),(255,255,255),.5))
    for x,y,w in((60,58,34),(96,66,40),(-10,64,24)): cloud(im,x,y,w,C("#b08fb4","#ffffff"),C("#f0b0a0","#fff4da"),C("#ffd09a","#ffe0a0"))
    if d>=3: im=sunrise(im,98,{3:104,4:100,5:94,6:86,7:76}[d],8)
    hills(im,ridge(W,92,16,53,.5),C("#8a6f98","#a98f9c"),C("#c4a0ae","#d9bfb4")); hills(im,ridge(W,102,12,57,.5),C("#96664f","#c98a4a"),C("#d99a62","#f0bc62"))
    # the hill of the mill
    for x in range(0,58): y=round(104+(x-22)**2*.012); L3(im,(x,y,x,H),C("#7f6a48","#a08a48")); dots(im,C("#c99a5a","#e6c35e"),(x,y),(x,y+1))
    # the mill: body, cap and four sails that turn a little every morning
    for y in range(86,106): w=4+(y-86)*.16; L3(im,(round(23-w)-1,y,round(23+w)+1,y),"#5a3340"); L3(im,(round(23-w),y,round(23+w),y),"#f0c98e"); L3(im,(round(23+w*.35),y,round(23+w),y),"#c07a52"); dots(im,"#fbe6bd",(round(23-w),y))
    for i in range(6): L3(im,(23-6+i,85-i,23+6-i,85-i),"#7a3340"); dots(im,"#b05a50",(23-6+i,85-i))
    R(im,22,91,23,93,"#5a3340"); R(im,21,101,24,106,"#5a3340")
    ang=.42+d*.22
    for k in range(4):
        a=ang+k*np.pi/2; ux,uy=np.cos(a),np.sin(a); vx,vy=-uy,ux
        for s in np.arange(1,18,.5):
            for v in np.arange(0,4.2,.5):
                if s>4 or v<1: x,y=round(23+ux*s+vx*v),round(83+uy*s+vy*v); dots(im,"#5a3340" if v<1 or v>3.6 or s>16.6 else ("#fff3d6" if (int(s)//2+int(v))%2 else "#ecd2a4"),(x,y))
    dots(im,"#ffce51",(23,83),(22,83),(23,82))
    # fields in rows, the farm and its trees on the right
    for x in range(60,W): y=round(111+(x-122)**2*.0016); L3(im,(x,y,x,H),C("#8f7440","#c9a23e")); dots(im,C("#d9b45e","#ffe07a"),(x,y))
    for k in range(11):
        for x in range(60,W): y=round(116+k*5+(x-100)*.12); dots(im,C("#c79a48","#f6cf5a"),(x,y)); dots(im,C("#a07a40","#dcae42"),(x,y+1))
    for x in range(56,72):
        for y in range(round(108+(x-56)*.2),H): im.putpixel((x,y),hx(C("#7f6a48","#a08a48")))
    for x in range(0,72):
        for k in range(12): y=round(114+k*5-(x-20)*.08); dots(im,C("#8a9a5a","#a9c25c") if k%2 else C("#a5688a","#c77fa8"),(x,y)); dots(im,C("#6f7f50","#7f9f4c") if k%2 else C("#8a5478","#a862a0"),(x,y+1))
    tree(im,8,113,8,1); tree(im,42,114,7,2)
    house(im,104,116,13,10,"#c95a4c","#e98a6a","#7a3340","#b05a50","#ffe08a"); R(im,109,121,112,125,"#fff3d6"); L3(im,(109,121,112,125),"#c95a4c")
    tree(im,125,113,9,3); tree(im,98,120,6,4)
    # a stream comes down from the hills between the fields, with a stone bridge, and sheep
    for y in range(109,H):
        u=(y-109)/60; x=round(66+np.sin(y*.13)*(3+7*u)); w=round(2+13*min(1,u)); L3(im,(x,y,x+w,y),C("#5f93a8","#6fc0cc")); dots(im,C("#d9b45e","#ffe9a0"),(x-1,y),(x+w+1,y)); dots(im,C("#4f7f98","#4fa4b8"),(x,y))
        if y%3==0: L3(im,(x+1+(y*5)%max(1,w-1),y,x+2+(y*5)%max(1,w-1),y),"#e6faf4")
    bx=round(66+np.sin(137*.13)*6.3)+4
    for x in range(bx-10,bx+11):
        y=round(133+((x-bx)/10)**2*5); L3(im,(x,y,x,y+4),"#8a8296"); dots(im,"#e6dce2",(x,y)); dots(im,"#5a5068",(x,y+4)); dots(im,"#6f667e",(x,y+2)) if x%4==0 else None
    def sheep(x,y,f=1): R(im,x,y,x+6,y+3,"#fff8ee"); R(im,x+1,y-1,x+5,y-1,"#ffffff"); L3(im,(x,y+3,x+6,y+3),"#d6c6c0"); h=x+7 if f>0 else x-2; R(im,h,y,h+1,y+2,"#4a3f58"); dots(im,"#4a3f58",(x+1,y+4),(x+5,y+4))
    sheep(8,140); sheep(20,146,-1); sheep(5,152)
    if d>=6: sheep(30,138,-1)
    if d==7:
        birds(im,"#5a4a6a",(76,50),(84,45))
        # a balloon over the fields
        cx,cy=112,62; dd=ImageDraw.Draw(im); ellp(dd,cx,cy,9,9,"#5a3340"); ellp(dd,cx,cy,8,8,"#d9604c")
        for x in range(cx-8,cx+9):
            for y in range(cy-8,cy+9):
                if (x-cx)**2+(y-cy)**2<=62 and ((x-cx+20)//3)%2: im.putpixel((x,y),hx("#ffe6a8" if x<cx+3 else "#e6b86a"))
        for i in range(4): L3(im,(cx-5+i,cy+8+i,cx+5-i,cy+8+i),"#a8443a")
        L3(im,(cx-3,cy+12,cx-2,cy+15),"#5a3340"); L3(im,(cx+3,cy+12,cx+2,cy+15),"#5a3340"); R(im,cx-3,cy+15,cx+3,cy+18,"#5a3340"); R(im,cx-2,cy+16,cx+2,cy+17,"#c98a4a")
    pal=[px(lerp(a,b,t)) for a,b in(("#dccbe0","#fbecd0"),("#fff0ea","#fffdf0"),("#b79bc0","#e6cba6"),("#e9dbe2","#fbf0da"))]
    land=[px(lerp(a,b,t)) for a,b in(("#8a7a58","#c2a24a"),("#d9c08a","#fbe68e"),("#a8946a","#e0c25e"),("#6f6250","#97803e"),("#6a5a50","#8a6a34"),("#5c5048","#7a6434"))]
    return ledge2(mist2(im,d,pal),pal,land,("#f28c33","#ffce51","#d9604c"))
# ---- 4 · the snow, before sunrise
ICE1=[(0,"#141a3e"),(.30,"#1d2c5c"),(.52,"#2f4a7c"),(.72,"#5f7ea6"),(.88,"#a3b6cc"),(1,"#d6dce6")]
ICE7=[(0,"#141c46"),(.30,"#1c3a6c"),(.52,"#24688a"),(.72,"#3f9a9c"),(.88,"#8ed0bc"),(1,"#cdeede")]
def fir(im,cx,top,bot,half,seed):
    pine(im,cx,top,bot,half,"#1f4258","#3f7f94",seed); q=np.random.default_rng(seed)
    for y in range(top,bot,3): w=half*(y-top)/(bot-top); x=round(cx-w*.7); L3(im,(x,y,x+max(1,int(w*.8)),y),"#dff3f7")
    dots(im,"#ffffff",(cx,top),(cx,top+1))
def snow_day(d):
    t=d/7; im=paint_sky(ICE1,ICE7,t,"#e6eef4"); C=lambda a,b:px(lerp(a,b,t)); q=np.random.default_rng(23)
    for _ in range(64):
        x,y=int(q.integers(1,W-1)),int(q.integers(1,84))
        if 33<y<54 and x<84: continue
        im.putpixel((x,y),mix(im.getpixel((x,y)),(255,255,255),float(q.uniform(.35,.95))))
    for x,y in((106,12),(20,60),(76,66)): dots(im,"#ffffff",(x,y),(x-1,y),(x+1,y),(x,y-1),(x,y+1))
    # the northern lights wake up a little more every morning
    a=np.asarray(im).astype(float); X=np.arange(W); k=.10+.62*t
    for base,amp,ph,col,tall in((74,7,.4,"#59f0b0",26),(66,6,2.1,"#7fd6ff",20))+(((60,5,4.0,"#c79bff",22),) if d>=6 else ()):
        line=base+amp*np.sin(X*.055+ph)+2.5*np.sin(X*.13+ph*2)
        for x in range(W):
            for y in range(max(0,int(line[x])-tall),int(line[x])+3):
                u=(line[x]-y)/tall; f=(1-u)*(.62+.38*np.sin(x*.9+ph)*np.sin(x*.31)) if u>=0 else .5; f=max(0,min(1,f)); f=f//.2*.2; a[y,x]=a[y,x]*(1-k*f*.8)+np.array(hx(col))*k*f*.8
    im=Image.fromarray(a.round().clip(0,255).astype("uint8"))
    # ice mountains
    P=[(0,90),(9,80),(17,88),(26,98),(37,92),(48,101),(60,95),(70,100),(82,90),(93,78),(101,86),(109,75),(118,84),(125,79),(130,86)]; ys=np.interp(X,*zip(*P)).round().astype(int); peaks=[p for p,(l,r_) in zip(P[1:-1],zip(P,P[2:])) if p[1]<l[1] and p[1]<r_[1]]
    for x in range(W):
        px_,py=min(peaks,key=lambda p:abs(p[0]-x)+max(0,p[1]-ys[x])*.2)
        for y in range(ys[x],128):
            lit=x<px_+(y-py)*.35+(1 if (y//3)%2 else -1); n=py+15-abs(x-px_)*.5+(x*7%3); im.putpixel((x,y),hx((C("#d9e6f6","#f2ffff") if lit else C("#8fa6cc","#a5d4dc")) if y<n else (C("#5f7aa8","#5f9fb4") if lit else C("#46618f","#3f7f9c"))))
    hills(im,ridge(W,113,9,61,.5),C("#3a5580","#3f7890"),C("#a9c0dc","#c9eef0"))
    for i,x in enumerate(range(0,W,5)): pine(im,x,111+(x*7)%5,124,3,C("#284668","#2c5f78"),C("#8fb0d0","#b5e2e6"),i)
    # the frozen lake keeps the lights
    for y in range(124,H): k2=min(1,(y-124)/44)//.125*.125; L3(im,(0,y,W,y),mix(hx(C("#a9c4dc","#b9ece2")),hx(C("#6f93b8","#5fb0b8")),k2))
    q=np.random.default_rng(17)
    for _ in range(46): x,y=int(q.integers(0,W)),int(q.integers(126,166)); L3(im,(x,y,x+int(q.integers(3,9)),y),C("#dcebf6","#eafff8") if q.random()<.6 else C("#5f86ae","#4a9fae"))
    if d>=6:
        for y in range(128,160,3): x=int(60+8*np.sin(y*.3)); L3(im,(x-9,y,x+9,y),"#8ff5c8")
    # the shore on the left with the cabin
    for x in range(0,40): y=round(128+(x/40)**3*9); L3(im,(x,y,x,150-(x//4)),C("#c3d6ea","#e4f6f8")); dots(im,"#ffffff",(x,y)); dots(im,C("#8fabd0","#a3d0da"),(x,150-(x//4)))
    fir(im,3,104,133,6,71); fir(im,33,112,134,5,72)
    R(im,10,121,27,132,"#3a2b40"); R(im,11,122,26,131,"#8a5648"); [L3(im,(11,y,26,y),"#6f4038") for y in(124,127,130)]
    for i in range(8): L3(im,(8+i,120-i,29-i,120-i),"#f4fcff" if i>1 else "#a9c6de")
    R(im,22,109,24,115,"#5a4050"); L3(im,(21,108,25,108),"#ffffff"); R(im,13,124,15,127,"#ffd873"); R(im,22,124,24,127,"#ffd873"); R(im,17,125,20,131,"#e08a3c"); dots(im,"#3a2b40",(14,124),(14,125),(14,126),(14,127),(23,124),(23,125),(23,126),(23,127))
    im=glow(im,19,127,16,10,"#ffcf73",(.10,.12,.10))
    for i,(x,y) in enumerate(((23,105),(24,102),(22,99),(23,96),(25,93))): R(im,x,y,x+1+(i>1),y+1,px(lerp("#9fb2cf","#d6ecf0",.4+.1*i)))
    # tall firs on the right
    for x,y0,y1,h,s in((127,92,146,8,81),(116,100,148,7,82),(106,112,146,6,83),(122,116,154,7,84)): fir(im,x,y0,y1,h,s)
    for x in range(97,W): y=round(146+((130-x)/33)**3*12); L3(im,(x,y,x,max(y,166-round((130-x)*.24))),C("#c3d6ea","#e4f6f8")); dots(im,"#ffffff",(x,y))
    # a snowman, and a fox that crosses the ice
    if d>=6:
        dd=ImageDraw.Draw(im); ellp(dd,33,146,4,4,"#8fabd0"); ellp(dd,33,146,3,3,"#ffffff"); ellp(dd,33,140,3,3,"#8fabd0"); ellp(dd,33,140,2,2,"#ffffff"); dots(im,"#2b2140",(32,139),(34,139)); dots(im,"#f28c33",(35,140),(36,140)); L3(im,(31,142,35,142),"#d9604c"); R(im,31,135,35,136,"#2b2140"); R(im,32,133,34,134,"#2b2140")
    if d==7:
        x,y=12,160; R(im,x,y,x+9,y+3,"#f08a3c"); R(im,x+9,y-3,x+13,y+1,"#f08a3c"); dots(im,"#f08a3c",(x+9,y-4),(x+12,y-4)); dots(im,"#2b2140",(x+12,y-2),(x+14,y-1)); R(im,x+10,y+1,x+13,y+1,"#ffffff"); R(im,x-6,y-2,x-1,y,"#f08a3c"); R(im,x-8,y-3,x-6,y-1,"#ffffff"); [R(im,x+k,y+4,x+k,y+6,"#5a3340") for k in(0,3,6,9)]
        for i in range(12): dots(im,px(lerp("#ffffff","#3f8fa4",i/12)),(92+i,58-i//2))
    pal=[px(lerp(a,b,t)) for a,b in(("#bccbe4","#dcebf4"),("#f2f7ff","#ffffff"),("#8a9fc8","#a3c6d8"),("#dde5f1","#eaf4f8"))]
    return ledge2(mist2(im,d,pal),pal,("#c9d9ec","#ffffff","#dfeaf6","#8fabd0","#6f8fb8","#7f98c0"),("#c9f0ff","#ffffff","#8fd6f0"))
HILLS={"bay":bay_day,"mill":mill_day,"snow":snow_day}
if __name__=="__main__":
    only=sys.argv[1:]
    for n,f in HILLS.items():
        if only and n not in only: continue
        for d in range(1,8): save(f(d),f"{n}-{d}",6)
