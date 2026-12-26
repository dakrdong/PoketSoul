"""Local procedural effects for the wall encounter. python3 -B tools/audio/deluge.py"""
from sfx import OUT, SR, np, layer, room, band, noise, env, water, crackle, loopable, save
from sfx import thump, whoosh, metal, growl

def render():
    # Water drawn under negative pressure, pitch and gain follow the game clock.
    t = np.arange(round(2.25 * SR)) / SR
    pull = (band(noise(2.25), 50, 190)*3.8 + water(2.25, 240, 680, 15)*.55)
    pull *= .8 + .2*np.sin(4*np.pi*t)
    yield 'undertow', loopable(pull), .12

    # Three moving stone courses, then an electrical latch.
    blocks = [(i*.067, .85-i*.08, thump(132-i*7, 37, .35, .32)) for i in range(4)]
    stone = band(noise(.47), 96, 750) * env(round(SR*.47), .042, curve=2)
    yield 'rampart', room(layer(1.15, *blocks, (0, 1.5, stone), (.07, .7, crackle(.46)),
        (.32, .63, metal(.76, 422, [1, 1.54, 2.78, 4.35], 5))), .85, .32), 0

    # A short intake, solid low impact, sustained high-pressure core and foam.
    spray = water(1.12, 510, 3100, 48)*np.minimum(1, np.arange(round(SR*1.12))[::-1]/(.33*SR))
    yield 'torrent', room(layer(1.4, (0, 1, thump(213, 38, .57, 1)), (0, .82, whoosh(.24, 280, 4100, 500)),
        (.02, .81, growl(.76, 52, 29, 710)), (.035, .72, spray), (.9, .54, crackle(.36, 108))), 1.14, .34), 0

    yield 'seal-stop', room(layer(.88, (0, .8, thump(89, 32, .52)), (.01, .7, metal(.76, 287, [1, 1.92, 3.41], 4)),
        (.09, .35, water(.63, 980, 4200, 58))), .92, .28), 0

if __name__ == '__main__':
    for name, wave, pad in render():
        save(name, wave, OUT, -2.7, '112k', pad)
        print(name, round(len(wave)/SR, 3))
