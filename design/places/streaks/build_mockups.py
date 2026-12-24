# The current mockups, with the app's own fonts and icons. Writes mockups/*.html; render_mockups.mjs turns them into pictures.
# Run: python3 design/places/streaks/build_streaks.py && python3 design/places/streaks/build_hills.py && python3 design/places/streaks/build_mockups.py && node design/places/streaks/render_mockups.mjs
import datetime as dt, sys; from pathlib import Path; from html import escape
from PIL import Image
H0=Path(__file__).resolve().parent; R=H0.parents[2]; sys.path.insert(0,str(H0))
from build_streaks import STONES, stack, GROUND
OUT=H0/"mockups"; U=lambda p:"../../../../"+p; A="design/places/streaks/art/"
ME="prototype/map/assets/ui/avatar/large/gold_cap__trail_jacket__daypack.png"; PET="design/pets/art/unicorn-mini.png"; BURST="design/assets/goals/burst.png"; COIN="prototype/map/assets/ui/coin.png"
INK,SUB,GOLD,WHITE="#2B2140","#5B4F78","#FFCE51","#F9FAFF"
# ---- primitives, all in points
def box(x,y,w,h,css="",inner=""): return f'<div style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;{css}">{inner}</div>'
def img(path,x,y,w,h,css=""): return f'<img src="{U(path)}" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;{css}">'
def art(file,x,y,k=3,css=""): w,h=Image.open(R/A/f"{file}.png").size; return img(A+file+".png",x,y,w/6*k,h/6*k,css)
def T(s,x,y,size,color,weight=600,font="S",w=None,align="left",lh=None,css=""):
    return f'<p class="{font}" style="left:{x}px;top:{y}px;{f"width:{w}px;" if w else "white-space:nowrap;"}font-size:{size}px;line-height:{lh or round(size*1.3)}px;color:{color};font-weight:{weight};text-align:{align};{css}">{s if s.startswith("<") else escape(s,quote=False)}</p>'
def I(n,x,y,size,color): return f'<i style="left:{x}px;top:{y}px;font-size:{size}px;color:{color}">{n}</i>'
def status(color=WHITE): return T("18:48",32,17,17,color,700)+I("signal_cellular_alt",300,18,18,color)+I("wifi",320,18,18,color)+I("battery_full_alt",341,17,20,color)
def home(color=INK): return box(128,831,134,5,f"background:{color};border-radius:3px")
def header(title,help_=True,size=22): return I("arrow_back",17,64,24,WHITE)+T(title,54,76-round(size*1.3/2),size,WHITE,700)+(box(328,54,44,44,"background:#1D304D;border-radius:22px")+I("help",340,66,20,WHITE) if help_ else "")
def count(s,gold=False,size=42,y=102): return T(s,20,y,size,GOLD if gold else WHITE,400,"J",lh=round(size*1.1),css="text-shadow:0 2px 0 rgba(30,24,64,.45)")
def coins(s,y=150,size=16): return img(COIN,20,y+1,20,20)+T(s,47,y,size,WHITE,600,lh=22,css="text-shadow:0 1px 0 rgba(30,24,64,.55)")
def words(head,line,y=584,size=21,sub=16): return T(head,20,y,size,INK,700,w=350)+T(line,20,y+round(size*1.3)+3,sub,SUB,500,w=350)
def button(s,icon=None,y=662,h=52,size=18): return box(20,y,346,h-4,f"background:{GOLD};border:2px solid {INK};border-radius:14px;display:flex;align-items:center;justify-content:center;gap:9px",(f'<i class="in" style="font-size:{round(size*1.2)}px;color:#141821">{icon}</i>' if icon else "")+f'<b style="font-size:{size}px;color:#141821">{s}</b>')
def link(label,value="",y=738,size=17): return I("landscape",20,y+12,22,"#7A4E8C")+T(label,54,y+11,size,INK,700)+(T(value,20,y+12,15,SUB,600,w=324,align="right") if value else "")+I("chevron_right",350,y+13,20,SUB)
def tomorrow(stone,line,y=662,label="Tomorrow"): x=34+Image.open(R/A/f"{stone}.png").width/3; return art(stone,20,y+6,2)+T(label,x,y,14,SUB,600)+T(line,x,y+19,17,INK,700)
# ---- the hill
def carve(day,x,y,w,h,k=3,ghost=False):
    size=20*k/3; base=dict(size=size,weight=400,font="J",w=w,align="center",lh=h)
    return ("" if ghost else T(day,x,y+1,color="rgba(255,255,255,.6)",**base))+T(day,x,y,color="#4A3D6B" if ghost else INK,**base)
