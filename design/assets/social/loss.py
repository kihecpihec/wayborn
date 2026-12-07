import sys; sys.path.insert(0,'/tmp/act')
from PIL import Image, ImageDraw
import render2 as R
from render2 import poly_cells,bfs_dist
OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/social/'
import os; os.makedirs(OUT,exist_ok=True)
def edge(od,c,cs,col,dash=False):
    for (cx,cy) in c:
        for dx,dy,r in((1,0,(cs-3,0,cs-1,cs-1)),(-1,0,(0,0,2,cs-1)),(0,1,(0,cs-3,cs-1,cs-1)),(0,-1,(0,0,cs-1,2))):
            if (cx+dx,cy+dy) not in c:
                if dash and (cx+cy)%2: continue
                od.rectangle([cx*cs+r[0],cy*cs+r[1],cx*cs+r[2],cy*cs+r[3]],fill=col)
def make(name,crop,mine,taken,cs=12):
    x0,y0,w,h=crop
    im=R.MAP.crop((x0,y0,x0+w,y0+h)).convert('RGBA')
    cw,ch=w//cs+1,h//cs+1
    M=poly_cells(mine,cs,w,h); Tk=poly_cells(taken,cs,w,h)&M; keep=M-Tk
    d=bfs_dist(list(M),cw,ch)
    ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
    for cy in range(ch):
        for cx in range(cw):
            k=d.get((cx,cy),99); a=0 if k<=3 else (120 if k<=5 else (195 if k<=7 else 240))
            if a: od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=(226,233,239,a))
    im=Image.alpha_composite(im,ov)
    ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
    for (cx,cy) in keep: od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=(105,215,160,140))
    for (cx,cy) in Tk:
        od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=(221,95,71,150))
        if (cx+cy)%2==0: od.rectangle([cx*cs+3,cy*cs+3,cx*cs+cs-4,cy*cs+cs-4],fill=(143,46,28,120))
    edge(od,keep,cs,(22,36,62,255)); edge(od,Tk,cs,(143,46,28,255))
    im=Image.alpha_composite(im,ov); im.convert('RGB').save(OUT+name+'.png')
make('loss-riverbend',(420,560,700,420),[(120,90),(330,60),(520,110),(560,250),(470,350),(250,360),(130,280)],[(400,40),(600,70),(620,250),(520,380),(380,300)])
make('loss-thumb',(420,560,700,420),[(120,90),(330,60),(520,110),(560,250),(470,350),(250,360),(130,280)],[(400,40),(600,70),(620,250),(520,380),(380,300)])
print('ok')
