import {gsap} from 'gsap';

// GSAP's easing curves drive every interpolation (frame-seeked, so they render deterministically).
export type EaseFn = (p: number) => number;
const cache = new Map<string, EaseFn>();
export const ease = (name: string): EaseFn => {
  let f = cache.get(name);
  if (!f) {
    f = gsap.parseEase(name) as EaseFn;
    cache.set(name, f);
  }
  return f;
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Progress of t through [a, a+dur], eased. */
export const prog = (t: number, a: number, dur: number, e = 'power3.out') => ease(e)(clamp01((t - a) / Math.max(1e-6, dur)));
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Deterministic hash noise in [0,1). */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
