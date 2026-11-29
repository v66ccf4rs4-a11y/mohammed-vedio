"""Desert wind, plucked-string score (Karplus–Strong, oud-like), frame drum, print foley, the cloned voice → out/mix.wav."""
import os, sys, json
import numpy as np, soundfile as sf, soxr
sys.path.insert(0, os.path.join(os.environ['LIB'], 'core/audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add

H = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(f'{H}/events.json')); EV, DUR = E['ev'], E['dur']
S = {e['id']: e for e in EV if e['type'] == 'sec'}
N = int((DUR + 0.5) * SR)
mus, fx, amb, vox = (np.zeros((N, 2), np.float32) for _ in range(4))
rng = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(buf, x, at, gain=1.0, pan=0.0): add(buf, np.asarray(x, np.float32), at, gain, pan)

def pluck(m, d=2.2, v=1.0, bright=.5):
    """Karplus–Strong string with a soft attack: a dark, woody oud-like pluck."""
    f = hz(m); p = int(SR / f); n = int(d * SR)
    buf = lp(rng.uniform(-1, 1, p), 1500 + 4000 * bright); out = np.empty(n); k = .996
    for i in range(n):
        x = buf[i % p]; out[i] = x; buf[i % p] = k * .5 * (x + buf[(i + 1) % p])
    return norm(out) * v
def drum(v=1.0, f=72):   # frame drum: low body + skin slap
    d = .6; tt = t_(d); return (np.sin(2 * np.pi * f * tt * (1 - .25 * tt)) * env_exp(d, .16) + bp(noise(d), 300, 1400) * env_exp(d, .02) * .35) * v
def bell(v=1.0, f=880):  # far camel bell: inharmonic, soft
    d = 1.6; tt = t_(d); return sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .5), (2.76, .4, .25), (5.4, .2, .12)]) * v
def drone(m, d, v=1.0):
    tt = t_(d); x = sum(np.sin(2 * np.pi * hz(m) * h * tt) / h for h in (1, 2, 3)); a = np.minimum(1, tt / 2) * np.minimum(1, (d - tt) / 2); return lp(x, 900) * a * v

# ── score: D hijaz-flavoured scale, sparse; each section one idea ──
SCALE = [62, 63, 66, 67, 69, 70, 72, 74]
B = 60 / 72
t0 = S['build']['v'] - 0.2
put(mus, drone(50, S['end']['t1'] - t0 + 2, .35), t0, .5)
mel = [0, 2, 3, 2, 4, 3, 2, 1, 0]
t = S['build']['v'] + 0.4; i = 0
while t < S['night']['t0']:
    put(mus, pluck(SCALE[mel[i % len(mel)]], 2.0, .55), t, .55, -.2 + .1 * (i % 3)); t += B * (2 if i % 4 == 3 else 1); i += 1
# night: plucks an octave up, sparser, with a long harmonic
t = S['night']['t0'] + 0.6
while t < S['caravan']['t0']:
    put(mus, pluck(SCALE[mel[i % len(mel)]] + 12, 2.6, .4, .3), t, .45, .3); t += B * 2; i += 1
