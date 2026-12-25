# Everything besides the four main screens: other leagues, few players, before and after a round, no connection, all leagues. Run after build_scenes.py: python3 design/places/frontier/giant/build_states.py
from build_mockups import *
DIM,ICE="#B9CBE0","#C5DDFF"; TS="text-shadow:0 2px 0 rgba(8,10,24,.45)"
def ctr(s,y,size,c,weight=700,w=346,f="S"): return T(s,195-w/2,y,size,c,weight,f,w=w,align="center",lh=round(size*(1.05 if f=="J" else 1.36)))
def msg(title,line,y=486,c=DIM): return ctr(title,y,21,WHITE)+ctr(line,y+31,16,c,500)
def second(s,icon,y,bg="rgba(255,255,255,.13)",c=WHITE): return box(20,y,350,48,f"background:{bg};border-radius:14px;display:flex;align-items:center;justify-content:center;gap:9px",f'<i class="in" style="font-size:20px;color:{c}">{icon}</i><b style="font-size:17px;color:{c}">{s}</b>')
def go(s,icon,y): return second(s,icon,y,GOLD,"#141821")
def sc(title,scene,hh,bg,*c,sel=0,nav=True): return title,f'<section style="background:{bg}">{img(A+scene+".png",0,0,390,hh)}'+"".join(c)+(stones(sel) if nav else "")+(tabs(bg) if nav else "")+B.status()+B.home(WHITE)+"</section>"
def hd(title,left,bar=GB,icon="expand_more",sub="Round 3 of 8",**k): return head(title,icon,bar,sub=sub,**k).replace("6d 4h left",left)
def nums(o): return "".join(J(n,cx*3-40,y,34,c,80,"center",CUT) for n,cx,y,c in((1,65,242,INKS[0]),(2,21,354,INKS[1]),(3,109,375,INKS[2])) if n in o)
def lone(n,feet=97): return who(n,65,feet)
def gap(big,y=594): return ctr(big,y,26,MINT,400,f="J")
C1,C2="#1F4546","#8FB5AE"
# ---- 3: every league in its own metal
def league(t,bg,line,dim,sub):
    d=[(1,"Luka",71,"Holding" if t=="legend" else "Moving up",sub),(2,"Maja",66,"Holding",sub),(3,"You",62,"Holding","#BFF7DD"),(4,"Tine",45,"Holding" if t=="bronze" else "Moving down",sub if t=="bronze" else RED)]
    return phone(t.capitalize(),t+"-behind",474,bg,head(t.capitalize()+" league","chevron_right","rgba(10,12,30,.6)",LG+f"player-{t}.png",False),pair(("You",62),("Maja",66),126,112,5,"pts to pass"),rows(d,472,52,dim,line),sel=2,badge=t)
LEAGUES=[league("bronze","#1F1C28","#403844","#C9A98F","#DCCABB"),league("platinum","#0D2230","#1C4452","#8CC4BE","#C4E4DE"),league("diamond","#17133A","#34306A","#A8A2E0","#D0CCF2"),league("master","#101A38","#28376A","#A9B4E0","#CCD5F0"),league("legend","#220F22","#4C2440","#DDA08E","#EFCDC0")]
# ---- 4: few players, equal points, long names
def yours(n,y,note,line=C1,c="#BFF7DD",name="You",pts=62,h=43): return rows([(n,name,pts,note,c)],y,h,C2,line)
E1=sc("Nobody has a place yet","maribor-empty",474,G,hd("Maribor","13d 6h left",sub="Round 3 of 8"),nums((1,2,3)),yours("–",482,"7 cells to qualify",pts=3,h=50),msg("Nobody on the board yet","Capture 10 cells here to get a place.",550),second("View the national scoreboard","public",622))
def some(l):
    a=lambda n,name,pts,cx,y,c: J(n,cx*3-40,y,34,c,80,"center",CUT)+(cut(name,cx,y+30,17,c)+cut(f"{pts} pts",cx,y+49,15,c) if name else "")
    one,two,three=(l+[None]*3)[:3]; o=who(one[0],65,103)+J(one[0],115,313,34,INKS[0],160,"center",CUT)+cut(f"1st, {one[1]} pts",65,347,16,INKS[0],w=150)
    if two: o+=who(two[0],21,137)
    return o+a(2,*(two or (None,0)),21,440,INKS[1])+a(3,*(three or (None,0)),109,460,INKS[2])
