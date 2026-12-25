"""Frontier's stone giant, built from CC0 recordings of real stone (sources in PICKS.md). Ismar picked "Rough boulder".

Times are those of scoreboard/giant.ts (WAKE, PASS_MS, PROMOTION), so every hit lands on its picture.
Run: python3 make_giant_sounds.py <folder with the recordings> <output folder>. Needs ffmpeg, numpy and scipy.
The recordings are not in the repository. The finished files are, in giant/."""
import re,subprocess,sys,numpy as np
from pathlib import Path
from scipy.signal import butter,sosfilt,fftconvolve
from concurrent.futures import ThreadPoolExecutor
SR=44100; IN=Path(sys.argv[1]); OUT=Path(sys.argv[2]); OUT.mkdir(parents=True,exist_ok=True); HERE=Path(__file__).parent
def load(p):
    y=np.frombuffer(subprocess.run(["ffmpeg","-v","error","-i",str(p),"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout,np.float32).astype(float)
    return y/np.abs(y).max()
one=lambda n:str(next(IN.rglob(n)))
SRC=dict(concrete=one('545562.mp3'),rock=one('799521.mp3'),boulder=one('move_boulder_0.ogg'),drop=one('boulder_drop_0.ogg'),snap=one('rock_break_0.ogg'),smash=one('break_stone.wav'),quake=one('shake.flac'),cave=one('cave_in_-_starninjas_0.ogg'),boom=one('dull_explosion.wav'),
  tap=one('bfh1_rock_hit_01.ogg'),**{f'fall{i}':one(f'bfh1_rock_falling_0{i}.ogg') for i in range(1,10)},**{f'brk{i}':one(f'bfh1_rock_breaking_0{i}.ogg') for i in(1,2,3)})
with ThreadPoolExecutor(8) as ex: A=dict(zip(SRC,ex.map(load,SRC.values())))
bp=lambda y,lo,hi,o=2:sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),y)
hp=lambda y,f:sosfilt(butter(2,f,'high',fs=SR,output='sos'),y); lp=lambda y,f:sosfilt(butter(2,f,fs=SR,output='sos'),y)
def unwhistle(y,n=5):
    """Takes out narrow whistles that a recording has all the way through."""
    from scipy.signal import iirnotch,filtfilt,welch,medfilt
    f,P=welch(y,SR,nperseg=8192); L=10*np.log10(P+1e-14); over=L-medfilt(L,61); over[(f<450)|(f>7000)]=0
    for _ in range(n):
        i=over.argmax()
        if over[i]<5: break
        b,a=iirnotch(f[i],9,fs=SR); y=filtfilt(b,a,y); over[max(0,i-25):i+25]=0
    return y
for n in('rock',): A[n]=unwhistle(A[n])
unit=lambda y:y/(np.sqrt((y**2).mean())+1e-9)
def steady(n,a,b,d,skip=0):
    """The evenest loud stretch of `d` seconds between a and b: real sliding, without gaps or knocks."""
    y=A[n][int(a*SR):int(b*SR)]; w=int(.04*SR); r=np.sqrt(np.add.reduceat(y**2,np.arange(0,len(y)-w,w))/w); k=int(d/.04); best=[]
    for i in range(len(r)-k): q=r[i:i+k]; best.append((q.mean()/(r.max()+1e-9)-1.6*q.std()/(q.mean()+1e-9),i))
    best.sort(reverse=True); got=[]
    for s,i in best:
        if all(abs(i-j)>k*.6 for j in got): got.append(i)
        if len(got)>skip: break
    i=got[min(skip,len(got)-1)]*w; return y[i:i+int(d*SR)]
def play(y,rate): x=np.arange(0,len(y)-1,rate); return np.interp(x,np.arange(len(y)),y)
def slide(src,d,rate=1.,follow=.45,bend=0.):
    """Moves like the arm: speed, loudness and pitch rise and fall together; `bend` pulls the pitch up or down on the way."""
    n=int(d*SR); u=np.linspace(0,1,n); v=4*u*(1-u); pos=np.cumsum(rate*(1-follow+follow*v)*2**(bend*u)); y=np.interp(pos%(len(src)-1),np.arange(len(src)),src)
    e=np.minimum(1,v**.55+.12); e[:int(.006*SR)]*=np.linspace(0,1,int(.006*SR)); e[-int(.03*SR):]*=np.linspace(1,0,int(.03*SR)); return y*e
warm=lambda y,k:np.tanh(y*k)/np.tanh(k)   # bass turns into overtones, so a phone speaker plays the weight too
def crop(n,d=None,rate=1.,lo=None,hi=None):
    y=A[n]; i=np.argmax(np.abs(y)>.08); y=play(y[max(0,i-40):],rate)
    if d: y=y[:int(d*SR)].copy(); f=min(len(y),int(.06*SR)); y[-f:]*=np.linspace(1,0,f)
    if lo: y=hp(y,lo)
    if hi: y=lp(y,hi)
    return y/np.abs(y).max()
r0=np.random.default_rng(5); ir=r0.standard_normal(int(.9*SR))*np.exp(-np.arange(int(.9*SR))/SR/.17); ir[:int(.012*SR)]=0; ir=lp(ir,2600); ir/=np.sqrt((ir**2).sum())
def mix(ev,L,room=.2):
    o=np.zeros(int(L*SR))
    for s,g,y in ev: i=int(s*SR); m=min(len(y),len(o)-i); o[i:i+m]+=g*y[:m]
    o=o+room*fftconvolve(o,ir)[:len(o)]; f=int(.12*SR); o[-f:]*=np.linspace(1,0,f); o=hp(o,62); return o-.62*lp(o,210)+.5*bp(o,500,3200,1)   # less boom, more grit: a phone plays little under 250 Hz
# --- how he slides and how he lands
class Rough:  # a boulder dragged over concrete, gritty and dry
    @staticmethod
    def move(d,k,rate,bend): return .21*slide(unit(warm(unit(steady('concrete',(8.5,25)[k%2],(16.5,30.8)[k%2],.8,k//2))/3,1.4)),d,.78*rate,.5,bend)+.12*slide(unit(bp(steady('rock',14,44,.8,k),260,5200)),d,.62*rate,.5,bend)+.12*slide(unit(bp(A['boulder'],80,900)),d,1.15*rate,.3,bend)
    room=.15
    @staticmethod
    def land(z=1.): return [(0,.75,crop('snap',.4,.66*z,70)),(0,.55,crop('drop',.55,1.15*z,70)),(.0,.42,crop('fall2',.5,.62*z)),(.09,.26,crop('fall7',.35,.7))]
rng=None
def loose(s,g=.22): # the moment it breaks free
    return [(s,g,crop(rng.choice(['brk2','fall4','fall6']),.16,.55,120))]
def trickle(s,n,span,g): return [(s+span*rng.beta(1,2.2),g*rng.uniform(.35,1),crop(rng.choice([f'fall{i}' for i in(1,3,5,8,9)]),rng.uniform(.12,.4),rng.uniform(.6,1.05),180)) for _ in range(n)]
at=lambda s,ev,g=1.:[(s+a,g*b,y) for a,b,y in ev]
def arm(K,s,k,d=.4,z=1.,bend=.25): return [*loose(s),(s,.5,K.move(d,k,z,bend)),*at(s+d,K.land(z),1.),*trickle(s+d+.06,3,.4,.11)]
def wake(K): return [(.35,.10,crop('tap',.1,.5)),*arm(K,.65,0,z=.94),*arm(K,1.25,1,z=1.06),*at(2.05,K.land(1.25),.6),*trickle(2.1,2,.3,.07)],3.2
def passes(K): return [(.6,.22,K.move(.22,3,1.3,0)),*loose(.9),(.9,.42,K.move(.7,0,1.04,.4)),(.9,.33,K.move(.7,2,.8,-.4)),*at(1.6,K.land(.95),1.),*trickle(1.66,5,.6,.12),*at(2.0,K.land(1.5),.34),*at(2.25,K.land(1.6),.24)],3.1
def breaks(K):
    n=int(1.62*SR); u=np.linspace(0,1,n); q=A['quake'][int(.2*SR):int(.2*SR)+n]; wob=.72+.28*np.sign(np.sin(2*np.pi*10*np.arange(n)/SR)); rum=unit(warm(unit(bp(q,60,900))/2.5,1.8))*(.2+.8*u**1.4)*wob*.13
    cr=lambda s,z,g:[(s,g,crop('snap',.3,z,90)),(s+.01,g*.7,crop(('brk1','brk3','brk2','brk1')[int(s*3)%4],.5,z*.95,150)),(s+.05,g*.35,crop('fall5',.3,z))]
    ev=[(.7,1,rum),(.7,.7,K.move(1.6,4,.7,.3)*np.linspace(.15,1,int(1.6*SR))),*cr(.9,1.1,.34),*cr(1.25,.95,.44),*cr(1.6,.82,.56),*cr(1.95,.7,.7),*trickle(1.0,6,1.2,.12)]
    ev+=[(2.55,1.15,crop('smash',1.4,.85,55)),(2.55,.8,crop('drop',.65,.8,50)),(2.55,.55,warm(crop('boom',1.5,1.2,60),2.)),(2.55,.7,crop('brk1',1.1,.7)),(2.62,.15,crop('cave',1.7,.8,150)*np.linspace(1,.15,len(crop('cave',1.7,.8))))]
    ev+=[(2.65+1.45*rng.beta(1.2,2.),rng.uniform(.18,.55),crop(rng.choice([f'fall{i}' for i in range(1,10)]),.5,rng.uniform(.5,1.),90)) for _ in range(26)]
    ev+=[*at(3.15,K.land(1.3),.22),*at(3.62,K.land(.8),.3),*at(3.95,K.land(1.0),.2),*at(4.95,K.land(1.5),.16),*at(5.2,K.land(1.6),.11)]
    return ev,5.8
def hops():
    """Two happy hops on top of the stone, with the instruments of make_sounds.py."""
    head=(HERE/'make_sounds.py').read_text().split('# Adventure')[0]; head=re.sub(r'OUT=Path.*','',head); g={}; exec(head,g); t,h,m=g['tone'],g['hz'],g['mix']
    hop=lambda s,a,b:[(s,.4,t(h(a),.13,'tri',.09,slide=h(b)))]
    return m(*hop(1.7,'G5','C6'),*hop(2.02,'C6','E6'),(2.25,.4,t(h('G6'),.6,'bell',.22)),(2.25,.3,t(h('C6'),.6,'tri',.2)),verb=.18)
def level(y,db,phone=250):
    """Sets the loudest 120 ms, measured without the bass that a phone hardly plays."""
    w=int(.12*SR); return y*10**(db/20)/np.sqrt(np.convolve(hp(y,phone)**2,np.ones(w)/w,'same').max())
def limit(y,k=.8): return np.where(np.abs(y)>k*.7,np.sign(y)*(k*.7+.3*k*np.tanh((np.abs(y)-k*.7)/(.3*k))),y)
def add(y,z,s=0.):
    i=int(s*SR); o=np.zeros(max(len(y),i+len(z))); o[:len(y)]+=y; o[i:i+len(z)]+=z; return o
def out(n,y):
    y=limit(y).astype(np.float32); subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-c:a","libmp3lame","-b:a","112k",f"{OUT}/{n}.mp3"],input=y.tobytes(),check=True)
    print(f"{n:14s}{len(y)/SR:5.2f}s peak {np.abs(y).max():.2f}")
def stone(i,f,db):
    global rng
    rng=np.random.default_rng(40+i); ev,L=f(Rough); return level(mix(ev,L,Rough.room),db)
out('giant-wakes',stone(0,wake,-21.5))
out('giant-passes',add(stone(1,passes,-21),level(hops(),-21)))
# His shell breaks; the picked league-up starts at 3.13, so its last chord comes when he opens his eyes at 4.55
subprocess.run([sys.executable,HERE/'make_sounds.py',OUT/'tmp'],check=True,capture_output=True); up=load(OUT/'tmp/league-up.wav')
out('giant-breaks',add(stone(2,breaks,-17.5),level(up,-16.5,20),3.13))
rng=np.random.default_rng(40); out('giant-lifts',level(mix(arm(Rough,0,1,z=1.06),1.3,Rough.room),-21.5))
rng=np.random.default_rng(40); out('giant-first',level(mix([*at(.1,Rough.land(1.25)),*trickle(.16,2,.3,.12)],.9,Rough.room),-23))
import shutil; shutil.rmtree(OUT/'tmp')
