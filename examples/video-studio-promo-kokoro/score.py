"""PULSE score. 120 bpm; score, Foley and transitions are synthesized from scratch."""
import numpy as np, soundfile as sf, json
from math import pi
rng=np.random.default_rng(8309)
sr=48000
frames=sr*40
pad,kit,fx,top=[np.zeros((frames,2)) for i in range(4)]
def time(d): return np.arange(round(d*sr))/sr
def freq(n): return 440*2**((n-69)/12)
def add(bus,when,x,amp=1,pan=0):
    ix=round(when*sr);sz=min(frames-ix,len(x))
    if sz<=0:return
    bus[ix:ix+sz]+=x[:sz,None]*np.sqrt([1-pan,1+pan])*amp
def end(t,d=.025):return np.minimum(1,(t[-1]-t)/d)
def tone(t,f):return np.sin(2*pi*f*t)
def noise(t,lo,hi):
    x=np.fft.rfftfreq(len(t),1/sr)
    spectrum=np.exp(-(x/hi)**4)*(1-np.exp(-(x/lo)**4))
    y=np.fft.irfft(np.fft.rfft(rng.normal(size=len(t)))*spectrum,n=len(t))
    return y/np.std(y)
def kick(at,amp):
    t=time(.46)
    x=tone(1,49*t+2.3*(1-np.exp(-t*51))+.15*(1-np.exp(-t*640)))
    y=np.tanh(1.7*x)*np.exp(-t*8.8)+noise(t,2000,9000)*np.exp(-t*840)*.16
    add(kit,at,y*end(t),amp*.74)
def clap(at,amp):
    t=time(.26)
    for pan in [-.74,.74]:
        x=noise(t,920,7800)*.22+noise(t,700,2300)*.69
        e=sum(np.exp(-np.mod(t-p,1)*170) for p in [0,.01,.022])+.47*np.exp(-t*19)
        add(kit,at+.002*pan,x*e*end(t),amp*.16,pan)
    add(kit,at,tone(t,178+70*np.exp(-t*52))*np.exp(-t*35),amp*.19)
def hat(at,amp,opened=False):
    t=time(.23 if opened else .077)
    x=noise(t,6700,12600)*np.exp(-t*(23 if opened else 65))
    add(kit,at,x*end(t),amp*.088,rng.uniform(-.55,.55))
def bass(at,n,d,amp):
    t=time(d);f=freq(n);v=f*t+.032*(1-np.exp(-t*210))
    x=sum(tone(v,k)*ampk*np.exp(-t*rate) for k,ampk,rate in [(1,1,.4),(2,.56,3),(3,.32,7),(4,.26,11),(6,.17,9),(8,.09,29)])
    add(pad,at,np.tanh(x*1.66)*np.minimum(1,t*350)*end(t,.046),amp*.41)
def chord(at,notes,d,amp,attack=.025):
    t=time(d)
    for j,n in enumerate(notes):
        for k in [-1,1]:
            f=freq(n)*2**((k*6+rng.normal())/1200)
            phase=f*t+rng.uniform(0,1)+.009*tone(t,1.47)
            x=sum(tone(phase,h)*np.exp(-t*(.5+h*.65))/h**1.18 for h in range(1,10))
            env=(1-np.exp(-t/attack))*end(t,min(.22,d*.32))
            add(pad,at,x*env,amp*.105,k*.77)
def pluck(at,n,g,pan=0,bright=1):
    t=time(.83);f=freq(n);p=t*f
    x=tone(1,p+.36*bright*tone(p,2)*np.exp(-t*24)+.011*tone(t,5))
    x+=.42*tone(p,2.005)*np.exp(-t*7)+.13*tone(p,3.996)*np.exp(-t*11)
    x*=np.exp(-t*6.4)*np.minimum(1,t*450)*end(t,.07)
    add(top,at,x,g*.31,pan)
def sweep(at,d,g,rev=False):
    t=time(d)
    for k in [-1,1]:
        x=(.54*noise(t,710,3200)+.25*noise(t,3900,13200)+.43*noise(t,95,760))*np.exp(-t*5/d)*end(t)*np.minimum(1,t*80)
        add(fx,at-d if rev else at,x[::-1] if rev else x,g*.19,.76*k)
def tick(at,g,pan=0):
    t=time(.073)
    a=rng.uniform(.8,1.3)
    x=noise(t,450,7400)*np.exp(-t*410)+sum(tone(t,f*a)*np.exp(-t*v) for f,v in [(384,106),(2584,232),(720,167)])
    add(fx,at,x*end(t),g*.165,pan)
def sub(at,g):
    t=time(1.26)
    add(fx,at,tone(1,37*t+4*(1-np.exp(-t*12)))*np.exp(-t*3)*end(t),g*.53)