E2=phone("Only you","maribor",558,G,hd("Maribor","6d 4h left"),some([("You",12)]),gap("You lead"))
E3=phone("Two players","maribor",558,G,hd("Maribor","6d 4h left"),some([("Maja",24),("You",19)]),gap("6 pts to take 1st"))
E4=phone("Equal points","maribor",558,G,hd("Maribor","6d 4h left"),podium(("Maja",84),("Luka",71),("Tine",66)),r3([(4,"You",66,"Tine reached 66 points first","#FFE2A0"),(5,"Nika",58,None,0),(6,"Jan",54,None,0)],C2,C1))
FIT="white-space:nowrap;overflow:hidden;text-overflow:ellipsis"
def longnames():
    a=lambda n,name,pts,cx,y,c: J(n,cx*3-40,y,34,c,80,"center",CUT)+T(name,cx*3-42,y+31,14,c,700,w=84,align="center",lh=20,css=CUT+";"+FIT)+cut(f"{pts} pts",cx,y+49,15,c)
    return who("Maja",65,103)+who("Luka",21,137)+who("Tine",109,144)+J("Mountain_Maja",118,316,25,INKS[0],154,"center",CUT+";"+FIT)+cut("1st, 84 pts",65,347,16,INKS[0],w=150)+a(2,"Luka_the_Runner",71,21,440,INKS[1])+a(3,"Tine_Kovač_99",66,109,460,INKS[2])
