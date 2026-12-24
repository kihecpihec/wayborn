# The climb: one tall picture from the castle valley to the moon, 30 steps high, and the space suit. Run: python3 design/places/streaks/climb/build_climb.py
# One drawn pixel is 3 pt, as in the other places. The valley at the bottom is the first hill of the cairn.
import sys; from pathlib import Path; H1=Path(__file__).resolve().parent; sys.path.insert(0,str(H1.parent))
import numpy as np
from PIL import Image, ImageDraw
import build_streaks as S; from build_streaks import hx,px,lerp,mix,sky,glow,ell,ellp,puffs,heap,stone,STONES,GROUND,INK
from pixel import N
from build_hills import R,house,tree,birds,cloud
C_=lambda c:hx(c) if isinstance(c,str) else c
def L3(im,xy,c): ImageDraw.Draw(im).line(xy,fill=C_(c))
def dots(im,c,*p):
    for x,y in p:
        if 0<=x<im.width and 0<=y<im.height: im.putpixel((x,y),C_(c))
OUT=H1/"art"; ROOT=H1.parents[3]; W=130; VIEW=282; STEP=34; DAYS=30; HW=VIEW+STEP*(DAYS-1)
Y=lambda alt:HW-alt                                    # altitude in pixels above the bottom edge
BASE=lambda n:Y(112+STEP*(n-1))                        # where the stone of day n rests
XS=[(66 if n%2==0 else 101 if n%4==1 else 29)+(n*5%4-1 if n<30 else 0) for n in range(1,31)]
KIND=lambda n:(n*2+n//5)%5+1                           # granite, moss, river, sandstone, red
COINS={1:5,3:10,5:15,7:25,10:30,14:40,21:50,30:100}
CLIMB=[(0,"#1f5189"),(.12,"#2a66a6"),(.26,"#3f7fc0"),(.40,"#4a77bd"),(.52,"#4b5ca6"),(.64,"#36388a"),(.76,"#201f5c"),(.88,"#120f38"),(1,"#0a0822")]
def save(im,name,k=6): im.resize((im.width*k,im.height*k),N).save(OUT/f"{name}.png",optimize=True)
def bank(im,cx,y,w,seed,cols,al=1.,amp=6,rows=2):
    """a cloud bank with an open end, heaped around cx"""
    a=np.asarray(im).astype(float); body,lit,sh=(np.array(hx(c),float) for c in cols); q=np.random.default_rng(seed); foot=y+rows*5+4
    for k in range(rows):
        P=[(cx+u*w/2*(1-.12*k),y+k*6+abs(u)**2*7+q.uniform(-2,2),q.uniform(8,13)*(1-.35*abs(u)),q.uniform(5,8)*(1-.35*abs(u))) for u in np.linspace(-1,1,max(3,int(w/11)))]
        a=heap(a,P,body,lit,sh,al,foot=foot)
        a[foot+1:]=np.where(np.arange(a.shape[0])[foot+1:,None,None]>foot,np.asarray(im).astype(float)[foot+1:],a[foot+1:])
    return Image.fromarray(a.round().clip(0,255).astype("uint8"))
def wisp(im,x,y,w,cols): cloud(im,x,y,w,*cols)
def balloon(im,cx,cy):
    d=ImageDraw.Draw(im); ellp(d,cx,cy,15,15,INK); ellp(d,cx,cy,14,14,"#d9604c")
    for x in range(cx-14,cx+15):
        for y in range(cy-14,cy+15):
            if (x-cx)**2+(y-cy)**2<=190:
                s=((x-cx)/max(3,np.sqrt(max(1,200-(y-cy)**2)))*2.6+10)//1%2; c="#ffe6a8" if s else "#e0604c"; c=c if x<cx+7 else ("#e6b86a" if s else "#b5443c"); im.putpixel((x,y),hx(c))
    for i in range(8): L3(im,(cx-9+i,cy+12+i,cx+9-i,cy+12+i),INK if i==7 else "#b5443c")
    L3(im,(cx-4,cy+19,cx-4,cy+25),INK); L3(im,(cx+4,cy+19,cx+4,cy+25),INK); R(im,cx-5,cy+25,cx+5,cy+31,INK); R(im,cx-4,cy+26,cx+4,cy+30,"#c98a4a"); L3(im,(cx-4,cy+28,cx+4,cy+28),"#9a6234"); L3(im,(cx-4,cy+26,cx+4,cy+26),"#e8b878"); R(im,cx-1,cy+20,cx+1,cy+22,"#ffe08a")
def whale(im,wx,wy):
    """back, belly with grooves, fin and tail"""
    top_=[8,6,5,4,3,2,2,1,1,0,0,0,0,0,0,1,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,8,8,7,6,4,2]; bot=[11,13,15,16,17,18,18,19,19,19,19,19,19,18,18,18,17,17,16,16,15,15,14,14,13,13,12,12,11,11,11,10,10,10,10,9,8,5]
    for i,(t_,b_) in enumerate(zip(top_,bot)):
        X_=wx+i; L3(im,(X_,wy+t_-1,X_,wy+b_+1),INK)
        for y in range(t_,b_+1): im.putpixel((X_,wy+y),hx("#5c7fd0" if y<t_+2 else "#3d5bab" if y<b_-(4 if i<20 else 1) else ("#e4ecff" if (y+i//5)%2 else "#b9c8f0")))
    for i,(x,y) in enumerate(((38,3),(39,1),(40,0),(41,-1),(42,-1),(38,-1),(37,-2),(36,-3))): R(im,wx+x,wy+y,wx+x+1,wy+y+1,"#5c7fd0")
    dots(im,"#ffffff",(wx+5,wy+10)); dots(im,INK,(wx+6,wy+10),(wx+5,wy+11)); [L3(im,(wx+14+i,wy+17+i,wx+18+i,wy+17+i),"#2f4890") for i in range(4)]
    for x,y,c in((12,4,"#a9c8ff"),(17,6,"#a9c8ff"),(22,5,"#ffe08a"),(9,7,"#ffe08a"),(27,8,"#a9c8ff")): dots(im,c,(wx+x,wy+y))
def world(movers=True):
    im=Image.new("RGB",(W,HW),"#0a0822"); d=ImageDraw.Draw(im); top=HW-VIEW; q=np.random.default_rng(3)
    for y in range(0,top+3,3):
        t=(top-y)/top
        for (t0,c0),(t1,c1) in zip(CLIMB,CLIMB[1:]):
            if t0<=t<=t1: d.rectangle((0,y,W,y+2),fill=mix(hx(c0),hx(c1),(t-t0)/(t1-t0))); break
    low=S.ledge(S.morning(7),7); im.paste(low,(0,top)); d=ImageDraw.Draw(im)
    # stars come out between day 12 and day 20
    for _ in range(460):
        x,y=int(q.integers(0,W)),int(q.integers(0,Y(470))); alt=HW-y; k=min(1,max(0,(alt-470)/330))
        if q.random()<k*.85: im.putpixel((x,y),mix(im.getpixel((x,y)),(255,255,255),float(q.uniform(.25,.95))*(.5+.5*k)))
    for x,alt in((14,760),(118,800),(60,846),(20,930),(108,1000),(12,1120),(52,1236),(92,1246),(24,1215)):
        y=Y(alt); dots(im,"#ffffff",(x,y)); dots(im,"#c9d4ff",(x-1,y),(x+1,y),(x,y-1),(x,y+1))
    WC=("#dfeaf6","#ffffff","#a9c3e2"); WARM=("#f3dfe6","#fff7ef","#c8a9cb"); LAV=("#a99bd6","#dccff5","#7a6db4")
    # 1 · birds, a kite and the first clouds over the valley (days 3 to 8)
    im=bank(im,112,Y(306),66,4,WC); im=bank(im,8,Y(352),56,7,WC)
    birds(im,"#eaf2ff",(30,Y(268)),(38,Y(273)),(46,Y(267)),(24,Y(276)))
    d=ImageDraw.Draw(im); kx,ky=108,Y(352); d.polygon([(kx,ky-9),(kx+7,ky),(kx,ky+10),(kx-7,ky)],fill=hx(INK)); d.polygon([(kx,ky-7),(kx+5,ky),(kx,ky+8),(kx-5,ky)],fill=hx("#e0604c")); d.polygon([(kx,ky-7),(kx+5,ky),(kx,ky)],fill=hx("#ffce51")); d.polygon([(kx,ky+8),(kx-5,ky),(kx,ky)],fill=hx("#ffce51"))
    for i in range(18): dots(im,"#f7ead8",(kx+round(np.sin(i*.7)*2),ky+10+i));
    for i in(4,9,14): R(im,kx-2+round(np.sin(i*.7)*2),ky+10+i,kx+2+round(np.sin(i*.7)*2),ky+10+i,"#ffce51" if i!=9 else "#e0604c")
    # 2 · the sea of clouds, and a balloon above it (days 8 to 12)
    a=np.asarray(im).astype(float)
    for k,(alt,seed,al) in enumerate(((446,11,.8),(436,19,1.),(424,27,1.),(410,35,1.))):
        P=[(cx,cy,rx,ry) for cx,cy,rx,ry in puffs(seed,Y(alt),8) if not(46+k*4<cx<78-k*2 and k<2)]; a=heap(a,P,*(np.array(hx(c),float) for c in WC),al,foot=Y(388))
    im=Image.fromarray(a.round().clip(0,255).astype("uint8")); im=bank(im,20,Y(400),70,12,WC,rows=2); im=bank(im,110,Y(392),60,13,WC,rows=2)
    if movers: balloon(im,24,Y(530))
    # 3 · floating islands (days 13 to 18)
    def island(cx,alt,w,h,seed):
        y0=Y(alt); r=np.random.default_rng(seed)
        for x in range(-w//2,w//2+1):
            u=abs(x)/(w/2); dep=round(h*(1-u**1.7)+r.integers(0,3)); X=cx+x
            if not 0<=X<W: continue
            for y in range(y0,y0+dep+2): im.putpixel((X,y),hx(INK if y>y0+dep else "#7d6a88" if x<w*.12 and (y//3+x//4)%3 else "#5c4d72" if x>=w*.12 else "#9a87a0"))
            for y in range(y0,y0+3+(x%3==0)+(x%5==0)): im.putpixel((X,y),hx("#5fa35a"))
            dots(im,"#b9df7a",(X,y0)); dots(im,"#3f7d50",(X,y0+4)) if x%4==0 and dep>6 else None
        return y0
    y0=island(106,574,48,24,5); house(im,100,y0-9,12,9,"#f3e4cf","#fffaf0","#b5483f","#e07a5a"); R(im,109,y0-18,110,y0-12,"#7a3340"); [R(im,109+i,y0-22-i*4,111+i,y0-21-i*4,px(lerp("#cfd8ee","#8fa3d6",i/3))) for i in range(3)]
    ImageDraw.Draw(im); R(im,92,y0-10,93,y0-1,"#5a3340"); dd=ImageDraw.Draw(im); [ellp(dd,92+a_,y0-13+b_,r_,r_,c) for a_,b_,r_,c in((0,0,6,"#2f6b52"),(-1,-1,5,"#4f9a5c"),(-2,-3,3,"#8cc868"))]
    for y in range(y0+1,y0+74):                                      # the brook falls off the edge and turns to spray
        t=(y-y0)/74; x=122+round(t*2)
        if (y*7)%10/10>t*1.1-.1: L3(im,(x,y,x+2-(t>.5),y),mix(im.getpixel((min(W-1,x),y)),hx("#bfe9f6"),1-t*.8)); dots(im,"#ffffff",(x+(y%3>0),y)) if y%4==0 and t<.7 else None
    y1=island(18,662,36,18,8)
    for i,(x,h) in enumerate(((10,10),(17,15),(25,8))): S.pine(im,x,y1-h,y1,4,"#2f5f5c","#7cc49a",i)
    y2=island(122,690,20,10,9)
    im=bank(im,16,Y(604),46,21,WARM,.9); im=bank(im,118,Y(640),40,22,LAV,.85,rows=1)
    # 4 · a whale that swims through the evening, then the northern lights (days 18 to 24)
    a=np.asarray(im).astype(float); X=np.arange(W)
    for base,amp,ph,col,tall,k in((752,8,.4,"#59f0b0",44,.75),(778,7,2.1,"#7fd6ff",34,.65),(800,6,4.0,"#c79bff",30,.6)):
        line=Y(base)+amp*np.sin(X*.055+ph)+2.5*np.sin(X*.13+ph*2)
        for x in range(W):
            for y in range(int(line[x])-tall,int(line[x])+3):
                u=(line[x]-y)/tall; f=(1-u)*(.62+.38*np.sin(x*.9+ph)*np.sin(x*.31)) if u>=0 else .5; f=max(0,min(1,f))//.2*.2; a[y,x]=a[y,x]*(1-k*f*.8)+np.array(hx(col))*k*f*.8
    im=Image.fromarray(a.round().clip(0,255).astype("uint8"))
    if movers: whale(im,6,Y(736))
    im=bank(im,30,Y(704),64,31,LAV,.9,rows=1)
    # 5 · space (days 24 to 29): a satellite, a ringed planet, a rocket and a comet
    im=glow(im,30,Y(905),70,46,"#a24fb0",(.05,.07,.09)); im=glow(im,104,Y(980),60,60,"#3a62c8",(.06,.07,.08)); d=ImageDraw.Draw(im)
    sx,sy=112,Y(872); R(im,sx-3,sy-3,sx+3,sy+3,INK); R(im,sx-2,sy-2,sx+2,sy+2,"#e6e2f0"); L3(im,(sx-2,sy+2,sx+2,sy+2),"#a79fc4")
    for x0 in(sx-13,sx+5): R(im,x0,sy-3,x0+8,sy+2,INK); R(im,x0+1,sy-2,x0+7,sy+1,"#3f7fd0"); [L3(im,(x0+i,sy-2,x0+i,sy+1),"#8fc6ff") for i in(1,4,7)]
    L3(im,(sx,sy-7,sx,sy-3),"#e6e2f0"); dots(im,"#ff6a5a",(sx,sy-8))
    cx,cy=20,Y(966); ellp(d,cx,cy,12,12,INK); 
    for x in range(cx-11,cx+12):
        for y in range(cy-11,cy+12):
            if (x-cx)**2+(y-cy)**2<=125: im.putpixel((x,y),hx(("#f5b06a","#e88a5c","#ffd39a","#d9705c")[((y-cy)+(x-cx)//6+30)//4%4] if (x-cx)+(y-cy)<9 else "#a34a5e"))
    for i in range(-21,22):
        y=cy+round(i*-.32); e=abs(i)>9 or i*-.32>0
        if abs(i)>11 or i%99>-1:
            yy=y+round(3.2*np.sqrt(max(0,1-(i/21)**2))); x=cx+i
            if 0<=x<W: dots(im,"#ffe9b8",(x,yy)); dots(im,"#c99a8a",(x,yy+1))
            yb=y-round(3.2*np.sqrt(max(0,1-(i/21)**2)))
            if 0<=x<W and (x-cx)**2+(yb-cy)**2>140: dots(im,"#c99a8a",(x,yb))
    rx,ry=112,Y(958)
    for i,w in enumerate((0,1,2,2,3,3,3,3,3,3,3,3)): L3(im,(rx-w-1,ry+i,rx+w+1,ry+i),INK); L3(im,(rx-w,ry+i,rx+w,ry+i),"#f6f0fa"); L3(im,(rx+max(0,w-1),ry+i,rx+w,ry+i),"#c4b6dc")
    R(im,rx-1,ry+5,rx+1,ry+7,"#2f5fa8"); dots(im,"#bfe4ff",(rx-1,ry+5)); L3(im,(rx-2,ry+1,rx+2,ry+1),"#e0604c"); L3(im,(rx-1,ry,rx+1,ry),"#e0604c")
    for s in(-1,1): d.polygon([(rx+s*4,ry+7),(rx+s*7,ry+13),(rx+s*4,ry+12)],fill=hx("#e0604c"),outline=hx(INK))
    for i in range(12): w=3-i//4; L3(im,(rx-w,ry+13+i,rx+w,ry+13+i),mix(im.getpixel((rx,ry+13+i)),hx("#ffce51" if i<5 else "#f0803c"),1-i/13)); dots(im,"#fff6d0",(rx,ry+13+i)) if i<5 else None
    for i in range(26): x,y=100-i,Y(1206)+i//2; dots(im,mix(im.getpixel((x,y)),(200,230,255),1-i/26),(x,y)) if i else R(im,x-1,y-1,x+1,y+1,"#ffffff"); dots(im,mix(im.getpixel((x,y+1)),(150,190,255),.6-i/50),(x,y+1)) if 1<i<20 else None
    # 6 · the moon, small enough to walk around (day 30)
    cx,Rm=65,60; ty=BASE(30)-1; cy=ty+Rm; im=glow(im,cx,cy,Rm*1.28,Rm*1.28,"#cfd4ff",(.07,.08,.10)); pxs=im.load()
    CR=[(-26,16,9),(20,34,11),(-8,46,7),(34,8,6),(4,74,10),(-34,52,6),(30,70,7),(-20,88,6),(14,12,4),(44,46,5)]
    for y in range(cy-Rm-1,cy+Rm+2):
        for x in range(cx-Rm-1,cx+Rm+2):
            r=np.hypot(x-cx,y-cy)
            if r<=Rm+.6 and 0<=x<W:
                nx,ny=(x-cx)/Rm,(y-cy)/Rm; k=-.42*nx-.62*ny+.66*np.sqrt(max(0,1-nx*nx-ny*ny))+((x+y)%2)*.035; c="#f1eefa" if k>.93 else "#e1dcef" if k>.74 else "#cbc4e0" if k>.48 else "#aea5cf" if k>.2 else "#8f86b6"
                if r>Rm-.6: c="#ffffff" if y<cy-6 else "#8a81b4"
                pxs[x,y]=hx(c)
    for ox,oy,r in CR:
        X_,Y_=cx+ox,ty+oy
        for y in range(Y_-r,Y_+r+1):
            for x in range(X_-r,X_+r+1):
                u=np.hypot((x-X_),(y-Y_)*1.5)
                if u<=r and np.hypot(x-cx,y-cy)<Rm-2 and 0<=x<W: pxs[x,y]=hx("#8f86b8" if (y-Y_)<-r*.25 and u>r*.5 else "#b0a7cf" if u<r-1.3 else "#f0ecfa" if y>Y_ else "#9a91c2")
    # the Earth, far below you by now
    ex,ey,er=103,Y(1172),13; im=glow(im,ex,ey,24,24,"#7fc4ff",(.08,.12,.16)); pxs=im.load(); E=np.random.default_rng(12)
    land=[(-5,-5,5,4),(-2,1,4,5),(6,3,4,4),(4,-8,4,2),(-9,4,2,3)]
    for y in range(ey-er,ey+er+1):
        for x in range(ex-er,ex+er+1):
            if np.hypot(x-ex,y-ey)<=er+.3 and 0<=x<W:
                L_=any(((x-ex-a_)/p)**2+((y-ey-b_)/q_)**2<=1 for a_,b_,p,q_ in land); sh=(x-ex)*.6+(y-ey)*.7>7
                c=("#5fae5e","#357a5a") if L_ else ("#3f8fe0","#28549f"); w=((y-ey)+round(2*np.sin((x-ex)*.5)))in(-3,5,9) and (x*5+y)%7<5; pxs[x,y]=hx("#ffffff" if w and not sh else "#a9b9dc" if w else c[sh])
    # a flag with the Wayborn gold, and the rabbit in the moon
    fx=26; fy=round(cy-np.sqrt(Rm**2-(fx-cx)**2)); L3(im,(fx,fy-22,fx,fy+1),INK); L3(im,(fx+1,fy-22,fx+1,fy+1),"#f3f0fb")
    for i in range(11): L3(im,(fx+2+i,fy-21+(i%4==2),fx+2+i,fy-14+(i%4==2)-(i>8)),"#ffce51" if i%5 else "#e3a93c"); 
    L3(im,(fx+2,fy-22,fx+12,fy-22),INK); L3(im,(fx+2,fy-13,fx+11,fy-13),INK); R(im,fx+5,fy-19,fx+8,fy-16,"#b9742c"); dots(im,"#fff6d0",(fx+6,fy-18))
    bx=97; by=round(cy-np.sqrt(Rm**2-(bx-cx)**2))+1; B=["..k..k...","..wk.wk..","..wk.wk..","..wwwwk..",".wwowwok.",".wwwpwwk.","..wwwwk..",".wwwwwwk.","wwwwwwwwk","wwwwwwwwk",".ww..wwk."]
    for j,row in enumerate(B):
        for i,c in enumerate(row):
            if c!=".": im.putpixel((bx-4+i,by-len(B)+j),hx({"k":"#8a81b4","w":"#ffffff","o":INK,"p":"#ff9fb4"}[c]))
    return im
def little_moon(r):
    im=Image.new("RGBA",(2*r+3,2*r+3),(0,0,0,0)); c=r+1
    for y in range(im.height):
        for x in range(im.width):
            if np.hypot(x-c,y-c)<=r+.2: im.putpixel((x,y),hx("#fffdf2" if (x-c)*.6+(y-c)*.7<r*.35 else "#d5cfe8")+(255,))
    for a,b in((-.35,-.1),(.2,.35),(.1,-.45)):
        x,y=round(c+a*r),round(c+b*r); 
        if r>3: im.putpixel((x,y),hx("#c9c2e0")+(255,)); im.putpixel((min(im.width-1,x+1),y),hx("#c9c2e0")+(255,))
    return im
def puff(w):
    """the little cloud every stone rests on"""
    h=9; a=np.zeros((h+6,w+16,3)); m=Image.new("RGBA",(w+16,h+6),(0,0,0,0)); d=ImageDraw.Draw(m)
    for i,(u,r) in enumerate(((-.42,4),(.4,4),(-.15,5),(.16,5))): x=w/2+8+u*w; d.ellipse((x-r*1.7,4-r*.4+2,x+r*1.7,4+r*1.1+2),fill=hx("#b9cbe8")+(255,))
    for i,(u,r) in enumerate(((-.42,4),(.4,4),(-.15,5),(.16,5))): x=w/2+8+u*w; d.ellipse((x-r*1.7,3-r*.4+2,x+r*1.7,3+r*.8+2),fill=hx("#f4f8ff")+(255,))
    return m
def dust(w):
    m=Image.new("RGBA",(w+16,16),(0,0,0,0)); q=np.random.default_rng(w)
    for _ in range(26): x,y=int(q.normal(w/2+8,w*.26)),int(abs(q.normal(0,4))); m.putpixel((min(w+15,max(0,x)),min(15,y+1)),hx(("#ffe08a","#c9a6ff","#8fd6ff","#ffffff")[int(q.integers(0,4))])+(230,))
    return m
# ---- the space suit, on the same 21 by 26 body as every other outfit
WH,LI,SH,DK,OR="#e6e4f0","#ffffff","#b4aecb","#7f779c","#f0803c"
def person(name="gold_cap__trail_jacket__daypack"): i=Image.open(ROOT/f"prototype/map/assets/ui/avatar/large/{name}.png").convert("RGBA"); return i.resize((21,26),N)
def suit(helmet=True,body=True,hat=False):
    """the glass helmet shows the face and the hair. Returned on 25 by 30 so the helmet has room."""
    p=person(); o=Image.new("RGBA",(25,30),(0,0,0,0)); g=lambda x,y,c:o.putpixel((x+2,y+3),hx(c)+(255,)); K="#211416"
    for y in range(26):
        for x in range(21):
            c=p.getpixel((x,y))
            if c[3]: o.putpixel((x+2,y+3),c)
    if not hat:                                                      # hair instead of the cap
        for y in range(1,9):
            for x in range(21):
                if p.getpixel((x,y))[3]: o.putpixel((x+2,y+3),(0,0,0,0))
        H=["......kkkkkkkk.......",".....khhhhhhhhk......","....khhlllhhhhhk.....","....khllhhhhhhhk.....","...khhhhhhhhhhhhk....","...khhhhhhhhhhhhk....","...khhhhhhhhhhhhhk...","...khhhkhhhkhhhhhk..."]
        for j,row in enumerate(H):
            for i,c in enumerate(row):
                if c!=".": g(i,1+j,{"k":K,"h":"#2e2936","l":"#544a63"}[c])
    if body:
        B=["......kwwoowwoowwk...",".....kwlwwdddwwswk...","....klwwdcybgdwswsk..","....klwkdrccgdkwssk..","....kwwkwdddwskwssk..","....kooklwwwwskook...",".....kkklwwwwskkk....","......kwwwkwwsk......","......kwwskwwsk......","......kddk.kddk......",".....kdddk.kdddk....."]
        pal={"k":K,"w":WH,"l":LI,"s":SH,"d":DK,"o":OR,"c":"#3a3560","y":"#ffce51","b":"#59d0f0","g":"#7ae08a","r":"#ff6a5a"}
        for y in range(15,26):
            for x in range(21): o.putpixel((x+2,y+3),(0,0,0,0))
        for j,row in enumerate(B):
            for i,c in enumerate(row):
                if c!=".": g(i,15+j,pal[c])
    if helmet:
        cx,cy,r=12,12.2,11.2
        for y in range(30):
            for x in range(25):
                u=np.hypot(x-cx,(y-cy)*1.02)
                if u<=r+.45 and y<20:
                    c=o.getpixel((x,y))
                    if u>r-.6: o.putpixel((x,y),hx("#cfe6ff" if x+y<20 else "#8fa9d6")+(255,))
                    elif c[3]==0: o.putpixel((x,y),(150,196,240,84))
                    else: o.putpixel((x,y),mix(c[:3],(190,225,255),.10)+(255,))
        for x,y in((6,5),(5,6),(5,7),(4,8),(7,4),(4,9)): o.putpixel((x,y),(255,255,255,255))
        for x in range(5,20): o.putpixel((x,19),hx(SH)+(255,)); o.putpixel((x,18),hx(LI if x<13 else WH)+(255,))
        o.putpixel((4,18),hx(K)+(255,)); o.putpixel((20,18),hx(K)+(255,)); o.putpixel((4,19),hx(K)+(255,)); o.putpixel((20,19),hx(K)+(255,))
    return o
RABBIT=["..k..k...","..wk.wk..","..wk.wk..","..wwwwk..",".wwowwok.",".wwwpwwk.","..wwwwk..",".wwwwwwk.","wwwwwwwwk","wwwwwwwwk",".ww..wwk."]
def rabbit():
    o=Image.new("RGBA",(11,13),(0,0,0,0)); c={"k":"#a9a0c6","w":"#ffffff","o":INK,"p":"#ff9fb4"}
    for j,row in enumerate(RABBIT):
        for i,v in enumerate(row):
            if v!=".": o.putpixel((i+1,j+1),hx(c[v])+(255,))
    p=o.copy()
    for y in range(13):
        for x in range(11):
            if not p.getpixel((x,y))[3] and any(0<=x+a<11 and 0<=y+b<13 and p.getpixel((x+a,y+b))[3] for a,b in((1,0),(-1,0),(0,1),(0,-1))): o.putpixel((x,y),hx(INK)+(255,))
    return o
def parachute():
    im=Image.new("RGBA",(46,34),(0,0,0,0)); d=ImageDraw.Draw(im)
    for x in range(46):
        u=(x-22.5)/22; h=round(20*np.sqrt(max(0,1-u*u)))
        for y in range(20-h,21-(1 if (x//9)%2 else 0)): im.putpixel((x,y),hx(INK if y==20-h or x in(0,45) or y>=20 else (("#e0604c","#fff1d2")[(x//9)%2] if x<32 else ("#b5443c","#dcc09a")[(x//9)%2]))+(255,))
    for x0,x1 in((2,20),(13,21),(32,24),(43,25)): d.line((x0,20,x1,33),fill=hx("#4a3a50")+(255,))
    return im
PANEL=[(1,("#fdeedd","#fffdf2","#e3c4c6")),(8,("#e9f1fa","#ffffff","#b4cbe6")),(14,("#efe2ee","#fff8f4","#c9adcf")),(19,("#37306f","#5a4f9c","#251f55")),(24,("#1b1645","#3a3178","#110d30"))]
def panel(n): return [c for d,c in PANEL if n>=d][-1]
def tone(alt):
    t=max(0,min(1,(alt-VIEW)/(HW-VIEW))) if alt>VIEW else 0
    for (t0,c0),(t1,c1) in zip(CLIMB,CLIMB[1:]):
        if t0<=t<=t1: return mix(hx(c0),hx(c1),(t-t0)/(t1-t0))
def view(im,n,at=193,lower=0,haze=True):
    """what you see after laying the stone of day n. What is higher up stays in haze behind the title until you get there"""
    b0=STEP*(max(1,n)-1)-lower; v=im.crop((0,HW-VIEW-b0,W,HW-b0)); a=np.asarray(v).astype(float); b,l,s=(np.array(hx(c),float) for c in panel(n))
    if haze:
        for y in range(76):
            e=48 if n==30 else 58; k=.93 if y<e else max(0,.93*(1-((y-e)//4+1)/5.5)); a[y]=a[y]*(1-k)+np.array(tone(b0+VIEW-y//3*3),float)*k
    a=heap(a,puffs(912+n,at-3,7),b*.93+s*.07,l,s,1.); a=heap(a,puffs(925+n,at+6,6),b,l,b*.7+s*.3,1.); a[at+13:]=b
    return Image.fromarray(a.round().clip(0,255).astype("uint8"))
if __name__=="__main__":
    im=world(); save(im,"world",1); im.save(OUT/"world.png")
    for n in (1,3,4,10,14,15,16,21,22,27): save(view(im,n),f'view-{n}')
    save(view(im,30,at=206,lower=30),'view-30')
    import build_hills; from build_hills import bay_day; build_hills.pile=lambda *a:Image.new('RGBA',(13,2),(0,0,0,0))
    save(bay_day(7),"start-bay"); m=im.crop((0,Y(1212),W,Y(1052))); save(m,"moon-backdrop")
    for r in range(3,12): save(little_moon(r),f"moon-{r}")
    for i in range(1,6): save(puff(STONES[i][1]),f"puff-{i+1}"); save(dust(STONES[i][1]),f"dust-{i+1}")
    save(suit(),"suit",16); save(suit(body=False,hat=False),"helmet-only",16); save(suit(helmet=False),"suit-open",16); save(parachute(),"parachute"); save(rabbit(),"rabbit")
