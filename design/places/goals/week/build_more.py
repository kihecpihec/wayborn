# Boards with other goals, and the states the approved board still missed.
# Run: python3 design/places/goals/week/build_more.py && node design/places/streaks/render_mockups.mjs ../goals/week/mockups && python3 design/places/goals/week/render_tearing.py
import sys,json; from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import build_board as BB; from build_board import *
Q=lambda c:q(c); DARK="#17131f"
# ---- every weekly goal has its own land: another end of the trail, another season
def windmill(im,x,y):
    d=ImageDraw.Draw(im)
    for j in range(20): k=4+j*3//19; d.line((x-k-1,y-20+j,x+k+1,y-20+j),fill=Q("#3a3f5e")); d.line((x-k,y-20+j,x+k,y-20+j),fill=Q("#f1e2cd")); d.line((x+k-2,y-20+j,x+k,y-20+j),fill=Q("#bda9a6"))
    for j in range(6): d.line((x-j-1,y-26+j,x+j+1,y-26+j),fill=Q("#3a3f5e")); d.line((x-j,y-26+j+1,x+j,y-26+j+1),fill=Q("#b5483f"))
    d.rectangle((x-2,y-5,x+1,y-1),fill=Q("#5a3a34")); d.rectangle((x-1,y-13,x,y-11),fill=Q("#4a4668")); cx,cy=x,y-21
    for a,b in((1,1),(1,-1),(-1,1),(-1,-1)):
        for i in range(2,13):
            X,Y=cx+a*i,cy+b*i
            if i>4: d.line((X,Y,X+(3 if a*b<0 else -3)*(1 if b<0 else -1)*(-1 if a*b<0 else 1)*-1,Y),fill=Q("#fff6e2"))
            d.point((X,Y),fill=Q("#5a3a34")); d.point((X+1,Y),fill=Q("#5a3a34"))
    d.rectangle((cx-1,cy-1,cx+1,cy+1),fill=Q("#ffce51"))
