"""Inside the tent (Customize): opening it, clothes, body, hair, colours, backdrops and the pet. Real recordings (CC0, sources in PICKS.md)
with a few notes from make_sounds.py. Run: python3 make_tent_sounds.py <folder with the recordings> <output folder>. Needs ffmpeg, numpy and scipy."""
import re,subprocess,sys,numpy as np
from pathlib import Path
from scipy.signal import butter,sosfilt
IN=Path(sys.argv[1]); OUT=Path(sys.argv[2]); OUT.mkdir(parents=True,exist_ok=True)
g={}; exec(re.sub(r'OUT=Path.*','',(Path(sys.argv[3]) if len(sys.argv)>3 else Path(__file__).parent/'make_sounds.py').read_text().split('# Adventure')[0]),g); tone,hz,mix,SR=g['tone'],g['hz'],g['mix'],g['SR']
hp=lambda y,f:sosfilt(butter(2,f,'high',fs=SR,output='sos'),y); lp=lambda y,f:sosfilt(butter(2,f,fs=SR,output='sos'),y)
def cut(n,a=0,b=None,rate=1.,lo=90,hi=9000,end=.05):
    y=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",str(next(IN.glob(n+'.*'))),"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).astype(float)
    y=y[int(a*SR):int(b*SR) if b else None]; y=np.interp(np.arange(0,len(y)-1,rate),np.arange(len(y)),y); y=lp(hp(y,lo),hi); y=y/np.abs(y).max(); f=int(end*SR); y[-f:]*=np.linspace(1,0,f); k=int(.004*SR); y[:k]*=np.linspace(0,1,k); return y
def first(y,th=.06): return y[max(0,np.argmax(np.abs(y)>th)-200):]
def save(n,y,db):
    w=int(.06*SR); y=y*10**(db/20)/np.sqrt(np.convolve(hp(y,250)**2,np.ones(w)/w,'same').max()); a=np.where(np.abs(y)>.003)[0]; y=np.clip(y[max(0,a[0]-80):a[-1]+int(.03*SR)],-.8,.8).astype(np.float32)
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-c:a","libmp3lame","-b:a","112k",f"{OUT}/{n}.mp3"],input=y.tobytes(),check=True); print(f"{n:14s}{len(y)/SR:5.2f}s peak {np.abs(y).max():.2f}"); return y
z=lambda d:np.linspace(0,1,int(d*SR))
zip_=cut('438985',13.05,13.95,1.5); flap=first(cut('66776',0,None,1.05,110))
save('tent-opens',mix((0,.42,zip_),(.50,1,flap),verb=.10,tail=.15),-21)
hat=save('wear-hat',mix((0,.9,first(cut('cloth4',rate=1.25))),(.13,.22,tone(330,.09,'sin',.04,slide=520)),verb=.05,tail=.08),-24)
fit=save('wear-outfit',mix((0,.9,first(cut('cloth1',rate=1.05))),(.05,.5,first(cut('cloth2'))),(.30,.20,tone(260,.1,'sin',.05,slide=420)),verb=.05,tail=.08),-24)
pack=save('wear-pack',mix((0,.8,first(cut('handleSmallLeather',rate=.95))),(.12,.6,first(cut('handleSmallLeather2'))),(.24,.28,first(cut('beltHandle2',rate=.8,hi=6000))),verb=.05,tail=.08),-24)
save('new-body',mix((0,.55,first(cut('cloth3',rate=1.5))),*[(.06+i*.065,.40,tone(hz(n),.16,'tri',.07)) for i,n in enumerate(['G4','C5','E5'])],(.26,.30,tone(hz('G5'),.4,'bell',.13)),verb=.14,tail=.2),-23)
snip=lambda t:cut('629513',t-.03,t+.16,.85,300,5200)
save('new-hair',mix((0,.8,snip(.58)),(.17,1,snip(1.15)),verb=.05,tail=.06),-29)
save('new-color',mix((0,.7,tone(300,.09,'sin',.035,a=.004,slide=560)),(.0,.12,lp(cut('cloth4',.1,.2,1.2),3000)),(.05,.18,tone(hz('C6'),.18,'sin',.05)),verb=.08,tail=.1),-27)
save('new-backdrop',mix((0,.7,cut('cloth1',.05,.6,.8)*1),(.12,.5,cut('66776',.45,1.0,1.1,130)),(.52,.35,first(cut('bookFlip3',rate=.7))),(.60,.28,tone(150,.12,'sin',.04,slide=80)),verb=.10,tail=.15),-23)
hoof=lambda s,q:[(s,q,tone(230,.07,'sin',.025,slide=110)),(s,q*.25,tone(900,.03,'sin',.008))]
save('pet-joins',mix(*hoof(0,.6),*hoof(.11,.5),*hoof(.27,.6),*[(.30+i*.07,.24,tone(hz(n),.35,'bell',.11)) for i,n in enumerate(['E6','G6','C7'])],verb=.2,tail=.3),-24)
