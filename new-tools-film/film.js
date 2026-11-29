// film.js — "خمس أدوات": timeline (from voice durations, snapped to 96 bpm), picture, events, subtitles.
import * as E from './engine.js';
const { PAL, W, H, clamp, lerp, seg, ss, eo, ei, eio, back, hash, mulberry, TAU, rr, font, rgba } = E;

export const BPM = 96, B = 60 / BPM;
const snap = t => Math.ceil(t / B - 1e-6) * B;

// ── Timeline ─────────────────────────────────────────────────────────
export const TOOLS = [
  { id: 'l3', name: 'Whisper', tag: 'كلامك → ترجمة', viz: 'whisper' },
  { id: 'l4', name: 'yt-dlp', tag: 'مراجعك في ثواني', viz: 'ytdlp' },
  { id: 'l5', name: 'Agent-Reach', tag: 'قراءة فقط', viz: 'reach' },
  { id: 'l6', name: 'Ponytail', tag: 'كود أقل', viz: 'ponytail' },
  { id: 'l7', name: 'Lemo OpusCar', tag: '99 أسلوب', viz: 'lemo' },
];
export let LINES = [], T = {}, DUR = 60;
export function setLines(lines, dur) {
  LINES = lines;
  const d = id => dur?.[id] ?? 5;
  T.hook = { t0: 0, v: 0.7, t1: 6 * B * 2 };                       // 7.5 s
  T.storm = { t0: T.hook.t1, v: T.hook.t1 + 0.25 };
  T.storm.t1 = snap(T.storm.v + d('l2') + 0.3);
  T.freeze = { t0: T.storm.t1, t1: T.storm.t1 + 2 * B };
  let t = T.freeze.t1;
  T.tools = TOOLS.map(tool => { const s = { ...tool, t0: t, v: t + 0.5 }; s.t1 = snap(s.v + d(tool.id) + 0.5); t = s.t1; return s; });
  T.end = { t0: t, v: t + 4 * B };
  T.end.t1 = snap(T.end.v + d('l8') + 0.3);
  DUR = T.end.t1 + 4 * B;
  T.voice = [['l1', T.hook.v], ['l2', T.storm.v], ...T.tools.map(s => [s.id, s.v]), ['l8', T.end.v]].map(([id, at]) => ({ id, at, d: d(id), text: lines.find(l => l.id === id)?.text || '' }));
}

// ── Helpers ──────────────────────────────────────────────────────────
const AR = (px, wt = 700) => font(px, wt, 'ar');
function arText(g, s, x, y, px, o = {}) {
  const { wt = 700, color = PAL.text, align = 'center', alpha = 1 } = o;
  g.save(); g.globalAlpha *= alpha; g.direction = 'rtl'; g.font = AR(px, wt); g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(s, x, y); g.restore();
}
function wrap(g, s, maxW) {
  const words = s.split(' '), out = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; }
  if (cur) out.push(cur); return out;
}
// Caption toast (style §4) for Arabic: wraps to two lines, sits above TikTok's bottom UI zone.
function toastAr(g, text, a, o = {}) {
  if (a <= 0) return;
  const { y = 1440, px = 44, dense = 0 } = o;
  g.save(); g.direction = 'rtl'; g.font = AR(px, 500);
  const lines = wrap(g, text, W * 0.74), lh = px * 1.55;
  const tw = Math.max(...lines.map(l => g.measureText(l).width)), h = lines.length * lh + px * 0.9, w = tw + px * 2.6, x = W / 2 - w / 2, yy = y - h / 2 + (1 - eo(a)) * 14;
  g.globalAlpha = eo(a);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 40; g.shadowOffsetY = 10;
  g.fillStyle = `rgba(12,14,19,${0.78 + 0.14 * dense})`; rr(g, x, yy, w, h, Math.min(h / 2, 46)); g.fill(); g.shadowColor = 'transparent';
  g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1; rr(g, x + 0.5, yy + 0.5, w - 1, h - 1, Math.min(h / 2, 46)); g.stroke();
  g.fillStyle = PAL.accent; g.shadowColor = rgba(PAL.accent, 0.8); g.shadowBlur = 10; g.beginPath(); g.arc(x + w - px * 0.9, yy + px * 0.45 + lh / 2, px * 0.14, 0, TAU); g.fill(); g.shadowColor = 'transparent';
  g.fillStyle = PAL.text; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, W / 2 - px * 0.2, yy + px * 0.45 + lh * (i + 0.5) + 2));
  g.restore();
}
const stage = (g, o = {}) => { E.bg(g, { cy: H * 0.3, ...o }); E.grid(g, { ox: W / 2, oy: H / 2, scale: o.scale || 1, alpha: o.galpha ?? 1 }); };
// window rectangle for tool sections
const WR = { x: 90, y: 540, w: 900, h: 690 };

