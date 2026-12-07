from PIL import Image
OUT='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/goals/'
import os; os.makedirs(OUT,exist_ok=True)
P={'O':(22,20,34),'g':(255,204,67),'G':(224,138,30),'q':(255,236,160),'c':(244,237,225),'b':(140,86,56),'B':(89,55,49),'n':(78,132,214),'N':(47,79,134),'v':(105,215,160),'V':(47,107,74),'r':(221,95,71),'w':(255,255,255),'s':(195,212,234),'a':(127,162,214)}
I={
'compass':["....OOOOOO....","..OOccccccOO..",".OccccrcccccO.",".Occcrrrcccc O".replace(' ',''),"OccccrrrccccO.","Occc.rrr.cccO.".replace('.','c'),"OcccNNgNNcccO.","OcccNNNNNcccO.","OccccNNNccccO.",".OccccNcccccO.",".OccccccccccO.","..OOccccccOO..","....OOOOOO...."],
}
def grid(rows):
    w=max(len(r) for r in rows); return [list(r.ljust(w,'.')) for r in rows]
ART={
'compass':["....OOOOO....","..OOcccccOO..",".OcccccrcccO.",".OccccrrrccO.","OccccrrrccccO","OcccccrcccccO","OcccccgcccccO","OcccccNcccccO","OccccNNNccccO",".OcccNNNcccO.",".OccccNccccO.","..OOcccccOO..","....OOOOO...."],
'boot':["...OOOO......","...ObbO......","...ObbO......","...ObbO......","...ObbbO.....","...ObbbbOO...","..ObbbbbbbOO.",".ObbbbbbbbbbO",".ObqbqbqbbbbO",".OBBBBBBBBBBO","..OOOOOOOOOO."],
'loop':["....OOOOO....","..OOgggggOO..",".OgGO...OGgO.",".OgO.....OgO.","OgO..OOO..OgO","OgO..OrO..OgO","OgO..OrrO.OgO","OgO..OO...OgO",".OgO.O...OgO.",".OgGOO..OGgO.","..OOgggggOO..","....OOOOO...."],
'calendar':[".OO......OO..","OOOOOOOOOOOOO","OrrrrrrrrrrrO","OOOOOOOOOOOOO","OcccccccccccO","OcggcggcggccO","OcccccccccccO","OcggcggcccccO","OcccccccccccO","OOOOOOOOOOOOO"],
'xp':["......O......",".....OgO.....",".....OgO.....","....OgqgO....","OOOOOgqgOOOOO","OgggggqgggggO",".OGgggggggGO.","..OGgggggGO..","..OgggOgggO..",".OgGO...OGgO.",".OO.......OO."],
}
def rend(rows,scale):
    g=grid(rows); h=len(g); w=len(g[0])
    side=max(w,h)+2
    im=Image.new('RGBA',(side*scale,side*scale),(0,0,0,0)); px=im.load()
    ox=(side-w)//2; oy=(side-h)//2
    for j,r in enumerate(g):
        for i,ch in enumerate(r):
            c=P.get(ch)
            if c:
                for y in range(scale):
                    for x in range(scale): px[(i+ox)*scale+x,(j+oy)*scale+y]=c+(255,)
    return im
sheet=Image.new('RGBA',(5*190,190),(22,36,62,255))
for k,(n,rows) in enumerate(ART.items()):
    im=rend(rows,12); im.save(OUT+f'icon-{n}.png'); sheet.alpha_composite(im,(k*190+5,5))
sheet.save('/tmp/gol/icons.png')
