import {CSSProperties} from 'react';
import {Easing, interpolate, useCurrentFrame} from 'remotion';

// Arabic kinetic type rules (see .claude/skills/cinematic-production/references/arabic-typography.md):
// - animate whole WORDS, never single letters: splitting a word into spans breaks cursive joining.
// - letter-spacing does nothing on Arabic in Chrome; animate scale / blur / mask, or kashida in Naskh fonts.
// - reveal direction is right-to-left, matching reading order.
export const ArabicWords = ({words, style, glow = '#ffb766', hold = 9999}: {
  words: {w: string; f: number}[];
  style: CSSProperties;
  glow?: string;
  hold?: number; // frame after which the line fades out
}) => {
  const frame = useCurrentFrame();
  const out = interpolate(frame, [hold, hold + 10], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div dir="rtl" lang="ar" style={{display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 0.28em', opacity: out, ...style}}>
      {words.map(({w, f}) => {
        const p = interpolate(frame, [f, f + 14], [0, 1], {
          extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1),
        });
        return (
          <span key={w + f} style={{
            display: 'inline-block',
            clipPath: `inset(-20% ${0}% -20% ${(1 - p) * 100}%)`, // wipe in from the right edge
            transform: `translateY(${(1 - p) * 40}px) scale(${1.15 - 0.15 * p})`,
            filter: `blur(${(1 - p) * 12}px)`,
            textShadow: `0 0 ${20 + 30 * p}px ${glow}88, 0 4px 30px #000c`,
          }}>{w}</span>
        );
      })}
    </div>
  );
};
