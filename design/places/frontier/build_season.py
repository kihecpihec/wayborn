# Draws the season start. Run: python3 design/places/frontier/build_season.py [preview.png]
# One drawn pixel is 4 pt, as on the road of the onboarding, whose last stop this morning continues. Files are 2x.
import sys; from pathlib import Path; sys.path.insert(0,str(Path(__file__).resolve().parent.parent))
from pixel import *
O=art_folder(__file__); W,H=98,114; END="#1c4034"
SKY=[(0,"#3d93d8"),(.35,"#77bfea"),(.65,"#c2e8ee"),(.85,"#fff6d2"),(1,"#fff6d2")]
STOPS=[(17,82),(39,77),(58,70),(41,61),(59,52),(44,43),(52,31)]   # where the league badges hang, Bronze first
rng=np.random.default_rng; I=hx(INK)
im=sky(W,H,[(t*92/H,c) for t,c in SKY[:-1]]+[(1,SKY[-1][1])]); d=ImageDraw.Draw(im)
ell(im,82,27,8,8,"#fff0b8"); ell(im,82,27,6,6,"#fffbe0")
for x,y,w in((4,33,17),(74,44,20),(-5,56,16),(80,60,24)):
    d.rectangle((x,y,x+w,y+1),fill=hx("#ffffff")); d.rectangle((x+3,y-1,x+w-5,y),fill=hx("#ffffff")); d.line((x-2,y+2,x+w-4,y+2),fill=hx("#cfe4ee"))
hills(im,ridge(W,78,16,26,.6),"#83aed0","#e4f2ee"); hills(im,ridge(W,88,9,37,.55),"#5f9bab","#a5d3c2")
# the mountain, lit from the right by the morning sun
top,px=31,im.load(); lj,rj,rl=(ridge(H,0,a,q,z) for a,q,z in((8,78,.8),(8,79,.8),(16,77,.6))); snow=ridge(W,top+15,15,5,.8); s2=ridge(H,0,16,80,.7)
for y in range(top,H):
    hw=4+(y-top)*.86; xl,xr=round(51-hw+lj[y]*min(1,(y-top)/12)),round(51+hw+rj[y]*min(1,(y-top)/12))
    for x in range(max(0,xl),min(W,xr+1)):
        u=x-51-rl[y]; tone=0 if u<-18+s2[y] else 1 if u<0 else 2 if u<17+s2[y] else 3
        c=hx(["#5f739f","#6c82ad","#94a9c9","#a9bcd6"][tone]); k=max(0,min(1,(y-62)/34)); c=mix(c,hx("#6fa79c"),round(k*5)/5*.55)
        if (x*5+y*3)%17==0: c=mix(c,(255,255,255),.12)
        if y<snow[x]: c=hx(["#c3d4ea","#d6e3f3","#ffffff","#f2f8ff"][tone])
        if x in(xl,xr): c=mix(c,hx("#3f5a86"),.6)
        px[x,y]=c
d=ImageDraw.Draw(im)
for (x0,y0),(x1,y1) in zip(STOPS,STOPS[1:]):
    n=max(abs(x1-x0),abs(y1-y0))
    for i in range(n+1):
        if i%4<3: x=round(x0+(x1-x0)*i/n); y=round(y0+(y1-y0)*i/n); d.line((x,y+1,x+1,y+1),fill=hx("#5b6f98")); d.line((x,y,x+1,y),fill=hx("#ffefb0"))
# trees at the foot, the meadow and the road from the onboarding
q=rng(9)
for k,(x,h) in enumerate(((2,17),(9,13),(28,9),(90,17),(97,20),(83,12))): pine(im,x,93-h,95,h*.27,"#2f7050","#72b478",k)
EDGE=ridge(W,92,3,12,.6); hills(im,EDGE,"#61ab58","#aee67c"); px=im.load(); ys=ridge(W,99,2,21,.5); ye=ridge(W,106,2,22,.5); d=ImageDraw.Draw(im)
for x in range(W):
    for y in range(ys[x],ye[x]): px[x,y]=hx("#d9ab74")
    px[x,ys[x]]=hx("#ad8062"); px[x,ys[x]+1]=hx("#ffdfa6"); px[x,ye[x]]=hx("#ad8062")
for _ in range(180): x=int(q.integers(0,W-4)); y=int(q.integers(ys[x]+2,ye[x])); d.line((x,y,x+int(q.integers(0,3)),y),fill=hx("#ffdfa6" if q.random()<.5 else "#ad8062"))
for _ in range(210):
    x=int(q.integers(0,W)); y=int(q.integers(EDGE[x]+1,H-4))
    if not ys[x]-1<=y<=ye[x]+1: d.line((x,y,x,y-int(q.integers(0,3))),fill=hx("#aee67c" if q.random()<.6 else "#2f6244"))
