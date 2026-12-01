import {Easing, interpolate} from 'remotion';

// Transition selection is decided in the storyboard (semantic, luminance, pause, emotional change),
// never at random. This module only turns the chosen type into frame-accurate overlaps and opacities.
export type TransitionType =
  | 'fade-in'
  | 'motivated-cut'
  | 'match-cut'
  | 'graphic-match'
  | 'soft-dissolve'
  | 'luma-dissolve'
  | 'foreground-occlusion'
  | 'fade-through-black';

// overlap (frames) the incoming shot shares with the outgoing one
export const overlapOf = (t: TransitionType): number =>
  t === 'soft-dissolve' ? 14 : t === 'luma-dissolve' ? 18 : 0;

// frames of black on each side of a fade-through-black
export const BLACK_HALF = 12;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// opacity of an incoming shot at local frame f
export const inOpacity = (t: TransitionType, f: number): number => {
  const o = overlapOf(t);
  if (o) return interpolate(f, [0, o], [0, 1], {...clamp, easing: Easing.inOut(Easing.sin)});
  return 1;
};

// black overlay level for fades (global frame), given the cut frames that use fade-through-black / fade-in
export const blackLevel = (frame: number, fadeIns: number[], throughBlack: number[], end: number, outLen: number): number => {
  let v = 0;
  for (const c of fadeIns) v = Math.max(v, interpolate(frame, [c, c + 18], [1, 0], clamp));
  for (const c of throughBlack) v = Math.max(v, interpolate(frame, [c - BLACK_HALF, c, c + BLACK_HALF], [0, 1, 0], clamp));
  v = Math.max(v, interpolate(frame, [end - outLen, end - 3], [0, 1], clamp));
  return v;
};
