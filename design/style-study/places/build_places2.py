# Second round: Frontier podium, talking shopkeeper, and the places behind other screens.
from build_places import *
def fade(im,y0,c,n=4):
    for i,y in enumerate(range(y0,im.height)):
        for x in range(im.width):
            if i>=n or (x+y)%2==0: im.putpixel((x,y),hx(c))
# ---- the shopkeeper: the game's own character grid with new hair, moustache, shirt and apron
def keeper():
    B=spr("assets/cosmetics/char-default.png",16); im=Image.new("RGBA",(27,29),(0,0,0,0)); im.paste(B,(3,3),B); p=im.load()
    sw={(241,181,51):"#2f9aa0",(152,105,29):"#1f6470",(236,223,205):"#7fdcd4",(46,41,54):"#c9c0cf",(255,183,138):"#e8aa7c",(190,129,96):"#b9784f",(145,82,57):"#c97f5c",
        (50,50,94):"#f3ead9",(25,25,51):"#c2453b",(82,142,79):"#f3ead9",(253,253,253):"#ffffff",(244,237,225):"#ffce51",(193,159,104):"#c2453b",(150,116,63):"#8a3440"}
    for y in range(29):
        for x in range(27):
            c=p[x,y]
            if c[3] and c[:3] in sw: p[x,y]=hx(sw[c[:3]])+(255,)
    d=ImageDraw.Draw(im); I=hx("#211416")+(255,)
    # moustache
    d.line((10,17,16,17),fill=hx("#e9e3ea")); d.line((9,18,11,18),fill=hx("#e9e3ea")); d.line((15,18,17,18),fill=hx("#e9e3ea")); d.line((12,18,14,18),fill=hx("#8a3440"))
    # a merchant's feather
    for i,(x,y) in enumerate(((19,5),(20,4),(21,3),(21,2),(22,1))): d.rectangle((x-1,y,x+2,y+1),fill=I)
    for i,(x,y) in enumerate(((19,5),(20,4),(21,3),(21,2),(22,1))): d.point((x,y),fill=hx("#ffce51")); d.point((x+1,y),fill=hx("#e8604c"))
    im.crop((0,0,27,25)).resize((27*8,25*8),N).save(O+"keeper.png")
keeper()
def bubble(name,w,h,tail):
    im=Image.new("RGBA",(w+3,h),(0,0,0,0)); d=ImageDraw.Draw(im); I=hx(INK)+(255,); C=hx("#fff4cf")+(255,)
    d.rectangle((2,0,w-3,h-1),fill=I); d.rectangle((0,2,w-1,h-3),fill=I); d.rectangle((1,1,w-2,h-2),fill=I)
    d.rectangle((2,1,w-3,h-2),fill=C); d.rectangle((1,2,w-2,h-3),fill=C); d.line((2,h-2,w-3,h-2),fill=hx("#e3c896"))
    d.polygon([(w-1,tail-2),(w+2,tail+1),(w-1,tail+2)],fill=I); d.point((w-1,tail),fill=C); d.point((w-1,tail+1),fill=C); d.point((w,tail),fill=C)
    im.resize((im.width*8,h*8),N).save(O+name+".png"); print(name,im.width*4,h*4)
