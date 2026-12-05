import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {channelTable, grade as getGrade} from '../library/grades';
import {rand} from '../engine/ease';

/** SVG colour-grade filter (lift/gamma/gain + contrast per channel, then saturation). */
export const GradeFilter: React.FC<{id: string; gradeId: string; exposure: number}> = ({id, gradeId, exposure}) => {
  const g = getGrade(gradeId);
  const ch = (i: 0 | 1 | 2) => channelTable(g.lift[i], g.gamma[i], g.gain[i] * (1 + exposure), g.contrast);
  return (
    <svg width={0} height={0} style={{position: 'absolute'}}>
      <filter id={id} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
        <feComponentTransfer>
          <feFuncR type="table" tableValues={ch(0)} />
          <feFuncG type="table" tableValues={ch(1)} />
          <feFuncB type="table" tableValues={ch(2)} />
        </feComponentTransfer>
        <feColorMatrix type="saturate" values={String(g.saturation)} />
      </filter>
    </svg>
  );
};

export const Vignette: React.FC<{amount: number; breath: number}> = ({amount, breath}) => (
  <AbsoluteFill style={{background: `radial-gradient(ellipse ${78 + 4 * breath}% ${62 + 3 * breath}% at 50% 48%, transparent 45%, rgba(0,0,0,${amount}) 100%)`, pointerEvents: 'none'}} />
);

export const Halation: React.FC<{color: string | null; amount: number}> = ({color, amount}) =>
  color && amount > 0.01 ? (
    <AbsoluteFill style={{background: `radial-gradient(ellipse 70% 45% at 50% 50%, ${color}, transparent 70%)`, mixBlendMode: 'screen', opacity: 0.18 * amount, pointerEvents: 'none'}} />
  ) : null;

/** Film grain: a noise tile jumping to a new offset every frame (overlay blend). */
export const Grain: React.FC<{amount: number; frame: number}> = ({amount, frame}) => (
  <AbsoluteFill style={{overflow: 'hidden', mixBlendMode: 'overlay', opacity: amount * 2.2, pointerEvents: 'none'}}>
    <Img
      src={staticFile('textures/grain.png')}
      style={{position: 'absolute', width: 2048, height: 2048, left: -rand(frame) * 900, top: -rand(frame + 77) * 600, imageRendering: 'pixelated', scale: '1.2'}}
    />
    <Img src={staticFile('textures/grain.png')} style={{position: 'absolute', width: 2048, height: 2048, left: -rand(frame + 5) * 900 + 1024, top: -rand(frame + 9) * 600 + 1000}} />
  </AbsoluteFill>
);

export const TransitionOverlay: React.FC<{kind: string; amount: number; pos?: number; color: string}> = ({kind, amount, pos = 0.5, color}) => {
  if (amount <= 0.001) return null;
  if (kind === 'black') return <AbsoluteFill style={{background: '#000', opacity: amount}} />;
  if (kind === 'flash') return <AbsoluteFill style={{background: '#fffaf0', opacity: amount, mixBlendMode: 'screen'}} />;
  if (kind === 'burn')
    return (
      // film burn: the emulsion scorches in from the frame edge, white-hot core, red fringe, streaky
      <AbsoluteFill style={{mixBlendMode: 'screen', opacity: amount}}>
        <AbsoluteFill style={{background: `radial-gradient(ellipse 90% 70% at ${115 - pos * 40}% ${20 + pos * 30}%, #fff6d8 0%, #ffb347 18%, #e0420f 38%, #5a0a02 58%, transparent 72%)`}} />
        <AbsoluteFill style={{background: `repeating-linear-gradient(${97 + pos * 6}deg, transparent 0px, #ff8a2a22 ${18 + pos * 10}px, transparent ${40 + pos * 30}px)`, maskImage: `linear-gradient(to left, #000 ${pos * 60}%, transparent ${30 + pos * 70}%)`, WebkitMaskImage: `linear-gradient(to left, #000 ${pos * 60}%, transparent ${30 + pos * 70}%)`}} />
        <AbsoluteFill style={{background: `radial-gradient(ellipse 40% 30% at ${-10 + pos * 30}% ${90 - pos * 20}%, #ffd28a, #c2280a 40%, transparent 70%)`, opacity: 0.6}} />
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill style={{mixBlendMode: 'screen', opacity: amount * 0.9, background: `linear-gradient(${100 + pos * 40}deg, transparent ${20 + pos * 40}%, ${color}cc ${40 + pos * 30}%, #fff4dd ${48 + pos * 30}%, transparent ${70 + pos * 25}%)`}} />
  );
};
