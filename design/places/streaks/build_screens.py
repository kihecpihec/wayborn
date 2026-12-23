# Writes the editable frames as OpenPencil JSX into source/. Run after build_streaks.py: python3 design/places/streaks/build_screens.py
# The Goals frame and all chrome (status bar, header, tab bar, buttons) are taken from the approved Places sources.
import datetime as dt, hashlib, json, re, sys; from pathlib import Path
H0=Path(__file__).resolve().parent; R=H0.parents[2]; sys.path.insert(0,str(H0))
from build_streaks import STONES, stack, GROUND
S3=H0.parent/"source"; SHARED=json.loads((S3/"images.json").read_text()); used={}
def key(path):
    p=R/path; h=hashlib.sha1(p.read_bytes()).hexdigest(); used[h]=path; return h
A="design/places/streaks/art/"; ME="prototype/map/assets/ui/avatar/large/gold_cap__trail_jacket__daypack.png"; PET="design/pets/art/unicorn-mini.png"; BURST="design/assets/goals/burst.png"
def q(s): return json.dumps(str(s),ensure_ascii=False)
def attrs(k): return "".join(f' {a}={{{v}}}' if isinstance(v,(int,float)) else f' {a}={q(v)}' for a,v in k.items())
def img(name,path,x,y,w,h,**k):
    return f'<Rectangle name={q(name)}{attrs({a:v for a,v in dict(x=x,y=y,w=w,h=h,**k).items() if v is not None})} fills={{[{{type:"IMAGE",visible:true,opacity:1,color:{{r:0,g:0,b:0,a:1}},imageScaleMode:"FILL",imageHash:"{key(path)}"}}]}} />'
def art(name,file,x,y,k=3,**o):
    from PIL import Image
    w,h=Image.open(R/A/f"{file}.png").size; return img(name,A+file+".png",x,y,round(w/6*k,2),round(h/6*k,2),**o)
def T(s,size,weight,color,lh=None,x=None,y=None,font=None,**o):
    k={};
    if x is not None: k["x"]=x
    if y is not None: k["y"]=y
    k.update(color=color,size=size); k.update({"font":font} if font else {}); k.update(weight=weight); k.update({"lineHeight":lh} if lh else {}); k.update(o); return f"<Text{attrs(k)}>{{{q(s)}}}</Text>"
def F(name,k,*c): return f"<Frame name={q(name)}{attrs(k)}>\n"+"\n".join(x for x in c if x)+"\n</Frame>"
def I(n,size,color): return f'<Icon name="{n}" size={{{size}}} color="{color}" />'
def box(name,k): return f"<Rectangle name={q(name)}{attrs(k)} />"
INK,SUB,GOLD,WHITE,MINT="#2B2140","#5B4F78","#FFCE51","#F9FAFF","#88EDC0"; CARVE="#2B2140"
# ---- the example player: every weekday, hill and total below is counted from these dates
DEC=lambda n:dt.date(2026,12,n); LAID=[DEC(n) for n in (3,4,*range(6,18),*range(19,24))]; TODAY=DEC(23)      # Wednesday, five stones on the current hill
def runs(days):
    out=[]
    for d in days: out[-1].append(d) if out and d-out[-1][-1]==dt.timedelta(1) else out.append([d])
    return out
HILLS=[LAID[i:i+7] for i in range(0,len(LAID),7)]; LONGEST=max(map(len,runs(LAID))); WINDOW=[TODAY-dt.timedelta(29-i) for i in range(30)]; IN30=sum(d in LAID for d in WINDOW)
START=runs(LAID)[-1][0]; DAY=lambda n:START+dt.timedelta(n-1); WEEK=[f"{DAY(n):%a}" for n in range(1,8)]
assert (LONGEST,IN30,[len(h) for h in HILLS])==(12,19,[7,7,5]) and DAY(5)==TODAY and WEEK==["Sat","Sun","Mon","Tue","Wed","Thu","Fri"] and f"{DAY(8):%a}"=="Sat"
WEEKLY=lambda upto:len([d for d in LAID if DEC(21)<=d<=upto])                                                  # the weekly goal starts on Monday
# ---- approved chrome, copied word for word
goals=(S3/"goals-a.jsx").read_text(); i=goals.index('  <Frame name="01 ·'); GOALS=goals[i:goals.index("\n  </Frame>",i)+11]
def part(t,name): i=t.index(f'    <Frame name="{name}"'); return t[i:t.index("\n    </Frame>",i)+13]
for h,p in SHARED.items():
    if h in GOALS: used[h]=p
