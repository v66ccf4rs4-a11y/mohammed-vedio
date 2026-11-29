"""Score (synthesised mallets, additive build), foley from events.json, voice, ducking → out/mix.wav (48 kHz stereo)."""
import os, sys, json
import numpy as np, soundfile as sf, soxr
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

HERE = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(f'{HERE}/events.json'))
EV, DUR = E['ev'], E['dur']
B = 60 / 96
SEC = {e['id']: e['t'] for e in EV if e['type'] == 'sec'}
N = int((DUR + 0.5) * SR)
mus, fx, vox = (np.zeros((N, 2), np.float32) for _ in range(3))
rng = np.random.default_rng(3)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

# ── instruments (synthesised, dry) ─────────────────────────────────
def marimba(m, v=1.0, d=1.2):
    f, tt = hz(m), t_(d)
    x = np.sin(2 * np.pi * f * tt) * env_exp(d, .35) + .35 * np.sin(2 * np.pi * f * 3.93 * tt) * env_exp(d, .05) + .15 * np.sin(2 * np.pi * f * 9.2 * tt) * env_exp(d, .012)
    x[:96] *= np.linspace(0, 1, 96); return x * v
def glock(m, v=1.0, d=1.6):
    f, tt = hz(m), t_(d)
    return (np.sin(2 * np.pi * f * tt) * env_exp(d, .6) + .4 * np.sin(2 * np.pi * f * 2.76 * tt) * env_exp(d, .2)) * v
def vib(m, v=1.0, d=2.0):
    f, tt = hz(m), t_(d)
    return np.sin(2 * np.pi * f * tt) * env_exp(d, .9) * (1 + .25 * np.sin(2 * np.pi * 5.5 * tt)) * v
def pad(ms, d, v=1.0):
    tt = t_(d); x = sum(np.sin(2 * np.pi * hz(m) * (1 + k * .002) * tt + k) for m in ms for k in (-1, 1))
    a = np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8); return lp(x, 1800) * a * v / len(ms)
def pulse(d, v=1.0):
    tt = t_(d); return np.sin(2 * np.pi * 55 * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / B - np.pi / 2)) ** 3 * v
def shaker(v=1.0): d = .08; return hp(noise(d), 5000) * env_exp(d, .015) * v

def put(buf, x, at, gain=1.0, pan=0.0): add(buf, x.astype(np.float32), at, gain, pan)

# ── score: A minor pentatonic, one pattern; each tool adds a voice ──
PAT = [69, 72, 76, 74, 69, 79, 76, 72]                       # eighth notes
t0, t1 = SEC['tool0'], SEC['end']
put(mus, pulse(SEC['storm'] - 0.2, .35), 0.0)
for i, t in enumerate(np.arange(B, SEC['storm'], B)): put(mus, marimba(57 if i % 4 else 45, .5), t, .6)
# storm: scattered plucks, detuned, random pans, accelerating
ts, k = SEC['storm'], 0
while ts < SEC['freeze'] - 0.05:
    m = [69, 70, 75, 66, 73, 63][k % 6] + rng.uniform(-.3, .3); put(mus, marimba(m, .45, .6), ts, .5, rng.uniform(-.9, .9))
    ts += max(.09, .5 * .93 ** k); k += 1
# tools: additive build
layers = [lambda m: marimba(m - 12, .55), lambda m: glock(m + 12, .22), lambda m: vib(m, .25), None, None]
for s in range(5):
    a, b = SEC[f'tool{s}'], SEC['tool%d' % (s + 1)] if s < 4 else SEC['end']
    for j, t in enumerate(np.arange(a, b - 0.01, B / 2)):
        m = PAT[j % 8]
        for L in range(min(s + 1, 3)):
            if L == 1 and j % 2: continue
            if L == 2 and j % 4: continue
            put(mus, layers[L](m), t, .5, [0, .35, -.35][L])
        if s >= 3: put(mus, shaker(.5), t, .5, .2 if j % 2 else -.2)
    if s >= 4: put(mus, pad([57, 64, 69, 72], b - a), a, .5)