h5=head("Sveta Trojica v Slovenskih goricah","expand_more",GB).replace(f'line-height:34px;font-weight:400;color:{WHITE}',f'line-height:34px;font-weight:400;max-width:218px;{FIT};color:{WHITE}')
E5=phone("Long names","maribor",558,G,h5,longnames(),r3([(4,"You",62,"5 pts to take 3rd","#BFF7DD"),(5,"Nika",58,None,0),(6,"Jan",54,None,0)],C2,C1))
E5=(E5[0],E5[1].replace("width:93px;font-size:14px",FIT+";width:93px;font-size:14px").replace('left:9px;top:724px;'+FIT+';width:93px','left:16px;top:724px;'+FIT+';width:79px').replace(">Maribor</p>",">Sveta Trojica</p>"))
FEW=[E1,E2,E3,E4,E5]
COIN='prototype/map/assets/ui/coin.png'
def earned(n,y=566): return box(135,y,120,44,'background:rgba(0,0,0,.28);border-radius:22px;display:flex;align-items:center;justify-content:center;gap:8px',f'<img class="in" src="{B.U(COIN)}" width=24 height=24><b style="font-size:20px;color:{WHITE}">+{n}</b>')
# ---- 5: around a round. He sleeps when there is nothing to show.
R1=sc("Before the round","maribor-asleep",474,G,hd("Maribor","Scheduled",sub="Round 1 of 8"),nums((1,2,3)),msg("The round starts Monday","It starts at 01:00. Each season has eight rounds of 14 days."))
R2=phone("Results in review","maribor",558,G,hd("Maribor","In review"),podium(("Maja",84),("Luka",71),("Tine",66)),r3([(4,"You",62,"Final tomorrow at 01:00",ICE),(5,"Nika",58,None,0),(6,"Jan",54,None,0)],C2,C1))
R3=sc("Your result","maribor-third",474,G,hd("Maribor","Finished"),lone("You"),J(3,115,294,46,INKS[2],160,"center",CUT),ctr("3rd in Maribor",476,36,WHITE,400,f="J"),ctr("67 points",517,20,MINT),earned(15))
R4=sc("No connection","maribor-asleep",474,G,hd("Maribor","Offline",sub=""),nums((1,2,3)),msg("Can’t refresh the scoreboard","Check your connection and try again."),second("Try again","refresh",572))
R4=(R4[0],R4[1].replace('left:119px;top:81px','left:20px;top:81px'))
bar=lambda x,y,w,h=14: box(x,y,w,h,"background:rgba(255,255,255,.13);border-radius:5px")
R5=sc("Loading","maribor-asleep",474,G,J("Maribor",20,46,33,WHITE),bar(20,86,150),*[bar(24,498+i*60,22,22)+bar(58,492+i*60,34,34)+bar(108,502+i*60,120)+bar(320,502+i*60,50) for i in range(3)])
ROUND=[R1,R2,R3,R4,R5]
# ---- 6: leagues
def lh(t,left,bar_=SB,g=False,icon="chevron_right"): return head(t+" league",icon,bar_,LG+f"{'guild' if g else 'player'}-{t.lower()}.png",False).replace("6d 4h left",left)
def tower_page():
    names=("Legend","Master","Diamond","Platinum","Gold","Silver","Bronze"); o=I("arrow_back",17,58,26,WHITE)+T("Leagues",54,55,24,WHITE,700)+box(326,50,44,44,f"background:{SB};border-radius:22px")+I("info",337,61,22,WHITE)+who("You",14,38+5*32+28)
    col=dict(Legend="#FFB07A",Master="#DDB0FF",Diamond="#8FDCFF",Platinum="#8AF0DC",Gold="#FFD96A",Silver="#FFFFFF",Bronze="#FFC08F")
    for i,n in enumerate(names):
        y=(38+i*32)*3; mark={"Gold":("Move up",MINT),"Silver":("You’re here",WHITE),"Bronze":("Move down","#FFD0C2")}.get(n); up=0 if mark else 11
        o+=img(LG+f"player-{n.lower()}.png",228,y+24,44,44)+J(n,281,y+24+up,24,WHITE if n!="Silver" else GOLD)+(T(mark[0],281,y+49,14,mark[1],700,lh=18,css=SH) if mark else "")
    return o
