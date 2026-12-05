/**
 * 10 cinematic grades, defined the way a colourist would: per-channel lift (shadows), gamma (mids) and
 * gain (highlights), plus saturation, contrast, vignette, grain and halation. Rendered as one SVG filter.
 */
export type RGB = [number, number, number];
export type Grade = {
  id: string;
  name: string;
  tags: string[];
  lift: RGB;
  gamma: RGB;
  gain: RGB;
  saturation: number;
  contrast: number;
  vignette: number;
  grain: number;
  halation: string | null; // warm glow bleeding from highlights, as on film
  temp: 'warm' | 'cool' | 'neutral';
};

export const GRADES: Grade[] = [
  {id: 'teal-orange', name: 'Teal & orange', tags: ['cinematic', 'modern', 'universal'], lift: [0, 0.03, 0.06], gamma: [1, 1, 0.97], gain: [1.06, 1.0, 0.9], saturation: 1.1, contrast: 1.1, vignette: 0.45, grain: 0.05, halation: null, temp: 'neutral'},
  {id: 'golden-hour', name: 'Golden hour', tags: ['light', 'hope', 'love', 'warm', 'desert'], lift: [0.04, 0.02, 0], gamma: [0.97, 1, 1.05], gain: [1.08, 0.98, 0.82], saturation: 1.05, contrast: 1.05, vignette: 0.4, grain: 0.05, halation: '#ff9a3c', temp: 'warm'},
  {id: 'moonlit-blue', name: 'Moonlit blue', tags: ['night', 'moon', 'sorrow', 'cold', 'calm'], lift: [0, 0.02, 0.07], gamma: [1.05, 1, 0.95], gain: [0.85, 0.93, 1.05], saturation: 0.8, contrast: 1.08, vignette: 0.55, grain: 0.06, halation: '#7fa8ff', temp: 'cool'},
  {id: 'noir-mono', name: 'Noir monochrome', tags: ['sorrow', 'memory', 'luxury', 'drama'], lift: [0.01, 0.01, 0.01], gamma: [1, 1, 1], gain: [1.02, 1.0, 0.97], saturation: 0, contrast: 1.35, vignette: 0.6, grain: 0.09, halation: null, temp: 'neutral'},
  {id: 'desert-amber', name: 'Desert amber', tags: ['desert', 'heritage', 'pride', 'warm'], lift: [0.05, 0.03, 0], gamma: [0.95, 1, 1.08], gain: [1.05, 0.95, 0.75], saturation: 0.9, contrast: 1.08, vignette: 0.45, grain: 0.07, halation: '#ffb35c', temp: 'warm'},
  {id: 'rose-melancholy', name: 'Rose melancholy', tags: ['love', 'longing', 'beauty', 'sorrow'], lift: [0.05, 0, 0.03], gamma: [0.97, 1.03, 1], gain: [1.02, 0.9, 0.95], saturation: 0.85, contrast: 1.04, vignette: 0.5, grain: 0.06, halation: '#ff7a9a', temp: 'warm'},
  {id: 'emerald-night', name: 'Emerald night', tags: ['night', 'luxury', 'nature', 'calm'], lift: [0, 0.04, 0.03], gamma: [1.04, 0.97, 1], gain: [0.85, 1.0, 0.92], saturation: 0.9, contrast: 1.1, vignette: 0.55, grain: 0.05, halation: null, temp: 'cool'},
  {id: 'bleach-bypass', name: 'Bleach bypass', tags: ['drama', 'pride', 'climax', 'raw'], lift: [0.02, 0.02, 0.02], gamma: [1, 1, 1], gain: [1.0, 1.0, 1.0], saturation: 0.45, contrast: 1.35, vignette: 0.5, grain: 0.08, halation: null, temp: 'neutral'},
  {id: 'neon-magenta', name: 'Neon magenta', tags: ['modern', 'electronic', 'night', 'joy'], lift: [0.04, 0, 0.08], gamma: [0.97, 1.03, 0.95], gain: [1.05, 0.85, 1.1], saturation: 1.35, contrast: 1.15, vignette: 0.4, grain: 0.04, halation: '#ff3df0', temp: 'cool'},
  {id: 'kodak-warm', name: 'Warm film stock', tags: ['memory', 'vintage', 'love', 'poetic'], lift: [0.045, 0.04, 0.035], gamma: [0.97, 1, 1.03], gain: [1.03, 1.0, 0.92], saturation: 0.95, contrast: 1.02, vignette: 0.5, grain: 0.08, halation: '#ffae70', temp: 'warm'},
];

export const grade = (id: string) => {
  const g = GRADES.find((x) => x.id === id);
  if (!g) throw new Error(`unknown grade ${id}`);
  return g;
};

/** feComponentTransfer table for one channel: out = lift + (gain - lift) * x^(1/gamma), then contrast about 0.5. */
export const channelTable = (lift: number, gamma: number, gain: number, contrast: number, n = 17): string =>
  Array.from({length: n}, (_, i) => {
    const x = i / (n - 1);
    let y = lift + (gain - lift) * Math.pow(x, 1 / gamma);
    y = (y - 0.5) * contrast + 0.5;
    return Math.max(0, Math.min(1, y)).toFixed(4);
  }).join(' ');
