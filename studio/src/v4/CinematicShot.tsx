import React from 'react';
import {AbsoluteFill, Easing, interpolate, OffthreadVideo, staticFile, useCurrentFrame} from 'remotion';
import {inOpacity, TransitionType} from './TransitionEngine';

export type Shot = {
  shot_id: string; timeline_in: number; timeline_out: number; transition_in: string; zoom: number[];
  mirror?: {cx: number; cy: number; rx: number; ry: number; crackAt: number; shatterAt: number};
};

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

// One shot: the prepared clip (already trimmed, cropped and graded from the original master), with movement
// only when the storyboard asks for it (zoom [1,1] = the source's own motion, no digital push).
export const CinematicShot = ({s, res, startFrom, dur}: {s: Shot; res: string; startFrom: number; dur: number}) => {
  const f = useCurrentFrame();
  const scale = interpolate(f, [0, Math.max(1, dur - 1)], [s.zoom[0], s.zoom[1]], {...clamp, easing: Easing.inOut(Easing.sin)});
  const opacity = inOpacity(s.transition_in as TransitionType, f);
  const video = (style: React.CSSProperties = {}) => (
    <OffthreadVideo src={staticFile(`v4/${res}/${s.shot_id}.mp4`)} startFrom={startFrom} muted
      style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${scale})`, ...style}} />
  );
  if (!s.mirror) return <AbsoluteFill style={{opacity}}>{video()}</AbsoluteFill>;
  return <AbsoluteFill style={{opacity}}><MirrorBreak m={s.mirror} f={f} video={video} /></AbsoluteFill>;
};

// «أشبهُ مرآةً مكسورة / تعكسُكَ في شظايا»: the mirror on the floor cracks on the word «مكسورة» and splits into
// shards on «شظايا». Everything happens INSIDE the glass ellipse; the room around it stays untouched.
const MirrorBreak = ({m, f, video}: {m: NonNullable<Shot['mirror']>; f: number; video: (s?: React.CSSProperties) => React.ReactNode}) => {
  const k1 = interpolate(f, [m.crackAt, m.crackAt + 5], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const k2 = interpolate(f, [m.shatterAt, m.shatterAt + 9], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const ell = `ellipse(${m.rx}px ${m.ry}px at ${m.cx}px ${m.cy}px)`;
  // shards as polygons (percent of frame) radiating from an impact point inside the mirror
  const ix = ((m.cx + 60) / 1080) * 100, iy = ((m.cy - 40) / 1920) * 100;
  const shards: [string, number, number, number][] = [
    [`polygon(${ix}% ${iy}%, 0% 40%, 0% 100%, 30% 100%)`, -16, 10, -1.6],
    [`polygon(${ix}% ${iy}%, 30% 100%, 70% 100%)`, 4, 18, 0.9],
    [`polygon(${ix}% ${iy}%, 70% 100%, 100% 100%, 100% 70%)`, 15, 8, 1.4],
    [`polygon(${ix}% ${iy}%, 100% 70%, 100% 40%, 60% 40%)`, 12, -9, -1.1],
    [`polygon(${ix}% ${iy}%, 60% 40%, 0% 40%)`, -8, -12, 0.7],
  ];
  return (
    <AbsoluteFill>
      {video()}
      <AbsoluteFill style={{clipPath: ell}}>
        <AbsoluteFill style={{background: '#0b0d10'}} />
        {shards.map(([poly, dx, dy, rot], i) => (
          <AbsoluteFill key={i} style={{clipPath: poly}}>
            {video({transform: `translate(${dx * (0.25 * k1 + k2)}px, ${dy * (0.25 * k1 + k2)}px) rotate(${rot * (0.3 * k1 + k2)}deg) scale(${1 + 0.015 * k2})`,
              filter: `brightness(${1 - 0.08 * i * k2})`})}
          </AbsoluteFill>
        ))}
        <svg viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
          {[[0, 40], [30, 100], [70, 100], [100, 70], [100, 40], [60, 40]].map(([x, y], i) => (
            <line key={i} x1={(ix / 100) * 1080} y1={(iy / 100) * 1920} x2={(x / 100) * 1080} y2={(y / 100) * 1920}
              stroke="#e9eef2" strokeOpacity={0.6 * Math.max(i < 2 ? k1 : 0, k2)} strokeWidth={2} />
          ))}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
