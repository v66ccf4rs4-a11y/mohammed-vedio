/**
 * 30 kinetic-typography styles for Arabic. A style never splits a word into letters (that breaks
 * joining): it moves, masks, lights or elongates (kashida) whole words. Each style is a pure function of
 * time, so the renderer can sample it twice per frame to derive real directional motion blur.
 */
import {clamp01, ease, lerp, rand} from '../engine/ease';

export type WordCtx = {
  t: number; // absolute seconds
  start: number; // sung start
  end: number; // sung end
  index: number;
  count: number;
  weight: number;
  hero: boolean;
  fontSize: number;
  singing: number; // 0..1, 1 while this word is being sung
  vocal: number; // vocal loudness now
  intensity: number; // director's effect budget 0..1
  seed: number;
  accent: string;
  color: string;
};

export type WordLook = {
  opacity?: number;
  x?: number;
  y?: number;
  scale?: number;
  scaleX?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  blur?: number;
  clip?: string;
  mask?: string;
  color?: string;
  glow?: number; // 0..1 halo strength
  shadowLen?: number; // long cast shadow, px
  stroke?: number; // outline width; with fillAlpha < 1 the word reads as drawn outline
  fillAlpha?: number;
  sheen?: number; // -1..2 position of a light band crossing the word (RTL)
  ghosts?: {x: number; y: number; opacity: number; color?: string; scale?: number}[];
  halves?: {top: number; bottom: number}; // split-horizon offsets
  innerY?: number; // content offset inside a clip box (mask-rise)
  underline?: number; // 0..1 drawn length
  kashida?: number; // tatweels to insert
};

export type TextStyle = {
  id: string;
  name: string;
  tags: string[]; // meaning / mood hooks used by the director
  energy: [number, number]; // music energy range it suits
  enter: number; // seconds of entrance
  exit?: number;
  look: (c: WordCtx, p: number) => WordLook; // p: linear entrance progress 0..1
  out?: (c: WordCtx, q: number) => WordLook; // q: linear exit progress 0..1
};

const E = (n: string, p: number) => ease(n)(clamp01(p));
const fadeUp = (_c: WordCtx, q: number): WordLook => ({opacity: 1 - E('power2.in', q), y: -30 * E('power2.in', q), blur: 10 * E('power2.in', q)});

