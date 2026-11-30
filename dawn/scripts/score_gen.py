"""Generate the film's score locally with MusicGen, in two sections.

Section 1 (ambient bed) is generated from text. Section 2 (strings) is generated as a
*continuation* of the last seconds of section 1, so key, tempo and timbre carry over.
Usage: python3 score_gen.py <out_dir> <section1|section2> [seed] [model]
"""
import sys, torch, numpy as np, soundfile as sf
from transformers import AutoProcessor, MusicgenForConditionalGeneration

out, part = sys.argv[1], sys.argv[2]
seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1
model_id = sys.argv[4] if len(sys.argv) > 4 else "facebook/musicgen-medium"
torch.manual_seed(seed)
proc = AutoProcessor.from_pretrained(model_id)
model = MusicgenForConditionalGeneration.from_pretrained(model_id)
sr = model.config.audio_encoder.sampling_rate  # 32 kHz
TPS = 50  # tokens per second of audio

S1 = ("slow ambient cinematic underscore, deep warm drone pad, soft evolving atmospheric textures, "
      "distant airy shimmer, contemplative, intimate, very sparse, no drums, no percussion, "
      "no melody, D minor, 60 bpm, film score")
S2 = ("emotional cinematic orchestral film score, legato violins and cellos slowly entering over a warm "
      "ambient pad, gradual crescendo to a powerful uplifting hopeful climax, then a gentle warm resolution, "
      "no percussion, no drums, D major, 60 bpm")

if part == "probe":
    x = proc(text=[S1], padding=True, return_tensors="pt")
    import time; t = time.time()
    model.generate(**x, do_sample=True, guidance_scale=3.0, max_new_tokens=100)
    print(f"2 s of audio took {time.time() - t:.1f} s")
elif part == "section1":
    x = proc(text=[S1], padding=True, return_tensors="pt")
    a = model.generate(**x, do_sample=True, guidance_scale=3.0, max_new_tokens=24 * TPS)
    sf.write(f"{out}/s1_seed{seed}.wav", a[0, 0].numpy(), sr)
else:
    s1, _ = sf.read(f"{out}/s1_seed1.wav")
    prompt = s1[-8 * sr:]  # last 8 s carry the key/timbre into the strings
    x = proc(audio=prompt, sampling_rate=sr, text=[S2], padding=True, return_tensors="pt")
    a = model.generate(**x, do_sample=True, guidance_scale=3.0, max_new_tokens=22 * TPS)
    sf.write(f"{out}/s2_seed{seed}.wav", a[0, 0].numpy(), sr)  # includes the 8 s prompt
print("done", part, seed)
