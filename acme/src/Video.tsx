import React, {useMemo} from 'react';
import {AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {Analysis} from './engine/types';
import {curve, pulse, sectionAt, strongOnsets} from './engine/audio';
import {loadAllFonts} from './engine/fonts';
import type {Plan, ShotPlan} from './director/director';
import {SAFE, type LineLayout} from './director/layout';
import {cameraMove, layerTransform, NEUTRAL, type Cam} from './library/camera';
import {computeMods, type Mods} from './library/reactive';
import {transition, type LayerFx} from './library/transitions';
import {backdrop} from './library/backdrops';
import {grade as getGrade} from './library/grades';
import {textStyle, type WordCtx} from './library/text';
import {Word, sampleLook} from './components/Word';
import {GradeFilter, Grain, Halation, TransitionOverlay, Vignette} from './components/Grade';
import {Particles3D} from './components/Particles3D';
import {clamp01, smoothstep} from './engine/ease';

loadAllFonts();

export type AcmeProps = {
  project: string;
  profile: Plan['profile'];
  fps?: number;
  particles: boolean;
  showSafe: boolean;
  audio: boolean;
  analysis?: Analysis;
  plan?: Plan;
  layouts?: (LineLayout | null)[];
};

const W = 1080;
const H = 1920;

const TextLayer: React.FC<{a: Analysis; plan: Plan; shot: ShotPlan; layouts: (LineLayout | null)[]; t: number; fps: number; mods: Mods; cam: Cam}> = ({a, plan, shot, layouts, t, fps, mods, cam}) => {
  const dt = 0.5 / fps; // half-open shutter: 180 degrees
  const climax = sectionAt(a, t).kind === 'climax'; // graphic music meters only where the music earns them
  return (
    <AbsoluteFill style={{transform: layerTransform(cam, 0.5)}}>
      {shot.lines.map((lp) => {
        const line = a.lines[lp.index];
        const lay = layouts[lp.index];
        if (!lay) return null;
        const firstEnter = line.words[0].start - 0.6;
        if (t < firstEnter || t > lp.exitAt + lp.exitDur + 0.05) return null;
        const seq = lay.kind === 'sequential';
        return (
          <React.Fragment key={lp.index}>
            {mods.ring && climax ? <SpectrumRing values={mods.ring} cy={lay.words[line.hero]?.y ?? 900} color={shot.palette.glow} /> : null}
            {line.words.map((w, i) => {
              const isHero = i === line.hero;
              const style = textStyle(isHero ? lp.heroStyle : lp.style);
              const lead = Math.min(0.3, style.enter * 0.35);
              const enter = w.start - lead;
              const nextW = line.words[i + 1];
              // sequential: one word owns the frame; it must be gone before the next one arrives
              const nextEnter = nextW ? nextW.start - Math.min(0.3, textStyle(i + 1 === line.hero ? lp.heroStyle : lp.style).enter * 0.35) : 0;
              const timing = seq && nextW ? {enter, exitAt: Math.max(enter + 0.08, nextEnter - 0.1), exitDur: 0.1} : {enter, exitAt: lp.exitAt, exitDur: lp.exitDur};
              const ctx: WordCtx = {
                t, start: w.start, end: w.end, index: i, count: line.words.length, weight: w.weight, hero: isHero, fontSize: lay.words[i].size,
                singing: smoothstep(w.start - 0.05, w.start + 0.05, t) * (1 - smoothstep(w.end, w.end + 0.25, t)),
                vocal: curve(a, 'vocal', t), intensity: lp.intensity, seed: lp.index * 31 + i * 7, accent: shot.palette.accent, color: shot.palette.text,
              };
              const look = sampleLook(style, ctx, timing, t);
              if (!look) return null;
              const prev = sampleLook(style, ctx, timing, t - dt);
              return (
                <Word
                  key={i}
                  text={w.text}
                  kashidaSlots={w.kashida}
                  box={lay.words[i]}
                  look={look}
                  prev={prev}
                  color={shot.palette.text}
                  accent={shot.palette.accent}
                  glowColor={shot.palette.glow}
                  active={plan.activeWord * ctx.singing + 0.5 * mods.textGlow * ctx.singing}
                  dim={plan.activeWord * smoothstep(w.end, w.end + 0.4, t)}
                  light={[backdrop(shot.backdrop).light[0] * W, backdrop(shot.backdrop).light[1] * H]}
                />
              );
            })}
            {mods.wave && climax ? <VocalWave values={mods.wave} y={Math.max(...lay.words.map((b) => b.y + b.size * 0.75))} color={shot.palette.accent} /> : null}
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

const SpectrumRing: React.FC<{values: number[]; cy: number; color: string}> = ({values, cy, color}) => {
  const bars = 72;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: 0.55}}>
      {Array.from({length: bars}, (_, i) => {
        const v = values[Math.floor(((i < bars / 2 ? i : bars - 1 - i) / (bars / 2)) * values.length)] ?? 0;
        const ang = (i / bars) * Math.PI * 2 - Math.PI / 2;
        const r0 = 330;
        const r1 = r0 + 18 + v * 120;
        return <line key={i} x1={540 + r0 * Math.cos(ang)} y1={cy + r0 * Math.sin(ang)} x2={540 + r1 * Math.cos(ang)} y2={cy + r1 * Math.sin(ang)} stroke={color} strokeWidth={5} strokeLinecap="round" />;
      })}
    </svg>
  );
};

const VocalWave: React.FC<{values: number[]; y: number; color: string}> = ({values, y, color}) => {
  const w = SAFE.right - SAFE.left - 160;
  const pts = values.map((v, i) => `${SAFE.right - 80 - (i / (values.length - 1)) * w},${y + 40 - v * 60 * Math.sin(i * 1.7)}`).join(' ');
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth={3} strokeOpacity={0.8} strokeLinejoin="round" />
    </svg>
  );
};

const fxStyle = (fx: LayerFx, id: string): {style: React.CSSProperties; svg: React.ReactNode} => {
  const filters: string[] = [];
  let svg: React.ReactNode = null;
  if (fx.dirBlur && (fx.dirBlur[0] > 0.5 || fx.dirBlur[1] > 0.5)) {
    svg = (
      <svg width={0} height={0} style={{position: 'absolute'}}>
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation={`${fx.dirBlur[0]} ${fx.dirBlur[1]}`} />
        </filter>
      </svg>
    );
    filters.push(`url(#${id})`);
  }
  if (fx.blur && fx.blur > 0.3) filters.push(`blur(${fx.blur}px)`);
  if (fx.brightness !== undefined && Math.abs(fx.brightness - 1) > 0.01) filters.push(`brightness(${fx.brightness})`);
  if (fx.rgbSplit && fx.rgbSplit > 0.5) filters.push(`drop-shadow(${fx.rgbSplit}px 0 0 rgba(255,0,90,0.55)) drop-shadow(${-fx.rgbSplit}px 0 0 rgba(0,230,255,0.55))`);
  return {
    svg,
    style: {
      opacity: fx.opacity,
      transform: `perspective(1600px) translate(${fx.x ?? 0}px, ${fx.y ?? 0}px) rotateY(${fx.rotateY ?? 0}deg) scale(${fx.scale ?? 1})`,
      transformOrigin: `${fx.originX ?? '50%'} 50%`,
      filter: filters.length ? filters.join(' ') : undefined,
      clipPath: fx.clip,
      WebkitMaskImage: fx.mask,
      maskImage: fx.mask,
      mixBlendMode: fx.blend === 'screen' ? 'screen' : undefined,
    },
  };
};

const ShotView: React.FC<{a: Analysis; plan: Plan; shotIndex: number; layouts: (LineLayout | null)[]; t: number; fps: number; mods: Mods; fx: LayerFx; particles: boolean}> = ({a, plan, shotIndex, layouts, t, fps, mods, fx, particles}) => {
  const shot = plan.shots[shotIndex];
  const dur = Math.max(0.1, shot.end - shot.start);
  const energy = curve(a, 'arc', t);
  const pose = cameraMove(shot.camera).pose({p: clamp01((t - shot.start) / dur), t, dur, energy, beat: pulse(a.beats, t, 0.16), intensity: plan.intensity * (0.4 + 0.6 * energy), seed: shotIndex + 1});
  const cam: Cam = {...NEUTRAL, ...pose};
  cam.zoom *= mods.sceneScale;
  cam.x += mods.shakeX;
  cam.y += mods.shakeY;
  const g = getGrade(shot.grade);
  const gid = `grade${shotIndex}`;
  const B = backdrop(shot.backdrop).Component;
  const {style, svg} = fxStyle(fx, `tfx${shotIndex}`);
  return (
    <AbsoluteFill style={style}>
      {svg}
      <GradeFilter id={gid} gradeId={shot.grade} exposure={mods.exposure} />
      <AbsoluteFill style={{filter: `url(#${gid})`, overflow: 'hidden'}}>
        <B t={t} p={clamp01((t - shot.start) / dur)} cam={cam} mods={mods} pal={shot.palette} seed={shotIndex * 13 + 3} energy={energy} />
        {particles && shot.particles ? (
          <Particles3D width={W} height={H} kind={shot.particles.kind} count={shot.particles.count} size={shot.particles.size} t={t} cam={cam} color={shot.palette.glow} color2={shot.palette.accent} burst={mods.burst} sparkle={mods.sparkle} seed={shotIndex + 5} />
        ) : null}
        <Halation color={g.halation} amount={0.4 + mods.bloom} />
        <TextLayer a={a} plan={plan} shot={shot} layouts={layouts} t={t} fps={fps} mods={mods} cam={cam} />
        <Vignette amount={g.vignette} breath={mods.breath} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const ACME: React.FC<AcmeProps> = ({project, analysis, plan, layouts, particles, showSafe, audio}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const strong = useMemo(() => (analysis ? strongOnsets(analysis, 0.55) : []), [analysis]);
  if (!analysis || !plan || !layouts) return <AbsoluteFill style={{background: '#000'}} />;
  const a = analysis;
  const t = frame / fps;
  // reactive strength follows the song: quiet sections barely move, the climax breathes with the beat
  const sec = sectionAt(a, t);
  const sk = sec.kind === 'climax' ? 1 : sec.kind === 'build' ? 0.7 : 0.45;
  const active = Object.fromEntries(Object.entries(plan.reactives).map(([k, v]) => [k, v * sk]));
  const mods = computeMods(a, t, active, strong);

  const shots = plan.shots;
  let i = shots.findIndex((s) => t >= s.start && t < s.end);
  if (i < 0) i = t < shots[0].start ? 0 : shots.length - 1;
  const cur = shots[i];
  const next = shots[i + 1];
  let layers: React.ReactNode;
  let overlay: React.ReactNode = null;
  const half = (s?: ShotPlan) => (s?.transitionIn ? s.transitionIn.dur / 2 : 0);
  const pair = next && t >= next.start - half(next) ? [i, i + 1] : i > 0 && t < cur.start + half(cur) ? [i - 1, i] : null;
  if (pair) {
    const inc = shots[pair[1]];
    const tr = transition(inc.transitionIn!.id);
    const p = clamp01((t - (inc.start - half(inc))) / inc.transitionIn!.dur);
    const fx = tr.fx(p, pair[1]);
    const outL = <ShotView key="o" a={a} plan={plan} shotIndex={pair[0]} layouts={layouts} t={t} fps={fps} mods={mods} fx={fx.out} particles={particles} />;
    const inL = <ShotView key="i" a={a} plan={plan} shotIndex={pair[1]} layouts={layouts} t={t} fps={fps} mods={mods} fx={fx.in} particles={particles} />;
    layers = tr.outOnTop ? [inL, outL] : [outL, inL];
    if (fx.overlay) overlay = <TransitionOverlay kind={fx.overlay.kind} amount={fx.overlay.amount} pos={fx.overlay.pos} color={inc.palette.glow} />;
  } else {
    layers = <ShotView a={a} plan={plan} shotIndex={i} layouts={layouts} t={t} fps={fps} mods={mods} fx={{}} particles={particles} />;
  }
  const g = getGrade(cur.grade);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {layers}
      {overlay}
      <Grain amount={g.grain} frame={frame} />
      {/* fade in from black and out at the end: the original audio is untouched */}
      <AbsoluteFill style={{background: '#000', opacity: 1 - smoothstep(0, 0.6, t) + smoothstep(a.duration - 0.5, a.duration, t), pointerEvents: 'none'}} />
      {showSafe ? (
        <AbsoluteFill style={{pointerEvents: 'none'}}>
          <div style={{position: 'absolute', left: SAFE.left, top: SAFE.top, width: SAFE.right - SAFE.left, height: SAFE.bottom - SAFE.top, outline: '3px dashed #00ff88'}} />
        </AbsoluteFill>
      ) : null}
      {audio ? <Html5Audio src={staticFile(`projects/${project}/audio.wav`)} /> : null}
    </AbsoluteFill>
  );
};