// ── Captions (the voice lines; l1 and the "99" moment are carried by on-screen type) ──
export function subs() {
  return T.voice.map(v => ({ t0: v.at, t1: Math.max(v.at + v.d + 0.6, v.at + 1.8), text: v.text, id: v.id }));
}
function capAt(t) {
  for (const s of subs()) { if (s.id === 'l1') continue; if (t >= s.t0 - 0.05 && t < s.t1) return { s, a: Math.min(seg(t, s.t0 - 0.05, s.t0 + 0.11), 1 - seg(t, s.t1 - 0.15, s.t1)) }; }
  return null;
}

// ── Scenes ───────────────────────────────────────────────────────────
function hook(g, t) {
  const S = T.hook, u = t - S.t0;
  const zoom = lerp(0.94, 1.06, eio(seg(u, 0, 3.2)));
  stage(g, { scale: zoom });
  const shrink = eio(seg(u, 3.1, 3.1 + 2 * B));
  const y = lerp(H * 0.47, 330, shrink), px = lerp(820, 150, shrink) * zoom;
  E.glow(g, W / 2, y - px * 0.3, px * 0.9, PAL.accent, 0.12 * (1 - shrink * 0.6));
  E.scramble(g, '5', W / 2, y + px * 0.36, u, [B], { px, align: 'center', color: PAL.accent });
  // headline arrives as the 5 settles: two short lines, one idea
  const a = eo(seg(u, 3.1 + B, 3.1 + 2 * B)), b = eo(seg(u, 3.1 + 2 * B, 3.1 + 3 * B));
  arText(g, 'أدوات جديدة', W / 2, 760 - (1 - a) * 30, 112, { alpha: a, wt: 800 });
  arText(g, 'تخلّي Claude يصنع فيديوهاتك', W / 2, 900 - (1 - b) * 30, 62, { alpha: b, wt: 500, color: PAL.dim });
  // blinking caret = metronome, lives under the headline
  const on = (Math.floor(u / B) % 2 === 0) ? 1 : 0.15;
  E.caret(g, W / 2, 1080, 70, { on: a * on });
}

const CHORES = ['مونتاج يدوي', 'قص السكتات', 'ترجمة', 'تحميل المراجع', 'بيانات مقفلة', 'تكلفة التوكن', 'تصدير', 'إعادة من الأول', 'مراجعة', 'موسيقى', 'ألوان', 'نسخة ثانية'];
function stormCards(t, freezeAt) {
  const S = T.storm, len = Math.min(t, freezeAt) - S.t0, out = [];
  // spawn times accelerate (generated accumulation, style §8)
  for (let i = 0, ts = 0.2; ts < len && i < 46; i++, ts += Math.max(0.09, 0.62 * Math.pow(0.9, i))) {
    const R = mulberry(i * 977 + 3);
    out.push({ i, ts, x: 120 + R() * (W - 240), y: 520 + R() * 1000, rot: (R() - 0.5) * 0.5, text: CHORES[i % CHORES.length], w: 330 + R() * 120 });
  }
  return { cards: out, len };
}
function storm(g, t) {
  const S = T.storm, F = T.freeze, frozen = t >= F.t0;
  const u = Math.min(t, F.t0) - S.t0;
  const pull = eo(seg(t - S.t0, 0, 0.5));                     // whip pull-out from the headline
  const press = frozen ? eio(seg(t, F.t0 + 0.2, F.t1)) : 0;   // push in through the frozen frame
  const cam = E.camera({ x: W / 2, y: H * 0.55, zoom: lerp(1.25, 1, pull) * (1 + 0.18 * press), rot: frozen ? 0 : Math.sin(u * 3) * 0.012 * seg(u, 2, 6) });
  stage(g, { dark: 0.15 * press });
  const drain = frozen ? ss(seg(t, F.t0, F.t0 + 0.25)) : 0;
  const shake = frozen ? 0 : seg(u, 3, 7) * 6;
  const { cards } = stormCards(t, F.t0);
  g.save(); cam.apply(g);
  for (const c of cards) {
    const a = u - c.ts, p = back(seg(a, 0, 0.22), 1.3);
    const x = c.x + (hash(c.i * 3 + Math.floor(u * 24)) - 0.5) * shake, y = c.y - (1 - p) * 60;
    g.save(); g.translate(x, y); g.rotate(c.rot * p); g.scale(lerp(0.6, 1, p), lerp(0.6, 1, p)); g.globalAlpha = clamp(a * 8);
    E.panel(g, -c.w / 2, -54, c.w, 108, { r: 26, fill: '#1A1E28', cheap: true });
    g.fillStyle = drain ? E.mix(PAL.red, '#5C6272', drain) : PAL.red; g.beginPath(); g.arc(c.w / 2 - 40, 0, 10, 0, TAU); g.fill();
    g.direction = 'rtl'; g.font = AR(36, 500); g.fillStyle = PAL.text; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(c.text, c.w / 2 - 66, 2);
    g.restore();
  }
  g.restore();
  E.vignette(g, 0.55 + 0.2 * press);
}

