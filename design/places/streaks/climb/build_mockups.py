# The mockups of the climb to the moon. Run after build_climb.py: python3 design/places/streaks/climb/build_mockups.py && node design/places/streaks/render_mockups.mjs climb/mockups
import importlib.util, sys; from pathlib import Path
H1=Path(__file__).resolve().parent; sys.path.insert(0,str(H1)); sys.path.insert(0,str(H1.parent))
from build_climb import XS,KIND,COINS,STEP,PANEL,STONES,W
spec=importlib.util.spec_from_file_location("cairn",H1.parent/"build_mockups.py"); B=importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
B.U=lambda p:"../../../../../"+p; B.OUT=H1/"mockups"; B.CSS=B.CSS.replace("../../../../","../../../../../"); C="design/places/streaks/climb/art/"
from PIL import Image
T,I,img,art,box,button,count,coins,header,INK,SUB,GOLD,WHITE,COIN,BURST,ME=(getattr(B,n) for n in "T I img art box button count coins header INK SUB GOLD WHITE COIN BURST ME".split())
def pic(file,x,y,k=3,css="",up=6): w,h=Image.open(B.R/C/f"{file}.png").size; return img(C+file+".png",x,y,w/up*k,h/up*k,css)
def words(head,line,n,y=602): d=n>=19; return T(head,20,y,21,WHITE if d else INK,700,w=350)+T(line,20,y+30,16,"#CFC8F0" if d else SUB,500,w=350)
def link(value,n,y=752):
    d=n>=19; a,b=(WHITE,"#CFC8F0") if d else (INK,SUB); return I("rocket_launch",20,y+12,22,"#B9A6FF" if d else "#7A4E8C")+T("The way up",54,y+11,17,a,700)+T(value,20,y+12,15,b,600,w=324,align="right")+I("chevron_right",350,y+13,20,b)
def next_(line,n,y=676): d=n>=19; return T("Tomorrow",20,y,14,"#CFC8F0" if d else SUB,600)+T(line,20,y+19,17,WHITE if d else INK,700)
def steps(laid,today=True,at=None,part=False,top=190,ahead=4,below=0,coins_=True,dy=0):
    """the stones around you. at: the day the picture was taken for"""
    at=at or laid; out=""
    for n in range(max(1,laid-below),min(30,laid+ahead)+1):
        i=KIND(n); name,w,h=STONES[i][:3]; w+=2; h+=2; x=XS[n-1]-w/2; y=172-h-(n-at)*STEP+dy
        if y*3<top: continue
        near=n-laid; ghost=n>laid
        if n>1 and n<30: out+=pic(("puff" if n<19 else "dust")+f"-{i+1}",(x-8)*3+3,(y+h-(5 if n<19 else 3))*3,css=f"opacity:{1 if not ghost else .55 if near==1 else .3}")
        out+=art(f"stone-{i+1}-"+("part" if part and near==1 else "next" if ghost else name),x*3,y*3,css=f"opacity:{1 if near<2 else .62 if near==2 else .4}")
        out+=B.carve("Today" if today and near==1 else str(n),x*3,y*3,w*3,h*3-3,3,ghost) if near<2 else T(str(n),x*3,y*3,20,"#4A3D6B",400,"J",w=w*3,align="center",lh=h*3-3,css="opacity:.75")
        if coins_ and n in COINS and ghost: out+=img(COIN,XS[n-1]*3-10,y*3-26,20,20,"" if near==1 else "opacity:.8")
    return out
def stand(n,at=None,look="me",dx=0,dy=0,k=3):
    at=at or n; h=STONES[KIND(n)][2]+2; x,y=XS[n-1]+dx,172-h-(n-at)*STEP+1+dy
    return img(ME,(x-10.5)*3,(y-26)*3,63,78) if look=="me" else pic(look,(x-12.5)*3,(y-29)*3,k,up=16)
