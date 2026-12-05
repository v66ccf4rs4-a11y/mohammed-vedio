/**
 * Meaning-driven environments. The director picks one from the lyric's imagery (night, moon, sea, rain,
 * fire, light, desert, heritage ...), never at random. All are procedural and depth-layered for parallax;
 * soft shapes use gradients instead of blur filters so 4K renders stay fast.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {layerTransform, depthBlur, type Cam} from './camera';
import type {Mods} from './reactive';
import {rand} from '../engine/ease';

export type Palette = {bg0: string; bg1: string; accent: string; glow: string; text: string; mist: string};
export type BackdropProps = {t: number; p: number; cam: Cam; mods: Mods; pal: Palette; seed: number; energy: number};
/** light: where the scene's key light sits (fractions of the frame); text is rim-lit from there. */
type Backdrop = {id: string; name: string; themes: string[]; light: [number, number]; Component: React.FC<BackdropProps>};

const W = 1080;
const H = 1920;

const Layer: React.FC<{cam: Cam; depth: number; children: React.ReactNode; style?: React.CSSProperties}> = ({cam, depth, children, style}) => {
  const b = depthBlur(cam, depth);
  return (
    <AbsoluteFill style={{transform: layerTransform(cam, depth), filter: b > 0.3 ? `blur(${b}px)` : undefined, ...style}}>{children}</AbsoluteFill>
  );
};

const Sky: React.FC<{pal: Palette; glowY?: number; glowSize?: number}> = ({pal, glowY = 70, glowSize = 70}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse ${glowSize}% 45% at 50% ${glowY}%, ${pal.glow}55, transparent 70%), linear-gradient(180deg, ${pal.bg0} 0%, ${pal.bg1} 100%)`}} />
);

const Stars: React.FC<{t: number; n: number; seed: number; sparkle: number; color?: string}> = ({t, n, seed, sparkle, color = '#fff'}) => (
  <svg width={W * 1.3} height={H * 1.3} style={{position: 'absolute', left: -W * 0.15, top: -H * 0.15}}>
    {Array.from({length: n}, (_, i) => {
      const r = 0.6 + rand(i * 3 + seed) ** 3 * 2.6;
      const tw = 0.55 + 0.45 * Math.sin(t * (1 + rand(i + 9) * 2.5) + i) * (0.6 + sparkle * 0.8);
      return <circle key={i} cx={rand(i * 7 + seed) * W * 1.3} cy={rand(i * 13 + seed) * H * 0.95} r={r} fill={color} opacity={Math.max(0.05, tw) * (0.4 + r / 4)} />;
    })}
  </svg>
);

const hills = (y0: number, amp: number, ph: number) => {
  let d = `M -300 ${H + 50} L -300 ${y0}`;
  for (let x = -300; x <= W + 300; x += 24) d += ` L ${x} ${y0 - amp * (0.6 * Math.sin(x / 260 + ph) + 0.4 * Math.sin(x / 97 + ph * 3))}`;
  return d + ` L ${W + 300} ${H + 50} Z`;
};

const NightSky: React.FC<BackdropProps> = ({t, cam, mods, pal, seed}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={95} /></Layer>
    <Layer cam={cam} depth={0.18}>
      {/* milky way: a tilted band of diffuse light with a darker dust lane */}
      <div style={{position: 'absolute', left: -500, top: 380, width: 2100, height: 520, rotate: '-28deg', borderRadius: '50%', background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${pal.glow}2e, ${pal.accent}14 45%, transparent 72%)`}} />
      <div style={{position: 'absolute', left: -500, top: 560, width: 2100, height: 120, rotate: '-28deg', borderRadius: '50%', background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${pal.bg0}88, transparent 70%)`}} />
      <Stars t={t} n={420} seed={seed + 50} sparkle={mods.sparkle * 0.5} color={pal.glow} />
    </Layer>
    <Layer cam={cam} depth={0.25}><Stars t={t} n={200} seed={seed} sparkle={mods.sparkle} /></Layer>
    <Layer cam={cam} depth={0.55}>
      <svg width={W} height={H} style={{position: 'absolute', overflow: 'visible'}}>
        <path d={hills(1640, 70, seed)} fill={pal.bg1} opacity={0.9} />
        <path d={hills(1760, 50, seed + 2)} fill={pal.bg0} />
      </svg>
    </Layer>
    <Layer cam={cam} depth={0.45}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 120% 22% at 50% 100%, ${pal.mist}55, transparent 70%)`}} />
    </Layer>
  </>
);

