import sys,random,math
sys.path.insert(0,'/tmp/gld'); sys.path.insert(0,'/tmp/act'); sys.path.insert(0,'/tmp/cos')
from emb import FAC,hexc,OUT
from PIL import Image
def mix(a,b,t): return tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3))
def banner(key,wc=49,hc=30,cell=8,seed=1):
    random.seed(seed)
    m,d,l=map(hexc,FAC[key]); night=(14,24,46)
    bands=[mix(night,d,0.55),mix(night,m,0.4),mix(night,m,0.7),mix(night,l,0.55),mix(night,l,0.85)]
    im=Image.new('RGB',(wc,hc))
    for j in range(hc):
        t=j/hc; k=min(4,int(t*5*1.1))
        for i in range(wc):
            kk=k
            if (i+j)%2==0 and k<4 and (t*5*1.1-k)>0.55: kk=k+1
            im.putpixel((i,j),bands[kk])
    for _ in range(wc*hc//45):
        x=random.randrange(wc);y=random.randrange(int(hc*0.45)); im.putpixel((x,y),(235,240,250) if random.random()<.3 else mix(bands[3],l,0.7))
    hy=int(hc*0.66)
    for i in range(wc):
        h=hy-int(3*math.sin(i/5.0+seed)+2*math.sin(i/2.7))
        for j in range(h,hc): im.putpixel((i,j),mix(night,d,0.7) if j>h else mix(night,l,0.45))
    fy=int(hc*0.86)
    for j in range(fy,hc):
        for i in range(wc): im.putpixel((i,j),mix(night,d,0.45) if (i//2+j//2)%2==0 else mix(night,d,0.58))
    for i in range(wc): im.putpixel((i,fy),mix(m,(255,255,255),0.15))
    return im.resize((wc*cell,hc*cell),Image.NEAREST)
for k in FAC: banner(k,seed=list(FAC).index(k)+1).save(f'{OUT}/banner-{k}.png')
print('banners ok')
