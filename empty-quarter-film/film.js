// film.js — «الربع الخالي»: one full-bleed screen print of the Empty Quarter, built and re-inked on camera.
import { makeTextures, paperSheet, ink, wipeRegion, wipeFront, squeegee, screenFrame, inkFinish, polyPath, circlePath, ringPath, rectPath, unionPath, bandSteps, clamp, lerp, hash, mix } from './engine/silk.js';

export const W = 1080, H = 1920;
const PAPER = '#F3E6CC';
const PAL = {
  noon:  { sky1: '#F4E3C1', sky2: '#E9B872', far: '#D4894A', mid: '#A85B32', near: '#5B2E1F', lit: '#C9733C', accent: '#F2C230' },
  night: { sky1: '#2B3350', sky2: '#1E2440', far: '#4A4C6E', mid: '#33354F', near: '#16172B', lit: '#3E4163', accent: PAPER },
  dawn:  { sky1: '#F6CD98', sky2: '#EE9A73', far: '#C27A63', mid: '#7A4A45', near: '#2E1D24', lit: '#A0605A', accent: '#FBE6B4' },
};
const ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// ── Timeline from the voice durations ─────────────────────────────
const SECT = [['open', ['l1']], ['build', ['l2']], ['title', ['l3', 'l4']], ['wind', ['l5', 'l6']], ['noon', ['l7']], ['night', ['l8']], ['caravan', ['l9', 'l10']], ['end', ['l11', 'l12']]];
const LEAD = { open: 1.2, build: 1.4, title: 0.9, wind: 0.9, noon: 1.0, night: 1.3, caravan: 1.2, end: 1.8 };   // silence before each section's voice
export let T = {}, VOICE = [], DUR = 60, LINES = [];
export function setLines(lines, dur) {
  LINES = lines; VOICE = []; let t = 0;
  for (const [id, ids] of SECT) {
    const s = { t0: t }; t += LEAD[id];
    ids.forEach((lid, i) => { const d = dur?.[lid] ?? 3; VOICE.push({ id: lid, at: t, d, text: lines.find(l => l.id === lid)?.text || '' }); t += d + (i < ids.length - 1 ? 0.55 : 0); });
    s.v = s.t0 + LEAD[id]; s.t1 = t + 0.5; t = s.t1; T[id] = s;
  }
  T.end.t1 += 3.5; DUR = T.end.t1 + 0.5;
}
const vAt = id => VOICE.find(v => v.id === id);

