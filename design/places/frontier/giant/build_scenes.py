# The giant, second pass: the first three as large as they fit, and the stones that switch the place. Run: python3 design/places/frontier/giant/build_scenes.py
import stone as S; from stone import *; O=art_folder(__file__); ROOT=S.H0.parents[3]
STONE=("#151d2a","#2b3a48","#48606b","#6d8a8e","#9bb5b0","#cfe0d2"); SILVER=("#121a34","#2d4070","#5470a6","#86a5d2","#bcd6f0","#f2f9ff"); GOLDS=("#2a1420","#6b3a26","#a8692a","#d99a35","#f5cb58","#fff3b8"); ALPINE=("#1c1c38","#3a3d66","#5c6594","#8d9ac2","#c0cbe6","#f4f8ff"); SNOW=("#b9c8ea","#e4ecfb","#ffffff")
M1=("#4a2417","#a8692a","#dd9f38","#f7c548","#ffdc72","#fff6c8"); M2=("#1f2636","#5d6a80","#8b99ad","#b4c0ce","#d6dfe8","#ffffff"); M3=("#3a1a12","#a35a34","#cd8149","#e5a06a","#f5c596","#ffe8cc")   # gold, silver and bronze for the first three
GREEN=dict(sky_=[(0,"#0c2530"),(.3,"#164450"),(.55,"#2f7672"),(.8,"#7fb99a"),(1,"#7fb99a")],cols=((104,14,"#3f8580","#4f9890",3,9),(126,12,"#1f5555","#2f6e68",5,14)),misty="#a9d8b8",rays="#fff0b0"); BLUE=dict(sky_=[(0,"#111a40"),(.3,"#22396f"),(.55,"#4a74ad"),(.8,"#a3cbe6"),(1,"#a3cbe6")],cols=((96,14,"#5c88bb","#6f9bca",3,9),(116,12,"#2e4f86","#4069a0",5,14)),misty="#cfe6f5",rays="#f4fbff")
AMBER=dict(sky_=[(0,"#2a1430"),(.3,"#5c2a48"),(.55,"#a8564c"),(.8,"#f0ae6a"),(1,"#f0ae6a")],cols=((96,14,"#b4685a","#c67a62",3,9),(116,12,"#6e3448","#874452",5,14)),misty="#ffd9a0",rays="#fff0c0")
def beams(im,cx,cy,c,t=.13):
    """Quiet rays of light behind whoever leads."""
    a=(np.arctan2(S.Y-cy,S.X-cx)/np.pi*9)%1; d=np.sqrt((S.X-cx)**2+(S.Y-cy)**2); im=blend(im,(a<.5)&(d<96)&(S.DITH<(1.25-d/96)*1.3),c,t)
    for q in np.linspace(.15,.95,5): im=blend(im,S.DITH<(1.05-q-d/48)*2.6,c,.10)
    return im
def alps(seed=4):
    im=sky(W,S.H,[(0,"#1a1a42"),(.28,"#3d3672"),(.5,"#8a5f9c"),(.68,"#e6a0a8"),(.8,"#ffd3b0"),(1,"#ffd3b0")]); r=np.random.default_rng(seed); xs=np.arange(W)
    for peaks,c,lo,snow in((((18,84),(50,70),(65,62),(82,71),(116,80)),"#6a6aa4","#54548c","#f4e4ee"),(((-4,104),(30,112),(100,108),(134,98)),"#4a4a80","#3c3c6e","#cfcdea")):
        y=np.min([py+np.abs(xs-px)*(1.05+.2*np.sin(px)) for px,py in peaks],0)+r.random(W)*2; side=np.array([xs[i]>min(peaks,key=lambda p:p[1]+abs(i-p[0])*1.1)[0] for i in range(W)]); Yt=S.Y-y[None,:]
        im=paint(im,Yt>=0,c); im=paint(im,(Yt>=0)&side[None,:],lo); cap=(Yt>=0)&(Yt<11+4*np.sin(S.X*.9)+3*np.sin(S.X*.37))&(y[None,:]<98); im=paint(im,cap,snow); im=blend(im,cap&side[None,:],lo,.35)
    im=mist(im,104,150,"#ffe6e0",9,.35); return im
def top3(name,bg,ramp,eyes,plants,end_,extra=None,ray="#fff0b0"):
    S.size(186); im=beams(bg(),65,72,ray); im=shoulders(im,ramp,5,156,True,plants); im=head_(im,65,102,56,60,ramp,21,eyes,0,True,24,plants,True,M1)
    if extra: extra(im)
    im=hand(im,21,136,32,M2,31,False,True,plants,.6); im=hand(im,109,143,32,M3,47,True,True,plants,.6); crown(im,65,36); save(S.end(im,end_),name,6)
def snowfall(im):
    r=np.random.default_rng(8); d=ImageDraw.Draw(im)
    for _ in range(60):
        x,y=int(r.integers(0,W)),int(r.integers(38,102))                                # none over names
        d.point((x,y),fill=(255,255,255))