# ending: everything lands on one chord, then subtracts to one note
e = SEC['end']
for i, m in enumerate([57, 64, 69, 72, 76]): put(mus, vib(m, .3, 4.0), e + i * B / 2 + 0.3, .6, (i - 2) * .25)
put(mus, pad([45, 57, 64, 69], 4.5), e + 0.3, .55)
put(mus, glock(81, .4, 3.0), e + 4 * B + 0.5 + 3 * B / 2 + 0.9, .7)

# ── foley ───────────────────────────────────────────────────────────
def tick(v=1.0): d = .03; return hp(noise(d), 3000) * env_exp(d, .003) * v + np.sin(2 * np.pi * 2400 * t_(d)) * env_exp(d, .006) * .4 * v
def glass(f=2600, v=1.0): d = .7; tt = t_(d); return (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 2.4 * tt)) * env_exp(d, .18) * v
def grain(v=1.0): d = .02; return bp(noise(d), 2000, 6000) * env_exp(d, .004) * v
def shimmer(v=1.0): d = .6; tt = t_(d); return bp(noise(d), 4000, 9000) * np.sin(np.pi * tt / d) * .5 * v
def press(v=1.0): d = .5; tt = t_(d); return (np.sin(2 * np.pi * 90 * tt * (1 - .3 * tt)) * env_exp(d, .12) + hp(noise(d), 800) * env_exp(d, .004) * .3) * v
def crtoff(v=1.0): d = .5; tt = t_(d); return np.sin(2 * np.pi * (3000 - 5000 * tt) * tt) * env_exp(d, .12) * .3 * v
F = {
    'grain': lambda e: (grain(.5), .4), 'lock': lambda e: (tick(1) + glass(1760, .3)[:1440], .7), 'whoosh': lambda e: (sfx.whoosh(.35, .6), .5),
    'notif': lambda e: (glass(2600 * 2 ** (e.get('det', 0) / 1200), .5), .45),
    'press': lambda e: (press(1), .9), 'expand': lambda e: (sfx.whoosh(.3, .5), .45), 'collapse': lambda e: (sfx.whoosh(.25, .35), .3),
    'tick': lambda e: (tick(.8), .5), 'key': lambda e: (tick(.5), .35), 'plop': lambda e: (sfx.pop(.8), .6),
    'shimmer': lambda e: (shimmer(1), .5), 'retract': lambda e: (tick(.6), .45), 'land': lambda e: (marimba(81 - 3 * e.get('k', 0) % 12, .6, .5), .5),
    'sweep': lambda e: (shimmer(1.2), .7), 'glass': lambda e: (glass(1760, 1), .6), 'crtoff': lambda e: (crtoff(1), .6),
}
for e in EV:
    if e['type'] in F: x, gn = F[e['type']](e); put(fx, x, e['t'], gn, e.get('pan', 0) * .7)
# ambience: quiet room bed + coil whine rising through the storm
room = lp(sfx.brown(DUR), 400) * .02
put(fx, room, 0.0, 1.0)
whine_d = SEC['freeze'] - SEC['storm']; tt = t_(whine_d)
put(fx, np.sin(2 * np.pi * 7400 * tt) * (tt / whine_d) ** 2 * .015, SEC['storm'])

# ── voice (compressed), ducking ────────────────────────────────────
env = np.zeros(N, np.float32)
for e in EV:
    if e['type'] != 'voice': continue
    w, sr = sf.read(f"{HERE}/out/voice/{e['id']}.wav", dtype='float32')
    if w.ndim > 1: w = w.mean(1)
    w = soxr.resample(w, sr, SR); w = sfx.compress(norm(w, .9), .25, 3.5)
    put(vox, w, e['t'], .9)
    i0 = int(e['t'] * SR); env[i0:i0 + len(w)] = 1
k = int(.12 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
mus *= (1 - .6 * env)[:, None]; fx *= (1 - .37 * env)[:, None]
# freeze: digital zero on every track
f0, f1 = int(SEC['freeze'] * SR), int((SEC['tool0'] - 0.02) * SR)
mus[f0:f1] = 0; fx[f0:f1] = 0
out = mus * .55 + fx * .6 + vox
out = out[:int(DUR * SR)]
out = out / max(1e-6, np.abs(out).max()) * .9
os.makedirs(f'{HERE}/out', exist_ok=True)
sf.write(f'{HERE}/out/mix.wav', out, SR)
print('mix', round(len(out) / SR, 2), 's')
