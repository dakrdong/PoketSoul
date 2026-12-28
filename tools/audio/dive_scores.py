"""SynthDive stems for the stone courtyard. Times are seconds (60 bpm for beds)."""
from synthdive.sfx_styles import sound as f, tone

# Supporting the accents in the project's existing performances. Offsets
# refer to the musical portion, excluding the .12 s decoder handles.
ACCENTS = {
    'salt': [.09, 3.77, 5, 8.77, 10, 13.8, 15.03, 17.51, 18.76, 21.64],
    'gale': [.01, 1.31, 2.52, 4.67, 5, 8.73, 11.86, 15.12, 16.91],
    'titan': [.01, 4.34, 5.09, 5.84, 8.09, 8.84, 10.99, 14.28, 17.09,
              20.84, 22.99, 27.01, 29.18, 30.49, 34.62],
    'bgm-battle': [2.04, 6.09, 8.09, 10.09, 14.09, 24.09, 28.09, 30.09,
                   40.09, 42.09, 50.09, 52.09, 58.01],
    'bgm-fury': [.64, 4.64, 8.64, 12.64, 16.64, 19.64, 24.64, 26.64,
                 30.64, 34.64, 37.64, 38.64, 40.64, 42.64, 45.64],
}
LOOPS = {'vigil':13.8, 'salt':22.5, 'gale':17.5, 'titan':36, 'bgm-battle':64,
         'bgm-field':48, 'bgm-fury':48, 'barrier':2, 'spin':2, 'jet':2,
         'charge':2, 'undertow':2}
NEW = {'salvo-a':.29, 'salvo-b':.27, 'focus':3, 'beam':1.57}


def drum(at, vel=86, style='hit', gain=1):
    return dict(voice='concert_bass_drum', at=at, velocity=vel, articulation=style,
                gain=gain, **(dict(duration=.56, release=.64) if style=='hit' else {}))


def floor(at, rate=1, size=1):
    return [f('footstep',at,.17,1.4*size,rate=rate,lowpass=2600,decay=.09),
            f('pebble',at+.021,.123,.67,start=.058,rate=rate*1.13,highpass=560,pan=-.17,decay=.085),
            f('paper',at+.007,.095,.69,start=.48,rate=rate*1.25,highpass=950,pan=.21,release=.049)]


def gust(at, span, pitch, pan=0):
    return [f('pink_noise',at,span,.88,start=.59,highpass=114,lowpass=pitch,
              lowpass_end=335,resonance=.19,pan=pan,attack=span*.54,release=span*.76),
            f('paper',at+.012,span*.85,1.12,start=.39,rate=.168/span,
              highpass=410,lowpass=pitch*2,pan=-pan,attack=span*.22,release=.063)]


def arc(at, duration, count):
    # Irregular spacing and alternating sides keep a discharge distinct from a bell.
    return [f('white_noise',at+duration*(i/count)**1.53,.008,.36/(1+i*.13),
              start=.17*i,highpass=2500,lowpass=9500,attack=.00015,release=.012,
              rate=1.02+(i*13%11)*.105,pan=(-1)**i*.32,decay=.004) for i in range(count)]


def music(n, d):
    if n in ACCENTS:
        events=[]
        for i,t in enumerate(ACCENTS[n]):
            events.append(drum(t, [102,76,94,78,88][i%5], 'muted' if i%3==1 else 'hit'))
            if n=='titan':
                events.append(f('door_latch',t+.006,.093,.72,start=.185,rate=.61,lowpass=2800))
            elif i%4==2:
                events.append(f('seashore',t-.85,.84,.53,attack=.72,pan=.4,release=.55,lowpass=2450))
        return events, .26 if n=='titan' else .21
    if n in ('bgm-field','vigil'):
        return [f('wind',0,d,1.1,lowpass=1150,swell=.115,swell_depth=.65,pan=-.56),
                f('seashore',0,d,.77,start=2.36,lowpass=2600,swell=.163,pan=.54),
                f('thunder',d*.61,3,.37,rate=.72,lowpass=205,release=1.4,attack=.7)], .17
    if n in ('last-tide','bgm-victory'):
        return [drum(.03,97), f('wind',.07,1.45,1.16,highpass=410,pan=.18,release=1.2),
                f('keys',.17,.61,.27,start=.67,rate=.66,highpass=2500,release=.6)], .25
    if n in ('dusk','bgm-defeat'):
        return [f('thunder',0,3,.95,rate=.72,lowpass=150,release=2.5),
                f('seashore',.4,3.2,.54,rate=.75,pan=.33,lowpass=1320,attack=1.6,release=2.3)], .23
    raise KeyError(n)


