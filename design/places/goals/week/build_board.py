# F, worked out: today's notes beside a framed view of the week. Run: python3 design/places/goals/week/build_board.py && node design/places/streaks/render_mockups.mjs ../goals/week/mockups && python3 design/places/goals/week/render_tearing.py
# The view has the 2 pt pixels of the goal icons, everything else the board's 3 pt.
import sys; from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from build_trail import *
png2=lambda im,name: im.resize((im.width*4,im.height*4),N).save(O+name+".png")
# ---- the view
def castle(im,x,y):
    """what the trail leads to; x, y is the middle of its foot"""
    d=ImageDraw.Draw(im); o,l,s,rf,rl=(q(c) for c in("#3a3f5e","#e9dcc9","#b7a8b0","#b5483f","#e07a5a"))
    for a,w,h,r in((-9,5,11,5),(8,5,13,5),(-1,7,18,7)):
        d.rectangle((x+a-w//2-1,y-h,x+a+w//2+1,y),fill=o); d.rectangle((x+a-w//2,y-h,x+a+w//2,y-1),fill=l); d.rectangle((x+a+w//2-1,y-h,x+a+w//2,y-1),fill=s)
        for j in range(r+1): k=round(j*(w/2+2)/r); d.line((x+a-k-1,y-h-r+j-1,x+a+k+1,y-h-r+j-1),fill=o); d.line((x+a-k,y-h-r+j-1,x+a+k,y-h-r+j-1),fill=rf); d.point((x+a-k,y-h-r+j-1),fill=rl)
        d.rectangle((x+a,y-h+4,x+a,y-h+6),fill=q("#4a4668"))
    d.rectangle((x-6,y-7,x+5,y-1),fill=l); d.line((x-6,y-8,x+5,y-8),fill=o); d.rectangle((x-2,y-5,x+1,y-1),fill=q("#5a3a34")); d.line((x-1,y-31,x-1,y-26),fill=o); d.rectangle((x,y-31,x+3,y-29),fill=q("#ffce51"))
def sign(im,x,y):
    """a camp still to come: an empty plank with its number, x, y is the foot of the post"""
    d=ImageDraw.Draw(im); d.rectangle((x-1,y-6,x+1,y),fill=q("#17131f")); d.line((x,y-6,x,y-1),fill=q("#a86c40")); d.rectangle((x-7,y-16,x+7,y-5),fill=q("#17131f")); d.rectangle((x-6,y-15,x+6,y-6),fill=q("#e9c58f")); d.line((x-6,y-15,x+6,y-15),fill=q("#ffe4b4")); d.line((x-6,y-6,x+6,y-6),fill=q("#b98a55"))
def smoke(im,x,y):
    o=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(o)
    for i,(a,b,w,h) in enumerate(((0,0,1,1),(1,-3,1,1),(0,-6,2,1),(2,-10,3,2))): d.rectangle((x+a,y+b-h,x+a+w,y+b),fill=(255,255,255,170-i*36))
    im.alpha_composite(o)
def scene(w,h,hz,pts,done,seed,cast,lakes,peak,trees,tall=(9,18),sz=(11,11,10,9,8),castle_=True,clouds=(),land=None,mood=None,sky_=("#3f8fc0","#8fcbdc","#ffe9bd"),tents=None,glows=None,signs=True):
    """w x h: sky, mountains, castle, ground, trail, five camps (pts[1..5]) and the fog that is left"""
    tents=done if tents is None else tents; g=sky(w,h,[(0,sky_[0]),(hz*.55/h,sky_[1]),(hz*1.05/h,sky_[2]),(1,sky_[2])],2).convert("RGBA"); d=ImageDraw.Draw(g)
    for x,y,s in clouds: d.rectangle((x,y,x+s,y+2),fill=q("#f2fafc")); d.rectangle((x+3,y-2,x+s-6,y),fill=q("#ffffff")); d.line((x-3,y+3,x+s-4,y+3),fill=q("#c5e2ec"))
    peaks(g,peak,hz-4); bare=np.asarray(g).copy(); hills(g,ridge(w,hz-8,7,seed),"#a3c6b4"); hills(g,ridge(w,hz-3,6,seed+3),"#82b08f","#a8d0a0")
    ground(g,hz+2,[("#6aa65a","#a5d67c"),("#5f9d55","#9bcf72"),("#559450","#8cc06a"),("#4c8b50","#83bd68"),("#458350","#78b163"),("#3f7a50","#6ea862"),("#38704c","#66a05c"),("#316548","#5a9455")],seed)
    if mood: g=mood(g,bare)
    if castle_: ell(g,cast[0],cast[1]+1,17,4,"#%02x%02x%02x"%g.getpixel((max(0,cast[0]-14),min(h-1,cast[1]+3)))[:3] if mood else "#5f9d55"); (land or castle)(g,*cast)
    for l in lakes: lake(g,*l)
    c=curve(pts); d=ImageDraw.Draw(g); wd=lambda y:1.3+3.1*max(0,min(1,(y-hz)/(h-hz)))
    for k,col in((1.7,"#7d6a45"),(.6,"#cfa56e"),(-.3,"#eecb95"),(-1.7,"#f8dfb4")):
        for x,y,_ in c:
            s=wd(y)+k
            if s>.4: d.ellipse((x-s,y-s*.6+(k>1),x+s,y+s*.6+(k>1)),fill=q(col))
    r=np.random.default_rng(seed); spots=[]; camp_=pts[1:6]
    for _ in range(trees*14):
        if len(spots)>=trees: break
        x,y=int(r.integers(-2,w+2)),int(r.integers(hz+5,h+8)); hh=int(tall[0]+(tall[1]-tall[0])*(y-hz)/(h-hz)); f=hh*.42
        if min(max(abs(x-a)-f-wd(b),0)+(max(y-b,0)*0 if y-hh<b<y+3 else 99) for a,b,_ in c[::3])<1.5: continue                   # never over the trail
        if any(abs(x-a)<n+f+2 and y-hh<b+3 and y>b-n-8 for (a,b),n in zip(camp_,sz)) or (castle_ and abs(x-cast[0])<17 and y-hh<cast[1]+3): continue
        if any(((x-a)/(rx+f+1))**2+((y-hh*.3-b)/(ry+hh*.5))**2<1 for a,b,rx,ry in lakes) or any(abs(x-a)<6 and abs(y-b)<5 for a,b,_ in spots): continue
        spots.append((x,y,hh))
    for x,y,hh in sorted(spots,key=lambda s:s[1]): tree(g,x,y,hh,r)
    if mood: g=mood(g,None)
    for (x,y),n in list(zip(camp_,sz))[:tents if glows is None else glows]: g=glow(g.convert("RGB"),x,y-3,n*1.9,n*1.25,"#ffe0a0",(.08,.10,.14)).convert("RGBA")
    for i,((x,y),n) in enumerate(list(zip(camp_,sz))[:tents]):
        tent(g,x,y-1,n=n)
        if i<done-1 or done==5: smoke(g,x-n//2-3,y-n-1)
    # the fog lies on everything past the last camp and thins out towards it
    if done<5:
        yy,xx=np.mgrid[0:h,0:w]; m=np.zeros((h,w)); rr=np.random.default_rng(seed+9)
        for x,y,s in c[::7]:
            if s<done: continue
            for _ in range(3): a,b,z=x+(rr.random()-.5)*34,y-4+(rr.random()-.5)*16,9*(.6+.8*rr.random()); m=np.maximum(m,1-np.sqrt(((xx-a)/(z*2))**2+((yy-b)/z)**2))
        for (a,b),n in list(zip(camp_,sz))[:done] or [(pts[1],13),((pts[0][0],pts[0][1]-4),14)]: m*=np.clip((np.sqrt(((xx-a)/(n*2.6))**2+((yy-b+n*.7)/(n*1.7))**2)-1)*2,0,1)
        im=np.asarray(g.convert("RGB")).astype(float); chk=(xx+yy)%2==0
        for t,col,o in((.10,"#cfe3ec",.34),(.24,"#dcebf1",.42),(.42,"#eaf4f7",.46),(.62,"#ffffff",.4)): k=(m>t+.05)|((m>t)&chk); im[k]=im[k]*(1-o)+np.array(hx(col))*o
        g=Image.fromarray(im.round().astype("uint8")).convert("RGBA")
    for x,y in camp_[done:] if signs else (): sign(g,x,y)
    return g
def frame_(w,h,inner,plate,gold=False):
    """a carved frame round the view, with a paper plate under it"""
    im=Image.new("RGBA",(w+3,h+3),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((3,3,w+2,h+2),fill=(40,18,22,120)); d.rectangle((0,0,w-1,h-1),fill=q("#17131f"))
    for i,c in enumerate(("#dba066","#b87a48","#a86c40","#7a4a30")): d.rectangle((1+i,1+i,w-2-i,h-2-i),outline=q(c)); d.line((1+i,h-2-i,w-2-i,h-2-i),fill=q(("#8a5636","#8a5636","#a86c40","#dba066")[i])); d.line((w-2-i,1+i,w-2-i,h-2-i),fill=q(("#8a5636","#8a5636","#a86c40","#dba066")[i]))
    d.rectangle((5,5,w-6,h-6),fill=q("#17131f")); im.paste(inner,(6,6)); y=6+inner.height
    d.rectangle((5,y,w-6,y),fill=q("#17131f")); c,l,s=("#fff0c0","#fff9e4","#e3bf62") if gold else ("#fbe6d2","#fff4e8","#dcb79c"); d.rectangle((6,y+1,w-7,h-7),fill=q(c)); d.line((6,y+1,w-7,y+1),fill=q(l)); d.line((6,h-7,w-7,h-7),fill=q(s))
    for x in range(w-12): im.putpixel((6+x,6),tuple(int(v*.72) for v in im.getpixel((6+x,6))[:3])+(255,))                         # the frame's shadow on the view
    for a,b in((0,0),(w-7,0),(0,h-7),(w-7,h-7)):
        d.rectangle((a,b,a+6,b+6),fill=q("#17131f")); d.rectangle((a+1,b+1,a+5,b+5),fill=q("#e8b545")); d.line((a+1,b+1,a+5,b+1),fill=q("#ffe48f")); d.line((a+1,b+5,a+5,b+5),fill=q("#a87428")); d.rectangle((a+3,b+3,a+3,b+3),fill=q("#6b4620"))
    return im
VW,VH,PL_=83,205,30; IW=VW-12; IH=VH-12-PL_
SP=[(5,170),(22,143),(49,124),(21,103),(50,79),(26,64),(40,51)]
def view(done,plate=PL_,gold=False,name=None,rip=False):
    ih=VH-12-plate; top_=8 if ih<IH else 0; g=scene(IW,IH,42,SP,done,11,(44,50),((62,107,9,4),),((14,20,16),(56,10,24),(36,24,10)),44,clouds=((6,11,18),(44,9,13))).crop((0,top_,IW,top_+ih)); fr=frame_(VW,VH,g,plate,gold); png2(tornplate(fr,VW,VH,plate) if rip else fr,name or f"view-{done}")
for n in(0,3,4): view(n)
view(5,50,True)
WW,WH=168,112; WP=[(-6,88),(24,80),(56,66),(84,79),(116,64),(138,50),(150,42)]
png2(frame_(WW,WH+34,scene(WW-12,WH-12,38,WP,3,4,(140,42),((62,86,13,4),(104,48,9,2)),((30,14,20),(92,20,16),(128,8,24)),52,tall=(8,16),clouds=((14,9,20),(66,6,16),(112,11,14))),34),"view-wide")
def youmark():
    a=Image.open(B.R/ME).convert("RGBA"); a=a.resize((21,26),N).crop((2,0,19,15)); im=Image.new("RGBA",(23,27),(0,0,0,0)); d=ImageDraw.Draw(im)
    for i in range(6): d.line((11-5+i,20+i,11+5-i,20+i),fill=q("#17131f"))
    d.ellipse((0,0,22,22),fill=q("#17131f")); d.ellipse((1,1,21,21),fill=q("#ffce51")); d.ellipse((3,3,19,19),fill=q("#fff4cf"))
    for i in range(4): d.line((11-3+i,21+i,11+3-i,21+i),fill=q("#ffce51"))
    im.paste(a,(3,4),a); png2(im,"you-2")
youmark()
# ---- papers and headings on the same grid
NH=43
for k,s in(("distance",3),("places",7),("loop",4),("ready",2),("plain",9)): G.paper("day-"+k,k,53,NH,seed=s)
G.paper("pinned","pinned",114,18,pin=False,seed=6); png(rail(53,12),"name-l"); png(rail(55,12),"name-r"); png(rail(114,12),"name-wide")
# ---- a collected note is torn in two, straight through its picture
def ripline(w,left,right,seed,tooth=2):
    """for every column the last row that stays; it climbs to the right, with teeth"""
    r=np.random.default_rng(seed); out=[]; j=0
    for x in range(w):
        if x%2==0 or r.random()<.35: j=int(np.clip(j+r.integers(-tooth,tooth+1),-tooth,tooth))
        out.append(round(left+(right-left)*x/(w-1)+j))
    return out
def torn(name,kind,i,seed):
    """day-torn: what stays on the pin. day-fallen: what comes off, from the gold note"""
    w,top_=53,3; t=[min(29,max(v,26 if x<33 else 17)) for x,v in enumerate(ripline(w,29,20,seed))]; S=(40,18,22,120); fib=q("#fffdf6"); soft=q("#e9dcc6")
    def base(k): im=Image.open(O+f"day-{k}.png").convert("RGBA"); im=im.resize((im.width//2,im.height//2),N); ic=Image.open(B.R/IC/f"{DAY[i][3]}.png").convert("RGBA").resize((45,45),N); im.alpha_composite(ic,(102,42)); return np.asarray(im).copy()
    keep=base("plain"); fall=base("ready"); H_,W_=keep.shape[:2]
    for x in range(w+2):
        e=t[min(x,w-1)]+top_
        keep[(e+1)*3:,x*3:x*3+3]=0; fall[:(e+1)*3,x*3:x*3+3]=0
    for x in range(w):                                                                                                  # the white inside of the paper shows along the tear
        e=t[x]+top_; keep[e*3:e*3+3,x*3:x*3+3]=fib; fall[(e+1)*3:(e+1)*3+3,x*3:x*3+3]=fib
        if x%3!=1: keep[(e-1)*3:(e-1)*3+3,x*3:x*3+3]=soft
    sh=np.zeros_like(keep); a=keep[...,3]>200; sh[6:,6:][a[:-6,:-6]]=S; out=Image.fromarray(sh); out.alpha_composite(Image.fromarray(keep))
    for n,im in((f"torn-{i}",out),(f"fallen-{i}",Image.fromarray(fall))): im.resize((W_*2,H_*2),N).save(O+n+".png")
for i in range(3): torn("",None,i,(5,12,20)[i])
def tornplate(im,w,h,plate):
    """the caption under a collected week: the same tear, with the back of the frame behind it"""
    d=ImageDraw.Draw(im); y0=h-6-plate; t=ripline(w-12,plate-8,plate-15,8); d.rectangle((6,y0+1,w-7,h-7),fill=q("#54303a"))
    for x in range(6,w-6,9): d.line((x,y0+1,x,h-7),fill=q("#472832"))
    for x in range(w-12):
        e=y0+t[x]; d.line((6+x,e+1,6+x,min(h-7,e+3)),fill=q("#3a2028")); d.line((6+x,y0+1,6+x,e),fill=q("#f3ead9")); d.point((6+x,e),fill=q("#fffdf6")); d.point((6+x,e-1),fill=q("#e9dcc6"))
    d.line((6,y0+1,w-7,y0+1),fill=q("#fffaf0")); return im
def pic2(name,x,y,css=""): w,h=Image.open(B.R/A/f"{name}.png").size; return img(A+name+".png",x,y,w/2,h/2,css)
view(5,40,name="view-collected",rip=True)
def name(s,left,x,w,file,y=237): return pic(file,x,y)+T(s,x+10,y+1,22,CREAM,400,"J",lh=34)+T(left.replace(" left",""),x,y+9,13,TAN,600,w=w-9,align="right",lh=18)
def T_(html,x,y,w,css=""): return f'<div class="S" style="left:{x}px;top:{y}px;width:{w}px;{css}">{html}</div>'
def coin(xp,c,size=14,color=SOFT): return f'<b style="font-weight:600;font-size:{size}px;color:{color}">{xp} XP</b><img class="in" src="{B.U(COIN)}" style="width:16px;height:16px;margin:0 4px 0 9px"><b style="font-weight:600;font-size:{size}px;color:{color}">{c}</b>'
row="display:flex;align-items:center;height:20px;"
Y=[282,423,564]
CHECK='<i class="in" style="font-size:17px;color:#1F6B45;margin-right:4px">check_circle</i><b style="font-size:14px;color:#1F6B45">Collected</b>'
def day(i,state="",zero=False):
    k,a,b,ic,v,f,xp,c=DAY[i]; y=Y[i]; t=f"{a} {b}"; v,f=(0,{"70%":"0%","15 / 20":"0 / 20"}.get(f,f)) if zero else (v,f)
    if state in("ready","asked"): return pic("day-ready",24,y-9)+T(t,36,y+11,16,INK,700,lh=21)+T("Finished",36,y+34,14,"#1F6B45",700,lh=18)+img(IC+ic+".png",126,y+33,45,45)+T_(coin(xp,c),36,y+54,90,row)+(button("Collect",36,y+84,135,40) if state=="ready" else "")
    if state=="done": return pic(f"torn-{i}",24,y-9)+T(t,36,y+11,16,INK,700,lh=21)+T_(CHECK,36,y+33,90,row)+T_(coin(xp,c),36,y+54,90,row)
    return pic("day-"+k,24,y-9)+T(t,36,y+11,16,INK,700,lh=21)+T(f,36,y+37,27,INK,400,"J",lh=32)+img(IC+ic+".png",126,y+33,45,45)+bar(36,y+84,135,v,k,9)+T_(coin(xp,c),36,y+99,135,row)
VX,VY=201,282; P=lambda p:(VX+12+p[0]*2,VY+12+p[1]*2)
def week_(n):
    if n=="done": return pic2("view-collected",VX,VY)+T("Explore on 5 days",VX+12,VY+325,15.5,INK,700,w=142,align="center",lh=20)+T_(CHECK,VX+12,VY+346,142,row+"justify-content:center")
    out=pic2(f"view-{n}",VX,VY)
    for k in range(n+1,6): x,y=P(SP[k]); out+=T(str(k),x-19,y-32,20,INK,400,"J",w=40,align="center",lh=22)
    if 0<n<5: x,y=P(SP[n]); out+=pic2("you-2",x-22,y-(11 if n<3 else 9)*2-52)
    if n==5: return out+T("Explore on 5 days",VX+12,VY+304,15.5,INK,700,w=142,align="center",lh=20)+T_(coin(180,40),VX+12,VY+326,142,row+"justify-content:center")+button("Collect",VX+18,VY+350,130,43)
    return out+T("Explore on 5 days",VX+12,VY+344,15.5,INK,700,w=142,align="center",lh=20)+T(f"{n} / 5",VX+19,VY+367,22,INK,400,"J",lh=26)+T_(coin(180,40,13).replace("margin:0 4px 0 9px","margin:0 3px 0 6px"),VX+12,VY+370,136,row+"justify-content:flex-end")
def pinrow(y=705): return pic("pinned",24,y-9)+I("push_pin",36,y+9,20,"#5B35A0")+T("Close a valid loop",62,y+8,16,INK,700,lh=21)+T("19 of 20 days",24,y+10,14,"#5B35A0",700,w=326,align="right",lh=19)+bar(62,y+34,288,.95,"pinned",7)
G.board("board-mid",239)
def F(title,note,today_=D,week_left=W,states=("","",""),n=3,zero=False,pin_=True,pet=True):
    c=(name("Today",today_,24,159,"name-l"),"".join(day(i,states[i],zero) for i in range(3)),name("This week",week_left,201,165,"name-r"),week_(n),pinrow() if pin_ else "")
    t,s,nt=page(title,*c,note=note,pet=pet); return (t,s if pin_ else s.replace(A+"board.png",A+"board-mid.png"),nt)
def largetext():
    k,a,b,ic,v,f,xp,c=DAY[2]; y=186; cut=lambda y,h,inner:f'<div style="left:0px;top:{y}px;width:390px;height:{h}px;overflow:hidden">{inner}</div>'
    out=pic("large-loop",24,y-9,folder=G_)+T("Close a loop",42,y+13,22,INK,700,lh=28)+T("0 / 1",42,y+43,34,INK,400,"J",lh=38)+img(IC+ic+".png",285,y+24,60,60)+bar(42,y+90,300,0,k,11)+T_(coin(xp,c,19),42,y+108,300,"display:flex;align-items:center;height:26px")
    y=348; out+=pic("name-wide",24,y)+T("This week",38,y,31,CREAM,400,"J",lh=36)+T("2d 6h left",24,y+7,18,TAN,600,w=328,align="right",lh=23)
    vx,vy=24,393; out+=pic2("view-wide",vx,vy); Q=lambda p:(vx+12+p[0]*2,vy+12+p[1]*2)
    for n in(4,5): x,yy=Q(WP[n]); out+=T(str(n),x-19,yy-32,20,INK,400,"J",w=40,align="center",lh=22)
    x,yy=Q(WP[3]); out+=pic2("you-2",x-22,yy-72); b0=vy+(WH-6)*2+2
    out+=T("Explore on 5 days",vx+24,b0+3,23,INK,700,lh=29)+T("3 / 5",vx+24,b0+31,32,INK,400,"J",lh=34)+T_(coin(180,40,19),vx+12,b0+35,300,"display:flex;align-items:center;height:26px;justify-content:flex-end")
    y=702; out+=pic("pinned-large",24,y-9)+I("push_pin",38,y+13,26,"#5B35A0")+T("Close a valid loop",72,y+11,22,INK,700,lh=28)+T("19 of 20 days",72,y+41,19,"#5B35A0",700,lh=24)+bar(72,y+74,274,.95,"pinned",11)
    t,sec,n=page("6 · Large text, scrolled down",note="One column, with a wide view.",pet=False); long_=lambda y,css="":img(A+"board-long.png",0,y,390,846,css)
    # the sky stays, and the board has scrolled up under the switch
    return t,sec.replace(pic("board",0,0),long_(0)+cut(156,688,long_(-326)+long_(220,"clip-path:inset(300px 0 0 0)"))+out).replace(img(ME,205,762,63,78),""),n
G.paper("pinned-large","pinned",114,34,pin=False,seed=6)
def tearing():
    """the frames of tearing.gif: tapped, confirmed by the server, ripped from left to right, and down"""
    y=Y[1]; out=[]; xp,c=DAY[1][6:]; title=T("Explore 20 places",36,y+11,16,INK,700,lh=21)
    def fr(note,over="",gain=None):
        g="" if gain is None else f'<div style="left:24px;top:{y+100-gain*8}px;width:159px;height:30px;opacity:{0 if gain<.3 else 1 if gain<1.2 else max(0,(1.5-gain)/.3):.2f};display:flex;align-items:center;justify-content:center;gap:6px"><b class="J" style="font-size:23px;white-space:nowrap;font-weight:400;color:{GOLD};text-shadow:-2px 0 #17131f,2px 0 #17131f,0 2px #17131f,0 -2px #17131f">+{xp} XP</b><b class="J" style="margin-left:6px;font-size:23px;white-space:nowrap;font-weight:400;color:{GOLD};text-shadow:-2px 0 #17131f,2px 0 #17131f,0 2px #17131f,0 -2px #17131f">+{c}</b><img class="in" src="{B.U(COIN)}" style="width:24px;height:24px"></div>'
        body=name("Today",D,24,159,"name-l")+day(0)+note+day(2)+name("This week",W,201,165,"name-r")+week_(3)+pinrow()+over+g
        return page("",body)[1]
    def low(dx,dy,rot,op=1,origin="159px 60px"): return f'<div style="left:24px;top:{y-9}px;width:165px;height:144px;transform-origin:{origin};transform:translate({dx}px,{dy}px) rotate({rot}deg);opacity:{op}">{pic("fallen-1",0,0)}{button("Collect",12,93,135,40)}</div>'
    still=day(1,"done"); wait=day(1,"asked")+box(36,y+84,131,36,"background:#e2ca88;border:2px solid #17131f;border-radius:12px;display:flex;align-items:center;justify-content:center",'<b style="font-size:17px;color:#141821">Collecting</b>')
    seq=[(day(1,"ready"),"",None,1100),(wait,"",None,450)]
    seq+=[(still,low(0,k*1.2,-k*2.1),None,70) for k in(1,2,3,4)]
    for k in range(1,11): t=k/10; seq.append((still,low(-6*t,8+330*t*t,-9-26*t,1 if k<8 else (11-k)/4,"80px 90px"),t,50))
    seq+=[(still,"",1.1,500),(still,"",1.3,70),(still,"",1.4,70),(still,"",None,1800)]
    B.board("tearing",1,[fr(n,o,g) for n,o,g,_ in seq]); (H/"mockups/tearing.json").write_text(__import__("json").dumps([ms for *_,ms in seq]))
if __name__=="__main__":
    show("5-the-board",3,[F("1 · A normal day","A tent for every day out. Fog covers what’s left."),F("2 · One of today’s is finished","The note turns gold where it hangs.",states=("","ready","")),F("3 · The week is finished","The fog is gone. Collect sits under the view.",week_left="6h 12m",n=5),
     F("4 · Monday, nothing pinned","The board gets shorter without a pin.",week_left="6d 6h",n=0,zero=True,pin_=False,pet=False),F("5 · Today is done","Torn, but you can still read what you did.",states=("done",)*3,n=4),largetext()])
    show("6-collected",3,[F("One collected","The top half stays on its pin.",states=("done","","")),F("All of today collected","The clock now counts to the new goals.",states=("done",)*3,n=4),F("The week collected","Its caption is torn the same way.",states=("done","done",""),week_left="6h 12m",n="done")])
    tearing()