STATUS,TABS=part(GOALS,"Status bar"),part(GOALS,"Tab bar"); HOME=re.search(r'<Rectangle name="Home indicator"[^>]*/>',GOALS)[0]
def chrome(home=WHITE): return "\n".join((STATUS,TABS,HOME.replace("#F9FAFF",home)))
def header(title,help_=True,size=21):
    return F("Header",dict(x=12,y=54,flex="row",w=358,h=44,justify="between",items="center"),F("Title",dict(flex="row",gap=6,items="center"),F("Back",dict(flex="row",w=44,h=44,justify="center",items="center"),I("lucide:chevron-left",26 if size<24 else 30,WHITE)),T(title,size,800,WHITE,round(size*1.3))),
        F("How cairns work",dict(flex="row",w=44,h=44,justify="center",items="center",bg="#1D304D",rounded=22),I("lucide:circle-help",21,WHITE)) if help_ else "")
def under(s): return T(s,15,700,WHITE,20,x=20,y=146)
def phrase(s,color=WHITE,size=32,y=106):
    """the count is set in Inter: Pixelify's 5 reads as an S and its 12 as 18. Lines without a number use Pixelify."""
    return T(s,size,800,color,round(size*1.25),x=20,y=y) if any(c.isdigit() for c in s) else T(s,size,600,color,round(size*1.2),x=20,y=y+2,font="Pixelify Sans")
def button(label,icon=None,y=634,h=50,size=17,name=None): return F(name or label,dict(x=20,y=y,flex="row",w=350,h=h,gap=10,justify="center",items="center",bg=GOLD,stroke=INK,strokeWidth=2,rounded=14),I(icon,round(size*1.24),"#141821") if icon else "",T(label,size,800,"#141821",round(size*1.3)))
def words(head,line,y=572,size=20,sub=15): return T(head,size,800,INK,round(size*1.3),x=20,y=y,w=350)+"\n"+T(line,sub,600,SUB,round(sub*1.33),x=20,y=y+round(size*1.3)+2,w=350)
def row(label="All cairns",value=f"Longest {LONGEST} days",y=692,size=16,v=15,h=48):
    return F(label,dict(x=20,y=y,flex="row",w=350,h=h,justify="between",items="center"),F("Label",dict(flex="row",gap=14,items="center"),I("lucide:mountain",round(size*1.3),"#7A4E8C"),T(label,size,"bold",INK,round(size*1.3))),F("Value",dict(flex="row",gap=8,items="center"),T(value,v,600,SUB,round(v*1.3)) if value else "",I("lucide:chevron-right",round(size*1.12),SUB)))
# ---- the hill
def carve(day,x,y,w,h,size=14,color=CARVE):
    """a weekday cut into the stone: dark letters with a lit lower edge"""
    lh=round(size*1.3); m=dict(flex="row",w=w,h=lh,justify="center"); t=y+(h-lh)/2
    lit="" if day=="Today" else F("Cut edge",dict(x=x,y=t+1,**m,opacity=.55),T(day,size,800,"#FFFFFF",lh))
    return "\n".join(v for v in (lit,F(f"Carved: {day}",dict(x=x,y=t,**m),T(day,size,800,color,lh))) if v)
def cairn(days,today=None,kind="next",k=3,dx=0,dy=0,sun=False,size=14,cx=66,which=None,ground=GROUND,lift=0,label=True):
    which=list(which or range(7)); pos=stack(cx=cx,which=which,ground=ground); out=[]; seq=[(which[n],d,None) for n,d in enumerate(days)]+([(which[len(days)],today,kind)] if today else [])
    for i,d,g in seq:
        x,y=pos[i]; y-=lift if g else 0; n=STONES[i][0]; w,h=STONES[i][1]+2,STONES[i][2]+2; X,Y=x*k+dx,y*k+dy
        out.append(art(f"Stone {i+1}: "+(n if not g else "today, still empty" if g=="next" else "today, partly earned" if g=="part" else "waiting to sync"),f"stone-{i+1}-"+(g or n+("-sun" if sun else "")),X,Y,k))
        if d and label: out.append(carve(d,X,Y+(4*k if n=="white" else 0),w*k,h*k-(3*k if n=="white" else k),size if n!="white" else size-1,CARVE if g!="next" else "#4A3D6B"))
    return "\n".join(out)