// tool section frame: progress dots, number label, name, window expanding from its dot
const DOT = i => ({ x: W / 2 + (2 - i) * 70, y: 250 });   // RTL order: first tool on the right
function dots(g, k, a = 1) {
  for (let i = 0; i < 5; i++) {
    const d = DOT(i), on = i === k, done = i < k;
    g.save(); g.globalAlpha = a; g.fillStyle = on ? PAL.accent : done ? 'rgba(183,243,74,.35)' : 'rgba(255,255,255,.12)';
    if (on) { g.shadowColor = rgba(PAL.accent, 0.8); g.shadowBlur = 14; }
    rr(g, d.x - (on ? 26 : 12), d.y - 6, on ? 52 : 24, 12, 6); g.fill(); g.restore();
  }
}
function toolScene(g, t, k) {
  const S = T.tools[k], u = t - S.t0, len = S.t1 - S.t0;
  const open = back(seg(u, -0.04, 0.36), 1.3), close = ei(seg(u, len - 0.3, len));
  stage(g, { scale: 1 + 0.03 * seg(u, 0, len) });
  dots(g, k);
  // label + name
  const la = eo(seg(u, 0.15, 0.45)) * (1 - close);
  g.save(); g.globalAlpha = la; g.font = font(30, 500, 'mono'); g.fillStyle = PAL.mute; g.textAlign = 'center'; g.fillText(`0${k + 1} / 05`, W / 2, 352); g.restore();
  g.save(); g.globalAlpha = la; g.font = font(104, 600, 'disp'); g.fillStyle = PAL.text; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText(S.name, W / 2, 470 - (1 - la) * 20); g.restore();
  // window grows out of its progress dot, collapses back into it (UI expand/collapse transition, style §6)
  const d = DOT(k), m = Math.min(1, open) * (1 - close), sc = lerp(0.03, 1, open) * lerp(1, 0.05, close), sy = lerp(1, 0.15, close);
  const cx = lerp(d.x, WR.x + WR.w / 2, m), cy = lerp(d.y, WR.y + WR.h / 2, m);
  g.save(); g.translate(cx, cy); g.scale(sc, sc * sy); g.translate(-(WR.x + WR.w / 2), -(WR.y + WR.h / 2));
  const rect = E.windowBox(g, WR.x, WR.y, WR.w, WR.h, { title: `${S.name.toLowerCase().replace(/ /g, '-')} — ~/videos`, app: k + 2, bar: 52 });
  g.save(); g.beginPath(); g.rect(...rect); g.clip();
  VIZ[S.viz](g, rect, u - 0.36, len - 0.66);
  g.restore(); g.restore();
  // tag pill under the window
  const ta = eo(seg(u, 0.6, 0.9)) * (1 - close);
  if (ta > 0) {
    g.save(); g.globalAlpha = ta; g.direction = 'rtl'; g.font = AR(40, 700); const tw = g.measureText(S.tag).width;
    E.panel(g, W / 2 - tw / 2 - 40, 1250, tw + 80, 80, { r: 40, fill: '#151a12', stroke: rgba(PAL.accent, 0.35) });
    g.fillStyle = PAL.accent; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(S.tag, W / 2, 1292); g.restore();
  }
  E.vignette(g, 0.5);
}

