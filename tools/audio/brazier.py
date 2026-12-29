"""Unpitched courtyard ambience for the two-camera opening."""
from pathlib import Path
import sys, numpy as np
from synthdive.sfx_styles import sound as f
from synthdive_mix import read,encode,RATE,render
dest=Path(sys.argv[1])
dest.mkdir()
layers=[
 f('wind',0,14.5,1.18,rate=.78,highpass=100,lowpass=1420,swell=.136,swell_depth=.48,pan=-.47,attack=.2,release=.15),
 f('fire',0,14.5,.51,rate=.96,highpass=210,lowpass=3540,pan=.38,swell=.157,swell_depth=.41,attack=.24,release=.15),
 f('seashore',0,14.5,.33,start=1.3,rate=.84,lowpass=1030,pan=.2,attack=.21,release=.13),
 f('wind',0,14.5,.44,start=1.64,rate=.65,highpass=70,lowpass=990,pan=.42,attack=.2,release=.17)]
wav=dest/'courtyard-embers.wav'
render(dict(kind='sfx',length=14.5,seed=1084,events=layers,room=.09,reverb_seconds=.82,peak_db=-3),str(wav),cc0_only=True)
x=read(wav)[RATE//2:]; n=12*RATE
sample=x[:n].copy()
h=int(1.45*RATE);u=.5-.5*np.cos(np.pi*np.arange(h)[:,None]/h)
sample[:h]=sample[:h]*u+x[n:n+h]*(1-u)
sample*=min(.58/np.max(abs(sample)),.083/np.std(sample))
pad=round(.12*RATE)
encode(np.vstack((sample[-pad:],sample,sample[:pad])),dest/'courtyard-embers.mp3',160)
print(np.std(sample),np.max(abs(sample)))