// ── Scene geometry (px, full-bleed portrait) ──────────────────────
const SKYB = 1180;
function dune(base, amp, k, ph, x0 = -80, x1 = W + 80) {   // smooth dune ridge as a point list
  const pts = []; for (let x = x0; x <= x1; x += 12) pts.push([x, base - amp * (Math.sin(x * k + ph) * .6 + Math.sin(x * k * 2.3 + ph * 1.7) * .25 + Math.sin(x * k * .45 + ph * .4) * .4)]);
  return pts;
}
const fillBelow = pts => polyPath([...pts, [W + 80, H + 80], [-80, H + 80]]);
function litFace(pts, dx = 1) {   // the sunlit slope just behind each crest: points where the ridge rises
  const p = new Path2D();
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i], [x2, y2] = pts[i + 1];
    if ((y2 - y) * dx < 0) { p.moveTo(x, y); p.lineTo(x2, y2); p.lineTo(x2, y2 + 46); p.lineTo(x, y + 52 + (y2 - y) * 2); p.closePath(); }
  }
  return p;
}
function windSlivers(pts, seed, n = 7) {   // knocked-out streaks of paper: sand blown off the crest
  const p = new Path2D();
  for (let k = 0; k < n; k++) {
    const i = Math.floor(hash(seed + k * 3.1) * (pts.length - 12)) + 4, [x, y] = pts[i], L = 60 + hash(seed + k) * 90, d = 18 + hash(seed - k) * 40;
    p.moveTo(x, y + d); p.quadraticCurveTo(x + L * .5, y + d - 8, x + L, y + d + 2); p.quadraticCurveTo(x + L * .5, y + d - 3, x, y + d + 3); p.closePath();
  }
  return p;
}
function camel(x, y, s, flip = 1) {
  const P = [[-34, 0], [-30, -22], [-24, -30], [-14, -36], [-6, -30], [2, -38], [12, -34], [18, -24], [26, -26], [32, -40], [36, -46], [44, -46], [46, -42], [38, -38], [36, -26], [30, -16], [26, -14], [24, 0], [20, 0], [20, -12], [8, -14], [6, 0], [2, 0], [2, -14], [-16, -14], [-18, 0], [-22, 0], [-22, -14], [-28, -14], [-30, 0]];
  return polyPath(P.map(([a, b]) => [x + a * s * flip, y + b * s]));
}
function rider(x, y, s, flip = 1) { const p = new Path2D(); p.addPath(polyPath([[-4, -36], [4, -36], [5, -52], [-5, -52]].map(([a, b]) => [x + a * s * flip, y + b * s]))); p.addPath(circlePath(x, y - 57 * s, 5 * s)); return p; }
function sitter(x, y, s) {   // a small seated figure, knees up, looking at the sky
  const p = polyPath([[-14, 0], [16, 0], [14, -6], [4, -18], [2, -30], [-4, -32], [-10, -22], [-12, -10]].map(([a, b]) => [x + a * s, y + b * s]));
  p.addPath(circlePath(x - 2 * s, y - 38 * s, 7 * s)); return p;
}
function stars(seed, n) {
  const p = new Path2D(); for (let k = 0; k < n; k++) { const x = hash(seed + k * 1.7) * W, y = 60 + hash(seed + k * 2.9) * (SKYB - 260), r = 1.6 + hash(k * 7.7) * (k % 9 === 0 ? 4.5 : 2.2); p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); }
  return p;
}
function crescent(x, y, r) { const p = circlePath(x, y, r); p.addPath(circlePath(x + r * .45, y - r * .2, r * .9)); return p; }

// Wind redraws the crests: phase steps once per beat through the wind section
function crestShift(t) {
  const w = T.wind; if (!w || t < w.t0) return 0;
  const steps = Math.floor(clamp((t - w.t0) / (w.t1 - w.t0)) * 6);
  return Math.min(steps, 6) * 0.22;
}

