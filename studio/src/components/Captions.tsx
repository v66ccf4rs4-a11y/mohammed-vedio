import {CSSProperties} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {CUES, CUT, LINES} from '../timing';
import {Anim, ArabicWords} from './ArabicWords';

// Typography is decided per WORK (cues.type) in the visual identity, then adjusted per SHOT/LINE only
// with a written reason (line.typeReason). There is no automatic alternation of faces.
const FACES: Record<string, CSSProperties> = {
  ruqaa: {fontFamily: 'Ruqaa', fontWeight: 700},
  'ruqaa-ink': {fontFamily: 'Ruqaa Ink', fontWeight: 700},
  naskh: {fontFamily: 'Amiri', fontWeight: 700},
  kufi: {fontFamily: 'Reem Kufi', fontWeight: 700},
  rakkas: {fontFamily: 'Rakkas', fontWeight: 400},
  sans: {fontFamily: 'Cairo', fontWeight: 600},
};

// Where the line sits in the shot's composition (agreed with the cinematographer on the storyboard frame).
export type Place = {x?: number; y?: number; width?: number; align?: 'right' | 'center' | 'left'};
type Type = {face?: string; size?: number; color?: string; anim?: Anim; place?: Place; shadow?: string; lineHeight?: number};

const WORK: Type = {face: 'naskh', size: 96, color: '#f2efe9', anim: 'words', lineHeight: 1.6,
  place: {y: 0.24, width: 0.84, align: 'center'}, ...((CUES as {type?: Type}).type ?? {})};

export const Captions = () => {
  const frame = useCurrentFrame();
  const credit = (CUES as {credit?: {ar: string; en: string; start: number}}).credit;
  return (
    <>
      {LINES.map((l, i) => {
        const t: Type = {...WORK, ...((l as {type?: Type}).type ?? {})};
        const p: Place = {...WORK.place, ...t.place};
        const next = LINES[i + 1]?.start ?? Infinity;
        // leaves before the next line and before the cut (never rides over the next shot)
        // with a shot list, a line holds through the pause and leaves just before its shot's cut (l.out);
        // otherwise it leaves 20 frames after its last word. Never rides over the next line or the cut.
        const out = (l as {out?: number}).out;
        const hold = Math.min(next - 8, out ?? l.end + 20, l.start < CUT ? CUT - 12 : Infinity);
        if (frame < l.start - 2 || frame > hold + 12) return null;
        const w = (p.width ?? 0.84) * 100;
        return (
          <AbsoluteFill key={i}>
            <div style={{position: 'absolute', top: `${(p.y ?? 0.24) * 100}%`, width: `${w}%`,
              right: p.align === 'right' ? `${(p.x ?? 0.08) * 100}%` : undefined,
              left: p.align === 'left' ? `${(p.x ?? 0.08) * 100}%` : p.align === 'center' || !p.align ? `${(100 - w) / 2}%` : undefined}}>
              <ArabicWords words={l.words} anim={t.anim} hold={hold} shadow={t.shadow}
                style={{...FACES[t.face ?? 'naskh'], fontSize: t.size, color: t.color, lineHeight: t.lineHeight,
                  justifyContent: p.align === 'right' ? 'flex-start' : p.align === 'left' ? 'flex-end' : 'center'}} />
            </div>
          </AbsoluteFill>
        );
      })}
      {credit && <Credit {...credit} frame={frame} />}
    </>
  );
};

const Credit = ({ar, en, start, frame}: {ar: string; en: string; start: number; frame: number}) => {
  const o = interpolate(frame, [start, start + 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 170, opacity: o}}>
      <div dir="rtl" style={{fontFamily: 'Cairo', fontWeight: 600, fontSize: 44, color: '#f2efe9'}}>{ar}</div>
      <div style={{fontFamily: 'Cairo', fontWeight: 600, fontSize: 26, color: '#c8c4bc', marginTop: 8, letterSpacing: '0.4em'}}>{en}</div>
    </AbsoluteFill>
  );
};
