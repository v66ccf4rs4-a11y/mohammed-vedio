import {AbsoluteFill, continueRender, delayRender, interpolate, staticFile, useCurrentFrame} from 'remotion';

// Aref Ruqaa (OFL, full google/fonts TTF in public/fonts), loaded locally; rendering waits for it.
const handle = delayRender('Aref Ruqaa');
new FontFace('Aref Ruqaa', `url(${staticFile('fonts/ArefRuqaa-Regular.ttf')})`, {weight: '400'}).load()
  .then((f) => { document.fonts.add(f); return document.fonts.load('400 80px "Aref Ruqaa"', 'الذاكرة'); })
  .then(() => continueRender(handle), (e) => { throw new Error(`Aref Ruqaa failed to load: ${e}`); });

export type Phrase = {id: number; text: string; start: number; hold: number; y: number; anim: string};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// Whole poetic phrase at once (never per letter: Arabic joining stays intact). Size follows phrase length
// within 64-84 px at 1080 width, 80 px side margins. Fade length adapts to short phrases.
const Line = ({p}: {p: Phrase}) => {
  const f = useCurrentFrame();
  const dur = p.hold - p.start;
  const fade = Math.max(3, Math.min(6, Math.floor(dur / 4)));
  const opacity = interpolate(f, [p.start, p.start + fade, p.hold - fade, p.hold], [0, 1, 1, 0], clamp);
  if (opacity <= 0) return null;
  const len = p.text.length;
  const size = len <= 14 ? 84 : len <= 22 ? 80 : len <= 28 ? 74 : 68; // within the 64-84 px brief, larger for legibility of the thin Ruqaa
  const reveal = p.anim === 'line-reveal' ? interpolate(f, [p.start, p.start + 12], [100, 0], clamp) : 0; // 0.4 s, within the spoken word
  return (
    <AbsoluteFill>
      <div dir="rtl" lang="ar" style={{
        position: 'absolute', left: 80, right: 80, top: `${p.y * 100}%`,
        direction: 'rtl', unicodeBidi: 'plaintext', fontFamily: 'Aref Ruqaa', fontWeight: 400, textAlign: 'center',
        lineHeight: 1.55, letterSpacing: 0, color: '#F4F1EA', textShadow: '0 2px 8px rgba(0,0,0,0.55), 0 0 24px rgba(0,0,0,0.45)',
        fontSize: size, opacity,
      }}>
        {/* the reveal mask is sized to the words themselves (inline-block), not to the 920 px line box:
            otherwise a short phrase stays invisible for half the reveal and lags the voice */}
        <span style={{display: 'inline-block', clipPath: reveal ? `inset(-30% 0 -30% ${reveal}%)` : undefined}}>{p.text}</span>
      </div>
    </AbsoluteFill>
  );
};

export const ArabicTypography = ({phrases}: {phrases: Phrase[]}) => (
  <>{phrases.map((p) => <Line key={p.id} p={p} />)}</>
);
