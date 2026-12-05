/**
 * 20 scene transitions. Each maps progress p (0..1) to the look of the outgoing and incoming scene and an
 * optional light overlay. Wipes and pushes travel right -> left, the Arabic reading direction.
 */
import {clamp01, ease, lerp, rand} from '../engine/ease';

export type LayerFx = {
  opacity?: number;
  x?: number;
  y?: number;
  scale?: number;
  rotateY?: number;
  originX?: string;
  blur?: number;
  dirBlur?: [number, number]; // directional motion blur (px in x, y)
  clip?: string;
  mask?: string;
  brightness?: number;
  blend?: 'screen' | 'normal';
  rgbSplit?: number;
};
export type Overlay = {kind: 'flash' | 'burn' | 'leak' | 'black'; amount: number; color?: string; pos?: number};
export type TransitionFx = {out: LayerFx; in: LayerFx; overlay?: Overlay};
export type Transition = {id: string; name: string; tags: string[]; energy: [number, number]; dur: number; hard: boolean; outOnTop?: boolean; fx: (p: number, seed: number) => TransitionFx};

const io = (p: number) => ease('power2.inOut')(clamp01(p));
const star = (r: number) => {
  // 8-pointed star (khatam) polygon, radius r in % of the frame's shorter side
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.72;
    pts.push(`${50 + rr * Math.cos(a)}% ${50 + rr * Math.sin(a) * 0.5625}%`);
  }
  return `polygon(${pts.join(',')})`;
};