# Instrument pickup, then a broken 4-on-the-floor rhythm.
chords=[(29,[53,60,63,68,72,79]),(25,[53,56,60,63,68,75]),(32,[51,56,60,67,70,75]),(27,[51,58,62,65,70,77])]
for k in range(20):
    a=k*2
    root,notes=chords[(k-12)%4]
    if k==0:
        chord(0,notes,1.68,.7,.35); sub(.005,.66);continue
    if k==19:continue
    if k in [10,11]:
        chord(a,notes,1.63 if k==10 else .75,.45,.09)
        if k==10:kick(a,.66)
        continue
    drop=k in [12,13,14]
    loud=1 if drop else .81
    for i in range(4):
        if (k in [2,4,7,9,16,18] and i==3) or (k==18 and i>=2):continue
        when=a+.5*i
        kick(when,loud)
        if i%2:clap(when,loud)
        hat(when+.25,loud,True)
        hat(when+.134,.45*loud)
        hat(when+.38,.37*loud)
    if k==18:continue
    for i,d,n in [(.0,.33,0),(.385,.16,12),(.73,.25,0),(.99,.34,0),(1.38,.21,7),(1.625,.26,12)]:
        bass(a+i,root+n,d,loud)
    for i,d,g in [(0,.64,1),(.755,.33,.75),(1.245,.64,1)]:
        chord(a+i,notes,d,g*loud,.015 if drop else .046)
    if drop:
        for i in [0,.75,1.5]:chord(a+i,[z+12 for z in notes[:4]],.28,.55,.006)
    if k in [4,7,9,14]:
        for j in range(4):clap(a+1.52+j*.124,.52+.11*j)
# syncopated hook, introduced in fragments under the dialogue
for a,n,g in [(1.46,77,.55),(1.625,80,.68),(1.75,84,.69),(2,87,1),(2.375,84,.46),(3.75,80,.72),(4,82,.87),(4.25,84,.91),(4.625,75,.84),(7.5,70,.72),(7.75,74,.85),(8,77,.87),(8.375,72,.79),(8.75,68,.74),(10.875,72,.75),(11.25,75,.87),(11.5,77,.93),(12,80,.86),(13.75,75,.74),(14,72,.66),(14.24,67,.59),(14.75,75,.94),(16.75,68,.62),(17.25,72,.79),(17.5,75,.87),(17.75,77,.88),(19.5,84,.82),(19.75,80,.72),(22,75,.62),(22.25,80,.65),(22.5,84,.73)]:
    pluck(a,n,g,rng.uniform(-.5,.5))
for k,ns in enumerate([[77,80,84,87,84,80,75],[77,80,84,87,89,84,80],[75,80,84,87,82,80,75]]):
    for j,(p,n) in enumerate(zip([0,.25,.375,.75,1.075,1.375,1.75],ns)):
        a=24+2*k+p
        pluck(a,n,1.32,(-1)**j*.27)
        pluck(a,n-12,1.21,(-1)**(j+1)*.24)
        if j%3==0:pluck(a+.125,n+12,.44,.61)
for a,n in [(32.75,72),(33,75),(33.5,77),(34,84),(35.75,82),(36,77),(36.5,80),(36.75,84),(37,87),(38.625,84),(38.875,80),(39,77)]:
    pluck(a,n,.87)
chord(37,[53,60,63,68,72,79],2.9,1.05,.048)
bass(37,29,1.69,.77)
kick(37,1)
# Dry switches, UI sounds, tape lift, downbeats
for a in [1.44,1.49,5.12,8.57,9.15,9.38,9.6,15.72,18,18.25,18.5,20,22.95,24,24.5,26,26.5,27.5,30.33,31,31.53,32.05,33.5,34.25,34.75,35.25,37,38.99]:
    tick(a,1.17 if a==1.44 else .7)
for a in np.arange(5.31,7.94,.074):
    tick(a+rng.uniform(0,.02),rng.uniform(.22,.43),rng.uniform(-.52,.52))
for a in [2,5,9,12,15.5,18,20,24,26,27.5,30,34,37]:
    g=1.1 if a in [2,12,18,24,27.5,37] else .52
    sweep(a,.51 if a!=24 else 1.05,g*.8,True);sweep(a,1.3,g*.53)
    sub(a,g*.69)
for i in range(8):
    hat(21.97+i*.126,.34+i*.05)
for offset,g in [(.375,.27),(.625,.14),(.75,.09)]:
    i=int(sr*offset)
    pad[i:]+=top[:-i,::-1]*g
# Pump, room tail and dialogue ducking
t=time(40)
pad*=np.minimum(1,.28+(t%.5)*5.45)[:,None]
dry=pad+top+kit+fx
for channel in range(2):
    dur=1.4;h=time(dur)
    ir=noise(h,280,7300)*np.exp(-h*6.4)*np.minimum(1,h*180)
    ir[:int(.019*sr)]=0
    ir=ir/np.linalg.norm(ir)
    reverb=np.fft.irfft(np.fft.rfft((top+.32*pad+.29*kit)[:,channel],2**21)*np.fft.rfft(ir,2**21))
    dry[:,channel]+=reverb[:frames]*.29
gain=np.ones(frames)
for s in json.load(open('review/timeline.json'))['shots']:
    d=s['voiceSeconds']
    if not d:continue
    p=s['start']
    gain=np.minimum(gain,np.interp(t,[p-.135,p+.025,p+d-.13,p+d+.34],[1,.43,.43,1]))
gain*=np.interp(t,[0,1.4,2,21.7,22.6,22.99,23.61,24,29.77,30,36,37,39.26,39.99],[.7,1,.8,.8,.65,.065,.08,.91,.91,.76,.84,.98,.87,0])
y=np.tanh(dry*.94)*.59*gain[:,None]
sf.write('assets/voltage.wav',y,sr,subtype='PCM_16')
def db(y):return np.round(10*np.log10(np.mean(y*y)+1e-12),1)
print('dB RMS for each second', [float(db(y[i*sr:(i+1)*sr])) for i in range(40)])