def effects(n, d):
    """Return score events and the weight of the new stem against the original."""
    if n in ('salvo-a','salvo-b'):
        r=1 if n=='salvo-a' else 1.18
        return [f('gunshot',0,.083,.87,rate=r,lowpass=5100,decay=.044,release=.069),
                f('door_latch',.019,.065,1.13,start=.184,rate=r*.76,highpass=620,pan=.16),
                f('thunder',.004,.09,.92,start=.46,rate=1.6,lowpass=248,release=.14),
                f('keys',.08,.07,.16,start=1.35,rate=r,highpass=3100,pan=-.2),
                tone('sine',0,182*r,.099,.23,end_pitch=58,attack=.001)],1
    if n=='focus':
        return [f('wind',0,2.76,1.35,attack=1.8,lowpass=216,lowpass_end=2500,release=.24),
                f('rainmaker',.13,2.76,1.14,highpass=780,reverse=True,attack=2.2,pan=.32),
                f('thunder',0,2.88,.72,rate=.81,lowpass=163,attack=1.34),
                tone('pad',.22,87,2.76,.138,end_pitch=407,pan=-.3),
                tone('pad',.45,135,2.54,.105,end_pitch=412,pan=.3),
                *arc(1.76,1.15,12)],1
    if n=='beam':
        return [f('bomb',0,.55,.85,rate=1.22,lowpass=2200,release=.86),
                f('gunshot',0,.19,.58,rate=.66,highpass=428,lowpass=5100),
                f('pink_noise',0,1.12,1.13,lowpass=3900,lowpass_end=474,highpass=120,
                  resonance=.18,attack=.018,release=.41),
                f('fire',.01,1.04,.74,start=1.07,highpass=1700,pan=-.26,release=.31),
                f('thunder',0,1.07,1.06,start=.48,rate=1.13,lowpass=172,pan=.23,release=.46),
                tone('pad',.002,362,1.19,.22,end_pitch=69), *arc(0,.8,9)],1
    if n.startswith('step'):
        r=[1.29,1.43,1.2][int(n[-1])-1]
        return [f('footstep',0,.088,.47,start=.055,rate=r,lowpass=1250,decay=.047),
                f('paper',.008,.079,.55,start=.51,highpass=1350,rate=r,decay=.033),
                f('pebble',.012,.06,.14,start=.067,rate=r*1.25,highpass=730,decay=.033)],.56
    if n in ('roll','hop','bstep','thud'):
        deep=n in ('bstep','thud')
        events=floor(.032 if n=='roll' else 0,.62 if deep else 1.16)
        if n=='roll':
            events+=gust(0,.24,1520,-.26)+floor(.22,1.09,.67)+[f('leaves',.08,.27,1,rate=1.6,decay=.21)]
        if deep: events.append(drum(0,87,'muted',.73))
        return events,.79
    if n in ('swing1','swing2','tail','swipe','claw','jab','dash'):
        span,hz,pan={'swing1':(.092,2750,-.32),'swing2':(.132,2120,.32),
            'tail':(.19,1600,.4),'swipe':(.23,1320,-.31),'claw':(.11,3680,.25),
            'jab':(.074,1750,-.14),'dash':(.17,3300,-.32)}[n]
        e=gust(0,span,hz,pan)
        if n in ('dash','claw'): e+=arc(.02,span,4)
        if n=='tail': e+=[f('match',.115,.065,.74,rate=.82),*gust(.103,.093,2800,-.4)]
        return e,.77
    if n in ('hit1','hit2','hurt','crush','slam','stagger','topple','fall','shatter','rampart','breakwater','seal-stop'):
        r={'hit1':1.17,'hit2':.77,'hurt':1.35,'shatter':1.44}.get(n,.61)
        e=[f('door_knock',0,.11,1.29,start=.208,rate=.89*r,lowpass=2740),
           f('wood_tap',0,.073,.66,rate=r),f('wood_creak',.007,.15,.71,start=.331,rate=r),
           f('pebble',.042,.145,.78,start=.055,rate=r,pan=-.2,release=.11),
           f('paper',.008,.12,.83,start=.53,highpass=900,rate=r,pan=.17)]
        if n=='hurt':
            return [f('wood_creak',0,.214,1.4,start=.31,rate=1.34),
                    f('paper',0,.108,.76,start=.51,highpass=930),
                    f('door_knock',0,.124,.6,start=.208,rate=.89,lowpass=910),
                    *gust(.04,.16,2190,.12)],.39
        if n=='shatter':
            e+=[f('glass',i*.058,.14,.71/(i+1),pan=(-1)**i*.47,rate=1+i*.24) for i in range(5)]
        elif n in ('hit1','hit2'):
            e+=[f('gunshot',0,.032,.31,rate=r,highpass=730,lowpass=4500,release=.04)]
        else:
            e+=[drum(.014,104), f('thunder',0,.38,1.18,start=.46,lowpass=196,release=.87),
                *floor(.133,.62),*floor(.246,.81,.52)]
            if n in ('rampart','breakwater','topple'): e+=floor(.45,.68)+[drum(.41,80,'muted')]
        return e,{'hit1':.67,'hit2':.49}.get(n,.54)
    if n in ('lock','guard','brace','block','clang','parry','cue'):
        r={'lock':1.29,'guard':.84,'brace':.56,'block':.68,'clang':.93,'parry':1.16,'cue':1.23}[n]
        e=[f('door_latch',0,.087,1.2,start=.185,rate=r,highpass=226),
           f('keys',.026,.184,.65,start=.732,rate=r,highpass=1700,pan=.22),
           f('wood_tap',.003,.062,.39,rate=r,lowpass=1860)]
        if n in ('clang','block','brace'): e+=floor(.022,r)
        if n=='parry':
            e += [f('glass',.018,.25,.79,rate=.84,pan=-.23),
                  f('gunshot',0,.08,.65,rate=1.5,lowpass=3700),*arc(.006,.18,7),
                  f('wind',.06,.4,.63,lowpass=1900,release=.45)]
        return e,.43 if n in ('clang','parry') else .69
    if n in ('charge','barrier','jet','undertow','spin'):
        if n in ('charge','barrier'):
            return [f('fire',0,2,.62,start=.92,highpass=390,lowpass=6300,swell=2,pan=.29),
                    f('wind',0,2,1.17,lowpass=580,swell=1,pan=-.22),
                    *arc(.06,1.87,13 if n=='charge' else 7)],.72
        return [f('shower',0,2,.97,highpass=750,pan=.32,lowpass=5200,swell=4 if n=='spin' else 1),
                f('seashore',0,2,1.51,start=2,rate=.76,lowpass=1150,pan=-.32),
                f('wind',0,2,1.62,lowpass=338,swell=4 if n=='spin' else 1,swell_depth=.72)],.61
    if n in ('burst','thunder','zap1','zap2'):
        big=n in ('burst','thunder')
        e=[f('match',0,.11,1.21,rate=1.39),*arc(.006,.38 if big else .17,11 if big else 6),
           f('fire',.002,.34 if big else .13,.87,start=1.62,highpass=780,lowpass=8100,release=.15),
           f('gunshot',0,.064,.49,rate=.67 if big else 1.34,lowpass=4250)]
        if big: e+=[f('thunder',.025,1.02,1.34,start=.46,rate=1.32,lowpass=940,release=.87)]
        return e,.73
    if n in ('cannon','lob','wave','surge','splash','sea-foam','pressure','maelstrom','torrent'):
        d0=min(d-.53, {'lob':.41,'cannon':.63,'wave':1.4,'surge':1.91,'splash':.58}.get(n,d))
        build=n in ('wave','maelstrom')
        foam=n in ('sea-foam','lob','splash')
        e=[f('seashore',0,d0,1.5,rate=.87,start=.37,lowpass=1480,pan=.36,attack=.34 if build else .006,release=.52),
           f('stream',.02,d0,.83 if foam else .14,start=1.83 if build else .5,
             highpass=700,lowpass=5300,pan=-.41,release=.39),
           f('shower',0,d0,.67,rate=1.26,highpass=1300,attack=.23 if build else .003,release=.28)]
        if n in ('cannon','lob','pressure','torrent'):
            e+=[f('bomb',0,.29,1.12,start=.23,rate=1.34,lowpass=1360,release=.42),*gust(.004,.14,1330,-.17)]
            if n=='cannon': e+=[f('gunshot',0,.085,.88,rate=.55,lowpass=1480,release=.14)]
        if n in ('splash','sea-foam','lob'):
            e+=[f('drip',.043+i*.069,.15,.53,rate=1.6-i*.23,pan=(-1)**i*.38) for i in range(4)]
        return e,.29 if n in ('sea-foam','pressure','maelstrom') else .76
    if n in ('warn','enrage','tired','growl','roar'):
        e=[f('wind',0,.73,1.5,lowpass=920,pan=.23,attack=.2,release=.44),
           f('wood_creak',0,.48,.68,start=.28,rate=.38,lowpass=1300,pan=-.17,attack=.11)]
        if n=='warn':
            return e+[f('thunder',0,.61,1.47,start=.49,lowpass=266,reverse=True,release=.086),
                      f('pink_noise',0,.63,.77,lowpass=185,lowpass_end=1090,attack=.52,release=.11)],.91
        if n!='tired': e+=[f('thunder',.045,1.08,1.07,rate=.69,lowpass=218,release=.96)]
        if n in ('roar','enrage'): e+=[drum(.17,101),drum(.65,74,'muted')]
        return e,.26 if n=='roar' else .58
    if n in ('drink','heal'):
        if n=='heal':
            return [f('glass',.034,.22,.23,rate=1.33),
                    f('rainmaker',.093,.94,.57,attack=.25,release=.54)],.34
        e=[f('bottle_cap',0,.119,.62,rate=1.13),f('drip',.088,.244,1,rate=1.17,pan=-.18),
           f('stream',.095,.44,.55,highpass=580,release=.21,pan=.14)]
        e += [f('drip',.38,.26,.73,rate=.82),f('wood_tap',.72,.08,.65,rate=1.17)]
        return e,.71
    raise KeyError(n)
