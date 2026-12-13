from art import PAL
from PIL import Image
HATS={
'gold-cap':['...ggggg...','..ggggggg..','.gggcgggg..','.gGGGGGGGg.'],
'ranger-hat':['...vvvvv...','...vvLvv...','..ggggggg..','VVVVVVVVVVV'],
'star-beanie':['.....g.....','...aaaaa...','..aaAaaAaa.','.iAiAiAiAi.'],
'straw-hat':['...yyyyy...','...yyyyy...','..TTTTTTT..','yyyyyyyyyyy'],
'goggle-cap':['...BBBBB...','..BBBBBBB..','..BBBBBBB..','.GiGBBBGiG.'],
}
FACE=['.hhsssssshh.'.replace('.hhsssssshh.','.hhssssshh.'),'.hsesssesh.','..sssssss..']
def build(hat='gold-cap',outfit=('n','N','z')):
    M,D,S=outfit
    rows=list(HATS[hat])+['.hhssssshh.','.hsesssesh.','..sssssss..',
     f'.{M}{M}{M}{D}{S}{D}{M}{M}{M}.',f'{M}{M}{M}{M}{D}{S}{D}{M}{M}{M}{M}',f's{D}{M}{M}{D}{S}{D}{M}{M}{D}s',
     '..tttTttt..','..ttt.ttt..','..bb...bb..']
    g=[list(r) for r in rows]
    for r in g: assert len(r)==11,(len(r),''.join(r))
    # pack straps
    for j in (7,8):
        g[j][2]='v'; g[j][8]='v'
    return g
def outline(m):
    w=len(m[0]); g=[['.']*(w+2)]+[['.']+r+['.'] for r in m]+[['.']*(w+2)]
    H=len(g);W=len(g[0]);res=[r[:] for r in g]
    for j in range(H):
        for i in range(W):
            if g[j][i]=='.':
                for dj,di in((1,0),(-1,0),(0,1),(0,-1)):
                    jj,ii=j+dj,i+di
                    if 0<=jj<H and 0<=ii<W and g[jj][ii]!='.': res[j][i]='O';break
    return res
def render(g,scale):
    h=len(g);w=len(g[0]);im=Image.new('RGBA',(w*scale,h*scale),(0,0,0,0));px=im.load()
    for j,r in enumerate(g):
        for i,ch in enumerate(r):
            c=PAL.get(ch)
            if c:
                for y in range(scale):
                    for x in range(scale): px[i*scale+x,j*scale+y]=c+(255,)
    return im
if __name__=='__main__':
    import os
    OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/cosmetics'
    sheet=Image.new('RGBA',(5*300,15*20+20),(30,48,82,255))
    for k,h in enumerate(HATS):
        g=outline(build(h)); sheet.alpha_composite(render(g,20),(k*300+10,10))
    sheet.save('mini2.png')
    print(len(outline(build())),len(outline(build())[0]))
    for name,h in (('default','gold-cap'),('ranger','ranger-hat'),('beanie','star-beanie')):
        render(outline(build(h)),10).save(f'{OUT}/mini-{name}.png')
