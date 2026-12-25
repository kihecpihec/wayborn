"""Wayborn original sound set, for review only. Pure synthesis, no samples. Everything is in C major pentatonic.

Run: python3 make_sounds.py [output folder]. Needs numpy and scipy. Writes 44.1 kHz WAV files."""
import sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
OUT=Path(sys.argv[1] if len(sys.argv)>1 else 'own'); OUT.mkdir(parents=True,exist_ok=True)
SR=44100; rng=np.random.default_rng(7)
def hz(n): # "C5"
    k={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}; s=k[n[0]]+(1 if '#' in n else 0); return 440*2**((s-9)/12+int(n[-1])-4)
def t(d): return np.arange(int(d*SR))/SR
def env(d,a=.003,dec=None,rel=.02):
    x=t(d); e=np.minimum(x/a,1)
    if dec: e=e*np.exp(-x/dec)
    n=min(int(rel*SR),len(e)); e[-n:]*=np.linspace(1,0,n); return e
def tone(f,d,w='tri',dec=.18,a=.003,vib=0,slide=None):
    x=t(d); fr=np.full(len(x),float(f))
    if slide: fr=np.geomspace(f,slide,len(x))
    if vib: fr=fr*(1+vib*np.sin(2*np.pi*6*x))
    p=np.cumsum(fr)/SR%1
    y={'tri':4*np.abs(p-.5)-1,'pulse':np.where(p<.25,1.,-1.)*.42+.21,'sq':np.where(p<.5,1.,-1.)*.4,'sin':np.sin(2*np.pi*p),
       'bell':np.sin(2*np.pi*p)+.35*np.sin(4*np.pi*p)*np.exp(-x/.08)+.18*np.sin(2*np.pi*np.cumsum(fr*5.4)/SR)*np.exp(-x/.03)}[w]
    return y*env(d,a,dec)
def noise(d,lo,hi,dec=None,a=.002):
    y=rng.standard_normal(int(d*SR)); y=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),y); return y/np.abs(y).max()*env(d,a,dec)
def mix(*ev,tail=.35,verb=.16):
    """ev: (start seconds, gain, samples)"""
    L=int((max(s+len(y)/SR for s,_,y in ev)+tail)*SR); o=np.zeros(L)
    for s,g,y in ev: i=int(s*SR); o[i:i+len(y)]+=g*y
    w=np.zeros(L)
    for dl,g in((.031,.5),(.047,.42),(.071,.33),(.103,.25),(.149,.17),(.211,.1)): i=int(dl*SR); w[i:]+=g*o[:-i]
    w=sosfilt(butter(1,4200,fs=SR,output='sos'),w); o=o+verb*2*w
    f=int(.03*SR); o[-f:]*=np.linspace(1,0,f); return sosfilt(butter(1,11000,fs=SR,output='sos'),o)
def save(n,y,peak=.72): y=y/np.abs(y).max()*peak; wavfile.write(OUT/f'{n}.wav',SR,(y*32767).astype(np.int16)); print(f'{n:16s}{len(y)/SR:5.2f}s')
def arp(ns,step,d=.22,w='tri',g=.7,s0=0,dec=.16): return [(s0+i*step,g,tone(hz(n),d,w,dec)) for i,n in enumerate(ns)]
chord=lambda ns,s,d,w='tri',g=.32,dec=.5:[(s,g,tone(hz(n),d,w,dec)) for n in ns]

