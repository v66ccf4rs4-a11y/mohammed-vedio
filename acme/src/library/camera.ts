/**
 * 15 virtual camera moves. A move returns one camera pose; every layer applies it scaled by its depth,
 * so far layers drift less than near ones (parallax) and the frame reads as a 3D space.
 */
import {ease, lerp, rand} from '../engine/ease';

export type Cam = {x: number; y: number; zoom: number; rotate: number; rotateX: number; rotateY: number; focus: number};
export type CamCtx = {p: number; t: number; dur: number; energy: number; beat: number; intensity: number; seed: number};
export type CameraMove = {id: string; name: string; tags: string[]; energy: [number, number]; pose: (c: CamCtx) => Partial<Cam>};

const noise1 = (t: number, seed: number) => {
  // smooth value noise for organic handheld drift
  const i = Math.floor(t);
  const f = t - i;
  const u = f * f * (3 - 2 * f);
  return lerp(rand(i + seed * 17) - 0.5, rand(i + 1 + seed * 17) - 0.5, u) * 2;
};

export const CAMERA_MOVES: CameraMove[] = [
  {id: 'locked-breath', name: 'Locked with breath', tags: ['calm', 'intimate'], energy: [0, 0.5], pose: ({t, seed}) => ({x: 3 * noise1(t * 0.3, seed), y: 3 * noise1(t * 0.27, seed + 1), zoom: 1.02})},
  {id: 'push-in', name: 'Slow push-in', tags: ['calm', 'intimate', 'love', 'universal'], energy: [0, 0.7], pose: ({p}) => ({zoom: lerp(1.0, 1.12, ease('sine.inOut')(p))})},
  {id: 'pull-out', name: 'Pull-out reveal', tags: ['release', 'distance', 'sky'], energy: [0, 0.7], pose: ({p}) => ({zoom: lerp(1.16, 1.0, ease('power2.out')(p))})},
  {id: 'pan-rtl', name: 'Pan right to left', tags: ['reading', 'distance', 'sea', 'desert'], energy: [0.1, 0.8], pose: ({p}) => ({x: lerp(60, -60, ease('sine.inOut')(p)), zoom: 1.08})},
  {id: 'pan-ltr', name: 'Pan left to right', tags: ['memory', 'return'], energy: [0.1, 0.8], pose: ({p}) => ({x: lerp(-60, 60, ease('sine.inOut')(p)), zoom: 1.08})},
  {id: 'tilt-up', name: 'Tilt up to the sky', tags: ['hope', 'light', 'sky', 'pride'], energy: [0.2, 0.9], pose: ({p}) => ({y: lerp(-90, 90, ease('sine.inOut')(p)), zoom: 1.1, rotateX: lerp(4, -4, p)})},
  {id: 'tilt-down', name: 'Tilt down', tags: ['sorrow', 'rain', 'night'], energy: [0, 0.6], pose: ({p}) => ({y: lerp(80, -80, ease('sine.inOut')(p)), zoom: 1.1, rotateX: lerp(-3, 3, p)})},
  {id: 'dutch-roll', name: 'Dutch roll', tags: ['tension', 'longing', 'climax'], energy: [0.4, 1], pose: ({p}) => ({rotate: lerp(-4, 3, ease('sine.inOut')(p)), zoom: 1.1})},
  {id: 'orbit', name: 'Orbit', tags: ['cinematic', 'dream', 'luxury'], energy: [0.2, 0.9], pose: ({p}) => ({rotateY: lerp(-10, 10, ease('sine.inOut')(p)), x: lerp(-30, 30, ease('sine.inOut')(p)), zoom: 1.06})},
  {id: 'crane-rise', name: 'Crane rise', tags: ['build', 'hope', 'pride'], energy: [0.3, 0.9], pose: ({p}) => ({y: lerp(70, -50, ease('power2.inOut')(p)), zoom: lerp(1.0, 1.14, ease('power2.in')(p))})},
  {id: 'dolly-zoom', name: 'Dolly zoom (vertigo)', tags: ['climax', 'revelation', 'longing'], energy: [0.5, 1], pose: ({p}) => ({zoom: lerp(1.0, 1.22, ease('power2.inOut')(p)), focus: lerp(0, 1, p)})},
  {id: 'handheld', name: 'Handheld', tags: ['raw', 'modern', 'sorrow'], energy: [0.3, 1], pose: ({t, seed, intensity}) => ({x: 10 * (0.5 + intensity) * noise1(t * 1.7, seed), y: 8 * (0.5 + intensity) * noise1(t * 1.9, seed + 2), rotate: 0.7 * noise1(t * 1.3, seed + 4), zoom: 1.06})},
  {id: 'beat-punch', name: 'Beat punch-in', tags: ['rhythm', 'climax', 'modern'], energy: [0.6, 1], pose: ({beat, p, intensity}) => ({zoom: 1.04 + 0.05 * p + 0.045 * beat * (0.6 + intensity)})},
  {id: 'float', name: 'Floating', tags: ['dream', 'sea', 'calm', 'sky'], energy: [0, 0.6], pose: ({t, seed}) => ({x: 18 * Math.sin(t * 0.5 + seed), y: 14 * Math.sin(t * 0.37 + seed * 2), rotate: 0.8 * Math.sin(t * 0.29 + seed), zoom: 1.06})},
  {id: 'rack-focus', name: 'Rack focus', tags: ['cinematic', 'memory', 'intimate'], energy: [0, 0.7], pose: ({p}) => ({focus: ease('power2.inOut')(Math.min(1, p * 2.2)), zoom: lerp(1.04, 1.08, p)})},
];

export const cameraMove = (id: string) => {
  const m = CAMERA_MOVES.find((x) => x.id === id);
  if (!m) throw new Error(`unknown camera move ${id}`);
  return m;
};

export const NEUTRAL: Cam = {x: 0, y: 0, zoom: 1, rotate: 0, rotateX: 0, rotateY: 0, focus: 0};

/** CSS transform of a layer at a given depth (0 = infinitely far, 1 = text plane, >1 = foreground). */
export const layerTransform = (c: Cam, depth: number): string => {
  const z = 1 + (c.zoom - 1) * depth;
  return `perspective(2200px) translate(${c.x * depth}px, ${c.y * depth}px) rotateX(${c.rotateX * depth}deg) rotateY(${c.rotateY * depth}deg) rotate(${c.rotate}deg) scale(${z})`;
};

/** Rack focus: the background is sharp when focus = 0 and defocused as focus -> 1 (text stays sharp). */
export const depthBlur = (c: Cam, depth: number) => Math.max(0, (1 - depth) * c.focus * 10);
