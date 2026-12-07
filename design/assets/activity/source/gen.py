import sys; sys.path.insert(0,'/tmp/act')
from render import *
# Journal previews (crop 840x408 -> 700x340)
loopC=[(260,120),(410,70),(560,130),(600,230),(520,330),(380,350),(280,300),(240,200),(260,120)]
render((360,590,840,408),'j-castle',[loopC],zone=loopC[:-1],start=None,finish=(262,126),scale=0.8333)
tivoli=[(70,150),(180,125),(290,130),(310,200),(280,270),(180,285),(80,265),(55,200),(70,150)]
render((0,330,840,408),'j-tivoli',[tivoli],zone=tivoli[:-1],dashed=True,start=None,finish=(72,156),scale=0.8333)
river=[(268,16),(250,110),(232,205),(222,300),(228,392)]
render((200,560,840,408),'j-river',[river],zone={'band':2},start=(268,16),finish=(228,380),scale=0.8333)
old=[(170,60),(330,45),(365,190),(305,330),(190,320),(150,170),(170,60)]
render((150,300,840,408),'j-old',[old],zone=old[:-1],start=None,finish=(172,66),scale=0.8333)
# detail hero (700x646)
H=[(150,270),(300,220),(450,280),(490,380),(410,480),(270,500),(170,450),(130,350),(150,270)]
seg1=[(150,270),(300,220),(430,262)]
seg2=[(478,330),(490,380),(410,480),(270,500),(170,450),(130,350),(150,270)]
render((470,440,700,646),'d-hero',[seg1,seg2],zone=H[:-1],start=None,finish=(150,276),pause=(454,296),rs=10,ms=1.3,scale=1.0)
# discovery / capture thumbs from hero crop (smaller region)
D=[(150,270),(300,220),(450,280),(490,380),(410,480),(270,500),(170,450),(130,350),(150,270)]
hl=set()
for p,q in zip(D,D[1:]):
    for (cx,cy) in line_cells(p,q,12):
        for dx in range(-2,3):
            for dy in range(-2,3): hl.add((cx+dx,cy+dy))
render((470,440,700,646),'d-discovery',[D],zone=None,hl=hl,rs=10,ms=1.0,scale=0.5)
render((470,440,700,646),'d-capture',[D],zone=H[:-1],rs=10,ms=1.0,scale=0.5)
# friends zone snapshots (no route)
mk=lambda pts:[p for p in pts]
z1=[(160,150),(420,140),(440,300),(280,340),(160,300)]
render((360,0,840,408),'f-maja',[z1],zone=z1,zone_color='friend',route=False,scale=0.8333)
z2=[(60,60),(330,50),(380,230),(240,300),(70,250)]
render((0,0,840,408),'f-luka',[z2],zone=z2,zone_color='friend',route=False,scale=0.8333)
z3=[(60,120),(260,80),(330,240),(240,360),(70,320)]
render((0,640,840,408),'f-tine',[z3],zone=z3,zone_color='friend',route=False,scale=0.8333)
print('ok')
