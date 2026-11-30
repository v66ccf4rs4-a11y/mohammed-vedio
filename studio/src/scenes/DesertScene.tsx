import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame} from 'remotion';
import {CUT} from '../timing';

// Procedural dawn desert: sky, rising sun, god rays, four parallax dune layers, drifting dust.
// Camera = one transform on the world layer (dolly-in + drift + handheld micro-shake).
// Paths are drawn wider than the frame (-400..1600) so parallax never exposes an edge.
const dune = (y: number, a: number, k: number) =>
  `M-400 ${y} ` + Array.from({length: 8}, (_, i) => {
    const x = -400 + (i + 1) * 250;
    return `S ${x - 125} ${y + Math.sin(i * k) * a - a} ${x} ${y + Math.cos(i * k * 1.3) * a * 0.6}`;
  }).join(' ') + ' L1600 1920 L-400 1920 Z';
const DUNES = [
  {d: dune(1150, 45, 1.7), top: '#7a4f52', bot: '#4a3036', z: 0.25},
  {d: dune(1290, 55, 2.3), top: '#b0663e', bot: '#6a3c2c', z: 0.5},
  {d: dune(1440, 60, 1.1), top: '#e0975a', bot: '#8a4d2e', z: 0.8},
  {d: dune(1640, 70, 2.9), top: '#5a3424', bot: '#1e120d', z: 1.3},
];

export const DesertScene = () => {
  const frame = useCurrentFrame();
  const t = frame / CUT;
  const ease = Easing.inOut(Easing.cubic)(Math.min(t, 1));
  const sunY = interpolate(ease, [0, 1], [1230, 980]);
  const dolly = interpolate(ease, [0, 1], [1, 1.22]);
  const shakeX = Math.sin(frame * 0.21) * 2.5 + Math.sin(frame * 0.53) * 1.2;
  const shakeY = Math.cos(frame * 0.17) * 2 + Math.sin(frame * 0.41) * 1;
  const rot = interpolate(ease, [0, 1], [-1.2, 0.6]);
  const dawn = interpolate(frame, [0, CUT], [0.55, 1]);

  return (
    <AbsoluteFill style={{background: '#07070d', overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `translate(${shakeX}px, ${shakeY}px) scale(${dolly}) rotate(${rot}deg)`, transformOrigin: '50% 58%'}}>
        <AbsoluteFill style={{
          background: `linear-gradient(180deg, #0b1230 0%, #2a2350 ${30 - 8 * dawn}%, #a8483a ${58 - 6 * dawn}%, #f4a25a 66%, #ffd9a0 72%)`,
          filter: `brightness(${0.6 + 0.5 * dawn})`,
        }} />
        {/* god rays */}
        <AbsoluteFill style={{
          background: `conic-gradient(from ${frame * 0.15}deg at 50% ${sunY / 19.2}%, transparent 0deg, #ffd59a33 6deg, transparent 12deg, transparent 22deg, #ffd59a22 28deg, transparent 36deg, transparent 50deg, #ffd59a2a 55deg, transparent 62deg, transparent 360deg)`,
          mixBlendMode: 'screen', opacity: 0.8 * dawn,
        }} />
        {/* sun + anamorphic streak */}
        <div style={{position: 'absolute', left: 540 - 130, top: sunY - 130, width: 260, height: 260, borderRadius: '50%',
          background: 'radial-gradient(circle, #fffbe8 0%, #ffd98a 40%, #ff9b4a 70%, transparent 72%)',
          boxShadow: '0 0 160px 60px #ffb35a88'}} />
        <div style={{position: 'absolute', left: -200, width: 1480, top: sunY - 3, height: 6,
          background: 'linear-gradient(90deg, transparent, #9fd8ff55 30%, #fff8 50%, #9fd8ff55 70%, transparent)',
          filter: 'blur(2px)', opacity: dawn}} />
        {/* parallax dunes */}
        <svg viewBox="0 0 1080 1920" overflow="visible" style={{position: 'absolute', inset: 0}}>
          <defs>{DUNES.map(({top, bot}, i) => (
            <linearGradient key={i} id={`g${i}`} x1="0" y1="0" x2="0.15" y2="1">
              <stop offset="0" stopColor={top} /><stop offset="0.45" stopColor={bot} />
            </linearGradient>))}
          </defs>
          {DUNES.map(({d, z}, i) => (
            <path key={i} d={d} fill={`url(#g${i})`}
              transform={`translate(${-frame * z * 0.9} ${-ease * z * 40}) scale(${1 + ease * z * 0.06})`}
              style={{transformOrigin: '540px 1920px', filter: i === 0 ? 'blur(2px)' : undefined}} />
          ))}
        </svg>
        {/* dust */}
        {new Array(110).fill(0).map((_, i) => {
          const depth = 0.3 + random(`d${i}`) * 1.2;
          const x = (random(`x${i}`) * 1300 - frame * depth * 1.6 + 1300) % 1300 - 110;
          const y = 700 + random(`y${i}`) * 1200 + Math.sin(frame / 20 + i) * 10 * depth;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: 3 * depth, height: 3 * depth,
            borderRadius: '50%', background: '#ffe2b0', opacity: 0.25 + 0.4 * random(`o${i}`),
            filter: depth > 1.1 ? 'blur(2px)' : undefined}} />;
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
