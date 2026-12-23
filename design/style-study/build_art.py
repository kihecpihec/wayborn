# Style study art: recombines existing Wayborn artwork only. No new drawings.
import sys, numpy as np
from PIL import Image, ImageDraw
from collections import Counter
D=sys.argv[1]+"/"; O=sys.argv[2]+"/art/"
N=Image.NEAREST
rng=np.random.default_rng(7)
def load(p): return Image.open(D+p).convert("RGBA")
FOG=(231,238,245); 
def smooth(shape,cells):
    n=rng.random((shape[0]//cells+3,shape[1]//cells+3)); im=Image.fromarray((n*255).astype('uint8')).resize((shape[1],shape[0]),Image.BICUBIC)
    return np.asarray(im)/255.
def blob(h,w,cy,cx,ry,rx,amp=.35,cells=6):
    y,x=np.mgrid[0:h,0:w]; d=np.sqrt(((y-cy)/ry)**2+((x-cx)/rx)**2); return d+(smooth((h,w),cells)-.5)*amp
def up(a,k): return np.repeat(np.repeat(a,k,0),k,1)
def fogged(im,d,block,fog,bands=((1.0,1.0),(.9,.62),(.8,.28))):
    # d is a coarse distance field, one value per fog block
    a=np.zeros(d.shape)
    for t,v in reversed(bands): a[d>t]=v
    a=up(a,block)[:im.height,:im.width,None]
    base=np.asarray(im.convert("RGB")).astype(float)
    return Image.fromarray((base*(1-a)+np.array(fog)*a).round().astype('uint8'))
def territory(im,d,block,fill,edge,alpha=.42):
    m=d<1; e=m&~(np.roll(m,1,0)&np.roll(m,-1,0)&np.roll(m,1,1)&np.roll(m,-1,1))
    M=up(m,block)[:im.height,:im.width]; b=np.asarray(im.convert("RGB")).astype(float)
    b[M]=b[M]*(1-alpha)+np.array(fill)*alpha
    # thin outline just inside the blocks
    inner=M.copy()
    for s in range(4):
        inner=inner&np.roll(inner,1,0)&np.roll(inner,-1,0)&np.roll(inner,1,1)&np.roll(inner,-1,1)
    b[M&~inner]=np.array(edge); return Image.fromarray(b.astype('uint8'))
z=load("assets/hero-z18.png")
def hero(w,h,k,ox,oy): return z.crop((ox,oy,ox+w//k,oy+h//k)).resize((w,h),N)
# ---- profile hero, fog version: 780x900 @2x
def prof(fog,W=780,H=920):
    k=3; im=hero(W,H-H%3,k,215,235).convert("RGB"); im=im.resize((W,H),N); B=20
    h,w=H//B+1,W//B+1
    t=blob(h,w,h*.50,w*.60,h*.17,w*.24,.5); im=territory(im,t,B,(105,215,160),(20,74,46),.5)
    d=blob(h,w,h*.44,w*.50,h*.47,w*.60,.55); d[-3:]=2; d[0]=2; d[1]=np.maximum(d[1],.95); d[2]=np.maximum(d[2],.85)
    return fogged(im,d,B,fog)
prof(FOG).save(O+"fog-profile.png")
# ---- goal strips: the fog lifts as far as the goal has got
def strip(src,box,pct,name,W=716,H=136,fog=FOG):
    im=src.crop(box).resize((W,H),N).convert("RGB"); B=8; h,w=H//B,W//B+1
    edge=pct*W/B+(smooth((h,w),3)-.5)*7; x=np.mgrid[0:h,0:w][1]
    d=np.where(x<edge-4,.5,np.where(x<edge-1.5,.85,np.where(x<edge+.5,.95,2.)))
    if pct==0: d[:]=2
    if pct==1: d[:]=.5
    fogged(im,d,B,fog).save(O+name)
river=load("assets/river-z18.png")
def zbox(x,y,w=239,h=45): return (x,y,x+w,y+h)
S=[("walk",(100,300),.70),("explore",(60,40),.75),("loop",(330,330),0),("days",(20,200),.60),("pinned",(215,372),.95)]
for n,(x,y),p in S: strip(z,zbox(x,y),p,f"fog-goal-{n}.png",fog=(214,225,236))
# ---- journal cuttings, melted into the surface with stepped fog
for n in("castle","old","river","tivoli"):
    j=load(f"assets/activity/j-{n}.png").convert("RGB"); 
    for tag,fog in(("fog",FOG),):
        B=9; h,w=j.height//B+1,j.width//B+1; cx={"castle":.51,"old":.31,"river":.31,"tivoli":.21}[n]
        crop=j
        d=blob(h,w,h*.5,w*cx,h*.62,w*.27,.35); d=np.maximum(d,np.pad(np.pad(np.zeros((h-4,w-4)),1,constant_values=.95),1,constant_values=2.)); fogged(crop,d,B,fog).save(O+f"{tag}-walk-{n}.png")
# ---- dusk grade
def dusk(im,lo=(14,30,28),hi=(255,206,150),mix=.62,keep=False,dim=1.):
    b=np.asarray(im.convert("RGB")).astype(float)/255; L=b@[.3,.59,.11]
    g=np.array(lo)/255*(1-L[...,None])+np.array(hi)/255*L[...,None]*.80
    o=b*np.array([.62,.66,.70])*(1-mix)+g*mix*b.clip(.25,1)**.35
    # the gold route stays lit
    r=(b[...,0]>.93)&(b[...,1]>.70)&(b[...,1]<.86)&(b[...,2]<.45)&keep; o=o*dim; o[r]=b[r]
    return Image.fromarray((o.clip(0,1)*255).astype('uint8'))
BG1=(19,33,29)
k=3;W,H=780,560
im=dusk(hero(W,H-H%3,k,215,290).resize((W,H),N)); B=20;h,w=H//B+1,W//B+1
t=blob(h,w,h*.52,w*.62,h*.26,w*.24,.5); im=territory(im,t,B,(94,200,140),(140,232,180),.30)
d=blob(h,w,h*.45,w*.5,h*.62,w*.62,.5); fogged(im,d,B,BG1).save(O+"dusk-profile.png")
for n,cx in(("castle",356),("old",218),("river",215),("tivoli",150)):
    j=load(f"assets/activity/j-{n}.png").crop((cx-150,20,cx+150,320)) if cx>=150 else None
    dusk(j,mix=.45,keep=True,dim=.72).save(O+f"dusk-walk-{n}.png")
dusk(z.crop((215,350,215+239,350+75)).resize((717,225),N)).save(O+"dusk-pinned.png")
# ---- single-ink stamps from existing pixel icons
def ink(src,out,col,mode="alpha",size=None):
    a=np.asarray(load(src)).astype(float); al=a[...,3:]/255; L=(a[...,:3]@[.3,.59,.11])[...,None]/255
    k=al*(1 if mode=="alpha" else (L<.62))
    im=Image.fromarray(np.concatenate([np.broadcast_to(np.array(col,float),a[...,:3].shape),k*255],2).astype('uint8'),"RGBA")
    im.crop(im.getbbox()).save(O+out)
for n in("walk","run","cycle"):
    for t,c in(("red",(196,38,46)),("green",(31,92,63)),("ink",(22,36,62)),("blue",(43,84,150)),("mint",(150,226,184))): ink(f"assets/activity-icons/{n}.png",f"ink-{n}-{t}.png",c)
ink("assets/guilds/emblem-heron.png","ink-heron-blue.png",(43,84,150),"dark")
for s,o in(("assets/cosmetics/char-default.png","avatar"),("assets/guilds/emblem-heron.png","heron"),("assets/cosmetics/coin.png","coin"),("assets/goals/icon-boot.png","boot"),("assets/goals/icon-compass.png","compass"),("assets/goals/icon-loop.png","loop"),("assets/goals/icon-calendar.png","calendar"),("assets/activity/portrait-me.png","portrait"),("assets/cosmetics/mini-default.png","mini")):
    i=load(s); i=i.crop(i.getbbox()); i.save(O+o+".png"); print(o,i.size)
#c=Counter(z.convert("RGB").getdata()); print([("#%02x%02x%02x"%k,v) for k,v in c.most_common(22)])
