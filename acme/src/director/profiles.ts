/**
 * Art-direction profiles: a visual language, not a fixed template. Each one narrows the library to what
 * suits its voice; the director still picks per line from the lyric's meaning and the music.
 */
import type {FontId} from '../engine/fonts';

export type LayoutKind = 'line' | 'lockup' | 'stack' | 'hero' | 'cascade' | 'sequential';

export type Profile = {
  id: 'poetic' | 'luxury' | 'pulse';
  name: string;
  fps: 30 | 60;
  intensity: number; // effect budget ceiling 0..1
  fonts: {body: [FontId, number]; hero: [FontId, number]; minor: [FontId, number]};
  textStyles: string[]; // allowed text styles
  heroStyles: string[];
  layouts: {calm: LayoutKind[]; build: LayoutKind[]; climax: LayoutKind[]};
  transitions: string[];
  cameras: string[];
  grades: string[];
  backdrops: string[]; // preferred environments (others allowed when the meaning asks for them)
  fallbackBackdrop: string;
  reactives: Record<string, number>; // base strength
  particles: number; // particle density multiplier
  colorMood: 'natural' | 'restrained' | 'vivid';
  activeWord: number; // how strongly the sung word is lit above the rest
  maxSize: number; // px at 1080 width
  minShot: number; // seconds
};

export const PROFILES: Record<Profile['id'], Profile> = {
  poetic: {
    id: 'poetic',
    name: 'Poetic cinematic',
    fps: 30,
    intensity: 0.55,
    fonts: {body: ['amiri', 700], hero: ['ruqaa', 700], minor: ['amiri', 400]},
    textStyles: ['focus-pull', 'ink-bleed', 'rise-fade', 'smoke-dissolve', 'echo-trail', 'breathe', 'float-down', 'wave-ride', 'scale-down', 'depth-push', 'spotlight', 'light-sweep', 'mask-wipe-rtl', 'ignite'],
    heroStyles: ['kashida-stretch', 'ignite', 'light-sweep', 'ink-bleed', 'focus-pull', 'shadow-cast', 'scale-down'],
    layouts: {calm: ['line', 'hero'], build: ['hero', 'line'], climax: ['hero', 'stack']},
    transitions: ['cross-dissolve', 'dip-black', 'luma-fade', 'defocus', 'ink-spread', 'light-leak', 'film-burn', 'dolly-through', 'wipe-rtl'],
    cameras: ['push-in', 'pull-out', 'float', 'rack-focus', 'tilt-up', 'tilt-down', 'pan-rtl', 'orbit', 'crane-rise', 'dolly-zoom', 'locked-breath'],
    grades: ['moonlit-blue', 'kodak-warm', 'golden-hour', 'rose-melancholy', 'teal-orange', 'emerald-night', 'desert-amber'],
    backdrops: ['moon', 'night-sky', 'sea', 'rain', 'fog', 'embers', 'rays', 'dunes', 'bokeh', 'horizon'],
    fallbackBackdrop: 'fog',
    reactives: {'vocal-glow': 0.7, 'bar-breath': 0.5, 'high-shimmer': 0.6, 'energy-bloom': 0.4},
    particles: 0.7,
    colorMood: 'natural',
    activeWord: 0.35,
    maxSize: 175,
    minShot: 3.5,
  },
  luxury: {
    id: 'luxury',
    name: 'Luxury motion typography',
    fps: 30,
    intensity: 0.45,
    fonts: {body: ['reemKufi', 600], hero: ['reemKufi', 700], minor: ['alexandria', 200]},
    textStyles: ['mask-rise', 'mask-wipe-rtl', 'underline-reveal', 'stroke-draw', 'light-sweep', 'flip-3d', 'rise-fade', 'focus-pull', 'shadow-cast', 'split-horizon'],
    heroStyles: ['light-sweep', 'stroke-draw', 'shadow-cast', 'mask-rise', 'split-horizon'],
    layouts: {calm: ['lockup', 'stack'], build: ['lockup', 'hero'], climax: ['lockup', 'hero']},
    transitions: ['star-mask', 'wipe-rtl', 'iris', 'luma-fade', 'cross-dissolve', 'split-doors', 'dolly-through', 'light-leak'],
    cameras: ['push-in', 'orbit', 'pan-rtl', 'crane-rise', 'pull-out', 'locked-breath', 'dolly-zoom', 'rack-focus'],
    grades: ['noir-mono', 'emerald-night', 'golden-hour', 'desert-amber', 'bleach-bypass'],
    backdrops: ['geometry', 'void', 'rays', 'dunes', 'moon'],
    fallbackBackdrop: 'void',
    reactives: {'vocal-glow': 0.4, 'energy-bloom': 0.6, 'bar-breath': 0.3, 'high-shimmer': 0.4},
    particles: 0.45,
    colorMood: 'restrained',
    activeWord: 0.2,
    maxSize: 230,
    minShot: 4,
  },
  pulse: {
    id: 'pulse',
    name: 'Modern music-reactive',
    fps: 60,
    intensity: 0.9,
    fonts: {body: ['alexandria', 800], hero: ['lalezar', 400], minor: ['alexandria', 500]},
    textStyles: ['slam', 'cut-on', 'slide-rtl', 'stack-in', 'elastic-pop', 'zoom-through', 'glitch-slice', 'chroma-split', 'flip-3d', 'drop', 'split-horizon', 'mask-rise'],
    heroStyles: ['slam', 'zoom-through', 'ignite', 'chroma-split', 'split-horizon', 'elastic-pop'],
    layouts: {calm: ['lockup', 'cascade'], build: ['cascade', 'sequential'], climax: ['sequential', 'lockup']},
    transitions: ['whip-pan', 'zoom-punch', 'flash-white', 'glitch-cut', 'push-up', 'cube-rtl', 'blinds', 'split-doors', 'flicker', 'dolly-through', 'wipe-rtl', 'luma-fade'],
    cameras: ['beat-punch', 'handheld', 'dutch-roll', 'dolly-zoom', 'crane-rise', 'orbit', 'push-in', 'pan-rtl'],
    grades: ['neon-magenta', 'teal-orange', 'bleach-bypass', 'moonlit-blue'],
    backdrops: ['horizon', 'voice-rings', 'embers', 'bokeh', 'rain', 'night-sky'],
    fallbackBackdrop: 'horizon',
    reactives: {'bass-pulse': 0.9, 'kick-flash': 0.7, 'beat-shake': 0.6, 'onset-sparks': 0.8, 'spectrum-ring': 0.8, 'vocal-glow': 0.5, 'vocal-wave': 0.7},
    particles: 1,
    colorMood: 'vivid',
    activeWord: 0.6,
    maxSize: 260,
    minShot: 3,
  },
};