# Adventure
save('start',mix(*arp(['G4','C5','E5'],.09),*chord(['C5','G5','E5'],.29,.7),(.29,.5,tone(hz('C3'),.5,'tri',.3)),(.29,.35,tone(hz('G5'),.6,'pulse',.3,vib=.004))))
save('pause',mix((0,.7,tone(hz('G5'),.25,'tri',.14)),(.13,.7,tone(hz('D5'),.45,'tri',.24))))
save('resume',mix((0,.7,tone(hz('D5'),.25,'tri',.14)),(.13,.7,tone(hz('G5'),.45,'tri',.24))))
save('finish',mix(*arp(['E5','G5','A5'],.13,.24,'pulse',.45),*chord(['C5','E5','G5','C6'],.42,1.1,g=.34,dec=.55),(.42,.55,tone(hz('C3'),.8,'tri',.4)),(.42,.12,noise(.4,3000,9000,.1))))
save('gps-found',mix((0,.6,tone(hz('A5'),.16,'bell',.07)),(.11,.7,tone(hz('E6'),.5,'bell',.2))))
# World
loop=['C5','E5','G5','C6','G5','E5','C5']
save('loop-closed',mix(*arp(loop,.055,.14,'pulse',.4,dec=.08),(.40,.9,tone(150,.22,'sin',.07,slide=55)),(.40,.3,noise(.12,400,2500,.03)),*chord(['C5','G5','C6'],.41,.7,'bell',.25,.35)))
sw=t(1.2); n=rng.standard_normal(len(sw)); lo=sosfilt(butter(2,[300,1200],'band',fs=SR,output='sos'),n); hi=sosfilt(butter(2,[1800,6500],'band',fs=SR,output='sos'),n); k=np.linspace(0,1,len(sw)); swoosh=(lo/lo.std()*(1-k)+hi/hi.std()*k*.6)*np.sin(np.pi*k)**2*.16
save('fog-lifts',mix((0,1,swoosh),*[(.35+i*.085,.42,tone(hz(x),.5,'bell',.16)) for i,x in enumerate(['G5','A5','C6','D6','E6','G6'])],verb=.3,tail=.6))
save('unicorn-goes',mix(*[(i*.115+(.045 if i%3==2 else 0),.5,tone(230,.07,'sin',.025,slide=110)) for i in range(9)],*[(.1+i*.09,.33,tone(hz(x),.45,'bell',.13)) for i,x in enumerate(['E6','G6','C7','A6','C7','E7','G7'])],verb=.3,tail=.6))
save('unicorn-back',mix(*[(.05+i*.08,.33,tone(hz(x),.45,'bell',.13)) for i,x in enumerate(['G6','E6','C6'])],(.36,.5,tone(hz('G5'),.12,'tri',.07,slide=hz('C6'))),(.50,.6,tone(hz('C6'),.5,'tri',.18,slide=hz('E6'),vib=.02)),verb=.3))
# Shop and village
coin=lambda s,g=.5,a='B5',b='E6':[(s,g,tone(hz(a),.07,'pulse',.05)),(s+.065,g,tone(hz(b),.42,'pulse',.14))]
save('coin',mix(*coin(0)))
save('coins-collected',mix(*[(i*.062+rng.uniform(0,.012),.36,tone(hz(rng.choice(['E6','G6','A6','C7','D7'])),.2,'bell',.06)) for i in range(12)],*coin(.78,.55)))
save('try-on',mix((0,.6,noise(.16,900,5200,.06,a=.03)),(.09,.4,noise(.14,1400,6500,.04,a=.02)),(.17,.75,tone(330,.12,'sin',.05,slide=720))))
save('buy',mix((0,.35,noise(.05,2000,7000,.015)),*coin(.05,.45),*arp(['C5','E5','G5'],.075,.25,'tri',.5,.30),(.52,.55,tone(hz('C6'),.7,'tri',.3))))
save('wear-it',mix((0,.5,noise(.14,1000,5000,.05,a=.03)),(.12,.6,tone(hz('G5'),.12,'tri',.07)),(.21,.6,tone(hz('C6'),.14,'tri',.08)),(.31,.45,tone(hz('E6'),.6,'bell',.24))))
save('shutter-up',mix(*[(i*.052,.35+.03*i,noise(.045,500+60*i,2600+120*i,.014)) for i in range(11)],*[(i*.052,.22,tone(170+9*i,.04,'sq',.015)) for i in range(11)],(.60,.9,tone(140,.2,'sin',.05,slide=70)),(.60,.4,noise(.08,300,1800,.025))))
save('note-unpinned',mix((0,.5,tone(420,.05,'sin',.015,slide=900)),(.05,.55,noise(.17,1800,8000,.06,a=.04)),(.19,.4,noise(.12,2500,9000,.035,a=.02))))
save('goal-stamped',mix((0,1,tone(130,.2,'sin',.06,slide=52)),(0,.5,noise(.09,250,1700,.025)),(.13,.45,tone(hz('G5'),.18,'bell',.1)),(.23,.5,tone(hz('C6'),.6,'bell',.25))))
def babble(base,sy,w,sp,seed):
    r=np.random.default_rng(seed); ev=[]; s=0
    for i in range(sy):
        f=base*2**(r.choice([-3,0,0,2,4,5])/12)*(1.18 if i==sy-1 else 1); d=r.uniform(.055,.085)
        ev.append((s,.6,sosfilt(butter(1,[350,2600],'band',fs=SR,output='sos'),tone(f,d,w,.09,slide=f*r.uniform(.86,1.16))))); s+=sp*(1.9 if r.random()<.16 else 1)
    return mix(*ev,verb=.05,tail=.12)
