"""Short pre-contact foley for the Ash Sanctuary. Run with the project SynthDive venv."""
import argparse
from pathlib import Path
from synthdive.sfx_styles import sound as f
from water_parry import make

def layers():
    # Tension, a shoulder settling under the shell, air being drawn in.
    yield 'shoulder-set',.241,-13,[
      f('wood_creak',.001,.158,.86,start=.345,rate=.90,highpass=220,lowpass=1800,release=.102),
      f('paper',0,.128,.92,start=.994,rate=.72,highpass=580,release=.081),
      f('leaves',.015,.175,.52,start=.48,rate=1.47,highpass=870,attack=.022,release=.103),
      f('wood_tap',.066,.105,.65,start=.002,rate=.52,lowpass=1000,release=.086),
      f('pink_noise',.002,.16,.32,attack=.022,highpass=540,lowpass=1050,lowpass_end=3140,release=.095)]
    # High spray peeling off a descending shell. No low explosion here.
    yield 'rain-descent',.216,-12.5,[
      f('shower',0,.173,1.03,start=.325,rate=1.64,highpass=880,attack=.012,release=.093),
      f('stream',.003,.156,1.16,start=.12,rate=1.66,highpass=410,release=.092),
      f('pink_noise',.001,.181,1.35,attack=.016,lowpass=4580,lowpass_end=840,highpass=680,release=.125),
      *[f('drip',.003+j*.034,.069,.55-.08*j,start=.058,rate=2.05-.36*j,highpass=1050,pan=(-1)**j*.27,release=.037) for j in range(4)]]
    # A cylinder travels along the guide then bottoms in the rack.
    yield 'turret-seat',.275,-12,[
      f('drawer',0,.132,1.1,start=.198,rate=1.55,highpass=380,release=.065),
      f('zipper',0,.091,.52,start=.089,rate=.85,highpass=490,lowpass=3700,release=.033),
      f('door_latch',.024,.12,.82,start=.183,rate=.88,highpass=620,lowpass=4100,release=.076),
      f('door_knock',.081,.135,1.15,start=.212,rate=.78,lowpass=760,release=.096),
      f('door_latch',.092,.105,.82,start=.001,rate=1.31,highpass=920,release=.09)]
    # Air column at the floor, releasing sideways through the cracked slabs.
    yield 'pressure-vent',.32,-12,[
      f('seashore',.001,.261,1.07,start=.7,rate=1.81,highpass=190,attack=.014,release=.153),
      f('pink_noise',0,.26,1.98,highpass=240,lowpass=1060,lowpass_end=5880,attack=.029,release=.129),
      f('shower',.027,.216,.9,start=.005,rate=.65,highpass=760,attack=.023,release=.146),
      *[f('pebble',.02+i*.037,.093,.37+i*.09,start=.055,rate=.96+i*.26,pan=(-1)**i*.36,release=.069) for i in range(4)]]
    # Low flexible whip getting taut, separated from the high slap at impact.
    yield 'tail-coil',.205,-12.4,[
      f('zipper',0,.102,.53,start=.114,rate=.72,highpass=440,lowpass=3040,release=.055),
      f('wood_creak',.005,.13,1,start=.498,rate=1.32,highpass=420,attack=.002,release=.077),
      f('pink_noise',0,.153,.69,highpass=350,lowpass=1010,lowpass_end=5770,attack=.024,release=.078),
      f('leaves',.009,.145,.53,start=.71,rate=1.8,lowpass=4910,release=.091)]

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    dest=parser.parse_args().output
    if dest.exists(): raise FileExistsError(dest)
    make(dest,layers,972)