const Moon: React.FC<BackdropProps> = (props) => {
  const {t, cam, pal} = props;
  const cloud = (i: number) => {
    const x = ((t * (10 + i * 6) + i * 400) % (W + 900)) - 450;
    return <div key={i} style={{position: 'absolute', left: x, top: 330 + i * 120, width: 700, height: 160, borderRadius: '50%', background: `radial-gradient(ellipse at 50% 35%, ${pal.glow}30, ${pal.mist}${i === 1 ? '66' : '44'} 30%, transparent 68%)`}} />;
  };
  return (
    <>
      <NightSky {...props} />
      <Layer cam={cam} depth={0.3}>
        <div style={{position: 'absolute', left: W / 2 - 700, top: -80, width: 1400, height: 1400, borderRadius: '50%', background: `radial-gradient(circle, ${pal.glow}55 0%, ${pal.glow}22 18%, ${pal.glow}0a 38%, transparent 62%)`}} />
        <div style={{position: 'absolute', left: W / 2 - 170, top: 450, width: 340, height: 340, borderRadius: '50%', background: `radial-gradient(circle at 38% 35%, #fffdf2 0%, #f1ecd8 45%, #cfc6ab 80%, #b9b095 100%)`, boxShadow: `0 0 80px 10px ${pal.glow}88`}}>
          {[[0.32, 0.4, 70], [0.6, 0.32, 46], [0.55, 0.66, 60], [0.28, 0.72, 34], [0.72, 0.55, 28]].map(([x, y, r], i) => (
            <div key={i} style={{position: 'absolute', left: x * 340 - r, top: y * 340 - r, width: r * 2, height: r * 1.7, borderRadius: '50%', background: 'radial-gradient(ellipse, #a89f8a55, transparent 70%)'}} />
          ))}
        </div>
      </Layer>
      <Layer cam={cam} depth={0.5}>{[0, 1, 2].map(cloud)}</Layer>
    </>
  );
};

const wavePath = (t: number, y0: number, amp: number, len: number, speed: number, ph: number) => {
  let d = `M -200 ${H + 50} L -200 ${y0}`;
  for (let x = -200; x <= W + 200; x += 20) d += ` L ${x} ${y0 + amp * Math.sin((x / len) * Math.PI * 2 + t * speed + ph) + amp * 0.35 * Math.sin((x / (len * 0.43)) * Math.PI * 2 - t * speed * 1.3)}`;
  return d + ` L ${W + 200} ${H + 50} Z`;
};

const Sea: React.FC<BackdropProps> = ({t, cam, mods, pal, seed}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={58} glowSize={90} /></Layer>
    <Layer cam={cam} depth={0.2}><Stars t={t} n={90} seed={seed} sparkle={mods.sparkle} /></Layer>
    <Layer cam={cam} depth={0.3}>
      <div style={{position: 'absolute', left: W / 2 - 90, top: 1010, width: 180, height: 180, borderRadius: '50%', background: `radial-gradient(circle, #fff6e0, ${pal.glow} 60%, transparent 72%)`}} />
    </Layer>
    {[0, 1, 2, 3].map((i) => (
      <Layer key={i} cam={cam} depth={0.4 + i * 0.25}>
        <svg width={W} height={H} style={{position: 'absolute', overflow: 'visible'}}>
          <path d={wavePath(t, 1120 + i * 150, 14 + i * 10, 520 - i * 60, 0.6 + i * 0.25, i * 1.7 + seed)} fill={i === 3 ? pal.bg0 : pal.bg1} opacity={0.35 + i * 0.12} />
          <path d={wavePath(t, 1120 + i * 150, 14 + i * 10, 520 - i * 60, 0.6 + i * 0.25, i * 1.7 + seed)} fill="none" stroke={pal.glow} strokeOpacity={0.25 - i * 0.04} strokeWidth={2} />
        </svg>
      </Layer>
    ))}
    <Layer cam={cam} depth={0.9}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 120}, (_, i) => {
          const y = 1125 + (i / 120) ** 1.6 * 800;
          const spread = 20 + (y - 1120) * 0.35;
          const x = W / 2 + (rand(i * 7 + seed) - 0.5) * spread * 2;
          const on = Math.max(0, Math.sin(t * (3 + rand(i) * 4) + i * 1.7));
          return <rect key={i} x={x} y={y} width={8 + (y - 1120) * 0.06} height={1.5 + (y - 1120) * 0.004} rx={1} fill="#fff6e0" opacity={on * 0.85} />;
        })}
      </svg>
    </Layer>
  </>
);

