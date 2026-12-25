# Draws the open Map: no panels, only pixel symbols on a full-screen map, and a character who talks.
# Run: python3 design/places/map/build_open.py. One drawn pixel is 2 pt; files are 2x (4 px to a drawn pixel).
# The maps come from approved frames through build_map.py (art/), moved down so the character stands in the middle.
import sys; from pathlib import Path; H0=Path(__file__).resolve().parent; sys.path.insert(0,str(H0.parent))
from pixel import *
import pixel
A=str(H0/"art")+"/"; pixel.O=O=str(H0/"open-art")+"/"; Path(O).mkdir(exist_ok=True); I=hx(INK)
def dil(m,k=1,diag=False):
    m=np.pad(m,0); o=m.copy()
    for _ in range(k):
        p=np.pad(o,1); q=p[1:-1,1:-1]|p[:-2,1:-1]|p[2:,1:-1]|p[1:-1,:-2]|p[1:-1,2:]
        if diag: q|=p[:-2,:-2]|p[2:,2:]|p[:-2,2:]|p[2:,:-2]
        o=q
    return o
def sticker(im,ink=1,rim=1,shadow=2,rimc="#fffaf0"):
    """a sprite with an ink outline, a pale rim and a soft drop shadow, so it reads on any map"""
    pad=ink+rim+1; a=np.asarray(im); h,w=a.shape[:2]; b=np.zeros((h+2*pad+shadow,w+2*pad,4),np.uint8); b[pad:pad+h,pad:pad+w]=a
    m=b[...,3]>0; mi=dil(m,ink,True) if ink else m; mr=dil(mi,rim)
    sh=np.zeros_like(mr); sh[shadow:]=mr[:-shadow] if shadow else mr
    o=np.zeros_like(b); o[sh]=(*I,95); o[mr]=(*hx(rimc),255); o[mi]=(*I,255); o[m]=b[m]
    return Image.fromarray(o)
def bevel(mask,face,hi,lo,lo2=None,d=2):
    h,w=mask.shape; o=np.zeros((h,w,4),np.uint8); o[mask]=(*hx(face),255)
    up=mask&~np.vstack([np.zeros((1,w),bool),mask[:-1]]); lf=mask&~np.hstack([np.zeros((h,1),bool),mask[:,:-1]])
    o[up|lf]=(*hx(hi),255)
    for k in range(d,0,-1):
        dn=mask&~np.vstack([mask[k:],np.zeros((k,w),bool)]); o[dn]=(*hx(lo if k>1 or not lo2 else lo2),255)
    return Image.fromarray(o)
GOLD=("#ffce51","#fff0b8","#d98a2b")
def play(n):
    m=np.zeros((n,round(n*.92)),bool)
    for y in range(n):
        w=round((1-abs(y-(n-1)/2)/(n/2))*n*.92)+2
        m[y,:min(w,m.shape[1])]=True
    m[0,:]=m[-1,:]=False; return m
def pause(h,b,g):
    m=np.zeros((h,2*b+g),bool); m[:,:b]=True; m[:,b+g:]=True
    for x in(0,b-1,b+g,2*b+g-1): m[0,x]=m[-1,x]=False
    return m