def me(x=297,y=438,w=63,h=78): return img("Your character",ME,x,y,w,h)
def view(n,suffix="",y=0): return img("Hill and valley",A+f"morning-{n}{suffix}.png",0,y,390,846)
def phone(key_,title,*c,bg="#EAE0E8"): return F(f"{key_} · {title}",dict(w=390,h=844,bg=bg,rounded=44,overflow="hidden"),*c)
def pill(text,x,y,w,sub=None,name=None,h=30,chev=False,bg=INK,color=WHITE,icon=None):
    t=T(text,13,"bold",color,17)
    if sub: return F(name or text,dict(x=x,y=y,flex="col",w=w,h=44,justify="center",px=12,bg=bg,rounded=14),T(text,14,"bold",color,18),T(sub,13,600,"#D9CCEB",17))
    return F(name or text,dict(x=x,y=y,flex="row",w=w,h=h,gap=4,justify="center",items="center",bg=bg,rounded=15),I(icon,15,color) if icon else "",t,I("lucide:chevron-right",14,color if color!=WHITE else "#B8C9DD") if chev else "")
def frame(n):
    i=goals.index(f'  <Frame name="{n} ·'); return goals[i:goals.index("\n  </Frame>",i)+11]
def sign(head,line,stone,gold=False,large=False,done=False,x=36,y=151):
    """hangs from the eaves, above the first note; the roof is the only thing behind it"""
    w,h,tx,size=(366,69,112,(22,17)) if large else (318,60,113,(17,13)); hh=round(size[0]*1.25); mid_=12+(h-6)/2; t0=mid_-(hh+round(size[1]*1.35))/2      # the plank starts 12 pt below its ropes
    return F("Today’s stone: "+head,dict(x=x,y=y,w=w,h=h+12),art("Sign","sign-large" if large else "sign-gold" if gold else "sign",0,0),art("Stone",stone,18 if not large else 15,int((mid_-15)//3*3)),
        T(head,size[0],800,"#33191F",hh,x=tx,y=round(t0)),T(line,size[1],700,"#5A3426",round(size[1]*1.35),x=tx,y=round(t0)+hh),F("Open",dict(x=w-32,y=round(mid_)-10,w=20,h=20),I("lucide:check" if done else "lucide:chevron-right",19,"#1F6B45" if done else "#5A3426")))
def small(file,x=49,base=748):
    from PIL import Image
    w,h=Image.open(R/A/f"{file}.png").size; w,h=w/2,h/2; return art("The cairn, growing",file,round((x+33-w/2)/3)*3+1,base-h)
def goals_frame(src,key_,title,sign_,grass=None,swap=()):
    f=frame(src); f=re.sub(r'name="'+src+r' · [^"]*"',f'name="{key_} · {title}"',f,count=1)
    for a,b in swap:
        assert re.search(a,f),a; f=re.sub(a,b,f)
    for h,p in SHARED.items():
        if h in f: used[h]=p
    if grass: i=f.index('    <Rectangle name="Unicorn"'); f=f[:i]+grass+"\n"+f[i:]
    i=f.index('    <Frame name="Status bar"'); return f[:i]+sign_+"\n"+f[i:]
# 9:41 on a Wednesday: the day ends at 01:00, the week on Monday at 01:00
LEFT=dt.datetime(2026,12,24,1)-dt.datetime(2026,12,23,9,41); WLEFT=dt.datetime(2026,12,28,1)-dt.datetime(2026,12,23,9,41); hm=f"{LEFT.seconds//3600}h {LEFT.seconds//60%60}m left"; wd=f"{WLEFT.days}d {WLEFT.seconds//3600}h left"; assert (hm,wd)==("15h 19m left","4d 15h left")
FRESH=[("6h 12m left",hm),("4d 6h left",wd),(">70%<",">0%<"),(">15 / 20<",">0 / 20<")]; two=WEEKLY(DEC(22)); assert two==2
rows=[]
rows.append(goals_frame("01","01","Goals, nothing done yet",sign("Go out for 5 minutes","4 days in a row","sign-5-next"),small("mini-4-next"),FRESH+[(r'\n\s*<Rectangle name="Progress" x=\{14\} y=\{72\} w=\{(98|105)\}[^\n]*',''),(">3 / 5<",f">{two} / 5<"),(r'(name="Progress" x=\{14\} y=\{72\} w=\{)84',lambda m:m[1]+str(140*two//5))]))
rows.append(goals_frame("04","13","Goals, a long board",sign("2 more minutes","4 days in a row","sign-5-part"),None,[("Collect by Fri 01:00","Yesterday  ·  by Thu 01:00"),("Collect by Tue 01:00","Yesterday  ·  by Thu 01:00"),(">Explore on 5 days<",">Close a loop<"),("180 XP  ·  40 coins","80 XP  ·  10 coins")]))
rows.append(goals_frame("11","16","Goals, large text",sign("Go out for 5 minutes","4 days in a row","sign-5-next",large=True,x=12,y=157),None,[(r'\n\s*<Rectangle name="Progress" x=\{18\} y=\{88\}[^\n]*',""),("6h 12m left",hm),(">70%<",">0%<"),(">15 / 20<",">0 / 20<")]))
rows.append(phone("02","Today’s stone is waiting",view(4),cairn(WEEK[:4],"Today"),me(),header("Your cairn"),phrase("4 days in a row"),words("Move for 5 minutes today","Walk, run or cycle. Today ends at 01:00."),button("Go to Map","lucide:map"),row(),chrome(INK)))
rows.append(phone("14","Part of the way",view(4),cairn(WEEK[:4],"Today","part"),me(),header("Your cairn"),phrase("4 days in a row"),words("2 more minutes today","3 of 5 so far. Today ends at 01:00."),button("Go to Map","lucide:map"),row(),chrome(INK)))
rows.append(phone("03","Earned, not laid yet",view(4),cairn(WEEK[:4],"Today"),img("Burst",BURST,240,306,180,180),me(),art("Found: sandstone","stone-5-sandstone",282,376),header("Your cairn"),phrase("5 days in a row"),under("4 stones laid, 1 to lay"),words("You found today’s stone","5 of 5 minutes, confirmed."),button("Lay today’s stone"),row(),chrome(INK)))
x5,y5=stack()[4]
rows.append(phone("04","Laid",view(5),cairn(WEEK[:5]),art("Dust","dust",(x5+16-30)*3,(y5+3)*3),me(y=426),header("Your cairn"),phrase("5 days in a row",GOLD),under("All 5 stones laid"),words("The mist dropped","There’s a chapel down there."),
    F("Tomorrow",dict(x=20,y=630,flex="row",w=350,h=54,gap=16,items="center"),art("The red stone","stone-6-red",None,None),F("Text",dict(flex="col",gap=1),T("Tomorrow",13,"bold",SUB,17),T("A red stone, and a little less mist",16,"bold",INK,21))),row(),chrome(INK)))
rows.append(phone("05","Seven days",view(7),cairn(WEEK,sun=True),img("Unicorn",PET,51,466,54,54),me(),header("Your cairn"),phrase("7 days in a row",GOLD),words("The valley is clear","Seven stones. This cairn stays."),F("All cairns",dict(x=262,y=563,flex="row",w=108,h=44,gap=4,justify="end",items="center"),T("All cairns",15,"bold",INK,20),I("lucide:chevron-right",17,SUB)),
    img("The next hill",A+"next-hill.png",0,621,390,138),T("Tomorrow",13,700,"#E6EBFA",17,x=20,y=655),T("A new hill by the sea",18,800,WHITE,23,x=20,y=673),chrome(INK),bg="#FDEEDD"))
rows.append(phone("15","Day eight, another place",view(8),cairn([f"{DAY(8):%a}"]),me(),header("Your cairn"),phrase("8 days in a row",GOLD),under("First stone on a new hill"),words("There’s a lighthouse here","You can still see your last cairn."),
    F("Tomorrow",dict(x=20,y=630,flex="row",w=350,h=54,gap=16,items="center"),art("Granite","stone-2-granite",None,None,2),F("Text",dict(flex="col",gap=1),T("Tomorrow",13,"bold",SUB,17),T("Whose sail is that?",16,"bold",INK,21))),row(),chrome(INK),bg="#E1DAEC"))
# ---- looking back: hills and a calendar of stones
def calendar(y0):
    cols="Mon Tue Wed Thu Fri Sat Sun".split(); out=[F("Weekdays",dict(x=20,y=y0,flex="row",w=350,h=17),*[F(c,dict(flex="row",w=50,h=17,justify="center"),T(c,13,"bold",SUB,17)) for c in cols])]; d=WINDOW[0]; n=0
    first=d-dt.timedelta(days=d.weekday())
    for k in range(30):
        c=d+dt.timedelta(days=k); w=(c-first).days; X,Y=20+w%7*50,y0+22+w//7*31; on=c in LAID; name=f"{c.day} {c:%b}" if k==0 or c.day==1 else str(c.day)
        if on: out.append(art(f"{c.day} {c:%B}: stone {n%7+1}",f"day-{n%7+1}",X+4,Y)); n+=1
        out.append(F(f"{c.day} {c:%B}",dict(x=X,y=Y,flex="row",w=50,h=27,justify="center",items="center"),T(name,14 if name.isdigit() else 13,800 if on else 600,INK if on else "#6B5F88",18)))
    return "\n".join(out)
rows.append(phone("06","All cairns",img("Hills",A+"hills.png",0,-24,390,846),header("All cairns"),phrase(f"Your longest: {LONGEST} days",size=28),
    *[pill(f"{h[0].day} {'Dec ' if h[-1]==TODAY else ''}to {'today' if h[-1]==TODAY else str(h[-1].day)+' Dec'}",x,y,w,sub=f"{len(runs(h)[0])} days"+"".join(f", then {len(r)}" for r in runs(h)[1:])) for h,(x,y,w) in zip(HILLS,((24,276,112),(234,358,108),(55,463,130)))],
    T(f"{IN30} of the last 30 days",18,800,INK,23,x=20,y=536),calendar(565),chrome(INK),bg="#F3E6E1"))
rows.append(phone("07","First day",view(0),cairn([],"Today"),me(),header("Your cairn"),phrase("Start a cairn"),words("Bring back a stone today","Move for 5 minutes and you’ll find one."),button("Go to Map","lucide:map"),chrome(INK),bg="#DCD5EC"))
xs,ys=stack()[4]
rows.append(phone("08","Missed day, with a wedge",view(5),cairn(WEEK[:5],"Today",lift=5),art("Wedge: Thursday","wedge-course",(xs+3)*3,(ys-4)*3),box("Leader",dict(x=(xs+30)*3,y=(ys-1)*3-1,w=18,h=2,bg=INK)),pill("Thu",(xs+30)*3+18,(ys-1)*3-15,48),me(),header("Your cairn"),phrase("5 days in a row"),words("A wedge is holding Thursday","The count is safe. You have 1 wedge left."),button("Go to Map","lucide:map"),row(),chrome(INK)))
old=stack(cx=43); top=old[4]
rows.append(phone("09","Missed day, a new pile",view(5,"-beside"),cairn(WEEK[:5],cx=43),art("Robin","robin",(top[0]+9)*3,(top[1]-7)*3),art("Grass and flowers","grown",(43-37)*3,(GROUND-17)*3),cairn([],"Today",cx=88,which=[5,6]),me(312),header("Your cairn"),phrase("Good to see you"),words("Your five stones still stand","The count starts over. The stones stay."),button("Go to Map","lucide:map"),row(),chrome(INK)))
rows.append(phone("10","Waiting to sync",view(4),cairn(WEEK[:4],"Wed","pending"),me(),header("Your cairn"),phrase("4 days in a row"),words("Waiting to sync","Your walk is saved on this phone."),button("Sync now","lucide:refresh-cw"),row(),chrome(INK)))
def rule(y,pic,head,line): return F(head,dict(x=24,y=y,w=342,h=64),pic,T(head,16,800,INK,21,x=96,y=10,w=246),T(line,14,600,SUB,18,x=96,y=33,w=246))
def mid(file,k=3):
    from PIL import Image
    w,h=(v/6*k for v in Image.open(R/A/f"{file}.png").size); return art(file,file,round((78-w)/2),round((64-h)/2),k)
rows.append(phone("11","How cairns work",view(4),cairn(WEEK[:4],"Today"),me(),header("Your cairn"),phrase("4 days in a row"),box("Dimmed hill",dict(w=390,h=844,bg="#17122A",opacity=.62)),box("Sheet",dict(y=292,w=390,h=600,bg="#F1E9F7",rounded=28)),box("Handle",dict(x=175,y=302,w=40,h=5,bg="#A99BC4",rounded=3)),F("Title",dict(y=320,flex="row",w=390,h=36,justify="center"),T("How cairns work",28,600,INK,font="Pixelify Sans")),
    rule(366,mid("stone-6-red"),"One stone a day","Walk, run or cycle for 5 minutes."),rule(438,mid("mini-7",1.5),"Seven stones clear a valley","Then a new hill, and new mist."),rule(510,mid("two-piles",1.5),"If you miss a day","The count starts over. Your stones and the view stay."),rule(588,mid("wedge",4),"A wedge can hold a missed day","You find one now and then, and can keep two."),rule(660,F("Clock",dict(x=16,y=10,flex="row",w=44,h=44,justify="center",items="center"),I("lucide:clock-3",30,"#7A4E8C")),"A day ends at 01:00 here","That’s midnight UTC. Late syncs still count for 48 hours."),
    button("Done",y=744),STATUS,HOME.replace("#F9FAFF",INK)))
rows.append(phone("12","Large text",view(4,y=-39),cairn(WEEK[:4],"Today",dy=-39,size=18),me(y=399),header("Your cairn",size=27),phrase("4 days in a row",size=38,y=97),words("Move for 5 minutes today","Walk, run or cycle until 01:00.",y=534,size=26,sub=20),button("Go to Map","lucide:map",y=612,h=60,size=22),row(value="",y=682,size=21,h=60),chrome(INK)))
def page(name,y,fs): return F(name,dict(y=y,flex="row",gap=60),*fs)
# ---- the board: what changes, how it moves, where it begins
D,DS="#F9FAFF","#D9CCEB"
def crop(name,x,y,w,h,*c,label=None,line=None,bg="#EAE0E8"): return F(name,dict(x=x,y=y,w=w,h=h,rounded=18,overflow="hidden",bg=bg),*c)+("\n"+T(label,16,800,D,21,x=x,y=y+h+12) if label else "")+("\n"+T(line,14,600,DS,19,x=x,y=y+h+36,w=w) if line else "")
def morn(d,x,y):
    k=2; oy=-124; c=[img("Morning",A+f"morning-{d}.png",-10,oy,260,564),cairn(WEEK[:d] if d<8 else WEEK[:1],k=2,dx=-10,dy=oy,sun=d in(6,7),label=False),img("Your character",ME,188,oy+292,42,52)]
    n=("Mountains","Castle towers","The castle","A cross in the mist","A chapel","A lake","The sun","Another hill, by the sea")[d-1]; return crop(f"Day {d}",x,y,240,250,*c,label=f"Day {d}",line=n)
def step(n,x,y,head,line,*c): return crop(f"{n} {head}",x,y,390,276,*c,label=f"{n}  {head}",line=line)
dy=-262; V=lambda d:img("Hill and valley",A+f"morning-{d}.png",0,dy,390,846); you=lambda up_=0:me(y=438+dy-up_)
SECTIONS=part(GOALS,"Sections"); ROOF=[p for h,p in SHARED.items() if p.endswith("goals/art/board-long.png")][0]; STRIP=[p for h,p in SHARED.items() if p.endswith("goals/art/strip-ready.png")][0]
def eaves(x,y,head,line,sign_,note=False):
    """the top of the Goals board, from the section switch down to the first note"""
    from PIL import Image
    oy=-140; w,h=Image.open(R/ROOF).size; full=lambda:img("Goals board",ROOF,0,oy-1,390,round(h/w*390)); under_="" if not note else img("A note sliding under the roof",STRIP,24,40,342,126)+"\n"+T("Finished",13,"bold","#1F6B45",17,x=42,y=74)+"\n"+T("Walk 3 km",18,800,"#33191F",23,x=42,y=93)+"\n"+F("The roof stays",dict(w=390,h=80,overflow="hidden"),full())
    return crop(head,x,y,390,130,full(),under_,F("Section switch",dict(y=oy,w=390,h=300),SECTIONS),sign_,label=head,line=line,bg="#8A5636")
B=[T("Every stone lowers the mist",28,800,D,36,x=40,y=36),T("The sun comes over the saddle with the seventh. The eighth is laid somewhere else, and the count goes on.",16,600,DS,21,x=40,y=76)]
B+=[morn(d,40+(d-1)*257,124) for d in range(1,9)]
B+=[T("Laying a stone",28,800,D,36,x=40,y=476),T("The day is earned when the server confirms it, before the tap. A stone nobody lays settles by itself. Reduce Motion cross-fades every step.",16,600,DS,21,x=40,y=516)]
sx,sy=stack()[4]; found=lambda X,Y:art("Sandstone","stone-5-sandstone",X,Y+dy)
B+=[step(1,40,564,"You found it","The day is already earned. The count\nsays 5, with 1 stone left to lay.",V(4),cairn(WEEK[:4],"Today",dy=dy),img("Burst",BURST,240,306+dy,180,180),you(),found(282,376)),
 step(2,452,564,"Lay it","It travels in one arc, 350 ms,\nand hangs for a moment.",V(4),cairn(WEEK[:4],dy=dy),found(sx*3,sy*3-42),you()),
 step(3,864,564,"It lands","Dust, a heavy haptic, and the\ncairn gives by one pixel.",V(4),cairn(WEEK[:4],dy=dy+3),found(sx*3,sy*3+3),art("Dust","dust",(sx-14)*3,(sy+4)*3+dy),you()),
 step(4,1276,564,"The day is carved","Wednesday is cut into the stone.\nThe same count turns gold.",V(4),cairn(WEEK[:5],dy=dy),you(12)),
 step(5,1688,564,"The mist drops","The valley opens over 900 ms.\nNothing else asks for attention.",V(5),cairn(WEEK[:5],dy=dy),you())]
B+=[T("The sign on the Goals board",28,800,D,36,x=40,y=944),T("It hangs from the eaves above the first note, so it covers no goal. The roof and the sign stay in place, and long boards scroll under them.",16,600,DS,21,x=40,y=984)]
S=lambda *a,**k:sign(*a,y=11,**k); X=(40,452,864,1276,1688)
B+=[eaves(x,1032,h,l,g) for x,h,l,g in zip(X,("First day","Nothing done yet","Part of the way","A stone to lay","Today is done"),("The first stone, still empty.","The action, then the count.","The stone fills as minutes are confirmed.","Gold, like every goal that’s ready.","Nothing left to do here."),
 (S("Start a cairn","Go out for 5 minutes","sign-1-next"),S("Go out for 5 minutes","4 days in a row","sign-5-next"),S("2 more minutes","4 days in a row","sign-5-part"),S("Lay today’s stone","5 days in a row","sign-5",gold=True),S("Today’s stone is laid","5 days in a row","sign-5",done=True)))]
B+=[eaves(x,1246,h,l,g,n) for x,h,l,g,n in zip(X,("Waiting to sync","A wedge is holding","After a missed day","A new hill","While the board scrolls"),("A dashed edge, not counted yet.","The count is safe.","No zero, only the next step.","The count goes on, day after day.","Notes slide under the roof."),
 (S("Waiting to sync","4 days in a row","sign-5-pending"),S("Go out for 5 minutes","5 days in a row, 1 wedge","sign-6-next"),S("Go out for 5 minutes","Your five stones still stand","sign-6-next"),S("Go out for 5 minutes","7 days in a row, new hill","sign-1-next"),S("2 more minutes","4 days in a row","sign-5-part")),(0,0,0,0,1))]
M01=F("M01 · Eight mornings, one stone and the sign",dict(y=2100,w=2120,h=1476,bg="#1F1833",rounded=32,overflow="hidden"),*B)
def pick(*k): return [next(r for r in rows if r.startswith(f'<Frame name="{n} ·') or r.startswith(f'  <Frame name="{n} ·')) for n in k]
src=H0/"source"; (src/"streaks-a.jsx").write_text(page("A · The daily loop",0,pick("01","13","02","14","03","04","05","15"))+"\n"); (src/"streaks-b.jsx").write_text(page("B · Looking back, missed days and the rest",1000,pick("06","07","08","09","10","11","12","16"))+"\n"); (src/"streaks-board.jsx").write_text(M01+"\n")
(src/"images.json").write_text(json.dumps(dict(sorted(used.items(),key=lambda v:v[1])),indent=1)+"\n")
