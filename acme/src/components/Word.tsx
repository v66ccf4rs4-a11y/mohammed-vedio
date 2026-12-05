import React from 'react';
import {FONTS} from '../engine/fonts';
import type {WordBox} from '../director/layout';
import type {WordCtx, WordLook, TextStyle} from '../library/text';
import {DEFAULT_OUT} from '../library/text';
import {clamp01} from '../engine/ease';
import {mix} from '../director/palettes';

const TATWEEL = 'ـ';
/** Insert n tatweels spread over the word's safe kashida slots (after letters that join forward). */
export const withKashida = (text: string, slots: number[], n: number) => {
  if (n <= 0 || slots.length === 0) return text;
  const per = new Map<number, number>();
  // prefer the middle slots: elongation in the body of the word reads as calligraphy, not stutter
  const order = [...slots].sort((a, b) => Math.abs(a - text.length / 2) - Math.abs(b - text.length / 2));
  for (let k = 0; k < n; k++) per.set(order[k % order.length], (per.get(order[k % order.length]) ?? 0) + 1);
  let out = '';
  for (let i = 0; i < text.length; i++) out += text[i] + TATWEEL.repeat(per.get(i) ?? 0);
  return out;
};

export type WordTiming = {enter: number; exitAt: number; exitDur: number};

export const sampleLook = (style: TextStyle, c: WordCtx, tm: WordTiming, t: number): WordLook | null => {
  if (t < tm.enter) return null;
  const ctx = {...c, t};
  const look = style.look(ctx, clamp01((t - tm.enter) / style.enter));
  if (t >= tm.exitAt) {
    const q = clamp01((t - tm.exitAt) / tm.exitDur);
    if (q >= 1) return null;
    const o = (style.out ?? DEFAULT_OUT)(ctx, q);
    return {...look, ...o, opacity: (look.opacity ?? 1) * (o.opacity ?? 1), x: (look.x ?? 0) + (o.x ?? 0), y: (look.y ?? 0) + (o.y ?? 0), scale: (look.scale ?? 1) * (o.scale ?? 1), blur: (look.blur ?? 0) + (o.blur ?? 0)};
  }
  return look;
};

