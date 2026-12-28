"""Remix the original PoketSoul cues in a fresh directory, without generational loss."""
import argparse
import json
import subprocess
import zlib
from pathlib import Path

import numpy as np
from scipy import signal
from synthdive.engine import render

from dive_scores import LOOPS, NEW, effects, music

RATE = 48000
PAD = round(.12*RATE)
THEMES = {'vigil', 'salt', 'gale', 'last-tide', 'dusk', 'titan'}
# Same edits as temple-mix.py. Preserve the placement of each cue against the game clock.
CUTS = {'vigil':(.8,13.8,.56), 'salt':(14.994,22.5,.35), 'gale':(37.494,17.5,.42),
        'last-tide':(54.81,3.19,0), 'dusk':(4.68,6.9,0), 'maelstrom':(.47,4.14,0),
        'pressure':(4.996,3.8,0), 'breakwater':(8.987,2.39,0), 'sea-foam':(12.48,2.08,0)}


def read(file):
    buf=subprocess.check_output(['ffmpeg','-v','error','-i',str(file),'-ar',str(RATE),
                                 '-ac','2','-f','f32le','-'])
    return np.frombuffer(buf,'<f4').reshape(-1,2).astype(float)


def encode(x, file, kbps):
    file.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-n','-f','f32le','-ar',str(RATE),'-ac','2',
                    '-i','-','-b:a',str(kbps)+'k',str(file)],input=x.astype('<f4').tobytes(),check=True)


def original(n, file, masters):
    if n in NEW:
        return np.zeros((round(NEW[n]*RATE),2))
    if masters and n in CUTS:
        t,d,k=(round(v*RATE) for v in CUTS[n])
        take=read(masters['temple' if n in THEMES else 'surgeSave'])
        x=take[t:t+d].copy()
        if k:
            a=np.linspace(0,np.pi/2,k)[:,None]
            x[-k:]=x[-k:]*np.cos(a)+take[t-k:t]*np.sin(a)
        return x
    if masters and n in ('roar','titan'):
        return read(masters[n])
    x=read(file)
    return x[PAD:-PAD] if n in LOOPS else x


def peak(x):
    return float(np.max(np.abs(x)))


def window_level(x):
    frames=len(x)//1920
    return np.sqrt(np.max(np.mean(x[:frames*1920].reshape(frames,-1)**2,axis=1)))


def filt(x, freq, kind='lowpass'):
    return signal.sosfilt(signal.butter(2,freq,kind,fs=RATE,output='sos'),x,axis=0)