A1=sc("All leagues, from “Silver league ›”","tower",846,"#456394",tower_page(),nav=False)
A1=(A1[0],A1[1].replace("You’re here","Current"))
A2=phone("Not placed yet","silver-behind",474,S,lh("Silver","6d 4h left"),who("You",22,127),J(7,95,160,46,WHITE,200,"center"),T("cells to qualify",95,203,15,WHITE,700,w=200,align="center",lh=20,css=SH),mid("You",22,411,17,WHITE),mid("3 pts",22,433,15,WHITE,600),rows([(1,"Luka",71,"Moving up","#C6D2EC"),(2,"Maja",66,"Holding","#C6D2EC"),(3,"Tine",45,"Moving down",RED),("–","You",3,"7 cells to qualify","#BFF7DD")],472,52,"#93A6D4","#26356A"),sel=2)
A3=sc("Your league result","gold-result",474,Q,lh("Silver","Results",QB),lone("You"),J("1st",115,296,40,WHITE,160,"center"),ctr("Promoted to Gold",476,36,GOLD,400,f="J"),ctr("You finished 1st with 62 pts",517,17,WHITE),sel=2)
A4=sc("Without a guild","gold-asleep",474,Q,J("Guild leagues",20,46,33,WHITE)+box(326,50,44,44,f"background:{QB};border-radius:22px")+I("info",337,61,22,WHITE),msg("Race as a guild","Join a guild to compete together. Your guild rank is separate from your player rank.",482,"#E8CFC8"),go("Find a guild","shield",596),sel=3)
A5=sc("Joined after the round started","gold-asleep",474,Q,J("Guild leagues",20,46,33,WHITE)+box(326,50,44,44,f"background:{QB};border-radius:22px")+I("info",337,61,22,WHITE),msg("No guild seat this round","The roster was locked at the start of this round.",482,"#E8CFC8"),sel=3)
LEAG=[A1,A2,A3,A4,A5]
# ---- 7: during an adventure, choosing a place, large text, a small phone
def banner(y): return box(14,y,362,60,"background:#2F4A6B;border-radius:18px")+I("directions_walk",30,y+18,24,MINT)+T("Recording  ·  Walk",66,y+10,16,WHITE,700,lh=21)+T("2.10 km  ·  24:08",66,y+32,14,DIM,600,lh=18)+T("Return",290,y+19,16,MINT,700,w=70,align="right",lh=22)
O1=phone("During an adventure","maribor",558,G,hd("Maribor","6d 4h left"),podium(("Maja",84),("Luka",71),("Tine",66)),yours(4,561,"5 pts to take 3rd"),box(0,612,390,80,f"background:{G}")+banner(620))
O2=sc("No municipality chosen yet","maribor-asleep",474,G,J("Your town",20,46,33,WHITE)+box(326,50,44,44,f"background:{GB};border-radius:22px")+I("info",337,61,22,WHITE),msg("Choose your municipality","Your local board opens there. Browsing never moves your points.",482),go("Choose municipality","location_on",596))
O2=(O2[0],O2[1].replace(">Your town</p>",">Scoreboard</p>").replace(">Maribor</p>",">Local</p>"))
def big():
    s=podium(("Maja",84),("Luka",71),("Tine",66))
    row=box(10,562,370,74,f"background:{C1};border-radius:12px")+J(4,18,583,34,MINT,34,"center","")+bust("You",56,590,2)+T("You",112,569,23,MINT,700,lh=30)+T("5 pts to take 3rd",112,600,19,"#BFF7DD",600,lh=26)+T("62 pts",250,569,22,MINT,700,w=120,align="right",lh=30)
    return s+row+J(5,18,650,34,C2,34,"center","")+bust("Nika",56,644,2,20)+T("Nika",112,648,23,WHITE,700,lh=30)+T("58 pts",250,648,22,WHITE,700,w=120,align="right",lh=30)
hb=hd("Maribor","6d 4h left").replace("font-size:15px;line-height:20px","font-size:19px;line-height:24px").replace("left:119px","left:142px")
O3=phone("Large text","maribor",558,G,hb,big()); O3=(O3[0],O3[1].replace("font-size:14px;line-height:18px","font-size:16px;line-height:18px"))
def smallphone():
    t,f=M1; k=360/390; top,bottom=f.split(img(A+"slab-1-on.png",9,688,93,63),1); bottom=img(A+"slab-1-on.png",9,688,93,63)+bottom
    return "Small phone, the list starts below",f'<div style="position:relative;width:360px;height:640px;overflow:hidden;border-radius:30px;background:{G}"><section style="position:absolute;left:0;top:0;border-radius:0;width:390px;height:844px;transform:scale({k});transform-origin:0 0">{top.split(">",1)[1]}</section><section style="position:absolute;left:0;top:{640-(844-680)*k}px;border-radius:0;width:390px;height:164px;background:{G};transform:scale({k});transform-origin:0 0"><div style="left:0;top:-680px;width:390px;height:844px">{bottom.replace("</section>","")}</div></section></div>'
