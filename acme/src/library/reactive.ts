/**
 * 10 audio-reactive behaviours. Each reads the analysed song at time t and returns small modulations that
 * the scene applies; the director's intensity budget scales them so the music is felt, not shouted.
 */
import {band, curve, curveAvg, phase, pulse} from '../engine/audio';
import type {Analysis} from '../engine/types';

export type Mods = {
  sceneScale: number; // multiplied into camera zoom
  exposure: number; // +brightness
  textGlow: number; // 0..1
  bloom: number; // 0..1 extra halation
  shakeX: number;
  shakeY: number;
  sparkle: number; // particle twinkle 0..1
  burst: number; // particle burst 0..1 (on onsets)
  ring: number[] | null; // spectrum ring values (12 bands)
  wave: number[] | null; // recent vocal envelope for a waveform line
  breath: number; // vignette breathing -1..1
};
export const NO_MODS: Mods = {sceneScale: 1, exposure: 0, textGlow: 0, bloom: 0, shakeX: 0, shakeY: 0, sparkle: 0, burst: 0, ring: null, wave: null, breath: 0};

export type Reactive = {id: string; name: string; tags: string[]; apply: (a: Analysis, t: number, k: number, m: Mods, strong: number[]) => void};

export const REACTIVES: Reactive[] = [
  {id: 'bass-pulse', name: 'Bass pulse', tags: ['rhythm', 'modern'], apply: (a, t, k, m) => { m.sceneScale *= 1 + 0.03 * k * curve(a, 'bass', t); }},
  {id: 'kick-flash', name: 'Kick flash', tags: ['climax', 'impact'], apply: (a, t, k, m, strong) => { m.exposure += 0.22 * k * pulse(strong, t, 0.12); }},
  {id: 'vocal-glow', name: 'Vocal glow', tags: ['voice', 'universal', 'poetic'], apply: (a, t, k, m) => { m.textGlow += k * curveAvg(a, 'vocal', t, 0.15); }},
  {id: 'energy-bloom', name: 'Energy bloom', tags: ['light', 'climax', 'luxury'], apply: (a, t, k, m) => { m.bloom += k * curve(a, 'arc', t); }},
  {id: 'beat-shake', name: 'Beat shake', tags: ['impact', 'modern', 'climax'], apply: (a, t, k, m) => {
    const p = pulse(a.beats, t, 0.09) * k;
    m.shakeX += 7 * p * Math.sin(t * 91);
    m.shakeY += 7 * p * Math.cos(t * 77);
  }},
  {id: 'high-shimmer', name: 'High-end shimmer', tags: ['light', 'night', 'beauty'], apply: (a, t, k, m) => { m.sparkle += k * curve(a, 'high', t); }},
  {id: 'onset-sparks', name: 'Onset sparks', tags: ['fire', 'climax', 'rhythm'], apply: (a, t, k, m, strong) => { m.burst += k * pulse(strong, t, 0.35); }},
  {id: 'spectrum-ring', name: 'Spectrum ring', tags: ['modern', 'electronic'], apply: (a, t, k, m) => { m.ring = a.spectrum.map((_, b) => k * band(a, b, t)); }},
  {id: 'vocal-wave', name: 'Vocal waveform line', tags: ['voice', 'modern', 'editorial'], apply: (a, t, k, m) => { m.wave = Array.from({length: 48}, (_, i) => k * curve(a, 'vocal', t - (47 - i) / 40)); }},
  {id: 'bar-breath', name: 'Bar breathing', tags: ['calm', 'universal', 'poetic'], apply: (a, t, k, m) => { m.breath += k * Math.sin(phase(a.downbeats, t) * Math.PI * 2); }},
];

export const computeMods = (a: Analysis, t: number, active: Record<string, number>, strong: number[]): Mods => {
  const m: Mods = {...NO_MODS};
  for (const r of REACTIVES) {
    const k = active[r.id];
    if (k) r.apply(a, t, k, m, strong);
  }
  return m;
};
