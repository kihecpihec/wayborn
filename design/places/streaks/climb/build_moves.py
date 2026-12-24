# How you move on the climb: a jump, a rescue by a freeze, and a fall for each height. Run after build_climb.py: python3 design/places/streaks/climb/build_moves.py
# Every movement is made from the one standing picture of the player (rows taken out or doubled, quarter turns, mirroring), so it works with all clothes.
from build_climb import *
from PIL import ImageFont
K=2; PW,PH,FOOT=130,150,116; MS=60; LEN=92; FONTS=ROOT/"prototype/map/assets/fonts"; J=lambda s:ImageFont.truetype(str(FONTS/"Jersey20-Regular.ttf"),s); SG=lambda s:ImageFont.truetype(str(FONTS/"Signika-SemiBold.ttf"),s) if (FONTS/"Signika-SemiBold.ttf").exists() else J(s)
WORLD=world(movers=False).convert("RGBA"); COIN=Image.open(ROOT/"prototype/map/assets/ui/coin.png").convert("RGBA").resize((24,24),N)
small=lambda p:(lambda i:i.resize((i.width//6,i.height//6),N))(Image.open(H1.parent/"art"/p).convert("RGBA"))
LAID={i:small(f"stone-{i+1}-{STONES[i][0]}.png") for i in range(1,6)}; NEXT={i:small(f"stone-{i+1}-next.png") for i in range(1,6)}
A4=lambda c,a=255:(*C_(c),a); feet=lambda n:(XS[n-1],BASE(n)+2-LAID[KIND(n)].height+1); ease=lambda t:max(0,min(1,t))**2*(3-2*max(0,min(1,t))); lin=lambda f,a,b:max(0,min(1,(f-a)/(b-a)))
# ---- poses
def pad(s,ox,oy): o=Image.new("RGBA",(33,34),(0,0,0,0)); o.alpha_composite(s,(16-ox,33-oy)); return o            # feet at (16,33)
STAND=pad(person(),10,26); GLASS=pad(suit(body=False),12,29); SUIT=pad(suit(),12,29)
def crouch(s,k):
    o=Image.new("RGBA",s.size,(0,0,0,0)); o.paste(s.crop((0,0,33,28-k+0)),(0,k)); o.paste(s.crop((0,28,33,34)),(0,28)); return o
def tuck(s,k=3): o=s.copy(); o.paste(Image.new("RGBA",(33,k),(0,0,0,0)),(0,34-k)); legs=s.crop((0,31,33,34)); o.paste(legs,(0,31-k)); return o
def stretch(s): o=Image.new("RGBA",s.size,(0,0,0,0)); o.paste(s.crop((0,2,33,30)),(0,0)); o.paste(s.crop((0,28,33,30)),(0,28)); o.paste(s.crop((0,30,33,34)),(0,30)); return o
def turned(s,q): b=s.getbbox(); c=s.crop(b); m=max(c.size)+(max(c.size)%2); o=Image.new("RGBA",(m,m),(0,0,0,0)); o.alpha_composite(c,((m-c.width)//2,(m-c.height)//2)); return o.rotate(-90*q)
flip=lambda s:s.transpose(Image.FLIP_LEFT_RIGHT)
def narrow(s,k): b=s.resize((max(1,round(s.width*k)),s.height),N); o=Image.new("RGBA",s.size,(0,0,0,0)); o.alpha_composite(b,((s.width-b.width)//2,0)); return o
def ghosted(s,c,a): m=s.getchannel("A").point(lambda v:a if v>100 else 0); o=Image.new("RGBA",s.size,A4(c)); o.putalpha(m); return o
def light(s,k): r=Image.blend(s.convert("RGB"),Image.new("RGB",s.size,"#ffffff"),k).convert("RGBA"); r.putalpha(s.getchannel("A")); return r
# ---- things
def iced(i):
    """a stone after a freeze held it: an ice cap that runs down the edge"""
    s=LAID[i]; o=Image.new("RGBA",(s.width,s.height+3),(0,0,0,0)); o.alpha_composite(s,(0,0)); drip=np.random.default_rng(i+2).integers(0,4,s.width)
    for x in range(1,s.width-1):
        ys=[y for y in range(s.height) if s.getpixel((x,y))[3]]
        for k in range(1,4+drip[x//2]):
            y=ys[0]+k
            if y<ys[-1]: o.putpixel((x,y),A4("#ffffff" if k==1 else "#c8f0ff" if k<4 else "#8fd3f5"))
        if x%7==3 and x>3: [o.putpixel((x,ys[-1]+k),A4(c)) for k,c in enumerate(("#c8f0ff","#c8f0ff","#ffffff")) if ys[-1]+k<o.height]
    return o
ICED={i:iced(i) for i in range(1,6)}
def cube(w=29,h=33):
    o=Image.new("RGBA",(w,h),(0,0,0,0)); d=ImageDraw.Draw(o); d.rounded_rectangle((0,0,w-1,h-1),3,fill=A4("#9fdcf8",105),outline=A4("#2f6fa8")); d.rounded_rectangle((1,1,w-2,h-2),2,outline=A4("#e4f8ff",230))
    for a,b in((5,9),(7,5),(20,4)): [o.putpixel((a+i,b+8-i),A4("#ffffff",235)) for i in range(b)]
    d.line((3,h-3,w-4,h-3),fill=A4("#6fb8e4",210)); d.line((w-3,3,w-3,h-4),fill=A4("#6fb8e4",210)); [o.putpixel(p,A4("#ffffff")) for p in((3,3),(4,3),(3,4),(w-6,h-6),(w-7,h-6))]; return o
CUBE=cube()
def crystal():
    """a freeze, as you find it and hold it"""
    o=Image.new("RGBA",(15,17),(0,0,0,0)); d=ImageDraw.Draw(o)
    for (x,t,b,w) in((3,7,15,2),(11,6,15,2),(7,1,15,3)):
        d.polygon([(x,t),(x+w,t+3),(x+w,b),(x-w,b),(x-w,t+3)],fill=A4("#2b4f8c")); d.polygon([(x,t+1),(x+w-1,t+3),(x+w-1,b-1),(x-w+1,b-1),(x-w+1,t+3)],fill=A4("#7fd0f7")); d.line((x-w+1,t+4,x-w+1,b-1),fill=A4("#e8fbff")); o.putpixel((x,t+2),A4("#ffffff")); d.line((x+w-1,t+4,x+w-1,b-1),fill=A4("#4a94d8"))
    return o
def bird(up):
    o=Image.new("RGBA",(15,12),(0,0,0,0)); R=["...............","......kkkk.....",".....kbbbbk....","k...kbbbwbk....","kkkkbbbbbbooo..","kbbbbbbbbbk....",".kkbbwwwwk.....","...kkkkkk......"]
    for j,r in enumerate(R):
        for i,c in enumerate(r):
            if c!=".": o.putpixel((i,j+2),A4({"k":"#1d3a6b","b":"#3f8fe0","w":"#ffffff","o":"#ffb03a"}[c]))
    d=ImageDraw.Draw(o); P=[(5,6),(8,6),(4,0),(3,1)] if up else [(5,6),(8,6),(4,11),(3,10)]; d.polygon(P,fill=A4("#8cc4f7"),outline=A4("#1d3a6b")); return o
def saucer():
    o=Image.new("RGBA",(47,22),(0,0,0,0)); d=ImageDraw.Draw(o); d.ellipse((13,0,33,18),fill=A4("#a8e6ff",150),outline=A4(INK)); d.ellipse((19,5,27,14),fill=A4("#8be08a"),outline=A4("#2f7a4a")); [d.rectangle((x,8,x+1,10),fill=A4(INK)) for x in(20,25)]; d.line((16,5,16,8),fill=A4("#ffffff"))
    d.ellipse((0,8,46,20),fill=A4("#b9b4d6"),outline=A4(INK)); d.ellipse((3,9,43,15),fill=A4("#e6e4f4")); d.chord((8,12,38,21),0,180,fill=A4("#7a6fb0"),outline=A4(INK))
    return o
def blank(w,h,f,*a): o=Image.new("RGBA",(w,h),(0,0,0,0)); f(o,*a); return o
WHALE=flip(blank(50,30,whale,3,5)); BALLOON=blank(34,50,balloon,16,16); BIRDS=[bird(1),bird(0)]; UFO=saucer(); CHUTE=parachute(); CRYSTAL=crystal()
def cloudy(k): s=puff(40); return s.resize((max(2,round(s.width*k)),max(2,round(s.height*k*1.25))),N)
# ---- one frame of one place
class Shot:
    def __init__(s,top): s.top=round(top); s.im=WORLD.crop((0,s.top,PW,s.top+PH)); s.text=[]; s.coins=[]
    def put(s,i,x,y):
        x,y=round(x),round(y)-s.top; sx,sy=max(0,-x),max(0,-y)
        if sx<i.width and sy<i.height and x<PW and y<PH: s.im.alpha_composite(i,(max(0,x),max(0,y)),(sx,sy))
    def me(s,p,x,y): s.put(p,x-16,y-33)
    def mid(s,p,x,y): s.put(p,x-p.width/2,y-p.height/2)
    def dot(s,x,y,c,a=255,w=1): s.put(Image.new("RGBA",(w,w),A4(c,a)),x,y)
    def step(s,n,kind="laid",dy=0,cloud=1.,label=True,white=0):
        i=KIND(n); p={"laid":LAID,"next":NEXT,"iced":ICED}[kind][i]; x=XS[n-1]-p.width/2; y=BASE(n)+2-LAID[i].height+dy
        if n<30:
            c=puff(STONES[i][1]) if n<19 else dust(STONES[i][1])
            if kind=="next" or cloud<1: c.putalpha(c.getchannel("A").point(lambda v:round(v*min(cloud,.5 if kind=="next" else 1))))
            s.put(c,x-7,y+LAID[i].height-(5 if n<19 else 3)-dy*.5)
        s.put(light(p,white) if white else p,x,y)
        if label: s.text.append((str(n),XS[n-1],y+LAID[i].height/2-s.top,kind=="next"))
    def end(s,title):
        o=s.im.resize((PW*K,PH*K),N); d=ImageDraw.Draw(o)
        for t,x,y,g in s.text: d.text((x*K,y*K-1),t,"#4A3D6B" if g else INK,J(14),anchor="mm")
        for n,x,y in s.coins: o.alpha_composite(COIN,(round(x*K),round((y-s.top)*K))); d.text((round(x*K)+27,round((y-s.top)*K)+12),f"+{n}","#ffce51",J(28),anchor="lm",stroke_width=2,stroke_fill=INK)
        d.rounded_rectangle((8,8,20+d.textlength(title,SG(15)),31),9,fill=INK); d.text((14,19),title,"#F9FAFF",SG(15),anchor="lm"); return o.convert("RGB")
def camtop(n): return BASE(n)-FOOT
def land(s,f,x,y,c,wide=1.):
    """dust that leaves the stone on both sides"""
    if 0<=f<9:
        for i in range(12): k=(i%6+1)/6; d=1 if i%2 else -1; s.dot(x+d*(6+f*2.1*k*wide),y-1-abs(np.sin(f*.35))*4*k+(i%3),c,round(255*(1-f/9)),2 if f<5 and i%3==0 else 1)
# ---- jumps
def jump(f,n,name,look,style,pay=None):
    go=14; air=dict(hop=9,flip=15,glide=26,spin=15,float=34,moon=26)[style]; t=lin(f,go,go+air); at=go+air; (x0,y0),(x1,y1)=feet(n),feet(n+1); cam=camtop(n)+(camtop(n+1)-camtop(n))*ease(lin(f,go+air*.35,at+5))
    if style=="moon": cam-=16*ease(lin(f,go,at))
    s=Shot(cam); down=f-at; sink=(0,3,2,1,0)[min(4,down)] if down>=0 else 0; low=(1,2,3,3)[min(3,max(0,f-(go-4)))] if go-4<=f<go else 0; deep={"flip":4,"float":1}.get(style,2)
    for m in(n-2,n-1): s.step(m) if m>0 else None
    s.step(n,dy=low if style!="flip" else low*1.6)
    for m in(n+3,n+2): s.step(m,"next",cloud=.6) if m<=30 else None
    s.step(n+1,"next" if f<6 else "laid",dy=sink,white=.8 if f in(6,7) else .35 if f==8 else 0)
    if 6<=f<11: [s.dot(XS[n]+np.cos(a)*(16+(f-6)*2.4),y1+6+np.sin(a)*(7+(f-6)*1.6),"#fff2b8",255-(f-6)*40) for a in np.linspace(0,6.28,11)]
    h=dict(hop=17,flip=30,glide=22,spin=26,float=30,moon=44)[style]; u=t; x=x0+(x1-x0)*(u if style!="glide" else ease(u)); y=y0+(y1-y0)*u-h*4*u*(1-u); p=look
    if style=="glide": y=y0+(y1-y0)*(1-(1-u)**2)-h*np.sin(np.pi*min(1,u))*.9
    if f<go: p=crouch(look,min(deep,low)) if low else look; y=y0+(low if style!="flip" else low*1.6)
    elif down<0:
        if style=="hop": p=stretch(look) if t<.35 else tuck(look) if t<.75 else look
        if style=="flip":
            p=None; [s.dot(x0+dx,y0+6+t*14+abs(dx)*.2,"#ffffff",round(230*(1-t))) for dx in(-14,-9,-4,4,9,14)] if t<.6 else None; s.mid(turned(tuck(look),int(t*8)%4 if .12<t<.88 else 0),x,y-15)
        if style=="glide":
            sw=round(2*np.sin(f*.5)); kx,ky=x,y-39; d=Image.new("RGBA",(41,20),(0,0,0,0)); q=ImageDraw.Draw(d); q.polygon([(0,13),(20,0),(40,13),(20,9)],fill=A4("#e0604c"),outline=A4(INK)); q.polygon([(20,1),(39,12),(20,9)],fill=A4("#ffce51")); q.line((20,1,20,9),fill=A4(INK)); s.put(d,kx-20+sw,ky)
            for sx in(-1,1): [s.dot(x+sx*9+sw*(1-i/11),ky+10+i,"#4a3a50") for i in range(12)]
            [s.dot(x-24-i*5-j,y-26+i*9,"#ffffff",150) for i in range(3) for j in range(9-i*2)]; p=tuck(look,2)
        if style=="spin":
            for i,c in enumerate(("#59f0b0","#7fd6ff","#c79bff","#ff9fd0")):
                v=t-(i+1)*.075
                if v>0: s.me(ghosted(look,c,150-i*32),x0+(x1-x0)*v,y0+(y1-y0)*v-h*4*v*(1-v))
            c=np.cos(t*np.pi*4); p=narrow(look if c>0 else flip(look),max(.3,abs(c)))
        if style in("float","moon"):
            [s.dot(x-(x1-x0)*.012*i+(i%3-1)*2,y+2+i*2,("#ffffff","#8fd6ff","#c9a6ff")[i%3],220-i*30,2 if i<2 else 1) for i in range(1,7)] if t<.55 else None; p=tuck(look,2)
            if style=="float": p=None; s.mid(turned(tuck(look,2),int(t*4+.5)%4),x,y-15)
    else: p=crouch(look,(3,3,2,1,0)[min(4,down)]); y=y1+sink
    if style=="moon" and down>=16: p=light(SUIT,max(0,1-(down-16)/6)); y=y1-(3 if down in(26,27,28,38,39,40) else 0)
    if p: s.me(p,x,y)
    if style=="flip" and down>=0 and down<8: s.put(cloudy(.5+down*.09),x1-(56*(.5+down*.09))/2,y1+7)
    land(s,down,x1,y1+9,"#fff3c8" if style in("hop","glide") else "#ffffff" if style=="flip" else "#8ff0c8" if style=="spin" else "#e6e0ff",2.2 if style=="moon" else 1)
    if style=="moon":
        for k,(bx,by,c) in enumerate(((22,46,"#ffce51"),(106,40,"#ff9fd0"),(64,26,"#8fd6ff"),(34,24,"#8ff0c8"),(98,70,"#ffce51"))):
            e=down-6-k*7
            if 0<=e<14: [s.dot(bx+np.cos(a)*e*1.5,s.top+by+np.sin(a)*e*1.5+e*e*.04,c if i%2 else "#ffffff",round(255*(1-e/14)),2 if e<6 else 1) for i,a in enumerate(np.linspace(0,6.28,15)[:-1])]
    if pay and down>=2: s.coins.append((pay,x1-(17 if pay<100 else 20),y1-40-min(8,(down-2)*1.4)))
    return s.end(name)
# ---- a missed day
def broken(s,n,f):
    """the stone gives way in four pieces"""
    i=KIND(n); p=LAID[i]; w=p.width//4+1
    for k in range(4):
        c=p.crop((k*w,0,min(p.width,(k+1)*w),p.height)); s.put(c,XS[n-1]-p.width/2+k*w+(k-1.5)*f*.7,BASE(n)+2-p.height+f*f*.42+(k%2)*f*.8)
def save(f,n,name,look,style):
    x,y0=feet(n); s=Shot(camtop(n)+13)
    for m in(n-2,n-1): s.step(m) if m>0 else None
    for m in(n+3,n+2,n+1): s.step(m,"next",cloud=.6)
    F0,ICE,LIFT,SET,OUT_=16,23,38,58,68; drop=26; shake=(-1,1)[f%2] if 7<=f<F0 else 0
    if f<F0: XS[n-1]+=shake; s.step(n); XS[n-1]-=shake
    elif f<F0+14 and f<LIFT: broken(s,n,f-F0)
    if f>=LIFT+4: s.step(n,"iced",cloud=lin(f,LIFT+4,LIFT+10),white=max(0,1-(f-LIFT-4)/6))
    fall=drop*lin(f,F0,ICE)**1.7; up=ease(lin(f,LIFT,SET-7)); over=9; y=y0+fall-(drop+over)*up+over*ease(lin(f,SET-7,SET))
    if style=="cloud": t=lin(f,LIFT,SET); y=y0+fall-drop*min(1,t*1.6)-30*4*t*(1-t) if f>=LIFT else y0+fall
    cx,cy=x,y-16
    exit_=lin(f,SET-2,LEN-6); come=ease(lin(f,ICE+2,LIFT)); carried=f<SET
    # who comes to help
    if style=="ufo":
        ux=x+60*(1-come)+90*exit_**2; uy=y0-78+10*(1-come)-70*exit_**2+round(1.5*np.sin(f*.4))
        if come>.95 and f<SET+2:
            b=Image.new("RGBA",(PW,PH),(0,0,0,0)); top=round(uy)+18-s.top; bot=round(max(y,y0))+3-s.top
            for yy in range(top,bot):
                w=7+(yy-top)*.24; al=(70 if (yy+f)%6<3 else 105); ImageDraw.Draw(b).line((ux-w,yy,ux+w,yy),fill=A4("#b8ffd0",al))
            s.im.alpha_composite(b)
        s.mid(UFO,ux,uy+10); [s.dot(ux-15+i*7.5,uy+15,("#ffce51","#ff6a5a","#7ae08a")[(i+f//3)%3],255,2) for i in range(5)]
    if style=="balloon":
        bx=x-70*(1-come)+80*exit_; by=(y if f<SET else y0)-33-58*1+0+18*(1-come)-60*exit_**1.5; s.put(BALLOON,bx-16,by)
        if carried and come>.9: [s.dot(bx+q,by+48+i,"#4a3a50") for q in(-4,4) for i in range(round(y-33-by-47))]
    if style=="whale":
        wx=x-95*(1-come)+110*exit_**1.4; wy=(y if carried else y0+16)+2+16*exit_; s.put(WHALE,wx-22,wy-7+round(np.sin(f*.3)))
        if SET-8<f<SET+12: [s.dot(wx+17+dx*(f%5)*.6,wy-6-j*2+abs(dx)*j*.35,"#d9f4ff",230,1) for j in range(1,9) for dx in((-1,0,1) if j>4 else (0,))]
    if style=="cloud" and f>=ICE+2:
        k=ease(lin(f,ICE+2,LIFT-4))*(1-ease(lin(f,SET-4,SET+14))); sq=(0,3,5,3,-3,-2,0)[f-LIFT+4] if LIFT-4<=f<=LIFT+2 else 0
        if k>.05: q=cloudy(k*1.15); q=q.resize((q.width+sq*3,max(2,q.height-sq)),N); s.put(q,x-q.width/2,y0+drop-3+sq); s.put(q,x-q.width/2-11,y0+drop+4+sq); s.put(q,x-q.width/2+11,y0+drop+5+sq)
    p=look
    if 7<=f<F0: p=look if f%4<2 else flip(look)
    if F0<=f<ICE: p=tuck(look)
    d2=f-OUT_; s_y=y
    if d2>=0: s_y=y0-(0,3,5,6,5,3,0,0,2,3,2,0)[min(11,d2)]
    if style=="cloud" and LIFT<f<SET-2: s.mid(turned(look,int(lin(f,LIFT,SET-2)*4+.5)%4),cx,cy); s.mid(CUBE.rotate(-90*(int(lin(f,LIFT,SET-2)*4+.5)%4),expand=True),cx,cy)
    else:
        s.me(p,x,s_y)
        if ICE<=f<OUT_: s.put(light(CUBE,.0),x-14,y-32) if f>ICE+1 else s.put(ghosted(Image.new("RGBA",(29,33),(255,255,255,255)),"#ffffff",210),x-14,y-32)
    if ICE<=f<ICE+9: e=f-ICE; [s.dot(cx+np.cos(a)*(16+e*2.2),cy+np.sin(a)*(18+e*2.2),"#ffffff" if i%2 else "#a8e6ff",255-e*26,2) for i,a in enumerate(np.linspace(0,6.28,13)[:-1])]
    if OUT_-4<=f<OUT_: [s.dot(cx-10+i*3+(i%2)*3,cy-12+i*4,"#2f6fa8",255,1) for i in range(7)]
    if 0<=d2<12:
        for i in range(16): a=i*2.4; v=1+(i%4)*.35; s.dot(x+np.cos(a)*(9+d2*v*1.6),y0-17+np.sin(a)*(9+d2*v)+d2*d2*.22,("#ffffff","#a8e6ff","#6fb8e4")[i%3],255-d2*18,3 if i%3==0 and d2<6 else 2)
    if style=="birds" and f>=ICE+2:
        for i,(dx,dy) in enumerate(((-15,-46),(0,-55),(15,-46))):
            bx=x+dx+(80+i*14)*(1-come)-110*exit_**1.3; by=(y if carried else y0)+dy-26*(1-come)-50*exit_; b=BIRDS[(f//2+i)%2]
            if carried and come>.9:
                hx_,hy_=x+dx*.75,y-32; m=int(max(1,hy_-by-8)); [s.dot(bx+(hx_-bx)*j/m,by+8+j,"#4a3a50") for j in range(m+1)]
            s.mid(flip(b),bx,by)
    return s.end(name)
def fall(f,n,to,name,look):
    """no freeze left: down to the last coins"""
    (x0,y0),(x1,y1)=feet(n),feet(to); F0,OPEN,DOWN=16,24,64; sh=(-1,1)[f%2] if 7<=f<F0 else 0
    t=lin(f,OPEN,DOWN); fy=y0+20*lin(f,F0,OPEN)**1.8; y=fy+(y1-fy)*(t*.75+.25*t*t); x=x0+(x1-x0)*ease(t)+9*np.sin(t*np.pi*3)*(1-t)
    if f>=DOWN: x,y=x1,y1
    s=Shot(camtop(n)-6+(camtop(to)-6-camtop(n)+6)*ease(lin(f,OPEN-2,DOWN)))
    for m in range(to-2,n+4):
        if m==n and f>=F0: continue
        if m==n: XS[n-1]+=sh; s.step(n); XS[n-1]-=sh
        else: s.step(m,"laid" if m<=to or (m<n and y<feet(m)[1]-4 and f<DOWN) else "next",cloud=1 if m<=n else .6,dy=(0,3,2,1,0)[min(4,f-DOWN)] if m==to and f>=DOWN else 0)
    if F0<=f<F0+14: broken(s,n,f-F0)
    if f>=F0+14 and n!=to: s.step(n,"next")
    if OPEN<=f<DOWN+10:
        k=min(1,(f-OPEN+1)/4); c=CHUTE; e=f-DOWN
        if k<1: c=CHUTE.resize((round(46*k),34),N)
        if e>=0: c=CHUTE.crop((0,0,46,21)).resize((46,max(3,21-e*2)),N)
        s.put(c,x-c.width/2,y-26-30-(0 if e<0 else -34-e*2)); 
    p=tuck(look) if F0<=f<DOWN else crouch(look,(3,3,2,1,0)[min(4,f-DOWN)]) if f>=DOWN else look if f%4<2 or f<7 else flip(look); s.me(p,x,y+((0,3,2,1,0)[min(4,f-DOWN)] if f>=DOWN else 0)); land(s,f-DOWN,x1,y1+9,"#ffffff")
    return s.end(name)
JUMPS=[lambda f:jump(f,4,"The valley: a hop",STAND,"hop",15),lambda f:jump(f,9,"The clouds: a somersault",STAND,"flip",30),lambda f:jump(f,13,"The islands: a glider",STAND,"glide",40),
 lambda f:jump(f,20,"Northern lights: a spin",STAND,"spin",50),lambda f:jump(f,26,"Space: a slow float",GLASS,"float"),lambda f:jump(f,29,"Day 30: the moon",GLASS,"moon",100)]
SAVES=[lambda f:save(f,4,"The valley: birds",STAND,"birds"),lambda f:save(f,10,"The clouds: a trampoline",STAND,"cloud"),lambda f:save(f,16,"The islands: the balloon",STAND,"balloon"),
 lambda f:save(f,20,"Northern lights: the whale",STAND,"whale"),lambda f:save(f,26,"Space: a visitor",GLASS,"ufo"),lambda f:fall(f,17,14,"No freeze: down to the coins",STAND)]
def sheet(kinds,name,look_at=()):
    G=10; size=(3*PW*K+4*G,2*PH*K+3*G); F=[]
    for f in range(LEN):
        o=Image.new("RGB",size,"#1f1a2e"); [o.paste(k(f),(G+i%3*(PW*K+G),G+i//3*(PH*K+G))) for i,k in enumerate(kinds)]; F.append(o)
    pal=Image.new("RGB",(size[0],size[1]*4)); [pal.paste(F[a],(0,i*size[1])) for i,a in enumerate((2,30,50,80))]; pal=pal.quantize(255,dither=0)
    Q=[o.quantize(palette=pal,dither=0) for o in F]; Q[0].save(H1/f"mockups/{name}.gif",save_all=True,append_images=Q[1:],duration=[MS]*(LEN-1)+[1200],loop=0,optimize=False)
    return F
if __name__=="__main__":
    k=6; [i.resize((i.width*k,i.height*k),N).save(OUT/f"{n}.png",optimize=True) for n,i in(("freeze",CRYSTAL),("cube",CUBE),("balloon",BALLOON),("whale",WHALE),("ufo",UFO),("bird-up",BIRDS[0]),("bird-down",BIRDS[1]),*((f"iced-{i+1}",ICED[i]) for i in range(1,6)))]
    a=sheet(JUMPS,"jumps"); b=sheet(SAVES,"missed-days")
    if len(sys.argv)>1: [[F[f].save(f"{sys.argv[1]}/{n}-{f:02d}.png") for f in range(0,LEN)] for n,F in(("j",a),("s",b))]
