import {CSSProperties} from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {CUES, CUT, LINES} from '../timing';
import {ArabicWords} from './ArabicWords';

// Type styles. Ruqaa carries the emotional lines; Naskh (Amiri) the narrative ones.
// Ruqaa has no kashida: stretch words only in Naskh.
const STYLES: Record<string, {style: CSSProperties; glow: string}> = {
  'ruqaa': {style: {fontFamily: 'Ruqaa', fontWeight: 700, fontSize: 150, color: '#fff3e0', lineHeight: 1.7}, glow: '#ffb766'},
  'ruqaa-gold': {style: {fontFamily: 'Ruqaa', fontWeight: 700, fontSize: 150, color: '#f6d293', lineHeight: 1.7}, glow: '#ffbf5a'},
  'naskh': {style: {fontFamily: 'Amiri', fontWeight: 700, fontSize: 104, color: '#ffe2bd', lineHeight: 1.6}, glow: '#ffb766'},
  'kufi': {style: {fontFamily: 'Reem Kufi', fontWeight: 700, fontSize: 120, color: '#fff3e0'}, glow: '#ffb766'},
};

// One line on screen at a time; each holds until the next starts (or 20 frames past its last word).
export const Captions = () => {
  const frame = useCurrentFrame();
  return (
    <>
      {LINES.map((l, i) => {
        const next = LINES[i + 1]?.start ?? Infinity;
        // a line spoken before the cut must be gone by the cut (never ride over the next scene)
        const hold = Math.min(next - 8, l.end + 20, l.start < CUT ? CUT - 12 : Infinity);
        if (frame < l.start - 2 || frame > hold + 12) return null;
        const s = STYLES[l.style ?? (i % 2 ? 'naskh' : 'ruqaa')] ?? STYLES.ruqaa;
        const top = l.start >= CUT; // after the cut the subject sits mid-frame: move text low
        return (
          <AbsoluteFill key={i} style={{justifyContent: top ? 'flex-end' : 'flex-start', alignItems: 'center',
            padding: top ? '0 70px 420px' : '430px 70px 0'}}>
            <ArabicWords words={l.words} style={s.style} glow={s.glow} hold={hold} />
          </AbsoluteFill>
        );
      })}
      {CUES.credit && <Credit {...CUES.credit} frame={frame} />}
    </>
  );
};

const Credit = ({ar, en, start, frame}: {ar: string; en: string; start: number; frame: number}) => {
  const o = interpolate(frame, [start, start + 20], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 170, opacity: o}}>
      <div dir="rtl" style={{fontFamily: 'Cairo', fontWeight: 600, fontSize: 44, color: '#f5e6cc', textShadow: '0 2px 20px #000'}}>{ar}</div>
      <div style={{fontFamily: 'Cairo', fontWeight: 600, fontSize: 26, color: '#c9b48f', marginTop: 8, letterSpacing: '0.4em'}}>{en}</div>
    </AbsoluteFill>
  );
};
