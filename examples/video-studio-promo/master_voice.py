"""Rebuild the Hope mix from the twelve cached ElevenLabs takes without making service calls."""
from pathlib import Path
import json,re,subprocess as sp
import soundfile as sf
import numpy as np
raw=dict(s.split() for s in Path('review/raw-lines.txt').read_text().splitlines())
script=json.loads(Path('elevenlabs.json').read_text())
renders=Path('renders')
renders.mkdir(exist_ok=True)
out=Path('assets/hope')
out.mkdir(parents=True,exist_ok=True)
rate=48000
voiceover=np.zeros(40*rate)
files={}
now=0
for shot in script['scenes']:
    name=shot['id']
    start=now
    window=shot['beats']*60/script['bpm']
    now+=window
    if name not in raw:continue
    x,sr=sf.read(raw[name])
    assert sr==rate and x.ndim==1
    if name=='cue':
        cut=round(.973*rate)
        assert np.max(abs(x[cut-600:]))<.001
        x=x[:cut].copy()
        x[-480:]*=np.linspace(1,0,480)
    assert len(x)<=rate*window
    stats=sp.run(['ffmpeg','-nostdin','-nostats','-hide_banner','-i',raw[name],'-af','ebur128=peak=true','-f','null','-'],stderr=sp.PIPE,text=True,check=True).stderr
    loudness=float(re.findall(r'I:\s+(-?\d+\.\d+) LUFS',stats)[-1])
    x=x*10**((-20.8-loudness)/20)
    # Smoothed lookahead control limits only the tallest peaks.
    ms=rate//1000
    ceiling=10**(-4.3/20)
    m=np.max(np.abs(np.pad(x,(0,-len(x)%ms)).reshape(-1,ms)),axis=1)
    excess=np.maximum(0,1-ceiling/np.maximum(m,1e-8))
    envelope=np.zeros_like(m)
    for lag in range(-7,48):
        weight=min(1,(8+lag)/5,(48-lag)/45)
        lo=max(0,lag);hi=len(m)+min(0,lag)
        envelope[lo:hi]=np.maximum(envelope[lo:hi],weight*excess[lo-lag:hi-lag])
    x*=1-np.interp(np.arange(len(x))/ms,np.arange(len(m)),envelope)
    f=out/(name+'.wav')
    sf.write(f,x,sr,subtype='PCM_16')
    files[name]=str(f)
    now_sample=round(rate*start)
    voiceover[now_sample:now_sample+len(x)]=x
    line=shot.pop('narration')
    shot.setdefault('caption',line)
    shot['audio']=str(f)
    if name=='voice':
        peaks=[round(74*np.sqrt(np.max(np.abs(z))/np.max(np.abs(x)))) for z in np.array_split(x,151)]
        length=len(x)/sr
    print(f'{name:7s}  {len(x)/sr:5.3f}s / {window:3.1f}s  gain {-20.8-loudness:+.1f} dB  peak {20*np.log10(np.max(abs(x))):.2f} dB')
sf.write(renders/'Hope-Voiceover.wav',voiceover,rate,subtype='PCM_24')
Path('review/lines.txt').write_text(''.join(f'{k} {v}\n' for k,v in files.items()))
Path('studio.json').write_text(json.dumps(script,indent=2)+'\n')
html=Path('design.html.in')
s=html.read_text()
s=re.sub(r'const peaks=\[.*?\];','const peaks='+json.dumps(peaks)+';',s)
s=re.sub(r'const voiceDuration=[0-9.]+;',f'const voiceDuration={length};',s)
html.write_text(s)
