import type {Analysis} from './types';

export type CurveName = keyof Analysis['curves'];

/** Curve value at time t (linear interpolation of the 60 Hz feature curves). */
export const curve = (a: Analysis, name: CurveName, t: number): number => {
  const c = a.curves[name];
  if (!c || c.length === 0) return 0;
  const x = Math.max(0, Math.min(c.length - 1, t * a.curves_hz));
  const i = Math.floor(x);
  const f = x - i;
  return c[i] * (1 - f) + (c[Math.min(i + 1, c.length - 1)] ?? c[i]) * f;
};

/** Mean of a curve over a short window behind t: smooths jitter for slow visual responses. */
export const curveAvg = (a: Analysis, name: CurveName, t: number, win = 0.25): number => {
  let s = 0;
  const n = 6;
  for (let k = 0; k < n; k++) s += curve(a, name, t - (win * k) / n);
  return s / n;
};

export const band = (a: Analysis, b: number, t: number): number => {
  const c = a.spectrum[b];
  if (!c) return 0;
  return c[Math.max(0, Math.min(c.length - 1, Math.round(t * a.curves_hz)))] ?? 0;
};

const lastBefore = (arr: number[], t: number): number => {
  let lo = 0;
  let hi = arr.length - 1;
  let best = -1;
  while (lo <= hi) {
    const m = (lo + hi) >> 1;
    if (arr[m] <= t) {
      best = m;
      lo = m + 1;
    } else hi = m - 1;
  }
  return best;
};

/** 1 on the event, decaying exponentially (decay = seconds to ~37%). */
export const pulse = (events: number[], t: number, decay = 0.18): number => {
  const i = lastBefore(events, t);
  if (i < 0) return 0;
  return Math.exp(-(t - events[i]) / decay);
};

/** Phase 0..1 inside the current interval of events (bar phase from downbeats, beat phase from beats). */
export const phase = (events: number[], t: number): number => {
  const i = lastBefore(events, t);
  if (i < 0 || i >= events.length - 1) return 0;
  return (t - events[i]) / (events[i + 1] - events[i]);
};

export const sectionAt = (a: Analysis, t: number) => a.sections.find((s) => t >= s.start && t < s.end) ?? a.sections[a.sections.length - 1];

/** Strong onsets only: those that stand out from the local onset curve. */
export const strongOnsets = (a: Analysis, threshold = 0.6): number[] => a.onsets.filter((t) => curve(a, 'onset', t + 0.02) >= threshold);
