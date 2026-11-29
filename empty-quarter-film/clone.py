"""Voice the script in the user's own voice: XTTS-v2 conditioned on clips of their recording (ref/*.wav).
Model licence: Coqui Public Model License (non-commercial). Output: out/voice/<id>.wav (24 kHz) + dur.json."""
import os, sys, json, glob
import numpy as np, soundfile as sf
os.environ.setdefault('COQUI_TOS_AGREED', '1')   # user chose cloning after being told the licence is non-commercial
from TTS.api import TTS
H = os.path.dirname(os.path.abspath(__file__))
lines = json.load(open(f'{H}/lines.json'))
only = set(sys.argv[1:])
tts = TTS('tts_models/multilingual/multi-dataset/xtts_v2')
refs = sorted(glob.glob(f'{H}/ref/*.wav'))
os.makedirs(f'{H}/out/voice', exist_ok=True)
durf = f'{H}/out/voice/dur.json'; dur = json.load(open(durf)) if os.path.exists(durf) else {}
for L in lines:
    if only and L['id'] not in only: continue
    wav = np.array(tts.tts(text=L.get('say', L['text']), speaker_wav=refs, language='ar', temperature=0.55, speed=0.92), dtype=np.float32)
    # trim leading/trailing silence
    e = np.abs(wav) > 0.01; i0, i1 = (np.argmax(e), len(e) - np.argmax(e[::-1])) if e.any() else (0, len(wav))
    wav = wav[max(0, i0 - 1200):min(len(wav), i1 + 2400)]
    sf.write(f"{H}/out/voice/{L['id']}.wav", wav, 24000); dur[L['id']] = round(len(wav) / 24000, 3)
    print(L['id'], dur[L['id']], L['text'], flush=True)
json.dump(dur, open(durf, 'w'), indent=1)
