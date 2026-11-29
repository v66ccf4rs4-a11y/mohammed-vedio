import * as F from './film.js';
const g = document.getElementById('c').getContext('2d');
await Promise.all(['500 40px Kufi', '700 40px Kufi', '800 40px Kufi'].map(f => document.fonts.load(f, 'الربع')));
const get = async (u, d) => { try { const r = await fetch(u); return r.ok ? await r.json() : d; } catch { return d; } };
F.setLines(await get('lines.json', []), await get('out/voice/dur.json', null));
window.DUR = F.DUR; window.EV = F.buildEvents(); window.SUBS = F.subs(); window.TEXTS = F.texts;
window.render = t => F.renderFilm(g, t);
window.READY = true;