// ── One print state: palette + how far each pull has gone ─────────
function printScene(g, pal, prog, t, o = {}) {
  const sh = crestShift(t), slip = o.slip || 0;
  const far = dune(SKYB - 40, 70, .006, 1.3 + sh * .5), mid = dune(SKYB + 170, 110, .0045, 4.1 + sh), near = dune(SKYB + 470, 150, .0036, 2.2 + sh * 1.4);
  const R = (k) => [Math.round((hash(k) - .5) * 4) + slip * (k % 2 ? 9 : -7), Math.round((hash(k + 9) - .5) * 4) + slip * 4];
  const L = (name, part, color, k) => { const p = prog[name] ?? 1; if (p <= 0) return; ink(g, part, { color, reg: R(k), clip: p < 1 ? wipeRegion([0, 0, W, H], 'down', p, k) : null, sheen: 1, trap: 1 }); };
  L('sky', { path: rectPath(-80, -80, W + 160, SKYB + 300), knock: o.night ? unionPath([stars(11, 140), crescent(800, 610, 58)]) : null }, pal.sky1, 1);
  L('bands', { path: bandSteps(-80, W + 160, SKYB - 420, SKYB + 40, 6), knock: o.night ? stars(37, 60) : null }, pal.sky2, 2);
  if (o.sun) { const p = prog.sun ?? 1; if (p > 0) { const r = 120; [[0, r], [r + 26, r + 46], [r + 72, r + 86]].forEach(([a, b], i) => ink(g, { path: a ? ringPath(700, 640, a, b) : circlePath(700, 640, b) }, { color: pal.accent, reg: R(3 + i), alpha: p * 3 - i > 0 ? 1 : 0, sheen: 1 })); } }
  L('far', { path: fillBelow(far) }, pal.far, 4);
  L('mid', { path: fillBelow(mid), knock: windSlivers(mid, 5 + Math.round(sh * 10)) }, pal.mid, 5);
  L('lit', { path: litFace(mid) }, pal.lit, 6);
  L('near', { path: fillBelow(near) }, pal.near, 7);
  if (o.caravan) {
    const p = o.caravan;   // route stamped segment by segment, then camels walk along the mid crest
    const route = new Path2D(), n = Math.floor(p * 26);
    for (let k = 0; k < n; k++) { const x = 1040 - k * 40, y = mid[Math.round(clamp(x + 80, 0, W + 160) / 12)]?.[1] ?? SKYB; route.addPath(rectPath(x - 12, y + 26, 22, 7)); }
    ink(g, { path: route }, { color: pal.accent, reg: R(8), sheen: 1 });
    const walk = (t - (T.caravan?.v ?? 0)) * 18;
    const cv = new Path2D();
    [0, 1, 2].forEach(k => { const x = 760 - k * 120 - walk; if (x < -60 || p < .35 + k * .15) return; const y = mid[Math.round(clamp(x + 80, 0, W + 160) / 12)]?.[1] ?? SKYB; cv.addPath(camel(x, y + 4, 1.35, -1)); if (k === 0) cv.addPath(rider(x, y + 4, 1.35, -1)); });
    ink(g, { path: cv }, { color: pal.near, reg: R(9), sheen: 1 });
  }
  if (o.sitter) { const p = o.sitter; if (p > 0) { const y = near[Math.round((300 + 80) / 12)][1]; ink(g, { path: sitter(300, y + 2, 1.6) }, { color: pal.near === '#2E1D24' ? '#1A1015' : pal.near, reg: R(10), alpha: p >= 1 ? 1 : 0 }); } }
}