const Rain: React.FC<BackdropProps> = ({t, cam, pal, seed, energy}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={40} /></Layer>
    <Layer cam={cam} depth={0.2}>
      {Array.from({length: 22}, (_, i) => {
        const r = 40 + rand(i + seed) * 110;
        return <div key={i} style={{position: 'absolute', left: rand(i * 3 + seed) * W - r, top: 250 + rand(i * 5 + seed) * 1300 - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, ${i % 3 ? pal.glow : pal.accent}${i % 2 ? '55' : '33'}, transparent 70%)`, opacity: 0.6 + 0.4 * Math.sin(t * 0.8 + i)}} />;
      })}
    </Layer>
    <Layer cam={cam} depth={0.8}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 140}, (_, i) => {
          const sp = 1500 + rand(i * 7) * 900;
          const y = ((t * sp + rand(i * 11 + seed) * H * 2) % (H + 300)) - 150;
          const x = rand(i * 3 + seed) * W + (y / H) * 60;
          const len = 40 + rand(i) * 70;
          return <line key={i} x1={x} y1={y} x2={x - 8} y2={y + len} stroke="#cfe3ff" strokeOpacity={0.12 + 0.18 * rand(i * 5) * (0.6 + energy)} strokeWidth={1 + rand(i * 9) * 1.4} />;
        })}
      </svg>
    </Layer>
    <Layer cam={cam} depth={1.1}>
      {Array.from({length: 26}, (_, i) => {
        const slide = Math.max(0, (t * 0.07 * (0.5 + rand(i))) % 1.3 - 0.3) * 500;
        const r = 4 + rand(i * 17 + seed) * 10;
        return <div key={i} style={{position: 'absolute', left: rand(i * 19 + seed) * W, top: rand(i * 23 + seed) * H + slide, width: r * 1.6, height: r * 2, borderRadius: '50% 50% 50% 50% / 60% 60% 40% 40%', background: 'radial-gradient(circle at 35% 30%, #ffffffcc, #a9c6ff22 60%, transparent)', opacity: 0.7}} />;
      })}
    </Layer>
  </>
);

const Embers: React.FC<BackdropProps> = ({t, cam, pal, seed, mods}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={105} glowSize={110} /></Layer>
    <Layer cam={cam} depth={0.35}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fl = 0.75 + 0.25 * Math.sin(t * (5 + i * 1.7) + i) * Math.sin(t * (2.3 + i) + i * 2);
        return <AbsoluteFill key={i} style={{background: `radial-gradient(ellipse ${40 + i * 14}% ${16 + i * 7 + 4 * fl}% at ${20 + i * 15 + 4 * Math.sin(t + i)}% 102%, #ffe0a0${i === 2 ? 'dd' : '88'}, ${pal.accent}aa 25%, ${pal.accent}33 55%, transparent 78%)`, opacity: fl * (0.8 + 0.35 * mods.burst), mixBlendMode: 'screen'}} />;
      })}
      <AbsoluteFill style={{background: `radial-gradient(ellipse 120% 60% at 50% 110%, ${pal.accent}55, transparent 70%)`}} />
    </Layer>
    <Layer cam={cam} depth={0.7}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 130}, (_, i) => {
          const life = 3 + rand(i * 7 + seed) * 4;
          const age = (t + rand(i * 3) * life) % life;
          const y = H + 40 - (age / life) * (H + 200) * (0.6 + rand(i) * 0.6);
          const x = rand(i * 5 + seed) * W + Math.sin(age * 2 + i) * 40;
          const r = 2 + rand(i * 11) * 5 + mods.burst * 3;
          const a = Math.sin((age / life) * Math.PI);
          return (
            <g key={i} opacity={a}>
              <circle cx={x} cy={y} r={r * 4} fill={pal.accent} opacity={0.12} />
              <circle cx={x} cy={y} r={r} fill={i % 4 ? '#ffb347' : '#fff0c8'} />
            </g>
          );
        })}
      </svg>
    </Layer>
  </>
);