put(mus, drone(74, S['caravan']['t0'] - S['night']['t0'], .2), S['night']['t0'], .4)
# caravan: frame drum walking pattern + plucks + far bells
c0, c1 = S['caravan']['t0'], S['end']['t0']
for k, tt in enumerate(np.arange(c0 + 0.3, c1, B / 2)):
    if k % 4 in (0, 3): put(mus, drum(.7 if k % 4 == 0 else .4), tt, .6)
    if k % 2 == 0: put(mus, pluck(SCALE[mel[k // 2 % len(mel)]], 1.8, .45), tt, .45, -.25)
for k in range(4): put(amb, bell(.5, 880 + 40 * k), c0 + 1 + k * 1.7, .25, .6 - .3 * k)
# end: silence before «الربع الخالي…», then one low pluck under the last line, one under the band
e = S['end']
put(mus, pluck(50, 4.0, .7, .25), e['v'] + 0.05, .6)
for k, m in enumerate([62, 66, 69]): put(mus, pluck(m, 3.5, .45, .3), e['t1'] - 3.3 + k * .18, .5, (k - 1) * .3)
mus[int((e['t0']) * SR):int((e['v'] + 0.02) * SR)] *= 0   # the beat of silence before the turn

# ── wind: filtered noise in three bands with slow gusts; colder at night ──
dd = DUR + .5; tt = t_(dd)
gust = .55 + .45 * np.sin(2 * np.pi * tt / 7.3) * np.sin(2 * np.pi * tt / 3.1 + 1)
night = np.clip((tt - S['night']['t0']) / 2, 0, 1) * np.clip((S['end']['t0'] + 2 - tt) / 2, 0, 1)
body, mid, air = bp(noise(dd), 90, 420), bp(noise(dd), 400, 1600), bp(noise(dd), 1800, 6500)
wind = norm(body * .9 + mid * (.5 + .3 * gust) + air * (.25 + .35 * night)) * gust
open_fade = np.clip((tt - S['build']['v'] + 1.5) / 3, 0, 1)   # «صمت» first: the wind arrives with the first ink
put(amb, wind * open_fade * .16, 0.0, 1.0, 0)
put(amb, np.roll(wind, 4800) * open_fade * .12, 0.0, 1.0, .5)
put(amb, lp(sfx.brown(dd), 300) * .02, 0.0)   # paper / room tone

# ── print foley ──
def squeegee_snd(d=.55):
    tt = t_(d); x = bp(noise(d), 200, 3000) * (1 + .6 * np.sin(2 * np.pi * 250 * tt)); a = np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .08); return x * a * .5
for e2 in EV:
    ty, t = e2['type'], e2['t']
    if ty == 'pull': put(fx, squeegee_snd(e2['d']), t, .5)
    elif ty == 'sweep': put(fx, squeegee_snd(.6), t, .6); put(fx, sfx.whoosh(.6, .5), t, .4)
    elif ty == 'stamp': put(fx, drum(.6, 90), t, .45)
    elif ty == 'lift': put(fx, sfx.creak(.5), t, .35); put(fx, sfx.clack(.9, .7), t + .4, .45)
    elif ty == 'snap': put(fx, sfx.click(.6, .5), t, .3)
    elif ty == 'sun': put(fx, drum(.4, 110), t, .35)
    elif ty == 'tick': put(fx, sfx.click(1.4, .25), t, .18, -.3)
    elif ty == 'clamp': put(fx, sfx.clack(.7, 1), t, .5)
    elif ty == 'band': put(fx, squeegee_snd(.45), t, .45)

# ── voice: compress, place, duck wind and music under every line ──
env = np.zeros(N, np.float32)
for e2 in EV:
    if e2['type'] != 'voice': continue
    w, sr = sf.read(f"{H}/out/voice/{e2['id']}.wav", dtype='float32')
    if w.ndim > 1: w = w.mean(1)
    w = soxr.resample(w, sr, SR); w = sfx.compress(norm(hp(w, 70), .9), .25, 3.0)
    put(vox, w, e2['t'], .95); i0 = int(e2['t'] * SR); env[i0:i0 + len(w)] = 1
k = int(.3 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
mus *= (1 - .55 * env)[:, None]; amb *= (1 - .5 * env)[:, None]; fx *= (1 - .3 * env)[:, None]
out = (mus * .5 + amb * .8 + fx * .55 + vox)[:int(DUR * SR)]
out = out / max(1e-6, np.abs(out).max()) * .56   # sample peak about −5 dBFS before mastering
os.makedirs(f'{H}/out', exist_ok=True); sf.write(f'{H}/out/mix.wav', out, SR)
print('mix', round(len(out) / SR, 2), 's')
