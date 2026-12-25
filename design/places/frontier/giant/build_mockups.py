# The screens of the giant. Run: python3 design/places/frontier/giant/build_scenes.py && python3 design/places/frontier/giant/build_mockups.py && node design/places/streaks/render_mockups.mjs ../frontier/giant/mockups
import importlib.util, sys; from pathlib import Path
H=Path(__file__).resolve().parent; STREAK=H.parents[1]/"streaks"; sys.path.insert(0,str(STREAK)); sys.path.insert(0,str(STREAK.parent))
spec=importlib.util.spec_from_file_location("cairn",STREAK/"build_mockups.py"); B=importlib.util.module_from_spec(spec); spec.loader.exec_module(B)
B.U=lambda p:"../../../../../"+p; B.OUT=H/"mockups"; B.CSS=B.CSS.replace("../../../../","../../../../../")
T,I,img,box=B.T,B.I,B.img,B.box; A="design/places/frontier/giant/art/"; LG="prototype/map/assets/leagues/"; EM="prototype/map/assets/guilds/emblem-"
WHITE,GOLD,MINT,RED,INK="#F9FAFF","#FFCE51","#88EDC0","#FFA590","#17131F"; SH="text-shadow:0 2px 0 rgba(8,10,24,.6)"
P=lambda n:A+f"person-{n.lower()}.png"
def who(n,cx,feet,k=6): return img(P(n),cx*3-10.5*k,feet*3-30*k,21*k,30*k)
def bust(n,x,y,k=2,rows=18): return f'<div style="left:{x}px;top:{y}px;width:{21*k}px;height:{rows*k}px;overflow:hidden">{img(P(n),0,0,21*k,30*k)}</div>'
def J(s,x,y,size,color,w=None,align="left",css=SH): return T(str(s),x,y,size,color,400,"J",w=w,align=align,lh=size,css=css)
def mid(s,cx,y,size,color,weight=700,w=110): return T(s,cx*3-w/2,y,size,color,weight,w=w,align="center",lh=round(size*1.3),css=SH)
def head(title,icon,bar,left=None,filt=True,sub="Round 3 of 8"):
    x=20+(36 if left else 0); o=(img(left,16,47,32,32*(38/32 if "guild" in left and "emblem" in left else 1)) if left else "")
    o+=f'<div style="left:{x}px;top:46px;height:34px;display:flex;align-items:center;gap:4px"><b class="J" style="font-size:33px;line-height:34px;font-weight:400;color:{WHITE};{SH}">{title}</b><i class="in" style="font-size:24px;color:{WHITE}">{icon}</i></div>' if icon else J(title,x,46,33,WHITE)
    for ic,X in((("footprint",276),) if filt else ())+(("info",326),): o+=box(X,50,44,44,f"background:{bar};border-radius:22px")+I(ic,X+11,61,22,WHITE)
    return o+T(sub,20,81,15,WHITE,600,lh=20,css=SH)+T("6d 4h left",119,81,15,GOLD,700,lh=20,css=SH)
def stones(sel,badge="silver"):                                                                   # just above the tab bar, in reach of the thumb
    o=""; pics=((A+"pic-town.png",32.5,30),(A+"pic-mountain.png",32.5,30),(LG+f"player-{badge}.png",36,36),(EM+"heron.png",25,30))
    for i,(t,(p,w,h)) in enumerate(zip(("Maribor","Slovenia","League","Guilds"),pics)):
        on=i==sel; x=9+i*93; y=688 if on else 694; o+=img(A+f"slab-{i+1}{'-on' if on else ''}.png",x,y,93,63)+img(p,x+46.5-w/2,y+(20.5-h/2),w,h)+T(t,x,y+36,14,INK if on else "#DCE6F2",700,w=93,align="center",lh=18)
    return o
def tabs(bg):
    o=box(0,758,390,86,f"background:{bg}")+box(14,762,362,60,"background:#1D304D;border-radius:30px")
    for i,(t,ic) in enumerate((("Map","map"),("Activity","footprint"),("Frontier","landscape"),("Guild","shield"),("Profile","person"))): x=20+i*70; c=MINT if i==2 else "#B8C9DD"; o+=I(ic,x+24,770,22,c)+T(t,x,795,13,c,700 if i==2 else 600,w=70,align="center",lh=16)
    return o
def rows(data,y,h,dim,line,pic=bust):
    o=""
    for i,(n,name,pts,note,nc,*k) in enumerate(data):
        you=name=="You" or bool(k); c=MINT if you else WHITE; key=k[0] if k and k[0] else name
        if you: o+=box(10,y+1,370,h-3,f"background:{line};border-radius:12px")
        o+=J(n,20,y+(h-26)/2,26,c if you else dim,24,"center","")+pic(key,54,y+h-38)+(T(name,108,y+(h-24)/2,17,c,700,lh=24) if not note else T(name,108,y+(h-40)/2,17,c,700,lh=22)+T(note,108,y+(h-40)/2+21,14,nc,600,lh=18))+T(f"{pts} pts",220,y+(h-24)/2,16,c,700,w=150,align="right",lh=24)
        if not you and i+1<len(data) and not(data[i+1][1]=="You" or len(data[i+1])>5): o+=box(108,y+h-1,262,1,f"background:{line}")
        y+=h
    return o
