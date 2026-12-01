"""Stage 02: transcription of the ORIGINAL narration as specified (faster-whisper medium, ar, word
timestamps, vad_filter=False, beam_size=5), compared against the studio's validated alignment
(large-v3-turbo chunked at real pauses, aligned to the proposed text). The voice is never altered.

Writes transcript.json, word_timings.json, phrase_timings.json, audio_emotion.json in analysis/.
"""
import json, os, subprocess, sys, time

import numpy as np
from faster_whisper import WhisperModel

ROOT = "/home/user/mohammed-vedio"
A = f"{ROOT}/production_v4/analysis"
VOICE = f"{ROOT}/production/p01/source/voice.mp3"


def load(path):  # FFmpeg decode (faster-whisper 1.2.1 is incompatible with PyAV 19)
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.float32)


audio = load(VOICE)
t = time.time()
model = WhisperModel("medium", device="cpu", compute_type="int8")
segments, info = model.transcribe(audio, language="ar", word_timestamps=True, vad_filter=False, beam_size=5)
segs = [{"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip(),
         "no_speech_prob": round(s.no_speech_prob, 3), "avg_logprob": round(s.avg_logprob, 3),
         "words": [{"w": w.word.strip(), "s": round(w.start, 2), "e": round(w.end, 2), "p": round(w.probability, 3)}
                   for w in s.words]} for s in segments]
elapsed = time.time() - t

# validated alignment from the studio (original wording kept; Whisper only times it)
cues = json.load(open(f"{ROOT}/production/p01/cues_proposed.json"))
fps, off = cues["fps"], cues["voOffset"]

# speech energy end: where the narration really stops (file runs to 168 s with room tone + digital silence)
hop = 160
db = 20 * np.log10(np.sqrt(np.convolve(audio ** 2, np.ones(hop) / hop, "same")[::hop]) + 1e-9)
loud = db > np.percentile(db[db > -100], 95) - 18
speech_end = float(np.where(loud)[0][-1] * 0.01)

json.dump({"model": "faster-whisper medium int8, vad_filter=False, beam_size=5", "language": info.language,
           "language_probability": round(info.language_probability, 3), "elapsed_s": round(elapsed, 1),
           "file_duration_s": round(len(audio) / 16000, 3), "speech_end_s": round(speech_end, 2), "segments": segs},
          open(f"{A}/transcript.json", "w"), ensure_ascii=False, indent=1)

words, phrases, emotion = [], [], []
for i, l in enumerate(cues["lines"], 1):
    ws = [{"phrase_id": i, "w": w["w"], "start": round(w["f"] / fps - off, 3)} for w in l["words"]]
    words += ws
    phrases.append({"id": i, "arabic_text": " ".join(w["w"] for w in l["words"]),
                    "start": round(l["start"] / fps - off, 3), "end": round(l["end"] / fps - off, 3)})
    emotion.append({"id": i, **l["voice"]})
json.dump(words, open(f"{A}/word_timings.json", "w"), ensure_ascii=False, indent=1)
json.dump({"time_base": "seconds in the original recording (film adds a 0.8 s lead-in)",
           "source": "large-v3-turbo chunked alignment of the original wording (studio tools/sync.py)",
           "phrases": phrases}, open(f"{A}/phrase_timings.json", "w"), ensure_ascii=False, indent=1)
json.dump({"method": "librosa pYIN pitch, RMS loudness, energy-based pauses; labels relative to this narrator",
           "phrases": emotion}, open(f"{A}/audio_emotion.json", "w"), ensure_ascii=False, indent=1)

print(f"medium: {len(segs)} segments in {elapsed:.0f}s; speech ends at {speech_end:.2f}s of {len(audio)/16000:.1f}s")
for s in segs:
    flag = "  <- after speech end (hallucination?)" if s["start"] > speech_end + 1 else ""
    print(f"[{s['start']:6.2f}-{s['end']:6.2f}] {s['text']}{flag}")
