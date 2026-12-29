"""SynthDive performance of the MP3 supplied by the player. No decoded audio is mixed.
Run arrange.py NEW_TAKES INPUT_MP3, then master.py NEW_TAKES NEW_MIX.
48 kHz. The first 10 bars play once. Bars 10 through 52 repeat."""
from pathlib import Path
import json, random, math, sys, hashlib
from synthdive.engine import render
from scan import path, notes
out=Path(sys.argv[1]);out.mkdir(exist_ok=False)
S=48000
# Left pulse read at 1/16. Undo octave errors at unisons with the centred wave.
# All note numbers are local transcriptions of this particular uploaded take.
def bar(*pairs):
    assert sum(n for p,n in pairs)==16,pairs
    return pairs
def count(q,*a):return bar(*[(i,q) for i in a])
def split(a,b):return count(8,a,b)
def turn(n):return bar((n,4),(n+1,2),(n+2,2),(n+2,2),(n+2,2),(n+2,2),(n+2,2))
def answer(n):return bar((n+7,2),(n,4),(0,2),(n,4),(0,2),(n+12,2))
sweep=[76,76,79,84,88,84,79,77]
intro=[count(1,*[n[0] for n in notes[j:j+16]]) for j in (0,16)]
def call(n,m):
    return bar((76,2),(0,2),(n,3),(0,1),(76,2),(0,2),(m,3),(0,1))
intro+=[call(0,0),call(0,0),call(88,88),call(88,75)]+[count(1,*(sweep*2))]*3+[count(1,*sweep,76,76,0,0,75,75,80,80)]
A=[split(76,75),split(74,71),bar((70,4),(71,12))]
phrase=A+[bar((71,4),(69,2),(71,2),(72,1),(71,3),(69,2),(66,2))]+A+[
    bar((75,4),(76,2),(71,2),(76,3),(71,1),(76,2),(0,2)),
    count(4,71,83,74,74),count(4,77,77,74,74)]
bridge=[bar((76,2),(0,2),(74,4),(76,2),(0,2),(77,4)),
    bar((76,2),(0,2),(74,4),(76,2),(71,2),(0,2),(74,2)),
    count(1,76,76,74,76,77,77,77,77,76,76,78,77,76,75,76,78),
    count(1,76,76,77,76,74,74,74,75,76,76,71,71,0,0,74,74),
    turn(76),answer(71),turn(77),answer(72),turn(78),answer(73),
    bar((0,2),(73,3),(0,2),(73,5),(76,2),(77,2)),count(2,78,73,78,73,78,73,78,73),
    count(2,78,73,78,73,78,73,78,73)]
climb=[bar((73,4),(74,12)),count(16,74),count(16,76),count(16,81),count(16,77),
       split(84,82),count(16,81),count(16,81)]+[count(2,74,73,71,73,74,73,78,74)]*2
reprise=A+[split(74,72)]+A+[split(74,77),count(16,76),bar((82,4),(83,12))]
lines=intro+phrase+bridge+climb+reprise
assert len(lines)==53
roots=[40]*10+[(40,39),(38,35),(41,35),35,(40,39),(38,35),(41,35),40,40,40]+[
    (40,38,40,41),(40,38,40,35),(40,38,40,41),(40,38,40,35),40,40,41,41,42,42,42,42,42]+[
    43,43,45,45,34,34,45,45,43,43]+[40,(40,42),42,42,40,(40,42),42,42,40,40]
assert len(roots)==len(lines)
seed=30052
rng=random.Random(seed)
stems={k:[] for k in ('kit','bass','wall','arc','bow','horn','lead')}
def n(key):return float(440.*2**((key-69)/12))
def note(bus,v,a,k,d,g,pan=0,vel=95,**kw):
    if k is not None:kw['pitch']=n(k)
    stems[bus].append(dict(voice=v,at=max(0,a),gain=g,duration=d,pan=pan,velocity=vel,**kw))
def drum(t,piece,g,d=.7,pan=0,v=105):
    note('kit','drums',t,None,d,g,pan,v,piece=piece)
def lift(k,lo):
    while k<lo:k+=12
    return k
