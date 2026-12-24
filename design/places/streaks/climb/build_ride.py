# The whole climb as an animated picture, one hop a day. Run after build_climb.py: python3 design/places/streaks/climb/build_ride.py
from build_climb import *
from PIL import ImageFont
K=2; VH=196; F20=ImageFont.truetype(str(ROOT/"prototype/map/assets/fonts/Jersey20-Regular.ttf"),14); BIG=ImageFont.truetype(str(ROOT/"prototype/map/assets/fonts/Jersey20-Regular.ttf"),28)
im=Image.open(OUT/"world.png").convert("RGBA"); d=ImageDraw.Draw(im); lab=[]
for n in range(1,31):
    i=KIND(n); s=stone(i); x=round(XS[n-1]-s.width/2); y=BASE(n)+2-s.height
    if 1<n<30: p=puff(STONES[i][1]) if n<19 else dust(STONES[i][1]); im.alpha_composite(p,(max(0,x-7),y+s.height-(5 if n<19 else 3)),(max(0,7-x),0))
    im.alpha_composite(s,(max(0,x),y),(max(0,-x),0)); lab.append((n,XS[n-1],y+s.height/2))
big=im.resize((W*K,HW*K),N); d=ImageDraw.Draw(big)
for n,x,y in lab: d.text((x*K,y*K-1),str(n),INK,F20,anchor="mm")
me,he=person(),suit(body=False); full=suit()
def shot(alt,x,y,n):
    top=min(max(0,round(Y(alt+VH))),HW-VH); o=big.crop((0,top*K,W*K,(top+VH)*K)).convert("RGBA"); s=full if n>=31 else he if n>=22 else me; ox,oy=(10,26) if n<22 else (12,29)
    s=s.resize((s.width*K,s.height*K),N); o.alpha_composite(s,(round((x-ox)*K),round((y-oy-top)*K))); q=ImageDraw.Draw(o); q.text((10,6),f"Day {min(30,n)}",GOLD_ if n>=30 else "#ffffff",BIG,stroke_width=2,stroke_fill=INK); return o.convert("RGB")
GOLD_="#ffce51"; feet=lambda n:(XS[n-1],BASE(n)+2-(STONES[KIND(n)][2]+2)+1); F=[]; cam=lambda n:HW-BASE(n)-78
F.append((shot(cam(1),*feet(1),1),900))
for n in range(2,31):
    (x0,y0),(x1,y1)=feet(n-1),feet(n)
    for t in (.25,.5,.75,1): F.append((shot(cam(n-1)+34*t,x0+(x1-x0)*t,y0+(y1-y0)*t-16*np.sin(np.pi*t),n if t==1 else n-1),50 if t<1 else 170 if n<30 else 900))
F.append((shot(cam(30),*feet(30),31),2600))
P=F[len(F)//2][0]; o=[f for f,_ in F]; o[0].save(H1/"mockups/ride.gif",save_all=True,append_images=o[1:],duration=[t for _,t in F],loop=0,optimize=True)