top3("maribor",lambda:forest(**GREEN),STONE,("#fffbe0","#ffce51"),G,"#10282a",lambda im:tree(im,88,104)); top3("slovenia",alps,ALPINE,("#ffffff","#8fe9ff"),SNOW,"#1d1c3c",snowfall,"#fff0d8")
def pair(name,bg,ramp,eyes,l,r_,look,end_): S.size(158); im=forest(**bg); im=shoulders(im,ramp,5,122,False); im=head_(im,65,50,50,62,ramp,21,eyes,look,False,26); im=hand(im,22,l,34,ramp,31,green=False); im=hand(im,108,r_,34,ramp,47,True,green=False); save(S.end(im,end_),name,6)
pair("silver-behind",BLUE,SILVER,("#ffffff","#8fe9ff"),126,112,2,"#131d40"); pair("silver-first",BLUE,SILVER,("#ffffff","#8fe9ff"),112,126,-2,"#131d40"); pair("gold-behind",AMBER,GOLDS,("#ffffff","#ff8a4a"),126,112,2,"#2a1626")
# ---- the other leagues, one metal each
def air(a,b,c,d,far,near,mist_,rays): return dict(sky_=[(0,a),(.3,b),(.55,c),(.8,d),(1,d)],cols=((96,14,far,far,3,9),(116,12,near,near,5,14)),misty=mist_,rays=rays)
TIER=dict(bronze=(("#26120f","#5f3021","#96532f","#c98046","#efb27a","#ffe6c2"),("#fffbe0","#ffce51"),air("#1d2030","#3b3a4a","#7a6460","#d8a884","#8f7066","#4a3f4a","#ffe0c0","#fff0d0"),"#1f1c28"),
    silver=(SILVER,("#ffffff","#8fe9ff"),BLUE,"#131d40"),gold=(GOLDS,("#ffffff","#ff8a4a"),AMBER,"#2a1626"),
    platinum=(("#08262c","#11575a","#1f8f86","#45c8b2","#93efd6","#ecfffa"),("#ffffff","#ffe27a"),air("#0b1c33","#163f58","#3a8090","#a5e0d0","#3f8a92","#1d5264","#d0fff0","#f4fff8"),"#0d2230"),
    diamond=(("#0a1648","#1440a0","#1f78d8","#3fb4f8","#9fe6ff","#ffffff"),("#ffffff","#ff9ae0"),air("#120f3a","#2a2468","#5a50a8","#b6a8ee","#6a60b4","#352c74","#e0d6ff","#ffffff"),"#17133a"),
    master=(("#1f0c40","#4a1f86","#7c3cc4","#ab68ee","#d8a8ff","#fbefff"),("#ffffff","#ffce51"),air("#0c1430","#1d2f5c","#4a6496","#a9c4e4","#5672a2","#273d6c","#d8ecff","#ffffff"),"#101a38"),
    legend=(("#30080f","#7c1a1c","#c43c22","#f07a2c","#ffc04a","#fff3b8"),("#ffffff","#8ff4ff"),air("#160c24","#3c1838","#8a3040","#f08a50","#9a3c46","#4c1c38","#ffc890","#fff0b0"),"#220f22"))
for t,(ramp,eyes,bg,end_) in TIER.items():
    if t not in("silver","gold"): pair(t+"-behind",bg,ramp,eyes,126,112,2,end_)
# ---- nobody stands on him: the same giant 28 pixels higher. He sleeps whenever there is nothing to show.
def rest(name,bg,ramp,eyes,plants,end_,shut=True,extra=None,metal=True,cap=M1,green=True):
    S.size(158); im=shoulders(bg(),ramp,5,128,green,plants); im=head_(im,65,72,56,60,ramp,21,eyes,0,green,24,plants,False,cap if metal else None,shut)
    if extra: extra(im)
    im=hand(im,21,107,32,M2 if metal else ramp,31,False,green,plants,.6 if metal else 0); im=hand(im,109,114,32,M3 if metal else ramp,47,True,green,plants,.6 if metal else 0); save(S.end(im,end_),name,6)