def moon(n): r=round(3+n*.38); return pic(f"moon-{r}",(104-r)*3,(68-r)*3) if n<21 else ""
def bg(n): return [c[0] for d,c in PANEL if n>=d][-1]
def phone(title,n,*c,at=None): v=at or n; return title,f'<section style="background:{bg(v)}">{img(C+f"view-{v}.png",0,0,390,846)}'+"".join(c)+B.status()+B.home(WHITE if v>=19 else INK)+"</section>"
MAP=button("Go to Map","map",y=676); left=lambda n:f"{30-n} days to the moon"
plus=lambda s,x,y:img(COIN,x,y,24,24)+T(f"+{s}",x+28,y-6,30,GOLD,400,"J",lh=34,css=f"text-shadow:-2px 0 {INK},2px 0 {INK},0 2px {INK},0 -2px {INK}")
UP=[phone("1 · Day 4, over the valley",3,moon(3),steps(3),stand(3),header("Your climb"),count("3 days in a row"),coins("15 coins on day 5"),words("Move for 5 minutes today","Walk, run or cycle. Today ends at 01:00.",3),MAP,link(left(3),3)),
 phone("2 · Day 10, above the clouds",10,moon(10),steps(10,today=False),stand(10),plus(30,XS[9]*3+44,356),header("Your climb"),count("10 days in a row",True),coins("40 coins on day 14"),words("You’re above the clouds","The next step is waiting for tomorrow.",10),next_("Who lives up there?",10),link(left(10),10)),
 phone("3 · Day 16, floating islands",15,moon(15),steps(15,part=True),stand(15),header("Your climb"),count("15 days in a row"),coins("50 coins on day 21"),words("2 more minutes today","3 of 5 so far. Today ends at 01:00.",15),MAP,link(left(15),15)),
 phone("4 · Day 22, the northern lights",22,steps(22,today=False),stand(22,look="helmet-only"),header("Your climb"),count("22 days in a row",True),coins("100 coins on day 30"),words("The air is thin up here","So you wear a glass helmet from now on.",22),next_("Something is blinking up there",22),link(left(22),22))]
def arrive(look,*c): return pic(look,(66-12.5)*3,(172-13-29+1)*3,3,up=16)
END=[phone("5 · Day 28, almost there",27,steps(27),stand(27,look="helmet-only"),header("Your climb"),count("27 days in a row"),coins("100 coins on day 30"),words("Move for 5 minutes today","Walk, run or cycle. Today ends at 01:00.",27),MAP,link("3 days to the moon",27)),
 phone("6 · Day 30, on the moon",30,steps(30,today=False,ahead=0,dy=-30),stand(30,look="helmet-only",dy=-33),plus(100,240,300),header("Your climb"),count("30 days in a row",True),words("You’re on the moon","Your flag stays up here for good.",30,y=640),button("Open your reward",y=714)),
 phone("7 · The reward",30,box(0,0,390,844,"background:#0d0a26;opacity:.78"),img(BURST,15,150,360,360),pic("suit",120,200,6,up=16),T("The space suit",0,480,44,WHITE,400,"J",w=390,align="center",lh=48),T("Only people who walked to the moon have it.",10,534,17,"#CFC8F0",500,w=370,align="center",lh=23),img(COIN,146,602,24,24)+T("100 coins",176,602,17,WHITE,700,lh=24),button("Put it on",y=676),T("Keep it for later",0,746,17,WHITE,600,w=390,align="center")),
 phone("8 · Missed a day, no wedge",1,moon(1),steps(0,at=1,ahead=2,coins_=False),pic("parachute",(40-23)*3,86*3),img(ME,(40-10.5)*3,118*3,63,78),header("Your climb"),count("Good to see you"),coins("50 coins on day 21"),words("You floated back down","Your flag stays at day 17. Climb past it.",1),MAP,link("Highest: day 17",1))]