bubble("bubble",37,17,8)
# ---- market stall with a counter and a keeper behind it (4 pt)
def stall2():
    W,H=98,136; im=Image.open(O+"stall.png").convert("RGB").resize((98,134),N); s=Image.new("RGB",(W,H),hx("#d9a066")); s.paste(im,(0,0)); im=s; d=ImageDraw.Draw(im); r=np.random.default_rng(4)
    planks(im,(6,50,91,122),"#7f4b3a","#663a34","#8f5842",9,vert=True,seed=3); d=ImageDraw.Draw(im)
    for x in(5,91): d.line((x,46,x,122),fill=hx(INK))
    for x in(17,38,59,80): d.line((x,49,x,51),fill=hx("#e8eefb")); d.point((x+1,51),fill=hx("#e8eefb"))
    d.rectangle((6,74,91,75),fill=hx("#5a3232"))
    for y in range(119,H,4):
        for x in range(-3+(y//4%2)*4,W,9): d.rectangle((x,y,x+7,y+2),fill=hx(["#c98f5c","#b97f52","#d3995f"][int(r.integers(0,3))])); d.line((x,y,x+7,y),fill=hx("#ecc084"))
    # mirror
    d.rectangle((9,80,38,119),fill=hx(INK)); d.rectangle((10,81,37,118),fill=hx("#d9a066")); d.rectangle((12,83,35,118),fill=hx("#9c6640")); d.rectangle((13,84,34,118),fill=hx("#a9dce0")); d.line((10,81,37,81),fill=hx("#ffe0a0"))
    for y in range(84,119):
        for x in range(13,35):
            if (x+y)%22<4 or (x+y)%22==6: im.putpixel((x,y),hx("#cdeff0"))
    d=ImageDraw.Draw(im); d.rectangle((8,119,39,122),fill=hx("#a86c40")); d.line((8,119,39,119),fill=hx("#e8b47a")); d.line((8,123,39,123),fill=hx(INK)); ell(im,24,121,11,1,"#7a4a30"); d=ImageDraw.Draw(im)
    d.rectangle((91,46,97,124),fill=hx(INK)); d.rectangle((92,45,96,124),fill=hx("#b57a48")); d.line((92,45,92,124),fill=hx("#e8b47a")); d.line((96,45,96,124),fill=hx("#7a4a30")); d.rectangle((97,45,97,102),fill=hx("#d9a066"))
    for x in(1,): d.rectangle((0,46,6,124),fill=hx(INK)); d.rectangle((1,45,5,124),fill=hx("#b57a48")); d.line((1,45,1,124),fill=hx("#e8b47a")); d.line((5,45,5,124),fill=hx("#7a4a30"))
    # counter
    d.rectangle((43,103,97,126),fill=hx(INK)); planks(im,(44,107,97,125),"#2f7f86","#235f6a","#3f9a9c",6,vert=True,seed=9); d=ImageDraw.Draw(im)
    d.rectangle((42,103,97,106),fill=hx("#d9a066")); d.line((42,103,97,103),fill=hx("#fff0c2")); d.line((43,107,97,107),fill=hx("#1b4652"))
    # coin box and folded cloth on the counter
    d.rectangle((46,98,54,102),fill=hx(INK)); d.rectangle((47,99,53,102),fill=hx("#b5483f")); d.line((47,99,53,99),fill=hx("#e07a5a")); d.rectangle((49,98,51,98),fill=hx("#ffce51"))
    fade(im,132,"#123238"); save(im,"stall-keeper",8)
stall2()
# ---- Frontier: podium at the summit (4 pt, whole phone 98 x 212)
def summit():
    W,H=98,212; im=sky(W,H,[(0,"#1c2440"),(.18,"#36406b"),(.34,"#7a6a92"),(.46,"#d99a8f"),(.56,"#f5c79a"),(1,"#f5c79a")]); r=np.random.default_rng(2); d=ImageDraw.Draw(im)
    for i in range(22): x,y=(int(r.integers(0,W)),int(r.integers(1,12))) if i<9 else (int(r.integers(44,W)),int(r.integers(50,62))); d.point((x,y),fill=hx("#8f9ac8"))
    hills(im,ridge(W,92,34,41,.6),"#8a7396","#c79aa0"); hills(im,ridge(W,102,26,43,.6),"#665a84"); d=ImageDraw.Draw(im)
    for x,y,w in((-5,84,18),(82,78,22),(76,97,30)): d.rectangle((x,y,x+w,y+1),fill=hx("#efe2ea")); d.rectangle((x+3,y-1,x+w-6,y),fill=hx("#fff6f4")); d.line((x-2,y+2,x+w-4,y+2),fill=hx("#b9a5c0"))
    q=np.random.default_rng(8); px=im.load(); lj=ridge(H,0,9,78,.8); rj=ridge(H,0,9,79,.8); rl=ridge(H,0,20,77,.6); s2=ridge(H,0,18,80,.7); s3=ridge(H,0,18,81,.7)
    # mountain body below the podium
    for y in range(96,H):
        hw=42+(y-96)*.95; xl=round(49-hw+lj[y]); xr=round(49+hw+rj[y]); c=49+rl[y]
        for x in range(max(0,xl),min(W,xr+1)):
            u=x-c; tone=(1 if x<c-22+s2[y] else 0) if u<0 else (2 if x<c+20+s3[y] else 3)
            t=min(1,max(0,(y-112)/18)); base=["#6a7ba3","#5b6b95","#46547c","#3a466c"][tone]; dark=["#2b3559","#283153","#232b4b","#202745"][tone]
            tt=t if (x+y)%2 or t>=1 else max(0,t-.12); px[x,y]=mix(hx(base),hx(dark),round(tt*5)/5)
            if x in(xl,xr): px[x,y]=hx("#232b4b")
    d=ImageDraw.Draw(im)
    # three rock steps: second, first, third
    def step(x0,x1,top,seed,trim):
        q=np.random.default_rng(seed); m=(x0+x1)//2
        for x in range(x0,x1+1):
            e=int(q.integers(0,2)); snow=int(3+q.integers(0,3)+(x%5==0)*2)
            for y in range(top,122-(0 if x0<x<x1 else 2)):
                lit=x<m-4+((y*7)%5); c=("#7d8fb5" if x<x0+7 else "#6a7ba3") if lit else ("#53628a" if x<x1-6 else "#465379")
                if y>114 and (x+y)%2==0: c="#46547c"
                if y-top<snow: c="#f4f8ff" if lit else "#c9d8ee"
                if x in(x0,x1): c="#2a3358"
                px[x,y]=hx(c)
        d.line((x0,top,x1,top),fill=hx(trim)); d.line((x0-1,top-1,x1+1,top-1),fill=hx(trim)); d.line((x0-1,top+1,x0-1,top+2),fill=hx("#2a3358"))
        for _ in range(9):
            x,y=int(q.integers(x0+3,x1-5)),int(q.integers(top+8,118)); cc=px[x,y]; d.line((x,y,x+int(q.integers(1,4)),y),fill=mix(cc,(20,24,50),.25))
    step(3,33,91,3,"#c6deff"); step(65,95,97,4,"#ffa579"); step(33,65,81,5,"#ffce51")
    for cx,y in((18,90),(49,80),(80,96)): d.line((cx-8,y,cx+8,y),fill=hx("#8c97b8"))
    save(im,"summit",8)
summit()
# ---- inside your tent (4 pt, 98 x 104)
def tent():
    W,H=98,106; im=Image.new("RGB",(W,H),hx("#2c5878")); d=ImageDraw.Draw(im); cx=49
    # back wall, sloping sides
    for y in range(0,86):
        w=8+y*.62
        for x in range(W):
            u=abs(x-cx)
            if u<w: c="#4f93ba" if x<cx else "#4486ad"; c=c if (x-cx)%16 else "#3f7fa6"
            else: k=int((u-w)//11); c=(["#3a759b","#336b90"] if x<cx else ["#2f6187","#295777"])[k%2]
            if abs(u-w)<1: c="#1f4560"
            im.putpixel((x,y),hx(c))
    d=ImageDraw.Draw(im)
    # window flap showing the camp outside
    b=spr("backdrops/art/harvest.png",1).convert("RGB"); 
    # floor
    planks(im,(0,86,W,H),"#6b3a30","#4a2a30","#8a4d33",6,seed=5); d=ImageDraw.Draw(im); d.line((0,86,W,86),fill=hx(INK))
    # pole and lantern
    d.line((49,0,49,42),fill=hx("#1f4560"))
    d.rectangle((45,42,53,51),fill=hx(INK)); d.rectangle((46,44,52,50),fill=hx("#ffce51")); d.rectangle((48,45,50,49),fill=hx("#fff3b8")); d.rectangle((47,42,51,42),fill=hx("#d99a58"))
    im=glow(im,49,50,58,46,"#ffc45a",(.09,.11,.13)); d=ImageDraw.Draw(im)
    # clothes rail, left
    d.line((4,56,4,91),fill=hx(INK)); 
    for x in(5,34): d.rectangle((x-1,52,x+1,92),fill=hx("#8f5a36")); d.line((x-1,52,x-1,92),fill=hx("#d99a58")); d.line((x+2,52,x+2,92),fill=hx(INK))
    d.rectangle((2,54,37,55),fill=hx("#d99a58")); d.line((2,56,37,56),fill=hx(INK))
    for x in(13,27): d.line((x,56,x,58),fill=hx("#e8eefb"))
    # chest, right
    d.rectangle((66,74,95,94),fill=hx(INK)); d.rectangle((67,75,94,81),fill=hx("#a86c40")); d.line((67,75,94,75),fill=hx("#dba066")); planks(im,(67,83,94,93),"#8a5636","#6b3f30","#9c6640",5,seed=6); d=ImageDraw.Draw(im)
    for x in(70,89): d.rectangle((x,75,x+2,93),fill=hx("#ffce51")); d.line((x+2,75,x+2,93),fill=hx("#b9852c"))
    d.rectangle((79,80,82,85),fill=hx("#ffce51")); d.rectangle((80,82,81,83),fill=hx(INK))
    # rug
    ell(im,50,98,26,5,"#3b2130"); ell(im,50,97,25,5,"#9c3f45"); ell(im,50,97,21,3,"#c95a4c"); ell(im,50,97,10,2,"#4a2230")
    fade(im,102,"#33202e"); save(im,"tent",8)
tent()
# ---- trophy cabinet (4 pt, 98 x 72): 12 places
def cabinet():
    W,H=98,112; im=Image.new("RGB",(W,H),hx("#5a302e")); planks(im,(0,0,W,H),"#5a302e","#4a2a30","#6b3a30",9,vert=True,seed=2); a=np.asarray(im).astype(float); a[:36]*=.72; im=Image.fromarray(a.astype("uint8")); d=ImageDraw.Draw(im); y0=40
    d.rectangle((1,y0-3,96,y0+67),fill=hx(INK)); d.rectangle((2,y0-2,95,y0+66),fill=hx("#a86c40")); d.line((2,y0-2,95,y0-2),fill=hx("#dba066")); d.rectangle((5,y0+1,92,y0+63),fill=hx("#3b2130"))
    for i in range(3):
        yy=y0+1+i*21
        for y in range(yy,yy+18): d.line((5,y,92,y),fill=mix(hx("#2e1a2b"),hx("#5a3440"),(y-yy)//3*3/18))
        d.rectangle((5,yy+18,92,yy+20),fill=hx("#8f5a36")); d.line((5,yy+18,92,yy+18),fill=hx("#d99a58")); d.line((5,yy+20,92,yy+20),fill=hx("#4a2a30"))
        for x in(27,49,71): d.line((x,yy,x,yy+17),fill=hx("#4a2a30"))
        for k in range(4): ell(im,16+k*22,yy+17,6,0,"#241320"); d=ImageDraw.Draw(im)
    fade(im,108,"#33202e"); save(im,"cabinet",8)
    for n,f in(("lock-pack","assets/cosmetics/pack-bedroll.png"),("lock-veteran","m10-1/art/expedition.png"),("lock-hat","assets/cosmetics/hat-ranger-hat.png"),("lock-xp","assets/goals/icon-xp.png")):
        s=spr(f,12); a=np.asarray(s).copy(); m=a[...,3]>0; a[m]=(*hx("#6b4a58"),255); e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1)); a[e]=(*hx("#4d3142"),255); s=Image.fromarray(a); print(n,s.size,s.getbbox()); s.resize((s.width*8,s.height*8),N).save(O+n+".png")
cabinet()
# ---- the unicorn's meadow (5 pt, 78 x 84)
def meadow():
    W,H=78,84; im=sky(W,H,[(0,"#2c5f78"),(.3,"#5fb0a8"),(.55,"#ffe0b0"),(1,"#ffe0b0")]); d=ImageDraw.Draw(im); r=np.random.default_rng(6)
    ell(im,60,36,8,8,"#fff0c8"); ell(im,60,36,6,6,"#fffbe8"); d=ImageDraw.Draw(im)
    for x,y,w in((6,28,14),(34,24,18),(-4,38,12)): d.rectangle((x,y,x+w,y+1),fill=hx("#fff6e6")); d.rectangle((x+3,y-1,x+w-5,y),fill=hx("#ffffff"))
    # a soft rainbow
    for i,c in enumerate(("#f08a7a","#f7b267","#ffe28a","#8fd8a0","#7fb8e8","#b79af0")):
        for y in range(H):
            for x in range(W):
                q=((x-26)**2+(y-60)**2)**.5
                if 33-i<=q<34-i and y<60: im.putpixel((x,y),mix(im.getpixel((x,y)),hx(c),.62))
    d=ImageDraw.Draw(im)
    hills(im,ridge(W,50,12,5),"#6fa98f","#a8d3a8"); hills(im,ridge(W,56,8,8),"#4f8f6f","#8cc06a"); d=ImageDraw.Draw(im)
    # stable
    d.rectangle((55,42,76,64),fill=hx(INK)); planks(im,(56,43,75,64),"#b5483f","#8a3440","#cf6250",4,vert=True,seed=2); d=ImageDraw.Draw(im); d.rectangle((60,49,71,64),fill=hx("#3b2130")); d.rectangle((60,48,71,49),fill=hx("#fff0c2"))
    for i in range(9): d.line((52+i,42-i,79-i,42-i),fill=hx("#5b4a72")); d.point((52+i,42-i),fill=hx("#9b8abf"))
    d.rectangle((62,58,69,64),fill=hx("#ffce51")); d.line((62,58,69,58),fill=hx("#fff0a8")); d.line((63,61,68,61),fill=hx("#c99a3a"))
    hills(im,ridge(W,64,3,11),"#4a9a5a","#a8dc78"); hills(im,ridge(W,72,3,12),"#357a4c"); hills(im,ridge(W,78,2,13),"#275c42"); d=ImageDraw.Draw(im)
    # fence
    for x in range(1,54,10): d.rectangle((x,55,x+2,67),fill=hx("#fff0d8")); d.line((x+2,56,x+2,67),fill=hx("#c9ab8a"))
    for y in(58,62): d.line((0,y,53,y),fill=hx("#fff0d8")); d.line((0,y+1,53,y+1),fill=hx("#c9ab8a"))
    for _ in range(90): x,y=int(r.integers(0,W)),int(r.integers(66,81)); d.line((x,y,x,y-int(r.integers(0,2))),fill=hx(["#8cc06a","#a8dc78","#2f6d48"][int(r.integers(0,3))]))
    for _ in range(16): x,y=int(r.integers(0,W)),int(r.integers(66,79)); d.point((x,y),fill=hx(["#ffce51","#ffffff","#f58a8a","#bca8ff"][int(r.integers(0,4))]))
    ell(im,37,77,12,2,"#1f4d3a"); fade(im,81,"#17352f",2); save(im,"meadow",10)
meadow()
# ---- the friends' fire and the cold fire
fire("friends-fire",True,((2,46,150),(84,126,151)),(14,37,97,119)); fire("cold-fire",False,((8,42,150),(90,122,151)),(37,))
def zone():
    r=np.random.default_rng(5); im=Image.new("RGBA",(64,40),(0,0,0,0)); m=np.zeros((10,16),bool)
    for y,(a,b) in enumerate(((5,11),(3,13),(2,14),(3,15),(1,15),(2,14),(2,13),(4,12),(5,9),(0,0))): m[y,a:b]=True
    M=np.repeat(np.repeat(m,4,0),4,1); e=M&~(np.roll(M,1,0)&np.roll(M,-1,0)&np.roll(M,1,1)&np.roll(M,-1,1)); a=np.zeros((40,64,4),"uint8"); a[M]=(*hx("#4d8fd6"),110); a[e]=(*hx("#9bc9ff"),255)
    for y in range(40):
        for x in range(64):
            if M[y,x] and not e[y,x] and r.random()<.035: a[y,x]=(255,255,255,255)
    Image.fromarray(a).resize((384,240),N).save(O+"zone.png")
zone()
# ---- Maja's camp
camp("camp-maja","bloom",30,"#4a4f86",("#4f6f5c","#8fb07a","#6a8f6a"),("#46614f","#3d5148","#35404a","#2f3040"),("#6a8f6a","#f58aa8","#35504a"),("#d9657a","#ffb3b0","#a8455f","#e88591"),"#2d1c30",.68,pet=False)
# ---- guild street (4 pt, 98 x 98)
def street():
    W,H=98,98; im=sky(W,H,[(0,"#4a2f5a"),(.3,"#a85a6a"),(.55,"#f2a670"),(1,"#f7d08a")]); d=ImageDraw.Draw(im)
    hills(im,ridge(W,52,14,21),"#8a4f62","#c9786a"); d=ImageDraw.Draw(im)
    T=[(0,"heron","#d9c7b0","#b59c88","#3a5f9a","#7fa6de",34),(25,"ember","#e0bf96","#b98f6c","#b5642a","#f0a04a",40),(49,"northgate","#cbbfc4","#a0929c","#9a3f3f","#dd7a68",31),(74,"mossgate","#d9cda8","#b0a27c","#3f7a50","#86c07a",41)]
    for x,n,wall,sh,roof,rl,top in T:
        w=23; d.rectangle((x-1,top+8,x+w+1,88),fill=hx(INK)); d.rectangle((x,top+8,x+w,88),fill=hx(wall)); d.rectangle((x+w-3,top+8,x+w,88),fill=hx(sh))
        for i in range(12):
            a=x-2+i; b=x+w+2-i; y=top+8-i; d.line((a,y,b,y),fill=hx(roof)); d.line((a,y,a+1,y),fill=hx(rl)); 
            if i%4==0: d.line((a+1,y,b-1,y),fill=mix(hx(roof),(0,0,0),.25))
        for q in(x,x+w): d.line((q,top+8,q,88),fill=hx("#7a4a34"))
        d.line((x,top+9,x+w,top+9),fill=hx("#7a4a34"))
        # door with light
        d.rectangle((x+7,73,x+16,88),fill=hx(INK)); d.rectangle((x+8,74,x+15,88),fill=hx("#6b3a30")); d.line((x+8,74,x+8,88),fill=hx("#a86c40")); d.point((x+14,81),fill=hx("#ffce51"))
        for wx in(x+2,x+18): d.rectangle((wx,76,wx+3,81),fill=hx(INK)); d.rectangle((wx+1,77,wx+2,80),fill=hx("#ffe08a"))
        e=spr(f"assets/guilds/emblem-{n}.png",12); im.paste(e,(x+4,51),e); d.line((x+3,50,x+20,50),fill=hx("#ffce51"))
    d.rectangle((0,88,W,H),fill=hx("#8a5a50")); r=np.random.default_rng(4); d.line((0,88,W,88),fill=hx(INK))
    for y in range(89,H,3):
        for x in range(-3+(y//3%2)*4,W,8): d.rectangle((x,y,x+6,y+1),fill=hx(["#9a6a5a","#8a5a50","#a87562"][int(r.integers(0,3))]))
    fade(im,94,"#2a1722"); save(im,"street",8)
street()
# ---- trials cave: the approved Hollow backdrop with a plinth (4 pt, 98 x 104)
def cave():
    W,H=98,112; b=spr("backdrops/art/hollow.png",1).convert("RGB"); im=Image.new("RGB",(W,H),b.getpixel((80,0))); im.paste(b.crop((31,0,31+W,100)),(0,12)); d=ImageDraw.Draw(im)
    a=np.asarray(im).copy(); a[:12]=a[12]; im=Image.fromarray(a); im=glow(im,49,66,30,30,"#ffe79a",(.10,.12,.14)); d=ImageDraw.Draw(im)
    for i,(w,y,h) in enumerate(((13,82,4),(10,86,10),(15,96,4))):
        d.rectangle((49-w-1,y-1,49+w+1,y+h),fill=hx(INK)); d.rectangle((49-w,y,49+w,y+h-1),fill=hx("#6f78a8")); d.line((49-w,y,49+w,y),fill=hx("#c6d0f0")); d.rectangle((49+w//2,y+1,49+w,y+h-1),fill=hx("#4d5488"))
    fade(im,107,"#0e1024"); save(im,"cave",8)
cave()