for _ in range(34):
    x=int(q.integers(0,W)); y=int(q.choice([int(q.integers(94,98)),int(q.integers(108,111))])); px[x,y]=hx(["#ffd45c","#ffffff","#ff9ab0"][int(q.integers(0,3))])
# opening day: bunting between two poles, over the start of the trail
def pole(x,y0,y1): d.rectangle((x-1,y0-1,x+2,y1),fill=I); d.rectangle((x,y0,x+1,y1),fill=hx("#a86a40")); d.line((x,y0,x,y1),fill=hx("#d99a58")); d.rectangle((x-1,y0-3,x+2,y0-1),fill=I); d.rectangle((x,y0-2,x+1,y0-2),fill=hx("#ffce51"))
A,B=(69,65),(94,62); pole(A[0],A[1],98); pole(B[0],B[1],98); n=B[0]-A[0]-3
rope=[(A[0]+2+k,round(A[1]+1+(B[1]-A[1])*k/n+5*4*(k/n)*(1-k/n)*.7)) for k in range(n)]
for x,y in rope: d.point((x,y),fill=hx("#5a3a34"))
for j,k in enumerate((2,8,14,20)):   # small flags, five wide, down to a point
    if k+4>=n+2: break
    x,y=rope[min(k,n-1)][0],max(rope[min(k+i,n-1)][1] for i in range(5)); c,l=[("#ff5f52","#ff9a8a"),("#ffce51","#fff0b0"),("#3f8f8a","#8fe0cc"),("#ff5f52","#ff9a8a")][j]
    for r in range(4): d.line((x+(r+1)//2,y+1+r,x+4-(r+1)//2,y+1+r),fill=hx(l if r==0 else c))
for y in range(H-7,H):   # the grass sinks into the page
    for x in range(W):
        if y>=H-3 or (x+y)%2==0: px[x,y]=hx(END)
save(im,"season-morning",8)
# ---- the three ways to play, small scenes on the page (4 pt, 26 x 20)
def part(name,draw):
    p=Image.new("RGBA",(26,20),(0,0,0,0)); draw(p,ImageDraw.Draw(p)); p.resize((26*8,20*8),N).save(O+name+".png"); return p
def grass(d,w=11,y=17):
    for i,c in enumerate(("#aee67c","#61ab58","#2f6244")): d.line((13-w+i,y+i,12+w-i,y+i),fill=hx(c))
def capture(p,d):
    grass(d); loop=[(3,14),(7,11),(13,12),(19,10),(23,13),(20,16),(12,17),(6,17),(3,14)]; d.polygon(loop,fill=hx("#ffe38a")); 
    for a,b in zip(loop,loop[1:]): d.line((a[0],a[1]+1,b[0],b[1]+1),fill=hx("#8a5a20")); d.line((*a,*b),fill=hx("#ffce51"))
    d.rectangle((11,0,13,14),fill=I); d.line((12,1,12,13),fill=hx("#d99a58"))
    for k,w in enumerate((8,8,7,7,6,6)): d.line((13,1+k,13+w,1+k),fill=hx("#ffce51" if k else "#fff0b0")); d.point((14+w,1+k),fill=I)
    d.line((13,0,21,0),fill=I); d.line((13,7,19,7),fill=I)
def stand(p,d):
    grass(d)
    for x,y,c,l in((1,10,"#9fb6d6","#dbe9ff"),(17,12,"#d98a5c","#ffc49a"),(9,6,"#e8a92e","#ffe6a0")):
        d.rectangle((x-1,y-1,x+8,18),fill=I); d.rectangle((x,y,x+7,17),fill=hx(c)); d.line((x,y,x+7,y),fill=hx(l)); d.rectangle((x,y+1,x,17),fill=hx(l))
    for x,y,s in((12,8,"010110010010111"),(4,12,"110001010100111"),(20,13,"111001011001111")):
        for i,b in enumerate(s):
            if b=="1" and y+i//3<18: d.point((x+i%3,y+i//3),fill=I)
def climb(p,d):
    grass(d)
    for y in range(2,18):
        w=1+(y-2)*.62
        for x in range(round(13-w),round(13+w)+1): d.point((x,y),fill=hx(("#eef6ff" if x<13 else "#ffffff") if y<6+(x*7%3) else ("#6c82ad" if x<13 else "#94a9c9")))
        d.point((round(13-w)-1,y),fill=I); d.point((round(13+w)+1,y),fill=I)
    d.line((12,1,14,1),fill=I)
    for a,b in(((7,16),(16,13)),((16,13),(10,10)),((10,10),(14,7))): d.line((*a,*b),fill=hx("#ffce51"))
parts=[part("way-capture",capture),part("way-podium",stand),part("way-climb",climb)]
if len(sys.argv)>1:
    m=Image.new("RGB",(784,1200),hx(END)); m.paste(im.resize((784,912),N),(0,0))
    for i,p in enumerate(parts): q=p.resize((208,160),N); m.paste(q,(30+i*250,950),q)
    m.save(sys.argv[1])
