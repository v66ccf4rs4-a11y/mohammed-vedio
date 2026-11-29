"""Pick the best take per line by speech-to-text similarity, trim it to its words, write out/voice/<id>.wav + dur.json."""
import sys, json, glob, re, os, difflib, shutil
import numpy as np, soundfile as sf, scipy.signal as s
from faster_whisper import WhisperModel
H = sys.argv[1]
m = WhisperModel("small", device="cpu", compute_type="int8")
norm = lambda x: re.sub(r'[ً-ْـ…،.,:؟!\s]', '', x).replace('أ', 'ا').replace('إ', 'ا').replace('ة', 'ه').replace('ى', 'ي')
assert norm('الرّبعُ، الخالي…') == 'الربعالخالي'
best = {}
for L in json.load(open(f'{H}/lines.json')):
    i = L['id']; cands = sorted(glob.glob(f'{H}/out/takes/{i}_*.wav'))
    keep = f'{H}/out/voice/orig_{i}.wav'
    if not os.path.exists(keep): shutil.copy(f'{H}/out/voice/{i}.wav', keep)   # the first take stays a candidate
    cands.append(keep)
    for c in cands:
        a, sr = sf.read(c, dtype='float32')
        segs, _ = m.transcribe(s.resample_poly(a, 2, 3).astype('float32'), language='ar', beam_size=5, vad_filter=False, word_timestamps=True)
        ws = [w for sg in segs for w in sg.words]
        if not ws: continue
        heard = ''.join(w.word for w in ws)
        score = difflib.SequenceMatcher(None, norm(heard), norm(L['text'])).ratio()
        if score > best.get(i, (-1,))[0]: best[i] = (score, c, ws[0].start, ws[-1].end, heard)
dur = {}
for i, (score, c, s0, s1, heard) in best.items():
    a, sr = sf.read(c, dtype='float32')
    a = a[max(0, int((s0 - 0.12) * sr)):int((s1 + 0.35) * sr)]
    f = min(len(a), int(.06 * sr)); a[-f:] *= np.linspace(1, 0, f)   # no click at the cut
    sf.write(f'{H}/out/voice/{i}.wav', a, sr); dur[i] = round(len(a) / sr, 3)
    print(i, round(score, 2), os.path.basename(c), dur[i], '|', heard)
json.dump(dur, open(f'{H}/out/voice/dur.json', 'w'), indent=1)
