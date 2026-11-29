"""Several XTTS takes per line (different seeds/temperatures) → out/takes/<id>_<k>.wav, for picking the best by speech-to-text."""
import os, sys, json, glob, torch, numpy as np, soundfile as sf
os.environ.setdefault('COQUI_TOS_AGREED', '1')
from TTS.api import TTS
H = os.path.dirname(os.path.abspath(__file__)); ids = sys.argv[1:]
say = {'l4': 'الرّبع الخالي.', 'l5': 'كثبان تعلو كالجبال، تعيد الريح رسمها كل يوم،', 'l8': 'وفي الليل، يهبط البرد، وتظهر سماء، لم يلوثها ضوء.', 'l10': 'قوافل عبرت، ونجوم دلت، وحكايات بقيت، أطول من الرمال نفسها.', 'l3': 'في جنوب الجزيرة العربية، تمتد أكبر صحراء رملية متصلة، على وجه الأرض.', 'l2': 'لا شيء هنا، إلا الرمل، والريح.', 'l12': 'هو فقط، ينتظر من يصغي.', 'l1': 'صمت.'}
tts = TTS('tts_models/multilingual/multi-dataset/xtts_v2'); refs = sorted(glob.glob(f'{H}/ref/*.wav'))
os.makedirs(f'{H}/out/takes', exist_ok=True)
lines = {l['id']: l['text'] for l in json.load(open(f'{H}/lines.json'))}
for i in ids:
    for k, temp in enumerate([0.4, 0.55, 0.7]):
        torch.manual_seed(100 + k)
        w = np.array(tts.tts(text=say.get(i, lines[i]), speaker_wav=refs, language='ar', temperature=temp, speed=0.92), dtype=np.float32)
        sf.write(f'{H}/out/takes/{i}_{k}.wav', w, 24000); print(i, k, round(len(w) / 24000, 2), flush=True)
