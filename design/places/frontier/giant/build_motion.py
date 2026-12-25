# How he moves: he wakes and lifts the first three, he lifts you when you pass somebody, his old shell breaks when you move up. Run after build_scenes.py: python3 design/places/frontier/giant/build_motion.py
from build_scenes import *
KEY="#ff00ff"; fig=lambda n: (lambda im: im.resize((im.width//3,im.height//3),N))(Image.open(S.H0/f"art/person-{n}.png").convert("RGBA"))
ease=lambda t: t*t*(3-2*t)
def arm(cx,top,w,ramp,seed,flip,green,plants,bias):
    """One arm on its own, long enough to be raised."""
    h=S.H; S.size(h+24); a=np.asarray(hand(Image.new("RGB",(W,S.H),hx(KEY)),cx,top,w,ramp,seed,flip,green,plants,bias)); S.size(h); m=(a!=np.array(hx(KEY))).any(-1); return Image.fromarray(np.dstack([a,m*255]).astype("uint8"),"RGBA")
def put(im,layer,dy): im.paste(layer,(0,dy),layer)
def person(im,f,cx,feet): im.paste(f,(cx-f.width//2,feet-f.height),f)
def out(name,frames,size_):
    sheet=Image.new("RGB",(W*3,size_)); [sheet.paste(frames[i][0],(k*W,0)) for k,i in enumerate((0,len(frames)//2,-1))]; pal=sheet.quantize(255,method=Image.Quantize.MAXCOVERAGE,kmeans=6)
    fr=[f.quantize(palette=pal,dither=0).resize((W*3,size_*3),N) for f,_ in frames]; fr[0].save(S.H0/f"mockups/{name}.gif",save_all=True,append_images=fr[1:],duration=[t for _,t in frames],loop=0,disposal=1)
# ---- 1 · opening the scoreboard
def wake():
    S.size(186); base=forest(**GREEN); lit=beams(base,65,72,"#fff0b0"); eyes=("#fffbe0","#ffce51"); L=arm(21,136,32,M2,31,False,True,G,.6); R=arm(109,143,32,M3,47,True,True,G,.6); p1,p2,p3=fig("maja"),fig("luka"),fig("tine")
    def face(b,shut,up): im=shoulders(b.copy(),STONE,5,156,True,G); im=head_(im,65,102,56,60,STONE,21,eyes,0,True,24,G,up,M1,shut); tree(im,88,104); return im
    F=dict(shut=face(base,True,False),open=face(base,False,False),up=face(lit,False,True),blink=face(lit,True,False)); fr=[]
    def f(k,l,r,t,first=None,cr=None):
        im=F[k].copy(); [ (put(im,A_,d),person(im,p,cx,top+1+d)) if d is not None else None for A_,d,p,cx,top in((L,l,p2,21,136),(R,r,p3,109,143))]
        if first is not None: person(im,p1,65,103+first)
        if cr is not None: crown(im,65,36+cr)
        fr.append((S.end(im,"#10282a"),t))
    f("shut",None,None,900); f("open",None,None,350); lift=[round(62*(1-ease(i/8))) for i in range(9)]
    for d in lift: f("open",None,d,50)
    f("open",None,-2,60); f("open",None,0,160)
    for d in lift: f("open",d,0,50)
    f("open",-2,0,60); f("open",0,0,200)
    for d in(-100,-84,-60,-32,0): f("open",0,0,45,d)
    f("up",2,2,70,2); f("up",0,0,120,0)
    for c in(-14,-8,-3,0,-2,0): f("up",0,0,50,0,c)
    f("up",0,0,1800,0,0); f("blink",0,0,110,0,0); f("up",0,0,1600,0,0); out("wake",fr,186)
# ---- 2 · you pass somebody in the league
def passing():
    S.size(158); back=shoulders(forest(**BLUE),SILVER,5,122,False); L=arm(22,126,34,SILVER,31,False,False,G,0); R=arm(108,112,34,SILVER,47,True,False,G,0); you,her=fig("you"),fig("maja"); e=("#ffffff","#8fe9ff"); C={}
    def f(l,r,look,t,shut=False,hop=0):
        if(look,shut) not in C: C[look,shut]=head_(back.copy(),65,50,50,62,SILVER,21,e,look,False,26,shut=shut)
        im=C[look,shut].copy(); put(im,L,l); put(im,R,r); person(im,you,22,127+l-hop); person(im,her,108,113+r); fr.append((S.end(im,"#131d40"),t))
    fr=[]; f(0,0,2,900); f(0,0,2,120,True); f(0,0,2,400); f(0,0,0,200); f(0,0,-2,300); f(1,0,-2,90)
    for i in range(1,13): k=ease(i/12); f(round(-14*k),round(14*k),-2,60)
    f(-15,15,-2,80); f(-14,14,-2,180)
    for h in(3,6,8,8,6,3,0,2,4,4,2,0): f(-14,14,-2,55,hop=h)
    f(-14,14,-2,700); f(-14,14,-2,120,True); f(-14,14,-2,1500); out("pass",fr,158)
# ---- 3 · you move up a league: he shakes, the silver cracks, the shell falls off and the gold is underneath
def promoted():
    S.size(158); you=fig("you"); rnd=np.random.default_rng(11)
    def giant(base,ramp,e,shut,up=True): return head_(shoulders(base.copy(),ramp,5,144,False),65,96,56,60,ramp,21,e,0,False,24,G,up,None,shut)
    E1,E2=("#ffffff","#8fe9ff"),("#ffffff","#ff8a4a"); bg1,bg2=beams(forest(**BLUE),65,66,"#f4fbff",.07),beams(forest(**AMBER),65,66,"#fff0c0")
    m=(np.asarray(giant(Image.new("RGB",(W,S.H),hx(KEY)),SILVER,E1,True))!=np.array(hx(KEY))).any(-1); old={k:giant(bg1,SILVER,E1,k) for k in(False,True)}; new={k:giant(bg2,GOLDS,E2,k) for k in(False,True)}
    # the shell: shards of stone, each with its own moment, push and weight
    ys,xs=np.where(m); q=[]
    for k in rnd.permutation(len(xs)):                                              # evenly spread, so that no shard is only edge
        if all((xs[k]-a)**2+(ys[k]-b)**2>=49 for a,b in q): q.append((xs[k],ys[k]))
    px,py=np.array(q).T; n=len(q); D=np.sqrt((S.X[...,None]-px)**2+(S.Y[...,None]-py)**2); o=np.argsort(D,-1); own=o[...,0]
    edge=m&((own!=shift(own,1,0))|(own!=shift(own,0,1))); lit=shift(edge,1,1)&m&~edge; far=np.sqrt((S.X-65)**2+(S.Y-112)**2)*(1+.25*np.sin(S.X*.7)*np.cos(S.Y*.5)); shell=np.asarray(old[True]).copy(); shell[edge]=hx(INK); shell[lit]=np.minimum(255,shell[lit].astype(int)+34)
    when=np.sqrt((px-65.)**2+(py-108.)**2)/7.5+rnd.uniform(0,4,n); vx=(px-65)*.045+rnd.uniform(-.7,.7,n); vy=rnd.uniform(-2.6,-.6,n); fr=[]; dust=[]
    def show(im,t,c): fr.append((S.end(im,c),t))
    def puffs(im,c):
        d=ImageDraw.Draw(im)
        for q in dust: q[0]+=q[2]; q[1]+=q[3]; q[3]+=.35; d.rectangle((round(q[0]),round(q[1]),round(q[0])+q[4],round(q[1])+q[4]),fill=hx(c[q[5]]))
        dust[:]=[q for q in dust if q[1]<S.H]
    def crumbs(k,y0=98,y1=140):
        for _ in range(k): dust.append([rnd.uniform(38,92),rnd.uniform(y0,y1),rnd.uniform(-.8,.8),rnd.uniform(-.6,.4),int(rnd.integers(0,2)),int(rnd.integers(0,3))])
    grey=(SILVER[2],SILVER[3],SILVER[4])
    def before(dx,reach,shut,t,hop=0,glow_=0):
        a=np.asarray(bg1).copy(); g=np.asarray(old[shut]).copy(); c=edge&(far<reach); g[c]=hx("#ffe07a") if glow_ else hx(INK)
        
        M=shift(m,dx,0); G_=np.roll(g,dx,1); a[M]=G_[M]; im=Image.fromarray(a); puffs(im,grey); person(im,you,65+dx,97-hop); show(im,t,"#131d40")
    before(0,0,False,1000); before(0,0,True,160)
    for i in range(12): crumbs(1); before((1,-1)[i%2],0 if i<4 else (i-3)*4,True,55)
    before(0,34,True,320)
    for i in range(16): crumbs(3); before((2,-2,1,-1)[i%4],34+i*5,True,45,0,i>6)
    before(0,200,True,240,0,1)
    # it breaks
    hop=lambda f: max(0,round(16*np.sin(min(1,f/15)*np.pi)))
    for f in range(34):
        k=np.sqrt((S.X-65)**2+(S.Y-100)**2)/5.2; turned=(k+S.DITH*3)<f*1.25; a=np.where(turned[...,None],np.asarray(bg2),np.asarray(bg1)); a[m]=np.asarray(new[True])[m]; a=a.copy()
        if f<4: a[m]=(a[m]*(.35+.16*f)+np.array(hx("#fff6c8"))*(.65-.16*f)).astype("uint8")
        for j in range(n):
            t=max(0.,f-when[j]); dx,dy=round(vx[j]*t),round(vy[j]*t+.26*t*t) if t else 0
            if t==0 and f%2: dx=1
            ys_,xs_=np.where(m&(own==j)); Y_,X_=ys_+dy,xs_+dx; ok=(Y_>=0)&(Y_<S.H)&(X_>=0)&(X_<W); a[Y_[ok],X_[ok]]=shell[ys_[ok],xs_[ok]]
        if f<14: crumbs(4,90,150)
        im=Image.fromarray(a.astype("uint8")); puffs(im,grey); person(im,you,65,97-hop(f)); show(im,48,"#2a1626" if f>10 else "#131d40")
    def after(shut,t,h=0,shine=None):
        a=np.asarray(new[shut]).copy()
        if shine is not None: b=m&(np.abs(S.X+S.Y*.6-shine)<5)&(S.DITH<.8); a[b]=np.minimum(255,a[b].astype(int)+70)
        im=Image.fromarray(a.astype("uint8")); puffs(im,grey); person(im,you,65,97-h); show(im,t,"#2a1626")
    after(True,350); after(False,300)
    for q in range(70,240,14): after(False,45,0,q)
    for h in(3,7,10,11,10,7,3,0,3,5,5,3,0): after(False,55,h)
    after(False,2200); out("promoted",fr,158)
wake(); passing(); promoted()
