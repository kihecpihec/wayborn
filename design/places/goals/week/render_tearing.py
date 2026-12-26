# Joins the frames of mockups/tearing.html and new-tent.html into GIFs. Run after render_mockups.mjs, which draws them as one long picture.
import json; from pathlib import Path; from PIL import Image
H=Path(__file__).resolve().parent; M=H/"mockups"
for name,pal in(("tearing",8),("new-tent",-1)):
    if not (M/f"{name}.json").exists(): continue
    ms=json.loads((M/f"{name}.json").read_text()); im=Image.open(M/f"{name}.png").convert("RGB"); n=len(ms); step=(im.height-144+56)/n
    fs=[im.crop((72,round(72+i*step)+400,72+780,round(72+i*step)+1688)) for i in range(n)]; p=fs[pal].quantize(255,dither=Image.Dither.NONE); fs=[f.quantize(palette=p,dither=Image.Dither.NONE) for f in fs]
    fs[0].save(M/f"{name}.gif",save_all=True,append_images=fs[1:],duration=ms,loop=0,optimize=True)
    for x in("png","html","json"): (M/f"{name}.{x}").unlink()
for f in(H/"art").glob("step-*.png"): f.unlink()
