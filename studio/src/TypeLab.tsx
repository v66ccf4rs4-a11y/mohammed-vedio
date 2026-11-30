import './fonts';
import {AbsoluteFill} from 'remotion';

// Arabic type QA sheet: joining, lam-alef, diacritics, Arabic-Indic digits, mixed LTR, and the
// letter-split anti-pattern next to the correct word-level approach.
const S = 'لا إلهَ إلا الله · بِسْمِ اللَّهِ · ٢٠٢٦ · Studio';
const rows: [string, string, number][] = [
  ['Aref Ruqaa', 'Ruqaa', 70], ['Aref Ruqaa Ink', 'Ruqaa Ink', 70],
  ['Amiri', 'Amiri', 62], ['Reem Kufi', 'Reem Kufi', 60], ['Rakkas', 'Rakkas', 62], ['Cairo', 'Cairo', 52],
];
export const TypeLab = () => (
  <AbsoluteFill style={{background: '#14110f', color: '#f4e7d1', padding: 50, gap: 14}}>
    {rows.map(([name, fam, size]) => (
      <div key={name}>
        <div style={{fontFamily: 'Cairo', fontSize: 22, color: '#a08c6c'}}>{name}</div>
        <div dir="rtl" style={{fontFamily: fam, fontWeight: fam === 'Rakkas' ? 400 : 700, fontSize: size, lineHeight: 1.5}}>{S}</div>
      </div>
    ))}
    <div style={{fontFamily: 'Cairo', fontSize: 22, color: '#e06c5a'}}>✗ letter spans (inline-block per letter) — joining breaks</div>
    <div dir="rtl" style={{fontFamily: 'Ruqaa', fontWeight: 700, fontSize: 92}}>
      {[...'الحكاية'].map((c, i) => <span key={i} style={{display: 'inline-block'}}>{c}</span>)}
    </div>
    <div style={{fontFamily: 'Cairo', fontSize: 22, color: '#e06c5a'}}>○ letter-spacing 0.2em — Chrome ignores it on Arabic (no effect, cannot animate tracking)</div>
    <div dir="rtl" style={{fontFamily: 'Ruqaa', fontWeight: 700, fontSize: 92, letterSpacing: '0.2em'}}>الحكاية</div>
    <div style={{fontFamily: 'Cairo', fontSize: 22, color: '#7fc77a'}}>○ kashida (ـ) in Ruqaa — not drawn; ✓ kashida in Amiri (Naskh) below</div>
    <div dir="rtl" style={{fontFamily: 'Ruqaa', fontWeight: 700, fontSize: 92}}>الحكـــــاية</div>
    <div dir="rtl" style={{fontFamily: 'Amiri', fontWeight: 700, fontSize: 92}}>الحكـــــاية</div>
  </AbsoluteFill>
);
