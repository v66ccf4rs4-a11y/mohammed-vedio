"""Transcribe each voice line back (faster-whisper) to catch misreads and hallucinated tails."""
import sys, json, soundfile as sf, scipy.signal as s
from faster_whisper import WhisperModel
H = sys.argv[1]; ids = sys.argv[2:]
m = WhisperModel("small", device="cpu", compute_type="int8")
for L in json.load(open(f'{H}/lines.json')):
    if ids and L['id'] not in ids: continue
    a, sr = sf.read(f"{H}/out/voice/{L['id']}.wav", dtype='float32')
    segs, _ = m.transcribe(s.resample_poly(a, 2, 3).astype('float32'), language="ar", beam_size=5, vad_filter=False, word_timestamps=True)
    words = [(round(w.start, 2), round(w.end, 2), w.word) for sg in segs for w in sg.words]
    print(L['id'], round(len(a) / sr, 2), '|', L['text'], '\n   →', ' '.join(w[2] for w in words), '| last word ends', words[-1][1] if words else None, flush=True)
