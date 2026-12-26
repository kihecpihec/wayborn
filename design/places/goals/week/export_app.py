# Writes the approved board's art for the app: the four lands with every amount of fog, tents, signs, corners and the tears.
# Run: python3 design/places/goals/week/export_app.py. The points in prototype/map/src/economy/weekLands.ts are the ones here.
import sys; from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import build_board as BB
from build_more import *
R=PL.parents[1]; OUT=R/"prototype/map/assets/places/goals/week"; OUT.mkdir(parents=True,exist_ok=True); IC_=R/"prototype/map/assets/ui/goals"
def out(im,name,k=6):
    """k image pixels per drawn pixel: 6 for the week's 2 pt, 9 for the board's 3 pt"""
    im=im.resize((im.width*k,im.height*k),N); alpha=im.mode=="RGBA" and im.getchannel("A").getextrema()[0]<255
    (im if alpha else im.convert("RGB").quantize(256,dither=Image.Dither.NONE)).save(OUT/f"{name}@3x.png",optimize=True)
# ---- the lands. Tents, signs and the marker are laid over them, so they can move
NAMES={"days":"meadow","distance":"autumn","places":"sea","loops":"snow"}; WI,HI=156,100
WFP=[(WI-x,y) for x,y in WP]
WIDE={"days":dict(pts=WP,seed=4,cast=(140,42),lakes=((62,86,13,4),(104,48,9,2)),peak=((30,14,20),(92,20,16),(128,8,24)),trees=52,clouds=((14,9,20),(66,6,16),(112,11,14))),
 "distance":dict(pts=WFP,seed=23,cast=(16,42),lakes=((94,86,13,4),),peak=((66,16,18),(126,12,22)),trees=52,clouds=((44,9,20),(96,6,16),(8,5,14)),land=windmill,mood=autumn,sky_=LANDS["distance"]["sky_"]),
 "places":dict(pts=WP,seed=31,cast=(140,42),lakes=((70,45,52,5),(60,88,12,4)),peak=(),trees=48,clouds=((14,9,20),(66,6,16),(106,15,12)),land=lighthouse,sky_=LANDS["places"]["sky_"]),
 "loops":dict(pts=WFP,seed=47,cast=(18,42),lakes=((92,86,12,4),),peak=((58,12,22),(104,18,16),(136,10,22)),trees=54,clouds=((36,7,18),(90,6,16)),land=hut,mood=winter,sky_=LANDS["loops"]["sky_"])}
def wide(k,done):
    o=dict(WIDE[k]); a=[o.pop(n) for n in "pts seed cast lakes peak trees".split()]; pts,seed,cast,lakes,peak,trees=a
    return scene(WI,HI,38,pts,done,seed,cast,lakes,peak,trees,tall=(8,16),tents=0,glows=done,signs=False,**o)