// ── Text printed in the world ─────────────────────────────────────
const lum = h => { const n = parseInt(h.slice(1), 16); return (.299 * (n >> 16 & 255) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; };
function title(g, pal, p) {
  if (p <= 0) return;
  ink(g, { paint: (c, col) => { c.direction = 'rtl'; c.font = '800 150px Kufi'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText('الربع الخالي', W / 2, 300); } },
    { color: lum(pal.sky1) > .5 ? pal.near : PAPER, clip: p < 1 ? wipeRegion([0, 180, W, 240], 'left', p, 21) : null });
}
function wrap(g, s, maxW) { const ws = s.split(' '), out = []; let cur = ''; for (const w of ws) { const n = cur ? cur + ' ' + w : w; if (g.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; } if (cur) out.push(cur); return out; }
const BAND_Y = 1600;
function subBand(g, pal, t) {
  const first = VOICE[0]?.at ?? 1, bp = clamp((t - first + 0.35) / 0.35);
  if (bp <= 0) return;
  ink(g, { path: rectPath(-80, BAND_Y, W + 160, H - BAND_Y + 80) }, { color: pal.near, clip: bp < 1 ? wipeRegion([0, BAND_Y, W, H - BAND_Y], 'left', bp, 31) : null, sheen: 1 });
  ink(g, { path: rectPath(70, BAND_Y + 34, W - 140, 3) }, { color: pal.accent, clip: bp < 1 ? wipeRegion([0, BAND_Y, W, 60], 'left', bp, 32) : null });
  const endBand = T.end ? T.end.t1 - 3.3 : 1e9;
  let text = null, p = 0;
  if (t >= endBand) { text = 'الربع الخالي · جنوب الجزيرة العربية'; p = clamp((t - endBand) / 0.45); }
  else for (const v of VOICE) { const t1 = v.at + Math.max(v.d + 0.6, 1.8); if (t >= v.at - 0.1 && t < t1) { text = v.text; p = clamp((t - v.at + 0.1) / 0.3); } }
  if (!text) return;
  ink(g, { paint: (c, col) => { c.direction = 'rtl'; c.font = '500 50px Kufi'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col;
    const ls = wrap(c, text, W - 180); ls.forEach((l, i) => c.fillText(l, W / 2, BAND_Y + 150 + (i - (ls.length - 1) / 2) * 82)); } },
    { color: PAPER, clip: p < 1 ? wipeRegion([60, BAND_Y + 50, W - 120, 220], 'left', p, 33) : null });
}

// ── Pulls and re-inks over time ───────────────────────────────────
function progAt(t) {
  const b = T.build, ti = T.title, P = {};
  const pull = (name, a, d = 0.55) => P[name] = clamp((t - a) / d);   // squeegees are linear
  pull('sky', b.v - 0.2); pull('bands', b.v + 0.6); pull('far', b.v + 1.4); pull('mid', ti.v - 0.2); pull('lit', ti.v + 0.5, .4); pull('near', ti.v + 1.0);
  P.sun = clamp((t - T.noon.v + 0.3) / 0.6);
  return P;
}
let TEX = null;
export function renderFilm(g, t) {
  TEX = TEX || makeTextures(PAPER, 7);
  g.setTransform(1, 0, 0, 1, 0, 0);
  // camera: push into the mesh → truck with the pulls → pull back as the screen lifts → creeps
  const lift = seg(t, T.title.v + 1.6, T.title.v + 2.0);
  const zoom = t < T.title.v + 1.6 ? lerp(2.4, 1.35, eio(seg(t, T.open.t0 + 0.6, T.build.v + 1.8))) : lerp(1.35, 1.0, eio(seg(t, T.title.v + 1.6, T.title.v + 2.4)));
  const creep = 1 + 0.035 * Math.sin((t - T.title.t1) * 0.12) * seg(t, T.title.t1, T.title.t1 + 2);
  const night = seg(t, T.night.v - 0.9, T.night.v - 0.3), dawn = seg(t, T.end.v + VOICE.find(v => v.id === 'l11').d + 0.2, T.end.v + vAt('l11').d + 0.8);
  const tiltY = t > T.night.v ? -90 * eio(seg(t, T.night.v, T.night.v + 3)) * (1 - seg(t, T.caravan.v, T.caravan.v + 1.5)) : 0;
  const fx = W / 2, fy = t < T.title.v + 2.4 ? lerp(900, H / 2, seg(t, T.build.v, T.title.v + 2.4)) : H / 2 + tiltY;
  const Z = zoom * creep;
  g.translate(W / 2, H / 2); g.scale(Z, Z); g.translate(-fx, -fy);
  paperSheet(g, TEX, -200, -200, W + 400, H + 400);
  const prog = progAt(t);
  const slip = t > T.wind.v && t < T.wind.t1 ? (Math.floor((t - T.wind.v) / 0.625) % 2 ? 1 : 0) * (1 - seg((t - T.wind.v) % 0.625, 0, 0.08)) : 0;
  const caravan = clamp((t - T.caravan.v + 0.3) / 2.2), sitterP = t > T.end.v + vAt('l11').d + 0.9 ? 1 : 0;
  const opts = { slip, sun: t > T.noon.v - 0.3, caravan: t > T.caravan.v - 0.3 ? caravan : 0, sitter: sitterP };
  const A = t < T.night.t0 ? PAL.noon : t < T.end.t0 ? PAL.night : PAL.dawn;
  const nextP = t < T.night.t0 ? night : t >= T.end.t0 ? dawn : 0, B = t < T.night.t0 ? PAL.night : PAL.dawn;
  const drawState = (pal, extra) => { printScene(g, pal, prog, t, { ...opts, ...extra }); title(g, pal, clamp((t - vAt('l4').at + 0.15) / 0.5)); };
  const isNightA = A === PAL.night;
  drawState(A, { night: isNightA, sun: opts.sun && !isNightA && A !== PAL.dawn });
  // palette re-ink: a wide diagonal squeegee prints the next palette behind its blade
  if (nextP > 0) {
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.35); g.translate(-W / 2, -H / 2);
    const box = [-500, -500, W + 1000, H + 1000], clip = wipeRegion(box, 'down', nextP, 41);
    g.clip(clip); g.translate(W / 2, H / 2); g.rotate(0.35); g.translate(-W / 2, -H / 2);
    paperSheet(g, TEX, -200, -200, W + 400, H + 400);
    drawState(B, { night: B === PAL.night, sun: false }); g.restore();
    if (nextP < 1) { g.save(); g.translate(W / 2, H / 2); g.rotate(-0.35); g.translate(-W / 2, -H / 2);
      const y = wipeFront(box, 'down', nextP); squeegee(g, [-500, y + 10], [W + 500, y + 10], [0, 1], { color: B.mid, roll: y / 30, handle: .35, scale: 1.6 }); g.restore(); }
  }
  const pal = nextP >= 1 ? B : A;
  subBand(g, pal, t);
  // the squeegee for the build pulls (one per ink), riding the ragged front
  for (const [name, col] of [['sky', pal.sky1], ['bands', pal.sky2], ['far', pal.far], ['mid', pal.mid], ['near', pal.near]]) {
    const p = prog[name]; if (p > 0 && p < 1) { const y = wipeFront([0, 0, W, H], 'down', p); squeegee(g, [-40, y + 10], [W + 40, y + 10], [0, 1], { color: col, roll: y / 30, handle: .5, scale: 1.3 }); }
  }
  inkFinish(g, TEX, -200, -200, W + 400, H + 400);
  // the screen over the sheet until it lifts away after the title
  if (lift < 1) { const L = ss(lift); g.save(); g.translate(0, -L * 600); screenFrame(g, [-60, -60, W + 120, H + 120], { lift: L, frame: 60, meshStep: 5, mesh: 'rgba(236,214,128,.16)', meshLine: 'rgba(120,100,40,.16)' }); g.restore(); }
}
export function texts(t) {
  for (const v of VOICE) if (t >= v.at + 0.3 && t < v.at + Math.max(v.d + 0.6, 1.8)) return [{ id: v.id, text: v.text, x0: 90, y0: BAND_Y + 60, x1: W - 90, y1: H - 60 }];
  return [];
}
export function subs() { return VOICE.map(v => ({ t0: v.at, t1: v.at + Math.max(v.d + 0.6, 1.8), text: v.text })); }
export function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  VOICE.forEach(v => add(v.at, 'voice', { id: v.id, d: v.d }));
  Object.entries(T).forEach(([id, s]) => add(s.t0, 'sec', { id, v: s.v, t1: s.t1 }));
  const b = T.build, ti = T.title;
  [[b.v - 0.2, .55], [b.v + 0.6, .55], [b.v + 1.4, .55], [ti.v - 0.2, .55], [ti.v + 0.5, .4], [ti.v + 1.0, .55]].forEach(([t, d]) => add(t, 'pull', { d }));
  add(vAt('l4').at - 0.15, 'stamp'); add(ti.v + 1.6, 'lift');
  for (let k = 1; k <= 6; k++) add(T.wind.v + k * 0.625, 'snap');
  add(T.noon.v - 0.3, 'sun');
  add(T.night.v - 0.9, 'sweep'); add(T.end.v + vAt('l11').d + 0.2, 'sweep');
  for (let k = 0; k < 26; k++) add(T.caravan.v - 0.3 + 2.2 * k / 26, 'tick');
  add(T.end.v + vAt('l11').d + 0.9, 'clamp'); add(T.end.t1 - 3.3, 'band');
  add(0, 'dur', { DUR });
  return ev.sort((a, b2) => a.t - b2.t);
}
