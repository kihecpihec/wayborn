# Three ways to tell this week's goal from today's on the notice board, and the states of the first one.
# Run: python3 design/places/goals/week/build_mockups.py && node design/places/streaks/render_mockups.mjs ../goals/week/mockups
import importlib.util, sys; from pathlib import Path
H=Path(__file__).resolve().parent; PL=H.parents[1]; sys.path.insert(0,str(PL)); sys.path.insert(0,str(PL/"streaks"))
def load(name,path): s=importlib.util.spec_from_file_location(name,path); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); return m
G=load("goals_art",PL/"goals/build_goals.py"); B=load("cairn",PL/"streaks/build_mockups.py")
import pixel; from pixel import *
O=art_folder(__file__); G.O=O; A="design/places/goals/week/art/"; G_="design/places/goals/art/"; IC="prototype/map/assets/ui/goals/"
B.U=lambda p:"../../../../../"+p; B.OUT=H/"mockups"; B.CSS=B.CSS.replace("../../../../","../../../../../")
T,I,img,box,COIN,ME,PET=(getattr(B,n) for n in "T I img box COIN ME PET".split())
INK,SOFT,CREAM,TAN,GOLD,WOOD="#33191F","#6B4A48","#FFF1DC","#E9C9A4","#FFCE51","#3A2020"
BAR={"distance":"#A8611C","places":"#2F6DB3","loop":"#2E7D55","days":"#B5502B","pinned":"#7A55B8"}
# ---- art, one cell is 3 pt
G.board("board",259); G.board("board-long",400)
for k,s in(("distance",3),("places",7),("loop",4)): G.paper("small-"+k,k,35,51,seed=s); G.paper("slip-"+k,k,53,37,seed=s)
def png(im,name): im.resize((im.width*6,im.height*6),N).save(O+name+".png")
def rail(w=117,h=11):
    """a batten across the board: everything under it belongs to its name"""
    im=Image.new("RGBA",(w,h+1),(40,18,22,120)); d=ImageDraw.Draw(im); d.rectangle((0,0,w-1,h-1),fill=hx("#54303a")); d.line((0,0,w-1,0),fill=hx("#7a4a42")); d.line((0,h-1,w-1,h-1),fill=hx("#3a2020"))
    r=np.random.default_rng(4)
    for _ in range(w//6): x,y=int(r.integers(4,w-8)),int(r.integers(2,h-2)); d.line((x,y,x+int(r.integers(2,6)),y),fill=hx("#4a2932"))
    return im
png(rail(),"rail"); png(rail(56),"rail-half")
def scroll(name,w,h,gold=False):
    """the week's goal is a cloth on two rods, never a sheet of paper on a pin"""
    c,sh,ed=(hx(x) for x in (("#fff4cf","#ecd79c","#c9a868") if gold else ("#fbdcc6","#e6b99c","#bf8a70"))); im=Image.new("RGBA",(w+2,h+2),(0,0,0,0)); d=ImageDraw.Draw(im); S=(40,18,22,120)
    d.rectangle((5,4,w-2,h+1),fill=S); d.rectangle((3,2,w-4,h-3),fill=c); d.rectangle((3,2,4,h-3),fill=sh); d.rectangle((w-5,2,w-4,h-3),fill=sh)
    for y0 in(5,h-7): d.line((6,y0,w-7,y0),fill=ed); [d.point((x,y0+1),fill=ed) for x in range(7,w-7,3)]
    for y in(0,h-5):
        d.rectangle((1,y,w-2,y+4),fill=hx("#17131f")); d.rectangle((2,y+1,w-3,y+3),fill=hx("#a86c40")); d.line((2,y+1,w-3,y+1),fill=hx("#dba066")); d.line((2,y+3,w-3,y+3),fill=hx("#6b3f30"))
        for x in(0,w-4): d.rectangle((x,y,x+3,y+4),fill=hx("#17131f")); d.rectangle((x+1,y+1,x+2,y+3),fill=hx("#ffce51")); d.line((x+1,y+3,x+2,y+3),fill=hx("#b9852c"))
    png(im,name)
scroll("scroll",112,53); scroll("scroll-gold",112,68,True); scroll("scroll-tall",55,118); scroll("scroll-large",112,76)
def stamp(name,kind,n=17):
    """a red ink disc with the compass star left out; kind says where the ink missed a spot"""
    im=Image.new("RGBA",(n,n),(0,0,0,0)); px=im.load(); c=8; red=hx("#c2452f")+(255,); star=("....#....","....#....","...###...","..#####..","#########","..#####..","...###...","....#....","....#....")
    for y in range(n):
        for x in range(n):
            q=np.hypot(x-c,y-c)
            if kind is None:
                if 7.5<q<8.5 and int((np.arctan2(y-c,x-c)+np.pi)/(2*np.pi)*24)%2==0: px[x,y]=hx("#a87458")+(255,)
            elif 7.4<q<8.5 or (q<6.4 and not(abs(x-c)<5 and abs(y-c)<5 and star[y-c+4][x-c+4]=="#")): px[x,y]=red
    if kind is not None:
        for x,y in(((3,5),(4,5),(12,13)),((13,5),(5,13),(16,8)),((4,12),(12,3),(3,12)),((13,11),(13,12),(8,0)),((5,3),(12,12),(0,8)))[kind]: px[x,y]=(0,0,0,0)
    png(im,name)
for i in range(5): stamp(f"stamp-{i+1}",i)
stamp("stamp-empty",None)
FL=(("#e2574c","#a8362f"),("#ffce51","#c98a2e"),("#4aa56c","#2c7048"),("#4d8fd6","#2c5f9e"),("#9b74d0","#6a479c"))
rope=lambda x:round(3+9*(1-((x-58)/58)**2))
def bunting(done):
    im=Image.new("RGBA",(117,40),(0,0,0,0)); d=ImageDraw.Draw(im)
    for i in range(5):
        cx=12+i*23; y=rope(cx)
        for sh in(1,0):
            for j in range(22):
                w=9; cut=max(0,j-15)
                for x in range(-w,w+1):
                    if j>=15 and abs(x)<cut: continue                                                                 # swallow-tail
                    X,Y=cx+x+sh*2,y+1+j+sh*2; edge=abs(x)==w or j in(0,21) or (j>=15 and abs(x)==cut)
                    if sh: im.putpixel((X,Y),(40,18,22,120)) if i<done else None
                    elif i<done: im.putpixel((X,Y),hx("#17131f" if edge else FL[i][1] if x>5 or j==1 else FL[i][0])+(255,))
                    else: im.putpixel((X,Y),(hx("#e9c9a4")+(255,)) if edge and (X+Y)%4<2 else (40,18,22,70))
    for x in range(117): y=rope(x); d.point((x,y),fill=hx("#17131f")); d.point((x,y-1),fill=hx("#e9c9a4" if x%3 else "#b98a55")); d.point((x,y-2),fill=hx("#17131f"))
    for x in(1,115): d.rectangle((x-1,0,x+1,4),fill=hx("#ffce51"))
    png(im,f"bunting-{done}")
bunting(3)
CAMPS=[(12,73),(33,63),(12,51),(33,40),(20,25)]
def trailmap():
    """the week as a drawn map: five camps on one trail"""
    im=Image.new("RGBA",(45,86),(0,0,0,0)); d=ImageDraw.Draw(im); q=lambda c:hx(c)+(255,); r=np.random.default_rng(9)
    for x,y in((34,79),(39,81),(4,62),(23,53),(40,52),(4,39),(9,37),(18,38),(37,26),(41,28),(6,27)):                     # little trees
        for j in range(6): d.line((x-j//2,y-6+j,x+j//2,y-6+j),fill=q("#5f9676" if j%2 else "#3f7347"))
        d.point((x,y),fill=q("#7a4a30"))
    for x,y in((8,13),(38,10)):
        for j in range(8): d.line((x-j,y-6+j,x+j,y-6+j),fill=q("#b99a92" if j>2 else "#fff7ee")); d.point((x+j,y-6+j),fill=q("#8a6a68"))
    for y0,x0 in((71,30),(31,26)):
        for i in range(12): d.point((x0+i,y0+[0,0,1,1][i%4]),fill=q("#6fa3cf")); d.point((x0+i-2,y0+3+[0,0,1,1][i%4]),fill=q("#6fa3cf"))
    pts=[(24,82)]+CAMPS
    for i,((x0,y0),(x1,y1)) in enumerate(zip(pts,pts[1:])):
        m=max(abs(x1-x0),abs(y1-y0)); on=i<3
        for k in range(m):
            t=k/m; x=round(x0+(x1-x0)*t); y=round(y0+(y1-y0)*t+3*np.sin(t*np.pi))
            if on or k%4<2: d.rectangle((x,y,x+1,y+1),fill=q("#b5402b" if on else "#c79f88"))
    for i,(x,y) in enumerate(CAMPS):
        if i<3:
            for j in range(8): d.line((x-j,y-5+j,x+j,y-5+j),fill=q("#17131f")); 
            for j in range(1,7): d.line((x-j+1,y-5+j,x+j-1,y-5+j),fill=q("#e2574c")); d.line((x,y-5+j,x+j-1,y-5+j),fill=q("#b23c38"))
            d.rectangle((x-1,y-1,x+1,y+1),fill=q("#ffce51")); d.line((x,y-10,x,y-6),fill=q("#17131f")); d.rectangle((x+1,y-10,x+4,y-8),fill=q("#ffce51"))
        else:
            for j in range(8):
                d.line((x-j,y-5+j,x+j,y-5+j),fill=q("#fbdcc6"))
                if j%3<2: d.point((x-j,y-5+j),fill=q("#8a5a44")); d.point((x+j,y-5+j),fill=q("#8a5a44"))
            for a in range(-6,7,1):
                if a%3: d.point((x+a,y+2),fill=q("#8a5a44"))
    png(im,"trail-map")
trailmap()
# ---- the page
def pic(name,x,y,css="",folder=A): w,h=Image.open(B.R/folder/f"{name}.png").size; return img(folder+name+".png",x,y,w/2,h/2,css)
def top():
    out=I("arrow_back",17,64,24,"#F9FAFF")+T("Goals",54,62,22,"#F9FAFF",700)+box(328,54,44,44,f"background:{WOOD};border-radius:22px")+I("history",339,65,22,"#F9FAFF")
    out+=box(20,108,350,44,f"background:{WOOD};border-radius:14px")+box(23,111,117,38,"background:#6b4534;border-radius:12px")
    return out+"".join(T(s,20+i*117,119,16,"#F9FAFF" if i==0 else TAN,700,w=117,align="center") for i,s in enumerate(("Now","Mastery","Trials")))
def page(title,*c,long=False,note="",pet=True):
    who="" if long else img(ME,205,762,63,78)+(img(PET,262,783,57,57) if pet else "")
    return title,f'<section style="background:#234636">{pic("board-long" if long else "board",0,0)}{"".join(c)}{who}{top()}{B.status()}{B.home("#F9FAFF")}</section>',note
def bar(x,y,w,v,kind,h=8): return box(x,y,w,h,"background:rgba(51,25,31,.2);border-radius:2px",box(0,0,round(w*v),h,f"background:{BAR.get(kind,kind)};border-radius:2px"))
def pay(xp,c,x,y,size=13,color=SOFT): return f'<p class="S" style="left:{x}px;top:{y}px;font-size:{size}px;line-height:18px;color:{color};font-weight:600;white-space:nowrap;display:flex;align-items:center;gap:4px"><b style="font-weight:600">{xp} XP</b><img class="in" src="{B.U(COIN)}" style="width:14px;height:14px;margin-left:5px"><b style="font-weight:600">{c}</b></p>'
def head(name,left,y,x=21,half=False,size=28): w=168 if half else 351; return pic("rail-half" if half else "rail",x,y)+T(name,x+14,y-1,size if not half else 22,CREAM,400,"J",lh=33)+T(left,x,y+7,14 if not half else 13,TAN,600,w=w-14,align="right",lh=19)
DAY=(("distance","Walk","3 km","icon-shoe",.7,"70%",40,10),("places","Explore","20 places","icon-compass",.75,"15 / 20",60,18),("loop","Close","a loop","icon-loop",0,"0 / 1",80,10))
def small(i,x,y,zero=False):
    k,a,b,ic,v,f,xp,c=DAY[i]; v,f=(0,{"70%":"0%","15 / 20":"0 / 20"}.get(f,f)) if zero else (v,f)
    return pic("small-"+k,x,y)+img(IC+ic+".png",x+11,y+15,30,30)+T(a,x+11,y+49,16,INK,700,lh=19)+T(b,x+11,y+68,16,INK,700,lh=19)+bar(x+11,y+95,83,v,k)+T(f,x+11,y+108,15,INK,700,lh=19)+pay(xp,c,x+11,y+131)
def today(y,**k): return "".join(small(i,x,y,**k) for i,x in enumerate((24,138,252)))
def medium(i,x,y):
    k,a,b,ic,v,f,xp,c=DAY[i]; return pic("note-"+k,x,y,folder=G_)+T(f"{a} {b}",x+14,y+19,16,INK,700,lh=21)+T(f,x+14,y+44,15,INK,700,lh=19)+img(IC+ic+".png",x+122,y+43,30,30)+bar(x+14,y+79,140,v,k)+pay(xp,c,x+14,y+97)
def slip(i,x,y):
    k,a,b,ic,v,f,xp,c=DAY[i]; return pic("slip-"+k,x,y)+T(f"{a} {b}",x+12,y+18,16,INK,700,lh=21)+T(f,x+12,y+42,15,INK,700,lh=19)+img(IC+ic+".png",x+119,y+40,30,30)+bar(x+12,y+70,135,v,k)+pay(xp,c,x+12,y+87)
def stamps(n,x,y,step=61):
    out=""
    for i in range(5): out+=pic(f"stamp-{i+1}",x+i*step,y+(0,3,0,-3,0)[i]) if i<n else pic("stamp-empty",x+i*step,y)+T(str(i+1),x+i*step,y,24,"#8A5A44",400,"J",w=51,align="center",lh=51)
    return out
def poster(n,y,x=24): return pic("scroll",x,y)+T("Explore on 5 days",x+22,y+22,20,INK,700,lh=25)+pay(180,40,x+224,y+26,14)+stamps(n,x+22,y+54)+T(f"{n} of 5 days",x+22,y+113,16,INK,700,lh=21)+T("One adventure a day is enough",x+113,y+115,14,SOFT,600,lh=19)
def gold(y): return pic("scroll-gold",24,y)+T("Finished",46,y+23,14,"#1F6B45",700,lh=18)+T("Explore on 5 days",46,y+41,20,INK,700,lh=25)+pay(180,40,248,y+45,14,INK)+stamps(5,46,y+75)+button("Collect",46,y+135,292)
def button(s,x,y,w,h=46): return box(x,y,w-4,h-4,f"background:{GOLD};border:2px solid #17131f;border-radius:12px;display:flex;align-items:center;justify-content:center",f'<b style="font-size:17px;color:#141821">{s}</b>')
def ready(y,t,xp,c,by): return pic("strip-ready",24,y,"transform:rotate(-1.5deg)",folder=G_)+pic("pin",183,y-9,folder=G_)+T("Finished",42,y+21,14,"#1F6B45",700,lh=18)+T(t,42,y+39,18,INK,700,lh=23)+pay(xp,c,42,y+65,14)+T(by,42,y+87,13,SOFT,600,lh=17)+button("Collect",250,y+38,96,50)
def pinned(y): return pic("strip-pinned",24,y,folder=G_)+T("Pinned · Loopkeeper",42,y+19,14,"#5B35A0",700,lh=18)+T("Close a valid loop",42,y+38,18,INK,700,lh=23)+T("19 of 20 days · Meridian mantle",42,y+63,14,SOFT,600,lh=18)+bar(42,y+89,230,.95,"pinned")+img("prototype/map/assets/progression/items/meridian_mantle.png",288,y+30,63,63,"object-fit:contain")
def stub(y,t,k=16): return pic("stub",24,y,folder=G_)+I("check",41,y+21,18,"#1F6B45")+T(t,68,y+(19 if k==16 else 16),k,INK,700,lh=21 if k==16 else 26)+T("Collected",24,y+(20 if k==16 else 18),14 if k==16 else 18,"#1F6B45",700,w=318,align="right",lh=19 if k==16 else 23)
D,W="6h 12m left","2d 6h left"
# ---- now, and three ways
def note(k,t,l,ic,v,f,r,x,y): return pic("note-"+k,x,y,folder=G_)+T(t,x+14,y+19,16,INK,700,lh=21)+T(l,x+14,y+43,13,SOFT,600,lh=17)+img(IC+ic+".png",x+126,y+40,28,28)+bar(x+14,y+72,140,v,k)+T(f,x+14,y+86,14,INK,700,lh=18)+T(r,x+14,y+106,13,SOFT,600,lh=17)
NOW=page("Now in the app",pinned(231),note("distance","Walk 3 km",D,"icon-shoe",.7,"70%","40 XP · 10 coins",24,363),note("places","Explore 20 places",D,"icon-compass",.75,"15 / 20","60 XP · 18 coins",200,363),note("loop","Close a loop",D,"icon-loop",0,"0 / 1","80 XP · 10 coins",24,505),note("days","Explore on 5 days",W,"icon-calendar",.6,"3 / 5","180 XP · 40 coins",200,505),note="The week’s goal is one more note.")
OPA=page("A · The week’s cloth",pinned(228),head("Today",D,357),today(390),head("This week",W,561),poster(3,600),note="A cloth with a stamp for every day out.")
OPB=page("B · Side by side",head("Today",D[:-5],240,half=True),"".join(slip(i,24,273+i*120) for i in range(3)),head("This week",W[:-5],240,x=201,half=True),pic("scroll-tall",204,279),T("Explore on 5 days",204,300,16,INK,700,w=165,align="center",lh=20),pic("trail-map",219,318),T("3 of 5 days",204,570,16,INK,700,w=165,align="center",lh=20),pay(180,40,246,590),pinned(640),note="A trail map with a camp for every day out.")
OPC=page("C · Flags for the week",head("This week",W,240),pic("bunting-3",21,276),T("Explore on 5 days",36,390,20,CREAM,700,lh=25),T("3 of 5 days",36,414,15,CREAM,600,lh=20),pay(180,40,270,394,14,CREAM),head("Today",D,444),medium(0,24,480),medium(1,200,480),medium(2,24,621),pic("note-pinned",200,621,folder=G_),T("Close a valid loop",214,640,16,INK,700,lh=21),T("Pinned · Loopkeeper",214,664,13,"#5B35A0",700,lh=17),bar(214,700,140,.95,"pinned"),T("19 of 20 days",214,718,13,SOFT,600,lh=17),note="A flag goes up for every day out.")
def show(name,cols,fs): B.board(name,cols,[f'<div><h2>{t}</h2>{f}'+(f'<h3>{n}</h3>' if n else "")+"</div>" for t,f,n in fs])
show("1-three-ways",4,[NOW,OPA,OPB,OPC])
# ---- A in other states
big=lambda i,y:(lambda k,a,b,ic,v,f,xp,c:pic("large-"+k,24,y,folder=G_)+T(f"{a} {b}",42,y+20,21,INK,700,lh=27)+T(f,42,y+50,19,INK,700,lh=24)+img(IC+ic+".png",288,y+20,48,48)+bar(42,y+84,290,v,k,11)+pay(xp,c,42,y+110,17))(*DAY[i])
STATES=[page("A1 · Monday, nothing done yet",head("Today",D,237),today(270,zero=True),head("This week","6d 6h left",453),poster(0,492),pet=False,note="Five empty rings show the whole week."),
 page("A2 · One of today’s is finished",head("Today",D,237),ready(279,"Explore 20 places",60,18,"Collect by Sun 01:00"),medium(0,24,408),medium(2,200,408),head("This week",W,555),poster(3,594),note="It turns gold and stays under Today."),
 page("A3 · The week is finished",head("This week","Collect by Tue 01:00",237),gold(276),head("Today",D,492),today(525),note="The cloth turns gold and moves to the top."),
 page("A4 · Today is done",head("Today","New in 6h 12m",237),stub(270,"Walk 3 km"),stub(318,"Explore 20 places"),stub(366,"Close a loop"),head("This week",W,435),poster(4,474),note="The week’s cloth stays up."),
 page("A5 · Large text",head("Today",D,237,size=32),big(2,270),stub(420,"Walk 3 km",20),stub(468,"Explore 20 places",20),head("This week",W,537,size=32),pic("scroll-large",24,576),T("Explore on 5 days",46,599,26,INK,700,lh=33),stamps(3,46,642),T("3 of 5 days",46,704,21,INK,700,lh=27),pay(180,40,215,708,18),T("One adventure a day is enough",46,735,18,SOFT,600,lh=24),long=True,note="One column. The board scrolls.")]
show("2-states-of-a",5,STATES)
