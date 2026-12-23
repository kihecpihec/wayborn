# Pixel-art helpers for the Places scenes. Everything is drawn on a small grid and enlarged with hard edges.
import sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw
HERE=Path(__file__).resolve().parent; D=str(HERE.parent)+"/"; O=""; N=Image.NEAREST
INK="#17131f"
def art_folder(script):
    """Send save() to the art folder beside the calling script."""
    global O; O=str(Path(script).resolve().parent/"art")+"/"; return O
def hx(s): s=s.lstrip("#"); return tuple(int(s[i:i+2],16) for i in(0,2,4))
def spr(p,k): im=Image.open(p if p.startswith("/") else D+p).convert("RGBA"); return im.resize((im.width//k,im.height//k),N) if k>1 else im
def mix(a,b,t): return tuple(int(round(x+(y-x)*t)) for x,y in zip(a,b))
def sky(w,h,stops,step=3):
    im=Image.new("RGB",(w,h)); d=ImageDraw.Draw(im)
    for y in range(0,h,step):
        t=y/h
        for (t0,c0),(t1,c1) in zip(stops,stops[1:]):
            if t0<=t<=t1: d.rectangle((0,y,w,y+step-1),fill=mix(hx(c0),hx(c1),(t-t0)/(t1-t0))); break
    return im
def ridge(w,base,amp,seed,rough=.55):
    r=np.random.default_rng(seed); a=np.zeros(w); n=2; am=1
    while n<w: a+=np.interp(np.arange(w),np.linspace(0,w-1,n+1),r.random(n+1)-.5)*am; am*=rough; n*=2
    return (base+a*amp).round().astype(int)
def hills(im,ys,c,rim=None):
    d=ImageDraw.Draw(im)
    for x,y in enumerate(ys):
        d.line((x,y,x,im.height),fill=hx(c))
        if rim: d.point((x,y),fill=hx(rim))
def pine(im,cx,top,bot,half,c,hi,seed=0):
    r=np.random.default_rng(seed+cx); d=ImageDraw.Draw(im); H=bot-top; tier=max(5,H//7)
    for y in range(top,bot):
        k=(y-top)%tier/tier; w=half*((y-top)/H)*(.55+.45*k)+r.random()*1.2
        d.line((round(cx-w),y,round(cx+w),y),fill=hx(c))
        if hi and k>.6 and w>1.5:
            x=round(cx-w+r.random()*w*.8); d.line((x,y,x+int(r.integers(0,3)),y),fill=hx(hi))
def bushes(im,y0,cols,seed,h=9,flowers=()):
    """leafy foreground band: overlapping clumps, light on top"""
    r=np.random.default_rng(seed); w=im.width; px=im.load()
    for row,(c,hi) in enumerate(cols):
        ys=y0+row*4
        tops=ridge(w,ys,h*.9,seed+row,.75)
        for x in range(w):
            for y in range(max(0,tops[x]),im.height): px[x,y]=hx(c)
        for _ in range(w):
            x=int(r.integers(0,w-2)); y=int(tops[x]+r.integers(0,7))
            if y<im.height-1:
                px[x,y]=hx(hi)
                if r.random()<.5: px[x+1,y]=hx(hi)
                if r.random()<.35 : px[x+1,min(y+1,im.height-1)]=hx(hi)
    for c in flowers:
        for _ in range(5):
            x=int(r.integers(2,w-2)); y=int(r.integers(y0+2,im.height-2)); px[x,y]=hx(c)
def ell(im,cx,cy,rx,ry,c): ImageDraw.Draw(im).ellipse((cx-rx,cy-ry,cx+rx,cy+ry),fill=hx(c))
def glow(im,cx,cy,rx,ry,c,levels=(.10,.12,.16)):
    a=np.asarray(im).astype(float); y,x=np.mgrid[0:im.height,0:im.width]; d=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2)
    for i,l in enumerate(levels):
        e=1-i/len(levels); m=(d<e-.07)|((d<e)&((x+y)%2==0)); a[m]=a[m]*(1-l)+np.array(hx(c))*l
    return Image.fromarray(a.round().astype("uint8"))
def planks(im,box,c,dark,light,step=6,vert=False,seed=1):
    r=np.random.default_rng(seed); d=ImageDraw.Draw(im); x0,y0,x1,y1=box; d.rectangle(box,fill=hx(c))
    for i in range((y0 if not vert else x0),(y1 if not vert else x1)+1,step):
        if vert: d.line((i,y0,i,y1),fill=hx(dark)); d.line((i+1,y0,i+1,y1),fill=hx(light)) if i+1<=x1 else None
        else: d.line((x0,i,x1,i),fill=hx(dark)); d.line((x0,i+1,x1,i+1),fill=hx(light)) if i+1<=y1 else None
    for _ in range((x1-x0)*(y1-y0)//90):
        x=int(r.integers(x0,x1-4)); y=int(r.integers(y0,y1)); L=int(r.integers(2,6))
        if vert: d.line((x,y,x,min(y1,y+L)),fill=hx(dark))
        else: d.line((x,y,min(x1,x+L),y),fill=hx(dark))
def box(im,b,c,line): d=ImageDraw.Draw(im); d.rectangle(b,fill=hx(c),outline=hx(line))
def save(im,name,k): im.resize((im.width*k,im.height*k),N).save(O+name+".png")
