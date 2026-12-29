"""Alternate cue for falling water. No impact or metal layer."""
from windups import make, f
from pathlib import Path
import sys
def score():
    yield 'falling-spray',.264,-12.2,[
        f('shower',0,.208,1.6,start=.213,rate=.78,highpass=820,attack=.014,release=.12),
        f('pink_noise',.001,.194,1.75,attack=.019,highpass=520,lowpass=6820,lowpass_end=910,release=.127),
        f('seashore',.001,.218,1.08,start=1.1,rate=1.76,attack=.012,highpass=310,lowpass=1500,release=.125),
        f('stream',.012,.193,1.72,start=.33,rate=.91,attack=.005,highpass=450,release=.106),
        f('drip',.03,.105,.26,start=.061,rate=1.22,attack=.021,highpass=720,release=.081)]
if __name__=='__main__':
    folder=Path(sys.argv[1])
    if folder.exists(): raise FileExistsError(folder)
    make(folder,score,979)
