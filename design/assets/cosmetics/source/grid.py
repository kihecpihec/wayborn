from PIL import Image
import numpy as np, collections
src='/home/ismarm/.t3/worktrees/wayborn/t3-72773c2b/design/assets/profile-player-v2.png'
im=Image.open(src).convert('RGBA'); W,H=im.size
cell,ox,oy=53.4,-18,24
cols=int((W-ox)/cell); rows=int((H-oy)/cell)
def sample():
    g=[]
    for j in range(rows):
        r=[]
        for i in range(cols):
            x=int(ox+(i+.5)*cell); y=int(oy+(j+.5)*cell)
            r.append(im.getpixel((min(max(x,0),W-1),min(max(y,0),H-1))) if 0<=x<W and 0<=y<H else (0,0,0,0))
        g.append(r)
    return g
if __name__=='__main__':
    g=sample(); print(cols,rows)
    pal=collections.Counter(p for r in g for p in r if p[3]>128)
    keys={}
    sym="abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
    for k,(c,n) in zip(sym,pal.most_common()): keys[c]=k
    for c,n in pal.most_common(): print(keys[c],c,n)
    for j,r in enumerate(g): print('%2d '%j+''.join(keys[p] if p[3]>128 else '.' for p in r))
