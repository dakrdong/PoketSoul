"""Render the new Sound score and roar. Use the same 120ms loop handles as temple-mix.py."""
import sys, subprocess,wave
from pathlib import Path
import numpy as np
out=Path(__file__).resolve().parents[2]/'sounds/temple'
for path,name in zip(sys.argv[1:],['titan','roar']):
    with wave.open(path,'rb') as f:
        assert (f.getsampwidth(),f.getnchannels(),f.getframerate())==(2,2,48000)
        x=np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape(-1,2).astype(float)
    if name=='titan':
        assert len(x)==36*48000
        n=336
        x[:n]*=np.linspace(0,1,n)[:,None]
        x[-n:]*=np.linspace(1,0,n)[:,None]
        x=np.concatenate([x[-5760:],x,x[:5760]])
    x*=.83/np.abs(x).max()
    subprocess.run(['ffmpeg','-n','-loglevel','error','-f','f32le','-ar','48000','-ac','2','-i','-','-b:a','176k',str(out/(name+'.mp3'))],input=x.astype('<f4').tobytes(),check=True)
