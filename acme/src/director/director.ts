/**
 * The art director. From meaning (lyric themes, valence, sung stress) and music (energy arc, sections,
 * tempo) it decides shots, environments, colour, type, motion and transitions, and writes down why.
 * Rules that keep it from looking templated or random:
 *  - every choice is scored against the line's images and the section's energy; ties break on a seed hash
 *  - no text style repeats within 2 lines, no transition within 2 cuts, no camera move twice in a row
 *  - hard (cut-like) transitions only into high energy, at most one per 6 s
 *  - an environment changes only when the imagery changes, and a shot lasts at least profile.minShot
 *  - the effect budget scales with the music: quiet verses stay quiet
 */
import type {Analysis, Line} from '../engine/types';
import {sectionAt} from '../engine/audio';
import {TEXT_STYLES, textStyle} from '../library/text';
import {TRANSITIONS} from '../library/transitions';
import {CAMERA_MOVES} from '../library/camera';
import {GRADES} from '../library/grades';
import {BACKDROPS, type Palette} from '../library/backdrops';
import type {ParticleKind} from '../components/Particles3D';
import {PROFILES, type LayoutKind, type Profile} from './profiles';
import {paletteFor} from './palettes';
import type {FontId} from '../engine/fonts';

export type LinePlan = {
  index: number;
  style: string;
  heroStyle: string;
  layout: LayoutKind;
  anchorY: number;
  exitAt: number;
  exitDur: number;
  intensity: number;
  why: string[];
};

export type ShotPlan = {
  start: number;
  end: number;
  backdrop: string;
  palette: Palette;
  grade: string;
  camera: string;
  particles: {kind: ParticleKind; count: number; size: number} | null;
  transitionIn: {id: string; dur: number} | null;
  lines: LinePlan[];
  energy: number;
  why: string[];
};

export type Plan = {
  profile: Profile['id'];
  fps: number;
  duration: number;
  fonts: Profile['fonts'];
  activeWord: number;
  maxSize: number;
  reactives: Record<string, number>;
  intensity: number;
  shots: ShotPlan[];
};

const WARM = new Set(['fire', 'light', 'desert', 'joy', 'love', 'beauty']);
const COOL = new Set(['night', 'moon', 'rain', 'sea', 'sorrow', 'sky']);
const CONCRETE = new Set(['night', 'moon', 'sea', 'rain', 'fire', 'light', 'desert', 'beauty', 'sky']);

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

const overlap = (tags: string[], wants: Record<string, number>) => tags.reduce((s, t) => s + (wants[t] ?? 0), 0);

/** What a line "wants", as weighted tags: its images, its mood words and the section it sits in. */
const wantsOf = (line: Line, sectionKind: string, energy: number): Record<string, number> => {
  const w: Record<string, number> = {...line.themes};
  w[sectionKind] = (w[sectionKind] ?? 0) + 0.6;
  if (energy < 0.35) w.calm = (w.calm ?? 0) + 0.6;
  if (energy > 0.65) {
    w.climax = (w.climax ?? 0) + 0.5;
    w.impact = (w.impact ?? 0) + 0.4;
  }
  if (line.valence < -0.3) w.sorrow = (w.sorrow ?? 0) + 0.3;
  if (line.valence > 0.4) w.hope = (w.hope ?? 0) + 0.3;
  if (line.themes.fire) w.passion = (w.passion ?? 0) + 0.5;
  if (line.themes.rain) w.tears = (w.tears ?? 0) + 0.4;
  if (line.themes.light) w.gold = (w.gold ?? 0) + 0.2;
  w.universal = 0.15;
  return w;
};

const inRange = (r: [number, number], e: number, slack = 0.12) => e >= r[0] - slack && e <= r[1] + slack;

function pick<T extends {id: string; tags: string[]; energy?: [number, number]}>(
  items: T[], allowed: string[], wants: Record<string, number>, energy: number, avoid: string[], seed: string,
): {item: T; score: number} {
  const pool = items.filter((i) => allowed.includes(i.id) && !avoid.includes(i.id));
  const fit = pool.filter((i) => !i.energy || inRange(i.energy, energy));
  const cands = fit.length ? fit : pool.length ? pool : items.filter((i) => allowed.includes(i.id));
  let best = cands[0];
  let bestS = -Infinity;
  for (const c of cands) {
    const pref = 0.25 * (1 - allowed.indexOf(c.id) / allowed.length); // profile's own order is its taste
    const s = overlap(c.tags, wants) + pref + 0.05 * hash(seed + c.id);
    if (s > bestS) {
      best = c;
      bestS = s;
    }
  }
  return {item: best, score: bestS};
}

