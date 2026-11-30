"""Arrange, automate and duck the generated score against the narration.

score = section1 (minus its last 8 s) + section2 (which begins with those same 8 s), so the join is seamless.
The strings section is placed so it enters on "ويأتي الخيرُ"; level automation follows the poem;
the music ducks under the voice from a smoothed voice envelope (side-chain), opening in the pauses.
Usage: python3 score_mix.py <take> [lead_in_s]   -> assets/audio/score.wav (music only, ducked, 48 kHz)
"""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly

take = sys.argv[1]
D = "assets/audio/score-gen"
s1, sr = sf.read(f"{D}/s1_seed1.wav")
s2, _ = sf.read(f"{D}/s2_seed{take}.wav")
full = np.concatenate([s1[: len(s1) - 8 * sr], s2])
strings_at = (len(s1) - 8 * sr) / sr + 8          # music time where new (string) material starts
STRINGS_FILM = 20.35                               # just before "ويأتي الخيرُ" (20.6)
lead = strings_at - STRINGS_FILM if len(sys.argv) < 3 else float(sys.argv[2])
full = full[int(lead * sr):]
full = resample_poly(full, 3, 2)                   # 32 kHz -> 48 kHz
sr = 48000
DUR = 37.0
n = int(DUR * sr)
full = np.pad(full, (0, max(0, n - len(full))))[:n]
t = np.arange(n) / sr

# Level automation (dB) keyed to the narration (film seconds; see data/timing.json).
keys = [(0, -40), (1.6, -9), (5.5, -8), (8.6, -7), (12.6, -7),
        (13.9, -7), (14.25, -16), (15.2, -9),          # hush on "انكسار", return as shards fall
        (15.85, -9), (16.05, -18), (16.6, -6),         # breath through the occlusion, storm darkens in
        (19.7, -7), (20.3, -13),                       # a held breath before the light
        (20.6, -5), (23.0, -7), (25.5, -8),            # strings enter; take 1 peaks early at 25 s, so hold it back
        (28.2, -4), (30.4, -2), (31.4, 0), (32.3, 3), (33.4, 3),  # climax blooms as "المكرماتِ" lands
        (34.2, -3), (36.0, -14), (37.0, -60)]          # resolution under the mark
kt, kv = zip(*keys)
auto_db = np.interp(t, kt, kv)

# Side-chain ducking from the narration envelope.
v, vsr = sf.read("assets/audio/narration.wav")
v = v.mean(axis=1) if v.ndim > 1 else v
hop = vsr // 100
env = np.array([np.sqrt(np.mean(v[i:i + hop] ** 2)) for i in range(0, len(v) - hop, hop)])
active = (20 * np.log10(env + 1e-9) > -40).astype(float)
sm = np.zeros_like(active); a_att, a_rel = 1 - np.exp(-1 / 8), 1 - np.exp(-1 / 45)   # 80 ms attack, 450 ms release
for i in range(len(active)):
    prev = sm[i - 1] if i else 0
    sm[i] = prev + (a_att if active[i] > prev else a_rel) * (active[i] - prev)
duck_db = np.interp(t, np.arange(len(sm)) / 100, -12 * sm, right=0)

g = 10 ** ((auto_db + duck_db) / 20)
out = full * g
# Fade the very edges (no clicks).
f = int(0.02 * sr); out[:f] *= np.linspace(0, 1, f); out[-f:] *= np.linspace(1, 0, f)
peak = np.max(np.abs(out))
out = out / peak * 10 ** (-6 / 20)                  # pre-gain; final level set in the mix check
sf.write("assets/audio/score.wav", np.stack([out, out], axis=1), sr, subtype="PCM_24")
json.dump({"take": take, "lead_in_s": lead, "strings_film_s": STRINGS_FILM, "automation_db": keys,
           "duck_db": -12, "duck_attack_ms": 80, "duck_release_ms": 450, "voice_gate_dbfs": -40},
          open("data/score_mix.json", "w"), indent=1)
print(f"take {take}: lead-in {lead:.2f}s, peak normalised to -6 dBFS")
