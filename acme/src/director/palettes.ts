import type {Palette} from '../library/backdrops';

/** Colour language per image: what the words evoke decides the light of the scene. */
export const THEME_PALETTES: Record<string, Palette> = {
  night: {bg0: '#04060f', bg1: '#0d1631', accent: '#5b7bd6', glow: '#8fb0ff', text: '#eef2ff', mist: '#3a4d80'},
  moon: {bg0: '#050812', bg1: '#141f3d', accent: '#c9d6ff', glow: '#dfe8ff', text: '#f6f7ff', mist: '#5a6a9a'},
  sea: {bg0: '#03111a', bg1: '#0b3346', accent: '#3fb7c9', glow: '#ffcf9a', text: '#eefcff', mist: '#2f6f80'},
  rain: {bg0: '#070b10', bg1: '#1a2630', accent: '#6f9fb8', glow: '#9ec4d8', text: '#eaf4f8', mist: '#4a6474'},
  fire: {bg0: '#0b0302', bg1: '#2a0905', accent: '#ff6a1a', glow: '#ffb347', text: '#fff1e0', mist: '#6a2210'},
  light: {bg0: '#1a120a', bg1: '#4a3418', accent: '#ffc76a', glow: '#fff0c8', text: '#fffaf0', mist: '#b08850'},
  love: {bg0: '#12030a', bg1: '#3a0d22', accent: '#ff5d8f', glow: '#ffb3c8', text: '#fff0f5', mist: '#7a2a4a'},
  longing: {bg0: '#0d0610', bg1: '#2a1430', accent: '#d36b8f', glow: '#f0a0b8', text: '#fbeef5', mist: '#5a3560'},
  sorrow: {bg0: '#06080b', bg1: '#161c24', accent: '#7d8fa3', glow: '#aebdcc', text: '#eef2f6', mist: '#3c4856'},
  memory: {bg0: '#0f0c09', bg1: '#2b241c', accent: '#c9a77a', glow: '#e8d2b0', text: '#fbf5ec', mist: '#6b5a44'},
  distance: {bg0: '#060814', bg1: '#1b1d3c', accent: '#8a7bff', glow: '#ffb38a', text: '#f3f1ff', mist: '#3d3a70'},
  desert: {bg0: '#1a0d05', bg1: '#5a2f12', accent: '#e0954a', glow: '#ffd08a', text: '#fff5e6', mist: '#a8683a'},
  pride: {bg0: '#04100b', bg1: '#0d2b1f', accent: '#d4af37', glow: '#f3d98a', text: '#fffbea', mist: '#2f5e48'},
  beauty: {bg0: '#120609', bg1: '#3b1520', accent: '#f08aa6', glow: '#ffd6e0', text: '#fff5f8', mist: '#7a3a4c'},
  joy: {bg0: '#140a02', bg1: '#4a2a06', accent: '#ffb020', glow: '#fff1a8', text: '#fffdf2', mist: '#a07020'},
  sky: {bg0: '#06101f', bg1: '#1c3a66', accent: '#7fb8ff', glow: '#ffe2b0', text: '#f5faff', mist: '#4a6a9a'},
  time: {bg0: '#0a0a0c', bg1: '#24222a', accent: '#b8a68a', glow: '#e0d6c4', text: '#f7f4ee', mist: '#4c4856'},
  voice: {bg0: '#07060f', bg1: '#1d1638', accent: '#b48cff', glow: '#dcc8ff', text: '#f7f2ff', mist: '#4a3a7a'},
  neutral: {bg0: '#070707', bg1: '#1b1b1f', accent: '#c8b27a', glow: '#efe3c2', text: '#f8f5ee', mist: '#3a3a40'},
};

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const toHex = (v: number[]) => '#' + v.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
export const mix = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return toHex(A.map((x, i) => x + (B[i] - x) * t));
};
const saturate = (c: string, k: number) => {
  const v = hex(c);
  const g = (v[0] + v[1] + v[2]) / 3;
  return toHex(v.map((x) => g + (x - g) * k));
};

/** Blend the line's theme palettes by weight, then shift to the profile's colour mood. */
export const paletteFor = (themes: Record<string, number>, mood: 'natural' | 'restrained' | 'vivid'): Palette => {
  const entries = Object.entries(themes).filter(([k]) => THEME_PALETTES[k]);
  let pal = {...THEME_PALETTES[entries[0]?.[0] ?? 'neutral']};
  if (entries[1] && entries[1][1] >= 0.3) {
    const second = THEME_PALETTES[entries[1][0]];
    // the secondary image tints the light (accent/glow) but keeps the main darkness
    pal = {...pal, accent: mix(pal.accent, second.accent, 0.35), glow: mix(pal.glow, second.glow, 0.3)};
  }
  const keys = Object.keys(pal) as (keyof Palette)[];
  if (mood === 'restrained') {
    for (const k of keys) pal[k] = saturate(pal[k], k === 'accent' || k === 'glow' ? 0.65 : 0.45);
    pal.accent = mix(pal.accent, '#d9b65c', 0.45); // a thread of gold
  } else if (mood === 'vivid') {
    for (const k of keys) if (k !== 'text') pal[k] = saturate(pal[k], 1.35);
  }
  return pal;
};
