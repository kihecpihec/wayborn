from PIL import Image
import os
OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/guilds'
os.makedirs(OUT,exist_ok=True)
def hexc(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
FAC={ # main, dark, light
 'heron':('#4e84d6','#2f4f86','#8fb4ee'),
 'northgate':('#dd5f47','#8f2e1c','#f59a85'),
 'mossgate':('#3f9a6b','#245c3f','#7fd1a2'),
 'ember':('#e08a1e','#8a4e0e','#ffc468'),
 'starfall':('#5a63c9','#33387f','#99a0ec'),
 'riverbend':('#2fb3b8','#16666b','#7fdde0')}
SYM={
'heron':["...cc.....","..cccgg...","...cc.....","...cc.....","..ccc.....","..cccccc..",".ccccccccc","..ccccccc.","....c.c...","....c.c...","...cc.cc.."],
'northgate':["c.c.cc.c.c","cccccccccc",".cccccccc.",".cccccccc.",".ccc..ccc.",".ccc..ccc.",".ccc..ccc.",".ccc..ccc.","cccc..cccc"],
'mossgate':["...cccc...","..cccccc..",".cccccccc.",".cccccccc.","..cccccc..","....cc....","....cc....","...cccc..."],
'ember':["....c.....","...cc.....","..ccc.c...","..cccccc..",".ccgggccc.",".cgggggcc.",".cgGGGgcc.","..cgGGgc..","...cccc..."],
'starfall':["....cc....","....cc....","cccccccccc",".cccccccc.","..cccccc..","..cccccc..",".ccc..ccc.",".cc....cc."],
'riverbend':["..........",".cc..cc...","c..cc..cc.","..........",".cc..cc...","c..cc..cc.","..........",".cc..cc...","c..cc..cc."]}
def shield(key):
    m,d,l=map(hexc,FAC[key]); O=(22,20,34); C=(244,237,225); G=(255,204,67); GD=(224,138,30)
    W,H=16,19
    g=[[None]*W for _ in range(H)]
    prof=[14]*12+[12,10,8,6,4,2,0][:7]
    for j in range(H):
        w=prof[j] if j<len(prof) else 0
        if w<=0: continue
        x0=(W-w)//2
        for i in range(x0,x0+w): g[j][i]=m
    # shading
    for j in range(H):
        row=[i for i in range(W) if g[j][i]]
        if not row: continue
        g[j][row[-1]]=d
        if len(row)>2: g[j][row[-2]]=d if j>8 else m
        g[j][row[0]]=l if j<14 else m
    for i in range(W):
        if g[0][i]: g[0][i]=l
    # gold rim bottom? outline
    out=[[None]*W for _ in range(H)]
    for j in range(H):
        for i in range(W):
            if g[j][i]: out[j][i]=g[j][i]
            else:
                for dj,di in((1,0),(-1,0),(0,1),(0,-1)):
                    jj,ii=j+dj,i+di
                    if 0<=jj<H and 0<=ii<W and g[jj][ii]: out[j][i]=O;break
    s=SYM[key]; sh=len(s); sw=len(s[0]); ox=(W-sw)//2; oy=3+ (11-sh)//2
    for j,row in enumerate(s):
        for i,ch in enumerate(row):
            if ch=='.': continue
            col={'c':C,'g':G,'G':GD}[ch]
            if 0<=oy+j<H and 0<=ox+i<W: out[oy+j][ox+i]=col
    return out
def render(g,scale):
    h=len(g);w=len(g[0]);im=Image.new('RGBA',(w*scale,h*scale),(0,0,0,0));px=im.load()
    for j,r in enumerate(g):
        for i,c in enumerate(r):
            if c:
                for y in range(scale):
                    for x in range(scale): px[i*scale+x,j*scale+y]=c+(255,)
    return im
if __name__=='__main__':
    sheet=Image.new('RGBA',(6*210,260),(22,36,62,255))
    for k,key in enumerate(FAC):
        im=render(shield(key),12); im.save(f'{OUT}/emblem-{key}.png'); sheet.alpha_composite(im,(k*210+10,10))
    sheet.save('/tmp/gld/emblems.png'); print(im.size)
