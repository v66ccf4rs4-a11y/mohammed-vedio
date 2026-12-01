import './fonts';
import {AbsoluteFill, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {Captions} from './components/Captions';
import shots from './p01_shots.json';
import {END, FPS} from './timing';

// p01 «أنا الذاكرة»: real footage, edited on the voice. Every transition has a reason (storyboard_v2.json).
type Shot = (typeof shots)[number];
const DISSOLVE = 15; // 0.5 s: continuity of matter or time
const DIP = 12;      // 0.4 s each side: silence after the quietest line
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const fr = (t: number) => Math.round(t * FPS);

const ShotClip = ({s, inD, dur}: {s: Shot; inD: number; dur: number}) => {
  const f = useCurrentFrame();
  const opacity = inD ? interpolate(f, [0, inD], [0, 1], clamp) : 1;
  const scale = interpolate(f, [0, dur], [s.zoom[0], s.zoom[1]], clamp); // slow digital push on still shots
  return (
    <AbsoluteFill style={{opacity}}>
      <OffthreadVideo src={staticFile(`p01/s${String(s.n).padStart(2, '0')}.mp4`)}
        startFrom={Math.max(0, fr(s.pre ?? 0.5) - inD / 2)} muted
        style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`}} />
    </AbsoluteFill>
  );
};

export const Film = () => {
  const f = useCurrentFrame();
  const fadeIn = interpolate(f, [0, 18], [1, 0], clamp);
  const fadeOut = interpolate(f, [END - 66, END - 6], [0, 1], clamp);
  const dips = shots.filter((s) => s.trans_in === 'dip').map((s) => fr(s.t[0]));
  const dip = Math.max(0, ...dips.map((c) => interpolate(f, [c - DIP, c, c + DIP], [0, 1, 0], clamp)));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {shots.map((s, i) => {
        const next = shots[i + 1];
        const inD = s.trans_in === 'dissolve' ? DISSOLVE : 0;
        const outD = next?.trans_in === 'dissolve' ? DISSOLVE : 0;
        const from = fr(s.t[0]) - inD / 2;
        const dur = fr(s.t[1]) + outD / 2 - from;
        return (
          <Sequence key={s.n} from={from} durationInFrames={dur} name={`${s.n} ${s.clip}`}>
            <ShotClip s={s} inD={inD} dur={dur} />
          </Sequence>
        );
      })}
      <Captions />
      {/* above the captions: text fades with the picture at the opening, the dip and the ending */}
      <AbsoluteFill style={{background: '#000', opacity: Math.max(fadeIn, fadeOut, dip)}} />
    </AbsoluteFill>
  );
};