export const Word: React.FC<{
  text: string;
  kashidaSlots: number[];
  box: WordBox;
  look: WordLook;
  prev: WordLook | null; // the look half a frame earlier: its difference is the motion to blur
  color: string;
  accent: string;
  glowColor: string;
  active: number; // 0..1 highlight of the sung word
  dim: number; // 0..1 fade of already-sung words
  light?: [number, number]; // key light position in frame px: rim light on the near edge, shadow away from it
}> = ({text, kashidaSlots, box, look, prev, color, accent, glowColor, active, dim, light}) => {
  const id = `mb${React.useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const f = FONTS[box.font];
  const scale = (look.scale ?? 1);
  // directional motion blur from the velocity between samples (px per half frame)
  let bx = 0;
  let by = 0;
  if (prev) {
    bx = Math.abs((look.x ?? 0) - (prev.x ?? 0)) * 0.9;
    by = Math.abs((look.y ?? 0) - (prev.y ?? 0)) * 0.9;
  }
  // zooms blur radially, approximated by a gentle isotropic blur (a directional one smears the word)
  const zoomBlur = prev ? Math.min(8, Math.abs(scale - (prev.scale ?? 1)) * box.size * 0.12) : 0;
  const iso = (look.blur ?? 0) + zoomBlur;
  const sx = Math.sqrt(iso * iso + bx * bx);
  const sy = Math.sqrt(iso * iso + by * by);
  const needBlur = sx > 0.35 || sy > 0.35;
  const shown = withKashida(text, kashidaSlots, look.kashida ?? 0);
  const fill = look.color ?? mix(color, '#ffffff', 0.35 * active);
  const glow = (look.glow ?? 0) + active * 0.6;
  const shadows: string[] = [];
  if (glow > 0.02) shadows.push(`0 0 ${box.size * 0.12 * glow}px ${glowColor}`, `0 0 ${box.size * 0.35 * glow}px ${glowColor}88`);
  if (look.shadowLen) {
    const steps = 14;
    for (let k = 1; k <= steps; k++) {
      const d = (look.shadowLen * k) / steps;
      shadows.push(`${-d * 0.55}px ${d}px 0 rgba(0,0,0,${(0.35 * (1 - k / steps)).toFixed(3)})`);
    }
  }
  if (light) {
    const dx = light[0] - box.x;
    const dy = light[1] - box.y;
    const d = Math.hypot(dx, dy) || 1;
    const rim = Math.max(1, box.size * 0.018);
    shadows.push(`${(dx / d) * rim}px ${(dy / d) * rim}px ${rim}px ${glowColor}cc`);
    shadows.push(`${(-dx / d) * box.size * 0.06}px ${(-dy / d) * box.size * 0.06}px ${box.size * 0.12}px rgba(0,0,0,0.55)`);
  }
  shadows.push(`0 ${box.size * 0.04}px ${box.size * 0.18}px rgba(0,0,0,0.45)`); // separation from the backdrop
  const fillAlpha = look.fillAlpha ?? 1;
  const textStyle: React.CSSProperties = {
    fontFamily: f.family,
    fontWeight: box.weight,
    fontSize: box.size,
    lineHeight: 1.45,
    whiteSpace: 'nowrap',
    direction: 'rtl',
    color: fillAlpha < 1 ? `color-mix(in srgb, ${fill} ${Math.round(fillAlpha * 100)}%, transparent)` : fill,
    WebkitTextStroke: look.stroke ? `${look.stroke}px ${fill}` : undefined,
    textShadow: look.sheen === undefined ? shadows.join(',') : undefined,
  };
  if (look.sheen !== undefined) {
    const s = look.sheen * 100;
    Object.assign(textStyle, {
      backgroundImage: `linear-gradient(to left, ${fill} ${s - 22}%, #fffdf3 ${s}%, ${accent} ${s + 6}%, ${fill} ${s + 24}%)`,
      WebkitBackgroundClip: 'text',
      backgroundClip: 'text',
      color: 'transparent',
      filter: `drop-shadow(0 ${box.size * 0.04}px ${box.size * 0.12}px rgba(0,0,0,0.5))${glow > 0.02 ? ` drop-shadow(0 0 ${box.size * 0.1 * glow}px ${glowColor})` : ''}`,
    });
  }
  const inner = (extra?: React.CSSProperties, content: string = shown) => (
    <span style={{...textStyle, display: 'inline-block', translate: look.innerY ? `0 ${look.innerY}%` : undefined, ...extra}}>{content}</span>
  );
  const transform = `translate(-50%, -50%) translate(${look.x ?? 0}px, ${look.y ?? 0}px) perspective(900px) rotateX(${look.rotateX ?? 0}deg) rotateY(${look.rotateY ?? 0}deg) rotate(${(look.rotate ?? 0) + box.rotate}deg) scale(${scale * (look.scaleX ?? 1)}, ${scale})`;
  return (
    <div
      lang="ar"
      dir="rtl"
      style={{
        position: 'absolute',
        left: box.x,
        top: box.y,
        transform,
        opacity: (look.opacity ?? 1) * (1 - 0.35 * dim),
        clipPath: look.clip,
        WebkitMaskImage: look.mask,
        maskImage: look.mask,
        filter: needBlur ? `url(#${id})` : undefined,
        overflow: look.innerY !== undefined ? 'hidden' : undefined,
        paddingTop: look.innerY !== undefined ? box.size * 0.1 : undefined,
        willChange: 'transform',
      }}
    >
      {needBlur ? (
        <svg width={0} height={0} style={{position: 'absolute'}}>
          <filter id={id} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation={`${sx.toFixed(2)} ${sy.toFixed(2)}`} />
          </filter>
        </svg>
      ) : null}
      {(look.ghosts ?? []).map((g, i) => (
        <span key={i} style={{position: 'absolute', inset: 0, translate: `${g.x}px ${g.y}px`, opacity: g.opacity, mixBlendMode: 'screen', pointerEvents: 'none'}}>
          {inner({color: g.color ?? fill, textShadow: 'none', backgroundImage: 'none', WebkitTextStroke: undefined})}
        </span>
      ))}
      {look.halves ? (
        <span style={{position: 'relative', display: 'inline-block'}}>
          <span style={{visibility: 'hidden'}}>{inner()}</span>
          <span style={{position: 'absolute', inset: 0, clipPath: 'inset(0 0 50% 0)', translate: `0 ${look.halves.top}px`}}>{inner()}</span>
          <span style={{position: 'absolute', inset: 0, clipPath: 'inset(50% 0 0 0)', translate: `0 ${look.halves.bottom}px`}}>{inner()}</span>
        </span>
      ) : (
        inner()
      )}
      {look.underline !== undefined ? (
        <div style={{position: 'absolute', right: 0, bottom: box.size * 0.12, height: Math.max(2, box.size * 0.035), width: `${look.underline * 100}%`, background: accent, boxShadow: `0 0 12px ${accent}`}} />
      ) : null}
    </div>
  );
};
