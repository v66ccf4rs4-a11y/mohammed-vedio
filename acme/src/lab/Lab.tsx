/**
 * Capability lab: each library is exercised on its own, item after item, so it can be reviewed and
 * regression-tested independently of the director. Render e.g.:
 *   npx remotion render Lab-text out/lab-text.mp4   |  scripts/contact-sheet.sh Lab-text
 */
import React from 'react';
import {AbsoluteFill, Composition, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {TEXT_STYLES} from '../library/text';
import {TRANSITIONS} from '../library/transitions';
import {CAMERA_MOVES, NEUTRAL, type Cam} from '../library/camera';
import {GRADES} from '../library/grades';
import {BACKDROPS, backdrop} from '../library/backdrops';
import {REACTIVES, computeMods, NO_MODS} from '../library/reactive';
import {Word, sampleLook} from '../components/Word';
import {GradeFilter, Vignette, Grain} from '../components/Grade';
import {THEME_PALETTES} from '../director/palettes';
import {loadAllFonts} from '../engine/fonts';
import type {Analysis} from '../engine/types';
import {clamp01} from '../engine/ease';
import {strongOnsets} from '../engine/audio';

loadAllFonts();

type Mode = 'text' | 'transitions' | 'camera' | 'grades' | 'backdrops' | 'reactive';
type LabProps = {mode: Mode; analysis?: Analysis};
const SLOT: Record<Mode, number> = {text: 2.4, transitions: 2, camera: 2.5, grades: 1.2, backdrops: 2, reactive: 3};
const COUNT: Record<Mode, number> = {text: TEXT_STYLES.length, transitions: TRANSITIONS.length, camera: CAMERA_MOVES.length, grades: GRADES.length, backdrops: BACKDROPS.length, reactive: REACTIVES.length};

const Label: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: 'monospace', fontSize: 34, color: '#9fe', letterSpacing: 1}}>{children}</div>
);

const pal = THEME_PALETTES.night;
const Scene: React.FC<{id: string; t: number; cam?: Cam; mods?: typeof NO_MODS}> = ({id, t, cam = NEUTRAL, mods = NO_MODS}) => {
  const B = backdrop(id).Component;
  return <B t={t} p={0.6} cam={cam} mods={mods} pal={THEME_PALETTES[backdrop(id).themes[0] ?? 'neutral'] ?? pal} seed={3} energy={0.5} />;
};

const SampleWord: React.FC<{t: number; styleId?: string; cam?: Cam}> = ({t, styleId = 'rise-fade'}) => {
  const st = TEXT_STYLES.find((s) => s.id === styleId)!;
  const ctx = {t, start: 0.3, end: 1.6, index: 0, count: 1, weight: 1, hero: true, fontSize: 210, singing: t > 0.3 && t < 1.6 ? 1 : 0, vocal: 0.6, intensity: 0.7, seed: 4, accent: '#ffb347', color: '#fff6ea'};
  const tm = {enter: 0.1, exitAt: 1.9, exitDur: 0.45};
  const look = sampleLook(st, ctx, tm, t);
  if (!look) return null;
  return (
    <Word text="الشوق" kashidaSlots={[2, 3]} box={{x: 540, y: 900, size: 210, font: 'ruqaa', weight: 700, rotate: 0, minor: false}} look={look} prev={sampleLook(st, ctx, tm, t - 1 / 60)} color="#fff6ea" accent="#ffb347" glowColor="#ffcf8a" active={0} dim={0} />
  );
};

