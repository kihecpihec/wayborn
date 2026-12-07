import os, random
from art import *
from PIL import Image, ImageDraw
OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/cosmetics'
os.makedirs(OUT,exist_ok=True)
def save_grid(g,name,scale,pad=1):
    h=len(g); w=len(g[0])
    xs=[i for r in g for i,c in enumerate(r) if c!='.']; ys=[j for j,r in enumerate(g) for c in r if c!='.']
    x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    side=max(x1-x0+1,y1-y0+1)+pad*2
    im=Image.new('RGBA',(side*scale,side*scale),(0,0,0,0)); px=im.load()
    ox=(side-(x1-x0+1))//2; oy=(side-(y1-y0+1))//2
    for j in range(y0,y1+1):
        for i in range(x0,x1+1):
            c=PAL.get(g[j][i])
            if c:
                for y in range(scale):
                    for x in range(scale):
                        px[(i-x0+ox)*scale+x,(j-y0+oy)*scale+y]=c+(255,)
    im.save(f'{OUT}/{name}.png')
# characters
combos={'default':('gold-cap','trail-jacket','daypack'),'preview-ranger':('ranger-hat','trail-jacket','daypack'),'tryon-beanie':('star-beanie','trail-jacket','daypack')}
for k,c in combos.items():
    render(compose(*c),16).save(f'{OUT}/char-{k}.png')
render(compose(*combos['tryon-beanie']),20).save(f'{OUT}/char-tryon-beanie-l.png')
# hat icons
for n,h in HATS.items():
    if n=='none': continue
    g=[r[:] for r in h]+[list('.'*W) for _ in range(0)]
    save_grid(g,f'hat-{n}',12)
# outfit icons
for n in OUTFITS:
    g=compose('gold-cap',n,'daypack')
    icon=[list('.'*W) for _ in range(H)]
    for j in range(15,21):
        for i in range(W):
            ch=g[j][i]
            if ch in 'sk' and n!='rust-poncho': ch='.'
            if ch=='.' : continue
            icon[j][i]=ch
    # remove straps (daypack) by recomputing without front
    g2=compose('gold-cap',n,'daypack')
    save_grid(icon,f'outfit-{n}',12)
# pack icons
TP=['.....OOOOO.....' ,'....O.....O....',
'...OOOOOOOOO...','..OMLLMMMMMMMO..','..OMBMMMMMBMMO..','..OMBMMMMMBMMO..','..ODDDDDDDDDDO..',
'..OMMMMAMMMMMO..','.OMMMMMMMMMMMMO.','OOMMMMMMMMMMMMOO','ODMDDDDDDDDDMDDO','ODMDMMMMMMMDMDDO','ODMDMMMMMMMDMDDO','OODDDDDDDDDDDDOO','.OOMMMMMMMMMMMOO.','..OOOOOOOOOOOOO..']
TP=[r if len(r)==15 else r.center(15,'.')[:15] for r in TP]
def pack_icon(M,D,L,A,B):
    g=[[ch for ch in r] for r in TP]
    g=[[{'M':M,'D':D,'L':L,'A':A,'B':B}.get(ch,ch) for ch in r] for r in g]
    return g
def pad(g,w,h,ox,oy):
    out=[list('.'*w) for _ in range(h)]
    for j,r in enumerate(g):
        for i,ch in enumerate(r):
            out[j+oy][i+ox]=ch
    return out
icons={}
icons['daypack']=pad(pack_icon('v','V','L','g','T'),19,19,2,2)
g=pad(pack_icon('B','D','t','g','T'),19,19,2,2)
for j,s in {0:'OOOOOOOOOOOOOOOOO',1:'O'+'cxX'+'x'*3+'z'+'x'*3+'Xxc'+'O',2:'O'+'xXx'+'x'*3+'z'+'x'*3+'xXx'+'O',3:'OOOOOOOOOOOOOOOOO'}.items():
    for i,ch in enumerate(s): g[j][i+1]=ch