save('voice-trader',babble(155,11,'sq',.088,4)); save('voice-you',babble(330,8,'pulse',.075,2)); save('voice-unicorn',babble(700,6,'tri',.085,9))
def murmur(base,sy,seed):
    """The trader, soft: few rounded syllables, no buzz, slow attack."""
    r=np.random.default_rng(seed); ev=[]; s=0
    for i in range(sy):
        f=base*2**(r.choice([-3,0,2,4])/12); d=r.uniform(.09,.12)
        y=tone(f,d,'tri',.11,a=.018,slide=f*r.uniform(.9,1.1))+.35*tone(2*f,d,'sin',.09,a=.018)
        ev.append((s,.6,sosfilt(butter(2,[200,1500],'band',fs=SR,output='sos'),y))); s+=.125*(1.7 if r.random()<.2 else 1)
    return mix(*ev,verb=.05,tail=.12)
save('voice-trader-soft',murmur(215,4,3))
# Big moments
fan=[(0,'G4'),(.12,'G4'),(.24,'G4'),(.36,'C5'),(.60,'E5'),(.72,'G5')]
save('level-up',mix(*[(s,.42,tone(hz(n),.22,'pulse',.16)) for s,n in fan],*[(s,.4,tone(hz(n)/2,.2,'tri',.14)) for s,n in fan],*chord(['E5','G5','C6'],.96,1.5,'pulse',.24,.7),(.96,.6,tone(hz('C3'),1.2,'tri',.6)),(.96,.2,noise(.9,4000,10000,.22)),*[(1.05+i*.07,.2,tone(hz(x),.4,'bell',.14)) for i,x in enumerate(['C6','E6','G6','C7','E7'])],verb=.25,tail=.6))
save('league-up',mix(*[(i*.05,.18+.03*i,noise(.06,180,1500,.02)) for i in range(14)],*chord(['C4','G4','C5'],.72,.5,'pulse',.3,.3),*chord(['F4','A4','F5'],1.08,.4,'pulse',.3,.25),*chord(['G4','C5','E5','G5'],1.42,1.6,'pulse',.26,.8),(1.42,.7,tone(hz('C3'),1.3,'tri',.6)),(1.42,.25,noise(1.1,4000,10000,.3)),verb=.3,tail=.7))
save('not-now',mix((0,.6,tone(hz('E4'),.16,'tri',.09)),(.14,.6,tone(hz('C4'),.35,'tri',.17))),.6)
# Seamless ambience: FFT-shaped noise is periodic, events wrap around
def wrap(L,s,y,o): i=(int(s*SR)+np.arange(len(y)))%L; np.add.at(o,i,y)
def shaped(L,f): F=np.fft.rfftfreq(L,1/SR); ph=np.exp(2j*np.pi*rng.random(len(F))); y=np.fft.irfft(f(F)*ph,L); return y/y.std()
L=SR*16; x=np.arange(L)/L
fire=shaped(L,lambda F:np.exp(-((np.log2(np.maximum(F,1)/160))**2)/2.2))*.05*(1+.35*np.sin(2*np.pi*3*x)+.25*np.sin(2*np.pi*7*x+1))+shaped(L,lambda F:np.exp(-((np.log2(np.maximum(F,1)/2600))**2)/1.5))*.006
for _ in range(150):
    d=rng.uniform(.004,.03); wrap(L,rng.uniform(0,16),noise(d+.01,rng.uniform(700,2500),rng.uniform(4000,9500),d/3,a=.0005)*rng.pareto(2.2)*.09,fire)
