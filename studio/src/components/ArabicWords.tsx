import {CSSProperties} from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

// Arabic kinetic type (rules: .claude/skills/cinematic-production/references/arabic-typography.md):
// - never split a word into letters (breaks joining); letter-spacing does nothing on Arabic in Chrome.
// - motion is chosen PER LINE from the shot's mood; there is no single house animation.
// - the text is the narrator's original text, displayed exactly as given.
export type Anim =
  | 'words'        // each word wipes in on its spoken timestamp (narration that builds)
  | 'line-fade'    // the whole line appears with the voice: soft fade + slight focus pull (poetry, a hemistich at once)
  | 'line-reveal'  // the whole line revealed right-to-left by a mask over ~0.7 s (a statement, a title)
  | 'rise'         // the whole line rises a little while fading in (gentle, hopeful)
  | 'cut';         // on screen at once, like a documentary title (weight, facts)

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = Easing.bezier(0.16, 1, 0.3, 1);

export const ArabicWords = ({words, style, anim = 'words', hold = Infinity, shadow}: {
  words: {w: string; f: number}[];
  style: CSSProperties;
  anim?: Anim;
  hold?: number;    // frame after which the line fades out
  shadow?: string;  // CSS text-shadow; none by default (legibility comes from placement in negative space)
}) => {
  const frame = useCurrentFrame();
  const f0 = words[0]?.f ?? 0;
  const out = Number.isFinite(hold) ? interpolate(frame, [hold, hold + 10], [1, 0], clamp) : 1;
  const box: CSSProperties = {display: 'flex', flexWrap: 'wrap', gap: '0 0.28em', opacity: out, textShadow: shadow, ...style};

  if (anim !== 'words') {
    const dur = anim === 'line-reveal' ? 21 : anim === 'cut' ? 1 : 16;
    const p = interpolate(frame, [f0, f0 + dur], [0, 1], {...clamp, easing: ease});
    const line: CSSProperties =
      anim === 'line-fade' ? {opacity: p, filter: `blur(${(1 - p) * 6}px)`} :
      anim === 'line-reveal' ? {clipPath: `inset(-25% 0 -25% ${(1 - p) * 100}%)`} :
      anim === 'rise' ? {opacity: p, transform: `translateY(${(1 - p) * 24}px)`} :
      {opacity: frame >= f0 ? 1 : 0};
    return <div dir="rtl" lang="ar" style={{...box, ...line}}>{words.map((x) => <span key={x.w + x.f}>{x.w}</span>)}</div>;
  }
  return (
    <div dir="rtl" lang="ar" style={box}>
      {words.map(({w, f}) => {
        const p = interpolate(frame, [f, f + 14], [0, 1], {...clamp, easing: ease});
        return (
          <span key={w + f} style={{
            display: 'inline-block',
            clipPath: `inset(-20% 0 -20% ${(1 - p) * 100}%)`, // right-to-left wipe, matching reading order
            transform: `translateY(${(1 - p) * 20}px)`,
            filter: `blur(${(1 - p) * 8}px)`,
          }}>{w}</span>
        );
      })}
    </div>
  );
};