const Lab: React.FC<LabProps> = ({mode, analysis}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const T = frame / fps;
  const k = Math.min(COUNT[mode] - 1, Math.floor(T / SLOT[mode]));
  const t = T - k * SLOT[mode];
  const p = clamp01(t / SLOT[mode]);
  let body: React.ReactNode = null;
  let label = '';
  if (mode === 'text') {
    const s = TEXT_STYLES[k];
    label = `${k + 1}/30 text · ${s.id}`;
    body = (<><Scene id="void" t={T} /><SampleWord t={t} styleId={s.id} /></>);
  } else if (mode === 'transitions') {
    const tr = TRANSITIONS[k];
    label = `${k + 1}/20 transition · ${tr.id}`;
    const q = clamp01((t - (SLOT.transitions - tr.dur) / 2) / tr.dur);
    const fx = tr.fx(q, k);
    const lay = (id: string, f: typeof fx.in) => (
      <AbsoluteFill style={{opacity: f.opacity, transform: `perspective(1600px) translate(${f.x ?? 0}px, ${f.y ?? 0}px) rotateY(${f.rotateY ?? 0}deg) scale(${f.scale ?? 1})`, transformOrigin: `${f.originX ?? '50%'} 50%`, clipPath: f.clip, WebkitMaskImage: f.mask, maskImage: f.mask, filter: [f.blur ? `blur(${f.blur}px)` : '', f.brightness ? `brightness(${f.brightness})` : '', f.dirBlur ? `blur(${(f.dirBlur[0] + f.dirBlur[1]) / 3}px)` : ''].join(' ') || undefined}}>
        <Scene id={id} t={T} />
      </AbsoluteFill>
    );
    const outL = lay('moon', fx.out);
    const inL = lay('embers', fx.in);
    body = (<>{tr.outOnTop ? [inL, outL] : [outL, inL]}{fx.overlay ? <AbsoluteFill style={{background: fx.overlay.kind === 'black' ? '#000' : '#fff4dd', opacity: fx.overlay.amount * (fx.overlay.kind === 'black' ? 1 : 0.7), mixBlendMode: fx.overlay.kind === 'black' ? undefined : 'screen'}} /> : null}</>);
  } else if (mode === 'camera') {
    const m = CAMERA_MOVES[k];
    label = `${k + 1}/15 camera · ${m.id}`;
    const cam = {...NEUTRAL, ...m.pose({p, t: T, dur: SLOT.camera, energy: 0.6, beat: Math.exp(-((T * 1.4) % 1) * 5), intensity: 0.7, seed: 2})};
    body = (<><Scene id="sea" t={T} cam={cam} /><SampleWord t={1} /></>);
  } else if (mode === 'grades') {
    const g = GRADES[k];
    label = `${k + 1}/10 grade · ${g.id}`;
    body = (
      <>
        <GradeFilter id="labgrade" gradeId={g.id} exposure={0} />
        <AbsoluteFill style={{filter: 'url(#labgrade)'}}><Scene id="dunes" t={T} /><SampleWord t={1} /><Vignette amount={g.vignette} breath={0} /></AbsoluteFill>
        <Grain amount={g.grain} frame={frame} />
      </>
    );
  } else if (mode === 'backdrops') {
    const b = BACKDROPS[k];
    label = `${k + 1}/13 environment · ${b.id}`;
    body = <Scene id={b.id} t={T} cam={{...NEUTRAL, zoom: 1 + 0.05 * p}} />;
  } else if (mode === 'reactive' && analysis) {
    const r = REACTIVES[k];
    label = `${k + 1}/10 reactive · ${r.id}`;
    const ta = 18 + t; // the demo song's climax
    const m = computeMods(analysis, ta, {[r.id]: 1}, strongOnsets(analysis, 0.55));
    const cam = {...NEUTRAL, zoom: m.sceneScale, x: m.shakeX, y: m.shakeY};
    body = (
      <AbsoluteFill style={{filter: `brightness(${1 + m.exposure})`}}>
        <Scene id="horizon" t={ta} cam={cam} mods={m} />
        <AbsoluteFill style={{background: `radial-gradient(circle at 50% 47%, #ffb34755, transparent ${20 + 40 * m.bloom}%)`}} />
        <SampleWord t={1} />
        <div style={{position: 'absolute', left: 140, bottom: 300, width: 800, display: 'flex', gap: 8, alignItems: 'flex-end', height: 160}}>
          {(m.ring ?? m.wave ?? [m.textGlow, m.bloom, m.sparkle, m.burst, Math.abs(m.breath), m.exposure * 4, m.sceneScale - 1, Math.abs(m.shakeX) / 7]).map((v, i) => (
            <div key={i} style={{flex: 1, height: `${Math.min(1, Math.abs(v)) * 100}%`, background: '#9fe'}} />
          ))}
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {body}
      <Label>{label}</Label>
    </AbsoluteFill>
  );
};

const meta: CalculateMetadataFunction<LabProps> = async ({props}) => {
  await loadAllFonts();
  if (props.mode !== 'reactive') return {};
  const a = (await (await fetch(staticFile('projects/demo/analysis.json'))).json()) as Analysis;
  return {props: {...props, analysis: a}};
};

export const LabRoot: React.FC = () => (
  <>
    {(Object.keys(SLOT) as Mode[]).map((mode) => (
      <Composition key={mode} id={`Lab-${mode}`} component={Lab} width={1080} height={1920} fps={30} durationInFrames={Math.round(SLOT[mode] * COUNT[mode] * 30)} defaultProps={{mode}} calculateMetadata={meta} />
    ))}
  </>
);