save('ambience-campfire',np.tanh(fire*1.4),.6)
g1=.55+.45*np.sin(2*np.pi*2*x+.4)*np.sin(2*np.pi*x); g2=.5+.5*np.sin(2*np.pi*3*x+2)
wind=shaped(L,lambda F:np.exp(-((np.log2(np.maximum(F,1)/260))**2)/1.1))*.5*(.4+g1)+shaped(L,lambda F:np.exp(-((np.log2(np.maximum(F,1)/620))**2)/.18))*.28*g2*g1
save('ambience-peak',wind,.5)
# Last, so the sounds above keep their random numbers. Down a league: the promotion's instruments, softer, stepping down with a few loose pebbles
pebbles=[(.05+i*.09+rng.uniform(0,.03),.16-.012*i,noise(.05,700,3200-180*i,.014)) for i in range(9)]
steps=[(0,'G4'),(.24,'E4'),(.48,'D4')]
save('league-down',mix(*pebbles,*[(s,.5,tone(hz(n),.34,'tri',.2,a=.008)) for s,n in steps],*chord(['C4','E4'],.76,1.1,'tri',.34,.5),(.76,.45,tone(hz('C3'),1.0,'tri',.5,a=.01)),verb=.25))
save('league-down-hopeful',mix(*pebbles,*[(s,.5,tone(hz(n),.34,'tri',.2,a=.008)) for s,n in steps],(.76,.5,tone(hz('C4'),.6,'tri',.35,a=.008)),(.76,.4,tone(hz('C3'),1.6,'tri',.7,a=.01)),(1.30,.42,tone(hz('G4'),.3,'tri',.18)),(1.50,.42,tone(hz('C5'),1.0,'tri',.4)),(1.50,.22,tone(hz('E5'),1.0,'bell',.35)),verb=.28,tail=.5))
# Onboarding: night turns into morning. The state below is only where the random numbers stood when Ismar heard these.
rng=np.random.default_rng(); rng.bit_generator.state={"bit_generator": "PCG64", "state": {"state": 215455076802347572539511242201381922450, "inc": 18438579778062455872196599375400725907}, "has_uint32": 0, "uinteger": 0}
# The road: six steps in the 1.2 seconds between two stops
save('road-steps',mix(*[(.08+i*.19,.75 if i%2 else .6,noise(.075,260,1900 if i%2 else 1500,.018,a=.004)) for i in range(6)],*[(.08+i*.19,.4,tone(105,.07,'sin',.02,slide=70)) for i in range(6)],verb=.06,tail=.1))
# Night and morning loop over 16 seconds; what crosses the end comes back at the start
L=SR*16; x=np.arange(L)/L
air=lambda c,w,a:shaped(L,lambda F:np.exp(-((np.log2(np.maximum(F,1)/c))**2)/w))*a
night=air(240,1.2,.028)*(.7+.3*np.sin(2*np.pi*2*x))+air(700,.5,.006)
for f,every,g,off in((4150,1.0,.050,.1),(4620,1.6,.028,.55),(3680,2.0,.022,1.2)):      # three crickets, each with its own beat
    for j in range(int(16/every)):
        if rng.random()<.12: continue
        s=off+j*every+rng.uniform(-.03,.03)
        for q in range(4): wrap(L,s%16+q*.047,tone(f*rng.uniform(.995,1.005),.034,'sin',.016,a=.006)*g,night)
for s in(5.2,12.9): # an owl, far away
    for q,(o,d) in enumerate(((0,.2),(.36,.12),(.55,.42))): wrap(L,s+o,tone(392,d,'sin',None,a=.05,slide=360)*np.minimum(1,np.linspace(6,0,len(t(d))))*.030,night)
save('road-night',night,.45)
day=air(420,1.4,.016)*(.7+.3*np.sin(2*np.pi*x+1))+air(2600,1.,.003)
def bird(s,kind,f,g):
    if kind=='tit':   ev=[(i*.17,tone(f*(1.26 if i%2==0 else 1),.12,'sin',.07,a=.012)) for i in range(6)]
    elif kind=='trill': ev=[(i*.052,tone(f*rng.uniform(.97,1.05),.045,'sin',.025,a=.006,slide=f*1.22)) for i in range(11)]
    else:             ev=[(i*.24,tone(f*r,.19,'sin',.12,a=.02,slide=f*q)) for i,(r,q) in enumerate(((1,1.18),(1.3,1.12),(.92,1.3)))]
    for o,y in ev: wrap(L,(s+o)%16,y*g,day); wrap(L,(s+o+.09)%16,y*g*.25,day)
for s,kind,f,g in((.6,'call',2300,.055),(2.7,'tit',3300,.040),(4.9,'trill',3900,.028),(6.4,'call',2650,.035),(8.6,'tit',3500,.030),(10.1,'call',2300,.050),(12.2,'trill',4300,.022),(13.4,'tit',3300,.040),(15.1,'call',2900,.025)): bird(s,kind,f,g)
save('road-morning',day,.5)
