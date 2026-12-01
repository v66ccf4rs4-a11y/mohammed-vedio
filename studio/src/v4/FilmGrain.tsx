import {AbsoluteFill, random, useCurrentFrame} from 'remotion';

// Very light, deterministic grain (the reference has a filmic texture). Opacity kept low so it never masks detail.
export const FilmGrain = ({opacity = 0.05}: {opacity?: number}) => {
  const f = useCurrentFrame();
  const seed = Math.floor(random(`g${f}`) * 1000);
  return (
    <AbsoluteFill style={{opacity, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
      <svg width="100%" height="100%">
        <filter id={`n${f}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed} stitchTiles="stitch" /></filter>
        <rect width="100%" height="100%" filter={`url(#n${f})`} />
      </svg>
    </AbsoluteFill>
  );
};