if __name__=="__main__":
    for k,n in NAMES.items():
        for done in range(6): out(land(k,done,tents=0,glows=done,signs=False),f"{n}-{done}"); out(wide(k,done),f"{n}-wide-{done}")
    # a tent with its foot at (15, 28) of 31 x 32, by height, and with the smoke of an older camp
    for n in(8,9,10,11):
        for s in(0,1):
            im=Image.new("RGBA",(31,32),(0,0,0,0)); tent(im,15,28,n=n)
            if s: smoke(im,15-n//2-3,28-n)
            out(im,f"tent-{n}{'-smoke' if s else ''}")
    im=Image.new("RGBA",(15,17),(0,0,0,0)); sign(im,7,16); out(im,"sign")
    im=Image.new("RGBA",(23,27),(0,0,0,0)); d=ImageDraw.Draw(im)
    for i in range(6): d.line((11-5+i,20+i,11+5-i,20+i),fill=q("#17131f"))
    d.ellipse((0,0,22,22),fill=q("#17131f")); d.ellipse((1,1,21,21),fill=q("#ffce51")); d.ellipse((3,3,19,19),fill=q("#fff4cf"))
    for i in range(4): d.line((11-3+i,21+i,11+3-i,21+i),fill=q("#ffce51"))
    out(im,"marker")
    im=Image.new("RGBA",(7,7),(0,0,0,0)); d=ImageDraw.Draw(im); d.rectangle((0,0,6,6),fill=q("#17131f")); d.rectangle((1,1,5,5),fill=q("#e8b545")); d.line((1,1,5,1),fill=q("#ffe48f")); d.line((1,5,5,5),fill=q("#a87428")); d.point((3,3),fill=q("#6b4620")); out(im,"corner")
    # ---- the tear, 160 wide so it fits every phone, laid against the right edge: rows 17 to 30 of a note. Each kind of goal has its own, as drawn
    W_,TOP,ROWS=160,17,14; S=(40,18,22,120); fill=q("#f3ead9"); gold=q("#fff4cf")
    KINDS=(("distance",5,("shoe","steps","signpost")),("places",12,("compass","map","binoculars")),("loop",20,("loop","loops","land")))
    for kind,seed,names in KINDS:
        base_=ripline(53,29,20,seed); far=np.random.default_rng(seed+3); t=[int(np.clip(28+far.integers(-2,3),26,29)) if x%2 else 28 for x in range(W_-53)]+[min(29,max(v,26 if x<33 else 17)) for x,v in enumerate(base_)]
        keep=Image.new("RGBA",(W_+2,ROWS+2),(0,0,0,0)); fall=Image.new("RGBA",(W_,ROWS),(0,0,0,0))
        for x in range(W_):
            for y in range(TOP,t[x]+1): keep.putpixel((x+2,y-TOP+2),S)
        for x in range(W_):
            for y in range(TOP,TOP+ROWS):
                if y<t[x]: keep.putpixel((x,y-TOP),q("#e9dcc6") if y==t[x]-1 and x%3!=1 else fill)
                elif y==t[x]: keep.putpixel((x,y-TOP),q("#fffdf6"))
                else: fall.putpixel((x,y-TOP),q("#fffdf6") if y==t[x]+1 else gold)
        out(keep,f"torn-note-{kind}",9); out(fall,f"fallen-note-{kind}",9)
        # a goal's picture, torn along the same line: its 15 columns end 4 before the right edge, its 15 rows start at row 11
        for n in names:
            src={"steps":"twice","signpost":"onego","loops":"rings"}.get(n,n); f=IC_/f"icon-{n}.png"
            if not f.exists(): Image.open(O+f"icon-{src}.png").save(f,optimize=True)
            ic=Image.open(f).convert("RGBA").resize((15,15),N); a,b=ic.copy(),ic.copy()
            for x in range(15):
                e=t[W_-19+x]-11
                for y in range(15): (a if y>=e else b).putpixel((x,y),(0,0,0,0))
                if 0<=e<15 and ic.getpixel((x,e))[3]: b.putpixel((x,e),(0,0,0,0))
            out(a,f"torn-{n}",9); out(b,f"fallen-{n}",9)
    # the caption of a collected week, 71 wide: rows of 2 pt
    t=ripline(71,9,3,8); keep=Image.new("RGBA",(71,14),(0,0,0,0)); fall=Image.new("RGBA",(71,14),(0,0,0,0))
    for x in range(71):
        for y in range(14):
            if y<t[x]: keep.putpixel((x,y),q("#e9dcc6") if y==t[x]-1 else fill)
            elif y==t[x]: keep.putpixel((x,y),q("#fffdf6"))
            elif y<=t[x]+2: keep.putpixel((x,y),q("#3a2028"))
            if y>t[x]: fall.putpixel((x,y),q("#fffdf6") if y==t[x]+1 else q("#fff0c0"))
    out(keep,"torn-caption"); out(fall,"fallen-caption")
    print(len(list(OUT.glob("*.png"))),"files",sum(f.stat().st_size for f in OUT.glob("*.png"))//1024,"KB")