icons['bedroll']=g
g=pad(pack_icon('t','T','y','g','B'),19,19,2,2)
for k in range(10):
    for dx,ch in ((0,'O'),(1,'a'),(2,'a'),(3,'O')):
        j=12-k; i=13+dx+(0 if k<1 else 0)
        if 0<=j<19 and 15+k//5<19 and g[j][min(i,18)]=='.': g[j][min(i,18)]=ch
for j in range(1,13):
    for dx,ch in ((0,'O'),(1,'a'),(2,'i' if j%5==0 else 'a'),(3,'O')):
        if g[j][14+dx if 14+dx<19 else 18]=='.': g[j][min(14+dx,18)]=ch
for j in (3,8): 
    for dx in (1,2): g[j][14+dx]='g'
icons['map-tube']=g
g=pad(pack_icon('n','N','m','g','m'),19,19,2,2)
lan=['.OO.','OGGO','OqgO','OgqO','OqgO','OGGO','.OO.']
for j,s in enumerate(lan):
    for i,ch in enumerate(s):
        if ch!='.': g[8+j][15+i if 15+i<19 else 18]=ch
icons['lantern']=g
for n,g in icons.items(): save_grid(g,f'pack-{n}',12)
# coin
coin=['..OOOO..','.OqqggO.','OqqgGgGO','OqgGggGO','OqgGggGO','OgGggGGO','.OGGGGO.','..OOOO..']
save_grid([list(r) for r in coin],'coin',32,0)
# stage backdrops
def stage(wc,hc,cell,seed,name,plinth=True):
    random.seed(seed)
    im=Image.new('RGB',(wc,hc),(18,32,58)); d=ImageDraw.Draw(im)
    bands=[(14,24,46),(18,32,58),(24,44,80),(32,58,100),(44,76,124)]
    for j in range(hc):
        t=j/hc
        k=min(len(bands)-1,int(t*len(bands)*1.15))
        # ordered dither between bands
        for i in range(wc):
            kk=k
            if (i+j)%2==0 and k<len(bands)-1 and (t*len(bands)*1.15-k)>0.55: kk=k+1
            im.putpixel((i,j),bands[kk])
    for _ in range(wc*hc//60):
        x=random.randrange(wc); y=random.randrange(int(hc*0.5))
        im.putpixel((x,y),(195,212,234) if random.random()<.3 else (127,162,214))
    # hills silhouette
    import math
    hy=int(hc*0.62)
    for i in range(wc):
        h=hy-int(4*math.sin(i/6.0)+3*math.sin(i/3.3+1))
        h=h//1
        for j in range(h,hc): im.putpixel((i,j),(10,18,36) if j>h+1 else (16,32,58))
    # grass floor
    fy=int(hc*0.80)
    for j in range(fy,hc):
        for i in range(wc):
            c=(26,54,66) if (i//2+j//2)%2==0 else (30,62,72)
            if j==fy: c=(63,122,88)
            im.putpixel((i,j),c)
    if plinth:
        cx=wc//2; cy=int(hc*0.865)
        for j in range(-5,6):
            for i in range(-19,20):
                if (i/19)**2+(j/5.2)**2<=1:
                    edge=(i/19)**2+(j/5.2)**2>0.72
                    im.putpixel((cx+i,cy+j),(255,204,67) if edge else ((52,70,108) if (i+j)%2==0 else (44,62,98)))
    im=im.resize((wc*cell,hc*cell),Image.NEAREST); im.save(f'{OUT}/{name}.png')
stage(57,50,12,3,'stage-wardrobe')
stage(65,73,12,7,'stage-detail')
# awning
aw=Image.new('RGBA',(57,10),(0,0,0,0))
for i in range(57):
    c=(255,204,67) if (i//4)%2==0 else (224,138,30)
    for j in range(0,7): aw.putpixel((i,j),c)
    scal= 3 if (i%4) in (1,2) else 2
    for j in range(7,7+scal-1): aw.putpixel((i,j),c)
    aw.putpixel((i,0),(255,229,140))
    aw.putpixel((i,6),(152,105,29))
aw=aw.resize((57*12,10*12),Image.NEAREST); aw.save(f'{OUT}/shop-awning.png')