for b,row in enumerate(lines):
    t=4*b
    sparse=2<=b<6 or 20<=b<22
    slow=33<=b<41 or b in (18,19)
    big=b in (0,6,10,14,18,20,24,28,33,37,41,43,47,51)
    fill=b in (1,5,9,13,17,19,23,27,32,36,40,42,46,50,52)
    r=roots[b];r=r if isinstance(r,tuple) else (r,)
    def root(j):return r[min(len(r)-1,int(j*len(r)/4))]
    # Two distinct takes, asymmetrically picked. Long notes open up on the climb.
    pattern=([0,2] if sparse else [0,1.5,2.5] if slow else
      [0,.5,.75,1.5,2,2.5,3.25,3.5] if b%2 else [0,.75,1,1.5,2,2.75,3.5])
    if b in (0,1):pattern=[0,1,2,3]
    for j,pos in enumerate(pattern):
        r0=root(pos)
        gap=(pattern+[4])[j+1]-pos
        full=pos in (0,2) or slow or sparse or pos in (1.5,3.5)
        length=min(.38 if sparse else 1.71 if slow else .69 if full else .21,.91*gap)
        for hand in (-1,1):
            start=t+pos+(.022 if hand==1 else .002)+rng.random()*.008
            note('wall','electric_guitar',start,lift(r0,40),length,
                 .75 if full else .65,hand*.77,rng.randint(93,115),drive=.80 if hand==1 else .91,
                 articulation='power_chord' if full else 'picking',release=.066 if full else .031)
    ticks=[0,2] if sparse else [0,.75,1.5,2,3,3.5] if slow else [0,.5,1,1.5,2,2.5,3,3.5]
    for j,pos in enumerate(ticks):
        k=root(pos)
        if k>41:k-=12
        if j==len(ticks)-1 and b in (32,34,38,42,52):k=lift(notes[b*16+14][1] or (k+12),38)-24
        while k<27:k+=12
        d=.46 if sparse else ((ticks+[4])[j+1]-pos)*.93
        note('bass','pick_bass',t+pos,k,d,.86 if pos%1==0 else .67,0,rng.randint(86,106),release=.052)
        if pos%1==0:note('bass','finger_bass',t+pos+.01,k,d,.32,0,91,release=.07)
    if big:
        drum(t,'crash',.56,3.8,(-1)**b*.33,101)
        note('kit','timpani',t,lift(root(0),38),1.4,.81,-.12,113)
    kicks=([0,2] if sparse else [0,.75,1.5,3,3.5] if slow else
       [0,.5,1.5,2,2.25,2.75,3.5] if b%2 else [0,.75,1.5,2,2.5,3.5])
    for j in kicks:drum(t+j,'kick',1.13 if j%1==0 else .92,.82,0,rng.randint(103,119))
    if not sparse:
        for j in ([2] if slow else [1,3]):
            drum(t+j+.009,'snare',1.02,.87,.04,113)
        for j in range(8):
            v=rng.randint(66,82) if j%2==0 else rng.randint(48,65)
            drum(t+j/2+rng.random()*.017,'ride' if slow or b>=43 else 'open_hat' if j==7 else 'closed_hat',.36 if slow else .30,.64 if slow else .32,-.3,v)
        if b%2:drum(t+1.743,'snare',.24,.32,.04,62)
    if fill:
        for j in range(4):
            drum(t+3+.25*j,'snare' if j==0 else 'high_tom' if j==1 else 'low_tom',.64+.054*j,.66,.15*j-.16,85+j*8)
    if 3<=b<=9:
        response={3:(0,63),4:(71,72),5:(74,72),6:(71,72),7:(74,72),8:(71,72),9:(74,0)}
        for j,k in enumerate(response[b]):
            if k:
                note('horn','horn',t+2*j+1,k-12,.91,.96,.15,106,release=.11)
                note('bow','strings',t+2*j+1,k,.88,1.06,-.24,105,release=.09)
    # Bowed pulse follows the recording's shared wave channel rather than its carrier harmonics.
    if not sparse:
        for j in range(8):
            f=notes[16*b+j*2][1]; k=root(j/2)
            if not f or f>=80:f=k+24
            while f>73:f-=12
            f=lift(f,52)
            note('arc','spiccato',t+.5*j+.003,f-12,.39,.72 if not j%2 else .56,-.37,92,release=.09)
            if b in range(24,33) or b in range(41,53):
                note('arc','spiccato',t+.5*j+.018,f,.26,.42,.44,82,release=.057)
    if b in range(10,20) or b>=31:
        for j,k in enumerate(r):
            note('horn','horn',t+4*j/len(r),lift(k,41),3.83/len(r),.62,.34,91,release=.24)
            note('bow','strings',t+4*j/len(r)+.025,lift(k,46),3.77/len(r),.42,.45,80,release=.28)
    at=t
    for k,c in row:
        d=c/4
        if k:
            # Octave doubling on the longer phrases, staccato response for the runs.
            vel=rng.randint(86,101)
            tone=k-12 if k>84 or b<10 else k
            note('lead','electric_guitar',at,tone,max(.09,d*.94),.73 if 2<=b<6 else .88,-.09,vel,articulation='picking',drive=.51,release=min(.13,d*.13))
            if b>=10 or b<2:
                if d>=.72:
                    note('bow','strings',at,k,d*.98,.93,-.26,99,release=.15)
                    note('horn','horn',at+.01,k-12,d*.94,.90,.08,95,release=.13)
                else:note('bow','spiccato',at,k,min(.46,d*.95),1.03,-.13,101,release=.08)
            if b<10 or b in (24,26,28,41,42):
                note('arc','piano',at+.009,k,d*.88,.59,.33,93,release=.11)
        at+=d
for i,(name,events) in enumerate(stems.items()):
    form=dict(kind='bgm',length=212,bpm=512/3,seed=seed+i,events=events,room=.035 if name in ('bass','wall','kit') else .115,
              reverb_seconds=.63 if name in ('bass','wall','kit') else 1.32,peak_db=-2.2)
    with (out/(name+'.json')).open('x') as fh:json.dump(form,fh)
    report=render(form,str(out/(name+'.wav')),cc0_only=True)
    print(name,len(events),flush=True)
with (out/'input-sha256.txt').open('x') as fh:print(hashlib.sha256(path.read_bytes()).hexdigest(),file=fh)