// ── Visualisations inside the window: (g, [x,y,w,h], u = seconds since open, len) ──
const VIZ = {
  whisper(g, [x, y, w, h], u) {
    const n = 64, bw = (w - 120) / n, cy = y + 170;
    for (let i = 0; i < n; i++) {
      const p = seg(u, i * 0.025, i * 0.025 + 0.3), amp = (0.25 + 0.75 * hash(i * 7.3)) * (0.6 + 0.4 * Math.sin(u * 6 + i * 0.7));
      const hh = 8 + 120 * amp * eo(p), heard = u > 1.2 + i * 0.045;
      g.fillStyle = heard ? PAL.accent : 'rgba(255,255,255,.22)'; rr(g, x + 60 + i * bw, cy - hh / 2, bw * 0.55, hh, 3); g.fill();
    }
    const rows = [['00:00.4', 'يسمع كلامك'], ['00:01.6', 'ويكتبه ترجمة'], ['00:02.9', 'بتوقيت دقيق لكل كلمة']];
    rows.forEach(([ts, s], i) => {
      const a = eo(seg(u, 1.4 + i * 0.75, 1.65 + i * 0.75)), yy = y + 330 + i * 120;
      if (a <= 0) return;
      g.save(); g.globalAlpha = a; E.panel(g, x + 50, yy - 46, w - 100, 92, { r: 18, fill: PAL.surf2, cheap: true });
      g.font = font(26, 500, 'mono'); g.fillStyle = PAL.mute; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(ts, x + 80, yy);
      g.restore(); arText(g, s, x + w - 80, yy + 2, 40, { align: 'right', wt: 500, alpha: a });
    });
  },
  ytdlp(g, [x, y, w, h], u) {
    g.font = font(28, 500, 'mono'); g.textBaseline = 'middle'; g.textAlign = 'left';
    E.panel(g, x + 50, y + 50, w - 100, 90, { r: 18, fill: PAL.surf2, cheap: true });
    const url = '$ yt-dlp https://…/reference-01'; const shown = url.slice(0, Math.floor(clamp(u / 0.9) * url.length));
    g.fillStyle = PAL.text; g.fillText(shown, x + 80, y + 95);
    const p = ss(seg(u, 1.1, 3.4));
    g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, x + 50, y + 210, w - 100, 22, 11); g.fill();
    g.fillStyle = PAL.accent; g.shadowColor = rgba(PAL.accent, 0.7); g.shadowBlur = 16; rr(g, x + 50, y + 210, (w - 100) * p, 22, 11); g.fill(); g.shadowColor = 'transparent';
    const pct = String(Math.round(p * 100)).padStart(3, '0');
    if (u > 1.0) { g.font = font(150, 600, 'disp'); g.fillStyle = p >= 1 ? PAL.accent : PAL.text; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(Math.round(p * 100) + '%', x + w / 2, y + 360); }
    // file drops into the folder
    const fp = back(seg(u, 3.6, 4.1), 1.3), folderY = y + h - 80;
    E.panel(g, x + w / 2 - 230, folderY - 50, 460, 100, { r: 22, fill: PAL.surf3, cheap: true });
    g.font = font(28, 500, 'mono'); g.fillStyle = PAL.dim; g.textAlign = 'center'; g.fillText('videos/references/', x + w / 2, folderY);
    if (u > 3.5) E.fileIcon(g, x + w / 2, lerp(y + 410, folderY - 95, fp), 1.4, { name: 'reference-01.mp4', ext: 'MP4', tint: '#4A5466' });
  },
  reach(g, [x, y, w, h], u) {
    const src = [['X', '#7E8AA8'], ['LinkedIn', '#6F93B8'], ['Reddit', '#B88A6F'], ['Instagram', '#A47BA8']];
    const jx = x + w / 2, jy = y + 470;
    src.forEach(([name, col], i) => {
      const sx = x + 120 + i * ((w - 240) / 3), sy = y + 100, a = eo(seg(u, i * 0.2, i * 0.2 + 0.3));
      g.save(); g.globalAlpha = a; g.font = font(26, 600); const tw = g.measureText(name).width;
      E.panel(g, sx - tw / 2 - 24, sy - 32, tw + 48, 64, { r: 32, fill: PAL.surf2, cheap: true });
      g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, sx, sy + 1); g.restore();
      // stream along a curved trail into the JSON panel (type streams, style §8)
      const p = seg(u, 0.9 + i * 0.35, 1.9 + i * 0.35); if (p <= 0) return;
      const pts = []; for (let k = 0; k <= 24; k++) { const q = Math.max(0, p - 0.45) + (Math.min(p, 1) - Math.max(0, p - 0.45)) * k / 24; const b = 1 - q;
        pts.push([b * b * sx + 2 * b * q * (sx + (jx - sx) * 0.1) + q * q * jx, b * b * (sy + 40) + 2 * b * q * (y + 330) + q * q * (jy - 120)]); }
      E.trail(g, pts, { color: col, width: 7, alpha: 1 - seg(p, 0.9, 1) * 0.6 });
    });
    E.panel(g, x + 60, jy - 110, w - 120, 330, { r: 20, fill: '#0F1218' });
    const rows = ['{ "source": "x",        "posts": 128 }', '{ "source": "linkedin", "posts": 64 }', '{ "source": "reddit",   "posts": 210 }', '{ "source": "instagram","posts": 96 }'];
    g.font = font(25, 400, 'mono'); g.textAlign = 'left'; g.textBaseline = 'middle';
    rows.forEach((r, i) => { const a = eo(seg(u, 1.9 + i * 0.35, 2.1 + i * 0.35)); if (a <= 0) return; g.globalAlpha = a; g.fillStyle = i % 2 ? PAL.dim : PAL.text; g.fillText(r, x + 90, jy - 50 + i * 62); });
    g.globalAlpha = 1;
    const ra = eo(seg(u, 3.6, 3.9)); if (ra > 0) { g.save(); g.globalAlpha = ra; g.font = font(26, 500, 'mono'); g.fillStyle = PAL.accent; g.textAlign = 'center'; g.fillText('● read-only', x + w / 2, y + h - 40); g.restore(); }
  },
  ponytail(g, [x, y, w, h], u) {
    const code = ['class VideoPipelineFactory {', '  constructor(config, options) {', '    this.registry = new Map();', '    this.adapters = [];', '  }', '  register(adapter) { … }', '  buildStrategy(type) { … }', '  resolve(step) { … }', '}', 'const factory = new Video…', 'factory.register(new Ffmpeg…', 'const job = factory.build(…', 'await job.run()'];
    const keep = new Set([12]); const short = 'ffmpeg -i raw.mp4 -af silenceremove final.mp4';
    g.font = font(25, 400, 'mono'); g.textAlign = 'left'; g.textBaseline = 'middle';
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];          // lines retract one per beat (put-away)
    code.forEach((ln, i) => {
      if (keep.has(i)) return;
      const k = order.indexOf(i), tr = seg(u, 1.0 + k * B * 0.5, 1.0 + k * B * 0.5 + 0.18);
      if (tr >= 1) return;
      const yy = y + 60 + i * 48, cw = g.measureText(ln).width * (1 - ei(tr));
      g.save(); g.beginPath(); g.rect(x + 60, yy - 22, cw + 4, 44); g.clip();
      g.fillStyle = i < 9 ? PAL.dim : PAL.mute; g.fillText(ln, x + 60, yy); g.restore();
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillText(String(i + 1).padStart(2), x + 14, yy);
    });
    const done = 1.0 + 12 * B * 0.5 + 0.2, a = back(seg(u, done, done + 0.3), 1.3);
    if (a > 0) {
      const yy = y + h / 2 - 20;
      g.save(); g.globalAlpha = clamp(a); g.translate(x + w / 2, yy); g.scale(lerp(0.9, 1, a), lerp(0.9, 1, a));
      g.font = font(27, 500, 'mono'); const tw = g.measureText(short).width;
      E.panel(g, -tw / 2 - 40, -50, tw + 80, 100, { r: 22, fill: '#151a12', stroke: rgba(PAL.accent, 0.4) });
      g.fillStyle = PAL.accent; g.textAlign = 'center'; g.fillText(short, 0, 2); g.restore();
      g.save(); g.globalAlpha = eo(seg(u, done + 0.4, done + 0.7)); g.font = font(30, 500, 'mono'); g.fillStyle = PAL.dim; g.textAlign = 'center';
      g.fillText('13 lines  →  1 line', x + w / 2, yy + 120); g.restore();
    }
  },
  lemo(g, [x, y, w, h], u, len) {
    const cols = 9, rows = 11, gap = 8, tile = (w - 100 - gap * (cols - 1)) / cols, th = tile * 0.56;
    const [c, t2] = E.buf('lemogrid', Math.ceil(w), Math.ceil(h));
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const k = j * cols + i; E.photo(t2, 50 + i * (tile + gap), 40 + j * (th + gap), tile, th, k + 11, { cheap: false, border: false });
    }
    const p = seg(u, 0.2, 1.5), dim = ss(seg(u, 2.2, 2.6));
    g.save(); g.globalAlpha = 1 - 0.9 * dim; E.lightReveal(g, c, x, y, w, h, p, { glint: 0.2, base: 0.05 }); g.restore();
    if (dim > 0) {   // the number gets the frame to itself
      E.glow(g, x + w / 2, y + h / 2, 380, PAL.accent, 0.12 * dim);
      E.scramble(g, '99', x + w / 2, y + h / 2 + 150, u, [2.75, 3.0], { px: 420, align: 'center', color: PAL.accent, start: 2.3 });
    }
  },
};

