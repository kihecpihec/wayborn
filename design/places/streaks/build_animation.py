# Laying a stone, as an animated picture for review. Run after build_streaks.py: python3 design/places/streaks/build_animation.py
from build_mockups import *
from PIL import ImageDraw, ImageFont
import numpy as np
K=3; TOP=24; CH=176; FONT=ImageFont.truetype(str(R/"prototype/map/assets/fonts/Jersey20-Regular.ttf"),20); BIG=ImageFont.truetype(str(R/"prototype/map/assets/fonts/Jersey20-Regular.ttf"),30)
def load(p,k=6): i=Image.open(R/p).convert("RGBA"); return i.resize((round(i.width/k),round(i.height/k)),0) if k>1 else i
def st(i): return load(A+f"stone-{i+1}-{STONES[i][0]}.png")
V=[Image.open(R/A/f"morning-{d}.png").convert("RGB").resize((130,282),0) for d in(4,5)]; POS=stack(); av=Image.open(R/ME).convert("RGBA").resize((63,78),0); burst=Image.open(R/BURST).convert("RGBA").resize((180,180),0); coin=Image.open(R/COIN).convert("RGBA").resize((24,24),0); dust=load(A+"dust.png")
def frame(mist=0,stone=None,ghost=True,laid=False,press=0,hop=0,burst_=0,dust_=0,plus=None):
    b=Image.blend(V[0],V[1],mist).convert("RGBA"); lab=[]
    for i,day in enumerate(WEEK[:4]): x,y=POS[i]; b.alpha_composite(st(i),(x,y+(press if i==3 else 0))); lab.append((day,x,y,i))
    x,y=POS[4]
    if ghost: b.alpha_composite(load(A+"stone-5-next.png"),(x,y)); lab.append(("Today",x,y,4))
    if laid: b.alpha_composite(st(4),(x,y+press)); lab.append(("Thu",x,y+press,4))
    if dust_: d=dust.copy(); d.putalpha(d.getchannel("A").point(lambda a:int(a*dust_))); b.alpha_composite(d,(x-14,y+3))
    o=b.resize((390,846),0)
    if burst_: q=burst.copy(); q.putalpha(q.getchannel("A").point(lambda a:int(a*burst_))); o.alpha_composite(q,(210,306))
    o.alpha_composite(av,(297,438-hop*3))
    if stone: s=st(4); o.alpha_composite(s.resize((s.width*3,s.height*3),0),(round(stone[0]/3)*3,round(stone[1]/3)*3))
    dr=ImageDraw.Draw(o)
    for t,X,Y,i in lab:
        cx,cy=(X+STONES[i][1]/2+1)*3,(Y+STONES[i][2]/2+.6)*3; dr.text((cx,cy),t,INK if t!="Today" else "#4A3D6B",FONT,anchor="mm")
    if plus is not None: o.alpha_composite(coin,(292,round(396-plus))); dr.text((320,round(396-plus)+12),"+15",GOLD,BIG,anchor="lm",stroke_width=2,stroke_fill=INK)
    return o.crop((0,TOP*3,390,(TOP+CH)*3)).convert("RGB")
F=[]; add=lambda ms,**k:F.append((frame(**k),ms)); x0,y0=246,376; x1,y1=POS[4][0]*3,POS[4][1]*3
add(700); add(80,burst_=.5,stone=(x0,y0+6)); add(900,burst_=1,stone=(x0,y0))
for n in range(1,9): t=n/8; add(45,burst_=max(0,1-t*2),stone=(x0+(x1-x0)*t,y0+(y1-42-y0)*t-60*np.sin(np.pi*t)))
add(170,stone=(x1,y1-42)); add(40,stone=(x1,y1-24)); add(70,ghost=False,laid=True,press=1,dust_=1); add(70,ghost=False,laid=True,dust_=.9,hop=2); add(70,ghost=False,laid=True,dust_=.6,hop=4,plus=0); add(70,ghost=False,laid=True,dust_=.3,hop=2,plus=6); add(120,ghost=False,laid=True,plus=10)
for n in range(1,13): add(75,ghost=False,laid=True,mist=n/12,plus=10)
add(2200,ghost=False,laid=True,mist=1,plus=10)
F[0][0].save(OUT/"laying-a-stone.gif",save_all=True,append_images=[f for f,_ in F[1:]],duration=[d for _,d in F],loop=0,optimize=False)
o=Image.new("RGB",(4*400,CH*3)); [o.paste(F[i][0],(k*400,0)) for k,i in enumerate((2,7,14,-1))]; import sys as _s; o.save(_s.argv[1]) if len(_s.argv)>1 else None