const Rays: React.FC<BackdropProps> = ({t, cam, pal, seed, mods}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={-5} glowSize={90} /></Layer>
    <Layer cam={cam} depth={0.3}>
      {[[7, 3, '2a', 0.2], [13, 5, '22', -0.13], [23, 8, '1a', 0.07]].map(([period, width, alpha, speed], i) => (
        <AbsoluteFill key={i} style={{
          background: `repeating-conic-gradient(from ${150 + i * 11 + 6 * Math.sin(t * (speed as number))}deg at 62% -8%, ${pal.glow}00 0deg, ${pal.glow}${alpha} ${(width as number) / 2}deg, ${pal.glow}00 ${width}deg, ${pal.glow}00 ${period}deg)`,
          maskImage: 'radial-gradient(ellipse 120% 90% at 62% -8%, #000 10%, #0006 50%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 120% 90% at 62% -8%, #000 10%, #0006 50%, transparent 80%)',
          mixBlendMode: 'screen',
          opacity: 0.8 + 0.3 * mods.bloom,
        }} />
      ))}
      <div style={{position: 'absolute', left: 0.62 * W - 500, top: -650, width: 1000, height: 1000, borderRadius: '50%', background: `radial-gradient(circle, #fffbe8 0%, ${pal.glow}aa 12%, ${pal.glow}33 35%, transparent 65%)`}} />
    </Layer>
    <Layer cam={cam} depth={0.6}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 70}, (_, i) => {
          const x = (rand(i * 3 + seed) * W + Math.sin(t * 0.3 + i) * 30) % W;
          const y = (rand(i * 7 + seed) * H + t * 12 * (0.5 + rand(i))) % H;
          const inBeam = Math.max(0, 1 - y / 1400);
          return <circle key={i} cx={x} cy={y} r={1 + rand(i * 13) * 2.4} fill="#fff8e6" opacity={(0.2 + 0.6 * inBeam) * (0.5 + 0.5 * Math.sin(t * 2 + i))} />;
        })}
      </svg>
    </Layer>
  </>
);