def cairn(days,today=None,kind="next",k=3,dx=0,dy=0,sun=False,cx=66,which=None,label=True,lift=0):
    which=list(which or range(7)); pos=stack(cx=cx,which=which); out=""; seq=[(which[n],d,None) for n,d in enumerate(days)]+([(which[len(days)],today,kind)] if today else [])
    for i,d,g in seq:
        x,y=pos[i]; y-=lift if g else 0; n=STONES[i][0]; w,h=STONES[i][1]+2,STONES[i][2]+2; X,Y=x*k+dx,y*k+dy
        out+=art(f"stone-{i+1}-"+(g or n+("-sun" if sun else "")),X,Y,k)
        if label: out+=carve(d,X,Y+(4*k if n=="white" else 0),w*k,h*k-(3*k if n=="white" else k),k,g=="next")
    return out
def me(x=297,y=438): return img(ME,x,y,63,78)
def wedge(n): return "".join(art("wedge",x,y,2) for x,y in((74,497),(46,500))[:n])                                      # the wedges you hold lie in the grass, on the left
def view(name): return img(A+name+".png",0,0,390,846)
def bg(name): return "#%02x%02x%02x"%Image.open(R/A/f"{name}.png").convert("RGB").getpixel((5,1680))
def phone(title,name,*c,home_=INK): return title,f'<section style="background:{bg(name) if name else "#8A5636"}">'+(view(name) if name else "")+"".join(c)+status()+home(home_)+"</section>"
def pill(s,x,y): return box(x-20,y+14,20,2,f"background:{INK}")+f'<div class="pill" style="left:{x}px;top:{y}px">{s}</div>'
MAP=button("Go to Map","map"); WEEK="Sun Mon Tue Wed Thu Fri Sat".split(); LONG=lambda n:link("All cairns",f"Longest {n} days")
# ---- the sign on the Goals board
def sign(head,line,stone,gold=False,done=False,x=36,y=151,coin=None):
    mid=40; t=mid-22
    return box(x,y,318,72,"",art("sign-gold" if gold else "sign",0,0)+art(stone,18,int((mid-15)//3*3))+T(head,113,t,18,"#33191F",700,lh=23)+T(line,113,t+23,14,"#5A3426",600,lh=18)+I("check" if done else "chevron_right",286,mid-10,20,"#1F6B45" if done else "#5A3426"))
def goals(title,s,mini="mini-4-next"):
    f=lambda x,y,w:box(x,y,w,8,"background:#C9BFB0"); w,h=Image.open(R/A/f"{mini}.png").size
    fresh=box(37,434,143,12,"background:#FBE9C1")+box(38,436,140,8,"background:#CDBFA3;border-radius:1px")+box(37,446,60,24,"background:#FBE9C1")+T("0%",38,449,14,"#33191F",700,lh=18)
    fresh+=box(213,434,143,12,"background:#DCE9FA")+box(214,436,140,8,"background:#B6C2D3;border-radius:1px")+box(213,446,60,24,"background:#DCE9FA")+T("0 / 20",214,449,14,"#33191F",700,lh=18)
    return title,f'<section>{img("design/places/streaks/mockups/goals-now.png",0,0,390,844)}{fresh}{img(A+mini+".png",66,836-h/2,w/2,h/2)}{s}{status()}{home(WHITE)}</section>'
x5,y5=stack()[4]
EVERY=[goals("1 · Goals, nothing done yet",sign("Go out for 5 minutes","4 days in a row","sign-5-next")),
 phone("2 · Your cairn",  "morning-4",cairn(WEEK[:4],"Today"),wedge(1),me(),header("Your cairn"),count("4 days in a row"),coins("15 coins for today"),words("Move for 5 minutes today","Walk, run or cycle. Today ends at 01:00."),MAP,LONG(4)),
 phone("3 · You found today’s stone","morning-4",cairn(WEEK[:4],"Today"),wedge(1),img(BURST,240,306,180,180),me(),art("stone-5-sandstone",282,376),header("Your cairn"),count("5 days in a row"),coins("15 coins with this stone"),words("You found today’s stone","4 stones laid, 1 to lay."),button("Lay today’s stone"),LONG(5)),
 phone("4 · Laid, and the mist drops","morning-5",cairn(WEEK[:5]),wedge(1),art("dust",(x5-14)*3,(y5+3)*3),me(y=426),img(COIN,292,392,24,24)+T("+15",320,386,30,GOLD,400,"J",lh=34,css=f"text-shadow:-2px 0 {INK},2px 0 {INK},0 2px {INK},0 -2px {INK}"),header("Your cairn"),count("5 days in a row",True),coins("25 coins on day 7"),words("The mist dropped","There’s a chapel down there."),tomorrow("stone-6-red","A red stone, less mist"),LONG(5))]
def cards():
    # 26 stones since the player began, counted from these dates
    D=lambda m,n:dt.date(2026,m,n); laid=[D(11,n) for n in range(26,31)]+[D(12,n) for n in (1,2,3,4,5,*range(7,18),*range(20,25))]; hills=[laid[i:i+7] for i in range(0,len(laid),7)]; runs=[]
    for d in laid: runs[-1].append(d) if runs and (d-runs[-1][-1]).days==1 else runs.append([d])
    assert [len(h) for h in hills]==[7,7,7,5] and max(map(len,runs))==11 and len(laid)==26
    out=T("Your longest: 11 days",20,106,34,WHITE,400,"J",lh=38); names=("The castle","The bay","The mill","The snow"); pics=("morning-7","bay-7","mill-7","snow-5")
    for n,(h,name,pic) in enumerate(zip(hills,names,pics)):
        x,y=(20,201)[n%2],158+n//2*188; k=4/3; w,hh=169,134; dy=-(GROUND*k-hh+9); f=lambda d:f"{d.day} {d:%b}"
        out+=box(x,y,w-4,hh-4,f"border:2px solid {INK};border-radius:12px;overflow:hidden",img(A+pic+".png",-4,dy,520/3,376)+cairn(["x"]*len(h),k=k,dx=-4,dy=dy,sun=len(h)==7,label=False)); out+=T(name,x+2,y+hh+4,16,INK,700,lh=20)+T(f"{f(h[0])} to "+("today" if n==3 else f(h[-1])),x+2,y+hh+24,14,SUB,600,lh=18)
    today=D(12,24); first=today-dt.timedelta(29); start=first-dt.timedelta(first.weekday()); y0=548; n=0
    out+=T(f"{sum(first<=d for d in laid)} of the last 30 days",20,y0,18,INK,700)+"".join(T(c,20+i*50,y0+30,13,SUB,600,w=50,align="center") for i,c in enumerate("Mon Tue Wed Thu Fri Sat Sun".split()))
    for k in range(30):
        d=first+dt.timedelta(k); q=(d-start).days; X,Y=20+q%7*50,y0+52+q//7*37; on=d in laid
        if on: i=laid.index(d); out+=art(f"day-{i%7+1}",X+2.5,Y,3); n+=1
        out+=T(f"{d.day} {d:%b}" if k==0 or d.day==1 else str(d.day),X,Y+2,14 if k and d.day!=1 else 11,INK if on else "#6B5F88",700,w=50,align="center",lh=22)
    return out
def sheet():
    rows=[(lambda y:art("stone-6-red",20,y+8),"One stone a day","Walk, run or cycle for 5 minutes."),(lambda y:art("mini-7",42,y-8,1.5),"Seven stones clear the view","Then a new hill. There are four."),(lambda y:img(COIN,41,y+6,32,32),"Coins for days in a row","From 5 on day 1 to 100 on day 30. Then they start again."),
      (lambda y:art("wedge",30,y+8,4),"A wedge holds a missed day","You find one now and then and can keep two. You have 1."),(lambda y:art("two-piles",29,y-6,1.5),"If you miss a day","The count starts over. Your stones and the view stay."),(lambda y:I("schedule",42,y+6,30,"#7A4E8C"),"A day ends at 01:00 here","Late syncs still count for 48 hours.")]
    out=box(0,0,390,844,"background:#17122A;opacity:.62")+box(0,188,390,700,"background:#F1E9F7;border-radius:28px")+box(175,198,40,5,"background:#A99BC4;border-radius:3px")+T("How cairns work",0,216,32,INK,400,"J",w=390,align="center",lh=36)
    for i,(p,h,l) in enumerate(rows): y=270+i*80; out+=p(y)+T(h,112,y,17,INK,700,lh=22)+T(l,112,y+23,15,SUB,500,w=256,lh=19)
    return out+button("Done",y=760)
S7=dict(sun=True)
LATER=[phone("5 · Seven days","morning-7",cairn(WEEK,**S7),wedge(1),me(),header("Your cairn"),count("7 days in a row",True),coins("30 coins on day 10"),words("The valley is clear","Seven stones. This cairn stays."),tomorrow("stone-1-slate","A new hill by the sea"),LONG(7)),
 phone("6 · Day eight, somewhere else","bay-1",cairn(["Sun"]),wedge(1),me(),header("Your cairn"),count("8 days in a row",True),coins("30 coins on day 10"),words("There’s a lighthouse here","Your last cairn stands across the water."),tomorrow("stone-2-granite","Whose sail is that?"),LONG(8)),
 phone("7 · All cairns, a month later",None,box(0,0,390,844,"background:linear-gradient(#24588f 0,#3d73a6 70px,#8fb0cc 118px,#e6dfe6 158px,#f3e8e6 240px)"),header("All cairns",False),cards()),
 phone("8 · How cairns work","morning-4",cairn(WEEK[:4],"Today"),header("Your cairn"),count("4 days in a row"),sheet())]
fx,fy=stack()[5]
OTHER=[phone("9 · First day","morning-0",cairn([],"Today"),me(),header("Your cairn"),count("Start a cairn"),coins("5 coins for today"),words("Bring back a stone today","Move for 5 minutes and you’ll find one."),MAP),
 phone("10 · Now and then you find a wedge","morning-2",cairn(WEEK[:2]),img(BURST,-3,423,138,138),art("wedge",38,476,4),me(),header("Your cairn"),count("2 days in a row",True),coins("10 coins on day 3"),words("You found a wedge","It holds your count if you miss a day."),tomorrow("stone-3-moss","A mossy stone, less mist"),LONG(2)),
 phone("11 · Missed a day, a wedge holds it","morning-4",cairn(WEEK[:4],"Today",lift=5),art("wedge-course",(stack()[4][0]+3)*3,(stack()[4][1]+6)*3),pill("Thu",(stack()[4][0]+30)*3+20,(stack()[4][1]+9)*3-15),me(),header("Your cairn"),count("4 days in a row"),coins("15 coins for today"),words("A wedge is holding Thursday","Your count is safe. No wedges left."),MAP,LONG(4)),
 phone("12 · Missed a day, no wedge","morning-4",cairn(WEEK[:4],cx=43),art("robin",(stack(cx=43)[3][0]+10)*3,(stack(cx=43)[3][1]-7)*3),art("grown",18,GROUND*3-51),cairn([],"Today",cx=88,which=[4,5,6]),me(312),header("Your cairn"),count("Good to see you"),coins("15 coins on day 5"),words("Your four stones still stand","The count starts over. The stones stay."),MAP,LONG(4))]
REST=[phone("13 · Part of the way","morning-4",cairn(WEEK[:4],"Today","part"),wedge(1),me(),header("Your cairn"),count("4 days in a row"),coins("15 coins for today"),words("2 more minutes today","3 of 5 so far. Today ends at 01:00."),MAP,LONG(4)),
 phone("14 · Waiting to sync","morning-4",cairn(WEEK[:4],"Thu","pending"),wedge(1),me(),header("Your cairn"),count("4 days in a row"),coins("15 coins for today"),words("Waiting to sync","Your walk is saved on this phone."),button("Sync now","sync"),LONG(4)),
 phone("15 · Offline","morning-4",cairn(WEEK[:4],"Today"),wedge(1),me(),header("Your cairn"),count("4 days in a row"),words("You’re offline","Last updated today at 14:05."),MAP,LONG(4)),
 phone("16 · Large text","morning-4",cairn(WEEK[:4],"Today"),wedge(1),me(),header("Your cairn",size=28),count("4 days in a row",size=50,y=100),coins("15 coins for today",y=156,size=21),words("Move for 5 minutes today","Walk, run or cycle until 01:00.",y=572,size=27,sub=21),button("Go to Map","map",y=660,h=62,size=23),link("All cairns",y=740,size=22))]
# ---- boards
CSS='''@font-face{font-family:S;font-weight:500;src:url(FONTSignika-Medium.ttf)}@font-face{font-family:S;font-weight:600;src:url(FONTSignika-SemiBold.ttf)}@font-face{font-family:S;font-weight:700;src:url(FONTSignika-Bold.ttf)}@font-face{font-family:J;src:url(FONTJersey20-Regular.ttf)}@font-face{font-family:M;src:url(ICONS)}
*{margin:0;padding:0}body{background:#1F1833;font-family:S;-webkit-font-smoothing:antialiased}section *,.crop *{position:absolute}section{position:relative;width:390px;height:844px;overflow:hidden;border-radius:40px}section b,section .in{position:static!important}.S{font-family:S}.J{font-family:J}
i{font-family:M;font-style:normal;font-weight:400;line-height:1;white-space:nowrap;font-feature-settings:"liga";text-transform:none}img{image-rendering:pixelated}.pill{height:30px;line-height:30px;padding:0 12px;border-radius:15px;background:#2B2140;color:#F9FAFF;font-weight:700;font-size:15px}
#b{display:inline-grid;gap:28px 36px;padding:36px}h2{color:#F9FAFF;font-size:21px;line-height:30px;margin-bottom:10px;font-weight:600}h1{color:#F9FAFF;font-family:J;font-weight:400;font-size:44px;line-height:48px;grid-column:1/-1}.crop{position:relative;overflow:hidden;border-radius:18px}h3{color:#D9CCEB;font-size:18px;font-weight:600;margin-top:8px}'''.replace("FONT",U("prototype/map/assets/fonts/")).replace("ICONS",U("prototype/map/node_modules/@expo-google-fonts/material-symbols/500Medium/MaterialSymbols_500Medium.ttf"))
def board(name,cols,items): (OUT/f"{name}.html").write_text(f'<!doctype html><meta charset=utf-8><style>{CSS}#b{{grid-template-columns:repeat({cols},auto)}}</style><div id=b>'+"".join(items)+"</div>\n")
def phones(name,fs): board(name,4,[f"<div><h2>{escape(t)}</h2>{f}</div>" for t,f in fs])
def hillcrop(pic,n): k=2.5; return f'<div><div class="crop" style="width:300px;height:330px">{img(A+pic+".png",-10,-120,325,705)}{cairn(["x"]*n,k=k,dx=-10,dy=-120,sun=n==7 and "snow" not in pic,label=False)}{img(ME,237,246,52,65)}</div><h3>{"Day" if n<8 else ""} {DAY0+n}</h3></div>'
phones("1-every-day",EVERY); phones("2-seven-days",LATER); phones("3-missed-days",OTHER); phones("4-the-rest",REST)
items=[]
for r,(h,t) in enumerate((("morning","1 · The castle"),("bay","2 · The bay"),("mill","3 · The mill"),("snow","4 · The snow"))):
    DAY0=r*7; items.append(f"<h1>{t}</h1>"); items+=[hillcrop(f"{h}-{n}",n) for n in(1,3,5,7)]
board("5-four-hills",4,items)
def strip(t,s): return f'<div><h2>{escape(t)}</h2><div class="crop" style="width:390px;height:150px">{img("design/places/streaks/mockups/goals-now.png",0,-102,390,844)}{s}</div></div>'
SG=lambda *a,**k:sign(*a,y=49,**k)
board("6-the-sign",3,[strip("First day",SG("Start a cairn","Go out for 5 minutes","sign-1-next")),strip("Part of the way",SG("2 more minutes","4 days in a row","sign-5-part")),strip("A stone to lay",SG("Lay today’s stone","5 days in a row","sign-5",gold=True)),strip("Today is done",SG("Today’s stone is laid","5 days in a row","sign-5",done=True)),strip("Waiting to sync",SG("Waiting to sync","4 days in a row","sign-5-pending")),strip("After a missed day",SG("Go out for 5 minutes","Your four stones still stand","sign-5-next"))])