OTHER=[O1,O2,O3,smallphone()]
# ---- 8: what the (i) opens. Rules, coins and your season in one sheet instead of three pages
B_ord=lambda n: f"{n}{'th' if 10<n%100<14 else {1:'st',2:'nd',3:'rd'}.get(n%10,'th')}"
def sheet(under,bg,season,places,rules,coins,items,top=0):
    if not top: top=844-sheet(under,bg,season,places,rules,coins,items,1)-26                                     # as tall as its content
    t,f=under; o=f.replace("</section>","")+box(0,0,390,844,"background:rgba(6,9,20,.62)")+box(0,top,390,844-top+30,f"background:{bg};border-radius:28px 28px 0 0")+box(177,top+8,36,5,"background:rgba(255,255,255,.35);border-radius:3px"); y=top+26
    H_=lambda s_,y: T(s_,20,y,19,WHITE,700)
    o+=H_(season,y)+T(f"Round {len(places)+1} of 8",220,y+2,15,GOLD,700,w=150,align="right",lh=22); y+=34
    for i in range(8):
        x=17+i*45; k="round" if i<len(places) else "now" if i==len(places) else "next"
        o+=img(A+f"tile-{k}.png",x,y,42,42)+(J(B_ord(places[i]),x,y+11,18,WHITE,42,"center") if i<len(places) else I("flag",x+11,y+11,20,INK) if k=="now" else "")
    y+=62; o+=H_("How it works",y); y+=36
    for n,a,b in rules: o+=img(A+"tile-rule.png",17,y,48,45)+(J(n,17,y+9,25,GOLD,48,"center") if len(n)<3 else I(n,30,y+11,22,GOLD))+T(a,78,y,17,WHITE,700,lh=22)+T(b,78,y+22,14.5,DIM,500,w=296,lh=19); y+=56
    if coins:
        y+=8; o+=H_("Coins after the round",y)+img(COIN,350,y+3,20,20); y+=36
        for label,v in coins:
            if len(v)==1: o+=T(label,20,y+6,16,WHITE,600)+T(str(v[0]),300,y+4,19,GOLD,700,w=70,align="right"); y+=38
            else:
                o+=T(label,20,y,16,WHITE,600); y+=27
                for i,q in enumerate(v): o+=img(A+f"tile-{i+1}.png",17+i*121,y,114,48)+J(("1st","2nd","3rd")[i],17+i*121+10,y+13,22,INKS[i],None,"left",CUT)+J(q,17+i*121+50,y+11,26,INKS[i],52,"right",CUT)
                y+=58
    if items:
        y+=8; o+=H_("At the end of the season",y); y+=34
        for p_,w,h,a,b in items: o+=img(A+p_+".png",41-w/2,y+22-h/2,w,h)+T(a,78,y,17,WHITE,700,lh=22)+T(b,78,y+22,14.5,DIM,500,lh=19); y+=52
    return y+8 if top==1 else o+B.home(WHITE)+"</section>"
S1=("Scoreboard",sheet(M1,"#17363A","Season 1",(12,7),[("1","Every cell is one point","Capture or renew it once per round."),("10","10 cells get you a place","Your points count where you capture."),("=","Equal points","Whoever got there first stays ahead.")],[("10 cells or more",(15,)),("First three in walk, run or cycle",(60,40,25))],[("season-cap",42,24,"Season cap","10 cells in at least two rounds")]))
S2=("League",sheet(M3,"#1C2A58","Season 1",(5,2),[("10","10 cells to compete","With fewer you stay in your league."),("keyboard_double_arrow_up","Best move up, last move down","One league after every round."),("8","A season has eight rounds","Then you start two leagues lower.")],None,None))
S3=("Guilds",sheet(M4,"#3B1F36","Season 1",(3,2),[("1","A cell counts once for your guild","For whoever gets it first."),("15","The best 15 members count","Together they make the guild’s score."),("lock","The team is set when a round starts","Join later and you start next round.")],[("For every member with 10 cells",(100,60,40))],[("season-laurel",42,18,"Champion laurel and 300 coins","For the best guild of the season"),("season-pennant",24,38,"Podium pennant","For the first three guilds")]))
INFO=[S1,S2,S3]
for name,l in(("3-every-league",LEAGUES),("4-few-players",FEW),("5-before-and-after",ROUND),("6-leagues",LEAG),("7-other",OTHER),("8-the-info-sheet",INFO)): B.board(name,len(l),[f"<div><h2>{t}</h2>{f}</div>" for t,f in l])
