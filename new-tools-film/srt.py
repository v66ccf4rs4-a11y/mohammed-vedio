"""subtitles_ar.srt from the voice timings in events.json (captions are also burned into the picture)."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
E = json.load(open(f'{H}/events.json')); lines = {l['id']: l['text'] for l in json.load(open(f'{H}/lines.json'))}
dur = json.load(open(f'{H}/out/voice/dur.json'))
ts = lambda s: '%02d:%02d:%02d,%03d' % (s // 3600, s % 3600 // 60, s % 60, round(s % 1 * 1000) % 1000)
cues = [(e['t'], e['t'] + max(dur[e['id']] + 0.6, 1.8), lines[e['id']]) for e in E['ev'] if e['type'] == 'voice']
open(f'{H}/subtitles_ar.srt', 'w').write('\n'.join(f'{i}\n{ts(a)} --> {ts(b)}\n{t}\n' for i, (a, b, t) in enumerate(cues, 1)))
print(len(cues), 'cues')