export const TEXT_STYLES: TextStyle[] = [
  {
    id: 'rise-fade', name: 'Rise & fade', tags: ['calm', 'universal', 'poetic'], energy: [0, 0.7], enter: 0.7,
    look: (_c, p) => ({opacity: E('power2.out', p), y: 40 * (1 - E('expo.out', p))}),
  },
  {
    id: 'focus-pull', name: 'Focus pull', tags: ['calm', 'cinematic', 'memory', 'night', 'dream'], energy: [0, 0.6], enter: 1.0,
    look: (_c, p) => ({opacity: E('power1.out', p * 1.4), blur: 22 * (1 - E('power3.out', p)), scale: lerp(1.12, 1, E('expo.out', p))}),
  },
  {
    id: 'mask-wipe-rtl', name: 'RTL mask wipe', tags: ['reading', 'luxury', 'distance', 'universal'], energy: [0.1, 0.8], enter: 0.6,
    look: (_c, p) => ({clip: `inset(-30% -5% -30% ${100 * (1 - E('power4.inOut', p))}%)`, x: 18 * (1 - E('expo.out', p))}),
    out: (_c, q) => ({clip: `inset(-30% ${100 * E('power4.inOut', q)}% -30% -5%)`}),
  },
  {
    id: 'mask-rise', name: 'Mask rise', tags: ['luxury', 'editorial', 'pride', 'universal'], energy: [0.2, 0.9], enter: 0.65,
    look: (_c, p) => ({innerY: 110 * (1 - E('expo.out', p))}),
    out: (_c, q) => ({innerY: -110 * E('expo.in', q)}),
  },
  {
    id: 'scale-down', name: 'Settle from large', tags: ['cinematic', 'love', 'longing'], energy: [0.2, 0.8], enter: 0.9,
    look: (_c, p) => ({opacity: E('power2.out', p * 1.5), scale: lerp(1.55, 1, E('expo.out', p)), blur: 8 * (1 - E('power3.out', p))}),
  },
  {
    id: 'slam', name: 'Slam', tags: ['impact', 'climax', 'fire', 'pride'], energy: [0.6, 1], enter: 0.32,
    look: (c, p) => ({opacity: E('power1.out', p * 3), scale: lerp(2.6 + c.intensity, 1, E('back.out(1.4)', p))}),
    out: (_c, q) => ({opacity: 1 - E('power3.in', q), scale: 1 + 2.5 * E('power3.in', q)}),
  },
  {
    id: 'ink-bleed', name: 'Ink bleed', tags: ['poetic', 'calligraphy', 'sorrow', 'memory', 'rain'], energy: [0, 0.6], enter: 1.1,
    look: (_c, p) => ({opacity: E('power1.out', p), blur: 16 * (1 - E('power2.out', p)), glow: 0.6 * (1 - p), scale: lerp(0.96, 1, E('power2.out', p))}),
  },
  {
    id: 'ignite', name: 'Ignite', tags: ['fire', 'passion', 'longing', 'climax', 'light'], energy: [0.4, 1], enter: 0.8,
    look: (c, p) => ({opacity: E('power2.out', p * 2), color: p < 0.35 ? c.accent : undefined, glow: 1.2 * Math.sin(Math.PI * clamp01(p)) + 0.25 * c.singing, scale: lerp(0.92, 1, E('expo.out', p))}),
  },
  {
    id: 'slide-rtl', name: 'Slide from the right', tags: ['reading', 'modern', 'distance', 'universal'], energy: [0.3, 1], enter: 0.55,
    look: (c, p) => ({opacity: E('power1.out', p * 2), x: (140 + 60 * c.intensity) * (1 - E('power4.out', p))}),
    out: (_c, q) => ({opacity: 1 - E('power2.in', q), x: -160 * E('power3.in', q)}),
  },
  {
    id: 'drop', name: 'Drop & settle', tags: ['playful', 'joy', 'modern'], energy: [0.4, 1], enter: 0.6,
    look: (_c, p) => ({opacity: E('power1.out', p * 3), y: -180 * (1 - E('back.out(2)', p))}),
  },
  {
    id: 'flip-3d', name: '3D flip', tags: ['modern', 'editorial', 'time'], energy: [0.3, 0.9], enter: 0.7,
    look: (_c, p) => ({opacity: E('power1.out', p * 2), rotateX: -95 * (1 - E('expo.out', p)), y: 20 * (1 - E('expo.out', p))}),
    out: (_c, q) => ({opacity: 1 - E('power2.in', q), rotateX: 90 * E('power3.in', q)}),
  },
  {
    id: 'depth-push', name: 'Depth push', tags: ['cinematic', 'sky', 'distance', 'dream', 'night'], energy: [0.1, 0.8], enter: 1.1,
    look: (_c, p) => ({opacity: E('power2.out', p * 1.3), scale: lerp(0.35, 1, E('expo.out', p)), blur: 14 * (1 - E('expo.out', p))}),
    out: (_c, q) => ({opacity: 1 - E('power2.in', q), scale: 1 + 0.6 * E('power2.in', q), blur: 12 * q}),
  },
  {
    id: 'cut-on', name: 'Cut on the syllable', tags: ['modern', 'rhythm', 'climax', 'impact'], energy: [0.5, 1], enter: 0.16,
    look: (_c, p) => ({opacity: p > 0 ? 1 : 0, scale: lerp(1.18, 1, E('expo.out', p))}),
    out: (_c, q) => ({opacity: q > 0.5 ? 0 : 1}),
  },
  {
    id: 'split-horizon', name: 'Split horizon', tags: ['cinematic', 'impact', 'distance', 'sea'], energy: [0.4, 1], enter: 0.75,
    look: (_c, p) => {
      const k = 1 - E('expo.out', p);
      return {opacity: E('power1.out', p * 2), halves: {top: -70 * k, bottom: 70 * k}};
    },
  },
  {
    id: 'light-sweep', name: 'Light sweep', tags: ['light', 'luxury', 'hope', 'beauty', 'gold'], energy: [0.1, 0.9], enter: 1.2,
    look: (_c, p) => ({opacity: E('power2.out', p * 2), sheen: lerp(-0.6, 1.6, E('power2.inOut', p)), y: 16 * (1 - E('expo.out', p))}),
  },
  {
    id: 'stroke-draw', name: 'Outline then fill', tags: ['luxury', 'editorial', 'memory'], energy: [0.1, 0.8], enter: 1.3,
    look: (c, p) => ({opacity: E('power1.out', p * 3), stroke: Math.max(1.2, c.fontSize / 70), fillAlpha: E('power2.inOut', (p - 0.45) / 0.55)}),
  },
  {
    id: 'echo-trail', name: 'Echo trail', tags: ['memory', 'longing', 'voice', 'dream'], energy: [0.2, 0.8], enter: 0.9,
    look: (c, p) => {
      const k = 1 - E('expo.out', p);
      return {
        opacity: E('power1.out', p * 2),
        x: 90 * k,
        ghosts: [1, 2, 3].map((g) => ({x: 90 * k * (1 + g * 0.8) + 4 * g * c.singing, y: 0, opacity: 0.22 * (1 - p * 0.7) / g})),
      };
    },
  },
  {
    id: 'elastic-pop', name: 'Elastic pop', tags: ['joy', 'playful', 'rhythm'], energy: [0.5, 1], enter: 0.8,
    look: (_c, p) => ({opacity: E('power1.out', p * 4), scale: E('elastic.out(1, 0.45)', p)}),
  },
  {
    id: 'breathe', name: 'Breathing word', tags: ['calm', 'love', 'voice', 'poetic'], energy: [0, 0.6], enter: 0.9,
    look: (c, p) => ({opacity: E('power2.out', p), scale: 1 + 0.035 * c.singing * (0.5 + c.vocal), glow: 0.35 * c.singing * c.vocal, y: 14 * (1 - E('power3.out', p))}),
  },
  {
    id: 'stack-in', name: 'Kinetic stack', tags: ['modern', 'rhythm', 'editorial'], energy: [0.4, 1], enter: 0.55,
    look: (c, p) => ({opacity: E('power1.out', p * 3), y: 120 * (1 - E('expo.out', p)), rotate: (rand(c.seed) - 0.5) * 10 * (1 - E('expo.out', p))}),
  },
  {
    id: 'zoom-through', name: 'Zoom through', tags: ['climax', 'impact', 'cinematic', 'sky'], energy: [0.6, 1], enter: 0.6,
    look: (_c, p) => ({opacity: E('power2.out', p * 2.5), scale: lerp(5, 1, E('expo.out', p)), blur: 6 * (1 - E('expo.out', p))}),
    out: (_c, q) => ({opacity: 1 - E('power2.in', q), scale: 1 + 5 * E('expo.in', q)}),
  },
  {
    id: 'shadow-cast', name: 'Long shadow', tags: ['light', 'desert', 'pride', 'cinematic'], energy: [0.2, 0.9], enter: 1.4,
    look: (c, p) => ({opacity: E('power2.out', p * 2), shadowLen: (c.fontSize * 0.45) * E('power2.inOut', p)}),
  },
  {
    id: 'smoke-dissolve', name: 'Smoke', tags: ['memory', 'sorrow', 'night', 'dream', 'fire'], energy: [0, 0.6], enter: 1.2,
    look: (c, p) => ({opacity: E('power1.inOut', p), blur: 18 * (1 - E('power2.out', p)), y: 30 * (1 - E('power2.out', p)), x: (rand(c.seed) - 0.5) * 40 * (1 - p), scaleX: lerp(1.08, 1, E('power2.out', p))}),
    out: (c, q) => ({opacity: 1 - E('power1.in', q), blur: 20 * q, y: -60 * E('power1.in', q), x: (rand(c.seed + 3) - 0.5) * 60 * q}),
  },
  {
    id: 'glitch-slice', name: 'Glitch slice', tags: ['modern', 'climax', 'electronic'], energy: [0.65, 1], enter: 0.35,
    look: (c, p) => {
      const j = p < 1 ? (rand(Math.floor(p * 12) + c.seed) - 0.5) * 2 : 0;
      const k = 1 - p;
      return {
        opacity: p > 0 ? 1 : 0,
        x: 26 * j * k,
        clip: k > 0.05 ? `inset(${(30 + 30 * j) | 0}% -5% ${(20 - 20 * j) | 0}% -5%)` : undefined,
        ghosts: k > 0.05 ? [{x: -14 * k, y: 0, opacity: 0.8 * k, color: '#ff2d55'}, {x: 14 * k, y: 0, opacity: 0.8 * k, color: '#00e5ff'}] : [],
      };
    },
  },
  {
    id: 'chroma-split', name: 'Chroma converge', tags: ['modern', 'electronic', 'climax', 'night'], energy: [0.5, 1], enter: 0.6,
    look: (_c, p) => {
      const k = 30 * (1 - E('expo.out', p));
      return {opacity: E('power1.out', p * 2), ghosts: [{x: -k, y: 0, opacity: 0.7 * (1 - p), color: '#ff3b6b'}, {x: k, y: 0, opacity: 0.7 * (1 - p), color: '#36e6ff'}]};
    },
  },
  {
    id: 'underline-reveal', name: 'Underline reveal', tags: ['editorial', 'luxury', 'distance', 'time'], energy: [0.1, 0.8], enter: 1.0,
    look: (_c, p) => ({underline: E('power3.inOut', p * 1.6), innerY: 100 * (1 - E('expo.out', (p - 0.3) / 0.7))}),
  },
  {
    id: 'spotlight', name: 'Spotlight', tags: ['light', 'night', 'cinematic', 'voice'], energy: [0.1, 0.8], enter: 1.2,
    look: (_c, p) => {
      const r = 160 * E('power2.out', p);
      return {mask: `radial-gradient(circle at 50% 50%, #000 ${r * 0.55}%, transparent ${r}%)`, scale: lerp(1.05, 1, E('power2.out', p))};
    },
  },
  {
    id: 'float-down', name: 'Falling leaf', tags: ['rain', 'beauty', 'sorrow', 'calm', 'tears'], energy: [0, 0.6], enter: 1.4,
    look: (c, p) => {
      const k = 1 - E('power2.out', p);
      return {opacity: E('power1.out', p * 1.5), y: -150 * k, x: Math.sin(p * Math.PI * 2 + c.seed) * 30 * k, rotate: (rand(c.seed) - 0.5) * 24 * k};
    },
    out: (c, q) => ({opacity: 1 - q, y: 120 * E('power1.in', q), rotate: (rand(c.seed + 1) - 0.5) * 20 * q}),
  },
  {
    id: 'wave-ride', name: 'Ride the wave', tags: ['sea', 'calm', 'voice', 'dream'], energy: [0, 0.7], enter: 0.9,
    look: (c, p) => ({opacity: E('power2.out', p), y: 22 * Math.sin(c.t * 2.1 + c.index * 0.9) + 40 * (1 - E('expo.out', p)), rotate: 2.2 * Math.cos(c.t * 2.1 + c.index * 0.9)}),
  },
  {
    id: 'kashida-stretch', name: 'Kashida stretch', tags: ['calligraphy', 'longing', 'poetic', 'held', 'love'], energy: [0, 1], enter: 0.8,
    // Arabic-native elongation: tatweels grow while the singer holds the note
    look: (c, p) => {
      const held = clamp01((c.t - c.start) / Math.max(0.2, c.end - c.start));
      return {opacity: E('power2.out', p * 1.5), y: 20 * (1 - E('expo.out', p)), kashida: Math.round(4 * E('power2.inOut', held) * (0.4 + c.weight))};
    },
  },
];

export const textStyle = (id: string): TextStyle => {
  const s = TEXT_STYLES.find((x) => x.id === id);
  if (!s) throw new Error(`unknown text style ${id}`);
  return s;
};

export const DEFAULT_OUT = fadeUp;
