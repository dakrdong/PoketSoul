from pathlib import Path
import subprocess as sp,numpy as np
from scipy import signal as ss
import sys
if len(sys.argv)!=3:
 raise SystemExit("사용법: python arrange.py 새_세션_폴더 제공받은_MP3")
path=Path(sys.argv[2])
x=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(path),'-ar','48000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2)
B=16875
# 4 sixteenth-note subdivisions per quarter at 512/3 beats per minute.
def read(i):
 start=6110+round(i*B/4)+510
 a=x[start:start+3100]
 f=np.abs(np.fft.rfft(a*np.hanning(len(a))[:,None],12000,axis=0))[50:450]
 line=np.maximum(0,f[:,0]-f[:,1]*.83)
 common=np.minimum(f[:,0],f[:,1])
 def strongest(y):
  inds=ss.find_peaks(y,height=max(17,y.max()*.54),distance=4)[0]
  if len(inds)==0:return None
  return int(round(69+12*np.log2((inds[0]+50)/110)))
 return strongest(line),strongest(common),strongest(f[:,0]),strongest(f[:,1])
notes=[read(i) for i in range(53*16)]
if __name__=='__main__':
 for b in range(53):
  print('%02d'%b,*(''.join('  ' if j and n[k]==rows[j-1][k] else str(n[k] or '--') for j,n in enumerate(rows)) for rows in [notes[b*16:(b+1)*16]] for k in (0,1)))
