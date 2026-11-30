import './fonts';
import {AbsoluteFill} from 'remotion';
// Isolates the final-qaf dot issue: same words, no animation, in each Arabic face.
export const QafTest = () => (
  <AbsoluteFill style={{background: '#14110f', color: '#f4e7d1', padding: 40, gap: 10}}>
    {['Ruqaa', 'Ruqaa Ink', 'Amiri', 'Rakkas'].map((f) => (
      <div key={f} dir="rtl" style={{fontFamily: f, fontWeight: f === 'Rakkas' ? 400 : 700, fontSize: 110, lineHeight: 1.5}}>عمق قلب فوق ق</div>
    ))}
  </AbsoluteFill>
);