def phone(title,scene,hh,bg,*c,sel=0,badge="silver"): return title,f'<section style="background:{bg}">{img(A+scene+".png",0,0,390,hh)}'+"".join(c)+stones(sel,badge)+tabs(bg)+B.status()+B.home(WHITE)+"</section>"
CUT="text-shadow:0 1px 0 rgba(255,255,255,.45)"; INKS=("#3B1A08","#1B2333","#33150A")                          # names are cut into the metal, dark on light
def cut(s,cx,y,size,c,weight=700,w=92): return T(s,cx*3-w/2,y,size,c,weight,w=w,align="center",lh=round(size*1.3),css=CUT)
def podium(one,two,three):
    a=lambda n,name,pts,cx,y,c: J(n,cx*3-40,y,34,c,80,"center",CUT)+cut(name,cx,y+30,17,c)+cut(f"{pts} pts",cx,y+49,15,c)
    n,p=one; return who(n,65,103)+who(two[0],21,137)+who(three[0],109,144)+J(n,115,313,34,INKS[0],160,"center",CUT)+cut(f"1st, {p} pts",65,347,16,INKS[0],w=150)+a(2,*two,21,440,INKS[1])+a(3,*three,109,460,INKS[2])
G,S,N_,Q="#10282A","#131D40","#1D1C3C","#2A1626"; GB,SB,NB,QB="rgba(9,30,34,.8)","rgba(15,24,56,.8)","rgba(26,24,58,.8)","rgba(46,20,40,.8)"
r3=lambda d,dim,line: rows(d,558,43,dim,line)
M1=phone("Maribor","maribor",558,G,head("Maribor","expand_more",GB),podium(("Maja",84),("Luka",71),("Tine",66)),r3([(4,"You",62,"5 pts to take 3rd","#BFF7DD"),(5,"Nika",58,None,0),(6,"Jan",54,None,0)],"#8FB5AE","#1F4546"))
M2=phone("Slovenia","slovenia",558,N_,head("Slovenia",None,NB),podium(("Eva",142),("Jan",131),("Maja",127)),r3([(38,"You",62,"3 pts to take 37th","#BFF7DD"),(39,"Tine",60,None,0),(40,"Nika",58,None,0)],"#A9A8D8","#35346A"),sel=1)
def pair(l,r,ly,ry,big,small): n=lambda name,pts,cx,y: mid(name,cx,y*3+33,17,WHITE)+mid(f"{pts} pts",cx,y*3+55,15,WHITE,600); return who(l[0],22,ly+1)+who(r[0],108,ry+1)+J(big,95,160,46,WHITE,200,"center")+T(small,95,203,15,WHITE,700,w=200,align="center",lh=20,css=SH)+n(*l,22,ly)+n(*r,108,ry)
BEH=[(1,"Luka",71,"Moving up","#C6D2EC"),(2,"Maja",66,"Holding","#C6D2EC"),(3,"You",62,"Holding","#BFF7DD"),(4,"Tine",45,"Moving down",RED)]; FIR=[(1,"You",62,"Moving up","#BFF7DD"),(2,"Maja",58,"Holding","#C6D2EC"),(3,"Luka",54,"Holding","#C6D2EC"),(4,"Tine",45,"Moving down",RED)]
L=lambda t,sc,p,d: phone(t,sc,474,S,head("Silver league","chevron_right",SB,LG+"player-silver.png",False),p,rows(d,472,52,"#93A6D4","#26356A"),sel=2)
M3=L("League","silver-behind",pair(("You",62),("Maja",66),126,112,5,"pts to pass"),BEH); M6=L("League, you're 1st","silver-first",pair(("You",62),("Maja",58),112,126,4,"pts ahead"),FIR)
em=lambda n,x,y: img(EM+dict(Heron="heron",Mossgate="mossgate").get(n,{"Ember Watch":"ember","Night Owls":"starfall"}.get(n,"ember"))+".png",x+5,y-1,29,34.5)
def guild(): sh=lambda f,cx,feet: img(EM+f+".png",cx*3-48,feet*3-114,96,114); n=lambda name,pts,cx,y,c: mid(name,cx,y*3+33,16,c)+mid(f"{pts} pts",cx,y*3+54,15,WHITE,600); return sh("heron",22,126)+sh("ember",108,112)+J(21,95,160,46,WHITE,200,"center")+T("pts to pass",95,203,15,WHITE,700,w=200,align="center",lh=20,css=SH)+n("Heron",320,22,126,WHITE)+n("Ember W.",340,108,112,WHITE)
M4=phone("Guilds","gold-behind",474,Q,head("Gold league","chevron_right",QB,LG+"guild-gold.png",False),guild(),rows([(1,"Ember Watch",340,"Moving up","#E8CFC8"),(2,"Heron",320,"Holding","#BFF7DD",""),(3,"Night Owls",286,"Holding","#E8CFC8"),(4,"Mossgate",251,"Moving down",RED)],472,52,"#D3A79C","#4A2A3C",em),sel=3)
M5=phone("Maribor, you're 1st","maribor",558,G,head("Maribor","expand_more",GB),podium(("You",88),("Maja",84),("Luka",71)),r3([(4,"Tine",66,None,0),(5,"Nika",58,None,0),(6,"Jan",54,None,0)],"#8FB5AE","#1F4546"))
for name,l in(("1-the-four-places",(M1,M2,M3,M4)),("2-when-you-lead",(M5,M6))): B.board(name,len(l),[f"<div><h2>{t}</h2>{f}</div>" for t,f in l])
