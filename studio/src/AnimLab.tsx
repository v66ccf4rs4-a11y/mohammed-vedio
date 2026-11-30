import './fonts';
import {AbsoluteFill} from 'remotion';
import {Anim, ArabicWords} from './components/ArabicWords';

// QA stills for the per-line animation modes (no video): one hemistich per mode, all starting at frame 0.
const VERSE = 'أَعَزُّ مَكانٍ في الدُّنَى سَرجُ سابِحٍ'.split(' ').map((w, i) => ({w, f: i * 6}));
const MODES: Anim[] = ['words', 'line-fade', 'line-reveal', 'rise', 'cut'];
export const AnimLab = () => (
  <AbsoluteFill style={{background: '#111417', padding: 50, gap: 34}}>
    {MODES.map((m) => (
      <div key={m}>
        <div style={{fontFamily: 'Cairo', fontSize: 24, color: '#8d96a0'}}>{m}</div>
        <ArabicWords words={VERSE} anim={m} style={{fontFamily: 'Amiri', fontWeight: 700, fontSize: 76, color: '#eef1f4', justifyContent: 'flex-start'}} />
      </div>
    ))}
  </AbsoluteFill>
);
