import './fonts';
import {AbsoluteFill, interpolate, Sequence, useCurrentFrame} from 'remotion';
import {Captions} from './components/Captions';
import {CosmicScene} from './scenes/CosmicScene';
import {DesertScene} from './scenes/DesertScene';
import {B_START, CUT, END, TRANSITION} from './timing';

// Picture only. Sound, grade, grain and vignette are added in post (tools/finish.sh) so they
// can be changed without re-rendering frames on a CPU-only machine.
const h = TRANSITION / 2;
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const CinematicTeaser = () => {
  const f = useCurrentFrame();
  // Scene A pushes forward and blurs out; scene B pulls back into focus (zoom-through transition).
  const aScale = interpolate(f, [CUT - h, CUT + h], [1, 1.6], clamp);
  const aBlur = interpolate(f, [CUT - h, CUT + h], [0, 30], clamp);
  const aOpacity = interpolate(f, [CUT, CUT + h], [1, 0], clamp);
  const bScale = interpolate(f, [CUT - h, CUT + h], [0.7, 1], clamp);
  const bBlur = interpolate(f, [CUT - h, CUT + h], [24, 0], clamp);
  const leak = interpolate(f, [CUT - h, CUT, CUT + h], [0, 1, 0], clamp);
  const fadeIn = interpolate(f, [0, 12], [1, 0], clamp);
  const fadeOut = interpolate(f, [END - 18, END], [0, 1], clamp);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Sequence from={B_START} name="B · cosmos">
        <AbsoluteFill style={{transform: `scale(${bScale})`, filter: `blur(${bBlur}px)`}}><CosmicScene /></AbsoluteFill>
      </Sequence>
      <Sequence durationInFrames={CUT + h} name="A · desert">
        <AbsoluteFill style={{transform: `scale(${aScale})`, filter: `blur(${aBlur}px)`, opacity: aOpacity}}><DesertScene /></AbsoluteFill>
      </Sequence>
      <Captions />
      {/* light leak + flash over the cut */}
      <AbsoluteFill style={{
        background: 'radial-gradient(circle at 75% 35%, #ffb45a 0%, #ff6a2a66 30%, transparent 65%), radial-gradient(circle at 20% 70%, #ffe1a888 0%, transparent 50%)',
        mixBlendMode: 'screen', opacity: leak,
      }} />
      <AbsoluteFill style={{background: '#fff6e8', opacity: leak * leak * 0.4}} />
      <AbsoluteFill style={{background: '#000', opacity: Math.max(fadeIn, fadeOut)}} />
    </AbsoluteFill>
  );
};
