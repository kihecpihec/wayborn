# Drawing tools for the giant: stone made of facets, his head and hands, the forest. 130 pixels wide at 3 pt; size() sets the height.
import sys; from pathlib import Path; H0=Path(__file__).resolve().parent; sys.path.insert(0,str(H0.parents[1]))
from pixel import *
W=130; BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16
def size(h):
    global H,X,Y,DITH; H=h; Y,X=np.mgrid[0:H,0:W]; DITH=np.tile(BAYER,(H//4+1,W//4+1))[:H,:W]
size(176)
def poly(*p): im=Image.new("1",(W,H)); ImageDraw.Draw(im).polygon(p,fill=1); return np.array(im)
def rect(x0,y0,x1,y1): m=np.zeros((H,W),bool); m[max(0,y0):y1+1,max(0,x0):x1+1]=True; return m
def shift(m,dx,dy): o=np.zeros_like(m); h,w=m.shape; o[max(0,dy):h+min(0,dy),max(0,dx):w+min(0,dx)]=m[max(0,-dy):h+min(0,-dy),max(0,-dx):w+min(0,-dx)]; return o
def paint(im,m,c): a=np.asarray(im).copy(); a[m]=hx(c); return Image.fromarray(a)
def blend(im,m,c,t): a=np.asarray(im).astype(float); a[m]=a[m]*(1-t)+np.array(hx(c))*t; return Image.fromarray(a.round().astype("uint8"))
def rock(im,m,ramp,seed,cell=11,light=(-.6,-.8),fade_=0,stretch=1.0,seam=True,bias=0):
    """Stone made of flat facets: every facet has its own tilt, edges are dark, the top edge catches the light."""
    r=np.random.default_rng(seed); ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); n=max(4,int((x1-x0+1)*(y1-y0+1)/(cell*cell*stretch)))
    px,py=r.uniform(x0-2,x1+2,n),r.uniform(y0-2,y1+2,n); d=np.sqrt((X[...,None]-px)**2+((Y[...,None]-py)/stretch)**2); o=np.argsort(d,-1); a,b=o[...,0],o[...,1]; gap=np.take_along_axis(d,o[...,1:2],-1)[...,0]-np.take_along_axis(d,o[...,0:1],-1)[...,0]
    tilt=r.uniform(-1,1,(n,2)); v=(tilt[a]*np.array(light)).sum(-1)*.9+2.4+bias; v+=((X-px[a])*light[0]+(Y-py[a])*light[1])/cell*.55; v-=(X-x0)/(x1-x0+1)*.9; v-=np.maximum(0,(Y-y0)/(y1-y0+1))*fade_
    if seam: v=np.where(gap<1.0,v-1.35,v)
    top=m&~shift(m,0,1); left=m&~shift(m,1,0); right=m&~shift(m,-1,0); bot=m&~shift(m,0,-1); v=np.where(left,v+.8,v); v=np.where(shift(top,0,1)&m,v+.6,v); v=np.where(top,4.9,v); v=np.where(right|bot,.4,v)
    i=np.clip(np.floor(v+DITH*.9),0,len(ramp)-1).astype(int); arr=np.asarray(im).copy(); R=np.array([hx(c) for c in ramp]); arr[m]=R[i[m]]
    out=(shift(m,1,0)|shift(m,-1,0)|shift(m,0,1)|shift(m,0,-1))&~m; arr[out]=hx(INK); return Image.fromarray(arr)
def moss(im,m,seed,cols,n,drip=5):
    r=np.random.default_rng(seed); top=m&~shift(m,0,1); ys,xs=np.where(top); d=ImageDraw.Draw(im)
    for _ in range(n):
        k=int(r.integers(0,len(xs))); x,y=int(xs[k]),int(ys[k])
        for q in range(int(r.integers(1,drip))):
            for dx in((0,1) if q<2 else (0,)):
                if x+dx<W and y+q<H and m[y+q,x+dx]: d.point((x+dx,y+q),fill=hx(cols[2 if q==0 else 1 if q<3 else 0]))
def mist(im,y0,y1,c,seed,t=.35,amp=7):
    top=ridge(W,0,amp,seed)[None,:]+y0; k=np.clip((Y-top)/8,0,1)*np.clip((y1-Y)/10+.0,0,1); return blend(im,DITH<k*.85,c,t)
def end(im,c,n=9):
    k=(Y-(H-n))/n; return paint(im,(Y>=H-n)&((DITH<k*1.25)|(Y>=H-2)),c)
def crown(im,cx,y,c=("#8a4f22","#f0b334","#ffe07a")):
    d=ImageDraw.Draw(im)
    for i,row in enumerate(("#...#...#","##.###.##","#########","#########")):
        for j,s in enumerate(row):
            if s=="#": d.point((cx-4+j,y+i),fill=hx(c[2] if i<2 and j<6 else c[1]))
    d.line((cx-4,y+4,cx+4,y+4),fill=hx(c[0]))
# ---- the giant
STONE=("#151d2a","#2b3a48","#48606b","#6d8a8e","#9bb5b0","#cfe0d2"); SILVER=("#121a34","#2d4070","#5470a6","#86a5d2","#bcd6f0","#f2f9ff"); G=("#25533f","#4a8f55","#8cc46a")
def eye(im,x0,y0,w,h,c,look=0,up=False):
    im=glow(im,x0+w//2,y0+h//2,14,10,c[1],(.14,.18,.22)); d=ImageDraw.Draw(im); d.rectangle((x0-1,y0-1,x0+w,y0+h),fill=hx(INK)); d.rectangle((x0,y0,x0+w-1,y0+h-1),fill=hx(c[1])); d.rectangle((x0+w//2-2+look,y0,x0+w//2+1+look,y0+(h-3 if up else h-1)),fill=hx(c[0])); return im
def lid(im,x0,y0,w,h,ramp):
    """A closed eye: a stone lid with the light on its upper edge."""
    d=ImageDraw.Draw(im); d.rectangle((x0-1,y0-1,x0+w,y0+h),fill=hx(ramp[2])); d.line((x0-1,y0-1,x0+w,y0-1),fill=hx(ramp[3])); d.line((x0,y0+h,x0+w-1,y0+h),fill=hx(INK)); d.point((x0-1,y0+h-1),fill=hx(INK)); d.point((x0+w,y0+h-1),fill=hx(INK)); return im
def hand(im,cx,top,w,ramp,seed,flip=False,green=True,plants=G,bias=0):
    """A forearm with an open palm on top; fingers curl up at the outer side, the thumb at the inner side."""
    s=-1 if flip else 1; arm=poly((cx-w//2+3,top+7),(cx+w//2-3,top+7),(cx+w//2-1,H+3),(cx-w//2+1,H+3)); im=rock(im,arm,ramp,seed,15,seam=False,bias=bias)
    cuff=rect(cx-w//2,H-19,cx+w//2,H-14)
    for k in range(3): x=cx-s*(w//2+3-k*0)+(0 if s>0 else -5); f=rect(x,top-7+k*4,x+5,top-4+k*4); im=rock(im,f,ramp,seed+k,7,seam=False)
    th=cx+s*(w//2+1)-(0 if s>0 else 4); im=rock(im,rect(th,top-3,th+4,top+5),ramp,seed+7,7,seam=False)
    palm=poly((cx-w//2-3,top),(cx+w//2+3,top),(cx+w//2+1,top+6),(cx+w//2-3,top+9),(cx-w//2+3,top+9),(cx-w//2-1,top+6)); im=rock(im,palm,ramp,seed+9,12,seam=False,bias=bias)
    if green: moss(im,palm,seed,plants,9)
    return im
def head_(im,cx,top,w,h,ramp,seed,eyes,look=0,green=True,face=20,plants=G,up=False,cap=None,shut=False):
    a=w//2; m=poly((cx-a+4,top),(cx+a-4,top),(cx+a,top+5),(cx+a+1,top+h-18),(cx+a-6,top+h-5),(cx+a-15,top+h),(cx-a+15,top+h),(cx-a+6,top+h-5),(cx-a-1,top+h-18),(cx-a,top+5)); im=rock(im,m,ramp,seed,17,fade_=.8,seam=False)
    b=top+face
    if cap: im=rock(im,m&(Y<b),cap,seed+5,15,seam=False,bias=.75,fade_=.5)                                                                      # the metal he carries first place on
    im=rock(im,poly((cx-a-2,b),(cx+a+2,b),(cx+a+2,b+3),(cx+7,b+5),(cx-7,b+5),(cx-a-2,b+3)),ramp,seed+1,14,seam=False,bias=.5)         # the brow
    for s in(-1,1): im=lid(im,cx+s*(a//2+2)-5,b+7,10,5,ramp) if shut else eye(im,cx+s*(a//2+2)-5,b+7,10,5,eyes,look,up)
    im=rock(im,poly((cx-4,b+4),(cx+4,b+4),(cx+6,b+18),(cx-6,b+18)),ramp,seed+2,9,seam=False,bias=.3)                                             # nose, mouth, cheeks
    d=ImageDraw.Draw(im); y=b+23; d.rectangle((cx-13,y,cx+13,y+1),fill=hx(INK)); d.line((cx-13,y+2,cx+13,y+2),fill=hx(ramp[3])); d.point((cx-14,y-1),fill=hx(INK)); d.point((cx+14,y-1),fill=hx(INK))
    for s in(-1,1): d.line((cx+s*(a-4),b+13,cx+s*(a-9),b+19),fill=hx(ramp[1]))
    if green: moss(im,m&(Y<b),seed,plants,12 if cap else 16,3 if cap else 6)
    return im
def fir(im,cx,top,bot,half,c,hi):
    """A fir with a sharp tip and three or four hanging tiers."""
    d=ImageDraw.Draw(im); n=max(3,(bot-top)//6); d.line((cx,top,cx,bot),fill=hx(c))
    for k in range(n):
        y0=top+k*(bot-top)//(n+1); L=(bot-top)//n+2; w=half*(k+1.4)/(n+.4)
        for q in range(L):
            e=round(w*q/L); d.line((cx-e,y0+q,cx+e,y0+q),fill=hx(c))
        e=round(w); d.point((cx-e,y0+L),fill=hx(c)); d.point((cx+e,y0+L),fill=hx(c)); d.line((cx-e+1,y0+L-2,cx-e+2,y0+L-2),fill=hx(hi))
def forest(sky_,cols,misty,rays,seed=3):
    im=sky(W,H,sky_)
    k=np.sqrt(((X-65)/62)**2+((Y-88)/52)**2); 
    for t in np.linspace(.1,.95,6): im=blend(im,DITH<(1.05-t-k*.95)*2.4,rays,.085)
    r=np.random.default_rng(seed)
    for i,(base,amp,c,hi,half,hh) in enumerate(cols):
        ys=ridge(W,base,amp,seed+i); hills(im,ys,c)
        x=-3
        while x<W+4:
            t=hh+int(r.integers(0,hh)); y=int(ys[min(W-1,max(0,x))]); fir(im,x,y-t,y+5,half+t/5,c,hi); x+=int(r.integers(int(half)+2,int(half)*2+4))
        im=mist(im,base-4,base+34,misty,seed+20+i,.3)
    return im
def tree(im,x,y,c=("#1d4636","#2f6b4a","#5a9a58")):
    d=ImageDraw.Draw(im); d.line((x,y,x,y-6),fill=hx("#4d2c2e")); d.line((x+1,y,x+1,y-5),fill=hx("#6b4034"))
    for dx,dy,r in((-3,-9,4),(3,-8,4),(0,-13,4)): ell(im,x+dx,y+dy,r,r-1,c[0]); ell(im,x+dx-1,y+dy-1,r-1,r-2,c[1]); d.point((x+dx-2,y+dy-2),fill=hx(c[2])); d.point((x+dx-1,y+dy-3),fill=hx(c[2]))
def shoulders(im,ramp,seed,y=146,green=True,plants=G):
    m=poly((0,y+16),(14,y+4),(38,y),(92,y),(116,y+4),(W,y+16),(W,H+2),(0,H+2)); im=rock(im,m,ramp,seed,16,fade_=1.6,seam=False,bias=-.7)
    if green: moss(im,m,seed,plants,26,6)
    return im

def small(im,cx,top,w,h,ramp,seed,eyes,shut):
    """One head of the tower with all leagues: brow, eyes, nose and mouth only."""
    a=w//2; im=rock(im,poly((cx-a+2,top),(cx+a-2,top),(cx+a,top+2),(cx+a,top+h-4),(cx+a-4,top+h),(cx-a+4,top+h),(cx-a,top+h-4),(cx-a,top+2)),ramp,seed,13,fade_=.7,seam=False,bias=.25)
    im=rock(im,poly((cx-a-1,top+6),(cx+a+1,top+6),(cx+a+1,top+9),(cx+5,top+10),(cx-5,top+10),(cx-a-1,top+9)),ramp,seed+1,12,seam=False,bias=.6)
    for s in(-1,1): x=cx+s*(a//2+2)-4; im=lid(im,x,top+13,8,4,ramp) if shut else eye(im,x,top+13,8,4,eyes)
    im=rock(im,poly((cx-3,top+9),(cx+3,top+9),(cx+4,top+20),(cx-4,top+20)),ramp,seed+2,8,seam=False,bias=.3); d=ImageDraw.Draw(im); y=top+h-8; d.line((cx-9,y,cx+9,y),fill=hx(INK)); d.line((cx-9,y+1,cx+9,y+1),fill=hx(ramp[3])); return im