# ---- the whole way, what comes after the moon, and the sign on Goals
from build_climb import HW,VIEW,BASE
def way(day,flag_=None):
    k=.5; x0,y0=24,112; cut=78; h=(HW-cut)*k; out=box(x0-2,y0-2,65,h,f"border:2px solid {INK};border-radius:12px;overflow:hidden",img(C+"world.png",0,0,65,HW*k)); Yp=lambda n:y0+(BASE(n)-7)*k
    for n in range(1,31):
        x=x0+XS[n-1]*k; y=Yp(n); s=5 if n<=day else 3; out+=box(x-s/2-1,y-s/2-1,s,s,f"background:{GOLD if n<=day else 'rgba(255,255,255,.75)'};"+(f"border:1px solid {INK};" if n<=day else ""))
    out+=f'<div class="pill" style="left:266px;top:{Yp(day)-22}px;background:{GOLD};color:{INK}">You, day {day}</div>'+box(x0+XS[day-1]*k-6,Yp(day)-6,8,8,f"border:2px solid {WHITE};border-radius:7px")
    for n,t,l in((30,"The moon","The space suit, and 100 coins"),(24,"Space","A planet, a rocket and falling stars"),(20,"The northern lights","50 coins on day 21"),(14,"Floating islands","40 coins on day 14"),(9,"Above the clouds","30 coins on day 10"),(2,"The valley","5 coins on day 1")):
        y=Yp(n)-(6 if n==30 else 20 if n<9 else 18); got=n<=day; out+=T(t,112,y,18,"#88EDC0" if got else WHITE,700,lh=22)+T(l,112,y+23,14,"#CFC8F0",500,lh=18)
    return out
def plain(title,color,*c): return title,f'<section style="background:{color}">'+"".join(c)+B.status()+B.home(WHITE)+"</section>"
bay=("start-bay",)
G=B.goals("9 · Goals, with the sign",B.sign("Go out for 5 minutes","15 days in a row","sign-2-next")); m=G[1].index("<img",G[1].index("goals-now.png")); G=(G[0],G[1][:m]+G[1][G[1].index(">",m)+1:])
MORE=[G,
 plain("10 · The way up","linear-gradient(#0f0c2e,#2a2560)",header("The way up",False),way(15)),
 ("11 · Day 31, a new climb",f'<section style="background:#f3efe6">{img(C+"start-bay.png",0,0,390,846)}{moon(1)}'+"".join((art("stone-5-sandstone",(101-16)*3,(172-13)*3),B.carve("31",(101-16)*3,(172-13)*3,96,36),pic("puff-6",(66-20)*3+3,(172-13-34+8)*3,css="opacity:.55"),art("stone-6-next",(66-13)*3,(172-13-34)*3),B.carve("32",(66-13)*3,(172-13-34)*3,78,36,3,True),pic("suit",(101-12.5)*3,(172-13-29+1)*3,3,up=16)))+header("Your climb")+count("31 days in a row",True)+coins("10 coins on day 33")+words("A new climb, from the bay","The count goes on. The moon is far again.",1)+next_("Up past the lighthouse",1)+link("29 days to the moon",1)+B.status()+B.home()+"</section>"),
 phone("12 · Missed a day, a wedge holds it",16,moon(16),steps(16),stand(16),art("wedge",XS[15]*3+34,(172-13)*3-18,2),B.pill("Thu",XS[15]*3+82,(172-13)*3-22),header("Your climb"),count("16 days in a row"),coins("50 coins on day 21"),words("A wedge held Thursday","You didn’t fall. No wedges left.",16),MAP,link(left(16),16))]
# ---- the reward for day 30: three ideas
def idea(title,line,*c,bgc="#24468a"): return f'<div><div class="crop" style="width:390px;height:390px;background:{bgc}">'+"".join(c)+f'</div><h3 style="color:#F9FAFF;font-size:22px">{title}</h3><h3 style="margin-top:2px;width:380px;font-weight:500">{line}</h3></div>'
sc=lambda name,y:img(A_+name+".png",0,y,390,846); A_="design/places/streaks/art/"
IDEAS=[idea("A · The space suit","Wear it on the Map, in your camp and on the Frontier. The visor glints now and then.",sc("morning-7",-150),pic("suit",120,196,6,up=16)),
 idea("B · The moon rabbit","It moves into your camp and hops around you and your unicorn.",img(C+"moon-backdrop.png",0,-60,390,480),img(ME,128,166,126,156),pic("rabbit",262,246,6),bgc="#120f38"),
 idea("C · The moon as a backdrop","Your camp and your profile stand on the moon, with the Earth in the sky.",img(C+"moon-backdrop.png",0,-60,390,480),img(ME,132,166,126,156),bgc="#120f38")]
B.phones("1-the-climb",UP); B.phones("2-the-moon",END)
B.phones("3-the-rest",MORE); B.board("4-the-reward",3,IDEAS)