def balance(x, bed, musical, loop, n, wet):
    # Match strongest 40 ms, not whole-file RMS. A long decay must not make
    # an otherwise identical attack louder. Give sustained music more headroom.
    if n in NEW:
        mix=bed
    else:
        x=x/window_level(x)
        bed=bed/window_level(bed)
        if not musical and not loop:
            # Keep early transients. Reduce the previous long baked-in room,
            # especially on quick actions that already feed the Web Audio reverb.
            end={'jab':.28,'swing1':.35,'swing2':.41,'step1':.25,'step2':.27,'step3':.24,
                 'clang':.74,'parry':1.34,'warn':.82,'claw':.43,'roll':.56,'hop':.38,
                 'hit1':.42,'hit2':.66,'splash':.95,'thud':.75,'burst':1.18}.get(n)
            if end:
                x*=np.exp(-np.maximum(0,np.arange(len(x))/RATE-end*.37)*5/end)[:,None]
        mix=(1-wet)*x+wet*bed
    # Feed the filter the previous cycle before processing looping material.
    prefix=mix[-RATE:] if loop else mix[:0]
    y=filt(np.concatenate((prefix,mix)),30 if musical else 36,'highpass')
    if musical:
        # Clear low-mid buildup, leave the centre available for gameplay.
        y-=.16*filt(y,[205,450],'bandpass')
        y+=.084*filt(y,[3700,9200],'bandpass')
        side=y-y.mean(axis=1,keepdims=True)
        y+=.09*side-.86*filt(side,135)
    else:
        y-=.15*filt(y,[2650,4900],'bandpass')
        y+=.09*filt(y,[125,290],'bandpass')
    y=y[len(prefix):]
    if n=='titan':
        # The original 36 s take starts and ends on different guitar waves.
        # Bridge just the ends, preserving every beat and the first drum strike.
        fade=np.linspace(0,1,288)[:,None]
        y[:288]*=fade
        y[-288:]*=fade[::-1]
    if not loop:
        y[:36]*=np.linspace(0,1,36)[:,None]
        fade=min(len(y)//5,round((.12 if musical else .042)*RATE))
        y[-fade:]*=np.linspace(1,0,fade)[:,None]
    y/=window_level(y)
    y=np.tanh(y*(.14 if musical else .205))
    # Peak caps coexist with an energy cap so sustained cues do not swamp impacts.
    target=-2.2 if musical else -4.3
    rms=-16 if musical else -12
    if n in ('pressure','roar','sea-foam','maelstrom','breakwater'): target=-2.8
    if n in ('salvo-a','salvo-b','focus'): rms=-15
    if n=='warn': rms=-14
    norm=np.sqrt(np.mean(y*y)) if musical else window_level(y)
    y*=min(10**(target/20)/peak(y),10**(rms/20)/norm)
    return np.concatenate((y[-PAD:],y,y[:PAD])) if loop else y


def process(file, args, masters):
    n=file.stem
    musical=n in THEMES or n.startswith('bgm-')
    loop=n in LOOPS
    x=original(n,args.source/file,masters)
    d=len(x)/RATE
    if loop and abs(d-LOOPS[n])>1/RATE:
        raise ValueError(f'{n}: unexpected length {d}')
    events,weight=(music if musical else effects)(n,d)
    score=dict(kind='sfx',length=d,seed=zlib.crc32(n.encode()),events=events,
               room=.17 if musical else .036,reverb_seconds=1.72 if musical else .49,peak_db=-2)
    if loop:
        score.update(kind='bgm',bpm=60)
    path=args.output/'stems'/file.with_suffix('.wav')
    path.parent.mkdir(parents=True,exist_ok=True)
    path.with_suffix('.json').write_text(json.dumps(score,indent=2)+'\n')
    report=render(score,str(path),cc0_only=True)
    y=balance(x,read(path),musical,loop,n,weight)
    dest=args.output/'sounds'/file
    encode(y,dest,192 if musical else 160)
    decoded=read(dest)
    if len(decoded)!=len(y) or not np.isfinite(decoded).all() or peak(decoded)<.08:
        raise ValueError(f'{file}: invalid decode')
    # Check intersample peaks after MP3 encoding, including release tails.
    tp=peak(signal.resample_poly(decoded,4,1,axis=0))
    if tp>.985:
        raise ValueError(f'{file}: too hot ({tp:.3f})')
    row=dict(file=str(file),seconds=len(y)/RATE,true_peak=round(20*np.log10(tp),2),
             rms=round(10*np.log10(np.mean(decoded**2)),2),layer=weight,
             attribution_required=report['attribution_required'])
    if loop:
        j=round(.108*RATE)
        stop=j+round(d*RATE)
        row['loop_jump']=round(peak(decoded[stop-1]-decoded[j]),6)
        row['loop_jump_limit']=round(peak(np.diff(decoded,axis=0)),6)
        if row['loop_jump']>row['loop_jump_limit']:
            raise ValueError(f'{file}: broken loop')
    print(json.dumps(row),flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('source',type=Path,help='original sounds directory')
    parser.add_argument('output',type=Path,help='new work directory')
    parser.add_argument('--masters',nargs=4,type=Path,metavar=('TEMPLE','WATER','TITAN','ROAR'))
    parser.add_argument('--only',nargs='+',help='cue names without extension')
    args=parser.parse_args()
    sources=sorted(p.relative_to(args.source) for p in args.source.rglob('*.mp3'))
    if not sources or any(p.stem in NEW for p in sources):
        parser.error('Use the original mix. Do not process the output again.')
    sources.extend(Path('temple',n+'.mp3') for n in NEW)
    if args.only:
        if set(args.only)-{p.stem for p in sources}:
            parser.error('Unknown cue')
        sources=[p for p in sources if p.stem in args.only]
    args.output.mkdir(parents=True,exist_ok=False)
    masters=dict(zip(('temple','surgeSave','titan','roar'),args.masters)) if args.masters else {}
    for file in sources:
        process(file,args,masters)