const PARTICLES: Record<string, ParticleKind> = {embers: 'embers', rain: 'fall', moon: 'stars', 'night-sky': 'stars', rays: 'dust', bokeh: 'petals', sea: 'dust', dunes: 'dust', geometry: 'dust', void: 'dust', horizon: 'stars', fog: 'dust', 'voice-rings': 'sparks'};

export function direct(a: Analysis, profileId: Profile['id']): Plan {
  const P = PROFILES[profileId];
  const lines = a.lines;
  if (!lines.length) throw new Error('no lyric lines to direct');

  // 1. environment per line, from imagery; then merge lines into shots
  const envOf = (line: Line) => {
    const scores = BACKDROPS.map((b) => ({
      id: b.id,
      // concrete images (moon, sea, fire...) are what a viewer can see; they outrank abstract feelings
      s: b.themes.reduce((s, th) => s + (line.themes[th] ?? 0) * (CONCRETE.has(th) ? 1.6 : 1), 0) * (P.backdrops.includes(b.id) ? 1.15 : 0.9),
    })).sort((x, y) => y.s - x.s);
    return scores[0].s > 0.15 ? scores[0].id : P.fallbackBackdrop;
  };
  const envs = lines.map(envOf);
  type Group = {lines: number[]; env: string};
  const groups: Group[] = [];
  lines.forEach((ln, i) => {
    const g = groups[groups.length - 1];
    const sameImage = g && g.env === envs[i];
    const tooShort = g && ln.start - lines[g.lines[0]].start < P.minShot;
    if (g && (sameImage || tooShort)) g.lines.push(i);
    else groups.push({lines: [i], env: envs[i]});
  });

  const shots: ShotPlan[] = [];
  const usedStyles: string[] = [];
  const usedHero: string[] = [];
  const usedTrans: string[] = [];
  let lastCam = '';
  let lastLayout = '';
  let lastHard = -99;

  groups.forEach((g, gi) => {
    const first = lines[g.lines[0]];
    const prevLast = gi > 0 ? lines[groups[gi - 1].lines[groups[gi - 1].lines.length - 1]] : null;
    const boundary = prevLast ? Math.min(first.start - 0.1, Math.max((prevLast.end + first.start) / 2, first.start - 0.6)) : 0;
    const end = gi < groups.length - 1 ? NaN : a.duration;
    const themes: Record<string, number> = {};
    for (const li of g.lines) for (const [k, v] of Object.entries(lines[li].themes)) themes[k] = (themes[k] ?? 0) + v / g.lines.length;
    const sorted = Object.fromEntries(Object.entries(themes).sort((x, y) => y[1] - x[1]));
    const sec = sectionAt(a, first.start + 0.1);
    const energy = g.lines.reduce((s, li) => s + lines[li].energy, 0) / g.lines.length;
    const wants = wantsOf({...first, themes: sorted}, sec.kind, energy);
    const why: string[] = [`images: ${Object.keys(sorted).join(', ') || 'none'}; section ${sec.kind}; energy ${energy.toFixed(2)}`];

    // colour + grade
    const minorShift = a.key.mode === 'minor' && energy < 0.5 ? {...sorted, sorrow: (sorted.sorrow ?? 0) + 0.15} : sorted;
    const palette = paletteFor(Object.keys(sorted).length ? sorted : {neutral: 1}, P.colorMood);
    // the grade must not fight the light of the image: fire stays warm, moonlight stays cool
    const mainImage = Object.keys(sorted)[0] ?? '';
    const temp = WARM.has(mainImage) ? 'warm' : COOL.has(mainImage) ? 'cool' : null;
    const gradeAllowed = P.grades.filter((id) => !temp || GRADES.find((x) => x.id === id)!.temp !== (temp === 'warm' ? 'cool' : 'warm'));
    const grade = pick(GRADES.map((x) => ({...x, energy: undefined})), gradeAllowed.length ? gradeAllowed : P.grades, {...wantsOf({...first, themes: minorShift}, sec.kind, energy)}, energy, [], `${gi}g`).item.id;
    why.push(`environment "${g.env}" because the words show ${Object.keys(sorted)[0] ?? 'no concrete image'}; grade ${grade}`);

    // camera
    const cam = pick(CAMERA_MOVES, P.cameras, {...wants, [sec.kind]: 1}, energy, [lastCam], `${gi}c`).item.id;
    lastCam = cam;
    why.push(`camera ${cam} for a ${sec.kind} passage`);

    // transition into the shot
    let transitionIn: ShotPlan['transitionIn'] = null;
    if (gi > 0) {
      const allowHard = energy >= 0.55 && boundary - lastHard >= 6;
      const pool = TRANSITIONS.filter((t) => allowHard || !t.hard).map((t) => t.id);
      const allowed = P.transitions.filter((id) => pool.includes(id));
      const tr = pick(TRANSITIONS, allowed.length ? allowed : ['cross-dissolve'], wants, energy, usedTrans.slice(-2), `${gi}t`).item;
      const gap = first.start - (prevLast?.end ?? 0);
      const dur = Math.max(0.3, Math.min(tr.dur, 0.5 + gap * 1.5));
      transitionIn = {id: tr.id, dur};
      usedTrans.push(tr.id);
      if (tr.hard) lastHard = boundary;
      why.push(`transition ${tr.id} (${tr.hard ? 'hard, into high energy' : 'soft'})`);
    }

    // particles
    const kind = PARTICLES[g.env] ?? 'dust';
    const particles = P.particles > 0 ? {kind, count: Math.round((kind === 'stars' ? 500 : 220) * P.particles * (0.5 + energy)), size: kind === 'stars' ? 1.4 : kind === 'embers' ? 3.2 : 2.4} : null;

    // lines
    const linePlans: LinePlan[] = g.lines.map((li, k) => {
      const line = lines[li];
      const s2 = sectionAt(a, line.start + 0.1);
      const e = line.energy;
      const lw = wantsOf(line, s2.kind, e);
      const st = pick(TEXT_STYLES, P.textStyles, lw, e, usedStyles.slice(-2), `${li}s`).item;
      usedStyles.push(st.id);
      const hero = line.words[line.hero];
      const durs = line.words.map((w) => w.end - w.start).sort((x, y) => x - y);
      const median = durs[Math.floor(durs.length / 2)] ?? 0.3;
      const heldLong = hero && hero.end - hero.start > Math.max(0.6, 1.6 * median);
      const heroWants = {...lw, held: heldLong ? 1.2 : 0, calligraphy: P.id === 'poetic' ? 0.3 : 0};
      const heroSt = pick(TEXT_STYLES, P.heroStyles, heroWants, e, [st.id, ...usedHero.slice(-1)], `${li}h`).item;
      usedHero.push(heroSt.id);
      const band = e < 0.38 ? 'calm' : e < 0.66 ? 'build' : 'climax';
      const lays = P.layouts[band];
      // vary the composition from line to line; long lines keep the most legible layout
      const rot = Math.floor(hash(`${li}l`) * lays.length);
      const ordered = [...lays.slice(rot), ...lays.slice(0, rot)];
      const layout = line.words.length > 7 ? lays[0] : ordered.find((l) => l !== lastLayout) ?? ordered[0];
      lastLayout = layout;
      const next = lines[li + 1];
      const nextEnter = next ? next.start - 0.35 : a.duration;
      const exitDur = 0.45;
      const exitAt = next ? Math.max(line.end - 0.05, nextEnter - exitDur - 0.05) : a.duration + 1;
      // where the type sits: sky images leave room for the sky, sea/dunes keep the horizon visible
      const low = ['sea', 'dunes', 'horizon'].includes(g.env);
      const anchorY = low ? 700 : g.env === 'moon' ? 1150 : 860 + (k % 2) * 60;
      const intensity = Math.min(P.intensity, P.intensity * (0.45 + 0.75 * e));
      return {
        index: li, style: st.id, heroStyle: heroSt.id, layout, anchorY, exitAt, exitDur, intensity,
        why: [`"${line.text}": style ${st.id} (${textStyle(st.id).tags.filter((t) => lw[t]).join('/') || 'fits energy'}), hero "${hero?.text}" ${heroSt.id}${heldLong ? ' (held note)' : ''}, layout ${layout}`],
      };
    });

    shots.push({start: boundary, end, backdrop: g.env, palette, grade, camera: cam, particles, transitionIn, lines: linePlans, energy, why});
  });
  for (let i = 0; i < shots.length - 1; i++) shots[i].end = shots[i + 1].start;

  return {
    profile: P.id, fps: P.fps, duration: a.duration, fonts: P.fonts, activeWord: P.activeWord, maxSize: P.maxSize,
    reactives: P.reactives, intensity: P.intensity, shots,
  };
}

export type FontRef = [FontId, number];