def lighthouse(im,x,y):
    d=ImageDraw.Draw(im); d.rectangle((x+5,y-7,x+13,y),fill=Q("#3a3f5e")); d.rectangle((x+6,y-6,x+12,y-1),fill=Q("#f1e2cd")); d.rectangle((x+8,y-4,x+9,y-2),fill=Q("#ffce51"))
    for j in range(5): d.line((x+4+j,y-7-j,x+14-j,y-7-j),fill=Q("#b5483f"))
    for j in range(24):
        k=3+j*3//23; d.line((x-k-1,y-24+j,x+k+1,y-24+j),fill=Q("#3a3f5e")); r=(j//5)%2==1; d.line((x-k,y-24+j,x+k,y-24+j),fill=Q("#d2503f" if r else "#fff6ea")); d.line((x+k-1,y-24+j,x+k,y-24+j),fill=Q("#9c3535" if r else "#c9b9bd"))
    d.rectangle((x-5,y-26,x+5,y-25),fill=Q("#3a3f5e")); d.rectangle((x-3,y-31,x+3,y-27),fill=Q("#3a3f5e")); d.rectangle((x-2,y-30,x+2,y-27),fill=Q("#ffe07a")); d.point((x,y-29),fill=Q("#ffffff"))
    for j in range(4): d.line((x-3+j,y-32-j,x+3-j,y-32-j),fill=Q("#b5483f"))
    o=Image.new("RGBA",im.size,(0,0,0,0)); e=ImageDraw.Draw(o)
    for i in range(4,34): e.line((x-i,y-29-i//6,x-i,y-29+i//5),fill=(255,236,150,max(0,120-i*3)))
    im.alpha_composite(o)
def hut(im,x,y):
    d=ImageDraw.Draw(im); d.rectangle((x-12,y-11,x+12,y),fill=Q(DARK)); d.rectangle((x-11,y-11,x+11,y-1),fill=Q("#8a5636"))
    for j in(2,5,8): d.line((x-11,y-j,x+11,y-j),fill=Q("#6b3f30"))
    for a in(-8,5): d.rectangle((x+a-1,y-8,x+a+4,y-4),fill=Q("#4a2a2a")); d.rectangle((x+a,y-7,x+a+3,y-5),fill=Q("#ffce51"))
    d.rectangle((x-2,y-7,x+2,y-1),fill=Q("#4a2a2a")); d.rectangle((x+5,y-25,x+8,y-15),fill=Q("#5b6378")); d.rectangle((x+4,y-26,x+9,y-25),fill=Q("#ffffff"))
    for j in range(12): k=round(j*1.35)+1; d.line((x-k-1,y-22+j,x+k+1,y-22+j),fill=Q("#5d6b90")); d.line((x-k,y-22+j,x+k,y-22+j),fill=Q("#ffffff" if j<9 else "#cfdcf0"))
    smoke(im,x+6,y-28)
def greens(a,bare): R,G_2,B_=(a[...,i].astype(float) for i in range(3)); m=(G_2>R+3)&(G_2>B_+3); return m&(np.abs(a[...,:3].astype(int)-bare[...,:3]).sum(-1)>0) if bare is not None else m
def autumn(g,bare):
    a=np.asarray(g).copy(); m=greens(a,bare); R,G2,B2=(a[...,i].astype(float) for i in range(3)); yy,xx=np.mgrid[0:a.shape[0],0:a.shape[1]]; k=.5+.5*np.sin(xx//9*2.1+yy//13*1.7) if bare is None else .8
    for i,v in enumerate((G2*1.12+34,G2*(.62+.26*k)+R*.12,B2*.5+10)): c=a[...,i]; c[m]=np.clip(v,0,255)[m]
    return Image.fromarray(a)
def winter(g,bare):
    a=np.asarray(g).copy(); m=greens(a,bare); L=a[...,:3].astype(float).mean(-1)
    if bare is None: return g
    for i,(k,o) in enumerate(((.62,126),(.6,140),(.46,170))): c=a[...,i]; c[m]=np.clip(L*k+o,0,255)[m]
    return Image.fromarray(a)
flip=lambda ps:[(70-x,y) for x,y in ps]; FP=flip(SP)
LANDS={"days":dict(cast=(44,50),lakes=((62,107,9,4),),peak=((14,20,16),(56,10,24),(36,24,10)),clouds=((6,11,18),(44,9,13)),pts=SP,seed=11,trees=44),
 "distance":dict(cast=(25,50),lakes=((9,110,8,3),),peak=((52,22,15),(66,16,18)),clouds=((38,8,20),(4,14,12)),pts=FP,seed=23,trees=42,land=windmill,mood=autumn,sky_=("#5b8fc4","#c9d3da","#ffe2ad")),
 "places":dict(cast=(46,50),lakes=((6,53,26,7),(64,106,9,4)),peak=(),clouds=((8,8,16),(4,17,20)),pts=SP,seed=31,trees=40,land=lighthouse,sky_=("#6f7fc0","#e8a9b0","#ffdca0")),
 "loops":dict(cast=(38,50),lakes=((8,108,8,3),),peak=((50,12,24),(66,20,16),(12,20,14)),clouds=((6,8,16),(42,6,18)),pts=FP[:-1]+[(37,51)],seed=47,trees=46,land=hut,mood=winter,sky_=("#4d83b8","#a9d3e6","#fdeedd"))}
def land(k,done,**kw): o={**LANDS[k],**kw}; pts,seed,cast,lakes,peak,trees=(o.pop(n) for n in "pts seed cast lakes peak trees".split()); return scene(IW,IH,42,pts,done,seed,cast,lakes,peak,((o.pop("trees_",trees))),**o)
for k,n in(("distance",3),("places",2),("loops",4)): png2(frame_(VW,VH,land(k,n),PL_),f"land-{k}")
# ---- icons for the new goals, 15 x 15 like the others
def icon(name,f):
    im=Image.new("RGBA",(15,15),(0,0,0,0)); f(ImageDraw.Draw(im),im); im.resize((180,180),N).save(O+f"icon-{name}.png")
def rows(s,pal):
    def f(d,im):
        for y,l in enumerate(s):
            for x,c in enumerate(l):
                if c in pal: im.putpixel((x,y),Q(pal[c]))
    return f
P_={"#":DARK,"b":"#8a5636","B":"#5f3a2c","l":"#c98a52","w":"#fffaf0","r":"#e25b45","y":"#ffce51","o":"#dd8a22","n":"#4b5f9c","N":"#2f3d6e","c":"#a8dbe8","g":"#5f9d55","G":"#3f7347","L":"#9bcf72"}
icon("twice",rows(("...............","..###..........",".#rrr#...###...",".#rrr#..#nnn#..","#rrrr#..#nnn#..","#rrrr#..#nnnn#.","#rrr#...#nnnn#.",".#rr#....#nnn#.",".####....#nn#..",".#rr#....####..",".#rr#....#nn#..","..##.....#nn#..","..........##...","...............","..............."),P_))
icon("onego",rows(("......###......","......#y#......",".###########...",".#lllllllll##..",".#lwwwwwwwbl##.",".#lllllllllll#.",".#bbbbbbbbbb#..",".###########...","......#b#......","......#b#......","......#b#......","......#b#......","....###b###....","...#LgLbgLg#...","....#######...."),P_))
icon("binoculars",rows(("...............","..###.....###..",".#nnn#...#nnn#.",".#nnn#####nnn#.",".#NNN#yyy#NNN#.","#nnnn#####nnnn#","#nnnnn#.#nnnnn#","#nnnnn#.#nnnnn#","#NNNNN#.#NNNNN#","#yyyyy#.#yyyyy#","#ccccc#.#ccccc#","#cwccc#.#cwccc#",".#####...#####.","...............","..............."),P_))
def rings(d,im):
    for cx,cy in((5,5),(9,9)):
        d.ellipse((cx-5,cy-5,cx+5,cy+5),outline=Q(DARK)); d.ellipse((cx-4,cy-4,cx+4,cy+4),outline=Q("#ffce51")); d.arc((cx-4,cy-4,cx+4,cy+4),20,110,fill=Q("#dd8a22")); d.ellipse((cx-3,cy-3,cx+3,cy+3),outline=Q(DARK))
    d.point((9,5),fill=Q("#ffce51")); d.point((9,4),fill=Q("#ffce51"))
icon("rings",rings)
icon("land",rows((".......#.......",".......#rr#....",".......#rrr#...",".......#rr#....","......##.......","....##L###.....","..##LLL#LL##...",".#LLLLL#LLLL##.",".#gLLgLLLgLLg#.",".#ggLLLgLLLgg#.",".#GggLLLLLggG#.","..##GggLggG##..","....##GGG##....","......###......","..............."),P_))
t=Image.open(PL/"profile/art/trophy-cartographer.png").convert("RGBA"); t=t.crop(t.getbbox()); t=t.resize((round(t.width/8),round(t.height/8)),N); m=Image.new("RGBA",(15,15),(0,0,0,0)); m.paste(t,((15-t.width)//2,(15-t.height)//2)); m.resize((180,180),N).save(O+"icon-map.png")
NEW=lambda n:"../../../../../design/places/goals/week/art/icon-"+n                                                             # relative to the app's goal icons
GOALS={"km":DAY[0],"twice":("distance","Walk","1.5 km twice",NEW("twice"),.5,"1 / 2",40,10),"onego":("distance","2.4 km","in one go",NEW("onego"),.38,"38%",40,10),
 "places":DAY[1],"pass":("places","Pass","60 places",NEW("map"),.7,"42 / 60",60,18),"twelve":("places","12 places","in one go",NEW("binoculars"),.6667,"8 / 12",60,18),
 "loop":DAY[2],"rings":("loop","Close","2 loops",NEW("rings"),.5,"1 / 2",80,10),"land":("loop","Loop","15 places",NEW("land"),0,"0 / 15",80,10)}
def today3(*ks,**kw):
    BB.DAY=tuple(GOALS[k] for k in ks); s="".join(BB.day(i,**kw) for i in range(3)); BB.DAY=DAY; return s
def week2(k,n,title,fig,signs):
    pts=LANDS[k]["pts"]; out=pic2("land-"+k,VX,VY)
    for i in range(n+1,6): x,y=P(pts[i]); s=str(signs[i-1]); z=20 if len(s)<3 else 16; out+=T(s,x-19,y-32,z,INK,400,"J",w=40,align="center",lh=22)
    x,y=P(pts[n]); out+=pic2("you-2",x-22,y-(11 if n<3 else 9)*2-52)
    return out+T(title,VX+12,VY+344,15.5,INK,700,w=142,align="center",lh=20)+T(fig,VX+19,VY+367,22,INK,400,"J",lh=26)+T_(coin(180,40,13).replace("margin:0 4px 0 9px","margin:0 3px 0 6px"),VX+12,VY+370,136,row+"justify-content:flex-end")
def other(title,note,ds,wk,left,wleft=W): return page(title,name("Today",left,24,159,"name-l"),today3(*ds),name("This week",wleft,201,165,"name-r"),week2(*wk),pinrow(),note=note)
WEEKS=[other("Week 2 · Walk 15 km","A tent for every 3 km. The windmill waits.",("twice","pass","rings"),("distance",3,"Walk 15 km","64%",(3,6,9,12,15)),D),
 other("Week 3 · Explore 100 places","A tent for every 20 places. By the sea.",("onego","twelve","land"),("places",2,"Explore 100 places","48%",(20,40,60,80,100)),D,"4d 6h"),
 other("Week 4 · Close 5 loops","A tent for every loop. Up in the snow.",("km","twelve","rings"),("loops",4,"Close 5 loops","4 / 5",(1,2,3,4,5)),D,"1d 6h")]
# ---- the states that were missing
SH=78; shift=lambda inner,dy=SH:f'<div style="left:0px;top:{dy}px;width:390px;height:844px">{inner}</div>'
G.paper("strip-gold","ready",114,20,pin=False,seed=2); G.paper("strip-off","plain",114,20,pin=False,seed=9)
def content(notes): return name("Today",D,24,159,"name-l")+notes+name("This week",W,201,165,"name-r")+week_(3)+pinrow()
days=lambda **k:"".join(day(i,k.get("s",("","",""))[i]) for i in range(3))
def sync():
    y=Y[1]; k,a,b,ic,v,f,xp,c=DAY[1]; dash=lambda x,w:"".join(box(x+i,y+84,4,9,"background:#2F6DB3") for i in range(0,w-3,7))
    n=pic("day-"+k,24,y-9)+T(f"{a} {b}",36,y+11,16,INK,700,lh=21)+T("12 / 20",36,y+34,27,INK,400,"J",lh=32)+T("+3 to sync",36,y+65,13,"#24588F",700,lh=16)+img(IC+ic+".png",126,y+33,45,45)+bar(36,y+84,135,.6,k,9)+dash(36+83,21)+T_(coin(xp,c),36,y+99,135,row)
    return day(0)+n+day(2)
def failed():
    y=Y[1]; k,a,b,ic,v,f,xp,c=DAY[1]
    n=pic("day-ready",24,y-9)+T(f"{a} {b}",36,y+11,16,INK,700,lh=21)+T("Couldn’t collect",36,y+34,14,"#A5322B",700,lh=18)+T_(coin(xp,c),36,y+54,90,row)+img(IC+ic+".png",136,y+46,36,36)+button("Try again",36,y+84,135,40)
    return day(0)+n+day(2)
def brown(s,x,y,w,h=40): return box(x,y,w,h,f"background:{WOOD};border-radius:12px;display:flex;align-items:center;justify-content:center",f'<b style="font-size:16px;color:#FFF1DC">{s}</b>')
def strip(kind,a,b,right,ic=None): y=237; return pic("strip-"+kind,24,y-9)+(img(IC+ic+".png",34,y+9,42,42) if ic else I("cloud_off",40,y+17,26,INK))+T(a,84 if ic else 76,y+9,17,INK,700,lh=22)+b+right
yday=strip("gold","Walk 3 km",T("Yesterday · 6h 12m left",84,240+31,14,SOFT,600,lh=18),button("Collect",264,237+10,92,42),"icon-shoe")
off=strip("off","Offline",T("Last progress received",76,240+31,14,SOFT,600,lh=18),brown("Try again",260,237+11,96))
def banner(): 
    y=764; return box(12,y,366,58,"background:#1B2A45;border-radius:20px;border:1px solid #33486b;box-sizing:border-box")+I("directions_walk",28,y+17,24,"#7DE0A6")+T("Recording · Walk",66,y+9,16,"#F9FAFF",700,lh=21)+T("2.10 km · 24:08",66,y+31,14,"#C3CCE0",600,lh=18)+T("Return",12,y+19,16,"#7DE0A6",700,w=348,align="right",lh=21)
MORE=[page("1 · Left from yesterday",yday,shift(content(days())),long=True,note="A gold strip on top until its time runs out."),
 page("2 · Offline",off,shift(content(days())),long=True,note="Same place, plain paper."),
 page("3 · Waiting to sync",content(sync()),note="Dashed and not counted until it’s confirmed."),
 page("4 · Collecting failed",content(failed()),note="Nothing tears. The goal stays yours."),
 (lambda t,s,n:(t,s.replace(img(ME,205,762,63,78),""),n))(*page("5 · During an adventure",content(days()),banner(),pet=False,note="The banner lies on the meadow."))]
# ---- a new day out: you walk to the next camp, the fog lifts, the tent goes up
def newtent():
    a=np.asarray(land("days",3).convert("RGB")); b4=land("days",4,tents=3); b=np.asarray(b4.convert("RGB")); full=land("days",4)
    c=curve(SP); seg=[(x,y) for x,y,s in c if 3<=s<4]; BA=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16; yy,xx=np.mgrid[0:IH,0:IW]; th=BA[yy%4,xx%4]
    dist=np.hypot(xx-SP[3][0],(yy-SP[3][1])*1.2); dist=dist/70
    def view_(t,k=0):
        m=(dist+th*.25)<t*1.25; g=Image.fromarray(np.where(m[...,None],b,a)).convert("RGBA")
        if t<.55: sign(g,*SP[4])
        if k: g=Image.fromarray(b).convert("RGBA"); tent(g,SP[4][0],SP[4][1]-1,n=k)
        return g
    seq=[]; N_=12
    seq.append((view_(0),0,900,3))
    for i in range(1,N_+1): t=i/N_; seq.append((view_(t),t,75,3))
    for k in(4,6,8,10,9): seq.append((view_(1,k),1,75,3))
    seq.append((full,1,2200,4)); fr=[]
    for i,(g,t,ms,n) in enumerate(seq):
        nm=f"step-{i}"; png2(frame_(VW,VH,g,PL_),nm); x,y=seg[min(len(seg)-1,round(t*(len(seg)-1)))]; X,Yy=P((x,y)); hop=(0,4)[i%2] if 0<t<1 else 0; lift=9*2 if t in(0,) or i>N_ else 4
        lift=18 if t==0 or i>N_ else 4
        num="".join(T(str(k),P(SP[k])[0]-19,P(SP[k])[1]-32,20,INK,400,"J",w=40,align="center",lh=22) for k in((4,5) if t<.55 else (5,)))
        wk=pic2(nm,VX,VY)+num+pic2("you-2",X-22,Yy-lift-52-hop)+T("Explore on 5 days",VX+12,VY+344,15.5,INK,700,w=142,align="center",lh=20)+T(f"{n} / 5",VX+19,VY+367,22,INK,400,"J",lh=26)+T_(coin(180,40,13).replace("margin:0 4px 0 9px","margin:0 3px 0 6px"),VX+12,VY+370,136,row+"justify-content:flex-end")
        fr.append(page("",name("Today",D,24,159,"name-l")+days()+name("This week",W,201,165,"name-r")+wk+pinrow())[1])
    B.board("new-tent",1,fr); (H/"mockups/new-tent.json").write_text(json.dumps([ms for *_,ms,_ in seq])); return len(seq)
if __name__=="__main__":
    show("7-other-goals",3,WEEKS); show("8-more-states",5,MORE); newtent()
