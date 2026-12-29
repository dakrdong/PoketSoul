import sys, subprocess,json
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy import signal as s
from scipy.ndimage import uniform_filter1d
takes=Path(sys.argv[1]); out=Path(sys.argv[2]);out.mkdir(exist_ok=False)
sr=48000
a=40*16875
b=212*16875
def take(name,db,lo,hi,pre=0):
 rate,y=wavfile.read(takes/(name+'.wav'));assert len(y)==b and sr==rate
 y=y.astype('float32')/32768
 if pre:y=np.roll(y,-round(pre*sr),axis=0)
 sos=s.butter(2,[lo,hi],'bandpass',fs=sr,output='sos')
 y=s.sosfilt(sos,y,axis=0).astype('float32')
 return y*(10**(db/20)/np.mean(y**2)**.5)
kit=take('kit',-18.6,37,13700)
bass=take('bass',-21.4,34,1900)
bass=np.tanh(bass*3.7)*.314
wall=take('wall',-21.0,110,5640)
bow=take('bow',-21,155,7800,.017)
arc=take('arc',-23,105,7200,.009)
lead=take('lead',-21.8,260,6000)
horn=take('horn',-23,97,4600,.026)
# Short lead delay spread opposite the original pick. Leave the centre for signals.
band=wall+arc+bow+horn+lead
for ms,g in [(131,.176),(264,.131),(394,.072)]:
 band+=np.roll(lead[:,::-1],round(sr*ms/1000),0)*g
energy=uniform_filter1d(np.abs(s.sosfilt(s.butter(2,128,'low',fs=sr,output='sos'),kit.mean(1))),2600)
duck=np.clip(1-1.41*energy,.75,1)
mix=kit+band*duck[:,None]+bass*duck[:,None]
loud=uniform_filter1d((mix**2).mean(1),21000)**.5
mix*=np.clip((.188/(loud+.00001))**.47,.78,1.29)[:,None]
mix=np.tanh(1.52*mix)*.9
# Preserve each attack at the top of bar 11. The last 52 ms approach
# the identical sample on both visits. Encoder tail is actual loop data.
nb=round(.052*sr)
q=(.5-.5*np.cos(np.linspace(0,np.pi,nb)))[:,None]
mix[-nb:]=mix[-nb:]*(1-q)+mix[a-nb:a]*q
mix[:132]*=np.linspace(0,1,132)[:,None]
def wav(name,y):
 p=out/(name+'.wav')
 assert not p.exists()
 wavfile.write(p,sr,(y*32767).round().astype('<i2'))
def mp3(name,y):
 subprocess.run(['ffmpeg','-n','-v','error','-f','f32le','-ar',str(sr),'-ac','2','-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a','224k',str(out/(name+'.mp3'))],input=y.astype('<f4').tobytes(),check=True)
wav('intro',mix[:a]);wav('loop',mix[a:]);mp3('Champion-Phase-II',mix)
mp3('citadel-champion',np.vstack([mix,mix[a:a+sr]]))
wav('seam',np.vstack([mix[-3*sr:],mix[a:a+4*sr]]))
with (out/'points.json').open('x') as fp:
 json.dump(dict(rate=sr,entry=a,end=b,body=b-a,level=round(10*np.log10(np.mean(mix**2)),3),max=float(abs(mix).max()),edge=float(abs(mix[a]-mix[-1]).max())),fp)
