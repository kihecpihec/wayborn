import sys; sys.path.insert(0,'/tmp/act'); sys.path.insert(0,'/tmp/gld')
from PIL import Image, ImageDraw
import render2 as R
from render2 import poly_cells,bfs_dist
OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/guilds/'
MAP=R.MAP
COL={'heron':((78,132,214),(190,215,250)),'northgate':((221,95,71),(250,190,175)),'mossgate':((63,154,107),(170,235,200)),'ember':((224,138,30),(255,215,150))}
def make(name,crop,zones,fog_extra=None,cs=12):
    x0,y0,w,h=crop
    im=MAP.crop((x0,y0,x0+w,y0+h)).convert('RGBA')
    cw,ch=w//cs+1,h//cs+1
    allc=set(); zc=[]
    for key,poly in zones:
        c=poly_cells(poly,cs,w,h); zc.append((key,c)); allc|=c
    d=bfs_dist(list(allc),cw,ch)
    ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
    for cy in range(ch):
        for cx in range(cw):
            k=d.get((cx,cy),99); a=0 if k<=3 else (110 if k<=5 else (185 if k<=8 else 232))
            if a: od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=(226,233,239,a))
    im=Image.alpha_composite(im,ov)
    for key,c in zc:
        col,edge=COL[key]
        ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
        for (cx,cy) in c: od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=col+(150,))
        for (cx,cy) in c:
            for dx,dy,r in((1,0,(cs-3,0,cs-1,cs-1)),(-1,0,(0,0,2,cs-1)),(0,1,(0,cs-3,cs-1,cs-1)),(0,-1,(0,0,cs-1,2))):
                if (cx+dx,cy+dy) not in c:
                    od.rectangle([cx*cs+r[0],cy*cs+r[1],cx*cs+r[2],cy*cs+r[3]],fill=(22,36,62,255))
                    od.rectangle([cx*cs+r[0]+(1 if r[0]==0 and r[2]<cs-1 else 0),cy*cs+r[1]+(1 if r[1]==0 and r[3]<cs-1 else 0),cx*cs+r[2]-(1 if r[2]==cs-1 and r[0]>0 else 0),cy*cs+r[3]-(1 if r[3]==cs-1 and r[1]>0 else 0)],fill=edge+(255,))
        im=Image.alpha_composite(im,ov)
    im.convert('RGB').save(OUT+name+'.png')
# overview: Heron holds three zones (700x236)
make('terr-heron',(300,430,700,236),[('heron',[(60,60),(190,30),(250,110),(200,190),(80,180)]),('heron',[(300,70),(400,50),(450,130),(380,200),(310,170)]),('heron',[(500,40),(620,70),(640,160),(540,190),(480,120)])])
# competition: three factions (700x260)
make('terr-frontier',(380,520,700,260),[('heron',[(70,60),(220,40),(270,130),(210,220),(80,200)]),('northgate',[(300,50),(460,30),(520,120),(440,210),(320,180)]),('mossgate',[(520,80),(650,60),(670,170),(580,230),(500,180)])])
# featured discover: ember watch single zone (700x224)
make('terr-ember',(120,360,700,224),[('ember',[(120,50),(260,30),(330,100),(290,180),(150,190)]),('ember',[(420,70),(540,60),(580,140),(470,190)])])
print('ok')