MARI=(lambda:forest(**GREEN),STONE,("#fffbe0","#ffce51"),G,"#10282a")
rest("maribor-asleep",*MARI,extra=lambda im:tree(im,88,74)); rest("maribor-empty",*MARI,shut=False,extra=lambda im:tree(im,88,74)); rest("gold-asleep",lambda:forest(**AMBER),GOLDS,("#ffffff","#ff8a4a"),G,"#2a1626",metal=False,green=False); rest("silver-asleep",lambda:forest(**BLUE),SILVER,("#ffffff","#8fe9ff"),G,"#131d40",metal=False,green=False)
# ---- your result: you alone on his head, on gold, silver or bronze if you came first, second or third
def alone(name,bg,ramp,eyes,plants,end_,cap,ray,green=True): S.size(158); im=beams(bg(),65,66,ray); im=shoulders(im,ramp,5,144,green,plants); im=head_(im,65,96,56,60,ramp,21,eyes,0,green,24,plants,True,cap); save(S.end(im,end_),name,6)
alone("maribor-third",*MARI,M3,"#fff0b0"); alone("gold-result",lambda:forest(**AMBER),GOLDS,("#ffffff","#ff8a4a"),G,"#2a1626",None,"#fff0c0",False)
# ---- all leagues: seven heads on top of each other, only yours is awake and holds you
def tower(own="silver"):
    S.size(282); im=sky(W,282,[(0,"#0d1330"),(.3,"#1b2a5c"),(.65,"#2c4376"),(1,"#456394")]); r=np.random.default_rng(4); d=ImageDraw.Draw(im)
    for _ in range(40): d.point((int(r.integers(0,W)),int(r.integers(0,130))),fill=hx("#9db4e0"))
    im=mist(im,205,320,"#7f9fc8",5,.18,16)
    for i,t in reversed(list(enumerate(("legend","master","diamond","platinum","gold","silver","bronze")))):
        ramp,eyes=TIER[t][:2]; y=38+i*32; im=small(im,49,y,(40,43,42,45,44,47,50)[i],32,ramp,60+i,eyes,t!=own)
        if t==own: im=rock(im,poly((1,y+27),(27,y+27),(27,y+31),(5,y+31)),ramp,9,9,seam=False,bias=.5)
    save(im,"tower",6)
tower()
# ---- the stones: 29 x 19 drawn pixels each, the chosen one is lit and stands two pixels higher
def slab(name,ramp,seed):
    S.size(21); m=poly((3,1),(25,1),(28,4),(28,16),(26,19),(2,19),(0,16),(0,4)); im=rock(Image.new("RGB",(W,21),(255,0,255)),shift(m,1,0),ramp,seed,13,seam=False,bias=-.5,fade_=.3); a=np.asarray(im)[:,:31]; al=(a!=np.array((255,0,255))).any(-1); Image.fromarray(np.dstack([a,al*255]).astype("uint8"),"RGBA").resize((186,126),N).save(O+name+".png")
for i in range(4): slab(f"slab-{i+1}",("#0d1424","#1a2438","#26344c","#33445e","#4a5f7a","#6d86a0"),31+i); slab(f"slab-{i+1}-on",("#8a5420","#e3a43a","#f7c24a","#ffce51","#ffd96e","#fff6c8"),(31,32,33,33)[i])
def tile(name,w,h,ramp,seed,bias=0):
    """A small plate of stone or metal for the info sheet."""
    S.size(h+2); im=rock(Image.new("RGB",(W,S.H),(255,0,255)),poly((2,1),(w-1,1),(w,2),(w,h-1),(w-1,h),(2,h),(1,h-1),(1,2)),ramp,seed,11,seam=False,bias=bias,fade_=.2); a=np.asarray(im)[:,:w+2]; al=(a!=np.array((255,0,255))).any(-1); Image.fromarray(np.dstack([a,al*255]).astype("uint8"),"RGBA").resize(((w+2)*6,(h+2)*6),N).save(O+name+".png")
DARK=("#0d1424","#2a3a54","#3c5070","#52698a","#6d86a6","#93aac6"); FAINT=("#0d1424","#141f33","#1a2740","#20304c","#2a3c5a","#385070")
tile("tile-rule",14,13,DARK,41); tile("tile-round",12,12,DARK,42); tile("tile-next",12,12,FAINT,43); tile("tile-now",12,12,("#8a5420","#e3a43a","#f7c24a","#ffce51","#ffd96e","#fff6c8"),44); [tile(f"tile-{i}",36,14,r_,50+i,.6) for i,r_ in((1,M1),(2,M2),(3,M3))]
def pic(name,rows_,pal): im=Image.new("RGBA",(len(rows_[0]),len(rows_)),(0,0,0,0)); [im.putpixel((x,y),hx(pal[c])+(255,)) for y,r in enumerate(rows_) for x,c in enumerate(r) if c!="."]; im.resize((im.width*6,im.height*6),N).save(O+name+".png")
pic("pic-town",("......r......","......rr.....",".....rrR.....","....rrrRR....","....kkkkk....","....wwwWW....",".rr.wkwWW....","rrRRwkwWW.rr.","kkkkwwwWWrrRR","wwWWwwwWWkkkk","wkwWwkkWWwkwW","wwWWwkkWWwwwW"),dict(r="#e8604c",R="#b23c3c",k="#17131f",w="#fff0d0",W="#d9b98c"))
pic("pic-mountain",("......w......",".....wwW.....","....wwwWW....","....wgwWGW...","...gggwGGG...",".w.ggggGGG...","wwWgggGGGG.w.","wggWggGGGGwwW","gggGggGGGgwWG","ggGGgGGGGggGG","gggGGGGGgggGG","ggggGGGGggGGG"),dict(w="#ffffff",W="#cfdcf2",g="#7f9ccc",G="#54709f"))