// ending: five tiles land in a grid, put away one per beat, one lime tile left
const TILE = 230, GAP = 36;
const SLOTS = [[-1, -0.5], [0, -0.5], [1, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([i, j]) => ({ x: W / 2 + i * (TILE + GAP), y: 900 + j * (TILE + GAP) }));
function ending(g, t) {
  const S = T.end, u = t - S.t0;
  const pull = eio(seg(u, 0, S.t1 - S.t0));
  stage(g, { scale: lerp(1.08, 0.94, pull), galpha: 1.3 });
  dots(g, 5, 1 - seg(u, 0, 0.4));
  // put-away order: everything except Lemo (the film's maker) retracts one per beat
  const awayAt = i => 4 * B + 0.5 + [0, 1, 2, 3, 99][i] * B * 0.5;
  T.tools.forEach((s, i) => {
    const d = DOT(i), sl = SLOTS[i], fp = seg(u, i * B * 0.5, i * B * 0.5 + 0.45);
    const pose = E.flyPose({ x: d.x, y: d.y, rot: 0.3, s: 0.1 }, { x: sl.x, y: sl.y, rot: 0, s: 1 }, fp);
    const aw = ei(seg(u, awayAt(i), awayAt(i) + 0.22));
    if (fp <= 0 || aw >= 1) return;
    const last = i === 4, center = last ? eio(seg(u, awayAt(3) + 0.3, awayAt(3) + 0.9)) : 0;
    const x = lerp(pose.x, W / 2, center), y = lerp(pose.y, 900, center), sc = pose.s * lerp(1, 1.5, center);
    g.save(); g.translate(x, y); g.rotate(pose.rot); g.scale(sc, sc * (1 - aw));
    const path = new Path2D(); path.roundRect(-TILE / 2, -TILE / 2, TILE, TILE, 44);
    E.litShape(g, path, { accent: last && center > 0.5, bbox: [-TILE / 2, -TILE / 2, TILE, TILE], sweep: last ? seg(u, awayAt(3) + 0.9, awayAt(3) + 2.1) : null });
    g.font = font(last && center > 0.5 ? 30 : 28, 600, 'mono'); g.fillStyle = last && center > 0.5 ? '#0A0B0F' : PAL.text; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(last && center > 0.5 ? 'final.mp4' : s.name.split(' ')[0], 0, 0);
    g.restore();
  });
  // final confirmation chip, then the CRT-off squash into darkness
  const ca = eo(seg(u, awayAt(3) + 1.0, awayAt(3) + 1.3));
  const off = seg(t, DUR - 1.1, DUR - 0.5);
  if (ca > 0) { g.save(); g.globalAlpha = ca * (1 - off); g.font = font(34, 500, 'mono'); g.fillStyle = PAL.accent; g.textAlign = 'center'; g.fillText('videos/final ✓', W / 2, 1180); g.restore(); }
  if (off > 0) { g.fillStyle = `rgba(4,5,7,${ss(off)})`; g.fillRect(0, 0, W, H); const k = 1 - ss(off); E.glow(g, W / 2, 900, 260 * k + 20, PAL.accent, 0.35 * (1 - ss(seg(t, DUR - 0.7, DUR - 0.5)))); }
  if (t >= DUR - 0.5) { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
}

// ── Frame ────────────────────────────────────────────────────────────
export function renderFilm(g, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (t < T.hook.t1) hook(g, t);
  else if (t < T.freeze.t1) storm(g, t);
  else if (t < T.end.t0) toolScene(g, t, T.tools.findIndex(s => t < s.t1));
  else ending(g, t);
  const c = capAt(t);
  if (c) toastAr(g, c.s.text, c.a, { dense: t >= T.storm.t0 && t < T.freeze.t0 ? 1 : 0 });
}
export function texts(t) {
  const c = capAt(t); return c && c.a > 0.5 ? [{ id: c.s.id, text: c.s.text, x0: 100, y0: 1350, x1: W - 100, y1: 1530 }] : [];
}

// ── Sound events (read by mix.py through events.json) ──────────────────
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(4), type, ...o });
  T.voice.forEach(v => add(v.at, 'voice', { id: v.id }));
  [['hook', T.hook.t0], ['storm', T.storm.t0], ['freeze', T.freeze.t0], ...T.tools.map((s, k) => ['tool' + k, s.t0]), ['end', T.end.t0], ['out', DUR]].forEach(([id, t]) => add(t, 'sec', { id }));
  add(B, 'lock'); for (let k = 0; k < 14; k++) add(0.1 + k * 0.04, 'grain');
  add(T.hook.t0 + 3.1, 'whoosh');
  const { cards } = stormCards(T.freeze.t0, T.freeze.t0);
  cards.forEach(c => add(T.storm.t0 + c.ts, 'notif', { pan: (c.x / W) * 2 - 1, det: (hash(c.i * 5.1) - 0.5) * 80 }));
  add(T.freeze.t0, 'freeze'); add(T.freeze.t1 - 0.02, 'press');
  T.tools.forEach((s, k) => {
    add(s.t0, 'expand', { k }); add(s.t1 - 0.3, 'collapse', { k });
    const o = s.t0 + 0.36;
    if (s.viz === 'whisper') [0, 1, 2].forEach(i => add(o + 1.4 + i * 0.75, 'tick'));
    if (s.viz === 'ytdlp') { for (let i = 0; i < 18; i++) add(o + i * 0.05, 'key'); add(o + 3.4, 'lock'); add(o + 3.6, 'plop'); }
    if (s.viz === 'reach') [0, 1, 2, 3].forEach(i => { add(o + 0.9 + i * 0.35, 'shimmer', { pan: -0.6 + i * 0.4 }); add(o + 1.9 + i * 0.35, 'tick'); });
    if (s.viz === 'ponytail') { for (let i = 0; i < 12; i++) add(o + 1.0 + i * B * 0.5, 'retract'); add(o + 1.0 + 12 * B * 0.5 + 0.2, 'land'); }
    if (s.viz === 'lemo') { add(o + 0.2, 'sweep'); add(o + 2.75, 'lock'); add(o + 3.0, 'lock'); }
  });
  const e = T.end.t0; for (let i = 0; i < 5; i++) add(e + i * B * 0.5 + 0.3, 'land', { k: i });
  for (let i = 0; i < 4; i++) add(e + 4 * B + 0.5 + i * B * 0.5, 'retract');
  add(e + 4 * B + 0.5 + 3 * B * 0.5 + 0.9, 'glass'); add(DUR - 1.1, 'crtoff');
  return ev.sort((a, b) => a.t - b.t);
}