const Bokeh: React.FC<BackdropProps> = ({t, cam, pal, seed, mods}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={55} /></Layer>
    {[0.25, 0.55].map((d, layer) => (
      <Layer key={d} cam={cam} depth={d}>
        {Array.from({length: 18}, (_, i) => {
          const k = i + layer * 50;
          const r = (layer ? 70 : 40) + rand(k + seed) * 90;
          const x = rand(k * 3 + seed) * W + 40 * Math.sin(t * 0.25 + k);
          const y = rand(k * 5 + seed) * H + 30 * Math.cos(t * 0.2 + k);
          const c = [pal.accent, pal.glow, '#ffffff'][k % 3];
          return <div key={i} style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, ${c}${layer ? '30' : '48'} 0%, ${c}22 55%, transparent 70%)`, boxShadow: `inset 0 0 ${r * 0.25}px ${c}44`, opacity: 0.7 + 0.3 * mods.sparkle}} />;
        })}
      </Layer>
    ))}
  </>
);

const Fog: React.FC<BackdropProps> = ({t, cam, pal, seed}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={45} /></Layer>
    {[0.3, 0.6, 0.9].map((d, i) => (
      <Layer key={d} cam={cam} depth={d}>
        {Array.from({length: 5}, (_, j) => {
          const k = i * 10 + j;
          const x = ((t * (8 + i * 10) * (k % 2 ? 1 : -1) + rand(k + seed) * 2000) % 2200) - 600;
          return <div key={j} style={{position: 'absolute', left: x, top: 200 + rand(k * 3 + seed) * 1500, width: 1100, height: 380, borderRadius: '50%', background: `radial-gradient(ellipse, ${pal.mist}${i === 2 ? '30' : '44'}, transparent 68%)`}} />;
        })}
      </Layer>
    ))}
  </>
);

const dunePath = (y0: number, amp: number, ph: number) => {
  let d = `M -300 ${H + 100} L -300 ${y0}`;
  for (let x = -300; x <= W + 300; x += 30) d += ` L ${x} ${y0 - amp * Math.sin((x / 900) * Math.PI + ph) - amp * 0.3 * Math.sin((x / 340) * Math.PI + ph * 2)}`;
  return d + ` L ${W + 300} ${H + 100} Z`;
};

const Dunes: React.FC<BackdropProps> = ({t, cam, pal, seed}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={60} glowSize={80} /></Layer>
    <Layer cam={cam} depth={0.2}>
      <div style={{position: 'absolute', left: W / 2 - 150 + 40 * Math.sin(seed), top: 900, width: 300, height: 300, borderRadius: '50%', background: `radial-gradient(circle, #fff2d0, ${pal.glow} 55%, transparent 71%)`}} />
    </Layer>
    {[0, 1, 2, 3].map((i) => (
      <Layer key={i} cam={cam} depth={0.35 + i * 0.25}>
        <svg width={W} height={H} style={{position: 'absolute', overflow: 'visible'}}>
          <defs>
            <linearGradient id={`dune${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor={pal.accent} stopOpacity={0.9 - i * 0.12} />
              <stop offset="1" stopColor={pal.bg0} />
            </linearGradient>
          </defs>
          <path d={dunePath(1150 + i * 170, 60 + i * 25, i * 1.3 + seed)} fill={`url(#dune${i})`} />
        </svg>
      </Layer>
    ))}
    <Layer cam={cam} depth={0.5}>
      <AbsoluteFill style={{background: `linear-gradient(180deg, transparent 52%, ${pal.glow}22 60%, transparent 68%)`, opacity: 0.6 + 0.4 * Math.sin(t * 2.3)}} />
    </Layer>
  </>
);

/** Girih-style 8-point star lattice, drawn on and slowly turning: heritage, pride, luxury. */
const Geometry: React.FC<BackdropProps> = ({t, p, cam, pal, mods}) => {
  const cell = 270;
  const starPts = (cx: number, cy: number, r: number) =>
    Array.from({length: 16}, (_, i) => {
      const a = (Math.PI * 2 * i) / 16;
      const rr = i % 2 ? r * 0.72 : r;
      return `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
    }).join(' ');
  const draw = Math.min(1, p * 1.8 + 0.15);
  return (
    <>
      <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={50} glowSize={80} /></Layer>
      <Layer cam={cam} depth={0.35} style={{rotate: `${t * 1.5}deg`, scale: '1.5'}}>
        <svg width={W} height={H} style={{position: 'absolute', overflow: 'visible'}}>
          {Array.from({length: 7}, (_, ix) =>
            Array.from({length: 10}, (_, iy) => (
              <polygon key={`${ix}-${iy}`} points={starPts(ix * cell - cell + (iy % 2) * cell * 0.5, iy * cell * 0.85 - cell, cell * 0.42)} fill="none" stroke={pal.glow}
                strokeOpacity={0.14 + 0.1 * mods.bloom} strokeWidth={1.4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
            )),
          )}
        </svg>
      </Layer>
      <Layer cam={cam} depth={0.5}>
        <AbsoluteFill style={{background: `radial-gradient(ellipse 60% 40% at 50% 48%, ${pal.glow}2a, transparent 70%)`}} />
      </Layer>
    </>
  );
};

const Horizon: React.FC<BackdropProps> = ({t, cam, pal, seed, mods}) => {
  const vy = 1000;
  return (
    <>
      <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={52} glowSize={100} /></Layer>
      <Layer cam={cam} depth={0.15}><Stars t={t} n={80} seed={seed} sparkle={mods.sparkle} /></Layer>
      <Layer cam={cam} depth={0.6}>
        <svg width={W} height={H} style={{position: 'absolute'}}>
          {Array.from({length: 19}, (_, i) => {
            const x = -1600 + i * ((W + 3200) / 18);
            return <line key={i} x1={W / 2} y1={vy} x2={x} y2={H} stroke={pal.glow} strokeOpacity={0.18} strokeWidth={1.2} />;
          })}
          {Array.from({length: 14}, (_, i) => {
            const z = ((i + (t * 0.35) % 1) / 14) ** 2.2;
            const y = vy + (H - vy) * z;
            return <line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke={pal.glow} strokeOpacity={0.05 + 0.25 * z} strokeWidth={1 + z * 1.5} />;
          })}
          <rect x={0} y={vy - 2} width={W} height={4} fill={pal.glow} opacity={0.8} />
        </svg>
        <AbsoluteFill style={{background: `radial-gradient(ellipse 80% 9% at 50% ${vy / 19.2}%, ${pal.glow}aa, transparent 70%)`}} />
      </Layer>
    </>
  );
};

const VoiceRings: React.FC<BackdropProps> = ({t, cam, pal, mods}) => (
  <>
    <Layer cam={cam} depth={0.1}><Sky pal={pal} glowY={48} /></Layer>
    <Layer cam={cam} depth={0.4}>
      <svg width={W} height={H} style={{position: 'absolute'}}>
        {Array.from({length: 9}, (_, i) => {
          const k = ((t * 0.35 + i / 9) % 1);
          return <circle key={i} cx={W / 2} cy={H * 0.47} r={60 + k * 900} fill="none" stroke={pal.glow} strokeOpacity={(1 - k) * (0.18 + 0.35 * mods.textGlow)} strokeWidth={1.5 + (1 - k) * 2} />;
        })}
      </svg>
    </Layer>
  </>
);

const Void: React.FC<BackdropProps> = ({t, cam, pal, mods}) => (
  <>
    <Layer cam={cam} depth={0.1}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 45% at ${50 + 6 * Math.sin(t * 0.2)}% 46%, ${pal.bg1}, ${pal.bg0} 75%)`}} />
    </Layer>
    <Layer cam={cam} depth={0.3}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 45% 18% at 50% 47%, ${pal.glow}${Math.round(24 + 40 * mods.bloom).toString(16).padStart(2, '0')}, transparent 70%)`}} />
    </Layer>
  </>
);

export const BACKDROPS: Backdrop[] = [
  {id: 'night-sky', light: [0.5, 1.0], name: 'Night sky', themes: ['night', 'time', 'longing'], Component: NightSky},
  {id: 'moon', light: [0.5, 0.32], name: 'Moonrise', themes: ['moon', 'night', 'beauty'], Component: Moon},
  {id: 'sea', light: [0.5, 0.57], name: 'Night sea', themes: ['sea', 'distance', 'calm'], Component: Sea},
  {id: 'rain', light: [0.5, 0.3], name: 'Rain on glass', themes: ['rain', 'sorrow', 'memory'], Component: Rain},
  {id: 'embers', light: [0.5, 1.05], name: 'Embers', themes: ['fire', 'longing', 'passion'], Component: Embers},
  {id: 'rays', light: [0.62, -0.05], name: 'Light rays', themes: ['light', 'joy', 'sky', 'hope'], Component: Rays},
  {id: 'bokeh', light: [0.5, 0.5], name: 'Warm bokeh', themes: ['love', 'beauty', 'joy'], Component: Bokeh},
  {id: 'fog', light: [0.5, 0.4], name: 'Drifting fog', themes: ['memory', 'sorrow', 'time', 'dream'], Component: Fog},
  {id: 'dunes', light: [0.5, 0.55], name: 'Desert dunes', themes: ['desert', 'pride', 'distance'], Component: Dunes},
  {id: 'geometry', light: [0.5, 0.45], name: 'Eight-point lattice', themes: ['pride', 'heritage', 'luxury'], Component: Geometry},
  {id: 'horizon', light: [0.5, 0.52], name: 'Road to the horizon', themes: ['distance', 'time', 'sky'], Component: Horizon},
  {id: 'voice-rings', light: [0.5, 0.47], name: 'Voice rings', themes: ['voice'], Component: VoiceRings},
  {id: 'void', light: [0.5, 0.4], name: 'Luxury void', themes: [], Component: Void},
];

export const backdrop = (id: string) => {
  const b = BACKDROPS.find((x) => x.id === id);
  if (!b) throw new Error(`unknown backdrop ${id}`);
  return b;
};