save(sticker(bevel(play(32),*GOLD,d=3)),"play-big",4)
save(sticker(bevel(pause(28,12,7),*GOLD,d=3)),"pause-big",4)
def flag(s=1.0):
    im=Image.new("RGBA",(25,30),(0,0,0,0)); p=im.load()
    for y in range(30):
        p[0,y]=(*hx("#e0b478"),255); p[1,y]=(*hx("#a8713f"),255)
    for x in range(2,25):
        dy=[0,0,1,2,2,1,0,0][((x-2)//3)%8]
        for y in range(16):
            c="#fffaf0" if ((x-2)//4+y//4)%2==0 else "#33191f"
            if y>13 and c=="#fffaf0": c="#d9cbb4"
            p[x,y+dy+1]=(*hx(c),255)
    return im
save(sticker(flag()),"flag-big",4)
def board():
    im=Image.new("RGBA",(28,27),(0,0,0,0)); d=ImageDraw.Draw(im)
    for y in range(7): d.line((max(0,6-y),y,min(27,21+y),y),fill=hx("#e2574c" if y<5 else "#a83a34"))
    for x in range(4,23,4): d.line((x+1,2,x+1,4),fill=hx("#c2453b"))
    d.line((7,0,20,0),fill=hx("#ff9a80"))
    d.rectangle((3,7,5,26),fill=hx("#8a5530")); d.rectangle((22,7,24,26),fill=hx("#8a5530")); d.line((3,7,3,26),fill=hx("#b87a42")); d.line((22,7,22,26),fill=hx("#b87a42"))
    d.rectangle((2,8,25,21),fill=hx("#a8713f")); d.line((2,8,25,8),fill=hx("#6e4227")); d.line((2,21,25,21),fill=hx("#6e4227")); d.line((2,14,25,14),fill=hx("#986235"))
    def note(b,c,l,pin): d.rectangle(b,fill=hx(c)); d.line((b[0],b[3],b[2],b[3]),fill=hx(l)); d.point(((b[0]+b[2])//2,b[1]),fill=hx(pin)); d.line((b[0]+1,b[1]+2,b[2]-1,b[1]+2),fill=hx(l))
    note((4,10,9,15),"#fbeecb","#c9a56e","#e2574c"); note((12,10,17,17),"#cfe4fb","#7fa9d8","#ffce51"); note((20,10,23,14),"#ffd6c4","#d98f78","#4aa56c"); note((5,17,9,20),"#cdeed9","#77b592","#ffce51")
    return im
save(sticker(board()),"goals-big",4); save(board(),"goals-plain",4)
def foldmap():
    im=Image.new("RGBA",(21,17),(0,0,0,0)); p=im.load()
    for x in range(21):
        k=x//7; dy=[(x%7)//3,2-(x%7)//3,(x%7)//3][k]
        for y in range(15):
            c=["#cdeed9","#fbeecb","#cfe4fb"][k] if y<13 else ["#8fc6a5","#d9bd86","#93b5dc"][k]
            if x%7==0 and k: c="#8a5530"
            p[x,y+dy]=(*hx(c),255)
    for x,y in((3,4),(4,5),(5,6),(8,7),(9,6),(11,6),(12,7)): p[x,y]=(*hx("#e2574c"),255)
    for x,y in((15,5),(17,5),(16,6),(15,7),(17,7)): p[x,y]=(*hx("#33191f"),255)
    return im
save(sticker(foldmap()),"style-big",4)
def compass(n=19):
    im=Image.new("RGBA",(n,n),(0,0,0,0)); p=im.load(); c=(n-1)/2
    for y in range(n):
        for x in range(n):
            q=((x-c)**2+(y-c)**2)**.5
            if q<=n/2: p[x,y]=(*hx("#ffe9a6" if q>n/2-1.2 and x+y<n else "#d98a2b" if q>n/2-1.2 else "#ffce51" if q>n/2-2.4 else "#fffaf0"),255)
    d=ImageDraw.Draw(im); k=int(c)
    for i in range(6): d.line((k-(i//2),k-6+i,k+(i//2),k-6+i),fill=hx("#e2574c")); d.line((k-(i//2),k+6-i,k+(i//2),k+6-i),fill=hx("#4d6b9e"))
    d.point((k,k),fill=I); return im
save(sticker(compass()),"locate-big",4)
co=Image.open(D+"pets/art/unicorn-face.png").convert("RGBA").resize((19,17),N); save(sticker(co,ink=0,shadow=1),"unicorn-big",6)
t=Image.open(A+"pic-tent.png").convert("RGBA").resize((32,28),N); save(sticker(t,ink=0),"tent-big",4); save(Image.open(A+"pic-tent.png").convert("RGBA").resize((16,14),N),"tent-mini",4)
# more symbols, drawn large and cut to pixels: gold for the main action, cream for the other one
def shape(w,h,draw,z=12):
    im=Image.new("L",(w*z,h*z),0); draw(ImageDraw.Draw(im),z); return np.asarray(im.resize((w,h),Image.BOX))>127
CREAM=("#fff6e4","#ffffff","#cdb894")
def pl(d,z,p,w): 
    p=[(x*z,y*z) for x,y in p]; d.line(p,fill=255,width=int(w*z)); 
def check(d,z): pl(d,z,[(2.5,15),(12,24.5),(31,4)],7.5)
def cross(d,z): pl(d,z,[(3,3),(23,23)],7.5); pl(d,z,[(23,3),(3,23)],7.5)
def gear(d,z):
    import math
    c=15
    for k in range(8):
        a=k*math.pi/4; x,y=math.cos(a),math.sin(a); d.line([(c*z,c*z),((c+14.6*x)*z,(c+14.6*y)*z)],fill=255,width=int(6.4*z))
    d.ellipse([(c-10.6)*z]*2+[(c+10.6)*z]*2,fill=255); d.ellipse([(c-4.6)*z]*2+[(c+4.6)*z]*2,fill=0)
def retry(d,z):
    d.arc([2*z,4*z,28*z,30*z],-20,275,fill=255,width=6*z); d.polygon([(15*z,0),(15*z,14*z),(25*z,7*z)],fill=255)
def pencil(d,z):
    pl(d,z,[(8,20),(21,7)],8.5); d.polygon([(4.6*z,17.4*z),(10.8*z,23.4*z),(1*z,27*z)],fill=255); pl(d,z,[(22,6),(25,3)],8.5)
def bell(d,z):
    d.ellipse([4*z,3*z,26*z,24*z],fill=255); d.rectangle([4*z,13*z,26*z,22*z],fill=255); d.rounded_rectangle([1*z,20*z,29*z,25*z],2*z,fill=255); d.ellipse([12*z,0,18*z,6*z],fill=255); d.ellipse([11*z,24*z,19*z,30*z],fill=255)
save(sticker(bevel(shape(30,30,bell),*GOLD,d=2)),"bell-big",4)
save(sticker(bevel(shape(34,28,check),*GOLD,d=3)),"check-big",4); save(sticker(bevel(shape(26,26,cross),*CREAM,d=3)),"cross-big",4)
save(sticker(bevel(shape(30,30,gear),*GOLD,d=2)),"gear-big",4); save(sticker(bevel(shape(30,32,retry),*GOLD,d=2)),"retry-big",4); save(sticker(bevel(shape(28,28,pencil),*CREAM,d=2)),"pencil-big",4); save(sticker(bevel(shape(34,28,check),*CREAM,d=3)),"check-cream",4)
RED=("#e2574c","#ff9a80","#a83a34")
def trash():
    """a red can with its lid: throwing an interrupted adventure away"""
    lid=np.zeros((7,24),bool); lid[0,8:16]=True; lid[1,7:17]=True; lid[2,7:9]=lid[2,15:17]=True; lid[3:7]=True; lid[3,0]=lid[3,-1]=False
    can=np.zeros((21,24),bool)
    for y in range(21): k=2+y//9; can[y,k:24-k]=True
    can[-1,4]=can[-1,19]=False
    im=Image.new("RGBA",(24,29),(0,0,0,0)); im.paste(bevel(can,*RED,d=2),(0,8)); im.paste(bevel(lid,*RED,d=1),(0,0)); p=im.load()
    for x in range(2,22): p[x,7]=(*hx("#33191f"),255)
    for x in(7,11,15):
        for y in range(12,25): p[x,y]=(*hx("#8f2c2b"),255); p[x+1,y]=(*hx("#ff9a80"),255)
    return im
save(sticker(trash()),"trash-big",4)
# the three figures, to pick from
for n in("walk","run","cycle"):
    f=Image.open(D+f"assets/activity-icons/{n}.png").convert("RGBA"); b=f.getbbox(); print(n,f.size,b); k=f.width//24 if f.width%24==0 else f.width//16
    g=f.crop(b); g=g.resize((round(g.width/k),round(g.height/k)),N); g=g.resize((g.width*2,g.height*2),N); save(sticker(g),"mode-"+n,4)
# a tiny checkered flag where an adventure ends
f=Image.new("RGBA",(10,12),(0,0,0,0)); p=f.load()
for y in range(12): p[0,y]=(*hx("#e0b478"),255)
for y in range(6):
    for x in range(1,10): p[x,y+(1 if 4<=x<7 else 0)]=(*hx("#fffaf0" if (x//2+y//2)%2 else "#33191f"),255)
save(f,"flag-mini",4)
# The panels, bubbles and maps are for the mockups only: the app draws its panels itself.
if __name__=="__main__":
    # speech bubble, tail below its middle; pixel-stepped corners
    def panel(name,w,h,face,lo,edge=INK,step=3,tail=None,hi=None):
        im=Image.new("RGBA",(w,h+(8 if tail is not None else 0)),(0,0,0,0)); d=ImageDraw.Draw(im)
        def body(o,c):
            for y in range(o,h-o):
                i=min(y-o,h-1-o-y); k=max(0,step-i) if i<step else 0
                d.line((o+k,y,w-1-o-k,y),fill=hx(c))
        body(0,edge); body(1,face)
        if hi: d.line((step+1,1,w-2-step,1),fill=hx(hi))
        for y in (h-3,h-2):
            k=max(0,step-(h-2-y)); d.line((1+k,y,w-2-k,y),fill=hx(lo))
        if tail is not None:
            for i in range(8):
                d.line((tail-7+i,h-1+i,tail+7-i,h-1+i),fill=I)
                if i<6: d.line((tail-5+i,h-3+i if i<2 else h-1+i,tail+5-i,h-3+i if i<2 else h-1+i),fill=hx(face))
        save(im,name,4)
    panel("strip",122,27,"#1d304d","#14233b",hi="#3b5272"); panel("chip",46,19,"#1d304d","#14233b",hi="#3b5272"); panel("name",40,14,"#1d304d","#14233b",step=2); panel("name-on",40,14,"#ffce51","#d98a2b",step=2); panel("words",92,20,"#1d304d","#14233b",hi="#3b5272")
    def talk(name,w,h):
        panel("tmp",w,h,"#fffaf0","#dcd3e6"); b=Image.open(O+"tmp.png").resize((w,h),N); im=Image.new("RGBA",(w+7,h),(0,0,0,0)); im.paste(b,(7,0)); d=ImageDraw.Draw(im); y=h//2
        for i in range(8): d.line((7-i,y-7+i,7-i,y+7-i) if i else (7,y-7,7,y+7),fill=I)
        for i in range(6): d.line((8-i,y-5+i,8-i,y+5-i),fill=hx("#fffaf0"))
        save(im,name,4); __import__("os").remove(O+"tmp.png")
    talk("talk",126,26); talk("talk-3",126,38); talk("talk-tall",145,40); talk("talk-4",145,50)
    # maps: the same place, moved down so your character stands in the middle; fog goes on above and below
    def shift(name,dy=100):
        a=np.asarray(Image.open(A+name).convert("RGB")); k=dy*2; o=np.empty_like(a); o[k:]=a[:-k]; o[:k]=a[112][None]
        # fog again from the edge of the discovered land outwards, in steps, as the app draws it
        f=np.zeros(o.shape[:2],bool)
        for c in("#e4ebf7","#c3d3ea","#9eb2d0"): f|=np.abs(o.astype(int)-np.array(hx(c))).max(2)<14
        f[k+1176:]=True; f[:k+100]=True; C=24; H,Wd=o.shape[0]//C+1,o.shape[1]//C+1
        land=np.zeros((H,Wd),bool)
        for y in range(H):
            for x in range(Wd): land[y,x]=(~f[y*C:(y+1)*C,x*C:(x+1)*C]).mean()>.35 if y*C<f.shape[0] and x*C<f.shape[1] else False
        dist=np.full((H,Wd),99.); yy,xx=np.nonzero(land)
        for y in range(H):
            for x in range(Wd): dist[y,x]=np.sqrt((yy-y)**2+(xx-x)**2).min()
        r=np.random.default_rng(4); dist+=np.kron(r.random((H//2+1,Wd//2+1)),np.ones((2,2)))[:H,:Wd]*2.4
        col=np.where(dist[...,None]<4,np.array(hx("#e4ebf7")),np.where(dist[...,None]<8,np.array(hx("#c3d3ea")),np.array(hx("#9eb2d0"))))
        big=np.kron(col,np.ones((C,C,1)))[:o.shape[0],:o.shape[1]].astype(np.uint8); o[f]=big[f]
        for sx,sy in((520,290),(96,520),(700,1240),(150,1420),(600,1500),(250,210)):
            if f[sy,sx]: 
                for q in(-1,0,1): o[sy+q*4:sy+q*4+4,sx:sx+4]=255; o[sy:sy+4,sx+q*4:sx+q*4+4]=255
        return o
    def trip(name,dim):     # the unicorn's place: the drawn part of the old frame, with fog around it
        a=np.asarray(Image.open(A+name).convert("RGB")); H,W=a.shape[:2]; C=24; g=lambda c:np.array(hx(c)); r=np.random.default_rng(7)
        top,bot,dy=112,976,120; HH,WW=H//C+1,W//C+1; land=np.zeros((HH,WW),bool)
        for x in range(WW):
            a0=(top+dy)//C+1+int(r.integers(0,3)); b0=(bot+dy)//C-1-int(r.integers(0,3)); land[a0:b0,x]=True
        yy,xx=np.nonzero(land); dist=np.array([[np.sqrt((yy-y)**2+(xx-x)**2).min() for x in range(WW)] for y in range(HH)])
        dist+=np.kron(r.random((HH//2+1,WW//2+1)),np.ones((2,2)))[:HH,:WW]*2.4
        col=np.where(dist[...,None]<3.4,g("#e4ebf7"),np.where(dist[...,None]<6.4,g("#c3d3ea"),g("#9eb2d0")))*(.55 if dim else 1)
        big=np.kron(col,np.ones((C,C,1)))[:H,:W].astype(np.uint8); m=np.kron(land,np.ones((C,C),bool))[:H,:W]; o=big.copy(); s=np.roll(a,dy,axis=0); o[m]=s[m]; return o
    for n,d in(("map-pet",True),("map-pet-away",True),("map-pet-back",False)): Image.fromarray(trip(n+".png",d)).save(O+n+".png")
    b=np.asarray(Image.open(A+"map-blank.png").convert("RGB")); Image.fromarray(np.vstack([b[960-140-0:960],b[:-140]])).save(O+"map-blank.png")
    for n in("map-idle","map-loop","map-walk","map-weak","map-first"):
        o=shift(n+".png",70 if n!="map-idle" else 70)
        Image.fromarray(o).save(O+n+".png")
    # dusk while paused: everything cooler and darker, a warm glow around the tent
    w=np.asarray(Image.open(O+"map-walk.png")).astype(float); y,x=np.mgrid[0:w.shape[0],0:w.shape[1]]; x=(x//4)*4; y=(y//4)*4
    du=w*np.array([.27,.29,.44])+np.array([10,8,30]); 
    q=np.sqrt(((x-388)/250)**2+((y-810)/250)**2)
    for r,l in((1,.22),(.72,.3),(.46,.4)):
        m=(q<r-.06)|((q<r)&(((x//4)+(y//4))%2==0)); du[m]=du[m]*(1-l)+(w[m]*np.array([1.08,.94,.7]))*l
    Image.fromarray(du.clip(0,255).astype("uint8")).save(O+"map-dusk.png")
    import glob,hashlib,json
    print(json.dumps({Path(f).stem:[Image.open(f).width//2,Image.open(f).height//2,hashlib.sha1(open(f,"rb").read()).hexdigest()] for f in sorted(glob.glob(O+"*.png"))}))
