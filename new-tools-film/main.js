import { renderFilm, setLines, subs, texts, buildEvents, DUR } from './film.js';
import * as F from './film.js';
const g = document.getElementById('c').getContext('2d');
await Promise.all(['500 40px Kufi', '700 40px Kufi', '800 40px Kufi', '500 40px Inter', '600 40px Inter', '600 40px InterTight', '400 40px JBMono', '500 40px JBMono'].map(f => document.fonts.load(f, 'أب abc 05')));
const get = async (u, d) => { try { const r = await fetch(u); return r.ok ? await r.json() : d; } catch { return d; } };
setLines(await get('lines.json', []), await get('out/voice/dur.json', null));
window.DUR = F.DUR; window.EV = buildEvents(); window.SUBS = subs(); window.TEXTS = texts; window.PLAN = F.T;
window.render = t => renderFilm(g, t);
window.READY = true;