export const TRANSITIONS: Transition[] = [
  {id: 'cross-dissolve', name: 'Cross dissolve', tags: ['calm', 'universal'], energy: [0, 0.7], dur: 1.0, hard: false, fx: (p) => ({out: {opacity: 1 - io(p)}, in: {opacity: io(p)}})},
  {id: 'dip-black', name: 'Dip to black', tags: ['night', 'sorrow', 'end', 'calm'], energy: [0, 0.6], dur: 1.2, hard: false, fx: (p) => ({out: {opacity: 1 - io(p * 2)}, in: {opacity: io(p * 2 - 1)}, overlay: {kind: 'black', amount: 1 - Math.abs(p * 2 - 1)}})},
  {id: 'flash-white', name: 'Exposure flash', tags: ['climax', 'light', 'impact'], energy: [0.6, 1], dur: 0.45, hard: true, fx: (p) => ({out: {opacity: p < 0.5 ? 1 : 0, brightness: 1 + 2 * p}, in: {opacity: p < 0.5 ? 0 : 1, brightness: 1 + 2 * (1 - p)}, overlay: {kind: 'flash', amount: Math.pow(1 - Math.abs(p * 2 - 1), 2)}})},
  {id: 'whip-pan', name: 'Whip pan', tags: ['energy', 'modern', 'distance'], energy: [0.5, 1], dur: 0.4, hard: true, fx: (p) => {
    const e = ease('power3.inOut')(p);
    return {out: {x: -1100 * e, dirBlur: [60 * Math.sin(Math.PI * p), 0]}, in: {x: 1100 * (1 - e), dirBlur: [60 * Math.sin(Math.PI * p), 0]}};
  }},
  {id: 'zoom-punch', name: 'Zoom punch', tags: ['climax', 'impact', 'rhythm'], energy: [0.6, 1], dur: 0.45, hard: true, fx: (p) => ({
    out: {opacity: p < 0.5 ? 1 : 0, scale: 1 + 1.5 * ease('power3.in')(clamp01(p * 2)), blur: 14 * clamp01(p * 2)},
    in: {opacity: p >= 0.5 ? 1 : 0, scale: lerp(1.6, 1, ease('expo.out')(clamp01(p * 2 - 1))), blur: 14 * (1 - clamp01(p * 2 - 1))},
  })},
  {id: 'iris', name: 'Iris open', tags: ['cinematic', 'vintage', 'reveal'], energy: [0.2, 0.8], dur: 0.9, hard: false, fx: (p) => ({out: {}, in: {clip: `circle(${85 * ease('power3.inOut')(p)}% at 50% 50%)`}})},
  {id: 'wipe-rtl', name: 'Soft wipe (RTL)', tags: ['reading', 'universal', 'distance'], energy: [0.1, 0.9], dur: 0.8, hard: false, fx: (p) => {
    const x = lerp(130, -30, io(p));
    return {out: {}, in: {mask: `linear-gradient(to left, transparent ${x - 30}%, #000 ${x}%)`, x: 0}};
  }},
  {id: 'film-burn', name: 'Film burn', tags: ['fire', 'memory', 'vintage', 'passion'], energy: [0.3, 1], dur: 0.9, hard: false, fx: (p) => ({out: {opacity: 1 - io(p * 1.3)}, in: {opacity: io(p * 1.6 - 0.4)}, overlay: {kind: 'burn', amount: Math.sin(Math.PI * p), pos: p}})},
  {id: 'luma-fade', name: 'Luma fade', tags: ['light', 'dream', 'calm', 'hope'], energy: [0, 0.7], dur: 1.2, hard: false, fx: (p) => ({out: {opacity: 1 - io(p), brightness: 1 - 0.4 * p}, in: {opacity: io(p), blend: p < 0.95 ? 'screen' : 'normal'}})},
  {id: 'push-up', name: 'Vertical push', tags: ['modern', 'rhythm', 'editorial'], energy: [0.4, 1], dur: 0.6, hard: true, fx: (p) => {
    const e = ease('power4.inOut')(p);
    return {out: {y: -1920 * e, dirBlur: [0, 40 * Math.sin(Math.PI * p)]}, in: {y: 1920 * (1 - e), dirBlur: [0, 40 * Math.sin(Math.PI * p)]}};
  }},
  {id: 'cube-rtl', name: '3D cube turn', tags: ['modern', 'editorial'], energy: [0.4, 1], dur: 0.8, hard: true, fx: (p) => {
    const e = ease('power3.inOut')(p);
    return {out: {rotateY: -90 * e, x: -540 * e, originX: '0%', brightness: 1 - 0.5 * e}, in: {rotateY: 90 * (1 - e), x: 540 * (1 - e), originX: '100%', brightness: 0.5 + 0.5 * e}};
  }},
  {id: 'defocus', name: 'Defocus', tags: ['dream', 'memory', 'calm', 'cinematic'], energy: [0, 0.6], dur: 1.1, hard: false, fx: (p) => ({out: {opacity: 1 - io(p), blur: 30 * io(p)}, in: {opacity: io(p), blur: 30 * (1 - io(p))}})},
  {id: 'glitch-cut', name: 'Glitch cut', tags: ['electronic', 'modern', 'climax'], energy: [0.6, 1], dur: 0.35, hard: true, fx: (p, seed) => {
    const j = rand(Math.floor(p * 10) + seed) - 0.5;
    return {out: {opacity: p < 0.5 ? 1 : 0, x: 60 * j, rgbSplit: 16 * Math.sin(Math.PI * p)}, in: {opacity: p < 0.5 ? 0 : 1, x: -60 * j * (1 - p), rgbSplit: 16 * Math.sin(Math.PI * p)}};
  }},
  {id: 'flicker', name: 'Film flicker', tags: ['vintage', 'memory', 'night'], energy: [0.2, 0.8], dur: 0.6, hard: true, fx: (p, seed) => {
    const on = rand(Math.floor(p * 9) + seed * 3) > p;
    return {out: {opacity: on ? 1 : 0, brightness: 1 + 0.6 * rand(seed + Math.floor(p * 9))}, in: {opacity: on ? 0 : 1}};
  }},
  {id: 'ink-spread', name: 'Ink spread', tags: ['calligraphy', 'poetic', 'sorrow', 'rain'], energy: [0, 0.7], dur: 1.2, hard: false, fx: (p) => {
    const r = 140 * ease('power2.inOut')(p);
    return {out: {}, in: {mask: `radial-gradient(circle at 62% 40%, #000 ${r * 0.6}%, transparent ${r}%), radial-gradient(circle at 30% 70%, #000 ${r * 0.45}%, transparent ${r * 0.8}%)`}};
  }},
  {id: 'blinds', name: 'Shutter blinds', tags: ['modern', 'rhythm', 'editorial'], energy: [0.4, 1], dur: 0.7, hard: true, fx: (p) => {
    const k = ease('power3.inOut')(p) * 100;
    return {out: {}, in: {mask: `repeating-linear-gradient(to bottom, #000 0, #000 ${k * 0.96}px, transparent ${k * 0.96}px, transparent 96px)`}};
  }},
  {id: 'light-leak', name: 'Light leak', tags: ['light', 'love', 'hope', 'warm', 'beauty'], energy: [0.2, 0.9], dur: 1.1, hard: false, fx: (p) => ({out: {opacity: 1 - io(p)}, in: {opacity: io(p)}, overlay: {kind: 'leak', amount: Math.sin(Math.PI * p), pos: p}})},
  {id: 'dolly-through', name: 'Dolly through', tags: ['cinematic', 'build', 'sky', 'distance'], energy: [0.3, 1], dur: 0.9, hard: false, fx: (p) => {
    const e = ease('power2.in')(p);
    return {out: {scale: 1 + 0.9 * e, opacity: 1 - io(p), blur: 10 * e}, in: {scale: lerp(0.75, 1, ease('expo.out')(p)), opacity: io(p)}};
  }},
  {id: 'star-mask', name: 'Eight-point star', tags: ['heritage', 'luxury', 'pride', 'arabic'], energy: [0.2, 0.9], dur: 1.0, hard: false, fx: (p) => ({out: {}, in: {clip: star(5 + 160 * ease('power3.inOut')(p))}})},
  {id: 'split-doors', name: 'Split doors', tags: ['revelation', 'cinematic', 'climax'], energy: [0.4, 1], dur: 0.8, hard: true, outOnTop: true, fx: (p) => {
    const e = ease('power3.inOut')(p) * 50;
    return {out: {mask: `linear-gradient(to right, #000 ${50 - e}%, transparent ${50 - e}%, transparent ${50 + e}%, #000 ${50 + e}%)`}, in: {scale: lerp(1.15, 1, ease('expo.out')(p))}};
  }},
];

export const transition = (id: string) => {
  const t = TRANSITIONS.find((x) => x.id === id);
  if (!t) throw new Error(`unknown transition ${id}`);
  return t;
};
