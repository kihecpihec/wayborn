import os, math
from PIL import Image, ImageDraw
SRC='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/map-wide.png'
OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/activity'
os.makedirs(OUT,exist_ok=True)
MAP=Image.open(SRC).convert('RGBA')
INK=(22,36,62); GOLD=(255,204,67); FOG=(226,233,239); MINE=(105,215,160); MINE_E=(47,107,74); FR=(127,162,214); FR_E=(47,79,134)
def line_cells(p,q,cs):
    (x0,y0),(x1,y1)=p,q
    a=(int(x0//cs),int(y0//cs)); b=(int(x1//cs),int(y1//cs))
    cells=[]; dx=abs(b[0]-a[0]); dy=abs(b[1]-a[1]); sx=1 if a[0]<b[0] else -1; sy=1 if a[1]<b[1] else -1; err=dx-dy; x,y=a
    while True:
        cells.append((x,y))
        if (x,y)==b: break
        e2=2*err
        if e2>-dy: err-=dy; x+=sx
        if e2<dx: err+=dx; y+=sx*0+sy
    return cells
def poly_cells(pts,cs,W,H):
    cells=set()
    for cy in range(H//cs+1):
        for cx in range(W//cs+1):
            x=(cx+.5)*cs; y=(cy+.5)*cs; inside=False; n=len(pts)
            for i in range(n):
                x1,y1=pts[i]; x2,y2=pts[(i+1)%n]
                if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: inside=not inside
            if inside: cells.add((cx,cy))
    return cells
def bfs_dist(src,cw,ch,cap=14):
    from collections import deque
    d={c:0 for c in src}; q=deque(src)
    while q:
        c=q.popleft()
        if d[c]>=cap: continue
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):
            n=(c[0]+dx,c[1]+dy)
            if 0<=n[0]<cw and 0<=n[1]<ch and n not in d: d[n]=d[c]+1; q.append(n)
    return d
def render(crop,out,segments,zone=None,zone_color='mine',dashed=False,fog=True,fogcells=None,start=None,finish=None,pause=None,scale=1.0,route=True,hl=None,rs=12,ms=1.6):
    x0,y0,w,h=crop
    im=MAP.crop((x0,y0,x0+w,y0+h)).convert('RGBA')
    cs=12
    cw,ch=w//cs+1,h//cs+1
    rc=set(); 
    for seg in segments:
        for p,q in zip(seg,seg[1:]): rc.update(line_cells(p,q,rs))
    # route cells on 8px grid; keep list
    zcells=set()
    if zone is not None:
        if isinstance(zone,dict) and zone.get('band'):
            base=set()
            for seg in segments:
                for p,q in zip(seg,seg[1:]): base.update(line_cells(p,q,cs))
            r=zone['band']
            for (cx,cy) in base:
                for dx in range(-r,r+1):
                    for dy in range(-r,r+1): zcells.add((cx+dx,cy+dy))
        else: zcells=poly_cells(zone,cs,w,h)
    if fog:
        srcc=set((int(x//cs),int(y//cs)) for seg in segments for p in seg for (x,y) in [p])|zcells
        for seg in segments:
            for p,q in zip(seg,seg[1:]): srcc.update(line_cells(p,q,cs))
        d=bfs_dist(list(srcc),cw,ch)
        ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
        for cy in range(ch):
            for cx in range(cw):
                k=d.get((cx,cy),99)
                a=0 if k<=2 else (120 if k<=3 else (190 if k<=5 else 238))
                if a: od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=FOG+(a,))
        im=Image.alpha_composite(im,ov)
    col,edge=(MINE,MINE_E) if zone_color=='mine' else ((78,132,214),FR_E)
    if zcells:
        ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
        for (cx,cy) in zcells:
            od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=col+((80 if dashed else (135 if zone_color=='mine' else 175)),))
        for (cx,cy) in zcells:
            for dx,dy,rect in((1,0,(cs-3,0,cs-1,cs-1)),(-1,0,(0,0,2,cs-1)),(0,1,(0,cs-3,cs-1,cs-1)),(0,-1,(0,0,cs-1,2))):
                if (cx+dx,cy+dy) not in zcells:
                    if dashed and ((cx+cy)%2): continue
                    od.rectangle([cx*cs+rect[0],cy*cs+rect[1],cx*cs+rect[2],cy*cs+rect[3]],fill=(22,36,62,255)); od.rectangle([cx*cs+rect[0]+(1 if rect[0]==0 and rect[2]<cs-1 else 0),cy*cs+rect[1]+(1 if rect[1]==0 and rect[3]<cs-1 else 0),cx*cs+rect[2]-(1 if rect[2]==cs-1 and rect[0]>0 else 0),cy*cs+rect[3]-(1 if rect[3]==cs-1 and rect[1]>0 else 0)],fill=(190,255,220,255) if zone_color=='mine' else (210,225,250,255))
        im=Image.alpha_composite(im,ov)
    if hl:
        ov=Image.new('RGBA',im.size,(0,0,0,0)); od=ImageDraw.Draw(ov)
        for (cx,cy) in hl: od.rectangle([cx*cs,cy*cs,cx*cs+cs-1,cy*cs+cs-1],fill=GOLD+(120,))
        im=Image.alpha_composite(im,ov)
    if route:
        d=ImageDraw.Draw(im)
        cells=[]
        for seg in segments:
            sc=[]
            for p,q in zip(seg,seg[1:]): sc+=line_cells(p,q,rs)
            cells+=sc
        cells=list(dict.fromkeys(cells))
        for (cx,cy) in cells: d.rectangle([cx*rs-4,cy*rs-4,cx*rs+rs+3,cy*rs+rs+3],fill=INK+(255,))
        for (cx,cy) in cells: d.rectangle([cx*rs-1,cy*rs-1,cx*rs+rs,cy*rs+rs],fill=GOLD+(255,))
        for (cx,cy) in cells: d.rectangle([cx*rs-1,cy*rs-1,cx*rs+rs,cy*rs+2],fill=(255,229,140,255))
    d=ImageDraw.Draw(im)
    k=ms
    R_=lambda a,b,c_,e,f: d.rectangle([int(a),int(b),int(c_),int(e)],fill=f)
    if start:
        x,y=start; R_(x-10*k,y-10*k,x+10*k,y+10*k,INK); R_(x-7*k,y-7*k,x+7*k,y+7*k,(255,255,255)); R_(x-3*k,y-3*k,x+3*k,y+3*k,INK)
    if finish:
        x,y=finish
        R_(x-3*k,y-30*k,x+1*k,y+6*k,INK)
        R_(x+1*k,y-30*k,x+26*k,y-8*k,INK); R_(x+3*k,y-28*k,x+24*k,y-10*k,GOLD)
        R_(x+3*k,y-28*k,x+24*k,y-24*k,(255,229,140))
        R_(x-8*k,y+4*k,x+8*k,y+9*k,INK)
    if pause:
        x,y=pause; R_(x-12*k,y-12*k,x+12*k,y+12*k,INK); R_(x-9*k,y-9*k,x+9*k,y+9*k,(255,255,255))
        R_(x-5*k,y-5*k,x-2*k,y+5*k,INK); R_(x+2*k,y-5*k,x+5*k,y+5*k,INK)
    if scale!=1.0: im=im.resize((int(w*scale),int(h*scale)),Image.LANCZOS)
    im.convert('RGB').save(f'{OUT}/{out}.png')
    return im
