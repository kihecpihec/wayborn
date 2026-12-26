# The second round: the week as a trail, in three places. Run: python3 design/places/goals/week/build_trail.py && node design/places/streaks/render_mockups.mjs ../goals/week/mockups
import sys; from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import build_mockups as M
from build_mockups import *
q=lambda c,a=255:hx(c)+(a,)
# ---- the pieces of a trail
def curve(pts,n=60):
    """a smooth line through the points, as (x, y, which stretch)"""
    p=[pts[0]]+list(pts)+[pts[-1]]; out=[]
    for i in range(1,len(p)-2):
        a,b,c,d=(np.array(v,float) for v in p[i-1:i+3])
        for t in np.linspace(0,1,n,endpoint=False): v=.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3); out.append((v[0],v[1],i-1))
    return out
def tent(im,x,y,ghost=False,n=12):
    """x, y is the middle of its foot, n its height"""
    d=ImageDraw.Draw(im)
    if ghost:
        for j in range(n):
            if j%3<2:
                for s in(-1,1): d.point((x+s*j,y-n+1+j),fill=q("#ffffff")); d.point((x+s*j,y-n+2+j),fill=q("#5d7f98"))
        for a in range(1-n,n):
            if a%3: d.point((x+a,y+1),fill=q("#ffffff"))
        return
    d.line((x-n,y+1,x+n,y+1),fill=q("#2c5540")); d.line((x-n+2,y+2,x+n-2,y+2),fill=q("#2c5540"))
    for j in range(n):
        d.line((x-j-1,y-n+1+j,x+j+1,y-n+1+j),fill=q("#17131f"))
        if j: d.line((x-j,y-n+1+j,x,y-n+1+j),fill=q("#6db0cf")); d.line((x,y-n+1+j,x+j,y-n+1+j),fill=q("#3f7f9f")); d.point((x-j,y-n+1+j),fill=q("#a8dbe8"))
    k=round(n*.58)
    for j in range(k): d.line((x-j//2-1,y-k+1+j,x+j//2+1,y-k+1+j),fill=q("#ffce51")); d.line((x-j//2,y-k+1+j,x+j//2,y-k+1+j),fill=q("#7a2f38" if j<k-3 else "#ff9d4d"))
    d.line((x-n,y,x+n,y),fill=q("#17131f")); t=y-n; d.line((x,t-5,x,t),fill=q("#17131f")); d.rectangle((x+1,t-5,x+5,t-3),fill=q("#ffce51")); d.point((x+5,t-4),fill=q("#e2574c")); d.point((x+6,t-5),fill=q("#ffce51"))
def tree(im,x,y,h,r):
    d=ImageDraw.Draw(im); d.line((x-3,y+1,x+3,y+1),fill=(20,40,36,150)); d.rectangle((x-1,y-2,x,y),fill=q("#5a3a34"))
    if r.random()<.65: pine(im,x,y-h,y-1,h*.36,"#2f6a4f","#5fa878",max(-x,int(r.integers(99))))
    else:
        k=h//3
        for a,b,s,c in((0,0,0,"#2f6a4f"),(-1,-1,1,"#4c9058"),(-2,-2,3,"#83bd66")):
            if k-s>0: d.ellipse((x-k+s+a,y-h//2-k+s+b,x+k-s+a-s//2,y-h//2+k-s+b-s//2),fill=q(c))
def rock(im,x,y): d=ImageDraw.Draw(im); d.rectangle((x-2,y-2,x+2,y),fill=q("#7f8a9c")); d.line((x-1,y-3,x+1,y-3),fill=q("#c3cfdc")); d.line((x-2,y,x+3,y),fill=q("#4b5468"))
def lake(im,cx,cy,rx,ry):
    ell(im,cx,cy+1,rx+2,ry+1,"#c9b27c"); ell(im,cx,cy,rx+1,ry,"#3a7fa8"); ell(im,cx,cy+1,rx-1,ry-1,"#57a6c9"); d=ImageDraw.Draw(im); r=np.random.default_rng(cx)
    for _ in range(rx): x,y=int(cx+(r.random()-.5)*rx*1.3),int(cy+(r.random()-.5)*ry*1.2); d.line((x,y,x+int(r.integers(1,5)),y),fill=q("#a9def0"))
def ground(im,y0,bands,seed):
    w,h=im.size
    for i,(c,rim) in enumerate(bands): hills(im,ridge(w,y0+(h-y0)*i/len(bands),5,seed+i),c,rim)
    r=np.random.default_rng(seed); d=ImageDraw.Draw(im)
    for _ in range(w*(h-y0)//26):
        x,y=int(r.integers(0,w)),int(r.integers(y0+3,h)); b=im.getpixel((x,y))[:3]
        if r.random()<.85: d.line((x,y,x,y-int(r.integers(1,3))),fill=mix(b,(235,255,150) if r.random()<.6 else (10,50,50),.22)+(255,))
        else: d.point((x,y),fill=q(["#ffe07a","#ffffff","#f79a9a"][int(r.integers(3))]))
def fog(im,pts,seed,r0=8,clear=()):
    """soft clouds over the part of the trail that is still ahead"""
    r=np.random.default_rng(seed); w,h=im.size; m=np.zeros((h,w)); yy,xx=np.mgrid[0:h,0:w]
    for x,y in pts:
        for _ in range(3):
            a,b,s=x+(r.random()-.5)*22,y+(r.random()-.5)*12,r0*(.6+.8*r.random()); m=np.maximum(m,1-np.sqrt(((xx-a)/(s*1.7))**2+((yy-b)/s)**2))
    for a,b,rx,ry in clear: m*=np.clip((np.sqrt(((xx-a)/rx)**2+((yy-b)/ry)**2)-1)*2.2,0,1)
    a=np.asarray(im.convert("RGB")).astype(float); check=(xx+yy)%2==0
    for t,c,o in((.07,"#cfe3ec",.38),(.24,"#dcebf1",.5),(.5,"#f4fafb",.6)): k=(m>t+.07)|((m>t)&check); a[k]=a[k]*(1-o)+np.array(hx(c))*o
    return Image.fromarray(a.round().astype("uint8")).convert("RGBA")
def trail(im,pts,camps,done,y0,seed,near=3.4,far=1.2,trees=60,tall=(9,15),lakes=(),keep=(),n=12,clear=()):
    """path, water, trees, camps and fog on the ground im. camps index into pts"""
    w,h=im.size; c=curve(pts); wide=lambda y:far+(near-far)*max(0,min(1,(y-y0)/(h-y0)))
    for l in lakes: lake(im,*l)
    d=ImageDraw.Draw(im)
    for k,col in((1.6,"#8a6a44"),(.5,"#d9b27c"),(-.6,"#f0d3a0")):
        for x,y,_ in c: s=wide(y)+k; d.ellipse((x-s,y-s*.62+(1 if k>1 else 0),x+s,y+s*.62+(1 if k>1 else 0)),fill=q(col)) if s>.3 else None
    r=np.random.default_rng(seed); spots=[]
    for _ in range(trees*9):
        if len(spots)>=trees: break
        x,y=int(r.integers(0,w)),int(r.integers(y0+2,h+6)); hh=int(tall[0]+(tall[1]-tall[0])*(y-y0)/(h-y0))
        if min((abs(x-a)*.8+abs(y-b)*(1.6 if b<y else 2.2) for a,b,_ in c[::4]))<hh*.62+3 or any(abs(x-a)<e and -hh<y-b<f for a,b,e,f in keep) or any(((x-a)/(rx+4))**2+((y-hh*.2-b)/(ry+5))**2<1 for a,b,rx,ry in lakes) or any(abs(x-a)<5 and abs(y-b)<4 for a,b,_ in spots): continue
        spots.append((x,y,hh))
    things=[(y,"t",x,hh) for x,y,hh in spots]
    for y,k,x,hh in sorted(things): tree(im,x,y,hh,r) if r.random()<.93 else rock(im,x,y)
    im2=im
    for i in range(done): x,y=pts[camps[i]]; im2=glow(im2.convert("RGB"),x,y-3,20,13,"#ffd98a",(.10,.12,.16)).convert("RGBA")
    for i in range(done): x,y=pts[camps[i]]; tent(im2,round(x),round(y)-1,n=n)
    ahead=[(x,y) for x,y,s in c if s>=(camps[done-1] if done else 0)][::9] if done<len(camps) else []
    if ahead: im2=fog(im2,ahead,seed,clear=[(pts[k][0],pts[k][1]-n*.6,n*1.9,n*1.5) for k in camps[:done]]+list(clear))
    for i in range(done,len(camps)): x,y=pts[camps[i]]; tent(im2,round(x),round(y)-1,True,n)
    return im2
GREEN=[("#4f8a4c","#8cc06a"),("#5f9d55","#9bcf72"),("#559450","#8cc06a"),("#4a8650","#7fb766"),("#3f7650","#6ea862"),("#356a4a","#5f9d58")]
# ---- D, the trail runs through the village meadow
END=167; G.board("board-short",END)
DPT=[(-8,97),(20,86),(50,92),(92,83),(113,58),(70,44),(24,36),(-6,30)]
def field(done):
    im=Image.new("RGBA",(130,107),(0,0,0,0)); ground(im,4,GREEN,31); return trail(im,DPT,[1,2,3,4,5],done,4,7,near=4,far=2.2,trees=44,tall=(10,17),lakes=((22,62,17,7),),keep=((72,86,18,12),(92,83,14,12),(112,92,14,12)),clear=((12,90,24,18),) if not done else ())
def field_png(n):
    im=field(n); a=np.asarray(im).copy(); top=ridge(130,6,4,12)
    for x in range(130): a[:max(0,top[x]),x,3]=0
    png(Image.fromarray(a),f"field-{n}")
for n in(0,3,4,5): field_png(n)
def plank(w,h):
    im=Image.new("RGBA",(w+2,h+8),(0,0,0,0)); d=ImageDraw.Draw(im)
    for x in(16,w-17): d.rectangle((x-1,0,x+1,7),fill=q("#17131f")); d.line((x,0,x,7),fill=q("#e9c9a4"))
    d.rectangle((2,8,w+1,h+7),fill=(40,18,22,120)); d.rectangle((0,6,w-1,h+5),fill=q("#17131f")); planks(im,(1,7,w-2,h+4),"#e9c58f","#d3a76e","#f3d6a6",9,seed=3); d=ImageDraw.Draw(im); d.line((1,7,w-2,7),fill=q("#ffe4b4")); d.line((1,h+4,w-2,h+4),fill=q("#b98a55"))
    for x in(4,w-5):
        for y in(10,h+1): d.point((x,y),fill=q("#7a4a30"))
    png(im,"plank")
plank(112,25)
# ---- E, the week as one wide map across the board
def widemap(done,w=112,h=78):
    im=Image.new("RGBA",(w+2,h+2),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((2,2,w+1,h+1),fill=(40,18,22,120)); d.rectangle((0,0,w-1,h-1),fill=q("#17131f")); d.rectangle((1,1,w-2,h-2),fill=q("#a86c40")); d.line((1,1,w-2,1),fill=q("#dba066")); d.line((1,1,1,h-2),fill=q("#dba066")); d.rectangle((3,3,w-4,h-4),fill=q("#54303a"))
    W2,H2=w-8,h-22; g=sky(W2,H2,[(0,"#4f9cc4"),(.16,"#8fcbdc"),(.3,"#ffe9bd"),(1,"#ffe9bd")],2).convert("RGBA"); e=ImageDraw.Draw(g)
    for x,y,s in((12,5,14),(66,3,17)): e.rectangle((x,y,x+s,y+1),fill=q("#ffffff")); e.rectangle((x+3,y-1,x+s-5,y),fill=q("#ffffff")); e.line((x-2,y+2,x+s-4,y+2),fill=q("#cfe6ee"))
    peaks(g,((22,7,15),(44,10,11),(90,5,18)),20); hills(g,ridge(W2,18,5,5),"#8fb8a6"); hills(g,ridge(W2,21,4,8),"#74a884")
    ground(g,24,GREEN,12); g=trail(g,[(-6,50),(13,49),(33,38),(55,49),(74,39),(91,30),(108,24)],[1,2,3,4,5],done,24,21,near=3,far=1.3,trees=40,tall=(7,13),lakes=((80,52,14,3),(10,33,9,3)),keep=((55,49,24,9),(33,38,12,8),(13,49,12,8)),n=10)
    im.paste(g,(4,4)); d=ImageDraw.Draw(im); d.rectangle((4,h-17,w-5,h-5),fill=q("#fbdcc6")); d.line((4,h-18,w-5,h-18),fill=q("#17131f")); png(im,f"wide-{done}")
def peaks(im,ps,base):
    d=ImageDraw.Draw(im)
    for x,y,s in ps:
        for j in range(base-y+6):
            w=j*s/(base-y+6)*1.1; d.line((x-w,y+j,x+w,y+j),fill=q("#8a93b8")); d.line((x+w*.1,y+j,x+w,y+j),fill=q("#6b7399"))
            if j<(base-y)*.45+(x%2): d.line((x-w,y+j,x+w*.35,y+j),fill=q("#ffffff")); d.line((x+w*.35,y+j,x+w,y+j),fill=q("#cfd8ec"))
widemap(3)
# ---- F, side by side: one tall view, from the meadow to the mountains
def tall(done,w=55,h=135):
    im=Image.new("RGBA",(w+2,h+2),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((2,2,w+1,h+1),fill=(40,18,22,120)); d.rectangle((0,0,w-1,h-1),fill=q("#17131f")); d.rectangle((1,1,w-2,h-2),fill=q("#a86c40")); d.line((1,1,w-2,1),fill=q("#dba066")); d.line((1,1,1,h-2),fill=q("#dba066")); d.rectangle((3,3,w-4,h-4),fill=q("#54303a"))
    W2,H2=w-8,h-30; g=sky(W2,H2,[(0,"#4f9cc4"),(.14,"#8fcbdc"),(.26,"#ffe9bd"),(1,"#ffe9bd")],2).convert("RGBA"); e=ImageDraw.Draw(g); e.rectangle((5,5,16,6),fill=q("#ffffff")); e.rectangle((8,4,13,5),fill=q("#ffffff"))
    peaks(g,((12,11,12),(34,6,17)),22); hills(g,ridge(W2,22,4,5),"#8fb8a6"); hills(g,ridge(W2,25,3,8),"#74a884"); ground(g,28,GREEN,14)
    g=trail(g,[(24,110),(14,97),(33,84),(13,69),(34,55),(17,42),(24,30)],[1,2,3,4,5],done,28,5,near=3,far=1.4,trees=26,tall=(7,12),lakes=((41,69,8,3),),keep=((30,69,9,8),(14,97,10,8),(33,84,10,8)),n=9)
    im.paste(g,(4,4)); d=ImageDraw.Draw(im); d.rectangle((4,h-25,w-5,h-5),fill=q("#fbdcc6")); d.line((4,h-25,w-5,h-25),fill=q("#17131f")); png(im,f"tall-{done}")
tall(3)
# ---- the head of the player marks where you are
def headmark():
    a=Image.open(B.R/ME).convert("RGBA"); k=a.width//21; a=a.resize((21,a.height//k),N).crop((2,0,19,15)); im=Image.new("RGBA",(21,24),(0,0,0,0)); d=ImageDraw.Draw(im); d.ellipse((0,0,20,20),fill=q("#17131f")); d.ellipse((1,1,19,19),fill=q("#fff4cf"))
    for i in range(4): d.line((10-3+i,20+i-1,10+3-i,20+i-1),fill=q("#17131f"))
    im.paste(a,(2,3),a); png(im,"you")
headmark()
def slim(y): return pic("slim",24,y)+I("push_pin",38,y+20,19,"#5B35A0")+T("Close a valid loop",64,y+19,16,INK,700,lh=21)+T("19 of 20 days",24,y+20,14,"#5B35A0",700,w=320,align="right",lh=19)
G.paper("slim","pinned",112,14,pin=False,curl=False,seed=6)
def pinslim(y): return slim(y)
def me(x,y): return img(ME,x,y,63,78)
num=lambda n,x,y:T(str(n),x-20,y-16,22,"#33505F",400,"J",w=40,align="center",lh=24)
def camp(o,p): return o[0]+p[0]*3,o[1]+p[1]*3
def bare(title,*c,back="board",note="",who=""):                                                                          # like page(), with its own ground
    return title,f'<section style="background:#234636">{pic(back,0,0)}{"".join(c)}{who}{top()}{B.status()}{B.home("#F9FAFF")}</section>',note
fo=(0,(END+9)*3)
D_=bare("D · The week is the meadow",pic("field-3",*fo),pinslim(228),head("Today",D,282),today(315),pic("plank",27,498),T("This week",45,522,24,INK,400,"J",lh=28),T("Explore on 5 days",45,551,17,INK,700,lh=22),T(W,27,527,14,"#5A3426",600,w=318,align="right",lh=18),T("3 of 5",196,552,15,INK,700,lh=20),pay(180,40,254,554,14,"#5A3426"),
 "".join(num(n,*camp(fo,(DPT[n][0],DPT[n][1]-2))) for n in(4,5)),back="board-short",note="Notes for today. The week is a trail you walk.",who=me(fo[0]+58*3,fo[1]+83*3-74)+img(PET,fo[0]+108*3,fo[1]+76*3,57,57))
E_=page("E · One big view",pinslim(228),head("Today",D,282),today(315),head("This week",W,486),pic("wide-3",24,528),T("Explore on 5 days",42,716,17,INK,700,lh=22)+T("3 of 5",190,717,15,INK,700,lh=20)+pay(180,40,250,718,14)+pic("you",24+(4+55)*3-31,528+(4+49-12)*3-66),note="A wide picture. The fog lifts with every day out.")
F_=page("F · Side by side, drawn again",head("Today",D[:-5],240,half=True),"".join(slip(i,24,273+i*132) for i in range(3)),head("This week",W[:-5],240,x=201,half=True),pic("tall-3",204,282),T("Explore on 5 days",204,617,16,INK,700,w=165,align="center",lh=20),T("3 of 5 days",204,636,15,INK,700,w=165,align="center",lh=19),pay(180,40,246,653),pic("you",204+(4+13)*3-31,282+(4+69-11)*3-66),pinslim(690),note="The same layout with a real view.")
def meadow(title,n,*c,x,y,pet,note): return bare(title,pic(f"field-{n}",*fo),*c,"".join(num(k,*camp(fo,(DPT[k][0],DPT[k][1]-2))) for k in range(n+1,6)),back="board-short",note=note,who=me(fo[0]+x*3,fo[1]+y*3-74)+(img(PET,fo[0]+pet[0]*3,fo[1]+pet[1]*3-56,57,57) if pet else ""))
def week(n,left): return pic("plank",27,498)+T("This week",45,522,24,INK,400,"J",lh=28)+T("Explore on 5 days",45,551,17,INK,700,lh=22)+T(left,27,527,14,"#5A3426",600,w=318,align="right",lh=18)+T(f"{n} of 5",196,552,15,INK,700,lh=20)+pay(180,40,254,554,14,"#5A3426")
DSTATES=[meadow("D1 · Monday",0,pinslim(228),head("Today",D,282),today(315,zero=True),week(0,"6d 6h left"),x=0,y=101,pet=None,note="You stand at the start. The rest is in the fog."),
 meadow("D2 · Today is done",4,head("Today","New in 6h 12m",240),stub(285,"Walk 3 km"),stub(339,"Explore 20 places"),stub(393,"Close a loop"),week(4,W),x=84,y=63,pet=(66,71),note="One camp left before Monday."),
 meadow("D3 · The week is finished",5,pinslim(228),head("Today",D,282),today(315),pic("plank",27,498),T("You reached camp 5",45,523,18,INK,700,lh=23),pay(180,40,45,550,14,"#5A3426"),T("by Tue 01:00",146,550,14,"#5A3426",600,lh=18),button("Collect",270,525,88,46),x=36,y=50,pet=(82,56),note="No fog, five camps, and one button.")]
if __name__=="__main__": show("3-the-trail",3,[D_,E_,F_]); show("4-states-of-d",3,DSTATES)
